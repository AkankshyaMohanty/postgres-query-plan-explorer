import type { AnalysisResult, ExplainEnvelope, Finding, FlatNode, PlanNode, RiskLabel, Severity } from "../types";

const n = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : 0;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const label = (score: number): RiskLabel => score >= 75 ? "Critical" : score >= 50 ? "High" : score >= 25 ? "Medium" : "Low";
const rank = (severity: Severity) => ({ Critical: 0, High: 1, Medium: 2, Low: 3 })[severity];

function flatten(node: PlanNode, depth = 0, path = "Plan", rootTime?: number): FlatNode[] {
  const loops = Math.max(n(node["Actual Loops"]), 1);
  const inclusive = n(node["Actual Total Time"]) * loops;
  const estimate = n(node["Plan Rows"]);
  const actual = n(node["Actual Rows"]) * loops;
  const estimateRatio = estimate > 0 && actual > 0 ? Math.max(actual / estimate, estimate / actual) : undefined;
  const denominator = rootTime || inclusive || 1;
  const current: FlatNode = {
    id: path,
    path,
    depth,
    node,
    inclusiveTimeMs: inclusive,
    timeSharePercent: clamp((inclusive / denominator) * 100, 0, 100),
    estimateRatio,
  };
  return [current, ...(node.Plans ?? []).flatMap((child, index) => flatten(child, depth + 1, `${path}.${index + 1}`, denominator))];
}

function add(findings: Finding[], finding: Finding) { findings.push(finding); }

export function analyzePlan(raw: string): AnalysisResult {
  let envelope: ExplainEnvelope;
  try {
    const parsed = JSON.parse(raw);
    envelope = (Array.isArray(parsed) ? parsed[0] : parsed) as ExplainEnvelope;
  } catch (error) {
    return empty(error instanceof Error ? error.message : "Invalid JSON.");
  }

  if (!envelope?.Plan) {
    const result = empty();
    result.structuralErrors = ["Missing top-level Plan object."];
    return result;
  }

  const executionTime = n(envelope["Execution Time"]) || n(envelope.Plan["Actual Total Time"]);
  const flatNodes = flatten(envelope.Plan, 0, "Plan", n(envelope.Plan["Actual Total Time"]) || executionTime || 1);
  const findings: Finding[] = [];

  for (const item of flatNodes) {
    const node = item.node;
    const type = String(node["Node Type"] ?? "Unknown");
    const relation = String(node["Relation Name"] ?? "relation");
    const rows = n(node["Actual Rows"]) * Math.max(n(node["Actual Loops"]), 1);
    const removed = n(node["Rows Removed by Filter"]);
    const reads = n(node["Shared Read Blocks"]);
    const io = n(node["I/O Read Time"]);

    if (type === "Seq Scan" && item.inclusiveTimeMs >= 1000) {
      add(findings, { id: `seq-${item.path}`, severity: "High", title: "Expensive sequential scan", message: `${type} on ${relation} took ${item.inclusiveTimeMs.toFixed(1)} ms.`, score: 18, nodePath: item.path, evidence: `${rows.toLocaleString()} rows returned`, recommendation: "Check whether the filter is selective enough for a useful index and whether an appropriate index exists." });
    }

    if (removed >= Math.max(rows * 2, 10000)) {
      const ratio = rows > 0 ? removed / rows : removed;
      add(findings, { id: `filter-${item.path}`, severity: ratio >= 10 ? "Critical" : "High", title: "Heavy post-scan filtering", message: `${removed.toLocaleString()} rows were removed after candidate rows were produced.`, score: ratio >= 10 ? 22 : 16, nodePath: item.path, evidence: `Removed / returned ≈ ${rows > 0 ? ratio.toFixed(1) : "very high"}×`, recommendation: "Review whether the index or access path can cover more of the filter predicate." });
    }

    if (item.estimateRatio && item.estimateRatio >= 10) {
      add(findings, { id: `estimate-${item.path}`, severity: item.estimateRatio >= 100 ? "Critical" : "High", title: "Large row-estimation mismatch", message: `Planner estimate and actual rows differ by about ${item.estimateRatio.toFixed(1)}×.`, score: item.estimateRatio >= 100 ? 20 : 14, nodePath: item.path, evidence: `Estimated ${n(node["Plan Rows"]).toLocaleString()} vs actual ${rows.toLocaleString()}`, recommendation: "Refresh statistics and review data skew, correlation, expressions, and predicate selectivity." });
    }

    if (reads >= 50000) {
      add(findings, { id: `read-${item.path}`, severity: reads >= 200000 ? "Critical" : "High", title: "Large number of shared block reads", message: `${reads.toLocaleString()} shared blocks were read from storage.`, score: reads >= 200000 ? 18 : 12, nodePath: item.path, evidence: `${reads.toLocaleString()} shared read blocks`, recommendation: "Review access-path selectivity, index design, table size, and whether the query reads substantially more data than needed." });
    }

    if (io >= 1000 && executionTime > 0) {
      const share = (io / executionTime) * 100;
      if (share >= 40) add(findings, { id: `io-${item.path}`, severity: share >= 80 ? "Critical" : "High", title: "I/O-bound execution", message: `${io.toFixed(1)} ms of read I/O was reported for this node.`, score: share >= 80 ? 20 : 14, nodePath: item.path, evidence: `Read I/O ≈ ${share.toFixed(1)}% of total execution time`, recommendation: "Investigate why so many blocks must be read and whether a more selective access path or better cache locality is possible." });
    }

    if (item.timeSharePercent >= 70 && item.inclusiveTimeMs >= 100) {
      add(findings, { id: `hot-${item.path}`, severity: "Medium", title: "Single node dominates runtime", message: `${type} accounts for roughly ${item.timeSharePercent.toFixed(1)}% of measured root-node time.`, score: 8, nodePath: item.path, evidence: `${item.inclusiveTimeMs.toFixed(1)} ms inclusive time`, recommendation: "Focus tuning effort on this node first." });
    }
  }

  if (!findings.length) add(findings, { id: "healthy", severity: "Low", title: "No major heuristic issue detected", message: "This plan does not trigger the configured high-impact heuristics.", score: 0, recommendation: "Still review the query in real workload context before treating it as fully optimized." });
  findings.sort((a, b) => rank(a.severity) - rank(b.severity) || b.score - a.score);
  const score = clamp(findings.reduce((sum, item) => sum + item.score, 0), 0, 100);
  const sum = (key: keyof PlanNode) => flatNodes.reduce((total, item) => total + n(item.node[key]), 0);
  const slowest = [...flatNodes].sort((a, b) => b.inclusiveTimeMs - a.inclusiveTimeMs)[0];
  const worstEstimate = flatNodes.reduce((max, item) => Math.max(max, item.estimateRatio ?? 0), 0);

  return {
    structuralErrors: [],
    riskScore: score,
    riskLabel: label(score),
    findings,
    flatNodes,
    summary: {
      planningTimeMs: n(envelope["Planning Time"]),
      executionTimeMs: executionTime,
      actualRows: n(envelope.Plan["Actual Rows"]) * Math.max(n(envelope.Plan["Actual Loops"]), 1),
      sharedHitBlocks: sum("Shared Hit Blocks"),
      sharedReadBlocks: sum("Shared Read Blocks"),
      ioReadTimeMs: sum("I/O Read Time"),
      rowsRemovedByFilter: sum("Rows Removed by Filter"),
      nodeCount: flatNodes.length,
      slowestNode: slowest ? String(slowest.node["Node Type"] ?? "Unknown") : undefined,
      worstEstimateRatio: worstEstimate || undefined,
    },
  };
}

function empty(parseError?: string): AnalysisResult {
  return { parseError, structuralErrors: [], riskScore: 0, riskLabel: "Low", findings: [], flatNodes: [], summary: { planningTimeMs: 0, executionTimeMs: 0, actualRows: 0, sharedHitBlocks: 0, sharedReadBlocks: 0, ioReadTimeMs: 0, rowsRemovedByFilter: 0, nodeCount: 0 } };
}

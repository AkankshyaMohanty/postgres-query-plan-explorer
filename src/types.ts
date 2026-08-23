export type Severity = "Critical" | "High" | "Medium" | "Low";
export type RiskLabel = Severity;

export interface PlanNode {
  "Node Type"?: string;
  "Relation Name"?: string;
  "Alias"?: string;
  "Index Name"?: string;
  "Startup Cost"?: number;
  "Total Cost"?: number;
  "Plan Rows"?: number;
  "Actual Total Time"?: number;
  "Actual Rows"?: number;
  "Actual Loops"?: number;
  "Rows Removed by Filter"?: number;
  "Shared Hit Blocks"?: number;
  "Shared Read Blocks"?: number;
  "I/O Read Time"?: number;
  "I/O Write Time"?: number;
  "Filter"?: string;
  "Index Cond"?: string;
  Plans?: PlanNode[];
  [key: string]: unknown;
}

export interface ExplainEnvelope {
  Plan?: PlanNode;
  "Planning Time"?: number;
  "Execution Time"?: number;
  [key: string]: unknown;
}

export interface Finding {
  id: string;
  severity: Severity;
  title: string;
  message: string;
  nodePath?: string;
  evidence?: string;
  recommendation?: string;
  score: number;
}

export interface FlatNode {
  id: string;
  path: string;
  depth: number;
  node: PlanNode;
  inclusiveTimeMs: number;
  timeSharePercent: number;
  estimateRatio?: number;
}

export interface AnalysisResult {
  parseError?: string;
  structuralErrors: string[];
  riskScore: number;
  riskLabel: RiskLabel;
  findings: Finding[];
  flatNodes: FlatNode[];
  summary: {
    planningTimeMs: number;
    executionTimeMs: number;
    actualRows: number;
    sharedHitBlocks: number;
    sharedReadBlocks: number;
    ioReadTimeMs: number;
    rowsRemovedByFilter: number;
    nodeCount: number;
    slowestNode?: string;
    worstEstimateRatio?: number;
  };
}

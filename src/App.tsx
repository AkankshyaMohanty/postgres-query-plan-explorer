import { useMemo, useState } from "react";
import FindingCard from "./components/FindingCard";
import Icon from "./components/Icon";
import MetricCard from "./components/MetricCard";
import NodeDetails from "./components/NodeDetails";
import PlanTree from "./components/PlanTree";
import RiskScore from "./components/RiskScore";
import { examples, starterPlan } from "./data/examples";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { analyzePlan } from "./lib/analyzer";

const primary="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700";
const secondary="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50";
const duration=(ms:number)=>ms>=1000?`${(ms/1000).toFixed(2)} s`:`${ms.toFixed(2)} ms`;
const num=(v:number)=>new Intl.NumberFormat("en-IN").format(Math.round(v));

function exportAnalysis(raw:string){const blob=new Blob([JSON.stringify({generatedAt:new Date().toISOString(),analysis:analyzePlan(raw)},null,2)],{type:"application/json"}); const url=URL.createObjectURL(blob); const a=document.createElement("a");a.href=url;a.download="postgres-query-plan-analysis.json";a.click();URL.revokeObjectURL(url);}

export default function App(){
  const [planText,setPlanText]=useLocalStorage("planscope.plan",starterPlan);
  const [analysisText,setAnalysisText]=useState(planText);
  const [exampleId,setExampleId]=useState(examples[0].id);
  const result=useMemo(()=>analyzePlan(analysisText),[analysisText]);
  const [selectedId,setSelectedId]=useState<string>();
  const selected=result.flatNodes.find(n=>n.id===selectedId)??result.flatNodes[0];

  function analyze(){try{const pretty=JSON.stringify(JSON.parse(planText),null,2);setPlanText(pretty);setAnalysisText(pretty);}catch{setAnalysisText(planText)}setSelectedId(undefined)}
  function loadExample(id:string){const ex=examples.find(e=>e.id===id)??examples[0];const text=JSON.stringify(ex.plan,null,2);setExampleId(id);setPlanText(text);setAnalysisText(text);setSelectedId(undefined)}
  async function upload(file:File){const text=await file.text();setPlanText(text);setAnalysisText(text);setSelectedId(undefined)}

  return <div className="min-h-screen bg-[#f5f7fb]">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-[1500px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-2xl bg-slate-950 text-white"><Icon name="database" size={22}/></span><div><p className="text-lg font-bold text-slate-950">PlanScope</p><p className="text-xs text-slate-500">PostgreSQL Query Plan Explorer</p></div></div><span className="hidden rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 sm:block">Frontend-only analyzer</span></div></header>
    <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <section className="mb-7 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600">Database performance lab</p><h1 className="mt-2 max-w-5xl text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Turn PostgreSQL EXPLAIN ANALYZE JSON into an actionable performance story.</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-slate-500 sm:text-base">Visualize execution nodes and surface I/O bottlenecks, row-estimation errors, expensive scans, filtering, and runtime-dominating nodes.</p></div><button className={secondary} onClick={()=>exportAnalysis(analysisText)}><Icon name="download" size={16}/>Export analysis</button></section>
      <div className="grid items-start gap-6 xl:grid-cols-[430px_minmax(0,1fr)]">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-6">
          <div className="border-b border-slate-100 px-5 py-4"><div className="flex items-center gap-2"><Icon name="code" size={18} className="text-blue-600"/><h2 className="font-bold text-slate-950">Plan input</h2></div><p className="mt-1 text-xs text-slate-500">Use EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON).</p></div>
          <div className="border-b border-slate-100 p-5"><label className="text-xs font-bold uppercase tracking-[.14em] text-slate-400">Example plan</label><select className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" value={exampleId} onChange={e=>loadExample(e.target.value)}>{examples.map(ex=><option key={ex.id} value={ex.id}>{ex.name}</option>)}</select><p className="mt-2 text-xs leading-5 text-slate-400">{examples.find(e=>e.id===exampleId)?.description}</p></div>
          <div className="p-5"><textarea className="min-h-[520px] w-full resize-y rounded-2xl border border-slate-800 bg-slate-950 p-4 font-mono text-[11px] leading-5 text-slate-200 outline-none" spellCheck={false} value={planText} onChange={e=>setPlanText(e.target.value)}/><div className="mt-3 flex flex-wrap gap-2"><button className={primary} onClick={analyze}><Icon name="search" size={17}/>Analyze plan</button><label className={secondary}><Icon name="upload" size={16}/>Upload JSON<input type="file" className="hidden" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f);e.currentTarget.value=""}}/></label></div></div>
        </section>
        <div className="min-w-0 space-y-6">
          {result.parseError?<section className="rounded-3xl border border-red-200 bg-red-50 p-6"><div className="flex gap-3"><span className="grid size-10 place-items-center rounded-2xl bg-red-100 text-red-700"><Icon name="alert" size={19}/></span><div><h2 className="font-bold text-red-950">Invalid EXPLAIN JSON</h2><p className="mt-2 text-sm text-red-700">{result.parseError}</p></div></div></section>:<>
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between"><RiskScore score={result.riskScore} label={result.riskLabel}/><div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4 lg:max-w-2xl"><Stat label="Nodes" value={result.summary.nodeCount}/><Stat label="Rows" value={num(result.summary.actualRows)}/><Stat label="Planning" value={duration(result.summary.planningTimeMs)}/><Stat label="Execution" value={duration(result.summary.executionTimeMs)}/></div></div></section>
            <section className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4"><MetricCard label="Execution time" value={duration(result.summary.executionTimeMs)} note={`Slowest node: ${result.summary.slowestNode??"—"}`} icon="clock"/><MetricCard label="Shared reads" value={num(result.summary.sharedReadBlocks)} note={`${num(result.summary.sharedHitBlocks)} shared hits`} icon="database"/><MetricCard label="Read I/O time" value={duration(result.summary.ioReadTimeMs)} note="Reported read wait time" icon="clock"/><MetricCard label="Rows filtered" value={num(result.summary.rowsRemovedByFilter)} note={result.summary.worstEstimateRatio?`Worst estimate gap: ${result.summary.worstEstimateRatio.toFixed(1)}×`:"No major estimate gap"} icon="layers"/></section>
            <section className="grid gap-6 2xl:grid-cols-[1.15fr_.85fr]"><div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><Icon name="spark" size={18} className="text-blue-600"/><h2 className="font-bold text-slate-950">Performance findings</h2></div><p className="mt-1 text-xs text-slate-500">Heuristics based on runtime, filtering, estimates, reads, and I/O.</p><div className="mt-5 space-y-3">{result.findings.map(f=><FindingCard key={f.id} finding={f}/>)}</div></div><div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-bold text-slate-950">Selected node</h2><p className="mt-1 text-xs text-slate-500">Inspect details for one plan node.</p><div className="mt-5"><NodeDetails item={selected}/></div></div></section>
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><Icon name="layers" size={18} className="text-blue-600"/><h2 className="font-bold text-slate-950">Execution tree</h2></div><p className="mt-1 text-xs text-slate-500">Nodes are indented by plan depth and show runtime share.</p><div className="mt-5"><PlanTree nodes={result.flatNodes} selectedId={selected?.id} onSelect={setSelectedId}/></div></section>
          </>}
          <section className="rounded-3xl border border-blue-100 bg-blue-50 p-5"><div className="flex gap-3"><span className="grid size-10 place-items-center rounded-2xl bg-blue-100 text-blue-700"><Icon name="database" size={19}/></span><div><h2 className="font-bold text-blue-950">Static plan analysis only</h2><p className="mt-1 text-sm leading-6 text-blue-800">PlanScope does not know your schema, indexes, statistics, hardware, cache state, concurrency, or workload. Treat findings as investigation leads rather than automatic fixes.</p></div></div></section>
        </div>
      </div>
    </main>
  </div>
}
function Stat({label,value}:{label:string;value:string|number}){return <div className="rounded-2xl bg-slate-50 px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">{label}</p><p className="mt-1.5 text-lg font-bold text-slate-950">{value}</p></div>}

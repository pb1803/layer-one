import {useState} from 'react';
import {Skeleton} from './ui/Primitives';
import {Database,Play,BarChart3,Save} from 'lucide-react';
export type SqlResult={columns:string[];rows:(string|number|null)[][];limited:boolean;plan:(string|number|null)[][];sql:string;durationMs:number;tokenCount:number;ast?:{tables:string[];joins:number;hasFilter:boolean;hasGrouping:boolean;hasOrdering:boolean;limit:number|null;explanation:string}};
export type Benchmark={query:string;rows:number;before:{medianMs:number;count:number;plan:string[][]};after:{medianMs:number;count:number;plan:string[][]};ratio:number|null;note:string};
export type SqlState={status:string;queryResult:SqlResult|null;benchmark:Benchmark|null;error:string|null};
const templates=[
 ['First query','SELECT id, name, salary FROM employees LIMIT 10'],
 ['Filter','SELECT name, salary FROM employees WHERE salary > 125000 ORDER BY salary DESC LIMIT 15'],
 ['Join','SELECT d.name AS department, COUNT(*) AS headcount FROM employees e JOIN departments d ON e.department_id=d.id GROUP BY d.name'],
 ['Plan','EXPLAIN QUERY PLAN SELECT * FROM employees WHERE salary BETWEEN 70000 AND 71000']
];
export function SqlPanel({state,run,benchmark,save}:{state:SqlState;run:(sql:string)=>void;benchmark:()=>void;save:(kind:'sql',title:string,notes:string,data:Record<string,unknown>)=>void}){
 const [query,setQuery]=useState(templates[1][1]);
 const [notes,setNotes]=useState('');
 const result=state.queryResult,analysis=state.benchmark;
 return <div className="side-section sql-panel">
  <div className="lab-intro"><span className="lab-logo"><Database size={20}/></span><div><strong>SQL Laboratory</strong><small>12,000 employees · 5 departments · local SQLite/Wasm</small></div></div>
  <details className="sql-schema-guide"><summary>What database am I querying? See tables & columns</summary>
    <p><strong>employees</strong> — id, name, department_id, salary, joined (12,000 example rows)</p>
    <p><strong>departments</strong> — id, name (5 example rows)</p>
    <p>Use <code>employees.department_id = departments.id</code> to join the two tables. This is sample data inside your browser, not data from the website you are visiting.</p>
  </details>
  <div className="sql-templates">{templates.map(([name,example])=><button key={name} onClick={()=>setQuery(example)}>{name}</button>)}</div>
  <label className="field-label">SQL editor (read-only SELECT)
   <textarea rows={7} spellCheck={false} value={query} onChange={event=>setQuery(event.target.value)}/></label>
  <button className="primary-action" onClick={()=>run(query)}><Play size={14}/> Execute SQL</button>
  {state.error&&<div className="lab-error" role="alert">{state.error}</div>}
  {state.status==='running'&&<div className="query-skeleton"><Skeleton width={138} height={13}/>{Array.from({length:5},(_,i)=><div key={i}><Skeleton height={15} width="28%"/><Skeleton height={15} width="24%"/><Skeleton height={15} width="33%"/></div>)}</div>}
  {result&&<div className="sim-result">
   <div className="section-label">Query result · {result.durationMs} ms · {result.tokenCount} tokens</div>
   <div className="sql-results-scroll"><table className="sim-table"><thead><tr>{result.columns.map((c,i)=><th key={i}>{c}</th>)}</tr></thead><tbody>{result.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{String(cell??'NULL')}</td>)}</tr>)}</tbody></table></div>
   {result.limited&&<p className="exp-footnote">Output capped at 200 rows.</p>}
   {result.ast&&<div className="systems-info"><strong>Our SQL AST parser:</strong> {result.ast.explanation}</div>}
   <strong className="small-heading">SQLite query plan</strong>
   <p className="sql-plan-hint">SCAN means SQLite reads rows from a table. SEARCH USING INDEX means an index helps locate matching rows.</p>
   <div className="query-plan">{result.plan.map((node,i)=><div key={i}>{String(node[3]??node.join(' '))}</div>)}</div>
  </div>}
  <div className="lab-history-head"><span><BarChart3 size={15}/> Indexing experiment</span></div>
  <p className="lab-copy">Compare identical indexed and unindexed 12,000-row datasets using real SQLite plans and median execution timings.</p>
  <button className="primary-action" onClick={benchmark}><BarChart3 size={14}/> Run index benchmark</button>
  {analysis&&<div className="sim-result">
    <div className="exp-compare">
      <div><small>Without index</small><strong>{analysis.before.medianMs} <em>ms</em></strong></div>
      <div><small>With index</small><strong>{analysis.after.medianMs} <em>ms</em></strong></div>
    </div>
    <p className="lab-copy">Matched rows: {analysis.before.count} / {analysis.after.count}</p>
    <div className="query-plan"><strong>No index</strong>{analysis.before.plan.map((p,i)=><p key={i}>{p[3]}</p>)}
    <strong>With index</strong>{analysis.after.plan.map((p,i)=><p key={i}>{p[3]}</p>)}</div>
    <p className="exp-footnote">{analysis.note}</p>
    <label className="field-label">Report notes<textarea rows={3} value={notes} onChange={e=>setNotes(e.target.value)} maxLength={2000}/></label>
    <button className="primary-action" onClick={()=>save('sql','SQL index performance',notes,analysis)}><Save size={14}/> Save to workspace</button>
   </div>}
  <p className="privacy-note">Runs only in an isolated demo database, never in your browser storage.</p>
 </div>;
}

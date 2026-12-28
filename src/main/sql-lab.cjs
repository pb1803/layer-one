'use strict';
const path=require('node:path');
const {performance}=require('node:perf_hooks');
const {lexSql,parseReadOnly}=require('./sql-parser.cjs');
const {parseSelectAst,summarizeAst}=require('./sql-ast.cjs');
const init=require('sql.js');
let sqlPromise;
function engine(){return sqlPromise??(sqlPromise=init({locateFile:f=>path.join(path.dirname(require.resolve('sql.js/dist/sql-wasm.js')),f)}));}
function seed(db){
 db.run('CREATE TABLE employees(id INTEGER PRIMARY KEY,name TEXT NOT NULL,department_id INTEGER NOT NULL,salary INTEGER NOT NULL,joined INTEGER NOT NULL)');
 db.run('CREATE TABLE departments(id INTEGER PRIMARY KEY,name TEXT NOT NULL)');
 db.run("INSERT INTO departments VALUES(1,'Engineering'),(2,'Design'),(3,'Operations'),(4,'Research'),(5,'Support')");
 db.run('BEGIN');const insert=db.prepare('INSERT INTO employees VALUES(?,?,?,?,?)');
 try{for(let id=1;id<=12000;id++)insert.run([id,'Employee '+id,id%5+1,32000+(id*977)%130000,2017+id%10]);}
 finally{insert.free();db.run('COMMIT');}
}
async function createSqlLab(){
 const SQL=await engine(),db=new SQL.Database();seed(db);
 function result(query,limit=200){
  const stmt=db.prepare(query);const rows=[];
  try{const columns=stmt.getColumnNames();while(rows.length<limit&&stmt.step())rows.push(stmt.get());return {columns,rows,limited:rows.length===limit};}
  finally{stmt.free();}
 }
 function execute(input){
  const parsed=parseReadOnly(input);
  const start=performance.now();
  const isExplain=parsed.explain;
  const query=isExplain?parsed.sql.replace(/^EXPLAIN\s+QUERY\s+PLAN\s+/i,''):parsed.sql;
  const ast=parseSelectAst(query);
  const structure=summarizeAst(ast);
  const plan=result('EXPLAIN QUERY PLAN '+query).rows;
  const data=isExplain?{columns:['id','parent','notused','detail'],rows:plan,limited:false}:result(parsed.sql);
  return {...data,plan,sql:parsed.sql,tokenCount:parsed.tokens.length,ast:structure,durationMs:Number((performance.now()-start).toFixed(3))};
 }
 function benchmark(){
  const a=new SQL.Database(),b=new SQL.Database();
  try{
   seed(a);seed(b);b.run('CREATE INDEX idx_salary ON employees(salary)');
   const query='SELECT COUNT(*) FROM employees WHERE salary BETWEEN 70000 AND 71000';
   function measure(db){
    const samples=[];let count=0;
    for(let i=0;i<9;i++){const start=performance.now();const stmt=db.prepare(query);try{stmt.step();count=stmt.get()[0];}finally{stmt.free();}samples.push(performance.now()-start);}
    const timedSamplesMs=samples.slice(1).map(ms=>Number(ms.toFixed(6)));
    const sorted=timedSamplesMs.slice().sort((x,y)=>x-y);
    return {medianMs:Number(((sorted[3]+sorted[4])/2).toFixed(3)),timedSamplesMs,count,plan:db.exec('EXPLAIN QUERY PLAN '+query)[0].values.map(row=>row.map(String))};
   }
   const before=measure(a),after=measure(b);
   return {query,rows:12000,before,after,ratio:after.medianMs>0?Number((before.medianMs/after.medianMs).toFixed(2)):null,
    note:'Eight timed runs after warmup. Local SQL.js benchmarks depend on CPU scheduling and cache.'};
  }finally{a.close();b.close();}
 }
 return {execute,benchmark,close:()=>db.close()};
}
module.exports={createSqlLab,lexSql,parseReadOnly};

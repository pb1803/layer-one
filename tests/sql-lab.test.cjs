'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {lexSql,parseReadOnly}=require('../src/main/sql-parser.cjs');
const {createSqlLab}=require('../src/main/sql-lab.cjs');
test('handwritten SQL lexer handles comments and escaped quotes',()=>{const t=lexSql("/* hi */ SELECT 'don''t' --comment\n FROM employees");assert.equal(t[0].value,'SELECT');assert.equal(t[1].value,"'don''t'");});
test('read-only parser rejects unsafe and multiple statements',()=>{for(const q of ['DROP TABLE employees','SELECT 1; DELETE FROM employees','PRAGMA table_info(employees)','SELECT 1;SELECT 2'])assert.throws(()=>parseReadOnly(q));});
test('SQL executes joins and produces actual query plans',async()=>{const lab=await createSqlLab();try{const r=lab.execute('SELECT d.name, COUNT(*) FROM employees e JOIN departments d ON e.department_id=d.id GROUP BY d.name');assert.equal(r.rows.length,5);assert.equal(r.rows.reduce((s,row)=>s+row[1],0),12000);assert.ok(r.plan.length>0);}finally{lab.close();}});
test('index benchmark agrees on result and changes SQLite query plan',async()=>{const lab=await createSqlLab();try{const r=lab.benchmark();assert.equal(r.before.count,r.after.count);assert.match(r.after.plan.flat().join(' '),/INDEX/i);}finally{lab.close();}});

test('SQLite index benchmark returns eight measured timings per condition',async()=>{
 const lab=await createSqlLab();
 try{
  const r=lab.benchmark();
  assert.equal(r.before.timedSamplesMs.length,8);
  assert.equal(r.after.timedSamplesMs.length,8);
  assert.ok(r.before.timedSamplesMs.every(x=>Number.isFinite(x)&&x>=0));
  assert.ok(r.after.timedSamplesMs.every(x=>Number.isFinite(x)&&x>=0));
  assert.equal(r.before.count,r.after.count);
 }finally{lab.close();}
});

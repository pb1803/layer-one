'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createSqlRunner}=require('../src/main/sql-runner.cjs');
test('SQL worker can query and benchmark without running SQLite on main thread',async()=>{
 const runner=createSqlRunner({timeoutMs:20000});
 try{
  await runner.ready;
  const result=await runner.execute('SELECT COUNT(*) FROM employees');
  assert.equal(result.rows[0][0],12000);
  const benchmark=await runner.benchmark();
  assert.equal(benchmark.before.count,benchmark.after.count);
  await assert.rejects(()=>runner.execute('DROP TABLE employees'),/Read-only/);
 }finally{runner.close();}
});

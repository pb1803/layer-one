'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {parseSelectAst,summarizeAst}=require('../src/main/sql-ast.cjs');
test('parses SELECT, projection aliases, joins, grouping and order',()=>{
 const ast=parseSelectAst('SELECT d.name AS department, COUNT(*) AS headcount FROM employees e JOIN departments d ON e.department_id=d.id GROUP BY d.name ORDER BY headcount DESC LIMIT 10');
 assert.equal(ast.kind,'select');assert.equal(ast.joins.length,1);assert.equal(ast.columns[1].value.name,'COUNT');
 assert.equal(ast.groupBy.length,1);assert.equal(ast.limit,10);
 assert.match(summarizeAst(ast).explanation,/join/);
});
test('parses BETWEEN, arithmetic, and read-only filtering',()=>{
 const ast=parseSelectAst('SELECT name,salary FROM employees WHERE salary BETWEEN 70000 AND 71000 ORDER BY salary DESC LIMIT 20');
 assert.equal(ast.where.kind,'between');assert.equal(ast.orderBy[0].direction,'DESC');
});
test('rejects SQL mutations, multiple statements, unknown tables and unsafe functions',()=>{
 for(const sql of ['DELETE FROM employees','SELECT * FROM users','SELECT randomblob(999999) FROM employees','SELECT * FROM employees; DROP TABLE employees','SELECT id FROM employees UNION SELECT name FROM departments']){
  assert.throws(()=>parseSelectAst(sql));
 }
});
test('rejects malformed SQL with character position',()=>{
 assert.throws(()=>parseSelectAst('SELECT FROM employees'),/at character/);
 assert.throws(()=>parseSelectAst('SELECT id FROM employees WHERE ('),/at character/);
});

'use strict';
const {lexSql}=require('./sql-parser.cjs');
const TABLES=new Set(['EMPLOYEES','DEPARTMENTS']);
const FUNCTIONS=new Set(['COUNT','SUM','AVG','MIN','MAX','ROUND','ABS','COALESCE','LENGTH','UPPER','LOWER']);
const COMP=new Set(['=','<','>','<=','>=','<>','!=','LIKE']);
const BREAK=new Set(['FROM','WHERE','GROUP','HAVING','ORDER','LIMIT','OFFSET','JOIN','INNER','LEFT','RIGHT','FULL','CROSS','ON','UNION']);
function parseSelectAst(input){
 const tokens=lexSql(input).filter(x=>x.value!==';');
 if(tokens.length>600)throw Error('SQL AST token budget exceeded');
 let i=0;
 const peek=()=>tokens[i],word=()=>peek()?.value.toUpperCase(),value=()=>peek()?.value;
 function err(message){const token=peek();throw Error(message+' at character '+(token?.start??input.length));}
 function match(text){if(word()===text){i++;return true;}return false;}
 function need(text){if(!match(text))err('Expected '+text);}
 function name(){const token=peek();if(!token||!['word','identifier'].includes(token.kind))err('Expected identifier');
  i++;return token.value.replace(/^["`]|["`]$/g,'');}
 function primary(){
  if(match('(')){const x=expression();need(')');return {kind:'group',expr:x};}
  if(value()==='*'){i++;return {kind:'star'};}
  if(peek()?.kind==='number'){const token=peek();if(!/^\d+(?:\.\d+)?$/.test(token.value))err('Invalid number');i++;return {kind:'literal',value:Number(token.value)};}
  if(peek()?.kind==='string'){const token=peek();i++;return {kind:'literal',value:token.value};}
  if(match('-'))return {kind:'unary',operator:'-',expr:primary()};
  if(match('+'))return {kind:'unary',operator:'+',expr:primary()};
  if(match('NOT'))return {kind:'unary',operator:'NOT',expr:primary()};
  if(peek()?.kind==='word'||peek()?.kind==='identifier'){
   const first=name();
   if(match('(')){
    if(!FUNCTIONS.has(first.toUpperCase()))throw Error('Function not supported in read-only SQL Lab: '+first);
    const args=[];
    if(!match(')')){do{args.push(expression());}while(match(','));need(')');}
    return {kind:'call',name:first.toUpperCase(),args};
   }
   if(match('.'))return {kind:'column',table:first,column:name()};
   return {kind:'column',name:first};
  }
  err('Expected SQL expression');
 }
 function mul(){let x=primary();while(['*','/','%'].includes(value())){const op=value();i++;x={kind:'binary',operator:op,left:x,right:primary()};}return x;}
 function add(){let x=mul();while(['+','-'].includes(value())){const op=value();i++;x={kind:'binary',operator:op,left:x,right:mul()};}return x;}
 function compare(){
  let x=add();
  while(true){
   if(match('BETWEEN')){const low=add();need('AND');const high=add();x={kind:'between',value:x,low,high};continue;}
   if(match('IS')){const negated=match('NOT');need('NULL');x={kind:'is-null',value:x,negated};continue;}
   if(match('IN')){need('(');const values=[];do{values.push(expression());}while(match(','));need(')');x={kind:'in',value:x,values};continue;}
   let op=value();
   if(['<','>','!'].includes(op)&&['=','>'].includes(tokens[i+1]?.value)){i+=2;op+=tokens[i-1].value;}
   else if(COMP.has(String(op).toUpperCase())){i++;}
   else break;
   x={kind:'compare',operator:op,left:x,right:add()};
  }
  return x;
 }
 function and(){let x=compare();while(match('AND'))x={kind:'logical',operator:'AND',left:x,right:compare()};return x;}
 function expression(){let x=and();while(match('OR'))x={kind:'logical',operator:'OR',left:x,right:and()};return x;}
 function list(){const entries=[];do{entries.push(expression());}while(match(','));return entries;}
 function projection(){
  const value=expression();
  let alias=null;
  if(match('AS'))alias=name();
  else if(peek()?.kind==='word'&&!BREAK.has(word())&&value?.kind!=='star'&&!['ASC','DESC'].includes(word()))alias=name();
  return {value,alias};
 }
 function table(){
  const table=name();
  if(!TABLES.has(table.toUpperCase()))throw Error('Only employees and departments demo tables are available: '+table);
  let alias=null;
  if(match('AS'))alias=name();
  else if(peek()?.kind==='word'&&!BREAK.has(word()))alias=name();
  return {table,alias};
 }
 need('SELECT');const distinct=match('DISTINCT');
 const columns=[];do{columns.push(projection());}while(match(','));
 need('FROM');const from=table();const joins=[];
 while(['JOIN','INNER','LEFT','CROSS'].includes(word())){
  const mode=match('INNER')?'INNER':match('LEFT')?'LEFT':match('CROSS')?'CROSS':'INNER';
  need('JOIN');const joined=table();
  const on=mode==='CROSS'?null:(need('ON'),expression());
  joins.push({mode,...joined,on});
  if(joins.length>5)err('Too many joins');
 }
 const where=match('WHERE')?expression():null;
 let groupBy=[];if(match('GROUP')){need('BY');groupBy=list();}
 const having=match('HAVING')?expression():null;
 let orderBy=[];if(match('ORDER')){need('BY');do{const item=expression();const direction=match('DESC')?'DESC':match('ASC')?'ASC':'ASC';orderBy.push({expression:item,direction});}while(match(','));}
 let limit=null,offset=null;
 if(match('LIMIT')){
  const n=peek();if(n?.kind!=='number'||!/^[0-9]+$/.test(n.value))err('LIMIT requires an integer');
  limit=Number(n.value);i++;
  if(limit>100000)throw Error('SQL LIMIT exceeds safety maximum');
  if(match('OFFSET')){
   const n2=peek();if(n2?.kind!=='number'||!/^[0-9]+$/.test(n2.value))err('OFFSET requires an integer');
   offset=Number(n2.value);i++;
  }
 }
 if(i!==tokens.length)err('Unsupported SQL clause or trailing token');
 return {kind:'select',distinct,columns,from,joins,where,groupBy,having,orderBy,limit,offset,tokenCount:tokens.length};
}
function summarizeAst(ast){
 const joins=ast.joins.length,predicates=ast.where?1:0;
 return {tables:[ast.from.table,...ast.joins.map(x=>x.table)],joins,hasFilter:Boolean(ast.where),
  hasGrouping:ast.groupBy.length>0,hasOrdering:ast.orderBy.length>0,limit:ast.limit,
  explanation:['Reads from '+ast.from.table+(joins?' with '+joins+' join(s)':''),
   predicates?'Filters rows before returning results':'No WHERE filter',
   ast.groupBy.length?'Groups results by '+ast.groupBy.length+' expression(s)':'No grouping',
   ast.orderBy.length?'Sorts by '+ast.orderBy.length+' expression(s)':'No explicit sort',
   ast.limit===null?'No SQL LIMIT (UI results capped at 200 rows)':'SQL LIMIT '+ast.limit].join('. ')+'.'};
}
module.exports={parseSelectAst,summarizeAst};

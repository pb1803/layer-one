'use strict';
function lexSql(input){
 if(typeof input!=='string'||input.length>5000)throw Error('SQL too long');
 const tokens=[];let i=0;
 while(i<input.length){
  const start=i,c=input[i];
  if(/\s/.test(c)){i++;continue;}
  if(c==='-'&&input[i+1]==='-'){i+=2;while(i<input.length&&input[i]!=='\n')i++;continue;}
  if(c==='/'&&input[i+1]==='*'){i+=2;while(i<input.length&&!(input[i]==='*'&&input[i+1]==='/'))i++;if(i===input.length)throw Error('Unterminated comment');i+=2;continue;}
  if(c==="'"||c==='"'||c==='\x60'){
   i++;let done=false;
   while(i<input.length){if(input[i]===c){if(input[i+1]===c){i+=2;continue;}i++;done=true;break;}i++;}
   if(!done)throw Error('Unterminated quoted literal');
   tokens.push({kind:c==="'"?'string':'identifier',value:input.slice(start,i),start,end:i});continue;
  }
  if(/[a-zA-Z_]/.test(c)){i++;while(i<input.length&&/[a-zA-Z0-9_]/.test(input[i]))i++;tokens.push({kind:'word',value:input.slice(start,i),start,end:i});continue;}
  if(/[0-9]/.test(c)){i++;while(i<input.length&&/[0-9.]/.test(input[i]))i++;tokens.push({kind:'number',value:input.slice(start,i),start,end:i});continue;}
  if('(),.*=<>!+-/%?;|:'.includes(c)){i++;tokens.push({kind:'symbol',value:c,start,end:i});continue;}
  throw Error('Unsupported character at '+i);
 }
 return tokens;
}
function parseReadOnly(input){
 const tokens=lexSql(input);
 if(!tokens.length)throw Error('Enter a SQL query');
 const semis=tokens.filter(x=>x.value===';');
 if(semis.length>1||(semis.length&&tokens.at(-1).value!==';'))throw Error('Only one statement is supported');
 const parts=semis.length?tokens.slice(0,-1):tokens;
 if(!parts.length)throw Error('Enter a SQL query');
 const first=parts[0].value.toUpperCase();
 if(first==='EXPLAIN'){
  if(parts.length<4||parts[1].value.toUpperCase()!=='QUERY'||parts[2].value.toUpperCase()!=='PLAN'||parts[3].value.toUpperCase()!=='SELECT')throw Error('Use EXPLAIN QUERY PLAN SELECT ...');
 }else if(first!=='SELECT')throw Error('Read-only SELECT statements only');
 const denied=new Set(['ATTACH','DETACH','PRAGMA','VACUUM','LOAD_EXTENSION']);
 if(parts.some(t=>t.kind==='word'&&denied.has(t.value.toUpperCase())))throw Error('Unsafe SQL token');
 return {sql:input.trim().replace(/;\s*$/,''),tokens,explain:first==='EXPLAIN'};
}
module.exports={lexSql,parseReadOnly};

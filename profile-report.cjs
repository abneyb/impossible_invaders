#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
try{
 const file=process.argv[2];if(!file)throw Error('Usage: node profile-report.cjs <file.cpuprofile>');
 const p=JSON.parse(fs.readFileSync(file,'utf8')), nodes=new Map(p.nodes.map(n=>[n.id,n.callFrame])), totals=new Map();
 for(const id of p.samples||[]){
  const f=nodes.get(id);if(!f)continue;
  const key=JSON.stringify([f.functionName||'(anonymous)',f.url,f.lineNumber+1]);
  totals.set(key,(totals.get(key)||0)+1);
 }
 const n=p.samples?.length||0;
 console.table([...totals].sort((a,b)=>b[1]-a[1]).slice(0,20).map(([k,count])=>{
  const [functionName,url,line]=JSON.parse(k);return {functionName,samples:count,percent:(100*count/n).toFixed(1),source:url||'',line};
 }));
 console.log('Self samples, approximate share of sampled CPU time; anonymous callbacks are distinguished by source line.');
}catch(e){console.error(e.message);process.exitCode=1;}

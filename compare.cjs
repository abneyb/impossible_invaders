#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const median=a=>{a=[...a].sort((x,y)=>x-y);return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null;};
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const sum=a=>a.reduce((x,y)=>x+y,0);
function read(file){
 const rows=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim()).map(JSON.parse);
 const bySeed=new Map();
 for(const r of rows){
  if(!Number.isInteger(r.seed)||bySeed.has(r.seed))throw Error(file+': missing or duplicate seed '+r.seed);
  bySeed.set(r.seed,r);
 }
 const configs=new Set(rows.filter(r=>r.simulation).map(r=>JSON.stringify([r.simulation.sourceHash,r.simulation.engine,r.simulation.difficulty,r.simulation.frameCap,r.simulation.node])));
 if(configs.size>1)throw Error(file+': mixed simulator configurations');
 return {file,bySeed,rows};
}
function summarize(rows){
 const completed=rows.filter(r=>r.mode==='over'), totals=completed.map(r=>r.mission?.total).filter(Boolean);
 const times=rows.map(r=>r.simulation?.elapsedMs).filter(Number.isFinite);
 const metric=k=>completed.length>0&&totals.length===completed.length&&totals.every(t=>Number.isFinite(t[k]))?sum(totals.map(t=>t[k])):null;
 const attempts=metric('interceptAttempts'),success=metric('interceptSuccess'),seconds=metric('seconds'),lost=metric('lifeLost');
 return {missions:rows.length,completed:completed.length,frameCapped:rows.length-completed.length,
  meanLevel:mean(completed.map(r=>r.level)),medianLevel:median(completed.map(r=>r.level)),maxLevel:completed.length?Math.max(...completed.map(r=>r.level)):null,medianScore:median(completed.map(r=>r.score)),
  reachPercent:Object.fromEntries([20,25,30,35,40,45,50,60,70].map(l=>[l,rows.length?100*rows.filter(r=>r.level>=l).length/rows.length:null])),
  medianLives:median(completed.map(r=>r.lives)),invasions:completed.filter(r=>r.mission?.cause==='Alien invasion').length,
  jwstHits:metric('jwstHits'),lifeLost:lost,lifeLostPer10ActiveMinutes:seconds?600*lost/seconds:null,lossFreeMissions:completed.filter(r=>r.lives===3).length,ufoKills:metric('ufoKills'),sentinelLaunch:metric('sentinelLaunch'),
  sentinelKills:metric('sentinelKills'),killsPerSentinel:metric('sentinelLaunch')?metric('sentinelKills')/metric('sentinelLaunch'):null,
  interceptKills:metric('interceptKills'),interceptAttempts:attempts,interceptSuccess:success,interceptFailed:metric('interceptFailed'),interceptAccuracy:attempts?100*success/attempts:null,
  emergencyInterceptAttempts:metric('emergencyInterceptAttempts'),emergencyInterceptSuccess:metric('emergencyInterceptSuccess'),emergencyInterceptFailed:metric('emergencyInterceptFailed'),medianShotsPerSecond:median(totals.filter(t=>t.seconds>0).map(t=>t.playerShots/t.seconds)),
  medianKillsPerSecond:median(totals.filter(t=>t.seconds>0).map(t=>t.alienKills/t.seconds)),
  medianMissionWallSeconds:median(times.map(t=>t/1000)),
  meanAiTickMs:mean(totals.filter(t=>t.ticks>0).map(t=>t.ms/t.ticks))};
}
try{
 const files=process.argv.slice(2);if(files.length<2)throw Error('Usage: node compare.cjs results1.jsonl results2.jsonl [...]');
 const inputs=files.map(read);
 const seeds=[...inputs[0].bySeed.keys()].filter(s=>inputs.every(x=>x.bySeed.has(s))).sort((a,b)=>a-b);
 const completeSeeds=seeds.filter(s=>inputs.every(x=>x.bySeed.get(s).mode==='over'));
 const configs=inputs.flatMap(x=>x.rows.slice(0,1).map(r=>r.simulation).filter(Boolean));
 if(new Set(configs.map(c=>c.difficulty)).size>1||new Set(configs.map(c=>c.frameCap)).size>1)
  throw Error('Input frame caps or difficulties differ; use like-for-like configurations');
 const reference=inputs[0];
 console.log(JSON.stringify({commonSeeds:seeds,pairedCompletedSeeds:completeSeeds,warning:'Gameplay comparisons use only seeds completed in every file; frame-capped results reported separately. Older JSONL files lack configuration metadata; confirm settings manually.',
  files:inputs.map(x=>({file:x.file,all:summarize(x.rows),common:summarize(seeds.map(s=>x.bySeed.get(s))),paired:summarize(completeSeeds.map(s=>x.bySeed.get(s))),
   pairedVsFirst:{medianLevelDelta:median(completeSeeds.map(s=>x.bySeed.get(s).level-reference.bySeed.get(s).level)),
    medianScoreDelta:median(completeSeeds.map(s=>x.bySeed.get(s).score-reference.bySeed.get(s).score)),
    higherLevel:completeSeeds.filter(s=>x.bySeed.get(s).level>reference.bySeed.get(s).level).length,
    equalLevel:completeSeeds.filter(s=>x.bySeed.get(s).level===reference.bySeed.get(s).level).length,
    lowerLevel:completeSeeds.filter(s=>x.bySeed.get(s).level<reference.bySeed.get(s).level).length}}))},null,2));
}catch(e){console.error(e.message);process.exitCode=1;}

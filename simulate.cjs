#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {Worker,isMainThread,parentPort,workerData} = require('node:worker_threads');
const {performance} = require('node:perf_hooks');
const {isDeepStrictEqual} = require('node:util');
const {loadGame,createRunner,comparable} = require('./engine.cjs');
const VERSION = '1.1';
const stderr = s => process.stderr.write(s+'\n');

if (!isMainThread) {
  const run = createRunner(workerData.game,workerData.engine);
  parentPort.on('message', job => {
    try {
      let last = 0;
      const result = run({...job,progress:p=>{
        const now=performance.now();
        if (now-last>=1000) {last=now;parentPort.postMessage({kind:'progress',seed:job.seed,...p});}
      }});
      parentPort.postMessage({kind:'result',result});
    } catch (e) {parentPort.postMessage({kind:'error',error:e.stack||String(e)});}
  });
} else {
  main().catch(e=>{stderr('ERROR: '+e.message);process.exitCode=process.exitCode||1;});
}

function parse(argv) {
  const flags = new Set(['resume','verify','profile','help']);
  const opts = new Set(['game','missions','seed','workers','output','engine','frames','difficulty','profile-output','benchmark-workers']);
  const o={};
  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if(!arg.startsWith('--')) throw Error('Unknown argument: '+arg);
    const name=arg.slice(2);
    if(Object.hasOwn(o,name)) throw Error('Repeated option: '+arg);
    if(flags.has(name)) o[name]=true;
    else if(opts.has(name)&&i+1<argv.length&&!argv[i+1].startsWith('--')) o[name]=argv[++i];
    else throw Error('Unknown option or missing value: '+arg);
  }
  return o;
}
function integer(value,name,min,max) {
  const n=Number(value);
  if(!/^\d+$/.test(String(value))||!Number.isSafeInteger(n)||n<min||n>max) throw Error(name+' must be an integer from '+min+' to '+max);
  return n;
}
function settings(o) {
  const modes=[o.verify,o.profile,o['benchmark-workers']].filter(Boolean);
  if(modes.length>1) throw Error('Choose only one of --verify, --profile, --benchmark-workers');
  const engine=o.engine||'native',difficulty=o.difficulty||'maximum';
  if(!['native','vm'].includes(engine)) throw Error('--engine must be native or vm');
  if(!['rookie','advanced','expert','maximum'].includes(difficulty)) throw Error('Invalid difficulty');
  const frames=integer(o.frames??(modes.length?1200:216000),'--frames',1,21600000);
  const seed=integer(o.seed??42,'--seed',0,4294967295);
  const missions=integer(o.missions??(o['benchmark-workers']?24:1),'--missions',1,1000000);
  if(seed+missions-1>4294967295) throw Error('Seed range overflows uint32');
  const parallel=os.availableParallelism?.()||os.cpus().length;
  const workers=integer(o.workers??Math.max(1,Math.floor(parallel/3)),'--workers',1,256);
  if(o.resume&&!o.output) throw Error('--resume requires --output');
  if(modes.length&&(o.resume||o.output)) throw Error('Special modes do not accept --output or --resume');
  if((o.verify||o.profile)&&missions!==1) throw Error('--verify and --profile operate on one mission; use --seed to select it');
  if(o['profile-output']&&!o.profile) throw Error('--profile-output requires --profile');
  return {game:loadGame(o.game||'.'),engine,difficulty,frames,seed,missions,workers};
}

function openOutput(o,s) {
  if(!o.output) return {done:new Set(),write:r=>process.stdout.write(JSON.stringify(r)+'\n'),close(){}};
  const file=path.resolve(o.output), lock=file+'.lock';
  let lockFd;
  try {lockFd=fs.openSync(lock,'wx');} catch(e){throw Error('Cannot acquire output lock '+lock+': '+e.message);}
  let fd=null;
  function close(){if(fd!==null){fs.closeSync(fd);fd=null;} if(lockFd!==null){fs.closeSync(lockFd);lockFd=null;fs.unlinkSync(lock);}}
  try {
    fs.writeFileSync(lockFd,JSON.stringify({pid:process.pid,started:new Date().toISOString()}));
    const done=new Set();
    if(o.resume) {
      if(!fs.existsSync(file)) throw Error('Resume file does not exist: '+file);
      const data=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
      for(const [i,line] of data.split(/\r?\n/).entries()){
        if(!line.trim()) continue;
        let r;
        try{r=JSON.parse(line);}catch(e){throw Error('Invalid JSON on line '+(i+1)+'; preserve the file, then inspect/repair the incomplete record before resuming.');}
        const m=r.simulation;
        if(!m||m.sourceHash!==s.game.sourceHash||m.engine!==s.engine||m.frameCap!==s.frames||m.difficulty!==s.difficulty||m.node!==process.version||m.runnerVersion!==VERSION)
          throw Error('Resume settings/source/Node or runner version mismatch on line '+(i+1));
        if(!Number.isInteger(r.seed)||r.seed<s.seed||r.seed>=s.seed+s.missions||done.has(r.seed))
          throw Error('Out-of-range or duplicate seed on line '+(i+1));
        done.add(r.seed);
      }
      fd=fs.openSync(file,'a');
      if(data.length&&!data.endsWith('\n')) fs.writeSync(fd,'\n');
    } else fd=fs.openSync(file,'wx'); // never overwrite
    return {done,write(r){fs.writeSync(fd,JSON.stringify(r)+'\n');fs.fsyncSync(fd);},close};
  } catch(e){close();throw e;}
}

// Bounded worker pool. Each worker reuses its compiled source, not mission state.
// Only the parent appends results, immediately, in completion order.
async function batch(s,seeds,onResult,quiet=false) {
  if(!seeds.length)return {elapsedMs:0,completed:0,frames:0};
  const began=performance.now(), active=new Map(), pool=[], concurrency=Math.min(s.workers,seeds.length);
  let next=0,completed=0,frames=0,failure=null,interrupted=false;
  let signal;
  const work=new Promise((resolve,reject)=>{
    const stop=err=>{if(!failure)failure=err;reject(err);};
    signal=()=>{interrupted=true;stop(new Error('Interrupted; completed mission records are retained. Resume with the same settings.'));};
    process.once('SIGINT',signal);
    process.once('SIGTERM',signal);
    function dispatch(w) {
      if(next>=seeds.length){active.delete(w);if(completed===seeds.length)resolve();return;}
      const seed=seeds[next++];active.set(w,{seed,frames:0,level:1,score:0,lives:3,started:performance.now()});
      w.postMessage({seed,frames:s.frames,difficulty:s.difficulty});
    }
    for(let i=0;i<concurrency;i++) {
      const w=new Worker(__filename,{workerData:{game:s.game,engine:s.engine}});
      pool.push(w);
      w.on('error',stop);
      w.on('exit',code=>{if(!failure&&active.has(w))stop(new Error('Worker exited unexpectedly ('+code+')'));});
      w.on('message',m=>{
        if(failure)return;
        try{
          if(m.kind==='progress')Object.assign(active.get(w),m);
          else if(m.kind==='error')stop(new Error(m.error));
          else if(m.kind==='result'){
            const r=m.result; r.simulation.runnerVersion=VERSION;
            onResult(r);completed++;frames+=r.frames;
            if(!quiet)stderr(`[${completed}/${seeds.length}] seed ${r.seed}: level ${r.level}, score ${r.score}, ${r.mode==='over'?'complete':'frame cap'}, ${(r.simulation.elapsedMs/1000).toFixed(2)}s`);
            dispatch(w);
          }
        }catch(e){stop(e);}
      });
      dispatch(w);
    }
  });
  const timer=setInterval(()=>{
    if(quiet)return;
    const details=[...active.values()].map(p=>`${p.seed}:L${p.level}/F${p.frames}/${p.lives}HP`).join('  ');
    stderr(`Progress ${completed}/${seeds.length} · ${(performance.now()-began)/1000|0}s · active ${active.size} · ${details}`);
  },5000);
  try{await work;}
  finally{
    clearInterval(timer);process.removeListener('SIGINT',signal);process.removeListener('SIGTERM',signal);
    await Promise.allSettled(pool.map(w=>w.terminate()));
    if(interrupted)process.exitCode=130;
  }
  return {elapsedMs:performance.now()-began,completed,frames};
}
const help=`Impossible Invaders Headless Simulation Engine ${VERSION}
Usage: node simulate.cjs --game <extracted game directory> [options]
  --missions N        count (default 1)
  --seed N            first uint32 seed (default 42)
  --workers N         parallel missions (default logical CPUs / 3, rounded down)
  --frames N          frame cap (default 216000; special modes 1200)
  --engine native|vm  native recommended; vm is reference
  --difficulty maximum|expert|advanced|rookie  (default maximum)
  --output FILE       append completed JSONL records; refuses existing file
  --resume            resume existing --output (same settings; may extend seed range)
  --verify            one native vs VM run, compare gameplay trace and metrics
  --profile           one mission, save V8 CPU profile (default invaders.cpuprofile)
  --profile-output FILE  custom CPU profile filename
  --benchmark-workers 1,2,4,8,16,24  compare throughput (default 24 missions)
  --help
No npm dependencies. Native engine executes trusted local game code without VM isolation.
`;

async function main(){
  const o=parse(process.argv.slice(2));if(o.help){console.log(help);return;}
  const s=settings(o);
  stderr(`Headless Engine ${VERSION} · Node ${process.version} · ${os.availableParallelism?.()||os.cpus().length} logical CPUs · source ${s.game.sourceHash.slice(0,12)}`);
  const job={seed:s.seed,frames:s.frames,difficulty:s.difficulty};
  if(o.verify){
    const native=createRunner(s.game,'native')({...job,verify:true});
    stderr(`Native: ${(native.simulation.elapsedMs/1000).toFixed(3)} s; starting VM reference...`);
    const vm=createRunner(s.game,'vm')({...job,verify:true});
    const match=isDeepStrictEqual(comparable(native),comparable(vm));
    console.log(JSON.stringify({match,seed:s.seed,frames:native.frames,level:native.level,score:native.score,
      nativeMs:native.simulation.elapsedMs,vmMs:vm.simulation.elapsedMs,speedup:vm.simulation.elapsedMs/native.simulation.elapsedMs,
      nativeDigest:native.traceDigest,vmDigest:vm.traceDigest,...(!match?{native:comparable(native),vm:comparable(vm)}:{})},null,2));
    if(!match)process.exitCode=2;
    return;
  }
  if(o.profile){
    const file=path.resolve(o['profile-output']||'invaders.cpuprofile');
    const fd=fs.openSync(file,'wx');
    const inspector=require('node:inspector'),session=new inspector.Session();session.connect();
    const post=(method,params={})=>new Promise((resolve,reject)=>session.post(method,params,(err,res)=>err?reject(err):resolve(res)));
    try{
      const run=createRunner(s.game,s.engine);
      await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:1000});await post('Profiler.start');
      const r=run(job);const {profile}=await post('Profiler.stop');
      fs.writeFileSync(fd,JSON.stringify(profile));r.simulation.runnerVersion=VERSION;
      console.log(JSON.stringify(r));stderr('CPU profile saved: '+file);
    }finally{session.disconnect();fs.closeSync(fd);}
    return;
  }
  if(o['benchmark-workers']){
    const list=o['benchmark-workers'].split(',').map(x=>integer(x,'worker count',1,256));
    if(new Set(list).size!==list.length)throw Error('Duplicate benchmark worker count');
    const seeds=Array.from({length:s.missions},(_,i)=>s.seed+i), rows=[];
    for(const workers of list){
      const results=new Map();
      stderr(`Benchmark: ${workers} workers, ${seeds.length} seeds, ${s.frames} frame cap`);
      const t=await batch({...s,workers},seeds,r=>results.set(r.seed,r.stateDigest),true);
      const digest=JSON.stringify([...results].sort((a,b)=>a[0]-b[0]));
      const stable=rows.length===0||digest===rows[0].digest;
      if(!stable)throw Error('Gameplay state differs across worker counts');
      const row={workers,effectiveWorkers:Math.min(workers,seeds.length),missions:t.completed,frames:t.frames,
        seconds:t.elapsedMs/1000,framesPerSecond:t.frames/(t.elapsedMs/1000),digest};
      rows.push(row);stderr(`  ${row.seconds.toFixed(2)}s · ${row.framesPerSecond.toFixed(0)} frames/s`);
    }
    const base=rows[0].seconds;
    console.log(JSON.stringify(rows.map(({digest,...r})=>({...r,speedupVsFirst:base/r.seconds})),null,2));return;
  }
  const out=openOutput(o,s);
  try{
    const seeds=Array.from({length:s.missions},(_,i)=>s.seed+i).filter(n=>!out.done.has(n));
    stderr(`Engine ${s.engine} · workers ${Math.min(s.workers,seeds.length)} · ${out.done.size} already saved · ${seeds.length} pending · cap ${s.frames} frames`);
    const t=await batch(s,seeds,r=>out.write(r));
    stderr(`Finished ${t.completed} new missions in ${(t.elapsedMs/1000).toFixed(2)}s; ${t.frames} frames.\n`);
  }finally{out.close();}
}

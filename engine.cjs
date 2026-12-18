'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { performance } = require('node:perf_hooks');
const FILES = ['app.js', 'autopilot.js', 'diagnostics.js', 'defense.js', 'analytics.js'];
const hash = s => crypto.createHash('sha256').update(s).digest('hex');

function loadGame(dir) {
  dir = path.resolve(dir);
  if (!fs.existsSync(path.join(dir, 'app.js'))) dir = path.join(dir, 'impossible-invaders');
  const scripts = FILES.filter(f => f !== 'defense.js' || fs.existsSync(path.join(dir, f)))
    .map(f => ({name:f, source:fs.readFileSync(path.join(dir,f),'utf8')}));
  return {dir, scripts, sourceHash:hash(JSON.stringify(scripts))};
}

function environment(initialSeed, difficulty, maxFrames, progress, trace) {
  let randomState = initialSeed >>> 0;
  // Same LCG and random stream as the original simulate.cjs.
  const math = Object.create(Math);
  math.random = () => ((randomState = (Math.imul(randomState,1664525)+1013904223)>>>0)/4294967296);
  const els = new Map(), noop = () => {}, ctx = new Proxy({}, {get:()=>noop});
  function el(id) {
    if (!els.has(id)) els.set(id,{value:id==='aircraft'?'b21':id==='aiDifficulty'?difficulty:'',
      options:[{},{}],getContext:()=>ctx,addEventListener:noop,setAttribute:noop,textContent:'',
      replaceChildren:noop,append:noop,insertRow:()=>({append:noop})});
    return els.get(id);
  }
  const store = new Map([['invaders-b21','1'],['invaders-aircraft','b21']]);
  const sandbox = {Math:math,performance,console,document:{querySelector:s=>el(s.slice(1)),getElementById:el,createElement:()=>el('dummy')},
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,String(v))},
    requestAnimationFrame:noop,addEventListener:noop,maxFrames,
    __progress:progress,__trace:trace,__randomState:()=>randomState};
  sandbox.window = sandbox;
  return sandbox;
}

// Same fixed-step loop, source order, settings and instrumentation as the old runner.
// Optional progress and verification are observers, not inputs to the game.
const LOOP = `
muted=true; document.querySelector('#aiToggle').onclick(); start();
let __frames=0; const __dt=1/60;
function __state(){
 return {score,level,lives,missiles,mode,px,aliens,blocks,shots,bombs,dir,step,enemyClock,fireClock,ufoClock,ufo,
  visualTime,wing,wingClock,wingFire,webb,webbClock,webbHits,ncta,streak,flash,achievementTime,
  intervention,launchTime,blastTime,quadrant,nextAward,raider,keys:[...keys],randomState:__randomState()};
}
while(mode!=='over' && __frames<maxFrames){
 visualTime+=__dt;
 window.aiAnalytics.before(__dt); window.aiDiagnostics.before(__dt,1000*__dt);
 const __t=performance.now(); window.invadersAiTick(__dt); const __ms=performance.now()-__t;
 window.aiAnalytics.timing(__ms); window.aiDiagnostics.timing(__ms); update(__dt);
 window.aiDiagnostics.after(); window.aiAnalytics.after(); __frames++;
 if(__trace && (__frames%60===0 || mode==='over' || __frames===maxFrames)) __trace(__frames,__state());
 if(__progress && __frames%120===0) __progress({frames:__frames,level,score,lives,missiles});
}
const __result={score,level,lives,missiles,frames:__frames,mode,
 mission:JSON.parse(localStorage.getItem('invaders-ai-missions-v29')||'[]').at(-1),
 diagnostics:window.aiDiagnostics.result(),state:__state()};
`;

function createRunner(game, engine) {
  let execute;
  if (engine === 'native') {
    const args = ['window','document','localStorage','requestAnimationFrame','addEventListener','Math','performance','console',
      'maxFrames','__progress','__trace','__randomState'];
    // TRUSTED LOCAL SOURCES ONLY. This is not a sandbox. No game-source rewriting.
    const fn = new Function(...args, game.scripts.map(s=>s.source).join('\n;\n')+'\n'+LOOP+'\nreturn __result;\n//# sourceURL=invaders-native-'+game.sourceHash.slice(0,12)+'.js');
    execute = env => fn(...args.map(a=>env[a]));
  } else if (engine === 'vm') {
    const compiled = game.scripts.map(s=>new vm.Script(s.source,{filename:s.name}));
    const loop = new vm.Script(LOOP+'\n__result;',{filename:'headless-loop.js'});
    execute = env => { vm.createContext(env); for(const script of compiled) script.runInContext(env); return loop.runInContext(env); };
  } else throw Error('Unknown engine: '+engine);
  return ({seed,frames,difficulty='maximum',progress=null,verify=false}) => {
    const trace = verify ? crypto.createHash('sha256') : null;
    const env = environment(seed,difficulty,frames,progress,trace ? (frame,state)=>trace.update(JSON.stringify([frame,state])) : null);
    const start = performance.now();
    const result = execute(env);
    const elapsedMs=performance.now()-start;
    const stateDigest=hash(JSON.stringify(result.state));
    delete result.state;
    return {seed,...result, stateDigest, ...(trace?{traceDigest:trace.digest('hex')}:{}),
      simulation:{engine,sourceHash:game.sourceHash,elapsedMs,frameCap:frames,difficulty,node:process.version}};
  };
}

// Remove only nondeterministic telemetry; retain counters, events, diagnostics, outcome, trace.
function comparable(record) {
  const ignored = new Set(['simulation','date','ms','peakMs','p95Ms','p99Ms']);
  return JSON.parse(JSON.stringify(record,(key,val)=>ignored.has(key)?undefined:val));
}

module.exports = {loadGame,createRunner,comparable};

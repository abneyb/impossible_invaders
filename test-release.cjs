'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {loadGame,createRunner,comparable}=require('./engine.cjs');
assert.equal(loadGame(__dirname).sourceHash,'20548540eca2ccb1b0cd0ff1405fce10f2132a85562f2c3c74899db478f734fc','Frozen gameplay source fingerprint changed');
function context(variant){
 const noop=()=>{},els=new Map(),ctx=new Proxy({},{get:()=>noop}),store=new Map([['invaders-b21','1'],['invaders-aircraft','b21']]);
 const el=id=>{if(!els.has(id))els.set(id,{value:id==='aircraft'?'b21':id==='aiDifficulty'?'maximum':'',options:[{},{}],getContext:()=>ctx,addEventListener:noop,setAttribute:noop,textContent:'',replaceChildren:noop,append:noop,insertRow:()=>({append:noop})});return els.get(id)};
 const c={document:{querySelector:s=>el(s.slice(1)),getElementById:el,createElement:()=>el('dummy')},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,String(v))},requestAnimationFrame:noop,addEventListener:noop,performance,console}; c.window=c;
 vm.createContext(c);
 for(const s of loadGame(__dirname).scripts)vm.runInContext(s.source,c,{filename:s.name});
 const run=code=>vm.runInContext(code,c);
 run(`muted=true;document.querySelector('#aiToggle').onclick();start();mode='play';level=30;px=320;raider=false;impossibleAwarded=true;blocks=[];bombs=[];shots=[];aliens=[{x:100,y:100,r:1}];step=0;dir=1;webb=null;ufo=null;wing=0;enemyClock=ufoClock=webbClock=wingClock=99;fireClock=99;keys.clear();let testEvents=[];window.aiAnalytics={event:(type,d)=>testEvents.push({type,...d}),veto:()=>{}};`);
 return run;
}
for(const variant of ['v215b']){
 const run=context(variant), enabled=variant!=='v215a';
 assert.equal(run('experiment.interception'),enabled);
 assert.equal(run('experiment.earlyDefense'),variant!=='v215b');
 // Swept collision catches a crossing even when neither endpoint overlaps.
 assert(run('Number.isFinite(interceptionTime({x:318,y:565,w:4,h:13},{x:318,y:500,w:4,h:12},1/60,1000))'));
 assert.equal(run('interceptionTime({x:318,y:565,w:4,h:13,wing:true},{x:318,y:550,w:4,h:12},1/60,30)'),Infinity);
 assert.equal(run('interceptionTime({x:300,y:565,w:4,h:13},{x:318,y:550,w:4,h:12},1/60,30)'),Infinity);
 assert.equal(run(`shots=[{x:318,y:565,w:4,h:13,interceptIntent:${enabled},emergencyIntercept:true}];bombs=[{x:318,y:550,w:4,h:12}];streak=2;update(1/60);score`),enabled?5:0);
 if(enabled){
  assert.equal(run('shots.length'),0);assert.equal(run('bombs.length'),0);assert.equal(run('lives'),3);assert.equal(run('streak'),0);
  assert.equal(run("testEvents.filter(e=>e.type==='interceptSuccess').length"),1);
  assert.equal(run("testEvents.filter(e=>e.type==='emergencyInterceptSuccess').length"),1);
  assert.equal(run("testEvents.filter(e=>e.type==='interceptKills').length"),1);
 }
 // A beam cannot intercept two projectiles, and shield priority is preserved.
 const r2=context(variant);
 r2('shots=[{x:318,y:565,w:4,h:13}];bombs=[{x:318,y:550,w:4,h:12},{x:318,y:550,w:4,h:12}];update(1/60)');
 assert.equal(r2("testEvents.filter(e=>e.type==='interceptKills').length"),enabled?1:0);
 const r3=context(variant);
 r3('blocks=[{x:318,y:560}];shots=[{x:318,y:565,w:4,h:13,interceptIntent:true}];bombs=[{x:318,y:550,w:4,h:12}];update(1/60)');
 assert.equal(r3("testEvents.filter(e=>e.type==='interceptKills').length"),0);
 assert.equal(r3("testEvents.filter(e=>e.type==='interceptFailed').length"),1);
 const r4=context(variant);
 r4('shots=[{x:318,y:565,w:4,h:13,wing:true}];bombs=[{x:318,y:550,w:4,h:12}];update(1/60)');
 assert.equal(r4("testEvents.filter(e=>e.type==='interceptKills').length"),0);
 // Immediate virtual projectile defense, still respects firing cooldown and slots.
 const r5=context(variant);
 const state=`({px:320,level:30,aliens:[{x:100,y:100,r:1}],bombs:[{x:318,y:550,w:4,h:12}],shots:[],blocks:[],webb:null,webbClock:99,ufo:null,dir:1,step:0,minX:100,maxX:100,raider:false,streak:0,missiles:0,score:0,nextAward:5000,lives:3,fireClock:0,ncta:0,enemyClock:99,dt:1/60,idle:0})`;
 r5('let testState='+state+';let testPlan=planAutopilot(testState,"maximum")');
 assert.equal(r5('!!testPlan.intercept'),enabled);
 // A/C keep preemptive planning enabled even during imminent invasion.
 r5('let emergencyState={...testState,aliens:[{x:300,y:540,r:1}],minX:300,maxX:300,bombs:[],enemyClock:.025};let emergencyPlan=planAutopilot(emergencyState,"maximum")');
 assert.equal(r5('emergencyPlan.budget'),variant==='v215b'?0:1);
 assert.equal(r5('emergencyPlan.lanes.length>0'),variant!=='v215b');
 if(enabled){
  assert.equal(r5('testPlan.intercept.fire'),true);
  assert.equal(r5('testPlan.intercept.emergency'),true);
  assert.equal(r5('testPlan.fire'),true);
  assert.equal(r5('!!planAutopilot({...testState,bombs:[{x:318,y:500,w:4,h:12}]},"maximum").intercept'),true);
  assert.equal(r5('planAutopilot({...testState,raider:true,bombs:[{x:327,y:550,w:4,h:12}]},"maximum").intercept?.gun'),9);
  assert.equal(r5('!!planAutopilot({...testState,fireClock:1},"maximum").intercept'),false);
  assert.equal(r5('!!planAutopilot({...testState,shots:[{x:50,y:400,w:4,h:13}]},"maximum").intercept'),false);
  assert.equal(r5('!!planAutopilot({...testState,webb:{x:216,y:94,w:60,h:30}},"maximum").intercept'),false);
 }
 // Actual AI -> physics path, validates final precision gate and attempt accounting.
 const r6=context(variant);
 r6('bombs=[{x:318,y:550,w:4,h:12}];fireClock=0;unlocked=false;window.invadersAiTick(1/60);update(1/60)');
 assert.equal(r6("testEvents.filter(e=>e.type==='interceptAttempts').length"),enabled?1:0);
 assert.equal(r6("testEvents.filter(e=>e.type==='interceptSuccess').length"),enabled?1:0);
 if(enabled){
  const r7=context(variant);
  r7('raider=true;bombs=[{x:327,y:550,w:4,h:12}];fireClock=0;window.invadersAiTick(1/60);update(1/60)');
  assert.equal(r7("testEvents.filter(e=>e.type==='interceptAttempts').length"),1);
  assert.equal(r7("testEvents.filter(e=>e.type==='interceptSuccess').length"),1);
  assert.equal(r7('shots.length'),1);
  r7('shots=[{x:318,y:400,w:4,h:13,interceptIntent:true,emergencyIntercept:true}];finalizeInterceptionShots();finalizeInterceptionShots()');
  assert.equal(r7("testEvents.filter(e=>e.type==='interceptFailed').length"),1);
 }
 // Deterministic native and VM outcomes in actual seeded gameplay.
 const game=loadGame(__dirname),job={seed:42,frames:600,verify:true};
 const a=createRunner(game,'native')(job),b=createRunner(game,'vm')(job);
 assert.deepEqual(comparable(a),comparable(b));
 console.log('v2.15 (frozen v2.15B)'+': feature flags, swept collision, wing/shield rules, cooldown/slots, JWST guard, precision interception, accounting, deterministic verification PASS');
}

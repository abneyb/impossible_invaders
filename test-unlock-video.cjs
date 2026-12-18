'use strict';
// No browser dependency. Tests the real frozen game loop against a simulated
// media/DOM environment; it does not test browser-specific video decoding.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {loadGame}=require('./engine.cjs');
function setup({embedded=false,failSound=false,failAll=false,mutedGame=false}={}){
 const handlers=new Map(),els=new Map(),timers=new Map(),storage=new Map();
 let id=0,plays=0,revoked=0,decoded=null;
 const noop=()=>{},ctx=new Proxy({},{get:()=>noop});
 const listen=(name,event,fn)=>{const k=name+':'+event;const a=handlers.get(k)||[];a.push(fn);handlers.set(k,a)};
 const fire=(name,event,props={})=>{
  const e={repeat:false,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...props};
  for(const fn of handlers.get(name+':'+event)||[]){fn(e);if(e.stopped)break;}
  return e;
 };
 const el=name=>{
  if(!els.has(name)){
   els.set(name,{value:name==='aircraft'?'b2':name==='aiDifficulty'?'maximum':'',options:[{},{}],
    getContext:()=>ctx,addEventListener:(e,fn)=>listen(name,e,fn),setAttribute:noop,
    textContent:'',replaceChildren:noop,append:noop,insertRow:()=>({append:noop}),
    focus(){document.activeElement=this},dataset:{src:'MedalValor_EarthDefender.mp4'},
    tagName:name==='unlockVideoSkip'||name==='unlockVideoPlay'||name==='unlockVideoSound'?'BUTTON':'DIV'});
  }
  return els.get(name);
 };
 const dialog=el('unlockVideo'),video=el('unlockVideoPlayer');
 dialog.open=false;dialog.showModal=()=>{dialog.open=true};dialog.close=()=>{dialog.open=false;fire('unlockVideo','close')};
 video.play=()=>{plays++;if(failAll||(failSound&&!video.muted))return Promise.reject({name:'NotAllowedError'});video.paused=false;return Promise.resolve()};
 video.pause=()=>{video.paused=true};video.load=noop;
 video.removeAttribute=k=>{if(k==='src')video.src=''};
 if(embedded)el('unlockVideoData').textContent=Buffer.from('fake MP4 bytes').toString('base64');
 const document={querySelector:s=>el(s.slice(1)),getElementById:s=>s==='unlockVideoData'&&!embedded?null:el(s),
  createElement:()=>el('dummy'),addEventListener:(e,fn)=>listen('document',e,fn)};
 const c={document,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,String(v))},
  requestAnimationFrame:noop,addEventListener:(e,fn)=>listen('window',e,fn),performance,console,
  setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:i=>timers.delete(i),
  atob,Blob,Uint8Array,URL:{createObjectURL(blob){decoded=blob;return 'blob:mock-video'},revokeObjectURL(){revoked++}}};
 c.window=c;vm.createContext(c);
 vm.runInContext(fs.readFileSync(__dirname+'/unlock-video.js','utf8'),c,{filename:'unlock-video.js'});
 for(const s of loadGame(__dirname).scripts)vm.runInContext(s.source,c,{filename:s.name});
 const run=code=>vm.runInContext(code,c);
 run(`muted=${mutedGame};draw=()=>{};sentinelDraw=()=>{};achievementDraw=()=>{};interventionDraw=()=>{};effects=()=>{};start();`);
 fire('document','DOMContentLoaded');
 const transition=(lv=5)=>{
  run(`level=${lv};score=12345;nextAward=15000;lives=2;missiles=2;raider=false;
  wave();mode='play';achievementTime=0;impossibleAwarded=true;wingClock=99;webbClock=99;ufoClock=99;
  enemyClock=99;step=0;fireClock=99;keys.clear();aliens=[{x:300,y:190,r:1}];
  shots=[{x:315,y:207,w:4,h:13}];blocks=[];last=lastRaw=1000;loop(1016);`);
 };
 const state=()=>run('JSON.stringify({level,score,lives,missiles,raider,unlocked,aliens,step,visualTime,keys:[...keys],mode})');
 return {run,transition,state,fire,dialog,video,el,timers,plays:()=>plays,revoked:()=>revoked,decoded:()=>decoded};
}
const flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
 const a=setup();a.transition(4);assert(!a.dialog.open);assert.equal(a.run('level'),5);
 a.transition();await flush();assert(a.dialog.open);assert.equal(a.video.src,'MedalValor_EarthDefender.mp4');
 const state=JSON.parse(a.state());
 assert.equal(state.level,6);assert.equal(state.score,12365);assert.equal(state.lives,2);assert.equal(state.missiles,2);
 assert(state.raider&&state.unlocked);assert.equal(state.mode,'unlock-video');
 a.run('loop(1100);loop(1200);loop(1300)');
 assert.deepEqual(JSON.parse(a.state()),state);
 assert(a.fire('window','keydown',{code:'KeyI'}).stopped);
 assert(a.fire('window','keydown',{code:'Space'}).stopped);
 assert.equal(a.run('window.invadersAiEnabled()'),false);
 a.fire('unlockVideoPlayer','ended');assert(!a.dialog.open);assert.equal(a.run('mode'),'play');
 assert.equal(a.run('level'),6);assert.equal(a.timers.size,0);
 a.run('loop(1500)');assert.equal(a.run('level'),6);
 // Replay per mission (even when it was unlocked in a previous mission).
 a.run('start()');a.transition();assert(a.dialog.open);a.fire('unlockVideoSkip','click');assert(!a.dialog.open);
 const b=setup({embedded:true,failSound:true});b.transition();await flush();
 assert.equal(b.plays(),2);assert(b.video.muted);assert.equal(b.video.src,'blob:mock-video');
 assert.equal(await b.decoded().text(),'fake MP4 bytes');
 b.fire('window','keydown',{code:'Escape'});assert.equal(b.run('mode'),'play');assert.equal(b.revoked(),1);
 const c=setup({failAll:true});c.transition();await flush();
 assert.equal(c.el('unlockVideoPlay').hidden,false);assert(c.dialog.open);
 assert.equal(c.timers.size,1);[...c.timers.values()][0]();
 assert(!c.dialog.open);assert.equal(c.run('mode'),'play');
 const d=setup({mutedGame:true});d.transition();await flush();assert(d.video.muted);
 d.fire('unlockVideoPlayer','error');assert(!d.dialog.open);assert.equal(d.run('mode'),'play');
 const e=setup();e.run("document.querySelector('#aiToggle').onclick()");e.transition();await flush();assert(e.dialog.open);
 assert(e.run('window.invadersAiEnabled()'));e.fire('unlockVideoSkip','click');assert(e.run('window.invadersAiEnabled()'));
 assert.equal(e.run('mode'),'play');assert.equal(e.run('level'),6);
 console.log('PASS: real 5->6 unlock, non-trigger on 4->5, frozen game clock/state, input isolation, ended/skip/escape, autoplay fallback, failure/timeout, embedded media cleanup, repeat mission, AI continuation.');
})().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
const experiment=Object.freeze({version:'2.15B',earlyDefense:false,interception:true});
const c=document.querySelector('#game'),g=c.getContext('2d'),W=640,H=640;
const scale=Math.min(3,Math.max(2,window.devicePixelRatio||1));c.width=W*scale;c.height=H*scale;g.setTransform(scale,0,0,scale,0,0);
let visualTime=0;const particles=[];let seed=42;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}const stars=Array.from({length:180},()=>({x:rand()*W,y:rand()*H,r:.3+rand()*1.2,s:5+rand()*25}));
function glow(x,y,r,color){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,color);q.addColorStop(1,'transparent');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
function metal(x,y,w,h,colors){const q=g.createLinearGradient(x,y,x+w,y+h);colors.forEach((v,i)=>q.addColorStop(i/(colors.length-1),v));return q}
function shape(x,y,pts,fill,stroke){g.beginPath();pts.forEach(([a,b],i)=>i?g.lineTo(x+a,y+b):g.moveTo(x+a,y+b));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.65;g.stroke()}}
function burst(x,y,color,n=22){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=20+Math.random()*130;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.3+Math.random()*.65,color})}if(particles.length>900)particles.splice(0,particles.length-900)}
function effects(dt){for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;if(p.life<=0){particles.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;g.globalAlpha=Math.min(1,p.life*2);glow(p.x,p.y,5,p.color);rect(p.x,p.y,2,2,'#fff')}g.globalAlpha=1}
function background(){rect(0,0,W,H,'#040916');glow(125,210,310,'#182b58');glow(510,350,270,'#25163e');glow(390,110,180,'#103b48');for(const s of stars){const y=(s.y+visualTime*s.s)%H;g.globalAlpha=.45+s.r*.3;g.fillStyle='#c8e6ff';g.beginPath();g.arc(s.x,y,s.r,0,Math.PI*2);g.fill()}g.globalAlpha=1;const q=g.createLinearGradient(0,0,0,70);q.addColorStop(0,'#081323');q.addColorStop(1,'#08132300');g.fillStyle=q;g.fillRect(0,0,W,70)}
function craft(x,y,type){const wing=type==='wing',w=wing?21:30,accent=type==='b2'?'#70e7ff':type==='b21'?'#a9baff':'#73ffd8';g.save();g.translate(x,y);glow(0,23,19,accent+'55');const outline=type==='b2'?[[0,0],[w,19],[w,23],[18,19],[12,24],[6,20],[0,25],[-6,20],[-12,24],[-18,19],[-w,23],[-w,19]]: [[0,0],[w,19],[w,23],[w*.48,19],[0,24],[-w*.48,19],[-w,23],[-w,19]];shape(0,0,outline,metal(-w,0,w*2,24,['#243348','#a3b4c7','#34465c','#111c2c']),'#a6bed3');shape(0,0,[[0,0],[7,18],[0,24],[-7,18]],metal(-7,0,14,24,['#8196ac','#273a50','#657a92']));shape(0,0,[[-3,7],[0,4],[3,7],[3,12],[-3,12]],'#102f49',accent);for(const k of [-1,1]){shape(0,0,[[k*9,12],[k*17,17],[k*13,19],[k*7,17]],'#172537');glow(k*9,21,6,accent+'99')}g.restore()}
// Smooth, layered spacecraft hulls rendered in logical game coordinates.
function hull(path,fill,stroke){const p=new Path2D(path);g.fillStyle=fill;g.fill(p);if(stroke){g.strokeStyle=stroke;g.lineWidth=.45;g.stroke(p)}}
function oval(x,y,rx,ry,fill){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill()}
function alienHD(a){const kind=a.r===0?0:a.r<3?1:2,col=['#ff8adf','#a78bfa','#45e6cf'][kind];g.save();g.translate(a.x+16.5,a.y+12);glow(0,-7,13,col+'44');const alloy=metal(-15,-11,30,22,['#edf5ff','#8c9db6','#39475e','#101827']);const dark=metal(-8,-10,16,20,['#8d9eb8','#29384f','#0b1324']);
const wings=['M0 -10 C8 -12 16 -6 16 1 C16 7 8 11 0 11 C-8 11 -16 7 -16 1 C-16 -6 -8 -12 0 -10 Z','M0 -8 C5 -11 10 -11 15 -8 Q17 -5 14 3 L10 10 Q7 11 5 5 L0 10 L-5 5 Q-7 11 -10 10 L-14 3 Q-17 -5 -15 -8 C-10 -11 -5 -11 0 -8 Z','M0 -10 Q5 -10 8 -5 Q13 -10 16 -5 Q16 2 12 8 Q9 11 6 6 L0 12 L-6 6 Q-9 11 -12 8 Q-16 2 -16 -5 Q-13 -10 -8 -5 Q-5 -10 0 -10 Z'];
hull(wings[kind],alloy,'#a5b7cc');for(const s of [-1,1]){g.save();g.scale(s,1);hull('M5 -6 Q12 -9 14 -4 L11 4 Q8 7 6 3 Z',dark,'#62738e');hull('M8 -7 Q12 -8 13 -5 L12 -2 L9 -2 Z','#111a2a');oval(10.5,-5,2.2,1.3,col);glow(10.5,-5,4,col+'99');hull('M8 3 L12 1 L10 7 L8 8 Z','#182438');oval(10,5,1.1,1.7,col);g.restore()}
hull('M0 -11 C5 -10 7 -5 6 1 Q5 8 0 11 Q-5 8 -6 1 C-7 -5 -5 -10 0 -11 Z',metal(-6,-11,12,22,['#f1f6ff','#667d9b','#26334b']),'#b5c7db');hull('M0 -4 C4 -4 4 0 3 4 Q0 7 -3 4 C-4 0 -4 -4 0 -4 Z',metal(-4,-4,8,10,[col,'#263b63','#080f20']),'#9bb6d5');oval(-1,-2,1.4,.65,'#e8faff');oval(0,9,1.5,.8,col);g.restore()}
function mysteryHD(u){g.save();g.translate(u.x+22.5,u.y+9);glow(0,4,24,'#ff455555');oval(0,2,22,7,metal(-22,-5,44,14,['#ffb4b4','#8e283d','#260e24']));oval(0,-1,13,7,metal(-13,-8,26,14,['#ffe4e0','#d75166','#47192c']));oval(0,-3,8,4,metal(-8,-7,16,8,['#fff0c9','#b93a55','#30152e']));for(let i=-2;i<=2;i++){oval(i*7,4,1.7,1,'#ffcf93');glow(i*7,4,3,'#ff794a88')}g.restore()}
function blockHD(b){g.fillStyle=metal(b.x,b.y,4,4,['#b6ffe3','#299b82','#0d514d']);g.fillRect(b.x,b.y,3.8,3.8)}
function laser(s,color){glow(s.x+s.w/2,s.y+s.h/2,10,color+'88');g.fillStyle=color;g.fillRect(s.x,s.y,s.w,s.h);g.fillStyle='#fff';g.fillRect(s.x+1,s.y,Math.max(1,s.w-2),s.h)}
const keys=new Set();let mode='title',score=0,high=0,lives=3,level=1,px=320,aliens=[],blocks=[],shots=[],bombs=[],dir=1,step=0,enemyClock=0,fireClock=0,ufoClock=0,ufo=null,flash=0,frame=0,muted=false,audio,last=0;
let ncta=0, streak=0;
function nctaHit(s, commander){if(s.wing)return;if(!commander){streak=0;return}if(++streak===3){streak=0;window.aiDiagnostics?.event("ncta");ncta=5;fireClock=0;announce("NCTA AWARDED! RAPID FIRE ACTIVATED");tone(1400,.3,"triangle");}}
let wing=0,wingClock=0,wingFire=0,webb=null,webbClock=0,notice="",noticeTime=0,raider=false,unlocked=false;
try{unlocked=localStorage.getItem("invaders-b21")==="1"}catch(e){}
try{high=Number(localStorage.getItem('invaders-high'))||0}catch(e){}
function tone(f,d=.08,type='square',vol=.035){if(muted)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),v=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(40,f*.55),audio.currentTime+d);v.gain.setValueAtTime(vol,audio.currentTime);v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch(e){}}
let missiles=0,nextAward=5000,quadrant=0,launchTime=0,blastTime=0,launchX=320,cleared=0;
const field={x:18,y:100,w:604,h:375};
function quadrantBox(q){return {x:field.x+(q%2)*field.w/2,y:field.y+Math.floor(q/2)*field.h/2,w:field.w/2,h:field.h/2}}
function targetOf(a){return (a.x+16.5>=320?1:0)+(a.y+12>=field.y+field.h/2?2:0)}
function selectMissile(){if(mode==='target'){mode='play';return}if(mode==='play'&&missiles>0){keys.clear();quadrant=0;mode='target';tone(440)}}
function aim(code){if(code==='ArrowLeft')quadrant&=2;if(code==='ArrowRight')quadrant|=1;if(code==='ArrowUp')quadrant&=1;if(code==='ArrowDown')quadrant|=2;}
function launch(){if(mode!=='target'||!missiles)return;window.aiAnalytics?.event("sentinelLaunch",{quadrant,reason:document.querySelector("#aiStatus").textContent});missiles--;launchTime=3;launchX=px;keys.clear();mode='launch';tone(220,.2)}
function sentinelUpdate(dt){if(mode==='launch'){const before=Math.ceil(launchTime);launchTime=Math.max(0,launchTime-dt);if(Math.ceil(launchTime)<before&&launchTime>0)tone(330,.15);if(!launchTime){const victims=aliens.filter(a=>targetOf(a)===quadrant);cleared=victims.length;window.aiAnalytics?.event("sentinelKills",{count:cleared});victims.forEach(a=>burst(a.x+16,a.y+12,'#ffb45c',14));aliens=aliens.filter(a=>targetOf(a)!==quadrant);points(victims.reduce((n,a)=>n+[30,20,20,10,10][a.r],0)+(cleared?500:0));blastTime=1.1;mode='blast';tone(65,.8,'sawtooth',.09)}}else if(mode==='blast'){blastTime-=dt;if(blastTime<=0){mode='play';announce('SENTINEL: '+cleared+' INVADERS CLEARED');keys.clear()}}}
let aiRun=false, humanHigh=high, aiHigh=0;
try{aiHigh=Number(localStorage.getItem("invaders-ai-high"))||0}catch(e){}
function markAiRun(){if(!aiRun){aiRun=true;high=aiHigh;}}
function points(n){score+=n;while(score>=nextAward){nextAward+=5000;if(missiles<3){missiles++;announce('SENTINEL AWARDED');tone(880,.25)}else announce('SENTINEL INVENTORY FULL');}if(score>high){high=score;try{localStorage.setItem(aiRun?'invaders-ai-high':'invaders-high',high);if(aiRun)aiHigh=high;else humanHigh=high}catch(e){}}}
function announce(t){notice=t;noticeTime=4;}
const barrierGlyphs={"I":["11111","00100","00100","00100","00100","00100","11111"],"M":["10001","11011","10101","10101","10001","10001","10001"],"P":["11110","10001","10001","11110","10000","10000","10000"],"O":["01110","10001","10001","10001","10001","10001","01110"],"S":["01111","10000","10000","01110","00001","00001","11110"],"B":["11110","10001","10001","11110","10001","10001","11110"],"L":["10000","10000","10000","10000","10000","10000","11111"],"E":["11111","10000","10000","11110","10000","10000","11111"]};
function buildImpossible(){const word="IMPOSSIBLE",scale=8,spacing=16,width=word.length*5*scale+(word.length-1)*spacing,left=(W-width)/2;for(let i=0;i<word.length;i++)barrierGlyphs[word[i]].forEach((row,y)=>[...row].forEach((v,x)=>{if(v==="1")for(let dy=0;dy<scale;dy+=4)for(let dx=0;dx<scale;dx+=4)blocks.push({x:left+i*(5*scale+spacing)+x*scale+dx,y:475+y*scale+dy});}));}
let impossibleAwarded=false, achievementTime=0, achievementMissile=false;
function checkImpossible(){if(impossibleAwarded||blocks.length)return;impossibleAwarded=true;points(1000);achievementMissile=missiles<3;if(achievementMissile)missiles++;achievementTime=4;tone(990,.4);}
let webbHits=0, intervention=0;
function wave(){if(experiment.interception)finalizeInterceptionShots();webbHits=0;intervention=0;impossibleAwarded=false;wing=0;wingClock=12;wingFire=0;webb=null;webbClock=20;aliens=[];blocks=[];shots=[];bombs=[];ufo=null;dir=1;step=0;enemyClock=0;ufoClock=10;px=320;for(let r=0;r<5;r++)for(let k=0;k<11;k++)aliens.push({x:70+k*46,y:110+r*35+Math.min(level-1,5)*8,r});buildImpossible();}
const konami=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','KeyB','KeyA'];
let codeProgress=0, cheatReady=false;
function checkCode(e){
  if(mode!=='title'&&mode!=='over')return false;
  if(e.repeat)return false;
  if(e.code===konami[codeProgress])codeProgress++;
  else codeProgress=e.code===konami[0]?(codeProgress===2?2:1):0;
  if(codeProgress!==konami.length)return false;
  codeProgress=0;cheatReady=true;unlocked=true;raider=true;missiles=3;
  const aircraft=document.querySelector('#aircraft');aircraft.options[1].disabled=false;aircraft.value='b21';saveAircraft();
  try{localStorage.setItem('invaders-b21','1')}catch(e){}
  keys.clear();tone(880,.25);return true;
}
let switchUntil=0;
const aircraftSelect=document.querySelector('#aircraft'), switchButton=document.querySelector('#switchAircraft');
function saveAircraft(){try{localStorage.setItem('invaders-aircraft',aircraftSelect.value)}catch(e){}}
function syncAircraft(){const allowed=mode==='play'||mode==='pause';switchButton.disabled=!unlocked||!allowed;switchButton.textContent='C · SWITCH TO '+(raider?'B-2':'B-21');aircraftSelect.disabled=['target','launch','blast','intervention'].includes(mode);}
function switchAircraft(){if(!unlocked||!['play','pause'].includes(mode))return;raider=!raider;aircraftSelect.value=raider?'b21':'b2';saveAircraft();switchUntil=visualTime+.45;syncAircraft();tone(660,.12,'triangle');}
function start(){if(mode==='intervention')return;window.aiDefense?.reset();window.aiAnalytics?.start();window.aiDiagnostics?.reset();aiRun=!!window.invadersAiEnabled?.();high=aiRun?aiHigh:humanHigh;switchUntil=0;ncta=0;streak=0;const bonus=cheatReady;cheatReady=false;codeProgress=0;achievementTime=0;missiles=bonus?3:0;nextAward=5000;launchTime=blastTime=0;keys.clear();raider=bonus||(unlocked&&document.querySelector("#aircraft").value==="b21");noticeTime=0;score=0;lives=3;level=1;flash=0;fireClock=0;wave();mode='play';tone(440,.15)}
function pause(){if(mode==='play')mode='pause';else if(mode==='pause')mode='play'}
function hit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
// Swept vertical overlap of a rising player laser and a falling arcade projectile.
function interceptionTime(s,b,dt,lv){
 if(s.wing||s.x>=b.x+b.w||s.x+s.w<=b.x)return Infinity;
 const relative=440+185+lv*12, delta=s.y-b.y;
 const enter=(delta-b.h)/relative,exit=(delta+s.h)/relative;
 return exit>=0&&enter<=dt?Math.max(0,enter):Infinity;
}
function findInterception(s,bs,dt,lv){
 let index=-1,time=Infinity;
 for(let i=bs.length-1;i>=0;i--){const t=interceptionTime(s,bs[i],dt,lv);if(t<time){time=t;index=i;}}
 return {index,time};
}
// Visual-only RNG: don't consume the gameplay PRNG for the extra effect.
function interceptBurst(x,y){
 for(let i=0;i<12;i++){const a=rand()*Math.PI*2,s=35+rand()*85;
 particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.18+rand()*.28,color:'#ffdc83'});}
 if(particles.length>900)particles.splice(0,particles.length-900);
}
function settleIntercept(s,success){
 if(!s.interceptIntent)return;
 window.aiAnalytics?.event(success?'interceptSuccess':'interceptFailed');
 if(s.emergencyIntercept)window.aiAnalytics?.event(success?'emergencyInterceptSuccess':'emergencyInterceptFailed');
 s.interceptIntent=false;
}
function finalizeInterceptionShots(){for(const s of shots)settleIntercept(s,false);}
function playerProjectile(x,y,w,h,rapid,offset,dt){
 const s={x,y,w,h,rapid};
 if(experiment.interception&&window.invadersAiEnabled?.()){
  const plan=window.invadersAiInterceptShot?.(offset,dt);
  if(plan){s.interceptIntent=true;s.emergencyIntercept=plan.emergency;
   window.aiAnalytics?.event('interceptAttempts');
   if(plan.emergency)window.aiAnalytics?.event('emergencyInterceptAttempts');}
 }
 return s;
}
function shield(s){const i=blocks.findIndex(b=>hit(s,{...b,w:4,h:4}));if(i<0)return false;const b=blocks[i];burst(b.x,b.y,'#62ffd0',6);blocks=blocks.filter(p=>Math.hypot(p.x-b.x,p.y-b.y)>9);return true}
// Conservative swept collision test, including an imminent JWST spawn.
function jwstShotSafe(x,y,h,dt=0,clock=webbClock,target=webb){
 const enter=Math.max(0,(y-124)/440-dt), exit=(y+h-94)/440+dt;
 if(exit<0)return true;
 const spawn=target?0:Math.max(0,clock);
 if(spawn>exit)return true;
 const lo=Math.max(enter,spawn), hi=exit;
 const origin=target?target.x:-64;
 const left=origin+85*(lo-spawn)-8, right=origin+85*(hi-spawn)+68;
 return x+4<=left||x>=right;
}
function update(dt){if(mode==='intervention'){intervention=Math.max(0,intervention-dt);if(!intervention){keys.clear();mode=lives>0?'play':'over';flash=1.5;}return;}if(mode==='launch'||mode==='blast'){sentinelUpdate(dt);return}if(mode!=='play')return;if(achievementTime>0){achievementTime=Math.max(0,achievementTime-dt);return;}ncta=Math.max(0,ncta-dt);flash=Math.max(0,flash-dt);noticeTime=Math.max(0,noticeTime-dt);wingClock-=dt;webbClock-=dt;
if(wingClock<=0&&wing<=0){wing=12;wingClock=30;wingFire=0;announce('X-47B WINGMAN DEPLOYED');tone(550,.2)}
if(wing>0){wing-=dt;wingFire-=dt;window.aiAnalytics?.veto("wing",wingFire<=0&&!!window.invadersAiEnabled?.()&&!jwstShotSafe(wingX()-2,550,10,dt));if(wingFire<=0&&(!window.invadersAiEnabled?.()||jwstShotSafe(wingX()-2,550,10,dt))){wingFire=.65;window.aiAnalytics?.event("wingShots");shots.push({x:wingX()-2,y:550,w:4,h:10,wing:true});}}
if(wing<=0)window.aiAnalytics?.veto("wing",false);
if(!webb&&webbClock<=0){webb={x:-64,y:94,w:60,h:30};webbClock=35;announce('JWST: PROTECT FRIENDLY SPACECRAFT');}
if(webb){webb.x+=85*dt;if(webb.x>W){points(300);webb=null;announce('JWST SAFE PASSAGE +300');tone(740,.2)}}fireClock-=dt;if(keys.has('ArrowLeft')||keys.has('KeyA'))px-=270*dt;if(keys.has('ArrowRight')||keys.has('KeyD'))px+=270*dt;px=Math.max(32,Math.min(608,px));let fireGate='No fire requested';if(keys.has('Space')){if(window.invadersAiEnabled?.()&&window.invadersAiFireSafe?.(dt)===false)fireGate='Precision veto';else if(window.invadersAiEnabled?.()&&!(raider?[-9,9]:[0]).every(o=>jwstShotSafe(px+o-2,565,13,dt)))fireGate='JWST release veto';else if(fireClock>0)fireGate='Cooldown';else if(!(ncta>0||shots.filter(s=>!s.wing).length<(raider?2:1)))fireGate='Projectile slots occupied';else fireGate='Released';}window.aiDiagnostics?.gate(fireGate);if(fireGate==='Released'){window.invadersAiShotReleased?.();window.aiAnalytics?.event("playerShots",{count:raider?2:1});window.aiDiagnostics?.event("playerShots",{count:raider?2:1});for(const offset of raider?[-9,9]:[0])shots.push(playerProjectile(px+offset-2,565,4,13,ncta>0,offset,dt));fireClock=(raider?.12:.2)/(ncta>0?5:1);tone(850)}
step+=dt;const interval=Math.max(.045,(.65-.035*(level-1))*aliens.length/55);if(step>=interval&&aliens.length){step=0;frame^=1;const edge=aliens.some(a=>a.x+dir*10<18||a.x+dir*10+33>622);if(edge)dir*=-1;for(const a of aliens){if(edge)a.y+=15;else a.x+=dir*10;}tone(75+frame*22,.045,'square',.018);if(aliens.some(a=>a.y+24>=565)){window.aiAnalytics?.event("invasion");mode='over';return}blocks=blocks.filter(b=>!aliens.some(a=>hit({...b,w:4,h:4},{...a,w:33,h:24})));}
enemyClock-=dt;if(enemyClock<=0&&aliens.length){enemyClock=Math.max(.24,1.05-level*.07)*(0.7+Math.random()*.7);const bottom=aliens.filter(a=>!aliens.some(b=>b.x===a.x&&b.y>a.y));const a=bottom[Math.floor(Math.random()*bottom.length)];bombs.push({x:a.x+15,y:a.y+24,w:4,h:12});}
ufoClock-=dt;if(!ufo&&ufoClock<=0){ufo={x:-48,y:73,w:45,h:18};ufoClock=14+Math.random()*10}if(ufo){ufo.x+=105*dt;if(ufo.x>W)ufo=null}
for(let i=shots.length-1;i>=0;i--){const s=shots[i];const oldY=s.y;s.y-=440*dt;if(s.y<55||shield(s)){nctaHit(s,false);settleIntercept(s,false);shots.splice(i,1);continue}if(webb&&hit(s,webb)){nctaHit(s,false);settleIntercept(s,false);webb=null;shots.splice(i,1);webbHits++;window.aiAnalytics?.event("jwstHits");announce("JWST FRIENDLY FIRE "+webbHits+"/3 — BONUS LOST");tone(100,.25);if(webbHits===3){lives--;window.aiAnalytics?.event("lifeLost",{cause:"JWST intervention"});streak=0;intervention=8;mode="intervention";keys.clear();return;}continue}
 if(experiment.interception&&!s.wing&&bombs.length){
  const found=findInterception({...s,y:oldY},bombs,dt,level);
  if(found.index>=0){
   const b=bombs[found.index];bombs.splice(found.index,1);shots.splice(i,1);
   window.aiAnalytics?.event('interceptKills');settleIntercept(s,true);
   nctaHit(s,false);points(5);interceptBurst(b.x+2,b.y+(185+level*12)*found.time+6);tone(1150,.07,'triangle');continue;
  }
 }
 if(ufo&&hit(s,ufo)){nctaHit(s,false);settleIntercept(s,false);window.aiAnalytics?.event("ufoKills",{wing:!!s.wing});points(150);ufo=null;shots.splice(i,1);tone(1200,.2);continue}const j=aliens.findIndex(a=>hit(s,{...a,w:33,h:24}));if(j>=0){window.aiAnalytics?.event("alienKills",{wing:!!s.wing,edge:aliens[j].x===Math.min(...aliens.map(a=>a.x))||aliens[j].x===Math.max(...aliens.map(a=>a.x))});nctaHit(s,aliens[j].r===0);points([30,20,20,10,10][aliens[j].r]);burst(aliens[j].x+16,aliens[j].y+12,'#ffb45c');aliens.splice(j,1);settleIntercept(s,false);shots.splice(i,1);tone(180,.15,'sawtooth')}}
for(let i=bombs.length-1;i>=0;i--){const b=bombs[i];b.y+=(185+level*12)*dt;if(b.y>610||shield(b)){bombs.splice(i,1);continue}if(hit(b,{x:px-30,y:570,w:60,h:23})){bombs.splice(i,1);if(flash<=0){lives--;window.aiAnalytics?.event("lifeLost",{cause:"Enemy projectile",x:px,defense:window.aiDefense?.loss(b)});streak=0;burst(px,580,'#ff9055',45);flash=1.5;tone(90,.4,'sawtooth');if(!lives){mode='over';return}}}}checkImpossible();if(!aliens.length){if(experiment.interception)finalizeInterceptionShots();streak=0;level++;wave();if(level===6){unlocked=true;raider=true;document.querySelector("#aircraft").options[1].disabled=false;document.querySelector("#aircraft").value="b21";saveAircraft();try{localStorage.setItem("invaders-b21","1")}catch(e){}announce("B-21 RAIDER UNLOCKED!")}tone(660,.25)}}
function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)}function text(t,x,y,size=18,color='#fff',align='left'){g.fillStyle=color;g.font=`bold ${size}px monospace`;g.textAlign=align;g.fillText(t,x,y)}
// Stylized top-down B-2 Spirit, drawn on a two-pixel arcade grid.
const b2=[
'..............GG..............',
'............GGGGGG............',
'..........GGGGGGGGGG..........',
'........GGGGGGGGGGGGGG........',
'......GGGGGGGGCCGGGGGGGG......',
'....GGGGGGGGGGCCGGGGGGGGGG....',
'..GGGGGGGGGGGGGGGGGGGGGGGGGG..',
'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
'GGGG...GGGGGGGGGGGGGGGG...GGGG',
'G........GGGGGGGGGGGG........G',
'...........GGGGGGGG...........',
'..............GG..............'];
function drawB2(x,y){
 g.save();g.translate(x,y);
 // Broad charcoal flying wing with the Spirit's distinctive double-W trailing edge.
 hull('M0 0 L30 17 L30 20 L20 16 L13 23 L6 18 L0 23 L-6 18 L-13 23 L-20 16 L-30 20 L-30 17 Z',metal(-30,0,60,23,['#a2aab5','#495565','#202b39','#111925']),'#b0bac8');
 for(const k of [-1,1]){g.save();g.scale(k,1);
 hull('M2 3 L28 17 L20 14 L13 19 L6 15 Z',metal(0,2,26,18,['#687687','#344151','#202a37']));
 hull('M5 9 Q9 7 15 13 L15 16 L7 14 Z','#121b26','#77828e');
 hull('M7 10 L9 10 L11 14 L9 14 Z','#080f19');hull('M11 11 L13 12 L14 15 L12 14 Z','#080f19');
 g.restore();}
 hull('M0 1 Q5 7 6 15 L0 21 L-6 15 Q-5 7 0 1 Z',metal(-6,0,12,21,['#8994a2','#354252','#172332']));
 hull('M-3 6 L0 4 L3 6 L2 9 L-2 9 Z','#101d2b','#9eb4c5');g.restore();
}
function wingX(){return px<320?px+78:px-78}
function polygon(x,y,pts,color){g.fillStyle=color;g.beginPath();pts.forEach(([a,b],i)=>i?g.lineTo(Math.round(x+a),Math.round(y+b)):g.moveTo(Math.round(x+a),Math.round(y+b)));g.closePath();g.fill()}
function drawRaider(x,y){
 g.save();g.translate(x,y);
 // Compact, lighter Raider: shallower sweep and a simplified trailing edge.
 hull('M0 0 Q3 0 7 3 L25 12 L27 16 L17 14 L10 19 L0 23 L-10 19 L-17 14 L-27 16 L-25 12 L-7 3 Q-3 0 0 0 Z',metal(-27,0,54,23,['#e4e9ee','#a8b5c4','#63758a','#3c4b5f']),'#e0e8f0');
 for(const k of [-1,1]){g.save();g.scale(k,1);
 hull('M3 3 L24 13 L17 12 L10 17 L5 15 Z',metal(0,2,24,17,['#dce5ef','#9aaabd','#596c82']));
 hull('M5 7 Q9 6 12 10 L11 12 L6 11 Z','#25364a','#b4c3d2');
 hull('M6 15 L10 15 L8 18 L5 18 Z','#27384b');glow(8,18,3,'#79baff88');g.restore();}
 hull('M0 1 Q5 4 5 11 L4 17 L0 22 L-4 17 L-5 11 Q-5 4 0 1 Z',metal(-5,0,10,22,['#f1f5f8','#aab9c9','#64778d']));
 hull('M-3 5 Q0 3 3 5 L2 8 L-2 8 Z','#182d48','#a5d9ff');g.restore();
}
function drawWing(x,y){craft(x,y,'wing')}
function drawWebb(){const x=webb.x+30,y=webb.y;polygon(x,y+17,[[-30,0],[-20,12],[20,12],[30,0],[18,-5],[-18,-5]],'#aeb9ce');for(let r=0;r<3;r++)for(let k=0;k<5;k++){if(r!==1&&(k===0||k===4))continue;const a=x+(k-2)*8+(r===1?0:4),b=y+r*7;polygon(a,b,[[0,-4],[4,-2],[4,2],[0,4],[-4,2],[-4,-2]],metal(a-4,b-4,8,8,['#fff1a0','#d6a52d','#775015']))}text('JWST',x,y-4,10,'#ffd45c','center')}
function draw(){background();text('SCORE',20,23);text(String(score).padStart(5,'0'),20,46);text(aiRun?'AI HI-SCORE':'HI-SCORE',320,23,18,'#fff','center');text(String(high).padStart(5,'0'),320,46,18,'#fff','center');text('LEVEL '+level,620,35,18,'#fff','right');for(const a of aliens)alienHD(a);for(const b of blocks)blockHD(b);if(mode!=='intervention'&&(!flash||Math.floor(flash*12)%2===0)){if(raider)drawRaider(px,570);else drawB2(px,570)}if(wing>0)drawWing(wingX(),550);if(webb)drawWebb();if(noticeTime>0)text(notice,320,64,14,"#ffd45c","center");for(const s of shots)laser(s,s.wing?'#70ffd8':s.rapid?'#ffd45c':'#63cfff');for(const b of bombs)laser(b,'#ff9055');if(ufo)mysteryHD(ufo);rect(18,607,604,2,'#43ed58');text('LIVES '+lives,20,630,18,'#43ed58');text(raider?'B-21 RAIDER':'B-2 SPIRIT',320,630,16,'#69d8ff','center');if(wing>0)text('X-47B '+Math.ceil(wing)+'s',620,630,14,'#a0eaff','right');if(['title','over','pause'].includes(mode)){rect(45,210,550,210,'#0a1729');text(mode==='title'?'IMPOSSIBLE INVADERS':mode==='over'?'GAME OVER':'PAUSED',320,270,30,'#70ff7a','center');text(mode==='pause'?'PRESS P TO RESUME':'PRESS ENTER TO START',320,320,20,'#fff','center');text(cheatReady?'ACCESS GRANTED':mode==='over'?'FINAL SCORE: '+score:'DEFEND THE EARTH',320,360,17,cheatReady?'#ffd45c':'#aaa','center');if(cheatReady){text('B-21 RAIDER UNLOCKED',320,384,16,'#43ed58','center');text('SENTINEL INVENTORY: 3/3',320,405,16,'#ffd45c','center')}}}
function sentinelDraw(){text('SENTINEL '+missiles+'/3',20,600,13,missiles?'#ffd45c':'#879487');if(!['target','launch','blast'].includes(mode))return;const b=quadrantBox(quadrant);g.save();g.strokeStyle='#ffd45c';g.setLineDash([5,5]);g.strokeRect(field.x,field.y,field.w,field.h);g.beginPath();g.moveTo(320,field.y);g.lineTo(320,field.y+field.h);g.moveTo(field.x,field.y+field.h/2);g.lineTo(field.x+field.w,field.y+field.h/2);g.stroke();g.setLineDash([]);g.fillStyle='rgba(255,170,50,.15)';g.fillRect(b.x,b.y,b.w,b.h);g.lineWidth=3;g.strokeRect(b.x,b.y,b.w,b.h);const x=b.x+b.w/2,y=b.y+b.h/2;if(mode==='target'){text('SELECT QUADRANT — '+['UPPER LEFT','UPPER RIGHT','LOWER LEFT','LOWER RIGHT'][quadrant],320,85,15,'#ffd45c','center');text('ARROWS / TAP · SPACE LAUNCH · ESC CANCEL',320,455,13,'#fff','center')}else if(mode==='launch'){const f=1-launchTime/3,mx=launchX+(x-launchX)*f,my=565+(y-565)*f;glow(mx,my+15,28,'#ff9a45aa');shape(mx,my,[[0,-15],[4,-7],[4,10],[-4,10],[-4,-7]],metal(mx-4,my-15,8,25,['#fff','#8296ad','#26384d']),'#e4f5ff');shape(mx,my,[[ -3,10],[0,29],[3,10]],'#ffd17a');text('SENTINEL LAUNCH INITIATED '+Math.ceil(launchTime),320,85,15,'#ffd45c','center')}else{const f=1-blastTime/1.1;g.save();g.beginPath();g.rect(b.x,b.y,b.w,b.h);g.clip();for(let i=0;i<3;i++){g.beginPath();g.strokeStyle=['#fff','#ffb33a','#ff6633'][i];g.lineWidth=5;g.arc(x,y,Math.max(1,f*220-i*18),0,Math.PI*2);g.stroke()}g.restore();text(cleared+' INVADERS CLEARED'+(cleared?' +500 BONUS':''),320,85,16,'#ffd45c','center')}g.restore()}
function achievementDraw(){if(achievementTime<=0||mode!=='play')return;rect(35,270,570,126,'#0a1729');g.strokeStyle='#43ed58';g.strokeRect(35,270,570,126);text('ACHIEVEMENT   UNLOCKED',320,293,15,'#43ed58','center');text('IMPOSSIBLE ACHIEVED!',320,325,28,'#ffd45c','center');text('+1,000 POINTS'+(achievementMissile?'  +1 SENTINEL':'  |  INVENTORY FULL'),320,350,16,'#fff','center');text('Achieve the Impossible in a Universe',320,372,14,'#43ed58','center');text('of Endless Opportunities!',320,388,14,'#43ed58','center');}
// Independent cinematic clock; the simulation and background remain frozen.
function interventionDraw(){
 if(mode!=='intervention')return;
 const t=8-intervention, clamp=v=>Math.max(0,Math.min(1,v)), ease=v=>{v=clamp(v);return v*v*(3-2*v)}, side=px>320?-1:1;
 const flight=ease((t-4.8)/2.5), ax=px+side*35*Math.sin(flight*Math.PI), ay=570-18*Math.sin(flight*Math.PI);
 g.save();g.fillStyle='#02081455';g.fillRect(0,100,W,507);
 // Cinematic HUD leaves the battlefield visible.
 rect(65,112,510,62,'#081727ee');g.strokeStyle='#d5aa61';g.lineWidth=1;g.strokeRect(65,112,510,62);
 text('CEO INTERVENTION',320,135,20,'#ffd45c','center');
 text(t<3.5?'KATHY WARDEN • EVA APPROACH':t<4.8?'BOARDING AIRCRAFT':t<7.3?'KATHY WARDEN TAKES CONTROL!':'MISSION RESUMING',320,157,13,'#e4f2ff','center');
 g.save();g.translate(ax,ay+12);g.rotate(side*.18*Math.sin(flight*Math.PI*2));if(raider)drawRaider(0,-12);else drawB2(0,-12);g.restore();
 const hatch=ease((t-2.8)/.5)*(1-ease((t-4.4)/.4));
 if(hatch>0){oval(ax,ay+8,7,5,'#071321');g.save();g.translate(ax,ay+4);g.rotate(-side*hatch*1.2);oval(0,-5,5,7,'#a9c6d5');g.restore();}
 if(t<4.5){const u=ease(t/3.4), board=ease((t-3.4)/1.1), x=px+side*(105*(1-u)+8*u)*(1-board), y=570-100*(1-u)+8*board, size=1-.72*board;
 g.save();g.translate(x,y);g.scale(size,size);g.rotate(side*.20*(1-u));g.globalAlpha=1-ease((t-4.2)/.3);
 // Small EVA suit, backpack, articulated limbs, helmet and visor.
 const swing=Math.sin(t*5)*2*(1-board);g.strokeStyle='#0b1727';g.lineWidth=5;g.lineCap='round';
 for(const d of [-1,1]){g.beginPath();g.moveTo(d*4,5);g.lineTo(d*7,11+swing*d);g.lineTo(d*8,16);g.stroke();g.beginPath();g.moveTo(d*6,-3);g.lineTo(d*11,1+swing*d);g.lineTo(d*10,5);g.stroke();}
 g.strokeStyle='#dbe6ee';g.lineWidth=3;for(const d of [-1,1]){g.beginPath();g.moveTo(d*4,5);g.lineTo(d*7,11+swing*d);g.lineTo(d*8,16);g.stroke();g.beginPath();g.moveTo(d*6,-3);g.lineTo(d*11,1+swing*d);g.lineTo(d*10,5);g.stroke();}
 rect(-9,-5,18,13,'#72869a');oval(0,1,7,10,metal(-7,-8,14,20,['#ffffff','#b4c5d2','#64798d']));rect(-3,-1,6,5,'#547b91');rect(-2,0,2,2,'#7effc9');oval(0,-12,10,11,'#e8f1f8');oval(0,-12,8,8,'#263e57');oval(0,-11,5,6,'#d5aa91');oval(0,-15,5,3,'#694d40');g.strokeStyle='#c8f3ff';g.lineWidth=1;g.beginPath();g.arc(0,-12,7,3.7,5.1);g.stroke();
 if(t<2.8){g.globalAlpha*=.65;shape(-9,4,[[-2,0],[2,0],[0,8+Math.sin(t*20)*3]],'#a9e9ff');}g.restore();
 }
 rect(100,183,440,23,'#081727dd');text(t>=4.8&&t<7.3?'PROTECT OUR FRIENDLY SPACECRAFT!  •  ONE LIFE LOST':'FRIENDLY FIRE PENALTY  •  ONE LIFE LOST',320,199,13,'#ffb29b','center');
 text('RESUMING IN '+Math.ceil(intervention)+'s',320,222,12,'#d5e7f6','center');g.restore();
}
let lastRaw=0;function loop(t){const dt=Math.min(.04,(t-last)/1000||0);last=t;if(mode!=='intervention')visualTime+=dt;window.aiAnalytics?.before(dt);window.aiDiagnostics?.before(dt,lastRaw?t-lastRaw:0);lastRaw=t;const aiT=performance.now();window.invadersAiTick?.(dt);const aiMs=performance.now()-aiT;window.aiAnalytics?.timing(aiMs);window.aiDiagnostics?.timing(aiMs);update(dt);window.aiDiagnostics?.after();window.aiAnalytics?.after();syncAircraft();g.save();if(mode==='blast')g.translate(Math.sin(t*.09)*3*blastTime,Math.cos(t*.11)*3*blastTime);draw();if(visualTime<switchUntil){g.save();g.strokeStyle="#9cecff";g.globalAlpha=(switchUntil-visualTime)/.45;g.lineWidth=2;g.beginPath();g.arc(px,582,25+(.45-switchUntil+visualTime)*60,0,Math.PI*2);g.stroke();g.restore()}effects(mode==='intervention'?0:dt);sentinelDraw();achievementDraw();interventionDraw();g.restore();requestAnimationFrame(loop)}
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter'].includes(e.code))e.preventDefault();if(checkCode(e))return;if(mode==='target'){if(e.code.startsWith('Arrow'))aim(e.code);else if(!e.repeat&&e.code==='Space')launch();else if(!e.repeat&&['Escape','KeyM'].includes(e.code))selectMissile();return}if(mode==='launch'||mode==='blast'||mode==='intervention')return;if(!e.repeat&&e.code==='KeyC'){switchAircraft();return}if(!e.repeat&&e.code==='KeyM'){selectMissile();return}keys.add(e.code);if(!e.repeat&&e.code==='Enter'&&(mode==='title'||mode==='over'))start();if(!e.repeat&&e.code==='KeyP')pause()});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();if(mode==='play')mode='pause'});for(const [id,key] of [['left','ArrowLeft'],['right','ArrowRight'],['fire','Space']]){const b=document.getElementById(id);b.addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='target'){if(key==='Space')launch();else aim(key);return}if(mode==='launch'||mode==='blast'||mode==='intervention')return;b.setPointerCapture(e.pointerId);keys.add(key)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(key))}document.querySelector('#start').onclick=start;document.querySelector('#pause').onclick=pause;document.querySelector('#sound').onclick=e=>{muted=!muted;e.target.textContent='SOUND: '+(muted?'OFF':'ON');if(!muted)tone(440)};document.querySelector('#crt').onclick=e=>{const clean=document.querySelector('.screen').classList.toggle('clean');e.target.textContent='CRT: '+(clean?'OFF':'ON')};aircraftSelect.options[1].disabled=!unlocked;try{if(unlocked&&localStorage.getItem('invaders-aircraft')==='b21')aircraftSelect.value='b21'}catch(e){}raider=aircraftSelect.value==='b21';aircraftSelect.onchange=()=>{if(['play','pause'].includes(mode)){if((aircraftSelect.value==='b21')!==raider)switchAircraft()}else if(['title','over'].includes(mode)){raider=aircraftSelect.value==='b21';saveAircraft()}};switchButton.onclick=switchAircraft;syncAircraft();wave();requestAnimationFrame(loop);

document.querySelector('#sentinel').onclick=selectMissile;document.querySelector('#cancel').onclick=()=>{if(mode==='target')selectMissile()};c.addEventListener('pointerdown',e=>{if(mode!=='target')return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;if(x>=field.x&&x<=field.x+field.w&&y>=field.y&&y<=field.y+field.h)quadrant=(x>=320?1:0)+(y>=field.y+field.h/2?2:0)});

const captureGraphics=()=>({background,drawB2,drawRaider,drawWing,alienHD,mysteryHD,drawWebb,blockHD,laser});
const fallbackGraphics=captureGraphics();
// Retro 3D presentation, with existing HD renderer as fallback.
if(typeof retro!=='undefined' && retro){
 const sprite=(name,x,y,w,h,b=0,a=0)=>{g.drawImage(retro.sprite(name,b,a),x-w/2,y-h/2,w,h)};
 drawB2=(x,y)=>sprite('b2',x,y+12,69,48,keys.has('ArrowLeft')||keys.has('KeyA')?-.25:keys.has('ArrowRight')||keys.has('KeyD')?.25:0);
 drawRaider=(x,y)=>sprite('b21',x,y+12,66,48,keys.has('ArrowLeft')||keys.has('KeyA')?-.25:keys.has('ArrowRight')||keys.has('KeyD')?.25:0);
 drawWing=(x,y)=>sprite('wing',x,y+12,48,39);
 alienHD=a=>sprite('alien'+(a.r===0?0:a.r<3?1:2),a.x+16.5,a.y+12,37,32,0,Math.sin(visualTime*2+a.r)*.25);
 mysteryHD=u=>sprite('ufo',u.x+22.5,u.y+9,50,30,0,visualTime%6.28);
 drawWebb=()=>{sprite('webb',webb.x+30,webb.y+12,67,45,0,Math.sin(visualTime)*.5);text('JWST',webb.x+30,webb.y-4,10,'#ffd45c','center')};
 blockHD=b=>sprite('block',b.x+2,b.y+2,5.3,5.3);
 background=()=>{const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#07091e');sky.addColorStop(.65,'#29264c');sky.addColorStop(1,'#59415f');g.fillStyle=sky;g.fillRect(0,0,W,H);for(const s of stars)rect(s.x,(s.y+visualTime*s.s*.3)%H,1.5,1.5,'#a9b4d4');g.fillStyle='#555b86';g.beginPath();g.arc(510,155,66,0,Math.PI*2);g.fill();for(let i=0;i<12;i++){const x=i*60-30;shape(x,455,[[0,0],[30,-30-(i*19%50)],[60,0]],i%2?'#252a45':'#303653')}rect(0,455,W,185,'#171e35');g.strokeStyle='#414466';g.lineWidth=1;for(let i=-8;i<=8;i++){g.beginPath();g.moveTo(320,455);g.lineTo(320+i*100,640);g.stroke()}for(const y of [460,470,487,515,558,620]){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}};
 document.querySelector('#renderer').textContent='WEBGL LOW-POLY MODELS · RETRO 3D';
}else document.querySelector('#renderer').textContent='WEBGL UNAVAILABLE · HD FALLBACK';

const retroGraphics=captureGraphics();
function installGraphics(v){({background,drawB2,drawRaider,drawWing,alienHD,mysteryHD,drawWebb,blockHD,laser}=v)}

'use strict';
// Time-expanded escape search. Each edge is a reachable left/hold/right motion.
function escapePlan(s, preferred, dt) {
 const speed=185+s.level*12, margin=3, clamp=x=>Math.max(32,Math.min(608,x));
 const threats=s.bombs.map(b=>({x:b.x+2,lo:(570-b.y-b.h)/speed,hi:(593-b.y)/speed})).filter(b=>b.hi>=0&&b.lo<=1.15);
 if(!threats.length)return null;
 const safe=(x,y,t,u)=>threats.every(b=>{const lo=Math.max(t,b.lo-dt),hi=Math.min(u,b.hi+dt);if(lo>hi)return true;const at=v=>x+(y-x)*(v-t)/(u-t);return Math.max(Math.min(at(lo),at(hi))-b.x,b.x-Math.max(at(lo),at(hi)),0)>=32+margin;});
 const step=dt*Math.max(1,Math.round(.075/dt)), n=Math.ceil(1.15/step);
 let states=[{x:s.px,cost:0,first:0,route:[]}], deepest=0;
 for(let i=0;i<n;i++){
  const next=new Map(), t=i*step;
  for(const st of states)for(const m of [-1,0,1]){
   const x=clamp(st.x+m*270*step);if(!safe(st.x,x,t,t+step))continue;
   const cost=st.cost+Math.abs(x-preferred)*.012+Math.abs(m)*.18+(i===0&&m!==Math.sign(preferred-s.px)? .3:0);
   const v={x,cost,first:i?st.first:m,route:[...st.route,x]}, key=Math.round(x/5);
   if(!next.has(key)||next.get(key).cost>cost)next.set(key,v);
  }
  if(!next.size)break;states=[...next.values()];deepest=i+1;
 }
 if(!deepest){
  const choices=[-1,0,1].map(move=>{const x=clamp(s.px+move*270*dt);let clearance=Infinity;for(const b of threats)if(b.lo<=dt&&b.hi>=0)clearance=Math.min(clearance,Math.abs(x-b.x));return {move,x,clearance};}).sort((a,b)=>b.clearance-a.clearance||Math.abs(a.x-preferred)-Math.abs(b.x-preferred));
  return {move:choices[0].move,route:[choices[0].x],seconds:0,complete:false,threats:threats.length};
 }
 const best=states.sort((a,b)=>a.cost-b.cost)[0];
 return {move:best.first,route:best.route,seconds:deepest*step,complete:deepest===n,threats:threats.length};
}
// Pure decision function: observes state, never changes physics or inventory.
function planAutopilot(s, difficulty='advanced') {
 const horizon={rookie:.35,advanced:.8,expert:1.25,maximum:1.8}[difficulty]||.8;
 const clamp=x=>Math.max(32,Math.min(608,x));
 const speed=185+s.level*12;
 const threats=s.bombs.map(b=>({bomb:b,x:b.x+2,enter:(570-b.y-b.h)/speed,exit:(593-b.y)/speed})).filter(b=>b.exit>=0&&b.enter<horizon);
 // Evaluate the entire time interval during which a bomb overlaps the aircraft vertically.
 const pathRisk=(x,ignore=null)=>{let risk=0,near=0;const pos=t=>s.px+Math.sign(x-s.px)*Math.min(Math.abs(x-s.px),270*Math.max(0,t));for(const b of threats){if(b.bomb===ignore)continue;const lo=Math.max(0,b.enter-.035),hi=Math.min(horizon,b.exit+.035);if(hi<lo)continue;const l=Math.min(pos(lo),pos(hi)),r=Math.max(pos(lo),pos(hi));const d=Math.max(l-b.x,b.x-r,0);if(d<36)risk+=1+(36-d)/36;near+=Math.max(0,65-d);}return {risk,near};};
 const interval=Math.max(.045,(.65-.035*(s.level-1))*s.aliens.length/55);
 // Match the engine's frame-quantized timer (discard overshoot).
 const dt=Math.max(.004,Math.min(.04,s.dt||1/60));
 const precision=s.aliens.length<=5;
 // Cache formation offsets for each future step, including vertical descent.
 const offsetsAt=[{x:0,y:0}];let lo=s.minX,hi=s.maxX,d=s.dir,dx=0,dy=0;
 for(let i=0;i<Math.ceil(3.8/interval)+2;i++){if(lo+d*10<18||hi+d*10+33>622){d=-d;dy+=15}else{dx+=d*10;lo+=d*10;hi+=d*10}offsetsAt.push({x:dx,y:dy});}
 const first=Math.max(1,Math.ceil((interval-s.step-1e-9)/dt));
 const period=Math.max(1,Math.ceil((interval-1e-9)/dt));
 const offsetAt=t=>{const frames=Math.max(0,Math.round(t/dt));return offsetsAt[Math.min(offsetsAt.length-1,frames<first?0:1+Math.floor((frames-first)/period))];};
 const predict=(a,t)=>a.x+offsetAt(t).x+16.5;
 // A/C: restore preemptive candidate weighting for near-unavoidable potential
 // firing lanes. This remains active during invasion pressure.
 const earlyLaunch=Math.max(dt,s.enemyClock??Infinity), earlyLanes=[];
 if(experiment.earlyDefense&&earlyLaunch<=.45){
  const bottom=new Map();for(const a of s.aliens)if(!bottom.has(a.x)||bottom.get(a.x).y<a.y)bottom.set(a.x,a);
  const o=offsetAt(earlyLaunch);
  for(const a of bottom.values()){
   const flight=Math.max(0,(570-a.y-o.y-36)/speed);
   const radius=Math.max(0,35-270*Math.max(0,flight-dt));
   if(radius>0)earlyLanes.push({x:a.x+o.x+17,radius,flight});
  }
 }
 const preRisk=x=>{
  if(!earlyLanes.length)return 0;
  const at=s.px+Math.sign(x-s.px)*Math.min(Math.abs(x-s.px),270*earlyLaunch);
  return earlyLanes.reduce((sum,b)=>sum+Math.max(0,b.radius+8-Math.abs(at-b.x)),0);
 };
 const defensiveUtility=(x,utility)=>earlyLanes.length?utility-preRisk(x)*8:utility;
 // Trace a laser through shields and the moving formation, using actual hitboxes.
 const trace=(x,y,h,start=0)=>{for(let t=dt;t<1.4;t+=dt){const yy=y-440*t;if(yy<55)break;const time=start+t, o=offsetAt(time);
 if((s.blocks||[]).some(b=>Math.abs(b.x+2-x)<4&&yy<b.y+4&&yy+h>b.y))return null;
 if(s.ufo&&x+2>s.ufo.x+105*time&&x-2<s.ufo.x+105*time+45&&yy<91&&yy+h>73)return s.ufo;
 for(const a of s.aliens)if(x+2>a.x+o.x&&x-2<a.x+o.x+33&&yy<a.y+o.y+24&&yy+h>a.y+o.y)return a;
 }return null;};
 const reserved=new Set();for(const shot of s.shots||[]){const hit=trace(shot.x+2,shot.y,shot.h);if(hit)reserved.add(hit);}
 const safeShot=x=>jwstShotSafe(x-2,565,13,0,s.webbClock,s.webb);
 // Simulate actual formation steps, including acceleration after removals.
 const invasionETA=as=>{if(!as.length)return Infinity;let lo=Math.min(...as.map(a=>a.x)),hi=Math.max(...as.map(a=>a.x)),bottom=Math.max(...as.map(a=>a.y+24)),d=s.dir,n=0;const tick=Math.max(.045,(.65-.035*(s.level-1))*as.length/55);while(bottom<565&&n<5000){n++;if(lo+d*10<18||hi+d*10+33>622){d=-d;bottom+=15}else{lo+=d*10;hi+=d*10}}return Math.max(0,n*tick-s.step)};
 const eta=invasionETA(s.aliens), cols=[...new Set(s.aliens.map(a=>a.x))].sort((a,b)=>a-b);
 const edgeWeight=Math.min(10,3+(s.level-1)*.25), pressure=Math.max(0,1-Math.min(eta,20)/20);
 const posture=eta<=4?'EMERGENCY':eta<=12?'AGGRESSIVE':eta<=25?'STRATEGIC':'NORMAL';
 const recovery=(s.idle||0)>=(eta<=4?.25:eta<=12?.5:eta<=25?1:1.5);
 const targets=s.aliens.map(a=>{const i=cols.indexOf(a.x),edge=i===0||i===cols.length-1,leading=s.dir>0?i===cols.length-1:i===0,alone=s.aliens.filter(b=>b.x===a.x).length===1;let weight=edge?(leading?edgeWeight:edgeWeight*.75):i===1||i===cols.length-2?2:1;if(edge&&alone)weight*=1.5;const gain=edge&&alone?Math.max(0,Math.min(20,invasionETA(s.aliens.filter(b=>b!==a))-eta)):0;let t=Math.max(0,(565-a.y-12)/440);for(let j=0;j<3;j++)t=Math.max(0,(565-a.y-offsetAt(t).y-12)/440);return {a,x:predict(a,t),value:((18+a.y*.045+(a.r===0?8+s.streak*18:0))*weight+gain*4+pressure*Math.max(0,a.y+24-350)*.8)*(reserved.has(a)?.15:1)};});
 const guns=s.raider?[-9,9]:[0];
 if(s.ufo&&eta>12&&!reserved.has(s.ufo)){const flight=(565-82)/440;for(const gun of guns){let x=s.ufo.x+22.5+105*flight-gun;for(let i=0;i<5;i++)x=s.ufo.x+22.5+105*(flight+Math.abs(clamp(x)-s.px)/270)-gun;if(x>=32&&x<=608&&safeShot(x+gun)&&trace(x+gun,565,13,Math.abs(x-s.px)/270)===s.ufo)targets.push({a:s.ufo,x,value:Math.max(150,...targets.map(t=>t.value))*1.25+(s.nextAward-s.score<=150?100:0)});}}
 // Commit to a firing lane when formation motion approaches aircraft speed.
 const ratio=10/interval/270;
 const ambush=!recovery&&!precision&&(ratio>=.65||(s.previous?.ambush&&ratio>=.50));
 const candidates=[s.px,...Array.from({length:25},(_,i)=>32+i*24),...targets.map(a=>clamp(a.x))];
 let best=null;
 const values=new Map(targets.map(t=>[t.a,t.value]));
 const laneCandidates=[s.px,...Array.from({length:64},(_,i)=>32+i*576/63)];
 if(recovery&&!precision){
   // Prefer the earliest reachable safe hit; retain path-risk priority.
   for(const x of [s.px,...Array.from({length:32},(_,i)=>32+i*576/31)]){
     const r=pathRisk(x),travel=Math.abs(x-s.px)/270;
     let utility=-1000-travel*100-r.near*2;
     for(let delay=travel;delay<=travel+.24;delay+=.06){
       if(!guns.every(g=>safeShot(x+g)))continue;
       const hits=guns.map(g=>trace(x+g,565,13,delay));
       const hit=hits.find(a=>a&&a!==s.ufo&&!reserved.has(a));
       if(hit){utility=250-delay*220-travel*45-r.near*2+Math.min(100,(values.get(hit)||0)*.15);break;}
     }
     if(!best||r.risk<best.risk-1e-9||(Math.abs(r.risk-best.risk)<1e-9&&defensiveUtility(x,utility)>best.utility))best={x,...r,utility:defensiveUtility(x,utility)};
   }
 } else if(precision){
   // Search reachable firing positions, including holding still and short moves.
   const ready=Math.max(0,(s.fireClock||0)-dt);
   const occupied=(s.shots||[]).filter(a=>!a.wing);
   const wait=(!s.ncta&&occupied.length>=(s.raider?2:1))?Math.max(0,...occupied.map(a=>Math.min(1.2,(a.y-55)/440))):0;
   for(const x of [s.px,...Array.from({length:65},(_,i)=>32+i*9)]){
     const r=pathRisk(x),travel=Math.abs(x-s.px)/270;
     let utility=-1000-travel*30-r.near*2;
     for(let delay=Math.max(travel,ready,wait);delay<=Math.max(travel,ready,wait)+.55;delay+=dt*2){
       const hits=guns.map(g=>trace(x+g,565,13,delay));
       const hit=hits.find(a=>a&&a!==s.ufo&&!reserved.has(a));
       if(hit){utility=Math.max(utility,200-delay*100-travel*35-r.near*2);break;}
     }
     if(!best||r.risk<best.risk-1e-9||(Math.abs(r.risk-best.risk)<1e-9&&defensiveUtility(x,utility)>best.utility))best={x,...r,utility:defensiveUtility(x,utility)};
   }
 } else if(ambush&&s.replan!==false){
   for(const x of laneCandidates){const {risk,near}=pathRisk(x);let total=0;const seen=new Set();const travel=Math.abs(x-s.px)/270;
     for(let t=travel;t<1.35;t+=.18){for(const gun of guns){const a=trace(x+gun,565,13,t);if(a&&!seen.has(a)){seen.add(a);total+=(values.get(a)||0)/(1+t*.65);}}}
     const utility=total-near*2-Math.abs(x-s.px)*.65+(Math.abs(x-(s.previous?.x??s.px))<12?30:0);
     if(!best||risk<best.risk-1e-9||(Math.abs(risk-best.risk)<1e-9&&defensiveUtility(x,utility)>best.utility))best={x,utility:defensiveUtility(x,utility),risk,near};
   }
 } else if(ambush&&s.previous){const x=s.previous.x;const r=pathRisk(x);if(!r.risk&&!preRisk(x))best={x,...r,utility:0};}
 const laneChosen=!!best;
 for(const x of (laneChosen?[]:candidates)){const {risk,near}=pathRisk(x);
 const target=targets.reduce((v,a)=>Math.max(v,a.value-Math.abs(a.x-x)*(a.a===s.ufo?3:.65)),0);
 const utility=target-near*2-Math.abs(x-s.px)*.12-(s.previous&&Math.sign(x-s.px)*s.previous.move<0?18:0)+(guns.every(o=>safeShot(x+o))?0:-35);
 if(!best||risk<best.risk-1e-9||(Math.abs(risk-best.risk)<1e-9&&defensiveUtility(x,utility)>best.utility))best={x,utility:defensiveUtility(x,utility),risk,near};}
 const x=best?.x??s.px; let move=Math.abs(x-s.px)<(ambush?7:3)?0:Math.sign(x-s.px);
 // Preserve offensive destination; intervene only for a concrete collision or
 // an imminent shot with insufficient escape distance. Speculation never vetoes fire.
 const launch=Math.max(dt,s.enemyClock??Infinity), lanes=[];
 const budget=experiment.earlyDefense?1:(eta<=4?0:eta<=12?(s.lives>1?0:.25):eta<=25?.5:1);
 const preferredMove=move;
 const escape=pathRisk(x).risk>0?escapePlan(s,x,dt):null;
 if(escape)move=escape.move;
 let preemptive=false;
 if(experiment.earlyDefense){
  lanes.push(...earlyLanes);
  if(!escape&&lanes.length){
   const dest=m=>clamp(s.px+m*270*earlyLaunch);
   const initial=preRisk(dest(move));
   const choices=[move,-1,0,1].map(m=>({m,r:pathRisk(dest(m)).risk,p:preRisk(dest(m))})).sort((a,b)=>a.r-b.r||a.p-b.p);
   const chosen=choices[0];
   if(initial>0&&chosen.r===0&&chosen.p<initial-1){move=chosen.m;preemptive=move!==preferredMove;}
  }
 }else if(!escape&&budget>0&&launch<=.12*budget){
   const bottom=new Map();for(const a of s.aliens)if(!bottom.has(a.x)||bottom.get(a.x).y<a.y)bottom.set(a.x,a);
   const o=offsetAt(launch);for(const a of bottom.values()){
     const flight=Math.max(0,(570-a.y-o.y-36)/speed),radius=Math.max(0,35-270*Math.max(0,flight-dt));
     if(radius>0)lanes.push({x:a.x+o.x+17,radius,flight});
   }
   const risk=m=>{const at=clamp(s.px+m*270*launch);return lanes.reduce((sum,b)=>sum+Math.max(0,b.radius-Math.abs(at-b.x)),0);};
   const initial=risk(move);if(initial>0){const choices=[move,-1,0,1].filter(m=>pathRisk(clamp(s.px+m*270*launch)).risk===0).sort((a,b)=>risk(a)-risk(b));if(choices.length&&risk(choices[0])<initial-2){move=choices[0];preemptive=move!==preferredMove;}}
 }
 let intercept=null;
 if(experiment.interception&&threats.length&&(pathRisk(x).risk>0||pathRisk(s.px).risk>0)){
  const emergency=!!escape&&!escape.complete;
  const pos=t=>s.px+Math.sign(x-s.px)*Math.min(Math.abs(x-s.px),270*Math.max(0,t));
  const dangers=threats.filter(b=>b.enter<=.55&&b.exit>=0&&(Math.abs(pos(Math.max(0,b.enter))-b.x)<42||Math.abs(s.px-b.x)<42));
  const occupied=(s.shots||[]).filter(a=>!a.wing);
  // Predict the first collision along one laser's short flight. Match the
  // game frame order (shield first, existing projectile before alien/UFO).
  const projected=(shot,delay)=>{
   if(shot.wing)return null;
   for(let k=0;k<Math.ceil(.55/dt);k++){
    const t=delay+k*dt, yy=shot.y-440*(k+1)*dt;
    if(yy<55)return null;
    const box={...shot,y:yy},prior={...shot,y:yy+440*dt};
    if((s.blocks||[]).some(b=>box.x<b.x+4&&box.x+box.w>b.x&&yy<b.y+4&&yy+box.h>b.y))return null;
    let target=null,when=Infinity;
    for(const b of s.bombs){
     if(b.y+speed*t>610)continue;
     const time=interceptionTime(prior,{...b,y:b.y+speed*t},dt,s.level);
     if(time<when){when=time;target=b;}
    }
    if(target)return {bomb:target,time:t+when};
    const o=offsetAt(t+dt);
    if(s.aliens.some(a=>box.x<a.x+o.x+33&&box.x+box.w>a.x+o.x&&yy<a.y+o.y+24&&yy+box.h>a.y+o.y))return null;
    if(s.ufo&&box.x<s.ufo.x+105*(t+dt)+45&&box.x+box.w>s.ufo.x+105*(t+dt)&&yy<91&&yy+box.h>73)return null;
   }
   return null;
  };
  if(dangers.length){
   const covered=new Set(occupied.map(b=>projected(b,0)?.bomb).filter(Boolean));
   // Do not assume an occupied projectile slot will become free. Replan on
   // the next tick instead, including during a multi-frame aiming approach.
   for(let n=0;n<=Math.floor(.12/dt);n++){
    const delay=n*dt;
    if(s.fireClock>delay+dt+1e-9||(!((s.ncta||0)>delay+dt)&&occupied.length>=(s.raider?2:1)))continue;
    for(const m of [move,0,-1,1].filter((v,i,a)=>a.indexOf(v)===i)){
     const dest=clamp(s.px+m*270*(delay+dt));
     if(!guns.every(g=>jwstShotSafe(dest+g-2,565,13,dt,s.webbClock-delay,s.webb?{...s.webb,x:s.webb.x+85*delay}:null)))continue;
     for(const gun of guns){
      if(!dangers.some(b=>!covered.has(b.bomb)&&Math.abs(dest+gun-b.x)<4))continue;
      const hit=projected({x:dest+gun-2,y:565,w:4,h:13},delay);
      if(!hit||covered.has(hit.bomb))continue;
      const danger=dangers.find(b=>b.bomb===hit.bomb);
      if(!danger||hit.time>Math.max(dt,danger.enter)+1e-9)continue;
      if(pathRisk(dest,hit.bomb).risk>0)continue;
      const merit=hit.time+delay*.5+Math.abs(dest-x)/270*.04+(m!==move?.035:0);
      if(!intercept||merit<intercept.merit)intercept={move:m,gun,fire:n===0,fireX:dest,emergency,merit,targetX:hit.bomb.x,targetY:hit.bomb.y,impactTime:hit.time};
     }
    }
   }
  }
  if(intercept)move=intercept.move;
 }
 const offsets=guns;const aligned=targets.some(a=>offsets.some(o=>Math.abs(a.x-s.px-o)<(difficulty==='rookie'?25:17)));
 const firingX=clamp(s.px+move*270*dt);
 const hits=offsets.map(o=>trace(firingX+o,565,13));
 const ufoHit=hits.some(a=>a&&a===s.ufo&&!reserved.has(a));
 const useful=hits.some(a=>a&&!reserved.has(a)&&(a!==s.ufo||eta>12));
 const jwstClear=offsets.every(o=>safeShot(firingX+o));
 const wantsFire=intercept?intercept.fire:useful||(!precision&&ambush&&hits.some(a=>a&&a!==s.ufo));
 window.aiAnalytics?.veto("player",!!wantsFire&&!jwstClear&&s.fireClock<=0&&(s.ncta>0||s.shots.filter(b=>!b.wing).length<(s.raider?2:1)));
 const fire=jwstClear&&wantsFire;

 const groups=[[],[],[],[]];for(const a of s.aliens)groups[(a.x+16.5>=320?1:0)+(a.y+12>=287.5?2:0)].push(a);
 const deepest=Math.max(0,...s.aliens.map(a=>a.y+24));
 const urgent=deepest>=490||eta<=4;
 const width=as=>as.length?Math.max(...as.map(a=>a.x))-Math.min(...as.map(a=>a.x))+33:0;
 const ranked=groups.map((g,q)=>{const rest=s.aliens.filter(a=>!g.includes(a)),after=invasionETA(rest),gain=Math.min(60,after)-Math.min(60,eta),shrink=width(s.aliens)-width(rest),deep=g.filter(a=>a.y+24>=deepest-15).length;return {q,n:g.length,deep,gain,shrink,utility:g.length+shrink*.12+gain*2+deep*(urgent?12:1)}}).filter(g=>g.n>0).sort((a,b)=>b.utility-a.utility);
 const pick=ranked[0]||{q:0,n:0,deep:0,gain:0,shrink:0},q=pick.q;
 const emergency=urgent&&pick.deep>0;
 const dense=pick.n>=18&&pick.n>=Math.ceil(s.aliens.length*.40);
 const strategic=pick.n>=12&&pick.shrink>=92&&pick.gain>=3;
 const nearAward=s.score!=null&&s.nextAward-s.score<=700;
 const sentinel=s.missiles>0&&(emergency||(s.missiles>=2&&(dense||strategic)&&((s.missiles===3&&nearAward)||((eta<=12||deepest>=425)&&(s.missiles===3||pick.gain>=5)))));

 return {move,fire,precision,sentinel,quadrant:q,x,ambush:escape||preemptive||intercept?false:ambush,escape,preemptive,intercept,lanes,budget,preferredMove,sentinelPlan:{eta,deepest,...pick,emergency},reason:sentinel?'DEPLOY SENTINEL':intercept?(intercept.fire?'INTERCEPT INCOMING MISSILE':'ALIGN MISSILE INTERCEPTION'):escape?'ESCAPE ROUTE':preemptive?'PREEMPTIVE DEFENSE':best?.near>0?'EVADE THREAT':!offsets.every(o=>safeShot(s.px+o))?'PROTECT JWST':ufoHit&&fire?'INTERCEPT UFO':precision?'PRECISION · '+posture:recovery?'RECOVERY · '+posture:ambush?'AMBUSH · '+posture:fire?'ENGAGE TARGET · '+posture:'ALIGN TARGET · '+posture};
}

// Final release check at the actual aircraft position, with engine collision order.
function precisionShotHit(s,x,dt){
 let as=s.aliens.map(a=>({...a})),bs=s.blocks.map(b=>({...b})),step=s.step,dir=s.dir,y=565;
 const interval=Math.max(.045,(.65-.035*(s.level-1))*as.length/55);
 const hit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 for(let i=1;i<=Math.ceil(1.3/dt);i++){
  step+=dt;if(step>=interval){step=0;const edge=as.some(a=>a.x+dir*10<18||a.x+dir*10+33>622);if(edge)dir=-dir;for(const a of as){if(edge)a.y+=15;else a.x+=dir*10;}if(as.some(a=>a.y+24>=565))return false;bs=bs.filter(b=>!as.some(a=>hit({...b,w:4,h:4},{...a,w:33,h:24})));}
  y-=440*dt;const shot={x:x-2,y,w:4,h:13};if(y<55||bs.some(b=>hit(shot,{...b,w:4,h:4})))return false;
  if(s.ufo&&hit(shot,{...s.ufo,x:s.ufo.x+105*i*dt}))return true;
  if(as.some(a=>hit(shot,{...a,w:33,h:24})))return true;
 }return false;
}

(()=>{
 const button=document.querySelector('#aiToggle'), difficulty=document.querySelector('#aiDifficulty'), status=document.querySelector('#aiStatus'), restart=document.querySelector('#aiRestart');
 let enabled=false,clock=0,decision=null,overTime=0,laneClock=0,lastLevel=0,stats=null,lastMove=0,idle=0;
 window.invadersAiShotReleased=()=>{idle=0;};
 const clear=()=>{for(const k of ['ArrowLeft','ArrowRight','KeyA','KeyD','Space'])keys.delete(k)};
 function toggle(){enabled=!enabled;clear();clock=0;decision=null;idle=0;laneClock=0;button.textContent='I · AI: '+(enabled?'ON':'OFF');button.setAttribute('aria-pressed',String(enabled));status.textContent=enabled?'AI READY':'MANUAL CONTROL';if(enabled&&['play','pause','target','launch','blast','intervention'].includes(mode))markAiRun();}
 button.onclick=toggle;
 window.addEventListener('keydown',e=>{if(e.code==='KeyI'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();toggle()}},true);
 window.invadersAiEnabled=()=>enabled;
 window.invadersAiInterceptShot=(offset,dt)=>{
  const p=decision?.intercept;
  return experiment.interception&&p?.fire&&p.gun===offset&&Math.abs(px-p.fireX)<.01?p:null;
 };
 window.invadersAiFireSafe=dt=>(experiment.interception&&decision?.intercept?.fire&&Math.abs(px-decision.intercept.fireX)<.01)||aliens.length>5||(raider?[-9,9]:[0]).some(o=>precisionShotHit({aliens,blocks,step,dir,level,ufo},px+o,Math.max(.004,dt)));
 window.invadersAiTick=dt=>{if(!enabled)return;if(mode==='over'){clear();if(stats){document.querySelector('#aiDebrief').textContent=`AI DEBRIEF · Level ${level} · Score ${score} · Lives ${lives} · Sentinel ${missiles} · Direction reversals ${stats.reversals} · Ambush time ${stats.ambush.toFixed(1)}s · ${lives?'Invasion or other non-life defeat':'Lives exhausted'}`;stats=null;}overTime+=dt;if(restart.checked&&overTime>2){overTime=0;start()}return}overTime=0;if(mode!=='play'||achievementTime>0){clear();clock=0;decision=null;laneClock=0;idle=0;return}markAiRun();if(!stats||(level===1&&lastLevel>1)){stats={reversals:0,ambush:0};lastMove=0;document.querySelector('#aiDebrief').textContent='';}if(lastLevel!==level){decision=null;laneClock=0;idle=0;lastLevel=level;}idle+=dt;laneClock-=dt;clock-=dt;if(clock<=0||!decision||aliens.length<=5||(experiment.earlyDefense&&enemyClock<=.45)||decision?.intercept||bombs.some(b=>b.y+b.h>=570-(185+level*12)*(experiment.earlyDefense?1.15:.45)&&b.y<593)){clock=1/({rookie:5,advanced:20,expert:30,maximum:60}[difficulty.value]);if(unlocked&&!raider)switchAircraft();const replan=laneClock<=0||!decision?.ambush;decision=planAutopilot({previous:decision,replan,idle,dt,enemyClock,lives,fireClock,ncta,px,level,aliens,bombs,shots,blocks,webb,webbClock,ufo,dir,step,minX:Math.min(...aliens.map(a=>a.x)),maxX:Math.max(...aliens.map(a=>a.x)),raider,streak,missiles,score,nextAward},difficulty.value);if(replan&&decision.ambush)laneClock=.65;status.textContent='AI · '+decision.reason;if(decision.sentinel){window.aiAnalytics?.event("sentinelPlan",decision.sentinelPlan);clear();selectMissile();quadrant=decision.quadrant;launch();return}}
 window.aiDefense?.sample(dt,decision);clear();const dead=decision.ambush?7:3;const movement=(decision.escape||decision.preemptive||decision.intercept)?decision.move:Math.abs(decision.x-px)<=dead?0:Math.sign(decision.x-px);if(movement&&lastMove&&movement!==lastMove)stats.reversals++;if(movement)lastMove=movement;if(decision.ambush)stats.ambush+=dt;if(movement<0)keys.add('ArrowLeft');if(movement>0)keys.add('ArrowRight');if(decision.fire)keys.add('Space');};
})();

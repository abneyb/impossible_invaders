// Observation only: no control decisions or random draws.
(()=>{
 let run, idle=0, counts={}, startLevel=0, pending=null;
 const $=id=>document.getElementById(id);
 function reset(){run={levels:{},gaps:[],frames:0,slowFrames:0,peakFrameMs:0};idle=0;counts={};pending=null;}
 function close(){if(idle>=1)run.gaps.push({level:startLevel,seconds:+idle.toFixed(3),reasons:counts});idle=0;counts={};}
 function before(dt,raw){if(!run)reset();pending=null;if(!window.invadersAiEnabled?.()||mode!=='play'||achievementTime>0){close();return;}const l=run.levels[level]||={seconds:0,shots:0,idleSeconds:0,maxIdle:0,missilesAtStart:missiles,timing:Array(201).fill(0),ticks:0,nctaAwards:0};l.seconds+=dt;run.frames++;run.peakFrameMs=Math.max(run.peakFrameMs,raw);if(raw>25)run.slowFrames++;pending={dt,l,level,shots:0,reason:'No fire requested'};}
 function timing(ms){if(pending){pending.l.timing[Math.min(200,Math.floor(ms*2))]++;pending.l.ticks++;}}
 function gate(reason){if(pending)pending.reason=reason==='No fire requested'?reason+' ('+($('aiStatus').textContent||'unknown')+')':reason;}
 function event(k,d){if(!pending)return;if(k==='playerShots'){pending.shots+=d?.count??1;pending.l.shots+=d?.count??1;}if(k==='ncta')pending.l.nctaAwards++;}
 function after(){if(!pending)return;const p=pending;pending=null;if(p.shots){close();return;}if(idle&&startLevel!==p.level)close();if(!idle)startLevel=p.level;idle+=p.dt;counts[p.reason]=(counts[p.reason]||0)+p.dt;p.l.idleSeconds+=p.dt;p.l.maxIdle=Math.max(p.l.maxIdle,idle);}
 function result(){close();const r=JSON.parse(JSON.stringify(run));for(const l of Object.values(r.levels)){for(const q of [95,99]){let n=0,i=0;for(;i<201;i++){n+=l.timing[i];if(n>=l.ticks*q/100)break;}l['p'+q+'Ms']=l.ticks?Math.min(200,i+1)/2:null;}delete l.timing;}return r;}
 window.aiDiagnostics={reset,before,timing,gate,event,after,result};reset();
})();

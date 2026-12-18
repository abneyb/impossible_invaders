// Graphics mode selection: presentation only, no simulation reset.
(()=>{
const cinematicGraphics=captureGraphics();
const sprites=[["00011111000","00100000100","01101010110","11000000011","11101110111","00111111100","01001010010","10010001001"],["10000000001","11000100011","01101110110","00111111100","01100100110","11111111111","10001110001","00010001000"],["00000100000","00001110000","10011011001","11110101111","01111111110","00101010100","00011111000","00100000100"]];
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
function drawB2(x,y){b2.forEach((row,r)=>[...row].forEach((v,k)=>{if(v!=='.')rect(x-30+k*2,y+r*2,2,2,v==='C'?'#baffc4':'#43ed58')}));}
function polygon(x,y,pts,color){g.fillStyle=color;g.beginPath();pts.forEach(([a,b],i)=>i?g.lineTo(Math.round(x+a),Math.round(y+b)):g.moveTo(Math.round(x+a),Math.round(y+b)));g.closePath();g.fill()}
function drawRaider(x,y){polygon(x,y,[[0,0],[30,19],[30,23],[15,19],[8,24],[0,20],[-8,24],[-15,19],[-30,23],[-30,19]],'#69d8ff');rect(x-3,y+7,6,5,'#e0ffff')}
function drawWing(x,y){polygon(x,y,[[0,0],[21,17],[10,16],[0,23],[-10,16],[-21,17]],'#a0eaff');rect(x-2,y+8,4,4,'#fff')}
function drawWebb(){const x=webb.x+30,y=webb.y;polygon(x,y+17,[[-30,0],[-20,12],[20,12],[30,0],[18,-5],[-18,-5]],'#aeb9ce');for(let r=0;r<3;r++)for(let k=0;k<5;k++){if(r!==1&&(k===0||k===4))continue;const a=x+(k-2)*8+(r===1?0:4),b=y+r*7;polygon(a,b,[[0,-4],[4,-2],[4,2],[0,4],[-4,2],[-4,-2]],'#ffd45c')}text('JWST',x,y-4,10,'#ffd45c','center')}
const classicGraphics={drawB2,drawRaider,drawWing,drawWebb,
 background:()=>{rect(0,0,W,H,'#000');for(const s of stars.slice(0,65))rect(Math.floor(s.x),Math.floor((s.y+visualTime*s.s*.15)%H),1,1,'#667780')},
 alienHD:a=>{const sp=sprites[a.r===0?2:a.r<3?1:0];sp.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')rect(a.x+x*3+(Math.floor(visualTime*3)%2&&y>5?(x<5?-2:2):0),a.y+y*3,3,3,['#ff9cdb','#a8aaff','#a8ffb8'][a.r===0?0:a.r<3?1:2])}))},
 mysteryHD:u=>{rect(u.x+12,u.y,21,5,'#f44');rect(u.x+5,u.y+5,35,5,'#f44');rect(u.x,u.y+10,45,5,'#f44');for(let i=0;i<3;i++)rect(u.x+8+i*13,u.y+15,5,3,'#f44')},
 blockHD:b=>rect(b.x,b.y,4,4,'#43ed58'),laser:(s,col)=>rect(s.x,s.y,s.w,s.h,col)};
// Assign global render functions outside this scope to avoid local sprite name shadowing.
const select=document.querySelector('#graphicsMode'), labels={classic:'CLASSIC RETRO',retro:'RETRO 3D',cinematic:'CINEMATIC HD'};
const modes=['classic','retro','cinematic'];
function apply(value){if(!modes.includes(value))value='cinematic';select.value=value;installGraphics(value==='classic'?classicGraphics:value==='retro'?retroGraphics:cinematicGraphics);document.querySelector('#renderer').textContent=labels[value]+(value==='classic'?' · PIXEL ARCADE':retro?' · WEBGL':' · CANVAS HD FALLBACK');document.querySelector('.screen').dataset.graphics=value;try{localStorage.setItem('invaders-graphics-mode',value)}catch(e){}}
select.addEventListener('change',()=>apply(select.value));document.querySelector('#cycleGraphics').onclick=()=>apply(modes[(modes.indexOf(select.value)+1)%3]);
window.addEventListener('keydown',e=>{if(e.code==='KeyG'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();apply(modes[(modes.indexOf(select.value)+1)%3])}},true);
let initial='cinematic';try{initial=localStorage.getItem('invaders-graphics-mode')||initial}catch(e){}apply(initial);
})();

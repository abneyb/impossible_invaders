// Presentation-only layer; gameplay state and update functions are unchanged.
(()=>{
const sky=document.createElement('canvas');sky.width=sky.height=1920;const p=sky.getContext('2d');p.scale(3,3);let r=123;const random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
p.fillStyle='#030711';p.fillRect(0,0,640,640);for(let i=0;i<160;i++){let x=random()*640,y=100+x*.5+(random()-.5)*200,rad=20+random()*100;let q=p.createRadialGradient(x,y,0,x,y,rad);q.addColorStop(0,i%2?'#28549b0c':'#7b3b9a0b');q.addColorStop(1,'#00000000');p.fillStyle=q;p.fillRect(x-rad,y-rad,rad*2,rad*2)}for(let i=0;i<800;i++){p.fillStyle=`rgba(205,225,255,${random()*.7})`;p.fillRect(random()*640,random()*640,.3+random(),.3+random())}
// Procedural spherical planet with fractal continents, clouds and atmospheric scattering.
const planet=document.createElement('canvas');planet.width=planet.height=900;const pg=planet.getContext('2d'),im=pg.createImageData(900,900);const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};function noise(x,y){let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v}function fb(x,y){let n=0,w=.5;for(let i=0;i<5;i++){n+=w*noise(x,y);x=x*2.03+17;y=y*2.03+9;w*=.5}return n}for(let j=0;j<900;j++)for(let i=0;i<900;i++){let x=(i-450)/426,y=(j-450)/426,d=x*x+y*y,k=(j*900+i)*4;if(d>1){let a=Math.max(0,1-(Math.sqrt(d)-1)*18);im.data.set([65,150,255,Math.round(a*a*110)],k);continue}let z=Math.sqrt(1-d),u=Math.atan2(x,z)*3.2+8,v=Math.asin(y)*3.2+5,land=fb(u,v),cloud=Math.max(0,(fb(u*2.5+23,v*2.5)-.49)*3.5),light=Math.max(.07,(-x*.55-y*.55+z*.62)),rim=Math.pow(1-z,3);let col=land>.49?[45+land*75,65+land*65,42+land*45]:[12,45+land*40,88+land*65];for(let c=0;c<3;c++)im.data[k+c]=Math.min(255,(col[c]*(1-cloud)+220*cloud)*light+rim*[35,105,205][c]);im.data[k+3]=255}pg.putImageData(im,0,0);p.globalAlpha=.48;p.drawImage(planet,165,400,590,590);p.globalAlpha=1;
// Bright stars with diffraction spikes, kept away from the HUD.
for(let i=0;i<14;i++){let x=random()*640,y=100+random()*300,r=2+random()*5;let q=p.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'#d9edffbb');q.addColorStop(1,'#83baff00');p.fillStyle=q;p.fillRect(x-r,y-r,r*2,r*2);p.fillStyle='#d9edff99';p.fillRect(x-r,y-.25,r*2,.5);p.fillRect(x-.25,y-r,.5,r*2)}
background=()=>{g.drawImage(sky,0,0,W,H);for(const s of stars){g.globalAlpha=.35+s.r*.2;rect(s.x,(s.y+visualTime*s.s*.15)%H,s.r,s.r,'#d4eaff')}g.globalAlpha=1;const q=g.createLinearGradient(0,0,0,75);q.addColorStop(0,'#050a15ee');q.addColorStop(1,'#050a1500');g.fillStyle=q;g.fillRect(0,0,W,75)};
const originalDraw=draw;draw=()=>{originalDraw();if(mode==='play'||mode==='pause'||mode==='target'){g.save();g.fillStyle='#071221dd';g.fillRect(195,76,250,20);g.strokeStyle=ncta>0?'#ffd45c':'#4c7795';g.strokeRect(195,76,250,20);if(ncta>0){g.fillStyle='#bd7b2855';g.fillRect(196,77,248*ncta/5,18)}text(ncta>0?'NCTA RAPID FIRE '+ncta.toFixed(1)+'s':'COMMANDER HIT STREAK '+streak+'/3',320,90,12,ncta>0?'#ffe39a':'#b6d6ef','center');g.restore()}};
const baseLaser=laser;laser=(s,col)=>{g.save();g.globalCompositeOperation='lighter';glow(s.x+s.w/2,s.y+s.h/2,s.rapid?18:11,col+'77');g.restore();baseLaser(s,col)};
// Layered exhaust and projectile bloom, independent of collision geometry.
const baseB2=drawB2,baseB21=drawRaider;function exhaust(x,y,blue){g.save();g.globalCompositeOperation='lighter';for(const dx of [-13,13]){let q=g.createLinearGradient(x+dx,y+22,x+dx,y+39);q.addColorStop(0,blue?'#b5edffcc':'#c9e9ff99');q.addColorStop(.35,'#459cff66');q.addColorStop(1,'#367cff00');g.fillStyle=q;g.beginPath();g.moveTo(x+dx-3,y+21);g.lineTo(x+dx+3,y+21);g.lineTo(x+dx,y+36+Math.sin(visualTime*28)*3);g.fill()}g.restore()}drawB2=(x,y)=>{exhaust(x,y,false);baseB2(x,y)};drawRaider=(x,y)=>{exhaust(x,y,true);baseB21(x,y)};
// Cached silhouette outlines: dark outer keyline and narrow luminous inner edge.
// Keep the original model colors and gameplay coordinates intact.
if(retro){
 const outlines=new WeakMap();
 function outlined(name,x,y,w,h,bank=0){
  const source=retro.sprite(name,bank,0);let image=outlines.get(source);
  if(!image){image=document.createElement('canvas');image.width=image.height=512;const c=image.getContext('2d');
   const mask=document.createElement('canvas');mask.width=mask.height=512;const m=mask.getContext('2d');
   function tint(color){m.clearRect(0,0,512,512);m.globalCompositeOperation='source-over';m.drawImage(source,0,0);m.globalCompositeOperation='source-in';m.fillStyle=color;m.fillRect(0,0,512,512);m.globalCompositeOperation='source-over'}
   function ring(radius){for(let i=0;i<16;i++){const a=i*Math.PI/8;c.drawImage(mask,Math.cos(a)*radius,Math.sin(a)*radius)}}
   tint('#050b18');ring(17);tint(name==='wing'?'#82ffe5':'#b7dfff');ring(8);c.drawImage(source,0,0);outlines.set(source,image);
  }g.drawImage(image,x-w/2,y-h/2,w,h);
 }
 const bank=()=>keys.has('ArrowLeft')||keys.has('KeyA')?-.25:keys.has('ArrowRight')||keys.has('KeyD')?.25:0;
 drawB2=(x,y)=>{exhaust(x,y,false);outlined('b2',x,y+12,69,48,bank())};
 drawRaider=(x,y)=>{exhaust(x,y,true);outlined('b21',x,y+12,66,48,bank())};
 drawWing=(x,y)=>{outlined('wing',x,y+12,48,39);wingMarker(x,y)};
}else{const oldWing=drawWing;drawWing=(x,y)=>{oldWing(x,y);wingMarker(x,y)}}
function wingMarker(x,y){g.save();g.strokeStyle='#07121e';g.lineWidth=3;g.beginPath();g.moveTo(x-4,y-3);g.lineTo(x,y+1);g.lineTo(x+4,y-3);g.stroke();g.strokeStyle='#82ffe5';g.lineWidth=1.3;g.stroke();g.restore()}
const oldBurst=burst;const rings=[];burst=(x,y,col,n)=>{oldBurst(x,y,col,n);rings.push({x,y,t:0,col});if(rings.length>60)rings.shift()};const oldEffects=effects;effects=dt=>{oldEffects(dt);for(let i=rings.length-1;i>=0;i--){let a=rings[i];a.t+=dt;if(a.t>.45){rings.splice(i,1);continue}g.save();g.globalAlpha=1-a.t/.45;glow(a.x,a.y,8+a.t*40,'#ffb45a99');g.globalCompositeOperation='lighter';glow(a.x,a.y,Math.max(2,18*(1-a.t/.45)),'#fff0b9cc');g.strokeStyle='#ffce86';g.lineWidth=1.4;g.beginPath();g.arc(a.x,a.y,3+a.t*55,0,Math.PI*2);g.stroke();g.restore()}};
const preview=document.querySelector('#modelPreview'),pc=preview.getContext('2d');let angle=0;const select=document.querySelector('#model');function show(){if(!preview.closest('details').open)return;pc.clearRect(0,0,320,220);if(retro){const name=select.value;pc.drawImage(retro.sprite(name,.15*Math.sin(angle),angle),50,0,220,220)}else{pc.fillStyle='#fff';pc.fillText('WebGL unavailable',90,110)}}document.querySelector('#rotate').oninput=e=>{angle=Number(e.target.value);show()};select.onchange=show;preview.closest('details').ontoggle=show;
 document.querySelector('#renderer').textContent=retro?'CINEMATIC CLARITY · WEBGL':'CINEMATIC CLARITY · CANVAS HD FALLBACK';
})();

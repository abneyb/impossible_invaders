// Browser-only Level 5 completion ceremony. The frozen gameplay scripts
// and headless engine do not load this presentation extension.
(()=>{
  'use strict';
  let active=false, resumePending=false, session=0, timeout=0, objectURL=null;
  let dialog, video, message, sound, retry, skip, heading;
  // Registered before the game and graphics key handlers, so held fire,
  // aircraft controls and the Konami sequence cannot leak into gameplay.
  window.addEventListener('keydown',e=>{
    if(!active)return;
    e.stopImmediatePropagation();
    if(e.code==='Escape'){
      e.preventDefault();
      if(!e.repeat)finish();
    }else if(e.code==='Tab'){
      // The native modal dialog handles keyboard focus containment.
    }else if(['Space','Enter'].includes(e.code)&&
             document.activeElement?.tagName==='BUTTON'&&!e.repeat){
      // Preserve native keyboard activation of the focused modal button.
    }else if(!e.ctrlKey&&!e.metaKey&&!e.altKey)e.preventDefault();
  },true);
  window.addEventListener('keyup',e=>{
    if(active)e.stopImmediatePropagation();
  },true);
  function source(){
    const data=document.getElementById('unlockVideoData');
    if(!data)return video.dataset.src;
    // Decode the standalone HTML's exact MP4 lazily, avoiding an enormous
    // data URL and browser-specific URL length limits.
    const binary=atob(data.textContent.trim());
    const bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    objectURL=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
    return objectURL;
  }
  function soundLabel(){
    sound.textContent=video.muted?'ENABLE VIDEO SOUND':'MUTE VIDEO';
    sound.setAttribute('aria-pressed',String(!video.muted));
  }
  function finish(reason=''){
    if(!active)return;
    active=false;session++;clearTimeout(timeout);
    try{video.pause();video.removeAttribute('src');video.load();}catch(e){}
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}
    if(dialog.open)dialog.close();
    keys.clear();
    if(mode==='unlock-video'){
      mode='play';
      // Do not charge the cutscene's duration to the game simulation.
      last=lastRaw=performance.now();
      resumePending=true;
      if(reason)announce('B-21 RAIDER UNLOCKED! — '+reason);
      syncAircraft();
    }
  }
  async function beginPlayback(id, allowMutedFallback=true){
    try{
      await video.play();
      if(!active||id!==session)return;
      retry.hidden=true;message.textContent='';
    }catch(e){
      if(!active||id!==session)return;
      if(e?.name==='NotAllowedError'&&allowMutedFallback&&!video.muted){
        video.muted=true;soundLabel();
        return beginPlayback(id,false);
      }
      if(e?.name==='NotSupportedError'||video.error){
        finish('VIDEO UNAVAILABLE');return;
      }
      // Some browsers disallow even muted autoplay; keep the ceremony
      // accessible and let the user start the clip with a direct gesture.
      retry.hidden=false;
      message.textContent='Select Play Video, or continue to Level 6.';
    }
  }
  function begin(){
    if(active)return;
    active=true;const id=++session;
    keys.clear();mode='unlock-video';
    video.muted=muted;video.loop=false;soundLabel();
    retry.hidden=true;message.textContent='Loading award video…';
    try{
      dialog.showModal();
      heading.focus({preventScroll:true});
      video.src=source();
      // A failed or suspended media pipeline can never stall an AI run
      // indefinitely. Ordinary playback is approximately ten seconds.
      timeout=setTimeout(()=>finish('VIDEO TIMEOUT'),30000);
      beginPlayback(id);
    }catch(e){finish('VIDEO UNAVAILABLE');}
  }
  document.addEventListener('DOMContentLoaded',()=>{
    dialog=document.getElementById('unlockVideo');
    video=document.getElementById('unlockVideoPlayer');
    heading=document.getElementById('unlockVideoTitle');
    message=document.getElementById('unlockVideoStatus');
    sound=document.getElementById('unlockVideoSound');
    retry=document.getElementById('unlockVideoPlay');
    skip=document.getElementById('unlockVideoSkip');
    if(!dialog||!video||typeof dialog.showModal!=='function')return;
    video.addEventListener('ended',()=>finish());
    video.addEventListener('error',()=>finish('VIDEO UNAVAILABLE'));
    dialog.addEventListener('cancel',e=>{e.preventDefault();finish();});
    dialog.addEventListener('close',()=>{if(!dialog.open&&active)finish();});
    skip.addEventListener('click',()=>finish());
    retry.addEventListener('click',()=>beginPlayback(session,false));
    sound.addEventListener('click',()=>{
      video.muted=!video.muted;
      soundLabel();
      if(video.paused)beginPlayback(session,true);
    });
    // Wrap only the browser's frame scheduler. The original frame performs
    // the entire 5->6 transition and awards the B-21 exactly as before.
    // Subsequent frames do not run AI, physics, effects or mission counters
    // while the modal is open. Headless simulation remains byte-identical.
    const frozenLoop=loop;
    loop=function(t){
      if(active||resumePending){last=lastRaw=t;resumePending=false;requestAnimationFrame(loop);return;}
      const previousLevel=level;
      frozenLoop(t);
      if(previousLevel===5&&level===6&&mode==='play')begin();
    };
  },{once:true});
})();

import {createWorld} from './world.js';
import {createPlayer} from './audio.js';

const paths={
  menu:'M4 6h16M4 12h16M4 18h16',
  sound:'M4 10v4m4-7v10m4-14v18m4-14v10m4-7v4',
  sun:'M12 3v2m0 14v2M3 12h2m14 0h2M6 6l1 1m10 10 1 1M6 18l1-1M17 7l1-1 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  moon:'M20 15A8.7 8.7 0 0 1 9 4a8.7 8.7 0 1 0 11 11Z',
  play:'M9 5l11 7-11 7Z',
  pause:'M9 5v14m6-14v14',
  volume:'M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  mute:'M3 9h4l5-4v14l-5-4H3z m13 1 5 5m0-5-5 5',
  effects:'M4 20l12-12 3 3L7 23z M13 11l3 3m3-12v4m-2-2h4M7 3v6M4 6h6',
  color:'M19 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM11 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM21 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  energy:'M4 9l8-5 8 5-8 5z M4 13l8 5 8-5M4 17l8 5 8-5',
  undo:'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3',
  clear:'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5',
  sparkle:'M11 2 13.6 8.4 20 11l-6.4 2.6L11 20l-2.6-6.4L2 11l6.4-2.6L11 2ZM19 16v6m-3-3h6',
  save:'M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4',
  arrow:'M4 12h15m-6-5 6 5-6 5',chevron:'m6 9 6 6 6-6'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
const button=(name,label,attributes='')=>'<button type="button" class="icon-button" aria-label="'+label+'" title="'+label+'" '+attributes+'>'+icon(name)+'</button>';
const asset = name => '/assets/' + name;
const logo=(ivory=false)=>'<img src="'+asset('wordmark-'+(ivory?'ivory':'reference-extracted')+'.png')+'" alt="MUSE.">';
const worlds=[
  {id:'flow', label:'Flow'}, {id:'eden', label:'Eden'},
  {id:'cosmos', label:'Cosmos'}, {id:'aura', label:'Aura'}
];
const fileMode=location.protocol==='file:';
const routeHref=id=>fileMode?'#'+id:id==='home'?'/':id==='worlds'?'/#worlds':'/'+id;
const worldAt=url=>worlds.find(({id})=>id===(fileMode?url.hash.slice(1):url.pathname.replace(/^\/|\/$/g,'')));
const worldsAnchor=url=>url.hash==='#worlds'&&!worldAt(url);
const app=document.querySelector('#app');
const player=createPlayer();
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const effectDefaults={speed:1,texture:.75,width:1};
const artworkSettings={...effectDefaults,palette:0,custom:[-1,0,0]};
const defaultSensitivity=1;
const measured=new Float32Array(3);
let theme='light', sensitivity=defaultSensitivity, renderer, teardown=()=>{};
try { if(localStorage.getItem('muse-theme')==='dark') theme='dark'; } catch {}
const clock=time=>Number.isFinite(time)?Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0'):'–:––';
const readyRoute=()=>{
  teardown();
  const world=worldAt(location);
  const studio=Boolean(world);
  document.title=studio?world.label+' — MUSE.':'MUSE. — Create what you feel';
  app.className=studio?'studio':'home';
  app.dataset.theme=studio?theme:'light';
  app.dataset.world=world?.id??'';
  const header='<header class="header"><a class="brand '+(studio?'':'sticky-brand')+'" href="'+routeHref('home')+'" aria-label="MUSE. home">'+logo()+logo(true)+'</a><div class="utilities">'+button('sound','Sound','data-panel="sound" aria-expanded="false" aria-controls="panel"')+
    (studio?button('moon','Dark theme','id="theme" aria-pressed="false"'):'')+button('menu','Menu','data-panel="menu" aria-expanded="false" aria-controls="panel"')+'</div></header>';
  const panel='<section id="panel" class="panel" aria-label="Controls" hidden></section><input id="file" type="file" accept="audio/*,.mp3,.wav" hidden><p id="status" class="status" role="status"></p>';
  const canvas='<canvas id="art" '+(studio?'tabindex="0" role="img" aria-label="'+world.label+' artwork" aria-describedby="brush-guide"':'aria-hidden="true"')+'></canvas><p class="fallback" hidden>Static artwork preview</p>';
  if(studio) {
    const guidance='<span class="sr-only" id="brush-guide">Use the arrow keys to position the brush. Press Space to make a mark. Press Enter to start or finish a stroke.</span><p class="draw-hint" aria-hidden="true" hidden><span class="pointer-hint">Drag to draw. Tap to make a mark.</span><span class="keyboard-hint">Arrow keys move. Space makes a mark. Enter starts or ends a stroke.</span></p><div class="brush-marker" hidden aria-hidden="true"></div>';
    const edits='<button type="button" class="composition-button" id="surprise" disabled>'+icon('sparkle')+'<span>Surprise me</span></button>'+
      button('undo','Undo drawing change','id="undo" aria-keyshortcuts="Control+Z Meta+Z" disabled')+
      button('clear','Clear drawing','id="clear" disabled');
    app.innerHTML=canvas+header+guidance+'<footer class="dock" aria-label="'+world.label+' controls"><div class="transport">'+button('play','Play','id="play"')+'<div class="track"><span>'+world.label+'</span><small id="track"></small></div><canvas id="wave" width="220" height="44" aria-hidden="true"></canvas><span class="time" id="time" aria-label="Playback time">0:00 / –:––</span>'+button('volume','Mute','id="mute" aria-pressed="false"')+'<input id="volume" type="range" aria-label="Volume" min="0" max="1" step=".01"></div><div class="tools">'+edits+['effects','color','energy'].map(name=>button(name,name[0].toUpperCase()+name.slice(1),'data-panel="'+name+'" aria-expanded="false" aria-controls="panel"')).join('')+button('save','Save artwork','id="save"')+'</div></footer>'+panel;
  } else {
    const cards=worlds.map(({id,label})=>'<a href="'+routeHref(id)+'" class="world"><img src="'+asset(id+'.webp')+'" alt=""><span>'+label+'</span></a>').join('');
    app.innerHTML=header+'<div class="hero">'+canvas+'<div class="lockup">'+logo()+'<p class="tagline">Create what you feel</p><span class="rule"></span><h1>A creative space for feeling and imagination.</h1><a class="begin" href="'+routeHref('flow')+'">Begin the experience '+icon('arrow')+'</a><a class="explore" href="'+routeHref('worlds')+'">Explore the worlds '+icon('chevron')+'</a></div></div><section id="worlds" aria-label="Worlds">'+cards+'</section>'+panel;
  }
  const $=selector=>app.querySelector(selector);
  const art=$('#art');
  const status=$('#status');
  const lifecycle=new AbortController();
  const listen=(node,event,handler,options={})=>node?.addEventListener(event,handler,{...options,signal:lifecycle.signal});
  const undo=$('#undo'), clear=$('#clear'), surprise=$('#surprise'), hint=$('.draw-hint');
  let routeRenderer;
  function syncDrawing() {
    if(!studio||lifecycle.signal.aborted)return;
    const available=!app.classList.contains('static');
    undo.disabled=!available||!routeRenderer?.canUndo;
    clear.disabled=!available||!routeRenderer?.hasStrokes;
    surprise.disabled=!available||typeof routeRenderer?.generate!=='function';
    hint.hidden=!available||Boolean(routeRenderer?.hasStrokes);
  }
  const renderOptions={
    world:world?.id??'home',
    asset,
    bands:studio?()=>measured:undefined,
    onChange:syncDrawing,
    fallback:active=>{app.classList.toggle('static',active);$('.fallback').hidden=!active;syncDrawing();}
  };
  renderer=routeRenderer=createWorld(art,renderOptions);
  Object.assign(renderer.state,artworkSettings,{dark:studio&&theme==='dark'});
  syncDrawing();
  let observer, animation, trigger, activePanel, clearStatus, previousError='';
  function announce(message) {
    status.textContent=message;
    clearTimeout(clearStatus);
    if(message) clearStatus=setTimeout(()=>status.textContent='',6000);
  }
  const panelNode=$('#panel');
  function closePanel(restore=false) {
    if(!activePanel) return;
    panelNode.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    if(restore) trigger.focus();
    activePanel=null;
    trigger=null;
  }
  function range(id,label,min,max,step,value,description='') {
    const valueText=Math.round(value*100)+'%';
    const descriptionAttribute=description?' aria-description="'+description+'"':'';
    return '<label class="range" for="'+id+'"><span>'+label+'</span><output for="'+id+'" aria-hidden="true">'+valueText+
      '</output><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+
      '" aria-valuetext="'+valueText+'"'+descriptionAttribute+'></label>';
  }
  function renderPanel(name,focus=true) {
    panelNode.classList.toggle('upper',name==='sound'||name==='menu');
    panelNode.innerHTML='<h2>'+name[0].toUpperCase()+name.slice(1)+'</h2>';
    if(name==='menu') {
      const links=worlds.map(({id,label})=>'<a href="'+routeHref(id)+'"'+(world?.id===id?' aria-current="page"':'')+'>'+label+'</a>').join('');
      panelNode.innerHTML+='<nav aria-label="Menu"><a href="'+routeHref('home')+'"'+(!studio?' aria-current="page"':'')+'>Home</a>'+links+'<a href="'+routeHref('worlds')+'">Explore the worlds</a></nav>';
    }
    if(name==='sound') panelNode.innerHTML+='<p class="sound-track"></p><button id="panel-play"></button><button id="pick">Choose audio file</button><button id="demo">Use ambient demo</button>';
    if(name==='effects') panelNode.innerHTML+=range('texture','Texture',0,1,.01,artworkSettings.texture)+
      range('speed','Movement speed',0,2,.01,artworkSettings.speed)+
      range('width','Brush width',.15,1.5,.05,artworkSettings.width,'Applies to new strokes.');
    if(name==='energy') panelNode.innerHTML+=range('energy','Audio sensitivity',0,2,.01,sensitivity);
    if(name==='color') panelNode.innerHTML+='<div class="swatches">'+[['Orchid','#ba7abb',0],['Twilight','#778ed8',2],['Rose','#d696ae',4]].map(([label,color,value])=>'<button class="swatch" data-palette="'+value+'" style="--swatch:'+color+'" aria-label="'+label+'" aria-pressed="'+(artworkSettings.custom[0]<0&&artworkSettings.palette===value)+'"></button>').join('')+'</div><label class="custom">Custom color <input id="custom" type="color" value="'+(artworkSettings.custom[0]<0?'#ba7abb':'#'+artworkSettings.custom.map(value=>Math.round(value*255).toString(16).padStart(2,'0')).join(''))+'"></label>';
    if(['effects','energy','color'].includes(name)) panelNode.innerHTML+='<button id="reset">Reset '+name+'</button>';
    updateAudio();
    if(focus) panelNode.querySelector('button,a,input')?.focus();
  }
  listen(app,'click',async event=>{
    const target=event.target.closest('button');
    if(!target) return;
    if(target.dataset.panel) {
      const name=target.dataset.panel;
      const same=activePanel===name;
      closePanel(same);
      if(!same) {
        trigger=target;
        activePanel=name;
        trigger.setAttribute('aria-expanded','true');
        panelNode.hidden=false;
        renderPanel(name);
      }
      return;
    }
    if(['play','panel-play'].includes(target.id)) {await player.toggle();updateAudio();}
    if(target.id==='mute') {player.element.muted=!player.element.muted;updateAudio();}
    if(target.id==='pick') $('#file').click();
    if(target.id==='demo') {player.demo();await player.toggle();updateAudio();}
    if(target===surprise&&!surprise.disabled&&routeRenderer.generate())announce('Composition created.');
    if(target.id==='undo'&&renderer.canUndo) {
      renderer.undo();
      if(undo.disabled)art.focus({preventScroll:true});
      announce('Drawing change undone.');
    }
    if(target.id==='clear'&&renderer.hasStrokes) {
      renderer.clear();
      undo.focus({preventScroll:true});
      announce('Drawing cleared. Undo is available.');
    }
    if(target.id==='theme') {
      theme=theme==='light'?'dark':'light';
      app.dataset.theme=theme;
      renderer.state.dark=theme==='dark';
      renderer.refresh();
      try {localStorage.setItem('muse-theme',theme);} catch {}
      updateTheme();
    }
    if(target.dataset.palette!==undefined) {
      artworkSettings.palette=Number(target.dataset.palette);
      artworkSettings.custom=[-1,0,0];
      for(const swatch of panelNode.querySelectorAll('.swatch')) swatch.setAttribute('aria-pressed',String(swatch===target));
      syncArtwork();
    }
    if(target.id==='reset') {
      if(activePanel==='effects') Object.assign(artworkSettings,effectDefaults);
      if(activePanel==='color') Object.assign(artworkSettings,{palette:0,custom:[-1,0,0]});
      if(activePanel==='energy') sensitivity=defaultSensitivity;
      syncArtwork();
      renderPanel(activePanel,false);
      $('#reset').focus();
    }
    if(target.id==='save') {
      target.disabled=true;
      try {
        const blob=await renderer.capture();
        const url=URL.createObjectURL(blob);
        const stamp=new Date();
        const pad=value=>String(value).padStart(2,'0');
        const filename=[stamp.getFullYear(),pad(stamp.getMonth()+1),pad(stamp.getDate())].join('')+'-'+[stamp.getHours(),stamp.getMinutes(),stamp.getSeconds()].map(pad).join('');
        Object.assign(document.createElement('a'),{href:url,download:'muse-'+world.id+'-'+filename+'.png'}).click();
        setTimeout(()=>URL.revokeObjectURL(url),2000);
        announce('Artwork saved.');
      } catch(error) {announce(error.message);}
      finally {target.disabled=false;}
    }
  });
  listen(document,'pointerdown',event=>{
    if(activePanel&&!panelNode.contains(event.target)&&!event.target.closest('[data-panel]')) closePanel(panelNode.contains(document.activeElement));
  });
  listen(document,'keydown',event=>{if(event.key==='Escape')closePanel(true);});
  listen(app,'input',event=>{
    const {id,value}=event.target;
    if(id==='volume') {player.element.volume=Number(value);player.element.muted=false;updateAudio();}
    if(['texture','speed','width'].includes(id)) artworkSettings[id]=Number(value);
    if(id==='energy') sensitivity=Number(value);
    if(id==='custom') {
      artworkSettings.custom=value.slice(1).match(/../g).map(hex=>parseInt(hex,16)/255);
      panelNode.querySelectorAll('.swatch').forEach(swatch=>swatch.setAttribute('aria-pressed','false'));
    }
    const output=event.target.parentElement.querySelector('output');
    if(output) {
      output.value=Math.round(Number(value)*100)+'%';
      event.target.setAttribute('aria-valuetext',output.value);
    }
    syncArtwork();
  });
  listen($('#file'),'change',async event=>{
    const file=event.target.files[0];
    if(!file) return;
    previousError='';
    player.choose(file);
    event.target.value='';
    await player.toggle();
    updateAudio();
  });
  function syncArtwork(){Object.assign(renderer.state,artworkSettings);renderer.refresh();}
  function setButton(node,name,label) {
    if(!node) return;
    node.innerHTML=icon(name);
    node.setAttribute('aria-label',label);
    node.title=label;
  }
  function updateTheme(){
    const toggle=$('#theme');
    if(!toggle) return;
    toggle.setAttribute('aria-pressed',String(theme==='dark'));
    setButton(toggle,theme==='dark'?'sun':'moon','Dark theme');
    toggle.title=theme==='dark'?'Switch to light theme':'Switch to dark theme';
  }
  function updateAudio(){
    const audio=player.element;
    setButton($('#play'),audio.paused?'play':'pause',audio.paused?'Play':'Pause');
    setButton($('#mute'),audio.muted?'mute':'volume',audio.muted?'Unmute':'Mute');
    $('#mute')?.setAttribute('aria-pressed',String(audio.muted));
    if($('#volume')) $('#volume').value=audio.muted?0:audio.volume;
    if($('#track')) {$('#track').textContent=player.title;$('#track').title=player.title;}
    if($('#time')) $('#time').textContent=clock(audio.currentTime)+' / '+clock(audio.duration);
    if($('#panel-play')) $('#panel-play').textContent=audio.paused?'Play':'Pause';
    if($('.sound-track')) $('.sound-track').textContent=player.title;
    if(player.error&&previousError!==player.error) {previousError=player.error;announce(player.error);}
  }
  for(const name of ['play','pause','loadedmetadata','durationchange','timeupdate','ended','error','volumechange'])listen(player.element,name,updateAudio);
  updateAudio();
  updateTheme();
  if(!studio) {
    observer=new IntersectionObserver(([entry])=>app.classList.toggle('past-hero',!entry.isIntersecting));
    observer.observe($('.lockup img'));
  } else {
    const marker=$('.brush-marker');
    const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    const keyboardPressure=.55;
    let pointer=null, pressure=keyboardPressure, x=.5, y=.5, shaping=false;
    const clamp=value=>Math.min(1,Math.max(0,value));
    const position=(event,rect=art.getBoundingClientRect())=>[
      clamp((event.clientX-rect.left)/rect.width),
      clamp((event.clientY-rect.top)/rect.height)
    ];
    const brushPressure=event=>event.pressure>0&&event.pointerType!=='mouse'?clamp(event.pressure):keyboardPressure;
    function finishKeyboardStroke() {
      if(!shaping)return;
      routeRenderer.endStroke();
      shaping=false;
    }
    function finishPointerStroke() {
      if(pointer===null)return;
      const captured=pointer;
      pointer=null;
      routeRenderer.endStroke();
      routeRenderer.move(x,y,0);
      if(art.hasPointerCapture(captured))art.releasePointerCapture(captured);
    }
    listen(art,'pointerdown',event=>{
      if(pointer!==null||event.button!==0)return;
      finishKeyboardStroke();
      marker.hidden=true;
      pointer=event.pointerId;
      [x,y]=position(event);
      pressure=brushPressure(event);
      art.setPointerCapture(pointer);
      routeRenderer.move(x,y,0);
      routeRenderer.beginStroke(x,y,pressure);
    });
    listen(art,'pointermove',event=>{
      if(pointer===event.pointerId) {
        const rect=art.getBoundingClientRect();
        const samples=event.getCoalescedEvents?.();
        for(const sample of samples?.length?samples:[event]) {
          [x,y]=position(sample,rect);
          pressure=brushPressure(sample);
          routeRenderer.extendStroke(x,y,pressure);
        }
      } else if(pointer===null&&!shaping&&event.pointerType!=='touch') {
        [x,y]=position(event);
        marker.hidden=true;
        routeRenderer.move(x,y,.5);
      }
    });
    function release(event) {
      if(event.pointerId!==pointer) return;
      if(event.type==='pointerup') {
        const [endX,endY]=position(event);
        if(endX!==x||endY!==y)routeRenderer.extendStroke(endX,endY,pressure);
        x=endX;
        y=endY;
      }
      finishPointerStroke();
    }
    for(const name of ['pointerup','pointercancel','lostpointercapture']) listen(art,name,release);
    listen(art,'pointerleave',()=>{if(pointer===null&&!shaping)routeRenderer.move(x,y,0);});
    listen(art,'focus',()=>{if(art.matches(':focus-visible'))showBrush();});
    function clearBrush() {
      finishKeyboardStroke();
      finishPointerStroke();
      routeRenderer.move(x,y,0);
      marker.hidden=true;
    }
    listen(art,'blur',clearBrush);
    listen(window,'blur',clearBrush);
    function showBrush() {
      marker.style.left=x*100+'%';
      marker.style.top=y*100+'%';
      marker.hidden=false;
      marker.classList.toggle('shaping',shaping);
    }
    listen(art,'keydown',event=>{
      if((event.ctrlKey||event.metaKey)&&!event.altKey&&!event.shiftKey&&event.key.toLowerCase()==='z') {
        event.preventDefault();
        if(!event.repeat&&routeRenderer.canUndo) {
          finishKeyboardStroke();
          finishPointerStroke();
          routeRenderer.undo();
          announce('Drawing change undone.');
          showBrush();
        }
        return;
      }
      if(pointer!==null||event.altKey||event.ctrlKey||event.metaKey)return;
      const direction=directions[event.key];
      if(!direction&&event.key!==' '&&event.key!=='Enter')return;
      event.preventDefault();
      if(direction) {
        const [dx,dy]=direction;
        const step=event.shiftKey?1:4;
        const rect=art.getBoundingClientRect();
        x=clamp(x+dx*step/rect.width);
        y=clamp(y+dy*step/rect.height);
        if(shaping)routeRenderer.extendStroke(x,y,keyboardPressure);
        else routeRenderer.move(x,y,.45);
      }
      if(event.key===' '&&!event.repeat) {
        if(shaping)routeRenderer.extendStroke(x,y,keyboardPressure);
        else {
          routeRenderer.beginStroke(x,y,keyboardPressure);
          routeRenderer.endStroke();
        }
      }
      if(event.key==='Enter'&&!event.repeat) {
        if(shaping)finishKeyboardStroke();
        else {
          routeRenderer.move(x,y,0);
          routeRenderer.beginStroke(x,y,keyboardPressure);
          shaping=true;
        }
      }
      showBrush();
    });
    const wave=$('#wave');
    const pen=wave.getContext('2d');
    function updateFrame() {
      animation=requestAnimationFrame(updateFrame);
      if(document.hidden)return;
      const {values,samples}=player.read();
      values.forEach((value,i)=>measured[i]=Math.min(1,value*sensitivity));
      pen.clearRect(0,0,wave.width,wave.height);
      pen.strokeStyle=theme==='dark'?'#e6b9ec':'#6a3b56';
      pen.lineWidth=2;
      pen.beginPath();
      if(samples&&!motion.matches) {
        for(let i=0;i<64;i++){
          const amplitude=Math.abs(samples[Math.floor(i*samples.length/64)]-128)/128;
          const height=1+amplitude*44;
          const left=i*wave.width/64;
          pen.moveTo(left,22-height);pen.lineTo(left,22+height);
        }
      } else {pen.moveTo(0,22);pen.lineTo(wave.width,22);}
      pen.stroke();
    }
    animation=requestAnimationFrame(updateFrame);
  }
  teardown=()=>{
    lifecycle.abort();
    observer?.disconnect();
    cancelAnimationFrame(animation);
    clearTimeout(clearStatus);
    renderer.dispose();
  };
};
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]');
  if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.shiftKey||event.metaKey||event.altKey||!link)return;
  const url=new URL(link.href);
  const inApp=fileMode?url.protocol==='file:'&&url.pathname===location.pathname&&(worldAt(url)||['#home','#worlds'].includes(url.hash)):
    url.origin===location.origin&&(worldAt(url)||url.pathname==='/');
  if(!inApp)return;
  event.preventDefault();
  const sameWorld=worldAt(url)===worldAt(location);
  if(url.href!==location.href)history.pushState({},'',fileMode?url.hash:url.pathname+url.hash);
  if(sameWorld)app.querySelector('[data-panel="menu"][aria-expanded="true"]')?.click();
  else readyRoute();
  if(worldsAnchor(url)) document.getElementById('worlds')?.scrollIntoView();
  else {
    window.scrollTo(0,0);
    if(!sameWorld) {
      app.tabIndex=-1;
      app.focus({preventScroll:true});
    }
  }
});
window.addEventListener('popstate',()=>{
  if((worldAt(location)?.id??'')!==app.dataset.world)readyRoute();
  if(worldsAnchor(location))document.getElementById('worlds')?.scrollIntoView();
});
readyRoute();

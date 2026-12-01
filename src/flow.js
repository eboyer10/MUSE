import {drawRibbons} from './flow-2d.js';

export function createFlow(canvas, {home = false, bands = () => [0,0,0], fallback} = {}) {
  const pen = canvas.getContext('2d', {alpha:false});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new Float32Array(24);
  const brush = {x:.5, y:.5, strength:0, target:0};
  const state = {dark:false, speed:1, texture:.75, palette:0, custom:[-1,0,0]};
  let frame, last, elapsed=0, night=0, slot=0;
  let scale=.88, slowTime=0, dirty=true, stopped=false;
  fallback?.(!pen);

  let layers, layerKey;
  const scratch=document.createElement('canvas');
  const scratchPen=scratch.getContext('2d',{alpha:false});
  const blend=document.createElement('canvas');
  const blendPen=blend.getContext('2d',{alpha:false});
  const noAudio=[0,0,0];

  function renderLayer(width,height,dark) {
    const layer=document.createElement('canvas');
    layer.width=width;
    layer.height=height;
    drawRibbons(layer.getContext('2d',{alpha:false}),width,height,{
      home,night:dark,state
    });
    return layer;
  }

  function influence(position, vertical) {
    const brushPosition=vertical?brush.x:brush.y;
    const fromBrush=position-brushPosition;
    let force=Math.exp(-fromBrush*fromBrush*69)*brush.strength*.017*Math.sin(fromBrush*17+.65);
    for(let index=0;index<events.length;index+=4) {
      if(events[index+2]<.008)continue;
      const distance=position-events[index+(vertical?0:1)];
      force+=Math.exp(-distance*distance*46)*events[index+2]*.025
        *Math.sin(distance*31-events[index+3]*7);
    }
    return force;
  }

  function draw(width,height) {
    if(canvas.width!==width||canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
    const key=[width,height,state.texture,state.palette,...state.custom].join('/');
    if(key!==layerKey) {
      layerKey=key;
      layers=[renderLayer(width,height,0),home?null:renderLayer(width,height,1)];
      scratch.width=width;
      scratch.height=height;
      blend.width=width;
      blend.height=height;
    }
    const audio=reduced.matches?noAudio:bands();
    const phase=elapsed*.55;
    const mixLayers=night>.002&&night<.998;
    let active=night<.998?layers[0]:layers[1];
    if(mixLayers) {
      blendPen.drawImage(layers[0],0,0);
      blendPen.globalAlpha=night;
      blendPen.drawImage(layers[1],0,0);
      blendPen.globalAlpha=1;
      active=blend;
    }
    const rowHeight=Math.max(3,Math.ceil(height/75));
    const colWidth=Math.max(4,Math.ceil(width/87));
    const horizontalOffset=position=>width*(.008*Math.sin(position*11+phase)+audio[0]*.019*Math.sin(position*18+phase)
      +influence(position,false));
    const verticalOffset=position=>height*(.011*Math.sin(position*9+phase*.81)+audio[1]*.028*Math.sin(position*20+phase)
      +influence(position,true));
    scratchPen.drawImage(active,0,0);
    let offset=horizontalOffset(0);
    for(let row=0;row<height;row+=rowHeight) {
      const size=Math.min(rowHeight,height-row);
      const next=horizontalOffset((row+size)/height);
      const shear=(next-offset)/size;
      scratchPen.setTransform(1,0,shear,1,offset-shear*row,0);
      scratchPen.drawImage(active,0,row,width,size,0,row,width,size);
      offset=next;
    }
    scratchPen.resetTransform();
    pen.drawImage(scratch,0,0);
    offset=verticalOffset(0);
    for(let col=0;col<width;col+=colWidth) {
      const size=Math.min(colWidth,width-col);
      const next=verticalOffset((col+size)/width);
      const shear=(next-offset)/size;
      pen.setTransform(1,shear,0,1,0,offset-shear*col);
      pen.drawImage(scratch,col,0,size,height,col,0,size,height);
      offset=next;
    }
    pen.resetTransform();
    for(let index=0;index<events.length;index+=4) {
      const strength=events[index+2];
      if(strength<.025)continue;
      const x=events[index]*width, y=events[index+1]*height;
      const size=height*(.06+events[index+3]*.075);
      const light=pen.createRadialGradient(x,y,0,x,y,size);
      light.addColorStop(0,'rgba(255,184,185,'+Math.min(.62,strength*.39)+')');
      light.addColorStop(1,'rgba(255,184,185,0)');
      pen.fillStyle=light;
      pen.fillRect(x-size,y-size,size*2,size*2);
      pen.fillStyle='#ffe0b5';
      for(let particle=0;particle<14;particle++) {
        const angle=particle*2.399+index;
        const spread=size*(.24+.64*(particle%7)/6);
        pen.globalAlpha=Math.min(.72,strength*(.25+.05*(particle%5)));
        const dot=Math.max(1,height*.0021)*(particle%3===0?1.45:1);
        pen.fillRect(x+Math.cos(angle)*spread,y+Math.sin(angle)*spread,dot,dot);
      }
      pen.globalAlpha=1;
    }
    if(audio[2]>.01) {
      pen.fillStyle='#ffe2b4';
      const count=Math.floor(audio[2]*160);
      for(let index=0;index<count;index++) {
        const x=.16+((index*73)%101)/145;
        const y=.5+.14*Math.sin(index*1.7+phase)+.12*Math.sin(x*8);
        pen.globalAlpha=.1+.55*Math.sin(index*2.3+phase)**2;
        pen.fillRect(x*width,y*height,1.4,1.4);
      }
      pen.globalAlpha=1;
    }
  }

  function tick(now) {
    if (stopped) return;
    frame=requestAnimationFrame(tick);
    const interval=last?now-last:16;
    last=now;
    if (!pen || document.hidden) return;
    const dt=Math.min(interval/1000,.05);
    const ratio=Math.min(devicePixelRatio,1.4)*scale;
    const width=Math.max(1,Math.round(canvas.clientWidth*ratio));
    const height=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if (reduced.matches && !dirty && canvas.width===width && canvas.height===height) return;
    if (reduced.matches) {
      night=Number(state.dark);
      brush.strength=brush.target;
    } else {
      elapsed+=dt*state.speed;
      night+=(Number(state.dark)-night)*Math.min(1,dt*12);
      brush.strength+=(brush.target-brush.strength)*Math.min(1,dt*9);
      for(let i=0;i<events.length;i+=4) {
        events[i+2]*=Math.exp(-dt*1.48);
        events[i+3]+=dt;
      }
      slowTime=interval>23?slowTime+dt:Math.max(0,slowTime-dt*2);
      if(slowTime>.95 && scale>.62) {scale*=.86;slowTime=0;}
    }
    draw(width,height);
    dirty=false;
  }

  function changeMotion() { dirty=true; }
  reduced.addEventListener('change',changeMotion);
  frame=requestAnimationFrame(tick);
  return {
    state,
    refresh() { dirty=true; },
    move(x,y,strength) {
      Object.assign(brush,{x,y,target:strength});
      dirty=true;
    },
    pulse(x,y,strength=1) {
      events.set([x,y,strength,0],slot*4);
      slot=(slot+1)%6;
      dirty=true;
    },
    capture() {
      if(!pen) return Promise.reject(Error('Artwork export is unavailable in this browser.'));
      const {width,height}=canvas;
      const ratio=2560/Math.max(width,height);
      const previousLayers=layers, previousKey=layerKey;
      draw(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)));
      return new Promise((resolve,reject)=>{
        canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not save this artwork.')),'image/png');
        layers=previousLayers;
        layerKey=previousKey;
        scratch.width=blend.width=width;
        scratch.height=blend.height=height;
        draw(width,height);
      });
    },
    dispose() {
      stopped=true;
      cancelAnimationFrame(frame);
      reduced.removeEventListener('change',changeMotion);
    }
  };
}

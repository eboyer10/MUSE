import {paintPaper,paintStroke} from './world-brushes.js';
import {composeWorld} from './world-compositions.js';

const drawings=new Map();
const exportEdge=4096;
const emptyAudio=[0,0,0];
const clamp=(number,low,high)=>Math.min(high,Math.max(low,number));

function surface(width,height,transparent=false) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  return {canvas,pen:canvas.getContext('2d',{alpha:transparent})};
}

function paintHome(canvas,pen,asset,fallback) {
  const scene=new Image();
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const state={};
  let elapsed=0, last=0, animation, dirty=true, disposed=false;
  scene.onload=()=>{
    if(disposed)return;
    dirty=true;
    fallback?.(false);
  };
  scene.onerror=()=>{
    if(!disposed)fallback?.(true);
  };
  scene.src=asset('scene-home.webp');

  function tick(now){
    if(disposed)return;
    animation=requestAnimationFrame(tick);
    const delta=last?Math.min(.05,(now-last)/1000):0;
    last=now;
    if(document.hidden||!scene.naturalWidth||canvas.getBoundingClientRect().bottom<0)return;
    if(!motion.matches)elapsed+=delta;
    const dpi=Math.min(2,devicePixelRatio);
    const width=Math.max(1,Math.round(canvas.clientWidth*dpi));
    const height=Math.max(1,Math.round(canvas.clientHeight*dpi));
    const resized=width!==canvas.width||height!==canvas.height;
    if(!dirty&&!resized&&motion.matches)return;
    if(resized){canvas.width=width;canvas.height=height;}
    const zoom=1.020+.008*Math.sin(elapsed*.33);
    const ratio=Math.max(width/scene.naturalWidth,height/scene.naturalHeight)*zoom;
    const w=scene.naturalWidth*ratio,h=scene.naturalHeight*ratio;
    const x=(width-w)*(.50+.19*Math.sin(elapsed*.21));
    const y=(height-h)*(.50+.068*Math.sin(elapsed*.17));
    pen.drawImage(scene,x,y,w,h);
    dirty=false;
  }
  function refresh(){dirty=true;}
  motion.addEventListener('change',refresh);
  animation=requestAnimationFrame(tick);
  return {
    state,refresh,
    dispose(){
      disposed=true;
      cancelAnimationFrame(animation);
      motion.removeEventListener('change',refresh);
    }
  };
}

export function createWorld(canvas, {
  world='flow', bands=()=>emptyAudio, fallback, asset=name=>'/assets/'+name, onChange
}={}) {
  const pen=canvas.getContext('2d',{alpha:false});
  if(pen&&world==='home')return paintHome(canvas,pen,asset,fallback);
  fallback?.(!pen);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const state={dark:false,speed:1,texture:.75,width:1,palette:0,custom:[-1,0,0]};
  const drawing=drawings.get(world)??{strokes:[],history:[],time:0,nextId:1};
  drawings.set(world,drawing);
  let active, animation, last, dirty=true, disposed=false;
  let night=0, scale=.88, slowTime=0, audio=emptyAudio;
  let paper, paperKey, settled, settledKey;
  const brush={x:.5,y:.5,strength:0,target:0};

  function refresh(){dirty=true;}
  reduced.addEventListener('change',refresh);

  function changed() {
    refresh();
    onChange?.();
  }

  // Keep the recent marks alive and rasterize settled marks once per canvas size and theme.
  function render(context,width,height,saving=false){
    const dark=Math.round(night*80)/80;
    const paperCacheKey=[width,height,dark].join('/');
    if(saving){
      paintPaper(context,width,height,world,dark);
    } else {
      if(paperCacheKey!==paperKey){
        paper=surface(width,height);
        paintPaper(paper.pen,width,height,world,dark);
        paperKey=paperCacheKey;
      }
      context.drawImage(paper.canvas,0,0);
    }

    const still=reduced.matches;
    const liveCount=Math.min(9,drawing.strokes.length);
    const settledCount=drawing.strokes.length-liveCount;
    function drawStroke(target,stroke,live){
      const age=still?2:Math.max(0,drawing.time-stroke.born);
      const time=still?0:live?drawing.time:stroke.born+1.65;
      paintStroke(target,width,height,world,stroke,{
        night:dark, time, age:live?age:2, motion:still?0:1,
        audio:live?audio:emptyAudio, texture:state.texture
      });
    }
    if(settledCount){
      if(saving){
        for(let index=0;index<settledCount;index++)drawStroke(context,drawing.strokes[index],false);
      } else {
        const key=[paperCacheKey,state.texture,settledCount,drawing.strokes[settledCount-1].id,still].join('/');
        if(key!==settledKey){
          settled=surface(width,height,true);
          for(let index=0;index<settledCount;index++)drawStroke(settled.pen,drawing.strokes[index],false);
          settledKey=key;
        }
        context.drawImage(settled.canvas,0,0);
      }
    }
    for(let index=settledCount;index<drawing.strokes.length;index++)drawStroke(context,drawing.strokes[index],true);

    if(!saving&&brush.strength>.025){
      const x=brush.x*width,y=brush.y*height;
      const radius=Math.max(2.5,Math.min(width,height)*.009*state.width);
      context.beginPath();
      context.arc(x,y,radius,0,2*Math.PI);
      context.lineWidth=Math.max(.7,radius*.10);
      context.strokeStyle=(world==='flow'&&dark<.5?'rgba(90,49,96,':'rgba(255,231,215,')+brush.strength*.42+')';
      context.stroke();
    }
  }

  function tick(now){
    if(disposed)return;
    animation=requestAnimationFrame(tick);
    const delay=last?now-last:16;
    last=now;
    if(!pen||document.hidden)return;
    const delta=Math.min(delay/1000,.05);
    const ratio=Math.min(1.8,devicePixelRatio)*scale;
    const width=Math.max(1,Math.round(canvas.clientWidth*ratio));
    const height=Math.max(1,Math.round(canvas.clientHeight*ratio));
    const resized=canvas.width!==width||canvas.height!==height;
    const stable = reduced.matches || (!drawing.strokes.length && Math.abs(night-Number(state.dark))<.007
      && Math.abs(brush.strength-brush.target)<.008);
    if(stable&&!dirty&&!resized)return;

    if(reduced.matches){
      audio=emptyAudio;
      night=Number(state.dark);
      brush.strength=brush.target;
    } else {
      drawing.time+=delta*state.speed;
      audio=bands();
      night+=(Number(state.dark)-night)*Math.min(1,delta*12);
      brush.strength+=(brush.target-brush.strength)*Math.min(1,delta*10);
      slowTime=delay>27?slowTime+delta:Math.max(0,slowTime-delta*2);
      if(slowTime>1.1&&scale>.62){scale*=.86;slowTime=0;}
    }

    if(resized){canvas.width=width;canvas.height=height;}
    render(pen,width,height);
    dirty=false;
  }

  const point=(x,y,pressure)=>({x:clamp(x,0,1),y:clamp(y,0,1),pressure:clamp(pressure||.5,.1,1)});
  function endStroke(){
    if(!active)return;
    active.closed=true;
    active=undefined;
    refresh();
  }

  function replaceDrawing(strokes){
    drawing.history.push({kind:'replace',strokes:drawing.strokes,time:drawing.time});
    drawing.strokes=strokes;
    drawing.time=0;
    changed();
  }

  animation=requestAnimationFrame(tick);
  return {
    state, refresh,
    get hasStrokes(){return drawing.strokes.length>0;},
    get canUndo(){return drawing.history.length>0;},
    move(x,y,strength){
      Object.assign(brush,{x,y,target:clamp(strength,0,1)});
      refresh();
    },
    beginStroke(x,y,pressure){
      if(!pen)return;
      endStroke();
      if(!drawing.strokes.length)drawing.time=0;
      const id=drawing.nextId++;
      active={
        id, born:drawing.time, seed:(id*.61803398875)%1, closed:false,
        palette:state.palette,
        width:state.width,
        color:state.custom[0]<0?null:state.custom.map(channel=>Math.round(channel*255)),
        points:[point(x,y,pressure)]
      };
      drawing.strokes.push(active);
      drawing.history.push({kind:'stroke'});
      changed();
    },
    extendStroke(x,y,pressure){
      if(!active)return;
      const next=point(x,y,pressure);
      const previous=active.points.at(-1);
      const distance=Math.hypot((next.x-previous.x)*canvas.clientWidth,(next.y-previous.y)*canvas.clientHeight);
      if(distance<2.4)return;
      const steps=Math.min(96,Math.max(1,Math.ceil(distance/8)));
      const start=active.points.length;
      for(let index=1;index<=steps;index++){
        const t=index/steps;
        active.points.push({
          x:previous.x+(next.x-previous.x)*t,
          y:previous.y+(next.y-previous.y)*t,
          pressure:previous.pressure+(next.pressure-previous.pressure)*t
        });
      }
      // Decimate very long continuous gestures without cutting off their endpoints.
      if(start+steps>1600) {
        const lastPoint=active.points.at(-1);
        active.points=active.points.filter((_,index)=>index%2===0);
        if(active.points.at(-1)!==lastPoint)active.points.push(lastPoint);
      }
      refresh();
    },
    endStroke,
    undo(){
      endStroke();
      const action=drawing.history.pop();
      if(!action)return;
      if(action.kind==='replace'){
        drawing.strokes=action.strokes;
        drawing.time=action.time;
      } else {
        drawing.strokes.pop();
      }
      changed();
    },
    clear(){
      endStroke();
      if(drawing.strokes.length)replaceDrawing([]);
    },
    generate(){
      if(!pen)return false;
      const seed=drawing.compositionSeed??Math.floor(Math.random()*4294967296);
      const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
      const marks=composeWorld(world,seed,aspect);
      if(!marks.length)return false;
      // This odd increment cycles the seeds and changes the layout on every click.
      drawing.compositionSeed=(seed+0x9e3779bb)>>>0;
      endStroke();
      replaceDrawing(marks.map(mark=>({...mark,id:drawing.nextId++,born:-1.65,closed:true})));
      return true;
    },
    capture(){
      if(!pen)return Promise.reject(Error('Artwork export is unavailable in this browser.'));
      const width=canvas.clientWidth||canvas.width,height=canvas.clientHeight||canvas.height;
      const factor=exportEdge/Math.max(width,height);
      const output=surface(Math.max(1,Math.round(width*factor)),Math.max(1,Math.round(height*factor)));
      if(!output.pen)return Promise.reject(Error('Artwork export is unavailable in this browser.'));
      render(output.pen,output.canvas.width,output.canvas.height,true);
      return new Promise((resolve,reject)=>output.canvas.toBlob(
        blob=>blob?resolve(blob):reject(Error('Could not save this artwork.')),'image/png'));
    },
    dispose(){
      endStroke();
      disposed=true;
      cancelAnimationFrame(animation);
      reduced.removeEventListener('change',refresh);
    }
  };
}

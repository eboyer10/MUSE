const palettes = {
  flow: [
    [[132,99,221],[225,135,192],[104,166,231],[249,187,154]],
    [[130,86,195],[235,126,180],[172,151,245],[254,205,160]],
    [[84,147,215],[155,104,217],[245,147,185],[194,166,251]]
  ],
  eden: [
    [[246,153,142],[245,183,132],[248,211,169],[198,125,169]],
    [[226,125,154],[248,161,143],[252,205,151],[205,163,189]],
    [[246,161,135],[235,136,135],[255,209,159],[219,151,181]]
  ],
  cosmos: [
    [[119,131,248],[202,118,235],[109,194,244],[252,160,183]],
    [[149,133,245],[229,142,205],[106,179,246],[252,178,150]],
    [[102,142,239],[172,122,243],[119,194,232],[242,149,208]]
  ],
  aura: [
    [[250,188,118],[225,143,217],[171,161,245],[251,222,169]],
    [[241,179,148],[230,150,205],[181,169,245],[255,222,178]],
    [[255,198,140],[184,148,232],[219,150,214],[252,214,172]]
  ]
};

const tau = Math.PI*2;
const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
const mix = (a,b,t) => a+(b-a)*t;
const arc = t => Math.sin(Math.PI*t);

function randomStream(seed) {
  let value=seed>>>0;
  return () => {
    value=(Math.imul(value,1664525)+1013904223)>>>0;
    return value/4294967296;
  };
}

function pose(t,twist,xRadius,yRadius,shiftX=0,shiftY=0) {
  const x=Math.cos(t)*xRadius,y=Math.sin(t)*yRadius;
  return [shiftX+x*Math.cos(twist)-y*Math.sin(twist),shiftY+x*Math.sin(twist)+y*Math.cos(twist)];
}

function paintFlow({draw,dot,number,portrait,variant}) {
  const phase=number(-.70,.70);
  const reverse=number(0,1)<.5?-1:1;
  const lift=number(-.26,.26);
  const braid=number(1.1,1.65);
  const cross=number(.29,.46);
  const depth=portrait?.26:.225;

  function strand(t,index,lane,scatter=0) {
    const u=(t-.5)*reverse;
    const fan=arc(t)**.82;
    const wave=Math.sin(t*tau+phase+index*.07);
    const detail=.027*Math.sin(t*tau*braid+phase*2+lane*2)*fan;
    const curve=variant===1?.56*Math.sin(t*tau-1.3+phase)+.36*Math.sin(t*tau*1.85+phase):
      variant===2?.76*Math.sin(t*tau*.74+phase)+.24*Math.sin(t*tau*1.52):
      wave;
    const spread=(.23+.77*Math.abs(t-cross))*lane;
    if(portrait)return [.5+u*.61+curve*.155+spread*1.22,
      .48+u*.45+detail+lane*.63+scatter];
    return [.5+u*.88+detail,.49+curve*depth+spread+detail+lift*u+scatter];
  }

  for(let index=0;index<7;index++){
    const lane=(index-3)*number(.027,.055);
    draw(t=>strand(t,index,lane),number(.40,.91),index%4,67);
  }
  for(let index=0;index<4;index++){
    const lane=number(-.12,.12);
    const swing=number(-.105,.105);
    draw(t=>strand(t,index-1,lane,swing*arc(t)),number(.26,.69),(index+1)%4,55);
  }
  for(let index=0;index<3;index++){
    const u=number(.26,.82);
    const [x,y]=strand(u,index,number(-.10,.10),number(-.08,.08));
    dot(x,y,number(.21,.42),index+1);
  }
}

function paintEden({draw,dot,number,portrait,variant}) {
  const bend=number(-.12,.12);
  const center=.5+number(-.067,.067);
  const landing=portrait?.73:.81;
  const offset=number(-.062,.062);
  const stems=[];

  if(variant===1) {
    const centerY=.47+offset*.5;
    for(const side of [-1,1]){
      const length=number(2.10,2.44);
      const sweep=t=>pose(Math.PI/2-side*(.08+t*length),bend,
        .35+.026*Math.sin(t*tau+side),.27,center,centerY);
      draw(sweep,number(.70,1.04),side>0?1:0,74);
      for(let index=0;index<4;index++){
        const [x,y]=sweep(.34+index*.17);
        dot(x+side*number(.010,.034),y+number(-.018,.018),number(.56,1.05),index%4);
      }
      const [x,y]=sweep(.99);
      draw(t=>[x+side*(t*.085+arc(t)*.03),y-t*.115],number(.34,.57),side>0?2:3,30);
    }
    dot(center+number(-.033,.033),centerY+.269,1.14,2);
    return;
  }

  for(let index=0;index<8;index++){
    const lane=(index-3.5)/3.5;
    const side=Math.sign(lane);
    const endX=center+lane*.39+number(-.031,.031);
    const endY=(variant===2?.23+Math.abs(Math.abs(lane)-.66)*.16:.19+Math.abs(lane)*.26)+number(-.058,.070);
    const startX=center+lane*.11+(variant===2?side*.115:0)+number(-.022,.022);
    const startY=landing+number(-.050,.033);
    const curl=number(-.09,.09)+bend+lane*.062;
    const path=t=>[mix(startX,endX,t**.86)+curl*arc(t)+.025*lane*Math.sin(t*tau),
      mix(startY,endY,t)+offset*arc(t)+.037*lane*Math.sin(t*tau*.83)];
    draw(path,number(.53,.94),index%4,52);
    stems.push({point:path(.965),color:index%4,size:number(.78,1.28)});
  }
  for(const {point:[x,y],color,size} of stems)dot(x,y,size,color);
  for(let index=0;index<4;index++){
    const side=index%2?1:-1;
    const x=center+side*number(.18,.39);
    const y=number(.26,.59);
    dot(x,y,number(.17,.32),index%4);
  }
}

function paintCosmos({draw,dot,number,portrait,variant}) {
  const centerX=.5+number(-.048,.048);
  const centerY=.46+number(-.042,.049);
  const twist=number(-.25,.25)*(variant===0?-1:1);
  const hand=number(0,1)<.5?-1:1;
  const width=portrait?.34:.435;
  const height=portrait?.23:.183;
  const phase=number(-.65,.65);
  for(let index=0;index<6;index++){
    const lane=(index-2.5)*number(.026,.048);
    const gap=number(.008,.19);
    draw(t=>{
      const u=mix(gap*.65,1-gap*.55,t);
      if(variant===1){
        const arm=index%2*Math.PI;
        const radius=.16+.79*u;
        const turn=phase+arm+hand*(u*4.42+lane*2);
        const [x,y]=pose(turn,twist,width*radius,height*radius,centerX,centerY);
        return [x,y+lane*arc(t)*.66];
      }
      if(variant===2) {
        const current=Math.sin(u*tau*1.15+phase)*height*.75;
        return [centerX+(u-.5)*width*2,centerY+current+lane+(u-.5)*hand*.27];
      }
      const wind=Math.sin(u*tau*.78+phase+index*.13)*height;
      const arch=Math.cos(u*tau*1.2+phase*.5)*.065*arc(t);
      return [centerX+(u-.5)*width*2,centerY+wind+arch+lane+(u-.5)*hand*.19];
    },number(.37,1.17),(index+variant)%4,62);
  }
  for(let index=0;index<3;index++){
    const start=number(-2.73,-1.0)+index*.83;
    const length=number(2.24,3.84);
    const radius=number(.64,.95);
    draw(t=>{
      const [x,y]=pose(start+t*length,twist,width*radius,height*radius,centerX,centerY);
      return [x,y+.034*Math.sin(t*tau+phase)];
    },number(.14,.36),index%4,58);
  }
  for(let index=0;index<15;index++){
    const angle=number(0,tau);
    const radius=number(.42,1.11);
    const [x,y]=pose(angle,twist,width*radius,(height+.078)*radius,centerX,centerY);
    dot(x,y,number(.17,.48),index%4);
  }
  dot(centerX+width*.21,centerY-height*.53,number(.75,1.07),3);
}

function paintAura({draw,dot,number,portrait,variant}) {
  const centerX=.5+number(-.056,.056);
  const centerY=.48+number(-.032,.045);
  const turn=number(-.32,.32);
  const spread=portrait?.37:.32;
  const ascent=portrait?.25:.30;
  const lobes=variant===1?7:variant===2?6:5;
  const rootY=variant===1?centerY+.15:centerY;

  for(let layer=0;layer<2;layer++){
    const radius=1-layer*.29;
    for(let index=0;index<lobes;index++){
      const axis=(index/lobes)*tau+turn+layer*.31;
      const fan=number(.70,1.04);
      draw(t=>{
        const petal=arc(t)**.76;
        if(variant===1) {
          const angle=-Math.PI+index/(lobes-1)*Math.PI+(t-.5)*1.25+turn*.30;
          return [centerX+Math.cos(angle)*spread*radius*petal*fan,
            rootY+Math.sin(angle)*ascent*radius*petal*fan*1.32];
        }
        if(variant===2) {
          const reach=(.11+.89*t)**.83;
          const swirl=axis+t*2.70;
          return [centerX+Math.cos(swirl)*spread*radius*reach*fan,
            centerY+Math.sin(swirl)*ascent*radius*reach*fan];
        }
        const angle=axis+(t-.5)*1.35;
        return [centerX+Math.cos(angle)*spread*radius*petal*fan,
          centerY+Math.sin(angle)*ascent*radius*petal*fan];
      },number(.27,.56),layer?index%4:(index+1)%4,57);
    }
  }
  for(let index=0;index<3;index++){
    const curve=turn+index*.64;
    const radius=.84+index*.10;
    const offset=number(-.12,.32);
    draw(t=>pose(t*tau+offset,curve,spread*radius,ascent*radius*(.62+index*.07),centerX,centerY),
      number(.17,.36),index%4,65);
  }
  for(let index=0;index<5;index++){
    const point=pose(index/5*tau+turn,turn,spread*1.02,ascent*.98,centerX,centerY);
    dot(...point,number(.24,.53),index%4);
  }
  dot(centerX,rootY,number(1.08,1.34),0);
}

const worlds={flow:paintFlow,eden:paintEden,cosmos:paintCosmos,aura:paintAura};

export function composeWorld(world,seed,aspect) {
  const paint=worlds[world];
  if(!paint)return [];
  const random=randomStream(seed);
  const number=(min,max)=>mix(min,max,random());
  const variant=(seed>>>0)%palettes[world].length;
  const colors=palettes[world][variant];
  const strokes=[];
  const point=(x,y,pressure)=>({x:clamp(x,.035,.965),y:clamp(y,.09,.85),pressure});
  const brush=(points,width,color)=>{
    strokes.push({points,width,color:colors[color%colors.length],seed:random(),palette:0});
  };
  function draw(path,width,color,count){
    const base=number(.53,.75);
    const points=Array.from({length:count},(_,index)=>{
      const t=index/(count-1);
      const [x,y]=path(t);
      return point(x,y,clamp(base-.24+arc(t)*.34+.13*Math.sin(t*tau*1.6),.28,1));
    });
    brush(points,width,color);
  }
  function dot(x,y,width,color) {
    brush([point(x,y,number(.51,.87))],width,color);
  }
  paint({draw,dot,number,variant,portrait:aspect<.88});
  return strokes;
}

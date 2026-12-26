import {p,add,sub,times,norm,rot,dist,DEG,clamp,scene,readout,grips,palmRange} from './geometry.js'
import {hardware,outline} from './art.js'
import {$,mm,deg,num,canvasContext,icon} from './ui.js'

const orange='#fa5221',blue='#2160d9',dark='#343c49',purple='#725dbd',white='#fff'
const cv=$('#model')
let W,H,k,C,c,small,zoom=1,pan=p(0,0),markers=[],mode=false,points=[],drag,hover,last
let action
const pos=q=>add(C,times(q,k)),world=q=>times(sub(q,C),1/k)
function path(list,col,width=1,dash=[],closed=false){
 c.save();c.beginPath()
 list.forEach((v,i)=>c[i?'lineTo':'moveTo'](v.x,v.y))
 c.setLineDash(dash);c.strokeStyle=col;c.lineWidth=width
 if(closed){c.fillStyle=col;c.closePath();c.fill()}else c.stroke();c.restore()
}
function dot(q,r,fill,border,width=1){
 c.beginPath();c.arc(q.x,q.y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()
 if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
}
function txt(q,str,color,size=14,weight=600,align='center',bg=null,stroke=null,pad=8){
 c.save();c.font=weight+' '+size+'px Inter, Arial, sans-serif';c.textAlign=align;c.textBaseline='middle'
 let w=c.measureText(str).width+2*pad,h=size+11,x=q.x-(align==='center'?w/2:align==='right'?w-pad:pad)
 if(bg){c.fillStyle=bg;c.beginPath();c.roundRect(x,q.y-h/2,w,h,7);c.fill()
 if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke()}}
 c.fillStyle=color;c.fillText(str,q.x,q.y+.7);c.restore()
 return {x,y:q.y-h/2,w,h}
}
function triangle(q,to,color,size=6){
 let v=times(norm(sub(to,q)),size)
 path([q,add(q,rot(v,22)),add(q,rot(v,-22))],color,1,[],true)
}
function handle(q,color,id,r=6){
 if(hover===id||drag?.id===id)dot(q,r+7,color+'35')
 dot(q,r+2,'#14192035');dot(q,r+1,color,white,2.4);dot(q,2.05,white)
 markers.unshift({q,id})
}
function drawGrid(){
 let pitch=k*10
 while(pitch<12)pitch*=2
 while(pitch>34)pitch/=2
 c.fillStyle='#f8f9fb';c.fillRect(0,0,W,H)
 for(let i=Math.floor(-C.x/pitch);i<=(W-C.x)/pitch;i++){
  for(let j=Math.floor(-C.y/pitch);j<=(H-C.y)/pitch;j++){
    const x=C.x+i*pitch,y=C.y+j*pitch
    if(i%5===0&&j%5===0){c.fillStyle='#c4ccd7';c.fillRect(x-2.25,y-.5,4.5,1);c.fillRect(x-.5,y-2.25,1,4.5)}
    else{c.fillStyle='#d5dce3';c.fillRect(x-.76,y-.76,1.52,1.52)}
  }
 }
}
function drawMeasure(a,b,color,sz=13){
 let center=times(add(a,b),.5),v=norm(sub(b,a))
 path([a,b],white,4)
 path([a,b],color,2)
 let label=add(center,times(rot(v,v.x<0?-90:90),25))
 label.x=clamp(label.x,45,W-45);label.y=clamp(label.y,15,H-15)
 txt(label,mm(dist(a,b)/k),white,sz,700,'center',color)
}
function rulerOverlay(){
 let pts=points.map(pos),info=$('#rulerInfo')
 info.textContent=points.length?'Označi drugo točko':'Označi prvo točko'
 if(pts.length===2){
  let [a,b]=pts,v=sub(points[1],points[0])
  path([a,p(b.x,a.y),b],'#7a8a9f',1.25,[5,4])
  drawMeasure(a,b,blue)
  info.textContent='X '+mm(v.x)+'   ·   Y '+mm(-v.y)+'   ·   '+deg(Math.atan2(-v.y,v.x)/DEG)
 }
 pts.forEach((q,i)=>handle(q,blue,'free'+i))
}
function dimensions(m,r,grip){
 const a=pos(r.hand),b=pos(r.finger),o=C
 const isDrop=grip==='drop',isTop=grip==='top',isRamp=grip==='ramp'
 let sz=small?12:14
 // Dimension the horizontal projection separately from the inclined segment.
 let ry=isDrop?Math.max(a.y+23,pos(m.bar(m.g.end)).y+19*k+10):Math.min(o.y-48*k,a.y-39)
 ry=clamp(ry,small?20:30,isDrop?H-18:H-25)
 if(!isTop&&Math.abs(a.x-o.x)>8){
   let l=p(o.x,ry),d=p(a.x,ry)
   for(let [q,t] of [[o,l],[a,d]]){
    path([q,t],blue,1.1,[4,4]);path([add(t,p(0,-5)),add(t,p(0,5))],blue,1.3)
   }
   path([l,d],blue,1.5);triangle(l,d,blue,7);triangle(d,l,blue,7)
   let wide=Math.abs(a.x-o.x)>(small?80:97)
   let x=wide?(a.x+o.x)*.5:Math.min(o.x,a.x)-(small?40:48)
   txt(p(clamp(x,39,W-42),ry),mm(r.reach),'#1554c0',sz,700,'center','#ecf2ff','#bfd2f9',small?6:9)
 }
 const showAngle=!isRamp&&!isTop
 if(showAngle){
   let at=m.onHood(p(-6,-26)),q=pos(at),d=clamp(k*39,42,104),v=rot(p(d,0),m.a)
   let guide=add(q,p(0,-6))
   let tip=add(guide,v)
   path([guide,add(guide,p(d,0))],'#606d7c',1.15,[4,3])
   path([guide,tip],dark,1.55)
   let arc=[]
   for(let i=0;i<=24;i++)arc.push(add(guide,rot(p(d*.84,0),m.a*i/24)))
   path(arc,'#5b6673',1.3)
   if(!small&&!isDrop){
    let label=p(guide.x+d*.72,Math.min(guide.y,tip.y)-15)
    if(label.y>ry+25&&label.x<W-40&&label.y<guide.y-10)txt(label,deg(m.a),dark,13,600,'center','#ffffffed','#d7dde4',6)
   }
 }
 // The hollow marker is the stem axis. A dot marks the selected reference on the bar.
 path([add(o,p(-11,0)),add(o,p(11,0))],'#f4f6fb',1);path([add(o,p(0,-11)),add(o,p(0,11))],'#f4f6fb',1)
 dot(o,6.2,'#262d36','#fff',1.4);dot(o,1.9,white)
 for(let id of ['top','hood','drop']){
  if(id===grip)continue
  let q=pos(m.contact(id))
  if(dist(q,a)<24)continue
  const side=id==='hood'?1:-1
  let end=id==='drop'?add(q,p(-34*k,-9*k)):id==='top'?add(q,p(-27*k,-12*k)):add(q,p(9*k,-16*k))
  if(id==='top'&&(isRamp||isDrop))end=add(q,p(-29*k,-15*k))
  if(id==='top'&&isRamp&&Math.abs(end.y-ry)<23)end.y+=22
  if(id==='hood'&&(isRamp||isTop))end=add(q,p(1*k,-20*k))
  end.y=clamp(end.y,14,H-14)
  const label=grips[id]
  if(small&&id==='hood'&&isDrop){end.x=q.x-30;end.y=q.y-23}
  const dx=side*12
  const leg=add(end,p(dx,0))
  const addTag=id!=='hood'||!small||!isDrop
  if(addTag){
   path([q,end,leg],'#8b94a2',1.2)
   let box=txt(add(leg,p(side*5,0)),label,'#596473',small?12:14,500,side>0?'left':'right','#f8f9fbea',null,4)
   markers.push({q:p(box.x+box.w/2,end.y),id,box})
  }
  dot(q,4.8,white,'#717c8a',1.6);dot(q,1.9,'#667180')
  markers.push({q,id})
 }
 if(r.cal){
   let raw=pos(r.raw)
   path([raw,b],orange,1.3,[4,3]);dot(raw,4,white,orange,1.2)
 }
 path([a,b],white,4.5);path([a,b],orange,2.65,isTop?[6,4]:[])
 const label=mm(r.gap)
 let lw=small?39:45, lx=b.x+lw+(small?13:28),ly=b.y+(isDrop?-20:0)
 if(lx>W-lw-7){lx=W-lw-7;ly=b.y-(small?33:38)}
 if(ly<19){ly=b.y+39}
 if(ly>H-25||lx>W-102&&ly>H-125){ly=Math.min(b.y-24,H-135)}
 ly=clamp(ly,18,H-18)
 let edge=p(lx-lw+2,ly)
 if(b.x>edge.x-3)edge=p(lx,ly+(b.y>ly?12:-12))
 path([b,edge],orange,1.5)
 txt(p(lx,ly),label,'#fff',sz,700,'center',orange,null,small?7:10)
 handle(b,orange,'finger',small?5.8:6.5);handle(a,blue,'palm',small?6.3:7)
}
function actualBounds(m){
 const points=[m.bar(m.g.end),m.bar(p(20,m.g.D-m.g.H)),...[[68,-60],[87,-50],[92,-39],[52,79],[-9,-25]].map(q=>m.onHood(p(...q)))]
 return [Math.min(-34,...points.map(q=>q.y)),Math.max(...points.map(q=>q.y))]
}
export function render(data){
 last=data;const {s,grip,compare,A}=data
 const m=scene(s),r=readout(s,grip,m),alt=compare?scene(A):null
 W=cv.clientWidth;H=cv.clientHeight
 if(!W||!H)return
 c=canvasContext(cv,W,H);markers=[];small=W<605
 const all=[actualBounds(m),...(alt?[actualBounds(alt)]:[])]
 const top=Math.min(-77,...all.map(b=>b[0]-6)),bottom=Math.max(m.g.D-m.g.H+20,...all.map(b=>b[1]+16))
 const pad=small?14:23
 k=Math.min((W-(small?48:70))/316,(H-2*pad)/(bottom-top))*zoom
 C=add(p(W*.5-k*43,H*.5-(top+bottom)*k*.5),pan)
 drawGrid()
 c.save();c.translate(C.x,C.y);c.scale(k,k)
 hardware(c,m,s,k)
 if(alt)outline(c,alt,A,k,purple)
 c.restore()
 if(alt&&!mode){
   let x=readout(A,grip,alt)
   path([pos(x.hand),pos(x.finger)],purple,1.7,[5,4])
   for(let q of [pos(x.hand),pos(x.finger)])dot(q,4,white,purple,1.5)
 }
 if(!mode)dimensions(m,r,grip)
 else rulerOverlay()
 $('#scaleLabel').innerHTML='<i style="width:'+k*(k>3?10:20)+'px"></i>'+(k>3?10:20)+' mm'
 $('#ghostKey').hidden=!compare||mode
 $('#stageLabel').textContent=mode?'Ravnilo':r.cal?'Umerjeno s fotografijo':'Stranski pogled · ocena'
 $('#gripHelp').innerHTML='<i>'+icon('mouse')+'</i>'+(mode?'Označi dve točki ali povleci izbrani točki.':({hood:'Dlan na gumi. Povleci modro ali oranžno točko.',drop:'Dlan v spodnjem loku. Premakni točki prijema.',ramp:'Dlan tik pred gumo. Premakni točki prijema.',top:'Ravni del ob opori. Razdalja je le stranska projekcija.'})[grip])
 cv.style.touchAction=zoom>1||mode?'none':'pan-y'
 $('#minus').disabled=zoom<=.76;$('#plus').disabled=zoom>=2.99
}
function draw(){if(last)render(last)}
function where(e){const rect=cv.getBoundingClientRect();return p(e.clientX-rect.left,e.clientY-rect.top)}
function hit(q){
 return markers.find(m=>dist(m.q,q)<15||m.box&&Math.abs(q.x-m.q.x)<m.box.w/2&&Math.abs(q.y-m.q.y)<m.box.h/2)?.id
}
function repaintRuler(){
 mode=!mode;points=[];$('#ruler').setAttribute('aria-pressed',mode);$('#rulerInfo').hidden=!mode;draw()
}
function magnify(mult){
 const next=clamp(zoom*mult,.75,3)
 pan=times(pan,next/zoom);zoom=next;draw()
}
export function resetView(){pan=p(0,0);zoom=1;draw()}
export function endRuler(){if(mode)repaintRuler()}
export function initView(fn){
 action=fn
 $('#plus').onclick=()=>magnify(1.25);$('#minus').onclick=()=>magnify(.8);$('#fit').onclick=resetView
 $('#ruler').onclick=repaintRuler
 $('#expand').onclick=()=>{
  const on=document.body.classList.toggle('wide')
  $('#expand').setAttribute('aria-pressed',on);$('#expand').setAttribute('aria-label',on?'Zapri povečavo':'Povečaj pogled')
  $('#expand').title=on?'Zapri povečavo':'Povečaj pogled';$('#expand').innerHTML=icon(on?'x':'expand');resetView()
 }
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!$('dialog[open]')){
    if(mode)repaintRuler();else if(document.body.classList.contains('wide'))$('#expand').click()
   }
 })
 new ResizeObserver(draw).observe(cv)
 document.fonts.ready.then(draw)
 cv.addEventListener('touchstart',e=>{
  if(e.touches.length===1&&hit(where(e.touches[0])))e.preventDefault()
 },{passive:false})
 cv.onpointerdown=e=>{
  if(e.button!==0||drag)return
  const q=where(e);let id=hit(q)
  if(grips[id]){action('grip',id);return}
  if(!id&&mode){
    if(points.length>=2)points=[]
    points.push(world(q));id='free'+(points.length-1)
  }
  if(!id&&zoom<=1)return
  drag={id:id||'pan',start:q,pan,offset:markers.find(a=>a.id===id)?.q}
  cv.setPointerCapture(e.pointerId);draw()
 }
 cv.onpointermove=e=>{
   let q=where(e)
   if(!drag){const h=hit(q);if(h!==hover){hover=h;draw()}
    cv.style.cursor=grips[h]?'pointer':h?'grab':mode?'crosshair':zoom>1?'move':'default';return}
   cv.style.cursor='grabbing'
   if(drag.id==='pan'){let a=add(drag.pan,sub(q,drag.start));pan=p(clamp(a.x,-W*.75,W*.75),clamp(a.y,-H*.78,H*.78));draw();return}
   let ptr=world(drag.offset?add(drag.offset,sub(q,drag.start)):q)
   if(drag.id.startsWith('free')){points[Number(drag.id.slice(4))]=ptr;draw();return}
   const {s,grip}=last,m=scene(s),finger=drag.id==='finger'
   if(!finger&&grip==='top')return
   let [lo,hi]=finger?[2,98]:palmRange[grip],best=Infinity,value=0
   for(let v=lo;v<=hi;v+=.5){
     const d=dist(finger?m.tip(v):m.contact(grip,v),ptr)
     if(d<best){best=d;value=v}
   }
   if(value!==s[drag.id][grip])action(drag.id,value)
 }
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>{if(drag){drag=null;hover=null;draw()}}
 cv.onpointerleave=()=>{if(!drag&&hover){hover=null;draw()}}
}

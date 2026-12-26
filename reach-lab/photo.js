import {p,sub,times,len,dist,DEG,clamp,grips} from './geometry.js'
import {$,mm,deg,canvasContext} from './ui.js'

export function initPhoto(getGrip,apply){
 const modal=$('#photobox'),canvas=$('#photo'),step=$('#photoStep'),known=$('#known'),applyButton=$('#applyMeasure')
 let img=null,pts=[],pick=null,W,H,pixel=1,vec=null
 function redraw(){
  if(!img||!modal.open)return
  const factor=Math.min((modal.clientWidth-48)/img.width,Math.max(300,window.innerHeight*.55)/img.height)
  W=img.width*factor;H=img.height*factor
  canvas.style.width=W+'px';canvas.style.height=H+'px';canvas.style.maxWidth='100%';canvas.style.marginInline='auto'
  const c=canvasContext(canvas,W,H)
  c.drawImage(img,0,0,W,H)
  const screen=pts.map(q=>times(q,factor))
  function pair(i,col){
    const a=screen[i],b=screen[i+1]
    if(a&&b){
     c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle='#141922ba';c.lineWidth=4;c.stroke()
     c.strokeStyle=col;c.lineWidth=2.2;c.stroke()
    }
    for(let [j,t] of [a,b].entries())if(t){
     c.beginPath();c.arc(t.x,t.y,6,0,2*Math.PI);c.fillStyle=col;c.fill();c.strokeStyle='white';c.lineWidth=2.4;c.stroke()
     c.fillStyle='#19212cef';c.font='700 13px Inter,sans-serif';c.textAlign='center'
     let x=clamp(t.x,14,W-14),y=t.y>34?t.y-19:t.y+19
     c.beginPath();c.arc(x,y,10.5,0,Math.PI*2);c.fill()
     c.fillStyle='white';c.fillText('ABCD'[i+j],x,y+4.4)
    }
  }
  pair(0,'#1c69ea');pair(2,'#fb5323')
  const ask=['A · Označi začetek znane dolžine na ravnilu.','B · Označi konec znane dolžine.','C · Označi točko dlani ali začetek poljubne meritve.','D · Označi stik prsta z zavoro ali konec meritve.','Povleci točke za natančnejšo meritev.']
  step.textContent=ask[pts.length]
  $('#photoAfter').hidden=false
  $('#newMeasure').disabled=pts.length<3
  applyButton.disabled=true;applyButton.textContent='Umeri '+grips[getGrip()]
  $('#photoResult').textContent=''
  if(pts.length<2)return
  if(!known.checkValidity()||!known.value||dist(...screen)<14){
   step.textContent='Za merilo vpiši dolžino od 1 do 2.000 mm in razmakni modri točki.';return
  }
  pixel=Number(known.value)/dist(pts[0],pts[1])
  if(pts.length!==4)return
  vec=times(sub(pts[3],pts[2]),pixel)
  const valid=vec.x>0&&len(vec)>=8&&len(vec)<240&&Math.abs(vec.y)<180
  $('#photoResult').innerHTML='<b>'+mm(len(vec))+'</b> · X '+mm(vec.x)+' · Y '+mm(-vec.y)+' · kot '+deg(Math.atan2(-vec.y,vec.x)/DEG)
  if(!valid)step.textContent='Za prenos v model meri od dlani proti zavori v smeri naprej. Preveri še merilo.'
  applyButton.disabled=!valid
 }
 function local(e){
  const r=canvas.getBoundingClientRect()
  return p(img.width*clamp((e.clientX-r.left)/r.width,0,1),img.height*clamp((e.clientY-r.top)/r.height,0,1))
 }
 canvas.onpointerdown=e=>{
  if(!img||pick!=null)return
  const q=local(e)
  let i=-1,d=(pts.length===4?20:9)*img.width/canvas.clientWidth
  for(let n=0;n<pts.length;n++)if(dist(pts[n],q)<d){i=n;d=dist(pts[n],q)}
  if(i<0){if(pts.length>=4)return;i=pts.length;pts.push(q)}
  pick=i;canvas.setPointerCapture(e.pointerId);redraw()
 }
 canvas.onpointermove=e=>{if(pick!=null){pts[pick]=local(e);redraw()}}
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>{pick=null}
 known.oninput=redraw
 $('#newMeasure').onclick=()=>{pts=pts.slice(0,2);redraw()}
 $('#newScale').onclick=()=>{pts=[];redraw()}
 $('#upload').onchange=async e=>{
  const file=e.target.files[0];if(!file)return
  const url=URL.createObjectURL(file)
  step.textContent='Odpiram fotografijo …'
  try{
   const next=new Image();next.src=url;await next.decode()
   img=next;pts=[];pick=null;canvas.hidden=false;$('#photoIntro').hidden=true
   redraw()
  }catch{step.textContent='Slike ni mogoče odpreti. Poskusi JPG, PNG ali WebP.'}
  finally{URL.revokeObjectURL(url);e.target.value=''}
 }
 $('#openPhoto').onclick=()=>{modal.showModal();redraw()}
 applyButton.onclick=()=>{if(vec&&!applyButton.disabled){modal.close();apply(vec)}}
 window.addEventListener('resize',redraw)
}

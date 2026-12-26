// Stranska projekcija v mm. x narašča naprej, y navzdol, pozitiven zasuk dviga sprednji del.
export const DEG=Math.PI/180
export const p=(x,y)=>({x,y}), add=(a,b)=>p(a.x+b.x,a.y+b.y), sub=(a,b)=>p(a.x-b.x,a.y-b.y)
export const times=(v,m)=>p(v.x*m,v.y*m), len=v=>Math.hypot(v.x,v.y), dist=(a,b)=>len(sub(a,b))
export const rot=({x,y},deg)=>{let a=deg*DEG;return p(x*Math.cos(a)+y*Math.sin(a),y*Math.cos(a)-x*Math.sin(a))}
export const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
export const norm=v=>times(v,1/(len(v)||1))
export const lerp=(a,b,t)=>add(times(a,1-t),times(b,t))
const cubic=(a,b,c,d,t)=>lerp(lerp(lerp(a,b,t),lerp(b,c,t),t),lerp(lerp(b,c,t),lerp(c,d,t),t),t)
export const bars={
 pro:{title:'PRO Discover Ergo',reach:67,drop:90,rise:10,flare:16,code:'PRHA0641'},
 iso:{title:'Bontrager GR Elite IsoZone',reach:68,drop:119,rise:0,flare:15,code:'42 / 48 cm'},
 gr:{title:'Bontrager GR Elite',reach:75,drop:128,rise:0,flare:13,code:'42 / 50,5 cm'},
 custom:{title:'Moje mere',reach:67,drop:90,rise:10}
}
export const grips={hood:'Hoods',drop:'Drops',ramp:'Prehod',top:'Tops'}
export function initial(){
 return {model:'pro',custom:{reach:67,drop:90,rise:10},roll:4,slide:0,zero:7,
    finger:{hood:18,drop:75,ramp:25,top:25},palm:{hood:0,drop:0,ramp:0,top:0},cal:{}}
}
export function barOf(s){return s.model==='custom'?{...bars.custom,...s.custom}:bars[s.model]}
// Arc-length tables keep movement along a curved part distinct from vertical displacement.
function arc(points){
 let distances=[0]
 for(let i=1;i<points.length;i++)distances.push(distances[i-1]+dist(points[i-1],points[i]))
 const L=distances.at(-1)
 function at(s){
  s=clamp(s,0,L)
  let lo=0,hi=points.length-1
  while(hi-lo>1){let k=(lo+hi)>>1;if(distances[k]<s)lo=k;else hi=k}
  return lerp(points[lo],points[hi],(s-distances[lo])/(distances[hi]-distances[lo]||1))
 }
 function dir(s){return norm(sub(at(s+.45),at(s-.45)))}
 function offset(s,d){return add(at(s),times(rot(dir(s),90),d))}
 return {at,dir,offset,L,distances}
}
const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const cache=new Map()
export function shape(s){
 const {reach:R,drop:D,rise:H}=barOf(s),key=[R,D,H].join()
 if(cache.has(key))return cache.get(key)
 const a=.78*R,b=Math.min(.85*a,.49*D),start=R-a
 const upper=t=>p(start+a*Math.sin(t),-H+b*(1-Math.cos(t)))
 const knee=p(R,b-H), heel=p(-8,D-H),end=p(-59,D-H)
 const t0=Math.atan(Math.tan(50*DEG)*a/b)
 const upper1=samples(96,v=>upper(v*t0)), upper2=samples(80,v=>upper(t0+v*(Math.PI/2-t0)))
 const low=samples(130,v=>cubic(knee,p(R,knee.y+(D-b)*.62),p(.44*R,heel.y),heel,v))
 const line=arc([p(-5,-H),...upper1,...upper2.slice(1),...low.slice(1),end])
 const mount=line.distances[97],bend=line.distances[177]
 function tilt(slide){let t=line.dir(mount-slide);return Math.atan2(t.y,t.x)/DEG}
 const result={line,mount,bend,tilt,end,H,R,D}
 if(cache.size>24)cache.clear()
 cache.set(key,result)
 return result
}
export function offsetAngle(s,slide=s.slide){let g=shape(s),ref=s.referenceSlide||0;return s.zero+g.tilt(ref)-g.tilt(slide+ref)}
export function hoodAngle(s){return s.roll+offsetAngle(s)}
export const range={roll:[-18,24],slide:[-14,14]}
export const limits=s=>range.slide.map(v=>v-(s.referenceSlide||0))
export function slideFor(s,target){
 let [lo,hi]=limits(s)
 for(let i=0;i<34;i++){let mid=(lo+hi)/2;if(offsetAngle(s,mid)<target)lo=mid;else hi=mid}
 return (lo+hi)/2
}
export function adjust(s,key,v,locked=null){
 let t=structuredClone(s)
 t[key]=clamp(v,...(key==='slide'?limits(s):range[key]))
 if(locked!=null){
   if(key==='roll') t.slide=slideFor(s,locked-t.roll)
   t.roll=clamp(locked-offsetAngle(t),...range.roll)
   t.slide=slideFor(t,locked-t.roll)
 }
 return t
}
// Front surface of the blade, including the upper knuckle. Profile is a schematic.
export const edge=[
 [p(75,-15),p(73,-8),p(78,-2),p(73,5)],
 [p(73,5),p(68,12),p(57,18),p(54,39)],
 [p(54,39),p(52,51),p(49,62),p(53,70)],
 [p(53,70),p(55,74),p(55,77),p(52,78)]
]
export const blade=arc(edge.flatMap((c,i)=>samples(40,t=>cubic(...c,t)).slice(i?1:0)))
export const palmRange={hood:[-17,14],drop:[-20,34],ramp:[-12,12],top:[0,0]}
export function localPalm(s,g,grip,value=s.palm[grip]){
 if(grip==='hood')return p(14+value,-26)
 if(grip==='drop')return g.line.offset(g.bend+29+value,-14)
 if(grip==='ramp')return g.line.offset(30+value,14)
 return p(0,-g.H-14)
}
export function scene(s){
 const g=shape(s),bar=q=>rot(q,s.roll),cl=bar(g.line.at(g.mount-s.slide-(s.referenceSlide||0))),a=hoodAngle(s)
 const onHood=q=>add(cl,rot(q,a))
 const contact=(grip,value)=>{let q=localPalm(s,g,grip,value);return (grip==='hood'?onHood:bar)(q)}
 const tip=percent=>onHood(blade.at(blade.L*percent/100))
 return {g,cl,a,onHood,bar,contact,tip}
}
// A photo supplies one real vector at one pose. Express its residual in the
// local lever frame. Absolute registration of the bar is deliberately kept separate.
export function calibration(s,grip,measured){
 const m=scene(s),q=sub(m.tip(s.finger[grip]),m.contact(grip))
 const correction=rot(sub(measured,q),-m.a)
 return {correction,measured,model:s.model,roll:s.roll,slide:s.slide}
}
export function readout(s,grip,m=scene(s)){
 const hand=m.contact(grip),raw=m.tip(s.finger[grip])
 const cal=s.cal[grip]
 const finger=cal?add(raw,rot(cal.correction,m.a)):raw
 const delta=sub(finger,hand),gap=len(delta)
 return {hand,finger,raw,delta,gap,reach:hand.x,height:-hand.y,tilt:m.a,ramp:Math.atan2(m.contact('top').y-m.contact('hood').y,m.contact('hood').x-m.contact('top').x)/DEG,cal}
}
export function variants(s,keep,step){
 const current=hoodAngle(s)
 return [-2,-1,0,1,2].map(n=>{
   let slide=s.slide+n*step
   if(Math.abs(slide+(s.referenceSlide||0))>14.00001)return null
   const t={...s,slide}
   if(keep==='hood') t.roll=current-offsetAngle(t)
   if(keep==='ramp') t.roll+=readout(s,'hood').ramp-readout(t,'hood').ramp
   if(t.roll<-18.00001||t.roll>24.00001)return null
   const m=scene(t),byGrip=Object.fromEntries(Object.keys(grips).map(k=>[k,readout(t,k,m)]))
   return {s:t,byGrip,n,tilt:m.a}
 }).filter(Boolean)
}

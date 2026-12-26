import {p,add,sub,times,norm,rot,DEG,edge} from './geometry.js'

function shade(c,x,y,u,v,stops){
 const g=c.createLinearGradient(x,y,u,v)
 stops.forEach((s,i)=>Array.isArray(s)?g.addColorStop(s[0],s[1]):g.addColorStop(i/(stops.length-1),s))
 return g
}
function line(c,a,b,color,width=1){
 c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function draw(c,path,fill,stroke,width=.5){
 const g=typeof path==='string'?new Path2D(path):path
 if(fill){c.fillStyle=fill;c.fill(g)}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(g)}
}
function bolt(c,x,y,size){
 c.save();c.translate(x,y);c.scale(size,size)
 for(let [r,paint] of [[1,'#0b0d13'],[.82,shade(c,0,-1,0,1,['#bdc1c6','#707781','#3c4248','#a7acb3'])],[.56,'#151921']]){
 c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.fillStyle=paint;c.fill()}
 draw(c,'M-.32 0L-.16 -.28H.16L.32 0L.16 .28H-.16Z','#050607','#69717b',.06)
 c.restore()
}
export function stem(c){
 c.save()
 c.rotate(-5*DEG)
 draw(c,'M-102 -14.5L-29 -14Q-23 -14 -16 -18L-6 -19L4 -16V16L-6 19L-16 18Q-23 14 -29 14L-102 14.5Z',shade(c,0,-19,0,19,['#161b20','#525961','#393d42','#25292e','#12161b','#090c10','#26292e']),'#22272e',.75)
 draw(c,'M-95 -13L-29 -12Q-22 -12 -15 -16L-10 -16L-21 -10L-95 -11Z','#9398a144')
 draw(c,'M-100 -15L-99 15L-87 15L-83 -15Z',shade(c,0,-15,0,15,['#1a2028','#444a52','#13181d','#2d333a']),'#11141a')
 draw(c,'M-101 -15L-83 -15L-84 -12L-100 -12Z','#373e47')
 draw(c,'M-102 -15H-88L-89 15H-102Z',shade(c,-102,0,-88,0,['#13161d','#393e44','#21252a']))
 draw(c,'M-82 14H-103Q-106 9 -106 0Q-106 -10 -102 -14H-82Z',shade(c,-106,0,-82,0,['#191b20','#30353c','#434950','#161b20']),'#21252a')
 draw(c,'M-106 -14H-84L-82 -12H-107Z','#666e78')
 bolt(c,-92,-7,3.8);bolt(c,-93,7,3.8)
 draw(c,'M-77 -10L-73 -10L-80 11L-84 11Z','#8a919c55')
 draw(c,'M-71 -10L-69 -10L-76 11L-78 11Z','#959ca544')
 c.fillStyle='#b9bfc5';c.font='italic 700 4.6px Inter, sans-serif';c.fillText('R E A C H',-62,1.8)
 c.restore()
 c.save()
 draw(c,'M-24 -13Q-18 -21 -13 -21H9L23 -9V9L8 21H-15L-24 13Z',shade(c,0,-21,0,21,['#232831','#646b74','#181d24','#0b0e13','#343a42']),'#20252c')
 draw(c,'M-14 17L-8 22H12L18 17V-17L12 -22H-9L-14 -17Z',shade(c,0,-22,0,22,['#555b62','#333942','#191d22','#05080b','#3b4148']))
 for(let y of [-17,17])bolt(c,9,y,3)
 c.restore()
}
// A strip mesh shades the tube across its local normal. The seams follow
// arc length and stay aligned with the tape when the assembly rotates.
const tubeCache=new Map()
function tubePaths(g){
 if(tubeCache.has(g))return tubeCache.get(g)
 const {line:l}=g
 let points=[]
 for(let i=0;i<=200;i++){let s=i*l.L/200;let q=l.at(s),n=rot(l.dir(s),90)
 points.push(d=>add(q,times(n,d)))}
 function band(d){
  let path=new Path2D()
  points.forEach((point,i)=>{let {x,y}=point(d);if(i)path.lineTo(x,y);else path.moveTo(x,y)})
  return path
 }
 function seam(s,off){
  const path=new Path2D()
  for(let i=0;i<=24;i++){
   let f=i/24
   const x=s+10*(f-.5)+off
   let a=l.offset(x,13.8-f*27.6)
   if(i)path.lineTo(a.x,a.y);else path.moveTo(a.x,a.y)
  }
  return path
 }
 const seams=[],bands=[],dots=new Path2D()
 for(let s=12;s<l.L-3;s+=14.25)seams.push([seam(s,0),seam(s,.64)])
 for(let d=-14;d<=14;d+=.5)bands.push([band(d),d])
 for(let s=3;s<l.L-3;s+=3.8)for(let k=-4;k<=4;k++){
   let a=l.offset(s+Math.abs(k%2)*1.9,k*2.83)
   dots.moveTo(a.x+.37,a.y);dots.arc(a.x,a.y,.37,0,Math.PI*2)
 }
 const r={bands,seams,dots,outer:band(0)}
 if(tubeCache.size>8)tubeCache.clear()
 tubeCache.set(g,r);return r
}
function gray(d){
 let t=d/14
 const a=26+12*t+18*(1-t*t)+31*Math.exp(-32*(t-.63)**2)+16*Math.exp(-85*(t+.95)**2)-12*Math.exp(-12*(t+.64)**2)
 return 'rgb('+[a*.9,a*.98,a*1.08].map(Math.round).join(',')+')'
}
function tube(c,g,k){
 const {bands,seams,dots,outer}=tubePaths(g)
 c.save()
 c.lineCap='butt';c.lineJoin='round'
 draw(c,outer,null,'#12161c',28.6)
 for(let [path,d] of bands)draw(c,path,null,gray(d),.95)
 draw(c,dots,'rgba(6,9,13,.37)')
 for(let [a,b] of seams){draw(c,a,null,'rgba(2,7,12,.73)',.82);draw(c,b,null,'rgba(174,184,199,.32)',.43)}
 // tape cap at the upper bend hides the cross-section leading toward the stem
 c.save();c.translate(-5,-g.H);c.scale(.93,1)
 draw(c,'M1 14A14 14 0 0 1 1 -14L7 -13.6Q-10 -8 -9 0Q-8 10 5 13.6Z',shade(c,-14,0,5,0,['#20262e','#3d444e','#16191f00']))
 for(let d=-13.6;d<14;d+=.48)line(c,p(-Math.sqrt(196-d*d),d),p(.5,d),gray(-d),.88)
 draw(c,'M0 -14Q-16 -7 -12 4Q-9 12 -1 14',null,'#1c1e22',.85)
 draw(c,'M0 -13.4Q-15 -7 -11.2 4Q-8.5 12 -1 14',null,'#8e949c8a',.45)
 c.restore()
 c.translate(g.end.x,g.end.y)
 draw(c,'M-3 -14L2 -14V14H-3Q-7 12 -7 0Q-7 -12 -3 -14Z',shade(c,0,-14,0,14,['#23272d','#777e85','#474c50','#15191d','#282d34']),'#151921')
 draw(c,'M0 -14H2V14H0Z','#10151c')
 draw(c,'M-3 -13Q-8 -3 -3 13',null,'#99a1aa',.46)
 c.restore()
}
const hoodPath='M-11 -22Q-10 -26 -4 -26H28C37 -26 39 -33 42 -39L49 -53Q52 -58 60 -59L67 -60C78 -60 86 -52 90 -42L91 -39Q91 -36 88 -36L73 -26Q66 -21 64 -12L62 -7Q60 -5 54 -5L48 1C39 5 29 9 17 9Q7 7 0 -3L-9 -16Q-11 -19 -11 -22Z'
const frontPath='M75 -15C73 -8 78 -2 73 5C68 12 57 18 54 39C52 51 49 62 53 70C55 74 55 77 52 78'
const bladePath=frontPath+'Q49 80 46 76L39 62L42 55C43 35 44 24 48 15L56 -4L62 -10L68 -27L85 -35L87 -32Q87 -27 81 -23Q77 -19 75 -15Z'
const paddle='M48 22Q39 29 35 33Q31 38 38 55Q40 59 44 54L50 35Z'
function housing(c){
 draw(c,'M-14 -17L-7 -22L11 4L5 9Q-14 6 -14 -17Z',shade(c,-13,0,8,0,['#14171e','#555d65','#14171e']))
 draw(c,'M39 -6L55 -9L55 0L45 4Z','#171a21')
 draw(c,paddle,shade(c,34,32,49,39,['#454950','#292d35','#151920']),'#11141b')
 draw(c,'M35 35L46 25M34 38L46 28M34 41L46 31M35 44L45 35M36 47L45 39',null,'#13161c',.48)
 draw(c,bladePath,shade(c,39,0,80,12,['#151a20','#343b44','#666e78','#343940','#151a21','#31363e']),'#14171d',.8)
 draw(c,'M52 78Q48 81 45 74L39.5 62L42 55Q42.5 15 64 -13Q62 0 61 4Q45 21 47 60Q47 75 52 78Z',shade(c,50,-10,62,77,['#202730','#6a717b','#3c4148','#25282e','#0f1218','#414850']))
 draw(c,'M70 -20C67 -12 72 -4 68 2C46 25 51 35 49 54Q48 70 52 74',null,'#858d98aa',1.25)
 draw(c,frontPath,null,'#06080c',1)
 draw(c,'M68 -24L85 -36L89 -31Q86 -23 81 -21Q77 -19 68 -24Z',shade(c,68,-31,85,-23,['#14191f','#575e67','#24292e','#151a1e']),'#05080b',.8)
 draw(c,hoodPath,shade(c,40,-61,56,3,['#3d434a','#626a74','#3c4249','#646b71','#393e46','#181c23']),'#171c22',.95)
 draw(c,'M-10 -22Q-10 -26 -4 -26L28 -26Q39 -26 43 -42L49 -53Q54 -61 68 -59Q79 -60 89 -43Q78 -57 66 -55L57 -54Q53 -53 51 -49L43 -34Q38 -24 27 -23L-6 -23Z',shade(c,-6,-22,65,-60,['#373d44','#262b34','#7e858e','#3d434c']))
 draw(c,'M70 -59Q78 -58 84 -52L90 -41L85 -39Q80 -52 70 -59Z','#232830')
 draw(c,'M24 -21L38 -21L72 -46L87 -42L90 -38L84 -36L70 -26L64 -18L61 -9L51 -7L43 1L41 3L30 6C27 3 26 -6 33 -10L39 -15Z',shade(c,57,-38,75,-9,['#42495200','#343942','#0c1016']))
 draw(c,'M29 6Q26 2 28 -3L39 -14L45 -7L55 -6L61 -9L66 -20L72 -27L85 -36L90 -37',null,'#10151d',.64)
 draw(c,'M-5 -24H25Q36 -24 38 -29M-3 -22.8H24Q34 -22.8 36 -26M4 -21.6H24Q33 -21.6 35 -24',null,'#939aa47d',.5)
 draw(c,'M-6 -25.4L27 -25.4Q35 -25.4 39 -31L50 -53Q52 -57 59 -58L67 -59',null,'#a4a8ada8',.52)
 bolt(c,47,-15,2.95);bolt(c,54,-11.8,1.88)
 c.save();c.fillStyle='#d2d7ddc9';c.font='italic 700 4.2px Inter, sans-serif'
 c.fillText('C U E S',5,-9.6)
 c.restore()
}
const raster=new WeakMap()
function drawBar(c,g,k){
 const px=Math.ceil(k*(window.devicePixelRatio||1))
 if(px>7){tube(c,g,k);return}
 const res=px<=4?4:7
 let tile=raster.get(g)
 if(!tile||tile.res<res){
  const el=document.createElement('canvas'),left=-73,top=-g.H-18
  el.width=(g.R+left*-1+19)*res;el.height=(g.D+36)*res
  const ctx=el.getContext('2d')
  ctx.scale(res,res);ctx.translate(-left,-top)
  tube(ctx,g,res)
  tile={el,left,top,res}
  raster.set(g,tile)
 }
 c.drawImage(tile.el,tile.left,tile.top,tile.el.width/tile.res,tile.el.height/tile.res)
}
export function hardware(c,m,s,k){
 c.save()
 c.shadowColor='#1723362d';c.shadowOffsetY=3*k;c.shadowBlur=5*k
 c.save();c.rotate(-s.roll*DEG);c.lineWidth=28;c.strokeStyle='#363e4b';c.stroke(tubePaths(m.g).outer);c.restore()
 c.restore()
 stem(c)
 c.save();c.rotate(-s.roll*DEG);drawBar(c,m.g,k);c.restore()
 c.save();c.translate(m.cl.x,m.cl.y);c.rotate(-m.a*DEG);housing(c);c.restore()
}
export function outline(c,m,s,k,col){
 c.save();c.setLineDash([5/k,4/k]);c.lineJoin='round'
 c.save();c.rotate(-s.roll*DEG)
 const {line:l}=m.g,path=new Path2D()
 for(let d of [14,-14])for(let i=0;i<=120;i++){
   const q=l.offset(l.L*(d>0?i/120:1-i/120),d)
   if(d===14&&i===0)path.moveTo(q.x,q.y);else path.lineTo(q.x,q.y)
 }
 path.closePath()
 draw(c,path,'rgba(93,92,198,.06)',col,1.65/k)
 c.restore()
 c.translate(m.cl.x,m.cl.y);c.rotate(-m.a*DEG)
 for(let shape of [hoodPath,bladePath])draw(c,shape,'rgba(94,94,189,.06)',col,1.65/k)
 c.restore()
}

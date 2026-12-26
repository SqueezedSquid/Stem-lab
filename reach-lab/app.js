import {initial,bars,grips,barOf,hoodAngle,limits,range,adjust,readout,variants,calibration,palmRange} from './geometry.js'
import {$,$$,icon,num,mm,deg,clean,toast} from './ui.js'
import {initView,render,endRuler,resetView} from './view.js'
import {initPhoto} from './photo.js'

const STORE='reachlab-ck-3'
let s=initial(),A=initial(),grip='hood',compare=false,locked=null,storageOk=true
let saved=false,rows=[],raf
try{
 let v=JSON.parse(localStorage.getItem(STORE))
 if(v&&bars[v.s.model]&&bars[v.A.model]&&grips[v.grip]){
  s=v.s;A=v.A;grip=v.grip;compare=v.compare;saved=v.saved;locked=v.locked
  $('#constraint').value=v.keep||'hood'
 }
}catch(e){storageOk=false}
function persist(){
 try{localStorage.setItem(STORE,JSON.stringify({s,A,grip,compare,saved,locked,keep:$('#constraint').value}))}catch(e){storageOk=false}
}
$$('i[data-i]').forEach(x=>x.innerHTML=icon(x.dataset.i))
function slider(parent,key,name,ico,min,max,unit,left,right,step=.5){
 const el=document.createElement('div')
 el.className='slider'
 el.innerHTML='<div class="controlName"><label for="'+key+'"><i>'+icon(ico)+'</i>'+name+'</label><div class="counter"><button aria-label="Zmanjšaj – '+name+'">'+icon('minus')+'</button><output for="'+key+'"></output><button aria-label="Povečaj – '+name+'">'+icon('plus')+'</button></div></div><div class="sliderRail"><input id="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></div><div class="ends"><span>'+left+'</span><span>'+right+'</span></div>'
 $(parent).appendChild(el)
 let lastValue=0
 const input=el.querySelector('input'),[down,up]=el.querySelectorAll('button')
 input.oninput=()=>change(key,Number(input.value))
 down.onclick=()=>change(key,lastValue-step)
 up.onclick=()=>change(key,lastValue+step)
 return (val,limits)=>{
  lastValue=val
  if(limits){input.min=Math.ceil(limits[0]*2-1e-5)/2;input.max=Math.floor(limits[1]*2+1e-5)/2}
  input.value=val
  const txt=clean(val,key!=='finger')+unit
  input.setAttribute('aria-valuetext',txt)
  el.querySelector('output').textContent=txt
  down.disabled=val<=+input.min+1e-4;up.disabled=val>=+input.max-1e-4
  const pct=100*(val-input.min)/(input.max-input.min||1)
  input.style.setProperty('--bg','linear-gradient(to right, var(--orange) '+pct+'%, var(--track) '+pct+'%)')
  el.hidden=(key==='palm'&&grip==='top')
 }
}
const roll=slider('#primarySliders','roll','Zasuk krmila','roll',...range.roll,'°','Naprej','Nazaj k sebi')
const slide=slider('#primarySliders','slide','Pomik ročic','slide',...range.slide,' mm','Nižje po loku','Višje po loku')
const palm=slider('#gripSliders','palm','Položaj dlani','hand',-17,14,' mm','Bolj nazaj','Bolj naprej')
const finger=slider('#gripSliders','finger','Stik prsta','gap',2,98,' %','Višje na ročici','Nižje na ročici')
const customSpecs=[['reach','Doseg',55,90],['drop','Spust',80,150],['rise','Dvig',0,30]]
for(let [key,label,min,max] of customSpecs){
 let l=document.createElement('label')
 l.innerHTML=label+' (mm)<input type="number" step="1" min="'+min+'" max="'+max+'" id="bar-'+key+'" inputmode="numeric">'
 $('#custom').appendChild(l)
 const input=l.querySelector('input')
 input.onchange=()=>{
   if(!input.value||!input.checkValidity()){input.value=s.custom[key];toast('Vnesi celo število med '+min+' in '+max+' mm.');return}
   s.custom[key]=Number(input.value);s.cal={};locked=null;update()
 }
}
function change(key,value){
 if(key==='grip'){grip=value;endRuler()}
 else if(key==='slide'||key==='roll'){
   const t=adjust(s,key,value,locked)
   if(locked!=null&&Math.abs(t[key]-value)>.1)toast('Pri tem naklonu je dosežena meja modela. Za večji premik odkleni naklon.')
   s=t
 }else{
   const [lo,hi]=key==='palm'?palmRange[grip]:[2,98]
   if(s.cal[grip]){delete s.cal[grip];toast('Točka se je spremenila. Prijem spet uporablja model.')}
   s[key][grip]=Math.max(lo,Math.min(value,hi))
 }
 update()
}
function adjustUI(r){
 const profile=barOf(s)
 $('#profile').value=s.model
 $('#specs').innerHTML=[['Reach',profile.reach],['Drop',profile.drop],['Rise',profile.rise]].map(([l,x])=>'<span>'+l+' <b>'+x+'</b> mm</span>').join('')+(['iso','gr'].includes(s.model)?'<span class="notice">Primerjalni profil. Preveri oznako na serijskem krmilu.</span>':'')
 $('#custom').hidden=s.model!=='custom'
 for(let [key] of customSpecs)$('#bar-'+key).value=s.custom[key]
 roll(s.roll);slide(s.slide,limits(s));palm(s.palm[grip],palmRange[grip]);finger(s.finger[grip])
 $('#palm').closest('.slider').querySelector('.ends').innerHTML=grip==='drop'?'<span>Višje v loku</span><span>Nižje v loku</span>':'<span>Bolj nazaj</span><span>Bolj naprej</span>'
 $('#keep').setAttribute('aria-checked',locked!=null);$('#keep i').innerHTML=icon(locked!=null?'lock':'unlock')
 $('#lockedAngle').textContent=deg(r.tilt)
 $('#compare').setAttribute('aria-pressed',compare)
 $('#ghostTitle').textContent=saved?barOf(A).title:'Začetni primer'
 $('#gripText').textContent=({hood:'Dlan na gumi.',drop:'Dlan v spodnjem loku.',ramp:'Dlan na prehodu pred gumo.',top:'Dlan na vrhu ob opori. Bočni odmik ni viden.'})[grip]+' Oranžna točka določa mesto dotika obstoječe zavore. Vijak ostane pri miru.'
 $('#correction').hidden=!r.cal
 if(r.cal)$('#correction').textContent='Umerjeno s fotografijo. Sprememba točk odpravi umeritev za ta prijem.'
 $$('#tabs button').forEach(t=>t.setAttribute('aria-pressed',t.dataset.grip===grip))
 if(!$('#zeroPanel').open){
  $('#startRoll').value=s.roll.toFixed(1);$('#startAngle').value=r.tilt.toFixed(1)
 }
}
const metricList=[['gap','Dlan–zavora','gap'],['reach','Doseg dlani','reach'],['height','Višina dlani','height'],['tilt','Naklon gume','angle']]
function metrics(r,a){
 const {x,y}=r.delta
 $('#components').innerHTML='<span>Od dlani do zavore <b>'+mm(Math.abs(x))+'</b> '+(x<0?'nazaj':'naprej')+' · <b>'+mm(Math.abs(y))+'</b> '+(y<0?'navzgor':'navzdol')+'</span><span>Naklon prehoda <b>'+deg(r.ramp)+'</b></span>'
 $('#stats').innerHTML=metricList.map(([key,label,ic])=>{
   const unit=key==='tilt'?'°':' mm'
   if(key==='gap'&&grip==='top')label='Projekcija'
   return '<div class="metric"><div class="metricName"><i>'+icon(ic)+'</i>'+label+'</div><div class="big">'+num(r[key])+(key==='tilt'?'°':'<small> mm</small>')+'</div>'+(compare?'<div class="diff">'+num(r[key]-a[key],1,true)+unit+' glede na A</div>':'')+'</div>'
 }).join('')
}
function hint(r){
 let [title,detail,go,switchText]={
  hood:['Kaj spremeni doseg na gumi?','Če dlan in prst ostaneta na istih točkah, se njuna razdalja ohrani. Premakni modro točko po gumi in opazuj razliko.','drop','Preveri še Drops'],
  drop:['Iz spodnjega loka je pomembna lega objemke.','Zasuk premakne lok in ročico skupaj. Zakleni naklon gume in pomikaj ročico po loku. Razdaljo do zavore spremljaj v oranžni barvi.','hood','Preveri še Hoods'],
  ramp:['Na prehodu se dlan opira na krmilo.','Pomik ročice po loku spreminja razdaljo med dlanjo in zavoro. Modro točko postavi tja, kjer ti dlan dejansko počiva.','hood','Preveri še Hoods'],
  top:['Ravni del je bliže sredini krmila.','Oranžna mera je le stranska projekcija. Za zaviranje roko prestavi na gumo ali v spodnji lok. Če dlan počiva tik za gumo, izberi Prehod.','ramp','Preveri prehod']
 }[grip]
 if(grip==='hood'&&locked!==null)detail='Naklon gume ostaja '+deg(r.tilt)+'. S pomikom objemke spremeniš lego dlani glede na oporo krmila. Na istih dveh točkah gume in zavore ostane razdalja enaka.'
 $('#hint').innerHTML='<b>'+title+'</b><p>'+detail+'</p>'
 $('#checkGrip').textContent=switchText;$('#checkGrip').onclick=()=>change('grip',go)
}
const table=(heads,body)=>'<div class="scroll"><table><thead><tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'
function comparison(){
 const box=$('#comparison');box.hidden=!compare
 if(!compare)return
 const scroll=box.querySelector('.scroll')?.scrollLeft||0
 let body=Object.entries(grips).map(([id,title])=>{
  let a=readout(A,id),r=readout(s,id)
  return '<tr class="'+(id===grip?'current':'')+'"><td>'+title+(id==='top'?' (projekcija)':'')+'</td><td>'+mm(a.gap)+'</td><td>'+mm(r.gap)+'</td><td>'+num(r.gap-a.gap,1,true)+' mm</td><td>'+num(r.reach-a.reach,1,true)+' mm</td><td>'+num(r.height-a.height,1,true)+' mm</td></tr>'
 }).join('')
 box.innerHTML='<div class="row"><div><h2>Primerjava s položajem A</h2><p>A · '+barOf(A).title+' · zasuk '+deg(A.roll)+' · pomik '+mm(A.slide)+' · guma '+deg(hoodAngle(A))+'</p></div><button class="btn" id="revert">Povrni A</button></div>'+table(['Prijem','A · do zavore','Zdaj · do zavore','Razlika','Premik naprej','Premik navzgor'],body)+'<p class="small">Negativna razlika pomeni krajšo razdaljo. Negativna premika pomenita pomik proti sebi oziroma navzdol.</p>'
 box.querySelector('.scroll').scrollLeft=scroll
 $('#revert').onclick=restore
}
function explore(){
 const box=$('#choices'),scroll=box.querySelector('.scroll')?.scrollLeft||0,keep=$('#constraint').value
 rows=variants(s,keep,3)
 const body=rows.map(({s:t,n,byGrip:g,tilt},i)=>{
   return '<tr class="'+(!n?'current':'')+'"><td>'+(!n?'Trenutno':clean(Math.abs(n*3))+' mm '+(n>0?'višje':'nižje'))+'</td><td>'+deg(t.roll)+'</td><td>'+deg(tilt)+'</td><td>'+deg(g.hood.ramp)+'</td><td>'+mm(g.hood.reach)+'</td><td>'+mm(g.hood.gap)+'</td><td>'+mm(g.ramp.gap)+'</td><td>'+mm(g.drop.gap)+'</td><td>'+(!n?'Izbrano':'<button class="btn" data-option="'+i+'">Preizkusi</button>')+'</td></tr>'
 }).join('')
 box.innerHTML=table(['Pomik ročic','Zasuk','Kot gume','Kot prehoda','Doseg na gumi','Hoods · zavora','Prehod · zavora','Drops · zavora',''],body)
 box.querySelector('.scroll').scrollLeft=scroll
 const ref=rows.find(o=>!o.n)
 const closest=rows.reduce((a,b)=>a.byGrip.drop.gap<=b.byGrip.drop.gap?a:b)
 const d=closest.byGrip.drop.gap-ref.byGrip.drop.gap
 $('#tradeoff').textContent=(d<-.05?'Med prikazanimi možnostmi je iz spodnjega loka do zavore najbliže pri pomiku '+Math.abs(closest.n*3)+' mm '+(closest.n>0?'višje':'nižje')+' po loku. Razdalja je krajša za '+mm(-d)+'.':'Med prikazanimi možnostmi je trenutna razdalja iz spodnjega loka že najkrajša.')+' Točke prijema so v vseh vrsticah enake. Udobje in varen hod zavore preveri na kolesu.'
}
function secondary(){
 comparison();explore();persist()
}
function update(){
 const r=readout(s,grip)
 adjustUI(r);metrics(r,readout(A,grip));hint(r)
 render({s,A,grip,compare})
 cancelAnimationFrame(raf);raf=requestAnimationFrame(secondary)
}
function restore(){
 s=structuredClone(A);locked=null;compare=false
 $('#zeroPanel').open=false;endRuler();resetView();update();toast('Povrnjen je položaj A.')
}
$('#profile').onchange=e=>{
 s.model=e.target.value;s.cal={};locked=null;endRuler();resetView();update()
}
$('#tabs').onclick=e=>{let b=e.target.closest('button');if(b)change('grip',b.dataset.grip)}
$('#compare').onclick=()=>{endRuler();compare=!compare;update();if(compare&&!saved)toast('Za primerjavo A je uporabljen začetni primer s krmilom PRO.')}
$('#saveA').onclick=()=>{
 A=structuredClone(s);saved=true;compare=true;endRuler();update();persist()
 toast(storageOk?'Položaj A je shranjen. Premakni drsnik za primerjavo.':'A je shranjen do zaprtja strani.')
}
$('#reset').onclick=()=>$('#confirm').showModal()
$('#loadA').onclick=()=>{$('#confirm').close();restore()}
$('#defaults').onclick=()=>{
 $('#confirm').close();s=initial();locked=null;compare=false;grip='hood'
 $('#constraint').value='hood';$('#zeroPanel').open=false;endRuler();resetView();update()
}
$('#resetPoints').onclick=()=>{
 const d=initial()
 s.palm[grip]=d.palm[grip];s.finger[grip]=d.finger[grip];delete s.cal[grip];update()
}
$('#keep').onclick=()=>{
 locked=locked==null?hoodAngle(s):null
 if(locked!=null)$('#constraint').value='hood'
 update();toast(locked!=null?'Naklon gume je zaklenjen. Drsnika zdaj delujeta skupaj.':'Drsnika znova delujeta ločeno.')
}
$('#constraint').onchange=()=>{
 if($('#constraint').value!=='hood'&&locked!=null){locked=null;update();toast('Naklon gume je odklenjen. V tabeli se ohranja izbrani kot.')}
 else secondary()
}
$('#choices').onclick=e=>{
 const b=e.target.closest('button[data-option]');if(!b)return
 const next=rows[Number(b.dataset.option)].s
 if(!compare&&!saved){A=structuredClone(s);saved=true}
 compare=true
 s=structuredClone(next);locked=$('#constraint').value==='hood'?hoodAngle(s):null
 endRuler();resetView();update();$('.titlebar').scrollIntoView({block:'start'})
}
$('#zeroPanel').ontoggle=()=>{
 if($('#zeroPanel').open){$('#startRoll').value=s.roll.toFixed(1);$('#startAngle').value=hoodAngle(s).toFixed(1)}
}
$('#setPose').onclick=()=>{
 let rr=$('#startRoll'),hh=$('#startAngle')
 for(let el of [rr,hh]){el.required=true;if(!el.reportValidity())return}
 const roll=Number(rr.value),target=Number(hh.value)
 const tmp={...s,roll,zero:7,slide:0,referenceSlide:0}
 // Locate the matching nominal mounting point first, preserving the local tangent.
 const fit=adjust(tmp,'roll',roll,target)
 if(Math.abs(fit.roll-roll)>.05||Math.abs(hoodAngle(fit)-target)>.05){
  toast('Razlika med kotoma presega razpon modela. Preveri smer merjenja.');return
 }
 s={...s,roll,slide:0,zero:target-roll,referenceSlide:fit.slide,cal:{}}
 locked=null;$('#zeroPanel').open=false;update();toast('Vnesena kota sta zdaj izhodišče pomika.')
}
$$('.close').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close())
function showHelp(refs){
 const dlg=$('#help')
 $('#walk').hidden=refs;$('#helpTitle').textContent=refs?'Mere in viri':'Kako deluje'
 dlg.showModal();dlg.scrollTop=0
 if(refs)dlg.scrollTop=Math.max(0,$('#refs').offsetTop-70)
}
$('#info').onclick=()=>showHelp(false);$('#sources').onclick=()=>showHelp(true)
initView(change)
initPhoto(()=>grip,vector=>{
 const correction=calibration(s,grip,vector)
 s.cal[grip]=correction;endRuler();resetView();update();toast('Razdalja je umerjena za prijem '+grips[grip]+'.')
})
update()

const paths={
bike:'M9 16.8a3.9 3.9 0 1 1-7.8 0 3.9 3.9 0 1 1 7.8 0ZM22.8 16.8a3.9 3.9 0 1 1-7.8 0 3.9 3.9 0 1 1 7.8 0ZM5 16.8 9 8.5H16L11 16.8H5ZM7.4 5.3H11M8.2 5.4 11 16.8M18.8 16.6 15.1 4.5H18Q21 5 19 7',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9.1 9a3 3 0 1 1 4.6 2.6C12.2 12.5 12 13 12 14M12 17.4h.01',
camera:'M3 7h3l2.2-3h7.6L18 7h3q1 0 1 1.5V19q0 1-1 1H3q-1 0-1-1V8.5Q2 7 3 7M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
layers:'M12 3 2 8l10 5 10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
flag:'M5 22V4c4-5 10 4 15-1v11c-5 5-11-4-15 1',
ruler:'M2 16 16 2l6 6L8 22ZM6 12l2 2M9 9l3 3M12 6l2 2',
expand:'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',
fit:'M9 4v5H4M15 4v5h5M4 15h5v5M15 20v-5h5',
plus:'M4 12h16M12 4v16',minus:'M4 12h16',x:'M5 5l14 14M5 19 19 5',
reset:'M3 11a9 9 0 1 1 1.6 6M3 4v7h7',
unlock:'M6 10h12q2 0 2 2v8q0 1-2 1H6q-2 0-2-1v-8q0-2 2-2ZM8 10V6a4 4 0 0 1 8-1M12 14v3',
lock:'M6 10h12q2 0 2 2v8q0 1-2 1H6q-2 0-2-1v-8q0-2 2-2ZM8 10V6a4 4 0 0 1 8 0v4M12 14v3',
hand:'M7 12V5a1.65 1.65 0 1 1 3.3 0v6M10.3 7V3a1.7 1.7 0 1 1 3.4 0v8M13.7 6a1.7 1.7 0 1 1 3.4 0v6M17.1 8a1.7 1.7 0 1 1 3.4 0v7a7 7 0 0 1-7 7h-1c-4 0-6-4-10-10q0-3 2-2l2.5 2',
chev:'M6 9l6 6 6-6',
adjust:'M4 6h5M13 6h7M4 17h9M17 17h3M13 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
light:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6M12 7h.01',
roll:'M4 7a9 9 0 1 1-1 8M3 3v6h6M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
slide:'M4 19 19 4M10 19H4v-6M13 4h6v6',
gap:'M4 17 17 4M6 18a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0ZM21 4a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0Z',
reach:'M3 7v10M21 7v10M3 12h18M7 9l-3 3 3 3M17 9l3 3-3 3',
height:'M7 3h10M7 21h10M12 3v18M9 7l3-3 3 3M9 17l3 3 3-3',
angle:'M20 4 3 19h18M12 11a10 10 0 0 1 3 8',
mouse:'M4 3l16 9-7 1-3 7ZM14 14l6 6',
check:'M4 12l5 5 11-11'
}
export const icon=n=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'
export const $=s=>document.querySelector(s)
export const $$=s=>[...document.querySelectorAll(s)]
export function num(v,dec=1,signed=false){
 let n=Math.round(v*10**dec)/(10**dec)
 return (signed&&n>0?'+':'')+n.toFixed(dec).replace('-', '−').replace('.',',')
}
export const clean=(v,sign=false)=>num(v,1,sign).replace(/,0$/,'')
export const mm=v=>num(v)+' mm'
export const deg=v=>num(v)+'°'
let timeout
export function toast(msg){clearTimeout(timeout);$('#toast').textContent=msg;$('#toast').hidden=false;timeout=setTimeout(()=>{$('#toast').hidden=true},3400)}
export function canvasContext(canvas,w,h){
 const dpr=Math.min(window.devicePixelRatio||1,3)
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
 }
 const c=canvas.getContext('2d')
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.lineCap='round';c.lineJoin='round'
 return c
}

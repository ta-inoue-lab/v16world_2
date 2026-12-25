'use strict';
(()=>{
const $=id=>document.getElementById(id),t=window.townControls, canvas=$('canvas')
const icons={
lights:'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z M18 3v5m-2.5-2.5h5',
labels:'M21 11.6 12 2.5H3v9l9 9.2Z M8 7.8a1 1 0 1 0 0 .1',

overview:'M2 8L12 3 22 8 12 13Z M2 12L12 17 22 12 M2 16L12 21 22 16',
walk:'M13 4a1.75 1.75 0 1 0 .01 0 M6 12l1-3 5-2 4 5 3 .5 M12 7l-1.5 7 4 2 1 5 M10.5 14l-2 4-3 3',
tune:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 4v4h4V4ZM14 10v4h4v-4ZM7 16v4h4v-4Z',
help:'M21.6 12a9.6 9.6 0 1 1-19.2 0 9.6 9.6 0 1 1 19.2 0ZM9 9a3 3 0 1 1 4.6 2.5Q12 12.4 12 14M12 17h.01',
home:'M4 11a8 8 0 1 1 2 7M4 4v7h7',full:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
pin:'M12 22Q4 14 4 10a8 8 0 0 1 16 0Q20 14 12 22ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
down:'M6 9l6 6 6-6',close:'M6 6l12 12m0-12L6 18',mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM5 10h14m-7-7v7',
wheel:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM12 6v5',
plus:'M5 12h14M12 5v14',minus:'M5 12h14',top:'M4 4h16v16H4ZM4 10h8m0-6v11h8',
expand:'M5 14v5h5m4-14h5v5M5 19L19 5'}
document.querySelectorAll('[data-icon]').forEach(el=>{
 el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[el.dataset.icon]+'"/></svg>')
 if(el.title)el.setAttribute('aria-label',el.title)
})
function close(){for (let id of ['panel','guide','dest'])$(id).hidden=true}
function send(command){t.command=command;canvas.focus({preventScroll:true})}
for(const id of ['home','overview','walk','north','top','zoomIn','zoomOut'])$(id).onclick=()=>{close();send(id)}
for(const [id,menu] of [['tune','panel'],['help','guide'],['place','dest']]){
 $(id).onclick=()=>{let show=$(menu).hidden;close();$(menu).hidden=!show}
 if(menu!=='dest')$(menu).querySelector('button').onclick=close
}
canvas.addEventListener('pointerdown',()=>{close();$('mapbox').classList.remove('open')})
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){$('full').hidden=true}}
if(!document.fullscreenEnabled)$('full').hidden=true
$('grow').onclick=()=>$('mapbox').classList.toggle('open')
$('mini').onclick=e=>{
 let r=$('mini').getBoundingClientRect();t.x=(e.clientX-r.left)/r.width;t.z=(e.clientY-r.top)/r.height;send('jump');close()
}
const points=window.routePlaces
const tags=[],pinLayer=$('pins')
let tagsOn=true,lastPin=''
function spot(i){
 const [name,x,z,a,p]=points[i]
 Object.assign(t,{x:x/1541,z:z/1069,angle:a,pitch:p})
 send('spot');close();$('mapbox').classList.remove('open')
}
for(let i of [7,0,1,2,3,4,5,6]){
 let name=points[i][0],button=document.createElement('button')
 const badge=i===7?'◆':String(i+1)
 button.innerHTML='<b>'+badge+'</b>';button.append(document.createTextNode(name))
 button.onclick=()=>spot(i)
 $('dest').appendChild(button)
 const p=document.createElement('div')
 p.className='pin'+(i===7?' mainpin':'')
 p.innerHTML='<i></i><em></em><button><b>'+badge+'</b></button>';p.lastElementChild.append(document.createTextNode(name))
 p.firstElementChild.nextElementSibling.nextElementSibling.onclick=()=>spot(i)
 pinLayer.append(p);tags[i]=p
}
$('lights').onclick=()=>{
 t.dusk=t.dusk?0:1
 $('lights').setAttribute('aria-pressed',!!t.dusk)
 $('lights').title=t.dusk?'Switch to daylight':'Switch to dusk'
 canvas.focus()
}
$('labels').onclick=()=>{
 tagsOn=!tagsOn;pinLayer.hidden=!tagsOn
 $('labels').setAttribute('aria-pressed',tagsOn)
 canvas.focus()
}
function renderPins(){
 const W=innerWidth,H=innerHeight,s=t.pins,walk=t.mode===1
 const key=[s,W,H,tagsOn,walk,$('dest').hidden,$('mapbox').className].join(';')
 if(!s||!tagsOn||key===lastPin)return
 lastPin=key
 const data=s.split('|').map(e=>e.split(',').map(Number))
 let busy=[]
 for(let key of ['places','mapview','mapbox','tools','hud']){
  const el=$(key),r=el.getBoundingClientRect()
  if(r.width)busy.push([r.left-3,r.top-3,r.right+3,r.bottom+3])
 }
 const mini=W<=720
 let minY=mini?112:W<=880?66:75
 for(let i of [7,0,4,5,6,1,2,3]){
  const [u,v,d]=data[i],node=tags[i]
  const x=Math.round(W*u),y=Math.round(H*v)
  node.style.display='none'
  if(d<0||u<.005||u>.995||v<0||v>.996||walk&&(d>(i===7?150:82)||d<5))continue
  if(i===7&&walk&&d<62)continue
  if(!walk&&t.alt<80&&i!==7&&d>140)continue
  node.style.display='block'
  const b=node.lastElementChild,stick=node.children[1]
  const w=b.offsetWidth,h=b.offsetHeight
  let fits=false
  const preferred=t.alt>425&&W>720?[[[.55,-19],[.52,27]],[[-.61,-29],[-.53,0]],[[-.56,27],[.45,28]],[[.61,-25],[.56,13]],[[-.60,-20],[-.63,13]],[[.63,-22]],[[.64,-37],[-.59,-31]],[[.65,-18],[.445,-31]]][i]:[]
  for(const [side,dy]of [...preferred,[0,-25],[-.5,-28],[.5,-28],[0,-61],[0,44],[-.65,-64],[.65,-64],[-.57,51],[.57,51],[0,86],[0,-98]]){
    const l=Math.min(W-w-9,Math.max(9,Math.round(x+w*side-w/2))),top=y+dy-h/2
    if(top<minY||top+h>H-26||busy.some(([a,b,c,d])=>a<l+w+5&&l<c+5&&b<top+h+4&&top<d+4))continue
    if(Math.abs(l+w*.5-x)>w*.88)continue
    busy.push([l,top,l+w,top+h])
    node.style.transform='translate('+x+'px,'+y+'px)'
    b.style.transform='translate('+(l-x)+'px,'+(top-y)+'px)'
    let dx=Math.max(l+13,Math.min(l+w-13,x))-x
    stick.style.width=Math.hypot(dx,dy)+'px'
    stick.style.transform='rotate('+Math.atan2(dy,dx)+'rad)'
    fits=true;break
  }
  if(!fits)node.style.display='none'
 }
}
$('lens').oninput=e=>{t.lens=Number(e.target.value);$('lensValue').textContent=t.lens+'°';t.command='fov'}
$('lens').onchange=()=>canvas.focus()
$('quality').onchange=e=>{t.scale=Number(e.target.value);send('scale')}
let last=''
function show(){
 renderPins()
 const cur=[t.mode,t.u,t.v,t.fov,t.yaw].join(',')
 if(last!==cur){
  const fps=t.mode===1
  const px=t.u*1541,py=t.v*1069
  let closest=-1,best=27
  if(fps)for(let i=0;i<points.length;i++){
    const dist=Math.hypot(px-points[i][1],py-points[i][2])
    if(dist<best){closest=i;best=dist}
  }
  $('placeName').textContent=closest<0?'Places':points[closest][0]
  $('walk').classList.toggle('selected',fps);$('overview').classList.toggle('selected',!fps)
  $('walk').setAttribute('aria-pressed',fps);$('overview').setAttribute('aria-pressed',!fps)
  $('drag').textContent=fps?'Drag to look':'Drag to orbit';$('wheel').textContent=fps?'Scroll to step':'Scroll to zoom'
  $('zooms').hidden=fps
  $('marker').style.cssText='left:'+100*t.u+'%;top:'+100*t.v+'%;transform:translate(-50%,-50%) rotate('+t.yaw+'rad)'
  $('needle').style.transform='rotate('+(-t.yaw)+'rad)'
  if(t.command!=='fov'&&document.activeElement!==$('lens')){$('lens').value=t.fov;$('lensValue').textContent=Math.round(t.fov)+'°'}
  last=cur
 }
 requestAnimationFrame(show)
}
show()
window.addEventListener('keydown',e=>{
 if(e.code==='KeyH'&&!e.repeat)$('controls').hidden=!$('controls').hidden
 if(e.key==='Escape'){close();$('mapbox').classList.remove('open')}
 if(e.code==='KeyT'&&t.mode===1){send('top')}
})
$('mapview').onclick=()=>{close();send('top')};
const joy=$('joystick'),knob=joy.firstElementChild
function shift(e){const r=joy.getBoundingClientRect();let x=e.clientX-r.left-50,y=e.clientY-r.top-50,s=Math.max(33,Math.hypot(x,y));t.sx=x/s;t.sz=y/s;knob.style.transform='translate('+t.sx*30+'px,'+t.sz*30+'px)'}
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);shift(e)}
joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))shift(e)}
joy.onlostpointercapture=()=>{t.sx=0;t.sz=0;knob.style.transform=''}
let previous
for(let type of ['touchstart','touchmove','touchend','touchcancel'])canvas.addEventListener(type,e=>{
 e.preventDefault();e.stopImmediatePropagation()
 const p=Array.from(e.touches).filter(u=>u.target===canvas).map(u=>[u.clientX,u.clientY])
 if(type==='touchmove'&&p.length===previous?.length){
 if(p.length===1){t.turnx+=(p[0][0]-previous[0][0])*(t.mode?1:-1);t.turny+=(p[0][1]-previous[0][1])*(t.mode?1:-1)}
 if(p.length===2){const d=q=>Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]);t.zoom+=(d(p)-d(previous))*.032}}
 previous=p
},{capture:true,passive:false})
})()

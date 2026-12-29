import {shapes, analyze, quizResult} from './shape.js';
const $=id=>document.getElementById(id), el=selector=>document.querySelector(selector);
const frames=[
 {id:'rectangle',name:'Rectangle',desc:'Tegas & modern',w:2.35},
 {id:'round',name:'Round',desc:'Lembut & klasik',w:2.27},
 {id:'cat',name:'Cat-eye',desc:'Ekspresif & elegan',w:2.4},
 {id:'square',name:'Square',desc:'Bold & terstruktur',w:2.36},
 {id:'aviator',name:'Aviator',desc:'Ikonik & santai',w:2.35},
 {id:'wayfarer',name:'Wayfarer',desc:'Timeless & kasual',w:2.39},
 {id:'oval',name:'Oval',desc:'Ringan & seimbang',w:2.3},
 {id:'browline',name:'Browline',desc:'Retro & berkarakter',w:2.36},
 {id:'geo',name:'Geometric',desc:'Unik & kontemporer',w:2.33}
];
const colors=[['Hitam','#242722'],['Cokelat','#80533c'],['Champagne','#b58e5d'],['Rose','#af777b'],['Hijau','#456452'],['Abu transparan','#83908c']];
let detectorMode='',cameraSession=0,cameraBusy=false,pic=null,points=null,result=null,resultKey=null,selected=null,color=colors[0],showPoints=true,filter='all',manual=null,stream=null,media=null,token=0,fit={x:0,y:0,w:1,h:1},toastTimer,installPrompt;
let favorites=[];try{favorites=JSON.parse(localStorage.getItem('framefit-favorites'))||[]}catch{}
const stage=$('stage'), canvas=$('photo'), ctx=canvas.getContext('2d');
const pointNames=['Tengah atas dahi','Ujung dagu','Sisi dahi kiri','Sisi dahi kanan','Sisi pipi kiri','Sisi pipi kanan','Sudut rahang kiri','Sudut rahang kanan','Pusat mata kiri','Pusat mata kanan'];
const hints=['Tepat di garis atas dahi yang terlihat, bukan di rambut.','Klik titik paling bawah dagu.','Klik tepi dahi kiri pada foto, di atas alis.','Klik tepi dahi kanan pada ketinggian yang mirip.','Klik titik terlebar pipi kiri.','Klik titik terlebar pipi kanan.','Klik sudut rahang kiri, di bawah pipi.','Klik sudut rahang kanan, di bawah pipi.','Klik di tengah pupil sebelah kiri foto.','Klik di tengah pupil sebelah kanan foto.'];
function toggle(id,visible){$(id).hidden=!visible}
function toast(msg){$('toast').textContent=msg;toggle('toast',true);clearTimeout(toastTimer);toastTimer=setTimeout(()=>toggle('toast',false),3500)}
function resultView(view){['result-empty','loading','result-error','result-data','quiz'].forEach(id=>toggle(id,id===view))}
function steps(n){for(let i=1;i<=3;i++){const item=$('s'+i);item.classList.toggle('current',i===n);item.classList.toggle('done',i<n)}}
function setPhotoStatus(txt,good=false){$('photo-status').textContent=txt;$('photo-status').classList.toggle('good',good)}
function setTab(tab){
 const view=tab==='frames'?'studio':tab;
 document.querySelectorAll('.view').forEach(v=>v.classList.toggle('hidden-view',v.id!==view));
 document.querySelectorAll('.nav-btn').forEach(v=>{const active=v.dataset.tab===tab;v.classList.toggle('active',active);if(active)v.setAttribute('aria-current','page');else v.removeAttribute('aria-current')});
 if(tab==='favorites')renderFavorites();
 if(view==='studio')requestAnimationFrame(draw);
 if(tab!=='studio'&&(stream||cameraBusy||$('camera').disabled))stopCamera();
 if(tab==='frames')requestAnimationFrame(()=>$('frames').scrollIntoView({behavior:'smooth',block:'start'}));else window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('.nav-btn').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));el('.brand').onclick=e=>{e.preventDefault();setTab('studio')};$('go-studio').onclick=()=>setTab('frames');$('see-frames').onclick=()=>{filter='recommended';renderFrames();setTab('frames')};
function shapePath(ctx,key,x,y,w,h){
 ctx.save();ctx.translate(x,y);ctx.scale(w/100,h/120);ctx.beginPath();
 const paths={oval:[['M',50,2],['C',16,0,6,29,9,58],['C',12,90,28,117,50,118],['C',72,117,88,90,91,58],['C',94,29,84,0,50,2]],round:[['M',50,10],['C',15,10,4,37,5,64],['C',6,94,26,112,50,112],['C',74,112,94,94,95,64],['C',96,37,85,10,50,10]],square:[['M',18,10],['Q',50,3,82,10],['Q',94,24,92,59],['L',87,92],['Q',80,110,50,115],['Q',20,110,13,92],['L',8,59],['Q',6,24,18,10]],heart:[['M',50,7],['C',28,-1,7,10,6,37],['C',4,63,28,100,50,119],['C',72,100,96,63,94,37],['C',93,10,72,-1,50,7]],diamond:[['M',50,3],['Q',72,5,79,29],['L',96,59],['Q',87,76,50,119],['Q',13,76,4,59],['L',21,29],['Q',28,5,50,3]],oblong:[['M',50,1],['C',20,1,14,18,14,54],['L',17,95],['Q',25,119,50,119],['Q',75,119,83,95],['L',86,54],['C',86,18,80,1,50,1]],triangle:[['M',50,4],['Q',23,4,20,31],['L',7,85],['Q',4,103,50,119],['Q',96,103,93,85],['L',80,31],['Q',77,4,50,4]]};
 for(const [type,...a] of paths[key]||paths.oval){if(type==='M')ctx.moveTo(...a);if(type==='L')ctx.lineTo(...a);if(type==='Q')ctx.quadraticCurveTo(...a);if(type==='C')ctx.bezierCurveTo(...a)}ctx.closePath();ctx.fillStyle='#dcecd7';ctx.fill();ctx.strokeStyle='#4f8166';ctx.lineWidth=2.5;ctx.stroke();
 ctx.beginPath();ctx.moveTo(19,52);ctx.lineTo(81,52);ctx.moveTo(50,12);ctx.lineTo(50,107);ctx.setLineDash([3,4]);ctx.strokeStyle='#8fb29a';ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);ctx.restore();
}
function shapeCanvas(key){const c=document.createElement('canvas');c.width=150;c.height=170;shapePath(c.getContext('2d'),key,25,15,100,140);return c}
function lensPath(c,type){
 c.beginPath();
 switch(type){case 'round':c.ellipse(0,0,37,36,0,0,Math.PI*2);break;
 case 'oval':c.ellipse(0,0,39,27,0,0,Math.PI*2);break;
 case 'rectangle':c.roundRect(-42,-25,84,50,10);break;
 case 'square':c.roundRect(-40,-32,80,64,13);break;
 case 'cat':c.moveTo(-43,-31);c.quadraticCurveTo(-13,-15,33,-24);c.quadraticCurveTo(47,-20,39,10);c.quadraticCurveTo(29,33,-9,32);c.quadraticCurveTo(-34,30,-43,-31);break;
 case 'aviator':c.moveTo(-40,-24);c.quadraticCurveTo(0,-36,39,-24);c.quadraticCurveTo(44,-6,22,29);c.quadraticCurveTo(2,48,-22,25);c.quadraticCurveTo(-43,5,-40,-24);break;
 case 'wayfarer':c.moveTo(-43,-29);c.quadraticCurveTo(-5,-35,39,-24);c.quadraticCurveTo(44,-4,29,24);c.quadraticCurveTo(0,34,-27,25);c.quadraticCurveTo(-42,7,-43,-29);break;
 case 'browline':c.moveTo(-42,-26);c.quadraticCurveTo(0,-33,39,-24);c.lineTo(38,4);c.quadraticCurveTo(32,31,0,31);c.quadraticCurveTo(-34,30,-42,-26);break;
 default:c.moveTo(-35,-30);c.lineTo(27,-30);c.lineTo(42,-11);c.lineTo(32,24);c.lineTo(0,34);c.lineTo(-30,22);c.lineTo(-42,-10);break;}
 c.closePath();
}
function drawOutlineGlasses(c,type,col,cx,cy,width,angle=0,overlay=false){
 c.save();c.translate(cx,cy);c.rotate(angle);c.scale(width/193,width/193);c.lineJoin='round';c.lineCap='round';c.strokeStyle=col;c.lineWidth=type==='aviator'||type==='oval'?3.5:5.8;
 const thin=type==='aviator'||type==='oval';if(type==='browline')c.lineWidth=2.8;
 c.beginPath();c.moveTo(-9,-5);c.quadraticCurveTo(0,-13,9,-5);c.stroke();
 if(type==='aviator'){c.beginPath();c.moveTo(-12,-26);c.lineTo(12,-26);c.stroke()}
 for(const side of [-1,1]){
  c.save();c.translate(side*48,0);if(side===1)c.scale(-1,1);lensPath(c,type);
  c.fillStyle=overlay?'rgba(190,214,220,.075)':'rgba(255,255,255,.33)';c.fill();c.stroke();
  c.beginPath();c.moveTo(-40,-18);c.lineTo(-47,-16);c.stroke();
  if(type==='browline'){c.lineWidth=8;c.beginPath();c.moveTo(-41,-26);c.quadraticCurveTo(0,-34,38,-24);c.stroke()}
  if(!overlay){c.strokeStyle='#ffffff99';c.lineWidth=2;c.beginPath();c.moveTo(-21,-10);c.lineTo(-8,-22);c.stroke()}
  c.restore();
 }
 c.restore();
}
// Product-photo assets: one transparent contact sheet, cropped in memory.
// The same original eyewear image is used for the catalogue and photo try-on.
const photoFrames=new Map();
const photoColors=new Map();
const tryOnFrames=new Map();
const photoAtlas=new Image();
function initPhotoFrames(){
  const sw=photoAtlas.naturalWidth,sh=photoAtlas.naturalHeight;
  if(!sw||!sh)return;
  const source=document.createElement('canvas');source.width=sw;source.height=sh;
  const g=source.getContext('2d',{willReadFrequently:true});
  g.drawImage(photoAtlas,0,0);
  for(let n=0;n<frames.length;n++){
    const id=frames[n].id,row=Math.floor(n/3),col=n%3;
    const x=Math.floor(sw*col/3),y=Math.floor(sh*row/3),w=Math.floor(sw*(col+1)/3)-x,h=Math.floor(sh*(row+1)/3)-y;
    const raw=g.getImageData(x,y,w,h),pixels=raw.data;
    let left=w,top=h,right=-1,bottom=-1;
    for(let py=0;py<h;py++)for(let px=0;px<w;px++){
      if(pixels[(py*w+px)*4+3]>42){left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py)}
    }
    if(right<=left||bottom<=top)continue;
    const pad=3;
    left=Math.max(0,left-pad);top=Math.max(0,top-pad);right=Math.min(w-1,right+pad);bottom=Math.min(h-1,bottom+pad);
    const frame=document.createElement('canvas');frame.width=right-left+1;frame.height=bottom-top+1;
    frame.getContext('2d').drawImage(source,x+left,y+top,frame.width,frame.height,0,0,frame.width,frame.height);
    photoFrames.set(id,frame);
    tryOnFrames.set(id,frontOnly(frame,id));
  }
  renderFrames();renderFavorites();draw();
}
// For virtual fitting, exclude the folded-back temple ends seen through the
// lenses in the catalogue photo. Keep the front rim, bridge, and nose pads.
const lensInteriors={
 rectangle:[[.06,.25],[.10,.14],[.37,.14],[.45,.29],[.405,.81],[.32,.89],[.13,.88],[.075,.70]],
 round:[[.08,.46],[.11,.25],[.18,.105],[.29,.105],[.38,.23],[.43,.47],[.41,.68],[.34,.85],[.22,.89],[.12,.75]],
 cat:[[.075,.21],[.19,.22],[.29,.36],[.43,.39],[.39,.70],[.31,.88],[.21,.90],[.13,.77],[.086,.53]],
 square:[[.073,.24],[.13,.16],[.39,.16],[.44,.30],[.40,.78],[.35,.86],[.14,.86],[.08,.70]],
 aviator:[[.065,.32],[.14,.19],[.35,.18],[.44,.34],[.38,.68],[.29,.89],[.21,.90],[.12,.72]],
 wayfarer:[[.075,.24],[.14,.16],[.39,.16],[.44,.30],[.39,.76],[.32,.86],[.14,.84],[.09,.68]],
 oval:[[.07,.50],[.13,.25],[.23,.12],[.34,.16],[.43,.38],[.43,.58],[.34,.84],[.23,.89],[.13,.75]],
 browline:[[.085,.28],[.15,.23],[.39,.23],[.43,.36],[.39,.77],[.31,.87],[.16,.85],[.095,.65]],
 geo:[[.08,.40],[.17,.15],[.32,.14],[.43,.37],[.41,.69],[.33,.85],[.19,.85],[.10,.70]]
};
function frontOnly(base,id){
  const out=document.createElement('canvas');out.width=base.width;out.height=base.height;
  const g=out.getContext('2d');g.drawImage(base,0,0);
  const points=lensInteriors[id];if(!points)return out;
  g.globalCompositeOperation='destination-out';
  for(const side of [0,1]){
    g.beginPath();
    points.forEach(([x,y],i)=>{const px=(side?1-x:x)*out.width,py=y*out.height;i?g.lineTo(px,py):g.moveTo(px,py)});
    g.closePath();g.fill();
  }
  g.globalCompositeOperation='source-over';return out;
}
function coloredPhoto(type,col,overlay){
  const base=(overlay?tryOnFrames:photoFrames).get(type);if(!base)return null;
  if(col==='#242722')return base;
  const key=type+col+String(overlay);if(photoColors.has(key))return photoColors.get(key);
  const output=document.createElement('canvas');output.width=base.width;output.height=base.height;
  const gc=output.getContext('2d',{willReadFrequently:true});gc.drawImage(base,0,0);
  const im=gc.getImageData(0,0,output.width,output.height),a=im.data;
  const target=[parseInt(col.slice(1,3),16),parseInt(col.slice(3,5),16),parseInt(col.slice(5,7),16)];
  for(let i=0;i<a.length;i+=4){
    if(a[i+3]===0)continue;
    const luminance=(a[i]*.2126+a[i+1]*.7152+a[i+2]*.0722)/255;
    const shade=Math.min(1,luminance/.22),light=Math.max(0,(luminance-.22)/.78);
    for(let j=0;j<3;j++)a[i+j]=Math.round((target[j]*shade)*(1-light)+255*light);
  }
  gc.putImageData(im,0,0);photoColors.set(key,output);return output;
}
const eyeHeight={rectangle:.50,round:.48,cat:.47,square:.48,aviator:.40,wayfarer:.47,oval:.49,browline:.46,geo:.49};
function drawGlasses(c,type,col,cx,cy,width,angle=0,overlay=false){
  const img=coloredPhoto(type,col,overlay);
  if(!img)return drawOutlineGlasses(c,type,col,cx,cy,width,angle,overlay);
  let w=width,h=w*img.height/img.width;
  if(!overlay&&h>144){w*=144/h;h=144}
  c.save();c.translate(cx,cy);c.rotate(angle);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  if(!overlay){c.shadowColor='rgba(19,35,27,.15)';c.shadowBlur=7;c.shadowOffsetY=4}
  c.drawImage(img,-w/2,-h*(overlay?(eyeHeight[type]||.5):.5),w,h);
  c.restore();
}
photoAtlas.onload=initPhotoFrames;
photoAtlas.src='./frame-photos.png';

function card(frame,favView=false){
 let item=document.createElement('article');item.className='frame-card'+(selected===frame.id?' active':'');
 const rec=resultKey&&shapes[resultKey].frames.includes(frame.id);
 item.innerHTML='<button class="frame-select" aria-label="Coba frame '+frame.name+'"><div class="frame-art"><canvas width="400" height="180"></canvas></div><div class="frame-info"><h3>'+frame.name+'</h3><p>'+frame.desc+'</p></div></button><button class="heart" aria-label="Favorit '+frame.name+'"></button>';
 if(rec){const b=document.createElement('span');b.className='recommend-tag';b.textContent='COCOK DICOBA';item.append(b)}
 const heart=item.querySelector('.heart');let saved=favorites.includes(frame.id);heart.classList.toggle('saved',saved);heart.textContent=saved?'♥':'♡';heart.setAttribute('aria-pressed',String(saved));
 drawGlasses(item.querySelector('canvas').getContext('2d'),frame.id,color[1],200,92,310);
 heart.onclick=()=>{if(favorites.includes(frame.id))favorites=favorites.filter(i=>i!==frame.id);else favorites.push(frame.id);try{localStorage.setItem('framefit-favorites',JSON.stringify(favorites))}catch{}renderFrames();renderFavorites();toast(favorites.includes(frame.id)?'Frame disimpan ke favorit.':'Frame dihapus dari favorit.')};
 item.querySelector('.frame-select').onclick=()=>{if(favView)setTab('studio');chooseFrame(frame.id)};
 return item
}
function renderColors(){$('colors').replaceChildren();colors.forEach(c=>{const b=document.createElement('button');b.className='swatch'+(color[0]===c[0]?' chosen':'');b.style.background=c[1];b.title=c[0];b.setAttribute('aria-label',c[0]);b.setAttribute('aria-pressed',String(color[0]===c[0]));b.onclick=()=>{color=c;renderColors();renderFrames();renderFavorites();draw()};$('colors').append(b)});$('selected-color').textContent=color[0]}
function renderFrames(){let list=filter==='recommended'&&resultKey?frames.filter(f=>shapes[resultKey].frames.includes(f.id)):frames;const grid=$('frame-grid');grid.replaceChildren(...list.map(f=>card(f)));$('all-frames').classList.toggle('selected',filter==='all');$('recommended-frames').classList.toggle('selected',filter==='recommended');$('fav-count').textContent=favorites.length?String(favorites.length):'';$('frame-subtitle').textContent=resultKey?'Coba gaya rekomendasi untuk wajah '+shapes[resultKey].name.toLowerCase()+', atau jelajahi gaya lain.':'Pilih frame untuk melihat bentuk dan warnanya.'}
function renderFavorites(){const l=frames.filter(f=>favorites.includes(f.id));$('favorite-grid').replaceChildren(...l.map(f=>card(f,true)));toggle('no-favorites',!l.length)}
function chooseFrame(id){selected=selected===id?null:id;if(selected&&pic&&result?.eyes){showPoints=false;$('landmarks-toggle').setAttribute('aria-pressed','false');steps(3);toggle('fit-controls',true);toast('Frame '+frames.find(f=>f.id===id).name+' dipilih.');document.querySelectorAll('.nav-btn').forEach(v=>{const active=v.dataset.tab==='studio';v.classList.toggle('active',active);if(active)v.setAttribute('aria-current','page');else v.removeAttribute('aria-current')});stage.scrollIntoView({behavior:'smooth',block:'center'})}else{toggle('fit-controls',false);if(selected)toast(pic?'Selesaikan penandaan titik wajah untuk mencoba frame.':'Scan wajah atau unggah foto untuk mencoba frame.');if(!selected&&resultKey)steps(2)}renderFrames();renderFavorites();draw()}
$('all-frames').onclick=()=>{filter='all';renderFrames()};$('recommended-frames').onclick=()=>{if(!resultKey){toast('Analisis bentuk wajah terlebih dahulu.');return}filter='recommended';renderFrames()};
function prepareCanvas(){const r=stage.getBoundingClientRect();if(!r.width||!r.height)return false;const dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}return true}
function draw(){if(!prepareCanvas()||!pic)return;ctx.clearRect(0,0,canvas.width,canvas.height);const s=Math.min(canvas.width/pic.width,canvas.height/pic.height);fit={x:(canvas.width-pic.width*s)/2,y:(canvas.height-pic.height*s)/2,w:pic.width*s,h:pic.height*s,s};ctx.drawImage(pic,fit.x,fit.y,fit.w,fit.h);
 const pt=p=>({x:fit.x+p.x*s,y:fit.y+p.y*s});
 if(selected&&result?.eyes&&!manual){const frame=frames.find(f=>f.id===selected),eye=pt(result.eyes),factor=Number($('scale').value)/100,vertical=Number($('offset').value)/100*result.eyeDistance*s,horizontal=Number($('horizontal').value)/100*result.eyeDistance*s;drawGlasses(ctx,selected,color[1],eye.x+horizontal,eye.y+vertical,result.eyeDistance*s*frame.w*factor,result.angle,true)}
 const marks=manual?.points||points;
 if(marks&&(showPoints||manual)){
  const mapped=marks.map(pt);ctx.save();
  if(!manual&&mapped.length===10){ctx.beginPath();[0,2,4,6,1,7,5,3,0].forEach((i,n)=>n===0?ctx.moveTo(mapped[i].x,mapped[i].y):ctx.lineTo(mapped[i].x,mapped[i].y));ctx.strokeStyle='#d0ffb9';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([])}
  mapped.forEach((p,i)=>{ctx.beginPath();ctx.arc(p.x,p.y,manual?6:4,0,Math.PI*2);ctx.fillStyle=i>7?'#aee0ff':'#b7f18f';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#173c2e';ctx.stroke();if(manual){ctx.font='bold 12px sans-serif';ctx.fillStyle='#fff';ctx.strokeStyle='#173c2e';ctx.lineWidth=3;ctx.strokeText(String(i+1),p.x+8,p.y-6);ctx.fillText(String(i+1),p.x+8,p.y-6)}});ctx.restore();
 }
}
new ResizeObserver(()=>draw()).observe(stage);
function resetFit(){for(const [id,val] of [['scale',100],['offset',0],['horizontal',0]]){$(id).value=val;$(id+'-value').textContent=id==='scale'?val+'%':String(val)}draw()}
for(const id of ['scale','offset','horizontal'])$(id).oninput=()=>{$(id+'-value').textContent=$(id).value+(id==='scale'?'%':'');draw()};$('reset-fit').onclick=resetFit;
$('landmarks-toggle').onclick=()=>{showPoints=!showPoints;$('landmarks-toggle').setAttribute('aria-pressed',String(showPoints));draw()};
function renderResult(key,details=null,fromQuiz=false){resultKey=key;const sh=shapes[key];resultView('result-data');$('shape-name').textContent=sh.name;$('shape-desc').textContent=sh.desc;$('shape-icon').replaceChildren(shapeCanvas(key));$('why-text').textContent=sh.why;
 const close=$('close-match');close.textContent=details?.alternate?'Bentuk yang juga mendekati: '+shapes[details.alternate].name+'.':fromQuiz?'Estimasi dari jawabanmu, bukan dari pengukuran foto.':details?.tilt>12?'Foto agak miring. Hasil lebih akurat jika wajah lurus.':detectorMode==='cpu'?'Estimasi dari landmark 68 titik; batas atas dahi diperkirakan.':'';close.hidden=!close.textContent;
 $('measurements').replaceChildren();if(details){const labels=['Panjang / lebar pipi','Lebar dahi / pipi','Lebar rahang / pipi'];details.ratios.forEach((v,i)=>{const m=document.createElement('div');m.className='metric';m.innerHTML='<span>'+labels[i]+'</span><b>'+v.toFixed(2)+'×</b><div class="metric-track"><i style="width:'+Math.min(v/(i===0?2:1.2)*100,100)+'%"></i></div>'; $('measurements').append(m)})}
 toggle('adjust',!!pic);toggle('recheck',true);steps(selected&&details?3:2);filter='recommended';renderFrames();if(selected&&details){showPoints=false;toggle('fit-controls',true);$('landmarks-toggle').setAttribute('aria-pressed','false')}draw();
}
function error(title,detail){result=null;resultKey=null;resultView('result-error');$('error-title').textContent=title;$('error-detail').textContent=detail;toggle('manual-start',!!pic);toggle('retry',!!pic);toggle('fit-controls',false);filter='all';renderFrames();steps(1);setPhotoStatus('Perlu dicek');draw()}
function processPoints(p){try{result=analyze(p);points=p;showPoints=true;manual=null;toggle('manual-hint',false);toggle('stage-tools',true);$('landmarks-toggle').setAttribute('aria-pressed','true');setPhotoStatus('Wajah terdeteksi',true);renderResult(result.key,result);if(!selected&&window.matchMedia('(max-width:740px)').matches)requestAnimationFrame(()=>el('.result-panel').scrollIntoView({behavior:'smooth',block:'start'}))}catch(e){error('Periksa titik wajah',e.message)}}
let modelPromise,cpuPromise,webglAvailable;
function supportsGpu(){if(webglAvailable===undefined){try{const c=document.createElement('canvas');const g=c.getContext('webgl2')||c.getContext('webgl');webglAvailable=!!g;g?.getExtension('WEBGL_lose_context')?.loseContext()}catch{webglAvailable=false}}return webglAvailable}
async function model(){if(!modelPromise)modelPromise=(async()=>{const {FaceLandmarker,FilesetResolver}=await import('./vendor/vision_bundle.mjs');const resolver=await FilesetResolver.forVisionTasks(new URL('./vendor/wasm',location.href).href);return FaceLandmarker.createFromOptions(resolver,{baseOptions:{modelAssetPath:new URL('./vendor/face_landmarker.task',location.href).href,delegate:'CPU'},runningMode:'IMAGE',numFaces:2,minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5})})().catch(e=>{modelPromise=null;throw e});return modelPromise}
async function cpuModel(){if(!cpuPromise)cpuPromise=(async()=>{const api=await import('./vendor/face-api/face-api.esm.js');await api.tf.setBackend('cpu');await api.tf.ready();const url=new URL('./vendor/face-api',location.href).href;await Promise.all([api.nets.tinyFaceDetector.loadFromUri(url),api.nets.faceLandmark68TinyNet.loadFromUri(url)]);return api})().catch(e=>{cpuPromise=null;throw e});return cpuPromise}
const avg=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const sorted=(a,b)=>a.x<b.x?[a,b]:[b,a];
async function detectPoints(im){
 if(supportsGpu())try{const m=await model(),detected=m.detect(im);const faces=detected.faceLandmarks||[];if(faces.length!==1)return {count:faces.length};
  const l=faces[0],pnt=i=>({x:l[i].x*im.width,y:l[i].y*im.height});
  return {count:1,mode:'mesh',points:[pnt(10),pnt(152),...sorted(pnt(103),pnt(332)),...sorted(pnt(234),pnt(454)),...sorted(pnt(172),pnt(397)),...sorted(avg(pnt(33),pnt(133)),avg(pnt(362),pnt(263)))]};
 }catch(e){console.warn('Switching to CPU landmark model:',e);webglAvailable=false}
 const api=await cpuModel(),found=await api.detectAllFaces(im,new api.TinyFaceDetectorOptions({inputSize:320,scoreThreshold:.5})).withFaceLandmarks(true);
 if(found.length!==1)return {count:found.length};
 const face=found[0],l=face.landmarks.positions,box=face.detection.box;
 const eyes=sorted(avg(l[36],l[39]),avg(l[42],l[45]));
 const u={x:eyes[1].x-eyes[0].x,y:eyes[1].y-eyes[0].y},d=Math.hypot(u.x,u.y),nx=-u.y/d,ny=u.x/d;
 const center=avg(...eyes),height=Math.max(box.height*.36,(l[8].y-center.y)*.64);
 const top={x:center.x-nx*height,y:center.y-ny*height},foreQty=box.width*.43;
 const fmid={x:center.x-nx*height*.56,y:center.y-ny*height*.56};
 const fl={x:fmid.x-u.x/d*foreQty,y:fmid.y-u.y/d*foreQty},fr={x:fmid.x+u.x/d*foreQty,y:fmid.y+u.y/d*foreQty};
 return {count:1,mode:'cpu',points:[top,l[8],fl,fr,...sorted(l[1],l[15]),...sorted(l[4],l[12]),...eyes]};
}
function validDetection(found,im){if(found.count!==1)return false;const p=found.points;return Math.hypot(p[4].x-p[5].x,p[4].y-p[5].y)>=im.width*.12}
async function autoAnalyze(){
 if(!pic)return;let id=++token;manual=null;toggle('manual-hint',false);toggle('stage-tools',true);points=null;result=null;resultKey=null;toggle('fit-controls',false);resultView('loading');$('loading-title').textContent='Menyiapkan analisis…';$('loading-detail').textContent='Model dimuat di perangkat. Pertama kali mungkin perlu beberapa detik.';setPhotoStatus('Memproses');draw();steps(1);
 try{const detected=await detectPoints(pic);if(id!==token)return;
 if(!detected.count){error('Wajah belum terdeteksi','Gunakan foto dengan satu wajah yang jelas, menghadap ke depan dan pencahayaan cukup. Kamu juga bisa menandai titik secara manual.');return}
 if(detected.count>1){error('Ada lebih dari satu wajah','Silakan pilih foto selfie yang hanya menampilkan satu orang.');return}
 if(!validDetection(detected,pic)){error('Wajah terlalu jauh','Gunakan foto yang lebih dekat agar proporsi wajah dapat diperkirakan.');return}
 detectorMode=detected.mode;processPoints(detected.points);
 }catch(e){if(id!==token)return;console.warn('Landmark model:',e);error('Analisis otomatis belum tersedia','Model tidak berhasil dimuat atau diproses di browser ini. Kamu tetap bisa menandai wajah secara manual.')}
}
async function loadFile(file){if(!file)return;if(!file.type.startsWith('image/')&&!/\.(jpe?g|png|webp|heic|gif)$/i.test(file.name)){toast('Pilih file gambar.');return}stopCamera();let id=++token;const url=URL.createObjectURL(file);
 try{const image=new Image();image.src=url;await image.decode();if(id!==token)return;const max=1500,ratio=Math.min(1,max/Math.max(image.width,image.height));const c=document.createElement('canvas');c.width=Math.round(image.width*ratio);c.height=Math.round(image.height*ratio);c.getContext('2d').drawImage(image,0,0,c.width,c.height);setPicture(c)}
 catch(e){toast('Foto tidak bisa dibuka. Coba JPG, PNG, atau WebP.')}finally{URL.revokeObjectURL(url);$('file').value='';$('camera-file').value=''}}
function setPicture(c,detected=null){pic=c;points=null;result=null;resultKey=null;manual=null;showPoints=true;stage.classList.add('has-photo');toggle('empty-photo',false);toggle('stage-tools',true);toggle('manual-hint',false);$('landmarks-toggle').setAttribute('aria-pressed','true');resetFit();draw();if(detected){detectorMode=detected.mode;processPoints(detected.points)}else autoAnalyze()}
$('upload').onclick=$('newphoto').onclick=()=>$('file').click();$('file').onchange=e=>loadFile(e.target.files[0]);$('camera-file').onchange=e=>loadFile(e.target.files[0]);
function videoFrame(){const v=$('video');if(!v.videoWidth||!v.videoHeight)return null;const ratio=Math.min(1,1000/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');c.width=Math.round(v.videoWidth*ratio);c.height=Math.round(v.videoHeight*ratio);const g=c.getContext('2d');g.translate(c.width,0);g.scale(-1,1);g.drawImage(v,0,0,c.width,c.height);return c}
async function scanCamera(session){if(session!==cameraSession||!stream||cameraBusy)return;let c=videoFrame();if(!c){setTimeout(()=>scanCamera(session),500);return}cameraBusy=true;
 try{const found=await detectPoints(c);if(session!==cameraSession||!stream)return;
 if(validDetection(found,c)){try{const estimate=analyze(found.points);if(estimate.tilt>18){$('scan-message').textContent='Luruskan posisi kepala…'}else{stopCamera();setPicture(c,found);toast('Scan wajah selesai.');return}}catch{$('scan-message').textContent='Posisikan wajah di tengah kamera…'}}
 else $('scan-message').textContent=found.count>1?'Pastikan hanya ada satu wajah.':'Dekatkan wajah dan lihat lurus ke kamera.';
 }catch(e){if(session===cameraSession){$('scan-message').textContent='Scan otomatis tidak tersedia. Ketuk Scan sekarang untuk mencoba.';console.warn(e)}return}
 finally{cameraBusy=false}
 if(session===cameraSession&&stream)setTimeout(()=>scanCamera(session),600)
}
async function startCamera(){if(stream||cameraBusy)return;if(!navigator.mediaDevices?.getUserMedia){toast('Akses kamera tidak tersedia di browser ini.');$('camera-file').click();return}
 try{const session=++cameraSession;$('camera').disabled=true;stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:1280}},audio:false});if(session!==cameraSession){stopCamera();return}$('video').srcObject=stream;toggle('video',true);toggle('camera-controls',true);toggle('scan-overlay',true);toggle('empty-photo',false);toggle('stage-tools',false);toggle('manual-hint',false);$('scan-message').textContent='Menyiapkan pemindai wajah…';await $('video').play();scanCamera(session)}catch(e){stopCamera();toast('Kamera tidak tersedia atau izin ditolak. Aktifkan izin kamera browser atau pakai opsi foto.')}finally{$('camera').disabled=false}}
function stopCamera(){cameraSession++;cameraBusy=false;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}$('video').srcObject=null;toggle('video',false);toggle('camera-controls',false);toggle('scan-overlay',false);toggle('empty-photo',!pic);toggle('stage-tools',!!pic&&!manual)}
$('camera').onclick=$('scan-again').onclick=startCamera;$('cancel-camera').onclick=stopCamera;$('capture').onclick=()=>{const c=videoFrame();if(!c){toast('Tunggu kamera siap.');return}stopCamera();setPicture(c)};
window.addEventListener('pagehide',stopCamera);
function startManual(){if(!pic)return;token++;manual={points:[],previous:points};toggle('manual-hint',true);toggle('stage-tools',false);toggle('fit-controls',false);resultView('loading');$('loading-title').textContent='Penandaan manual';$('loading-detail').textContent='Ikuti petunjuk satu per satu pada area foto.';manualPrompt();draw();stage.scrollIntoView({behavior:'smooth',block:'center'})}
function manualPrompt(){const i=manual.points.length;$('manual-title').textContent=(i+1)+'/10 · '+pointNames[i];$('manual-detail').textContent=hints[i];$('manual-back').disabled=i===0}
canvas.addEventListener('pointerdown',e=>{if(!manual||!pic)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;if(x<fit.x||y<fit.y||x>fit.x+fit.w||y>fit.y+fit.h){toast('Ketuk tepat di dalam foto.');return}manual.points.push({x:(x-fit.x)/fit.s,y:(y-fit.y)/fit.s});if(manual.points.length===10){const p=manual.points;manual=null;toggle('manual-hint',false);toggle('stage-tools',true);detectorMode='manual';processPoints(p)}else{manualPrompt();draw()}});
$('manual-back').onclick=()=>{if(manual?.points.length){manual.points.pop();manualPrompt();draw()}};$('manual-cancel').onclick=()=>{manual=null;toggle('manual-hint',false);toggle('stage-tools',true);if(resultKey)renderResult(resultKey,result,!result);else error('Penandaan dibatalkan','Coba analisis otomatis atau mulai tandai wajah secara manual lagi.');draw()};
$('adjust').onclick=$('manual-start').onclick=startManual;$('retry').onclick=autoAnalyze;$('recheck').onclick=()=>pic?autoAnalyze():openQuiz();
function openQuiz(){resultView('quiz');$('quiz-form').reset();$('quiz').scrollIntoView({behavior:'smooth',block:'start'})}$('quiz-start').onclick=$('quiz-error').onclick=openQuiz;$('quiz-close').onclick=()=>{if(resultKey)renderResult(resultKey,result,!result);else if(pic)error('Analisis belum selesai','Coba analisis foto lagi atau gunakan penandaan manual.');else resultView('result-empty')};
$('quiz-form').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),key=quizResult(fd.get('length'),fd.get('widest'),fd.get('jaw'));renderResult(key,null,true)};
for(const [key,shape] of Object.entries(shapes)){const card=document.createElement('article');card.className='guide-card';const head=document.createElement('div');head.append(shapeCanvas(key));const label=document.createElement('h2');label.textContent=shape.name;head.append(label);card.append(head);const p=document.createElement('p');p.textContent=shape.desc;card.append(p);const b=document.createElement('strong');b.textContent='Coba: '+shape.frames.map(id=>frames.find(f=>f.id===id).name).join(', ');card.append(b);$('guide-grid').append(card)}
if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)toggle('install',false);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;toggle('install',true)});$('install').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;toggle('install',false)}else toast(/iPad|iPhone|iPod/.test(navigator.userAgent)?'Di Safari, ketuk Bagikan lalu Tambahkan ke Layar Utama.':'Buka menu browser, lalu pilih Instal aplikasi atau Tambahkan ke layar utama.')} ;window.addEventListener('appinstalled',()=>toggle('install',false));
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn);
renderColors();renderFrames();renderFavorites();

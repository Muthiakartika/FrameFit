export const shapes={
 oval:{name:'Oval',desc:'Wajah sedikit lebih panjang dari lebarnya, dengan garis rahang yang lembut.',why:'Proporsi oval relatif seimbang. Frame persegi, wayfarer, atau cat-eye dapat memberi definisi tanpa mengubah keseimbangan wajah.',frames:['square','wayfarer','cat','rectangle'],target:[1.39,.88,.68]},
 round:{name:'Bulat',desc:'Panjang dan lebar wajah cenderung serupa, dengan rahang membulat.',why:'Coba garis frame lebih tegas seperti persegi dan persegi panjang untuk memberi kontras lembut pada wajah.',frames:['rectangle','square','wayfarer','geo'],target:[1.13,.87,.72]},
 square:{name:'Persegi',desc:'Lebar dahi dan rahang relatif mirip, dengan sudut rahang yang lebih jelas.',why:'Frame bulat, oval, dan aviator menawarkan kontras terhadap garis rahang yang tegas.',frames:['round','oval','aviator'],target:[1.2,.93,.87]},
 heart:{name:'Hati',desc:'Dahi relatif lebih lebar, dengan rahang yang menyempit ke arah dagu.',why:'Frame oval, bulat, atau aviator dengan garis bawah yang lembut dapat menyeimbangkan dahi dan dagu.',frames:['oval','round','aviator','cat'],target:[1.36,1.01,.58]},
 diamond:{name:'Diamond',desc:'Tulang pipi menjadi bagian terlebar, dengan dahi dan rahang lebih sempit.',why:'Cat-eye, browline, dan oval dapat menarik perhatian ke bagian mata dan menyeimbangkan area pipi.',frames:['cat','oval','browline'],target:[1.37,.75,.59]},
 oblong:{name:'Oblong',desc:'Wajah tampak lebih panjang dengan lebar dahi hingga rahang yang relatif konsisten.',why:'Coba frame lebih tinggi, seperti persegi, aviator, atau wayfarer, untuk memberi variasi pada proporsi vertikal.',frames:['square','aviator','wayfarer','round'],target:[1.66,.91,.75]},
 triangle:{name:'Segitiga',desc:'Rahang cenderung lebih lebar daripada dahi.',why:'Frame cat-eye, browline, dan wayfarer dengan bagian atas yang tegas bisa memberi keseimbangan visual.',frames:['cat','browline','wayfarer'],target:[1.38,.77,.94]}
};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
export function analyze(p){
 if(!p||p.length!==10||p.some(v=>!Number.isFinite(v.x)||!Number.isFinite(v.y))) throw Error('Titik wajah belum lengkap.');
 const [top,chin,fl,fr,cl,cr,jl,jr,el,er]=p;
 const v={x:er.x-el.x,y:er.y-el.y},ed=distance(el,er);
 if(ed<1)throw Error('Posisi mata belum valid.');
 const u={x:v.x/ed,y:v.y/ed}, n={x:-u.y,y:u.x};
 const cross=(a,b)=>Math.abs((b.x-a.x)*u.x+(b.y-a.y)*u.y);
 const long=Math.abs((chin.x-top.x)*n.x+(chin.y-top.y)*n.y),cheek=cross(cl,cr),forehead=cross(fl,fr),jaw=cross(jl,jr);
 const valid=long>0 && cheek>0 && forehead>0 && jaw>0 && ed/cheek>.22 && ed/cheek<.85 && long/cheek>.65 && long/cheek<2.3;
 if(!valid)throw Error('Titik belum membentuk proporsi wajah yang wajar. Periksa kembali posisi titik.');
 const ratios=[long/cheek,forehead/cheek,jaw/cheek];
 const ranked=Object.entries(shapes).map(([key,s])=>({key,score:Math.hypot((ratios[0]-s.target[0])/.25,(ratios[1]-s.target[1])/.15,(ratios[2]-s.target[2])/.16)})).sort((a,b)=>a.score-b.score);
 return {key:ranked[0].key,alternate:ranked[1].score-ranked[0].score<.45?ranked[1].key:null,ratios,eyes:mid(el,er),angle:Math.atan2(v.y,v.x),eyeDistance:ed,cheek,tilt:Math.abs(Math.atan2(v.y,v.x))*180/Math.PI};
}
export function quizResult(length,widest,jaw){
 if(widest==='jaw')return 'triangle';
 if(widest==='forehead'&&jaw==='pointed')return 'heart';
 if(widest==='cheek'&&jaw==='pointed')return 'diamond';
 if(length==='2')return 'oblong';
 if(length==='0')return jaw==='angular'?'square':'round';
 return jaw==='angular'&&widest==='equal'?'square':'oval';
}

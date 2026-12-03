{
const S=[
 {t:'Torso',s:'Rectángulo con cinco conexiones T',c:[['T','5 × conexión T'],[4,'2 × 4 cm'],[13,'2 × 13 cm'],[11,'1 × 11 cm']]},
 {t:'Hombros, cuello y muslos',s:'Se arman sobre las salidas libres de las T',c:[['e90','2 × codo 90°'],[4,'2 × 4 cm'],[8,'3 × 8 cm'],[14.5,'2 × 14.5 cm']]},
 {t:'Cabeza y manos',s:'Codos al frente, tapones en las manos',c:[['e90','3 × codo 90°'],['red','1 × reducción 1" a ½"'],['tap','2 × tapón'],[4,'1 × 4 cm'],[15,'2 × 15 cm']]},
 {t:'Rodillas',s:'Codo de 90° al frente y codo de 45° al final',c:[['e90','2 × codo 90°'],['e45','2 × codo 45°'],[16,'2 × 16 cm']]},
 {t:'Pantorrillas y tobillos',s:'Tubo inclinado y codo de 90° en el tobillo',c:[['e90','2 × codo 90°'],[8,'2 × 8 cm']]},
 {t:'Plantas de los pies',s:'Tubo corto con tapón',c:[['tap','2 × tapón'],[4,'2 × 4 cm']]},
 {t:'Modelo terminado',s:'Revisa que todo esté firme y bien orientado',c:[['T','5 × T'],['e90','9 × codo 90°'],['e45','2 × codo 45°'],['tap','4 × tapón'],['red','1 × reducción'],[4,'7 × 4 cm'],[8,'5 × 8 cm'],[11,'1 × 11 cm'],[13,'2 × 13 cm'],[14.5,'2 × 14.5 cm'],[15,'2 × 15 cm'],[16,'2 × 16 cm']]}];
const COL={4:['#E1F5EE','#0F6E56','#085041'],8:['#E6F1FB','#185FA5','#0C447C'],11:['#EEEDFE','#534AB7','#3C3489'],13:['#FAECE7','#993C1D','#712B13'],14.5:['#FAEEDA','#854F0B','#633806'],15:['#FBEAF0','#993556','#72243E'],16:['#EAF3DE','#3B6D11','#27500A']};
const fig=document.getElementById('fig'),cv=document.getElementById('cv'),ov=document.getElementById('ov');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});R.setPixelRatio(Math.min(devicePixelRatio,2));
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,1,500);
sc.add(new THREE.HemisphereLight(0xffffff,0x7d7666,0.85));const dl=new THREE.DirectionalLight(0xffffff,0.8);dl.position.set(30,45,60);sc.add(dl);
const rot=new THREE.Group(),G=new THREE.Group();rot.add(G);sc.add(rot);G.position.set(0,6,-8);
const M={pn:new THREE.MeshStandardMaterial({color:0xF2EBDA,roughness:.38}),fn:new THREE.MeshStandardMaterial({color:0xDCCEAE,roughness:.5}),
 po:new THREE.MeshStandardMaterial({color:0xB5BBC4,roughness:.6,transparent:true,opacity:.45,depthWrite:false}),fo:new THREE.MeshStandardMaterial({color:0xA7AEB8,roughness:.6,transparent:true,opacity:.45,depthWrite:false}),
 hn:new THREE.MeshBasicMaterial({color:0x4d473b}),ho:new THREE.MeshBasicMaterial({color:0x8a909a,transparent:true,opacity:.45})};
const V=a=>new THREE.Vector3(a[0],a[1],a[2]||0),add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,(a[2]||0)+(b[2]||0)*k];
const parts=[],labels=[];let st=1,K='',sel=null;M.sel=new THREE.MeshStandardMaterial({color:0xE24B4A,roughness:.45,emissive:0x5a0f0f});
function mesh(geo,kind,s,pos,dir){const m=new THREE.Mesh(geo,M.pn);if(pos)m.position.copy(V(pos));if(dir)m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),V(dir).normalize());G.add(m);parts.push({m,kind,s,k:K});return m;}
function cyl(a,b,r,kind,s,closed=true){const A=V(a),B=V(b);return mesh(new THREE.CylinderGeometry(r,r,A.distanceTo(B),40,1,!closed),kind,s,[(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2],[B.x-A.x,B.y-A.y,B.z-A.z]);}
function hole(p,n,r,s){const m=new THREE.Mesh(new THREE.CircleGeometry(r,40),M.hn);m.position.copy(V(add(p,n,.03)));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),V(n).normalize());G.add(m);parts.push({m,kind:'h',s});}
const RF=1.12,RP=.8;
function fit(c,ports,s,h=2.3){K=h===2?'e45':ports.length===3?'T':'e90';ports.forEach(d=>cyl(c,add(c,d,h),RF,'f',s));mesh(new THREE.SphereGeometry(RF,32,16),'f',s,c);}
function pipe(c,d,L,s,o,k=1.5){K='p'+L;const a=add(c,d,k),b=add(a,d,L);cyl(a,b,RP,'p',s);labels.push({p:add(a,d,L/2),L,s,o});return b;}
function cap(e,d,s){K='tap';cyl(add(e,d,-1.5),add(e,d,.7),RF,'f',s);}
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],nX=[-1,0,0],nY=[0,-1,0];
fit([-7,8],[X,nX,nY],1);fit([0,8],[X,nX,Y],1);fit([7,8],[X,nX,nY],1);fit([-7,-8],[Y,nY,X],1);fit([7,-8],[Y,nY,nX],1);
pipe([-7,8],X,4,1,[-14,-46]);pipe([0,8],X,4,1,[14,-46]);pipe([-7,8],nY,13,1,[-50,0]);pipe([7,8],nY,13,1,[50,0]);pipe([-7,-8],X,11,1,[0,46]);
hole([0,10.3],Y,.66,1);
pipe([0,8],Y,8,2,[-58,-22]);fit([0,19],[nY,Z],3);pipe([0,19],Z,4,3,[50,-34]);
{const e=[0,19,5.5];K='red';cyl(add(e,Z,-.8),add(e,Z,.6),RF,'f',3);mesh(new THREE.CylinderGeometry(1.75,RF,.8,40),'f',3,add(e,Z,1),Z);cyl(add(e,Z,1.4),add(e,Z,3.6),1.75,'f',3);hole(add(e,Z,3.6),Z,1.45,3);}
const r2=Math.SQRT1_2;
[-1,1].forEach(s=>{
 hole([7*s+2.3*s,8],[s,0,0],.66,1);hole([7*s,-10.3],nY,.66,1);
 pipe([7*s,8],[s,0,0],4,2,[8*s,-44]);fit([14*s,8],[[-s,0,0],nY],2);pipe([14*s,8],nY,8,2,[40*s,0]);
 pipe([7*s,-8],nY,14.5,2,[46*s,6]);
 fit([14*s,-3],[Y,Z],3);const fe=pipe([14*s,-3],Z,15,3,[44*s,30]);cap(fe,Z,3);
 fit([7*s,-25.5],[Y,Z],4);pipe([7*s,-25.5],Z,16,4,[46*s,0]);
 const k=[7*s,-25.5,18.7],d=[0,-r2,r2];fit(k,[[0,0,-1],d],4,2);
 const ce=pipe(k,d,8,5,[46*s,4],1.2),an=add(ce,d,1.5),d2=[0,r2,r2];fit(an,[[0,r2,-r2],d2],5);
 const fe2=pipe(an,d2,4,6,[42*s,-26]);cap(fe2,d2,6);
});
let W=1,H=1;
let box=null,zoom=1,panX=0,panY=0,tilt=.22,dist=60;const T0=new THREE.Vector3();
function frameCam(){if(!box)return;const a=W/H,c=box.getCenter(new THREE.Vector3()),z=box.getSize(new THREE.Vector3());const need=Math.max(z.y*1.3+4,z.x*1.55/a,24);dist=(z.z/2+need/0.6306)/zoom;c.x+=panX;c.y+=panY;T0.copy(c);cam.position.set(c.x,c.y,c.z+dist);cam.lookAt(c);cam.updateProjectionMatrix();}
function fitBox(){const y=rot.rotation.y;rot.rotation.y=.5;rot.updateMatrixWorld(true);box=new THREE.Box3();parts.forEach(p=>{if(p.m.visible)box.expandByObject(p.m);});rot.rotation.y=y;frameCam();}
function size(){W=fig.clientWidth;H=fig.clientHeight;R.setSize(W,H,false);cam.aspect=W/H;frameCam();}
const ro=new ResizeObserver(size);ro.observe(fig);size();
function show(){parts.forEach(p=>{p.m.visible=p.s<=st;const old=st<7&&p.s<st;const hit=sel&&p.kind!=='h'&&(st===7||p.s===st)&&(sel==='p'?p.k[0]==='p':p.k===sel);p.m.material=hit?M.sel:p.kind==='p'?(old?M.po:M.pn):p.kind==='f'?(old?M.fo:M.fn):(old?M.ho:M.hn);});
 const S0=S[st-1];document.getElementById('num').textContent=st;document.getElementById('ttl').firstChild.textContent=S0.t;document.getElementById('sub').textContent=S0.s;
 document.getElementById('chips').innerHTML=S0.c.map(([k,t])=>{const key=typeof k==='number'?'p'+k:k,on=sel===key?' on':'';return typeof k==='number'?`<button class="chip${on}" data-k="${key}" style="background:${COL[k][0]};color:${COL[k][2]};border-color:${COL[k][1]}">${t}</button>`:`<button class="chip f${on}" data-k="${key}">${t}</button>`}).join('');
 document.getElementById('dots').innerHTML=S.map((_,i)=>`<i class="${i+1===st?'on':''}" data-i="${i+1}">${i+1}</i>`).join('');
 document.getElementById('prev').disabled=st===1;document.getElementById('next').disabled=st===7;fitBox();}
function go(n){st=Math.max(1,Math.min(7,n));sel=null;zoom=1;panX=panY=0;show();}
document.getElementById('chips').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;sel=sel===b.dataset.k?null:b.dataset.k;const y=rot.rotation.y;show();};
document.getElementById('prev').onclick=()=>go(st-1);document.getElementById('next').onclick=()=>go(st+1);
document.getElementById('dots').onclick=e=>{const i=e.target.dataset.i;if(i)go(+i);};
const WASD={w:'0,1',a:'1,0',s:'0,-1',d:'-1,0'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='ArrowLeft')go(st-1);if(e.key==='ArrowRight')go(st+1);
 const k=WASD[e.key.toLowerCase()];if(k){e.preventDefault();wake();const [x,y]=k.split(',').map(Number);panBy(x*40,y*40);
 const btn=document.querySelector(`.pad [data-p='${k}']`);if(btn){btn.classList.add('act');clearTimeout(btn._t);btn._t=setTimeout(()=>btn.classList.remove('act'),150);}}});
let dx=0,user=0,lastT=0;const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),P=new Map();let prev=null;
function zoomBy(f){zoom=cl(zoom*f,1,6);frameCam();}
function panBy(x,y){const w=0.6306*dist/H;panX-=x*w;panY+=y*w;frameCam();}
function wake(){if(!user){user=1;if(!red)dx+=.32*Math.sin(lastT*.00045);}}
function gest(){const v=[...P.values()];return v.length===2?{x:(v[0].x+v[1].x)/2,y:(v[0].y+v[1].y)/2,d:Math.hypot(v[0].x-v[1].x,v[0].y-v[1].y)}:null;}
fig.addEventListener('pointerdown',e=>{if(e.target.closest('.zb'))return;wake();P.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey});fig.setPointerCapture(e.pointerId);prev=gest();});
fig.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const nx=e.clientX,ny=e.clientY;
 if(P.size===1){if(o.pan)panBy(nx-o.x,ny-o.y);else{dx+=(nx-o.x)*.01;tilt=cl(tilt+(ny-o.y)*.006,-.6,1.3);}o.x=nx;o.y=ny;}
 else{o.x=nx;o.y=ny;const g=gest();if(g&&prev){zoomBy(g.d/prev.d);panBy(g.x-prev.x,g.y-prev.y);}prev=g;}});
const up=e=>{P.delete(e.pointerId);prev=gest();};fig.addEventListener('pointerup',up);fig.addEventListener('pointercancel',up);
fig.addEventListener('contextmenu',e=>e.preventDefault());
fig.addEventListener('wheel',e=>{e.preventDefault();wake();
 if(e.ctrlKey){zoomBy(Math.exp(-cl(e.deltaY,-40,40)*.012));return;}
 const mouse=e.deltaMode!==0||(e.deltaX===0&&Number.isInteger(e.deltaY)&&Math.abs(e.deltaY)>=50);
 if(mouse)zoomBy(e.deltaY<0?1.12:1/1.12);else panBy(-e.deltaX,-e.deltaY);},{passive:false});
document.getElementById('zin').onclick=()=>{wake();zoomBy(1.4);};document.getElementById('zout').onclick=()=>{wake();zoomBy(1/1.4);};
let rep=null;const stopRep=()=>{clearInterval(rep);rep=null;};
document.querySelectorAll('.pad .zb').forEach(b=>{const [x,y]=b.dataset.p.split(',').map(Number);const step=()=>panBy(x*40,y*40);
 b.addEventListener('pointerdown',e=>{e.preventDefault();wake();step();stopRep();rep=setInterval(step,90);});
 ['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,stopRep));
 b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();wake();step();}});});
document.getElementById('zre').onclick=()=>{zoom=1;panX=panY=0;tilt=.22;dx=0;frameCam();};
window.PVC={go,set:(a)=>{window.PVC.fixed=a;}};
function frame(t){lastT=t;const f=window.PVC.fixed;rot.rotation.y=f!=null?f:dx+.5+(red||user?0:.32*Math.sin(t*.00045));rot.rotation.x=f!=null?.22:tilt;
 R.render(sc,cam);rot.updateMatrixWorld();
 let s='<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="context-stroke"/></marker></defs>';
 if(st<7)labels.filter(l=>l.s===st).forEach(l=>{const v=V(l.p).applyMatrix4(G.matrixWorld).project(cam);const px=(v.x+1)/2*W,py=(1-v.y)/2*H;
  const tx=Math.max(34,Math.min(W-34,px+l.o[0])),ty=Math.max(16,Math.min(H-16,py+l.o[1]));const c=COL[l.L];
  const dX=px-tx,dY=py-ty,n=Math.hypot(dX,dY)||1,ux=dX/n,uy=dY/n,sx0=tx+ux*Math.min(30,Math.abs(28/(ux||1e-6))),sy0=ty+uy*Math.min(30,Math.abs(13/(uy||1e-6)));
  if(n>34)s+=`<line x1="${sx0}" y1="${sy0}" x2="${px-ux*4}" y2="${py-uy*4}" stroke="${c[1]}" stroke-width="1.8" marker-end="url(#ah)"/>`;
  s+=`<rect x="${tx-30}" y="${ty-13}" width="60" height="26" rx="13" fill="${c[0]}" stroke="${c[1]}" stroke-width="1"/><text x="${tx}" y="${ty+.5}" text-anchor="middle" dominant-baseline="central" font-family="Barlow,sans-serif" font-size="14" font-weight="600" fill="${c[2]}">${l.L} cm</text>`;});
 ov.innerHTML=s;requestAnimationFrame(frame);}
show();requestAnimationFrame(frame);
}

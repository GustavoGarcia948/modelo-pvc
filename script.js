/* ======================================================================
   Modelo didáctico de CPVC · Instructivo de armado interactivo
   Autor: Gustavo A. García Ramos · Matrícula 22480475
   Instituto Tecnológico de Nuevo León

   Página de una sola pantalla que muestra el armado del modelo en 3D,
   paso por paso, con animación pieza por pieza, medidas de cada tubo y
   una lista de piezas que se iluminan en rojo al tocarlas.

   Archivos: index.html (estructura), style.css (estilos),
             script.js (este código), three.min.js (librería 3D r128).

   Índice del código:
     1. Datos de los pasos           5. Cámara
     2. Escena 3D                    6. Selección y pantalla del paso
     3. Piezas animables             7. Animación de armado
     4. Charolas y modo en pares     8. Controles
   ====================================================================== */
{

// =====================================================================
// 1. DATOS DE LOS PASOS
//    S = lista de pasos. Cada paso tiene: t (título), s (subtítulo) y c (material
//    que se usa en ese paso). En c, un número es la medida de un tubo en cm y un
//    texto es el tipo de conexión: T, e90 (codo 90°), e45 (codo 45°), tap (tapón),
//    red (reducción). El último paso es el "Modelo terminado" con el material total.
//    Para agregar o quitar un paso: edita S y asigna las piezas con PC(...) (sección 4).
// =====================================================================
const S=[
 {t:'Torso y cadera',s:'Rectángulo con cinco conexiones T y la cadera',c:[['T','5 × conexión T'],[4,'2 × 4 cm'],[13,'2 × 13 cm'],[11,'1 × 11 cm'],[14.5,'2 × 14.5 cm']]},
 {t:'Cabeza y brazos',s:'Cuello y cabeza, luego cada brazo hasta la mano',c:[['e90','5 × codo 90°'],['red','1 × reducción 1" a ½"'],['tap','2 × tapón'],[4,'3 × 4 cm'],[8,'3 × 8 cm'],[15,'2 × 15 cm']]},
 {t:'Piernas',s:'Asiento, muslo, rodilla, pantorrilla y pie',c:[['e90','4 × codo 90°'],['e45','2 × codo 45°'],['tap','2 × tapón'],[16,'2 × 16 cm'],[8,'2 × 8 cm'],[4,'2 × 4 cm']]},
 {t:'Modelo terminado',s:'Revisa que todo esté firme y bien orientado',c:[['T','5 × T'],['e90','9 × codo 90°'],['e45','2 × codo 45°'],['tap','4 × tapón'],['red','1 × reducción'],[4,'7 × 4 cm'],[8,'5 × 8 cm'],[11,'1 × 11 cm'],[13,'2 × 13 cm'],[14.5,'2 × 14.5 cm'],[15,'2 × 15 cm'],[16,'2 × 16 cm']]}];
const LAST=S.length;

// Colores de cada medida de tubo: [fondo de la etiqueta, borde/flecha, texto].
const COL={4:['#E1F5EE','#0F6E56','#085041'],8:['#E6F1FB','#185FA5','#0C447C'],11:['#EEEDFE','#534AB7','#3C3489'],13:['#FAECE7','#993C1D','#712B13'],14.5:['#FAEEDA','#854F0B','#633806'],15:['#FBEAF0','#993556','#72243E'],16:['#EAF3DE','#3B6D11','#27500A']};

// =====================================================================
// 2. ESCENA 3D (three.js)
//    fig = recuadro del modelo, cv = lienzo 3D, ov = capa SVG para etiquetas y flechas,
//    capEl = letrero con el nombre de la pieza que va entrando.
// =====================================================================
const fig=document.getElementById('fig'),cv=document.getElementById('cv'),ov=document.getElementById('ov'),capEl=document.getElementById('cap');

// Motor de dibujo, escena, cámara y luces.
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});R.setPixelRatio(Math.min(devicePixelRatio,2));
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,1,500);
sc.add(new THREE.HemisphereLight(0xffffff,0x7d7666,0.85));const dl=new THREE.DirectionalLight(0xffffff,0.8);dl.position.set(30,45,60);sc.add(dl);

// rot gira todo el modelo (arrastre del usuario); G contiene las piezas.
const rot=new THREE.Group(),G=new THREE.Group();rot.add(G);sc.add(rot);G.position.set(0,6,-8);

// Materiales: pn/fn = tubo/conexión del paso actual (color hueso), po/fo = piezas de
// pasos anteriores (gris semitransparente), hn/ho = boca de las conexiones (oscuro),
// sel = rojo para la pieza que el usuario toca en la lista.
const M={pn:new THREE.MeshStandardMaterial({color:0xF2EBDA,roughness:.38}),fn:new THREE.MeshStandardMaterial({color:0xDCCEAE,roughness:.5}),
 po:new THREE.MeshStandardMaterial({color:0xB5BBC4,roughness:.6,transparent:true,opacity:.45,depthWrite:false}),fo:new THREE.MeshStandardMaterial({color:0xA7AEB8,roughness:.6,transparent:true,opacity:.45,depthWrite:false}),
 hn:new THREE.MeshBasicMaterial({color:0x4d473b,side:THREE.DoubleSide}),ho:new THREE.MeshBasicMaterial({color:0x8a909a,transparent:true,opacity:.45})};

// Utilidades: V convierte [x,y,z] en vector; add suma vectores (con escala k).
const V=a=>new THREE.Vector3(a[0],a[1],a[2]||0),add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,(a[2]||0)+(b[2]||0)*k];

// parts = cada malla 3D con su paso (s), tipo (kind: p tubo, f conexión, h boca) y clave (k).
// labels = etiquetas de medida (posición, medida L, paso y desplazamiento en pantalla).
// st = paso actual; K = clave de la pieza que se está creando; sel = tipo seleccionado.
let board=null; // lámina del PDF en curso (ver boardFrame)
const parts=[],labels=[];let st=1,K='',sel=null;M.sel=new THREE.MeshStandardMaterial({color:0xE24B4A,roughness:.45,emissive:0x5a0f0f});

// =====================================================================
// 3. PIEZAS ANIMABLES
//    pcs = lista de piezas en el orden real de armado. Cada pieza es un grupo con su
//    nombre, la dirección por la que se inserta (dir) y su "fantasma" (silueta destino).
//    SUB = grupo del subensamble inferior del torso (se arma abajo y luego sube).
//    Unidades: 1 = 1 cm. Las piezas se dibujan a tamaño real.
// =====================================================================
const pcs=[],SUB=new THREE.Group();G.add(SUB);let curPc=null;const DROP=-11;
const GHM=new THREE.MeshBasicMaterial({color:0xE4EEE8,transparent:true,opacity:.09,depthWrite:false});

// Crea una malla, la registra en parts y la mete en la pieza que se está construyendo.
function mesh(geo,kind,s,pos,dir){const m=new THREE.Mesh(geo,M.pn);if(pos)m.position.copy(V(pos));if(dir)m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),V(dir).normalize());(curPc?curPc.g:G).add(m);const pt={m,kind,s,k:K,pc:curPc};parts.push(pt);if(curPc)curPc.parts.push(pt);return m;}

// Cilindro entre dos puntos a y b (sirve para tubos y para las bocas de las conexiones).
function cyl(a,b,r,kind,s,closed=true){const A=V(a),B=V(b);return mesh(new THREE.CylinderGeometry(r,r,A.distanceTo(B),40,1,!closed),kind,s,[(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2],[B.x-A.x,B.y-A.y,B.z-A.z]);}

// Disco oscuro que simula la boca abierta de una conexión.
function hole(p,n,r,s){const m=new THREE.Mesh(new THREE.CircleGeometry(r,40),M.hn);m.position.copy(V(add(p,n,.03)));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),V(n).normalize());(curPc?curPc.g:G).add(m);const pt={m,kind:'h',s,pc:curPc};parts.push(pt);if(curPc)curPc.parts.push(pt);}

// Radios: RF = conexión (más gruesa), RP = tubo de ½".
const RF=1.12,RP=.8;

// Conexión (T, codo 90° o 45°): una boca por cada dirección en ports + esfera central.
function fit(c,ports,s,h=2.3){K=h===2?'e45':ports.length===3?'T':'e90';ports.forEach(d=>{cyl(c,add(c,d,h),RF,'f',s);hole(add(c,d,h),d,RF*.7,s);});mesh(new THREE.SphereGeometry(RF,32,16),'f',s,c);}

// Tubo de largo L (medida de corte) que sale de la conexión c hacia d.
// k = 1.5 cm: distancia del centro de la conexión al tope donde llega el tubo.
// o = desplazamiento en pantalla (px) de la etiqueta de medida. Devuelve la punta del tubo.
function pipe(c,d,L,s,o,k=1.5){K='p'+L;const a=add(c,d,k),b=add(a,d,L);cyl(a,b,RP,'p',s);hole(a,d.map(v=>-v),RP*.68,s);hole(b,d,RP*.68,s);labels.push({p:add(a,d,L/2),L,s,o,pc:curPc});return b;}

// Tapón colocado en la punta e de un tubo que va en dirección d.
function cap(e,d,s){K='tap';cyl(add(e,d,-1.5),add(e,d,.7),RF,'f',s);}

// PC(nombre, dirección de inserción, paso, función que dibuja, ¿es del subensamble?)
// Registra una pieza animable. El orden en que se llama a PC es el orden de armado.
function PC(name,dir,s,fn,sub){const par=sub?SUB:G,g=new THREE.Group();par.add(g);const pc={g,name,dir,s,parts:[],sub:!!sub};pcs.push(pc);curPc=pc;fn();curPc=null;
 pc.center=new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());G.worldToLocal(pc.center);
 const gh=g.clone();gh.traverse(o=>{if(o.isMesh)o.material=GHM;});gh.visible=false;par.add(gh);pc.gh=gh;return pc;}

// Direcciones: X derecha, Y arriba, Z al frente (hacia quien mira). LADO/LADA = texto del lado.
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],nX=[-1,0,0],nY=[0,-1,0],r2=Math.SQRT1_2,LADO=s=>s<0?'izquierdo':'derecho',LADA=s=>s<0?'izquierda':'derecha';

// ---- PASO 1 · TORSO Y CADERA: T central, tubos de 4 cm, T superiores, tubos de 13 cm, subensamble (cintura) y cadera 14.5 cm ----
PC('T central',Z,1,()=>{fit([0,8],[X,nX,Y],1);hole([0,10.3],Y,.66,1);});
PC('Tubo 4 cm · lado izquierdo',nX,1,()=>pipe([0,8],nX,4,1,[-14,-46]));
PC('T superior izquierda',nX,1,()=>{fit([-7,8],[X,nX,nY],1);hole([-9.3,8],nX,.66,1);});
PC('Tubo 4 cm · lado derecho',X,1,()=>pipe([0,8],X,4,1,[14,-46]));
PC('T superior derecha',X,1,()=>{fit([7,8],[X,nX,nY],1);hole([9.3,8],X,.66,1);});
PC('Tubo 13 cm · izquierdo',nY,1,()=>pipe([-7,8],nY,13,1,[-50,0]));
PC('Tubo 13 cm · derecho',nY,1,()=>pipe([7,8],nY,13,1,[50,0]));
PC('T inferior izquierda',Z,1,()=>{fit([-7,-8],[Y,nY,X],1);hole([-7,-10.3],nY,.66,1);},1);
PC('Tubo 11 cm en la T inferior',X,1,()=>pipe([-7,-8],X,11,1,[0,46]),1);
PC('T inferior derecha al otro extremo',X,1,()=>{fit([7,-8],[Y,nY,nX],1);hole([7,-10.3],nY,.66,1);},1);

// Silueta del subensamble en su lugar final (se ve mientras sube a encajar).
const ghSub=new THREE.Group();G.add(ghSub);pcs.filter(p=>p.sub).forEach(p=>{const c=p.g.clone();c.traverse(o=>{if(o.isMesh)o.material=GHM;});ghSub.add(c);});ghSub.visible=false;

// Movimiento especial: el subensamble completo sube y encaja en los tubos de 13 cm.
// Cadera: tubos de 14.5 cm que bajan de las T inferiores. Se colocan después de encajar el subensamble (after).
[-1,1].forEach(s=>{const pc=PC('Tubo 14.5 cm · cadera '+LADO(s),nY,1,()=>pipe([7*s,-8],nY,14.5,1,[46*s,6]));pc.after=1;});
const SPECIAL={special:1,name:'Encajar el subensamble',s:1};

// ---- PASO 2 · CABEZA Y BRAZOS: cuello, cabeza y cada brazo hasta el tapón de la mano ----
PC('Tubo 8 cm · cuello',Y,2,()=>pipe([0,8],Y,8,2,[-62,-64]));
PC('Codo 90° · cabeza, girado al frente',Y,2,()=>fit([0,19],[nY,Z],2));
PC('Tubo 4 cm · cabeza',Z,2,()=>pipe([0,19],Z,4,2,[50,-34]));
PC('Reducción 1" a ½"',Z,2,()=>{const e=[0,19,5.5];K='red';cyl(add(e,Z,-.8),add(e,Z,.6),RF,'f',2);mesh(new THREE.CylinderGeometry(1.75,RF,.8,40),'f',2,add(e,Z,1),Z);cyl(add(e,Z,1.4),add(e,Z,3.6),1.75,'f',2);hole(add(e,Z,3.6),Z,1.45,2);});
[-1,1].forEach(s=>{let fe;
 PC('Tubo 4 cm · hombro '+LADO(s),[s,0,0],2,()=>pipe([7*s,8],[s,0,0],4,2,[8*s,-44]));
 PC('Codo 90° · hombro '+LADO(s),[s,0,0],2,()=>fit([14*s,8],[[-s,0,0],nY],2));
 PC('Tubo 8 cm · brazo '+LADO(s),nY,2,()=>pipe([14*s,8],nY,8,2,[40*s,0]));
 PC('Codo 90° · mano '+LADA(s)+', al frente',nY,2,()=>fit([14*s,-3],[Y,Z],2));
 PC('Tubo 15 cm · antebrazo '+LADO(s),Z,2,()=>{fe=pipe([14*s,-3],Z,15,2,[44*s,30]);});
 PC('Tapón · mano '+LADA(s),Z,2,()=>cap(fe,Z,2));});

// ---- PASO 3 · PIERNAS (modelo sentado): asiento (codo 90°) → muslo 16 cm → rodilla (codo 45°) → pantorrilla → tobillo → pie ----
[-1,1].forEach(s=>{const k=[7*s,-25.5,18.7],d=[0,-r2,r2],d2=[0,r2,r2];let an,fe2;
 PC('Codo 90° · asiento '+LADO(s)+', al frente',nY,3,()=>fit([7*s,-25.5],[Y,Z],3));
 PC('Tubo 16 cm · muslo '+LADO(s),Z,3,()=>pipe([7*s,-25.5],Z,16,3,[46*s,0]));
 PC('Codo 45° · rodilla '+LADA(s)+', hacia abajo',Z,3,()=>fit(k,[[0,0,-1],d],3,2));
 PC('Tubo 8 cm · pantorrilla '+LADA(s),d,3,()=>{const ce=pipe(k,d,8,3,[50*s,-4],1.2);an=add(ce,d,1.5);});
 PC('Codo 90° · tobillo '+LADO(s),d,3,()=>fit(an,[[0,r2,-r2],d2],3));
 PC('Tubo 4 cm · pie '+LADO(s),d2,3,()=>{fe2=pipe(an,d2,4,3,[14*s,30]);});
 PC('Tapón · dedos del pie '+LADO(s),d2,3,()=>cap(fe2,d2,3));});

// =====================================================================
// 4. CHAROLAS: lugar de donde salen las piezas durante la animación.
//    TRAY (derecha) se usa siempre; TRAYL (izquierda) solo en el modo "En pares".
// =====================================================================
const TRAY=new THREE.Vector3(22,-8,2),tray=new THREE.Group();G.add(tray);tray.position.copy(TRAY).add(new THREE.Vector3(0,-2.2,0));
{const tm=new THREE.MeshStandardMaterial({color:0x3d5a4b,roughness:.8});const b=new THREE.Mesh(new THREE.BoxGeometry(10,.5,8),tm);tray.add(b);
 [[-5,0],[5,0]].forEach(([x])=>{const w=new THREE.Mesh(new THREE.BoxGeometry(.4,1.4,8),tm);w.position.set(x,.6,0);tray.add(w);});
 [[-4],[4]].forEach(([z])=>{const w=new THREE.Mesh(new THREE.BoxGeometry(10,1.4,.4),tm);w.position.set(0,.6,z);tray.add(w);});}

// Charola izquierda (copia de la derecha).
tray.visible=false;const TRAYL=new THREE.Vector3(-22,-8,2),trayL=tray.clone();trayL.position.copy(TRAYL).add(new THREE.Vector3(0,-2.2,0));G.add(trayL);trayL.visible=false;

// Modo "En pares": junta las piezas que se repiten en los dos lados (mismo nombre salvo
// izquierdo/derecho) para que entren al mismo tiempo. sideOf: -1 izquierda, 1 derecha, 0 centro.
const sideOf=p=>/izquierd/.test(p.name)?-1:/derech/.test(p.name)?1:0,baseOf=n=>n.replace(/ (izquierd|derech)[oa]/g,'').replace('· lado','· a cada lado').replace('·,','·').replace(/ ·$/,'');

// Convierte la lista de piezas en los renglones/movimientos que se muestran y se animan.
function toItems(list){const pairs=document.getElementById('mode').value==='par',used=new Set(),out=[];
 list.forEach((p,i)=>{if(used.has(p))return;if(p.special){out.push(p);return;}
  if(pairs&&sideOf(p)){const q=list.slice(i+1).find(q=>!used.has(q)&&!q.special&&q.s===p.s&&sideOf(q)===-sideOf(p)&&baseOf(q.name)===baseOf(p.name));
   if(q){used.add(q);out.push({members:[p,q],name:baseOf(p.name)+' (×2)'});return;}}
  out.push({members:[p],name:p.name});});return out;}

// Piezas de un paso, en orden. En el paso 1 se agrega al final el movimiento del subensamble.
function seqFor(n){const l=pcs.filter(p=>p.s===n&&!p.after);if(n===1){l.push(SPECIAL);l.push(...pcs.filter(p=>p.s===1&&p.after));}return l;}

// =====================================================================
// 5. CÁMARA: encuadre automático, zoom y desplazamiento
// =====================================================================
let W=1,H=1;
const CT=new THREE.Vector3(),LT=new THREE.Vector3(),LC=new THREE.Vector3();let camInit=0;let box=null,zoom=1,panX=0,panY=0,tilt=.22,dist=60;const T0=new THREE.Vector3();

// Calcula a dónde debe ir la cámara para que quepa la caja box (lo visible del paso),
// aplicando zoom y desplazamiento. La cámara se mueve suave hacia ese punto en frame().
function frameCam(){if(board&&board.fix){const f=board.fix,c=V(f.c);dist=(10+f.need/0.6306);CT.set(c.x,c.y,c.z+dist);LT.copy(c);cam.position.copy(CT);LC.copy(LT);cam.lookAt(LC);cam.updateProjectionMatrix();return;}
 if(!box)return;const a=W/H,c=box.getCenter(new THREE.Vector3()),z=box.getSize(new THREE.Vector3());const need=board?Math.max(z.y*1.32+4,z.x*1.45/a,15):Math.max(z.y*1.3+4,z.x*1.55/a,24);dist=(z.z/2+need/0.6306)/zoom;c.x+=panX;c.y+=panY;T0.copy(c);CT.set(c.x,c.y,c.z+dist);LT.copy(c);if(!camInit){cam.position.copy(CT);LC.copy(LT);camInit=1;}cam.lookAt(LC);cam.updateProjectionMatrix();}

// Mide la caja de las piezas visibles (y las charolas si hay animación) y reencuadra.
function fitBox(){const y=rot.rotation.y;rot.rotation.y=.5;rot.updateMatrixWorld(true);box=new THREE.Box3();parts.forEach(p=>{if(p.m.visible&&(!p.pc||p.pc.g.visible)&&(!board||(p.pc&&p.pc.s===board.n)))box.expandByObject(p.m);});if(anim){box.expandByObject(tray.children[0]);if(document.getElementById('mode').value==='par')box.expandByObject(trayL.children[0]);}rot.rotation.y=y;frameCam();}

// Ajusta el lienzo cuando cambia el tamaño de la ventana o del panel.
function size(){W=fig.clientWidth;H=fig.clientHeight;R.setSize(W,H,false);cam.aspect=W/H;frameCam();}
const ro=new ResizeObserver(size);ro.observe(fig);size();

// =====================================================================
// 6. SELECCIÓN EN ROJO Y PANTALLA DEL PASO
//    selP = piezas exactas marcadas (al tocar un renglón de un paso);
//    sel  = tipo marcado (al tocar un renglón del material completo).
// =====================================================================
let selP=null;

// Elige el material de cada malla: rojo si está seleccionada, gris si es de un paso anterior.
function matFor(p){const old=st<LAST&&p.s<st;const hit=p.kind!=='h'&&(selP?selP.includes(p.pc):sel&&(st===LAST||p.s===st)&&(sel==='p'?p.k[0]==='p':p.k===sel));if(lineMode)return hit?LM.sel:p.kind==='p'?(old?LM.po:LM.pn):p.kind==='f'?(old?LM.fo:LM.fn):LM.h;
 return hit?M.sel:p.kind==='p'?(old?M.po:M.pn):p.kind==='f'?(old?M.fo:M.fn):(old?M.ho:M.hn);}

// Dibuja el paso actual: qué piezas se ven, títulos, lista, botones y encuadre.
function show(){parts.forEach(p=>{p.m.visible=p.s<=st;p.m.material=matFor(p);});
 const S0=S[st-1];document.getElementById('num').textContent=st;document.getElementById('ttl').firstChild.textContent=S0.t;document.getElementById('sub').textContent=S0.s;
 renderList();document.getElementById('mstep').textContent=`Paso ${st} de ${LAST}`;document.getElementById('mttl').textContent=S[st-1].t;document.getElementById('mprev').disabled=st===1;document.getElementById('mnext').disabled=st===LAST;
 document.getElementById('dots').innerHTML=S.map((_,i)=>`<i class="${i+1===st?'on':''}" data-i="${i+1}">${i+1}</i>`).join('');
 document.getElementById('prev').disabled=st===1;document.getElementById('next').disabled=st===LAST;fitBox();if(st===1&&box){box.min.y-=6;frameCam();}
 document.getElementById('replay').textContent=st===LAST?'Ver armado completo':'Ver armado otra vez';document.getElementById('mrep').textContent=st===LAST?'↻ Ver armado completo':'↻ Ver armado';
}

// Pastilla de cada renglón: medida con su color para tubos, o tipo para conexiones.
const BADGE={T:'T',e90:'90°',e45:'45°',tap:'Tapón',red:'Red.'};
function badge(k){if(k&&k[0]==='p'){const L=+k.slice(1),c=COL[L];return `<span class="b" style="background:${c[0]};color:${c[2]};border-color:${c[1]}">${L} cm</span>`;}return `<span class="b">${BADGE[k]||'↑'}</span>`;}

// ITEMS = renglones del paso actual (piezas o pares).
let ITEMS=[];

// HTML de un renglón de pieza: número, pastilla y nombre corto.
function rowHTML(it,i,on){const k=it.special?'':it.members[0].parts[0].k;let nm=it.name.includes(' · ')?it.name.split(' · ').slice(1).join(' · '):it.name;if(/^a cada lado/.test(nm))nm=it.name.replace(' · ',' ');return `<li tabindex="0" data-i="${i}" class="${on?'sel':''}"><span class="n">${i+1}</span>${badge(k)}<span class="t">${nm.charAt(0).toUpperCase()+nm.slice(1)}</span></li>`;}

// Nombres para la lista del material completo (último paso).
const NMF={T:'Conexión T',e90:'Codo 90°',e45:'Codo 45°',tap:'Tapón',red:'Reducción 1" a ½"'};

// HTML de un renglón del material completo, con la cantidad a la derecha.
function finalRow(i){const [k,t]=S[LAST-1].c[i],key=typeof k==='number'?'p'+k:k,q=t.split(' × ')[0],nm=typeof k==='number'?`Tubo ${k} cm`:NMF[k];
 return `<li tabindex="0" data-k="${key}" class="${sel===key?'sel':''}"><span class="n">${i+1}</span>${badge(key)}<span class="t">${nm}</span><span class="q">×${q}</span></li>`;}

// bi = renglón que se muestra en el panel cerrado del celular.
let bi=0;

// Muestra en el panel cerrado (celular) un solo renglón: la pieza i.
function setNow(i){const pn=document.getElementById('pnow');if(i==null)i=bi;
 if(st===LAST){pn.innerHTML='<ol class="pl" style="display:flex">'+finalRow(i)+'</ol>';return;}
 const it=ITEMS[i];pn.innerHTML=it?'<ol class="pl" style="display:flex">'+rowHTML(it,i,selP&&it.members&&selP[0]===it.members[0])+'</ol>':'';}

// Marca en rojo la pieza (o el tipo) del renglón i y actualiza la lista.
function selectIdx(i){if(st===LAST){const [k]=S[LAST-1].c[i];sel=typeof k==='number'?'p'+k:k;selP=null;}else{const it=ITEMS[i];sel=null;selP=it&&!it.special?it.members:null;}
 bi=i;parts.forEach(p=>{p.m.material=matFor(p);});renderList();setNow(i);}

// Pasa a la pieza anterior (d=-1) o siguiente (d=1) y la marca en rojo.
function browse(d){const n=st===LAST?S[LAST-1].c.length:ITEMS.length;if(!n)return;selectIdx((bi+d+n)%n);}

// Llena la lista: piezas del paso, o material completo en el último paso.
function renderList(){const pl=document.getElementById('pl');
 if(st===LAST){document.getElementById('ph').textContent='Material completo';ITEMS=[];
  const NM={T:'Conexión T',e90:'Codo 90°',e45:'Codo 45°',tap:'Tapón',red:'Reducción 1" a ½"'};
  pl.innerHTML=S[LAST-1].c.map((_,i)=>finalRow(i)).join('');
  document.getElementById('pcount').textContent=`(${S[LAST-1].c.length})`;setNow(bi);return;}
 document.getElementById('ph').textContent='Piezas de este paso';ITEMS=toItems(seqFor(st));
 pl.innerHTML=ITEMS.map((it,i)=>{const k=it.special?'':it.members[0].parts[0].k;let nm=it.name.includes(' · ')?it.name.split(' · ').slice(1).join(' · '):it.name;if(/^a cada lado/.test(nm))nm=it.name.replace(' · ',' ');
  const on=selP&&it.members&&selP[0]===it.members[0];return `<li tabindex="0" data-i="${i}" class="${on?'sel':''}"><span class="n">${i+1}</span>${badge(k)}<span class="t">${nm.charAt(0).toUpperCase()+nm.slice(1)}</span></li>`;}).join('');
 document.getElementById('pcount').textContent=`(${ITEMS.length})`;setNow(Math.min(bi,Math.max(0,ITEMS.length-1)));}

// Tocar un renglón de la lista: marca/desmarca esa pieza (o tipo) en rojo.
document.getElementById('pl').onclick=e=>{const li=e.target.closest('li');if(!li)return;if(li.dataset.i!==undefined)bi=+li.dataset.i;else bi=[...li.parentNode.children].indexOf(li);
 if(li.dataset.k!==undefined){selP=null;sel=sel===li.dataset.k?null:li.dataset.k;}
 else{const it=ITEMS[+li.dataset.i];if(!it||it.special)return;sel=null;selP=selP&&selP[0]===it.members[0]?null:it.members;}
 parts.forEach(p=>{p.m.material=matFor(p);});renderList();};

// Botones ocultos de respaldo para pasar de pieza (el gesto principal es deslizar).
document.getElementById('pprev').onclick=()=>browse(-1);document.getElementById('pnext').onclick=()=>browse(1);
// Renglón deslizable (celular). Un mismo dedo puede hacer dos cosas, así que se separan:
//  - TOQUE: el dedo casi no se mueve (< 8 px) → prende/apaga el rojo de la pieza mostrada.
//  - DESLIZAR: el dedo se mueve de lado → el renglón sigue al dedo; si pasa de 50 px cambia
//    de pieza (y la ilumina); si no, regresa a su lugar. Un deslizamiento nunca cuenta como toque.
const pnEl=document.getElementById('pnow');let g0=null;
function toggleCurrent(){const li=pnEl.querySelector('li');if(!li)return;if(li.classList.contains('sel')){sel=null;selP=null;parts.forEach(p=>{p.m.material=matFor(p);});renderList();}else selectIdx(bi);}
pnEl.addEventListener('pointerdown',e=>{g0={x:e.clientX,y:e.clientY,drag:false,id:e.pointerId};pnEl.setPointerCapture(e.pointerId);pnEl.classList.remove('slide');});
pnEl.addEventListener('pointermove',e=>{if(!g0)return;const dx=e.clientX-g0.x,dy=e.clientY-g0.y;
 if(!g0.drag&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy))g0.drag=true;
 if(g0.drag){const ol=pnEl.querySelector('.pl');if(ol){ol.style.transform=`translateX(${dx*.6}px)`;ol.style.opacity=String(1-Math.min(.6,Math.abs(dx)/250));}}});
function endGesture(e,cancel){if(!g0)return;const dx=e.clientX-g0.x,drag=g0.drag;g0=null;const ol=pnEl.querySelector('.pl');
 if(drag&&!cancel&&Math.abs(dx)>50){const dir=dx<0?1:-1;browse(dir);const nl=pnEl.querySelector('.pl');if(nl){nl.style.transition='none';nl.style.transform=`translateX(${dir*40}px)`;nl.style.opacity='0';requestAnimationFrame(()=>{nl.style.transition='transform .22s ease-out,opacity .22s';nl.style.transform='';nl.style.opacity='';});}}
 else if(drag){if(ol){ol.style.transition='transform .18s ease-out,opacity .18s';ol.style.transform='';ol.style.opacity='';}}
 else if(!cancel)toggleCurrent();}
pnEl.addEventListener('pointerup',e=>endGesture(e,false));pnEl.addEventListener('pointercancel',e=>endGesture(e,true));

// Guarda la altura del panel cerrado para que el modelo no cambie de tamaño al abrirlo.
function measurePanel(){const pn=document.getElementById('panel');if(!pn.classList.contains('open'))document.documentElement.style.setProperty('--pbh',pn.offsetHeight+'px');}
new ResizeObserver(measurePanel).observe(document.getElementById('panel'));

// Abrir/cerrar la lista (celular).
document.getElementById('phd').onclick=()=>{const pn=document.getElementById('panel');pn.classList.toggle('open');document.getElementById('chev').textContent=pn.classList.contains('open')?'▼':'▲';};

// Barra superior del celular: paso anterior/siguiente.
document.getElementById('mprev').onclick=()=>go(st-1);document.getElementById('mnext').onclick=()=>go(st+1);

// Botón flotante "Ver armado" del celular: repite la animación del paso.
document.getElementById('mrep').onclick=()=>document.getElementById('replay').click();

// Botón ⚙ del celular: muestra/oculta las opciones (modo y velocidad).
document.getElementById('gear').onclick=e=>{e.stopPropagation();document.body.classList.toggle('gear-on');};
document.addEventListener('pointerdown',e=>{if(document.body.classList.contains('gear-on')&&!e.target.closest('.ctl')&&!e.target.closest('#gear'))document.body.classList.remove('gear-on');});
document.getElementById('pl').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.click();}};

// =====================================================================
// 7. ANIMACIÓN DE ARMADO
//    anim = animación en curso (lista de movimientos y hora de inicio).
// =====================================================================
let anim=null;

// Termina la animación: todas las piezas en su lugar, charolas ocultas.
function endAnim(){anim=null;pcs.forEach(p=>{p.g.position.set(0,0,0);p.g.visible=true;p.gh.visible=false;});SUB.position.y=0;ghSub.visible=false;tray.visible=false;trayL.visible=false;capEl.style.display='none';show();}

// Empieza a animar una lista de piezas. fast = más rápido (armado completo).
function startAnim(list,fast){pcs.forEach(p=>p._k=0);if(red||window.PVC&&PVC.noAnim||!list.length){endAnim();return;}anim={list:toItems(list),t0:performance.now(),f:fast?.55:1};tray.visible=true;trayL.visible=document.getElementById('mode').value==='par';capEl.style.display='block';fitBox();}

// Pasos ya vistos: la animación sale sola solo la primera vez que se entra a cada paso.
// started = el usuario ya presionó ▶ (o "Ver armado"). Antes de eso ningún paso se anima solo.
let started=false;
function markStarted(){if(!started){started=true;document.body.classList.add('started');}}
const SEEN=new Set();

// Cambia al paso n (1 a LAST).
function go(n){board=null;st=Math.max(1,Math.min(LAST,n));sel=null;selP=null;bi=0;zoom=1;panX=panY=0;endAnim();if(started&&st<LAST&&!SEEN.has(st)){SEEN.add(st);startAnim(seqFor(st));}}

// Al cambiar el modo (pares / una por una) se repite la animación.
document.getElementById('mode').onchange=()=>{endAnim();renderList();if(st<LAST)startAnim(seqFor(st));};

// "Ver armado otra vez" / "Ver armado completo" (en el último paso arma todo seguido).
// Botón ▶ inicial: activa las animaciones y arma el paso actual (en el último paso, todo el modelo).
document.getElementById('play').onclick=()=>{markStarted();SEEN.add(st);document.getElementById('replay').click();};
document.getElementById('replay').onclick=()=>{markStarted();SEEN.add(st);endAnim();if(st<LAST)startAnim(seqFor(st));else{const all=[];for(let n=1;n<LAST;n++)all.push(...seqFor(n));startAnim(all,1);}};
document.getElementById('prev').onclick=()=>go(st-1);document.getElementById('next').onclick=()=>go(st+1);
document.getElementById('dots').onclick=e=>{const i=e.target.dataset.i;if(i)go(+i);};

// =====================================================================
// 8. CONTROLES: teclado, mouse, touchpad y dedos
//    ← → cambian de paso; W A S D mueven la vista.
// =====================================================================
const WASD={w:'0,1',a:'1,0',s:'0,-1',d:'-1,0'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='ArrowLeft')go(st-1);if(e.key==='ArrowRight')go(st+1);
 const k=WASD[e.key.toLowerCase()];if(k){e.preventDefault();wake();const [x,y]=k.split(',').map(Number);panBy(x*40,y*40);
 const btn=document.querySelector(`.pad [data-p='${k}']`);if(btn){btn.classList.add('act');clearTimeout(btn._t);btn._t=setTimeout(()=>btn.classList.remove('act'),150);}}});

// dx = giro acumulado; user = el usuario ya tocó el modelo (se detiene el balanceo automático).
let dx=0,user=0,lastT=0;const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),P=new Map();let prev=null;

// Acercar/alejar (1x a 6x).
function zoomBy(f){zoom=cl(zoom*f,1,6);frameCam();}

// Mover la vista según pixeles de pantalla.
function panBy(x,y){const w=0.6306*dist/H;panX-=x*w;panY+=y*w;frameCam();}

// Primera interacción: congela el balanceo automático donde iba.
function wake(){if(!user){user=1;if(!red)dx+=.32*Math.sin(lastT*.00045);}}

// Gesto de dos dedos: punto medio y distancia (pellizco).
function gest(){const v=[...P.values()];return v.length===2?{x:(v[0].x+v[1].x)/2,y:(v[0].y+v[1].y)/2,d:Math.hypot(v[0].x-v[1].x,v[0].y-v[1].y)}:null;}

// 1 dedo/clic: girar. Clic derecho o Shift: mover. 2 dedos: zoom y mover.
fig.addEventListener('pointerdown',e=>{if(e.target.closest('.zb')||e.target.closest('.mrep')||e.target.closest('.play'))return;wake();P.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey});fig.setPointerCapture(e.pointerId);prev=gest();});
fig.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const nx=e.clientX,ny=e.clientY;
 if(P.size===1){if(o.pan)panBy(nx-o.x,ny-o.y);else{dx+=(nx-o.x)*.01;tilt=cl(tilt+(ny-o.y)*.006,-.6,1.3);}o.x=nx;o.y=ny;}
 else{o.x=nx;o.y=ny;const g=gest();if(g&&prev){zoomBy(g.d/prev.d);panBy(g.x-prev.x,g.y-prev.y);}prev=g;}});
const up=e=>{P.delete(e.pointerId);prev=gest();};fig.addEventListener('pointerup',up);fig.addEventListener('pointercancel',up);
fig.addEventListener('contextmenu',e=>e.preventDefault());

// Rueda del mouse: zoom. Touchpad: pellizco = zoom, dos dedos = mover.
fig.addEventListener('wheel',e=>{e.preventDefault();wake();
 if(e.ctrlKey){zoomBy(Math.exp(-cl(e.deltaY,-40,40)*.012));return;}
 const mouse=e.deltaMode!==0||(e.deltaX===0&&Number.isInteger(e.deltaY)&&Math.abs(e.deltaY)>=50);
 if(mouse)zoomBy(e.deltaY<0?1.12:1/1.12);else panBy(-e.deltaX,-e.deltaY);},{passive:false});

// Botones + − ⟲ del recuadro.
document.getElementById('zin').onclick=()=>{wake();zoomBy(1.4);};document.getElementById('zout').onclick=()=>{wake();zoomBy(1/1.4);};

// Flechitas de la computadora: mueven la vista; si se mantienen presionadas, repiten.
let rep=null;const stopRep=()=>{clearInterval(rep);rep=null;};
document.querySelectorAll('.pad .zb').forEach(b=>{const [x,y]=b.dataset.p.split(',').map(Number);const step=()=>panBy(x*40,y*40);
 b.addEventListener('pointerdown',e=>{e.preventDefault();wake();step();stopRep();rep=setInterval(step,90);});
 ['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,stopRep));
 b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();wake();step();}});});
document.getElementById('zre').onclick=()=>{zoom=1;panX=panY=0;tilt=.22;dx=0;frameCam();};

// API para generar imágenes del PDF desde un script (PVC.go, PVC.fixed, PVC.noAnim).
// Estilo "dibujo" para imprimir (solo lo usa el generador del PDF): fondo blanco, relleno plano
// y contorno negro (técnica de casco invertido: una copia un poco más grande, vista por dentro, en negro).
let lineMode=false;const OUT=new THREE.MeshBasicMaterial({color:0x1c2128,side:THREE.BackSide});
const LM={pn:new THREE.MeshLambertMaterial({color:0xFBF8F1}),fn:new THREE.MeshLambertMaterial({color:0xEFE9DA}),po:new THREE.MeshLambertMaterial({color:0xE3E5E8}),fo:new THREE.MeshLambertMaterial({color:0xD9DCE0}),sel:new THREE.MeshLambertMaterial({color:0xE8574F}),h:new THREE.MeshBasicMaterial({color:0x4a443a,side:THREE.DoubleSide})};
function setLine(on){lineMode=on;sc.background=on?new THREE.Color(0xffffff):null;parts.forEach(p=>{if(p.kind==='h')return;if(!p.out){p.out=new THREE.Mesh(p.m.geometry,OUT);const g=p.m.geometry.type;if(g==='SphereGeometry')p.out.scale.setScalar(1.12);else if(g==='CylinderGeometry')p.out.scale.set(p.kind==='p'?1.22:1.14,1.01,p.kind==='p'?1.22:1.14);else p.out.scale.setScalar(1.08);p.m.add(p.out);}p.out.visible=on;p.m.material=matFor(p);});
 GHM.color.set(on?0x8a9098:0xE4EEE8);GHM.opacity=on?.22:.09;document.body.classList.toggle('line',on);}
// Modo "lámina" para el PDF (no lo usa la página): muestra el paso n con las piezas
// hasta la k-ésima; la pieza k en rojo, separada de su lugar, con su silueta destino.
// Caja que ocupa un paso completo en todas sus láminas (para usar el mismo zoom en todas).
function stepBox(n){const u=new THREE.Box3(),items=toItems(seqFor(n));for(let k=0;k<items.length;k++){boardFrame(n,k);const y=rot.rotation.y;rot.rotation.y=.55;rot.rotation.x=.22;rot.updateMatrixWorld(true);
 parts.forEach(p=>{if(p.m.visible&&p.pc&&p.pc.g.visible&&p.pc.s===n)u.expandByObject(p.m);});rot.rotation.y=y;}const c=u.getCenter(new THREE.Vector3()),z=u.getSize(new THREE.Vector3());return{c:[c.x,c.y,c.z],s:[z.x,z.y,z.z]};}
function boardFrame(n,k,fix){st=n;endAnim();sel=null;selP=null;show();const items=toItems(seqFor(n));const sp=items.findIndex(it=>it.special);
 SUB.position.y=(sp>=0&&k<sp)?DROP:(sp===k?DROP*.55:0);ghSub.visible=sp===k;
 items.forEach((it,i)=>{if(it.special)return;it.members.forEach(p=>{p.g.visible=i<=k;p.gh.visible=i===k;p.g.position.set(0,0,0);
  if(i===k){p.g.position.copy(V(p.dir).multiplyScalar(window.PVC&&window.PVC.zeroOff?0:6));p.parts.forEach(q=>{if(q.kind!=='h')q.m.material=lineMode?LM.sel:M.sel;});}});});
 board={n,k,item:items[k],fix:fix||null};fitBox();cam.position.copy(CT);LC.copy(LT);capEl.style.display='none';}
window.PVC={proj:(p)=>{rot.updateMatrixWorld(true);const v=new THREE.Vector3(p[0],p[1],p[2]).applyMatrix4(G.matrixWorld).project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];},fbox:()=>{const c=box.getCenter(new THREE.Vector3()),z=box.getSize(new THREE.Vector3());return {c:[c.x,c.y,c.z],s:[z.x,z.y,z.z]};},
 subRect:()=>{rot.updateMatrixWorld(true);const b=new THREE.Box3();SUB.children.forEach(o=>{if(o.visible)b.expandByObject(o);});if(b.isEmpty())return null;let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
  for(const X of [b.min.x,b.max.x])for(const Y of [b.min.y,b.max.y])for(const Z of [b.min.z,b.max.z]){const v=new THREE.Vector3(X,Y,Z).project(cam);const px=(v.x+1)/2*W,py=(1-v.y)/2*H;x1=Math.min(x1,px);x2=Math.max(x2,px);y1=Math.min(y1,py);y2=Math.max(y2,py);}return [x1,y1,x2,y2];},
 ghm:GHM,go,set:(a)=>{window.PVC.fixed=a;},board:boardFrame,line:setLine,stepBox,items:(n)=>toItems(seqFor(n)).map(it=>({name:it.name,special:!!it.special,k:it.special?'':it.members[0].parts[0].k}))};

// Curvas de suavizado para los movimientos.
const ease=x=>1-Math.pow(1-x,3),ease2=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2,FADE={};

// Copia transparente de un material para que la pieza aparezca poco a poco.
function fadeMat(m,o){const k=m.uuid;if(!FADE[k]){FADE[k]=m.clone();FADE[k].transparent=true;}FADE[k].opacity=o*(m.opacity||1);return FADE[k];}

// Avanza la animación en cada cuadro. Cada pieza hace dos fases:
//  D1: viaja en arco desde la charola hasta quedar frente a su lugar;
//  D2: se inserta en la dirección real de armado (dir).
// Las etiquetas de medida aparecen cuando el tubo termina de entrar.
function animate(now){if(!anim)return;const sp=+document.getElementById('spd').value*anim.f,D1=.5*sp,D2=.5*sp,GAP=.1*sp,el=(now-anim.t0)/1000;let cur=-1,t=.3*sp;
 const pairs=document.getElementById('mode').value==='par';
 anim.list.forEach((it,i)=>{const st0=t;
  if(it.special){const dur=1.1*sp;t+=dur+GAP;const k=Math.min(1,Math.max(0,(el-st0)/dur));it._k=k;SUB.position.y=DROP*(1-ease2(k));ghSub.visible=k<1&&el>st0-.4;if(k>0&&k<1)cur=i;return;}
  t+=D1+D2+GAP;const k1=Math.min(1,Math.max(0,(el-st0)/D1)),k2=Math.min(1,Math.max(0,(el-st0-D1)/D2));it._k=k2;
  it.members.forEach(p=>{p._k=k2;const started=el>=st0,par=p.sub?SUB.position:new THREE.Vector3(),dir=V(p.dir).multiplyScalar(7);
   if(!started){p.g.visible=false;p.gh.visible=false;return;}
   p.g.visible=true;p.gh.visible=k2<1;const src=pairs&&sideOf(p)<0?TRAYL:TRAY;
   if(k1<1){const A=src.clone().sub(p.center).sub(par),e=ease2(k1);const pos=A.lerp(dir,e);pos.y+=Math.sin(Math.PI*e)*5;p.g.position.copy(pos);}
   else p.g.position.copy(dir.multiplyScalar(1-ease(k2)));
   const op=Math.min(1,k1*4);p.parts.forEach(q=>{q.m.material=k2<1?fadeMat(matFor(q),op):matFor(q);});});
  if(el>=st0&&el<st0+D1+D2)cur=i;});
 const sq=document.querySelectorAll('#pl li');if(st<LAST)sq.forEach((li,i)=>{li.classList.toggle('cur',i===cur);if(i===cur&&!li._sc){li._sc=1;if(matchMedia('(min-width:900px)').matches)li.scrollIntoView({block:'nearest'});}});
 if(cur>=0){capEl.textContent=anim.list[cur].name;if(anim._lc!==cur&&st<LAST){anim._lc=cur;setNow(cur);}}
 if(el>t+.3){endAnim();}}

// Ciclo de dibujo (~60 veces por segundo): anima, mueve la cámara suave,
// dibuja el modelo y coloca las etiquetas de medida con su flecha.
function frame(t){lastT=t;animate(t);const f=window.PVC.fixed;rot.rotation.y=f!=null?f:dx+.5+(red||user?0:.32*Math.sin(t*.00045));rot.rotation.x=f!=null?.22:tilt;
 cam.position.lerp(CT,.14);LC.lerp(LT,.14);cam.lookAt(LC);R.render(sc,cam);rot.updateMatrixWorld();
 let s='<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="context-stroke"/></marker></defs>';
 window.PVC._arr=[];if(board&&board.item&&!board.item.special)board.item.members.forEach(p=>{const M4=p.g.parent.matrixWorld,a=p.center.clone().add(p.g.position).applyMatrix4(M4).project(cam),b=p.center.clone().applyMatrix4(M4).project(cam);window.PVC._arr.push([(a.x+1)/2*W,(1-a.y)/2*H,(b.x+1)/2*W,(1-b.y)/2*H]);});
 if(board&&board.item&&!board.item.special&&!window.PVC.noArrow){board.item.members.forEach(p=>{const from=p.center.clone().add(p.g.position).applyMatrix4(G.matrixWorld).project(cam),to=p.center.clone().applyMatrix4(G.matrixWorld).project(cam);
   const fx=(from.x+1)/2*W,fy=(1-from.y)/2*H,tx2=(to.x+1)/2*W,ty2=(1-to.y)/2*H;s+=`<line x1="${fx}" y1="${fy}" x2="${tx2}" y2="${ty2}" stroke="#E24B4A" stroke-width="5" stroke-dasharray="10 6" marker-end="url(#ah)"/>`;});}
 if(st<LAST&&!(board&&window.PVC.noLab))labels.filter(l=>l.s===st&&(!anim||!l.pc||l.pc._k>=1)&&(!board||(board.item&&board.item.members&&board.item.members.includes(l.pc)))).forEach(l=>{const v=V(l.p).applyMatrix4(G.matrixWorld).project(cam);const px=(v.x+1)/2*W,py=(1-v.y)/2*H;
  const k=board?1.75:W<600?.72:.85,hw=(l.L===14.5?27:22)*k*1.25,hh=10*k*1.25,tx=Math.max(hw+4,Math.min(W-hw-4,px+l.o[0]*k)),ty=Math.max(hh+4,Math.min(H-hh-4,py+l.o[1]*k));const c=COL[l.L];
  const dX=px-tx,dY=py-ty,n=Math.hypot(dX,dY)||1,ux=dX/n,uy=dY/n,sx0=tx+ux*Math.min(hw+2,Math.abs((hw-2)/(ux||1e-6))),sy0=ty+uy*Math.min(hw+2,Math.abs(hh/(uy||1e-6)));
  if(n>hw+4)s+=`<line x1="${sx0}" y1="${sy0}" x2="${px-ux*3}" y2="${py-uy*3}" stroke="${c[1]}" stroke-width="1.4" marker-end="url(#ah)"/>`;
  s+=`<rect x="${tx-hw}" y="${ty-hh}" width="${hw*2}" height="${hh*2}" rx="${hh}" fill="${c[0]}" stroke="${c[1]}" stroke-width="1"/><text x="${tx}" y="${ty+.5}" text-anchor="middle" dominant-baseline="central" font-family="Barlow,sans-serif" font-size="${Math.round(13*k*1.08)}" font-weight="600" fill="${c[2]}">${l.L} cm</text>`;});
 ov.innerHTML=s;requestAnimationFrame(frame);}

// Arranque: paso 1 y ciclo de dibujo.
go(1);requestAnimationFrame(frame);
}

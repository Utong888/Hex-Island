import * as T from './vendor/three.module.min.js';
import {SoftwareRenderer} from './software.js';
import {makeGame,advance,build,habitat,exits,pos,distance,pass,canPlayerMove,canCapture,rabbitAt,adjacent,key,tileName,labels,FLEE_RADIUS,ATTRACTION_RADIUS,chargePath,BOAR_RADIUS} from './rules.mjs';
const $=s=>document.getElementById(s);let s=makeGame(),mode='move',selected=null,angle=.56,elev=.82,zoom=33.5,hover=null,showRange=false;
let renderer;try{renderer=new T.WebGLRenderer({antialias:true})}catch(e){renderer=new SoftwareRenderer()}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;$('world').append(renderer.domElement);
let dirty=true;const scene=new T.Scene();scene.background=new T.Color('#b3dfe1');const cam=new T.OrthographicCamera(-10,10,10,-10,.1,90);scene.add(new T.HemisphereLight(0xf5fbff,0x71816c,2.1));const sun=new T.DirectionalLight(0xffe8c4,2.7);sun.position.set(-19,31,16);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:50});sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.035;scene.add(sun)
const mat=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.85,...props});
const M={soil:mat(0xa88c64),bare:mat(0xd8bc8a),grass:mat(0xa8ca83),shrub:mat(0x83b368),forest:mat(0x5c995a),water:mat(0x71bcd0),water2:mat(0x5aa3c8),water3:mat(0x427fae),rock:mat(0xaeb8af),stone:mat(0x83918c),leaf:mat(0x558c5b),leaf2:mat(0x8cb770),wood:mat(0xa2794c),cream:mat(0xf5e6d2),rabbit:mat(0xe8bd95),ear:mat(0xd89d8c),eye:mat(0x3b4b43),blue:mat(0x367994),seed:mat(0xdedb7c),gold:mat(0xf4d27e),dirt:mat(0xb58b63),ladder:mat(0xb4824d)};
const G={spike:new T.ConeGeometry(.12,.46,5),hex:new T.CylinderGeometry(.98,.98,1,6),box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,renderer.software?8:16,renderer.software?6:10),tree:new T.IcosahedronGeometry(1,renderer.software?0:1),rock:new T.DodecahedronGeometry(1,0),cylinder:new T.CylinderGeometry(1,1,1,8),oct:new T.OctahedronGeometry(1)};
function mesh(parent,geo,material,x,y,z,sx=1,sy=sx,sz=sx){let o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
const water=new T.Mesh(new T.PlaneGeometry(160,160),mat(0x8ec6d0));water.rotation.x=-Math.PI/2;water.position.y=-.95;water.receiveShadow=true;scene.add(water);
let rng=17;function rnd(){rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}
let ripples=new T.MeshBasicMaterial({color:0xf3ffff,transparent:true,opacity:.23});for(let i=0;i<48;i++){let a=rnd()*6.283,d=6+rnd()*19,o=new T.Mesh(new T.PlaneGeometry(.45+rnd()*1.5,.025),ripples);o.rotation.x=-Math.PI/2;o.position.set(Math.cos(a)*d,-.94,Math.sin(a)*d);scene.add(o)}
function xy(t){return new T.Vector3(Math.sqrt(3)*(t.q+t.r/2),.13+(t.h-1)*.87,t.r*1.5)}
let board=new T.Group();scene.add(board);let pick=[], tileGroups=new Map(), tags=[];
function tree(group,x,z,sz){mesh(group,G.cylinder,M.wood,x,.4*sz,z,.08*sz,.78*sz,.08*sz);mesh(group,G.tree,M.leaf,x,.91*sz,z,.45*sz,.58*sz,.45*sz);mesh(group,G.tree,M.leaf2,x+.13*sz,1.17*sz,z,.32*sz,.39*sz,.32*sz)}
function shrub(group,x,z,sz){mesh(group,G.tree,M.leaf2,x,.2*sz,z,.33*sz,.3*sz,.29*sz);mesh(group,G.sphere,M.gold,x-.12*sz,.32*sz,z+.15*sz,.064*sz)}
const warningMat=new T.MeshBasicMaterial({color:0xef644b,transparent:true,opacity:.42});
const ringMat=new T.MeshBasicMaterial({color:0xfff1ab,side:T.DoubleSide,transparent:true,opacity:.84});
function ring(parent,color,y=.04,r=.84){let m=new T.Mesh(new T.RingGeometry(r-.04,r,6),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.95}));m.rotation.x=-Math.PI/2;m.position.y=y;parent.add(m);return m}
function tag(text,p,cls,who=null){let e=document.createElement('div');e.className='tag '+cls;e.textContent=text;$('labels').append(e);tags.push({e,p,who})}
function drawBoard(){
 dirty=true;
 board.traverse(o=>{if(o.isMesh&&o.geometry.type==='RingGeometry'){o.geometry.dispose();o.material.dispose();}});board.clear();pick=[];tileGroups.clear();$('labels').replaceChildren();tags=[];
 for(const t of s.map.values()){
 let g=new T.Group();g.position.copy(xy(t));board.add(g);tileGroups.set(key(t.q,t.r),g);
 const thick=g.position.y+1.0, base=mesh(g,G.hex,M.soil,0,-thick/2-.06,0,1,thick,1), top=mesh(g,G.hex,t.type==='bare'?M.bare:t.type==='plant'?[M.grass,M.shrub,M.forest][t.level-1]:t.type==='water'?[M.water,M.water2,M.water3][t.level-1]:M.rock,0,-.035,0,1,.13,1);
 base.userData.tile=top.userData.tile=key(t.q,t.r);pick.push(top,base);
 if(t.type==='plant'&&t.level===2){shrub(g,-.43,-.24,.83);shrub(g,.43,.27,.78);if(habitat(s,t)){ring(g,0xffde80,.038,.85);}}
 if(t.type==='plant'&&t.level===3){tree(g,-.42,-.12,.76);tree(g,.4,.13,.87)}
 if(t.type==='rock'){let n=t.level;for(let j=0;j<n+1;j++){let a=j*2.4;let o=mesh(g,G.rock,M.stone,Math.cos(a)*.42,.18+n*.09,Math.sin(a)*.42,.21+n*.09,.21+n*.14,.24+n*.07);o.rotation.y=j*1.1}}
 if(t.type==='water'){let o=mesh(g,G.hex,[M.water,M.water2,M.water3][t.level-1],0,.01,0,.84,.025,.84);o.receiveShadow=true;for(let j=0;j<2;j++)mesh(g,G.box,M.cream,.18*j-.2,.036,.25*j-.27,.35,.012,.025)}
 if(t.ladder){for(const x of [-.18,.18])mesh(g,G.box,M.ladder,x,.47,.69,.075,.94,.075);for(let j=0;j<4;j++)mesh(g,G.box,M.ladder,0,.12+j*.23,.69,.42,.055,.07)}
 if(t.fence){
   for(const z of [-.52,-.22,.08,.38,.62]){const post=mesh(g,G.box,M.wood,0,.43,z,.12,.86,.12);if(t.fence===1)post.rotation.x=z*.55}
   for(const y of [.22,.62]){const rail=mesh(g,G.box,t.fence===1?M.dirt:M.ladder,0,y,.05,.15,.12,1.29);if(t.fence===1)rail.rotation.x=.15}
   ring(g,0xb16e39,.045,.84);tag('篱笆 '+t.fence+'/2',g.position.clone().add(new T.Vector3(0,1.03,0)),'fence');
 }
 if(t.resource){const type=t.resource.type,c={plant:M.seed,rock:M.stone,water:M.water2,soil:M.dirt,shovel:M.cream,ladder:M.ladder}[type];mesh(g,G.oct,c,0,.38,0,.27,.35,.27);ring(g,0xf8ebae,.035,.46);tag(labels[type]+' ×'+t.resource.amount,g.position.clone().add(new T.Vector3(0,.84,0)),'res')}
 
 }
 for(const r of s.rabbits.filter(r=>!r.caught)){
 const a=pos(s,r.id);
 if(showRange){for(const t of s.map.values())if(distance(a,t)===FLEE_RADIUS)ring(tileGroups.get(key(t.q,t.r)),0xe47d71,.038,.91)}
 for(const t of exits(s,a))ring(tileGroups.get(key(t.q,t.r)),0xdfa25f,.043,.80);
 tag(r.name+(r.behavior==='flee'?' · 逃跑':canCapture(s,r)?' · 可捕获':''),xy(a).add(new T.Vector3(0,1.06,0)),r.behavior==='flee'?'animal alert':'animal',r.id);
 }
 const b=pos(s,'boar');
 if(s.boar.phase==='windup'){
   const path=chargePath(s);
   for(const t of path){const g=tileGroups.get(key(t.q,t.r));ring(g,0xe64421,.06,.94);const marker=mesh(g,G.hex,warningMat,0,.05,0,.87,.026,.87);marker.castShadow=false;marker.receiveShadow=false;}
 }
 if(showRange)for(const t of s.map.values())if(distance(b,t)===BOAR_RADIUS)ring(tileGroups.get(key(t.q,t.r)),0xcc8a4a,.035,.91);
 tag('豪猪'+(s.boar.phase==='windup'?' · 蓄力！':s.boar.phase==='recover'?' · 休整':''),xy(b).add(new T.Vector3(0,1.06,0)),s.boar.phase==='windup'?'animal alert':'boar','boar');
 if(selected&&tileGroups.has(selected))ring(tileGroups.get(selected),0xffffff,.053,.92);
 const p=pos(s,'p');if(mode==='move')for(const t of adjacent(s,p).filter(t=>canPlayerMove(s,t)))ring(tileGroups.get(key(t.q,t.r)),canCapture(s,rabbitAt(s,key(t.q,t.r)))?0xf9d35a:0x6ae2c6,.047,.90);
 tag('你',xy(p).add(new T.Vector3(0,1.35,0)),'','p');
}
const player=new T.Group();scene.add(player);
mesh(player,G.sphere,M.blue,0,.45,0,.25,.31,.21);mesh(player,G.sphere,M.cream,0,.85,0,.25);mesh(player,G.cylinder,M.blue,0,1.03,0,.27,.09,.27);mesh(player,G.box,M.blue,0,1,.24,.3,.06,.20);mesh(player,G.box,M.wood,0,.48,-.22,.29,.35,.16);for(let i of [-1,1]){mesh(player,G.sphere,M.eye,i*.1,.86,.214,.037);mesh(player,G.box,M.eye,i*.12,.14,0,.16,.22,.22);mesh(player,G.sphere,M.blue,i*.29,.43,0,.09,.22,.09)}
const rabbitColors=[0xe8bd95,0xe9e3d4,0xb7a18c];
const actors=[{obj:player,who:'p',from:xy(pos(s,'p')),to:xy(pos(s,'p')),time:1}];
for(const [i,r] of s.rabbits.entries()){
const rabbit=new T.Group(),fur=mat(rabbitColors[i]);scene.add(rabbit);
mesh(rabbit,G.sphere,fur,0,.27,0,.29,.28,.35);mesh(rabbit,G.sphere,fur,0,.54,.18,.22,.24,.23);mesh(rabbit,G.sphere,M.cream,0,.23,-.32,.11);for(let i of [-1,1]){let ear=mesh(rabbit,G.sphere,fur,i*.1,.84,.17,.09,.28,.09);ear.rotation.z=-i*.19;let e=mesh(rabbit,G.sphere,M.ear,i*.1,.84,.23,.052,.19,.028);e.rotation.z=-i*.19;mesh(rabbit,G.sphere,M.eye,i*.1,.59,.37,.036);mesh(rabbit,G.sphere,M.cream,i*.17,.12,.25,.13,.09,.16)}
actors.push({obj:rabbit,who:r.id,from:xy(pos(s,r.id)),to:xy(pos(s,r.id)),time:1});
}
const boar=new T.Group();scene.add(boar);
const hide=mat(0x7a5e48),snout=mat(0xad846b),quill=mat(0x443b35),tip=mat(0xd9c9aa);
mesh(boar,G.sphere,hide,0,.35,-.05,.42,.34,.56);mesh(boar,G.sphere,hide,0,.32,.44,.24,.23,.27);mesh(boar,G.sphere,snout,0,.26,.65,.14,.11,.16);mesh(boar,G.sphere,M.eye,0,.28,.785,.075,.058,.045);
for(const side of [-1,1]){
 mesh(boar,G.sphere,M.eye,side*.16,.38,.57,.045);
 mesh(boar,G.sphere,hide,side*.18,.49,.35,.1,.16,.08);
 for(const z of [-.3,.25])mesh(boar,G.box,hide,side*.22,.11,z,.15,.22,.18);
 for(let j=0;j<5;j++){const spike=mesh(boar,G.spike,j%2?quill:tip,side*(.21+(j%2)*.09),.57,-.47+j*.17,.9,1.25,.9);spike.rotation.z=-side*.55;spike.rotation.x=-.65;}
}
for(let j=0;j<5;j++){const spike=mesh(boar,G.spike,j%2?tip:quill,0,.66,-.48+j*.15,.8,1.2,.8);spike.rotation.x=-.65;}
actors.push({obj:boar,who:'boar',from:xy(pos(s,'boar')),to:xy(pos(s,'boar')),time:1});
for(let x of actors)x.obj.position.copy(x.to);
const target=new T.Vector3(0,.15,.65);
function camera(){dirty=true;let r=42;cam.position.set(target.x+Math.sin(angle)*Math.cos(elev)*r,target.y+Math.sin(elev)*r,target.z+Math.cos(angle)*Math.cos(elev)*r);cam.lookAt(target);cam.updateMatrixWorld(true)}
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h);let a=w/h,v=zoom*(a<1?1/a:1);cam.left=-v*a/2;cam.right=v*a/2;cam.top=v/2;cam.bottom=-v/2;cam.updateProjectionMatrix();camera()}
resize();addEventListener('resize',resize);
const inventoryColors={plant:'#8cb76b',rock:'#9aa4a1',water:'#67b3d0',soil:'#bb9768',shovel:'#d09e54',ladder:'#ae8254'};
function refresh(){
 $('turn').textContent=s.turn;$('budget').textContent=s.budget;$('log').textContent=s.log;
 const p=pos(s,'p');
 $('caught').textContent=s.rabbits.filter(r=>r.caught).length;
 $('rabbitList').replaceChildren();
 for(const [i,r] of s.rabbits.entries()){
   const a=pos(s,r.id),n=r.caught?0:exits(s,a).length,can=canCapture(s,r);
   let row=document.createElement('div');row.className='rabbit-row';
   const state=r.caught?'已捕获':can?'可捕获':!n?'被困':r.behavior==='flee'?'逃跑':r.behavior==='roam'?'栖息地游走':'自由游走';
   row.innerHTML='<span class="rabbit-dot" style="background:#'+rabbitColors[i].toString(16)+'"></span><b>'+r.name+'</b><span class="badge '+(can||r.caught?'ok':r.behavior==='flee'?'danger':'')+'">'+state+'</span>'+(r.caught?'':'<small>'+distance(a,p)+'格 · '+n+'出口</small>');
   $('rabbitList').append(row);
 }
 const b=s.boar,phase=b.phase==='windup'?'蓄力 · 下回合冲撞':b.phase==='recover'?'休整':'游走 / 寻找玩家';
 $('boarState').textContent=phase;$('boarState').classList.toggle('danger',b.phase==='windup');
 $('bump').textContent=b.hits;$('broken').textContent=b.broken;
 $('boarHint').textContent=b.phase==='windup'?'红色直线已锁定，下一步请躲到侧方！':b.phase==='recover'?'冲撞结束，下回合休整。':'站在豪猪五格内的直线上，引诱它蓄力。';
 $('range').classList.toggle('active',showRange);
 $('move').classList.toggle('active',mode==='move');
 $('inventory').replaceChildren();
 for(const t of ['plant','rock','water','soil','shovel','clear','ladder']){
   let count=s.inv[t==='clear'?'shovel':t],b=document.createElement('button');b.className='tool'+(mode===t?' active':'');b.innerHTML='<span class="dot" style="--c:'+inventoryColors[t==='clear'?'shovel':t]+'"></span>'+(t==='shovel'?'铲低':t==='clear'?'铲草':labels[t])+' <b>'+count+'</b>';b.onclick=()=>{mode=t;refresh();drawBoard();};b.disabled=!count;$('inventory').append(b)
 }
 $('win').style.display=s.won?'grid':'none';
 if(selected){let t=s.map.get(selected);$('selected').innerHTML=tileName(t)+(t.level?' · 等级 '+t.level:' · 可构筑任意类型')+(t.ladder?' · 有梯子':'')+(t.fence?' · 篱笆耐久 '+t.fence+'/2':'')+'<br>右键拖动平移 · 滚轮缩放';}

}
let busyUntil=0;
function after(stepped=false){
 for(let x of actors){
   x.obj.visible=x.who==='p'||x.who==='boar'||!s.rabbits.find(r=>r.id===x.who).caught;if(!x.obj.visible)continue;
   const t=xy(pos(s,x.who));if(x.to.distanceToSquared(t)>.001||(stepped&&x.who==='boar'&&s.boar.trail.length)){
     x.from=x.obj.position.clone();x.to=t;x.time=0;x.path=stepped&&x.who==='boar'&&s.boar.trail.length?[x.from,...s.boar.trail.map(k=>xy(s.map.get(k)))]:null;
     x.speed=x.path?Math.max(1.15,5/(x.path.length-1)):3.3;
     let d=(x.path?x.path[1]:t).clone().sub(x.from);if(Math.hypot(d.x,d.z)>.01)x.obj.rotation.y=Math.atan2(d.x,d.z);
   }
 }
 if(stepped&&s.boar.trail.length>1)busyUntil=performance.now()+Math.min(850,1000*(s.boar.trail.length-1)/5);
 drawBoard();refresh();
}
$('move').onclick=()=>{mode='move';after()};$('wait').onclick=()=>{if(performance.now()<busyUntil)return;const stepped=advance(s);after(stepped)};$('range').onclick=()=>{showRange=!showRange;drawBoard();refresh()};$('reset').onclick=$('again').onclick=()=>location.reload();$('view').onclick=()=>{elev=elev<1.1?1.48:.82;$('view').textContent=elev>1.1?'斜视':'俯视';camera()};
$('focus').onclick=()=>{target.copy(xy(pos(s,'p')));zoom=18;resize()};$('overview').onclick=()=>{target.set(0,.15,.65);zoom=33.5;resize()};
const ray=new T.Raycaster(),mouse=new T.Vector2();let down=null;
function getTile(e){let b=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);scene.updateMatrixWorld(true);ray.setFromCamera(mouse,cam);return ray.intersectObjects(pick,false)[0]?.object.userData.tile}
renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,angle,elev,moved:false,pan:e.button===2||e.shiftKey,target:target.clone()};renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener('pointermove',e=>{if(!down)return;let dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.hypot(dx,dy)>6)down.moved=true;if(down.moved){if(down.pan){let scale=zoom/innerHeight;target.copy(down.target).add(new T.Vector3(-Math.cos(angle)*dx*scale-Math.sin(angle)*dy*scale,0,Math.sin(angle)*dx*scale-Math.cos(angle)*dy*scale))}else{angle=down.angle-dx*.008;elev=Math.max(.43,Math.min(1.48,down.elev+dy*.006))}camera()}});
renderer.domElement.addEventListener('pointerup',e=>{if(down&&!down.moved&&!down.pan&&performance.now()>=busyUntil){let k=getTile(e);if(k){selected=k;let stepped=false;if(mode==='move')stepped=advance(s,k);else build(s,k,mode);after(stepped)}}down=null});renderer.domElement.addEventListener('pointercancel',()=>down=null);renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(8,Math.min(48,zoom+e.deltaY*.018));resize()},{passive:false});
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
let last=performance.now(), tmp=new T.Vector3();
function tick(now){requestAnimationFrame(tick);let dt=Math.min(.1,(now-last)/1000);last=now;let active=dirty;for(let x of actors){if(!x.obj.visible||x.time>=1)continue;active=true;x.time=Math.min(1,x.time+dt*(x.speed||3.3));let t=x.time*x.time*(3-2*x.time);
 if(x.path){let n=x.path.length-1,v=x.time*n,i=Math.min(n-1,Math.floor(v)),f=Math.min(1,v-i);x.obj.position.lerpVectors(x.path[i],x.path[i+1],f);let d=x.path[i+1].clone().sub(x.path[i]);if(Math.hypot(d.x,d.z)>.01)x.obj.rotation.y=Math.atan2(d.x,d.z);x.obj.position.y+=Math.sin(Math.PI*f)*.12}
 else{x.obj.position.lerpVectors(x.from,x.to,t);x.obj.position.y+=Math.sin(Math.PI*x.time)*.24}}
 if(!active)return;dirty=false;
 for(let o of tags){if(o.who){tmp.copy(actors.find(x=>x.who===o.who).obj.position);tmp.y+=o.who==='p'?1.35:1.06;}else tmp.copy(o.p);tmp.project(cam);o.e.style.left=(tmp.x+1)*innerWidth/2+'px';o.e.style.top=(1-tmp.y)*innerHeight/2+'px';o.e.style.display=Math.abs(tmp.x)>1.1||Math.abs(tmp.y)>1.1?'none':''}
 renderer.render(scene,cam)}
function drawGuides(){
 const hex=(ctx,x,y,r,fill,stroke)=>{ctx.beginPath();for(let i=0;i<6;i++){let a=(i*60-90)*Math.PI/180;let px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=stroke;ctx.stroke()};
 const bush=(ctx,x,y)=>{for(const [dx,dy,r] of [[-7,2,8],[5,1,8],[0,-5,9]]){ctx.fillStyle='#679b57';ctx.beginPath();ctx.arc(x+dx,y+dy,r,0,Math.PI*2);ctx.fill()}ctx.fillStyle='#e9c96d';ctx.beginPath();ctx.arc(x+5,y-3,2.5,0,Math.PI*2);ctx.fill()};
 const tree=(ctx,x,y)=>{ctx.fillStyle='#957347';ctx.fillRect(x-2,y,4,13);ctx.fillStyle='#477f50';ctx.beginPath();ctx.moveTo(x,y-17);ctx.lineTo(x-11,y+5);ctx.lineTo(x+11,y+5);ctx.closePath();ctx.fill()};
 const rabbitIcon=(ctx,x,y,r=9)=>{ctx.fillStyle='#e5bd95';for(const dx of [-5,5]){ctx.beginPath();ctx.ellipse(x+dx,y-11,3.5,9,dx*.045,0,Math.PI*2);ctx.fill()}ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#4e453d';for(const dx of [-3.3,3.3]){ctx.beginPath();ctx.arc(x+dx,y-1,1.5,0,Math.PI*2);ctx.fill()}};
 let ctx=$('habitatGuide').getContext('2d');ctx.clearRect(0,0,220,81);
 hex(ctx,27,40,24,'#a9cd83','#c2a151');bush(ctx,27,40);hex(ctx,69,40,24,'#b7d192','#719965');tree(ctx,69,40);hex(ctx,151,40,24,'#a9cd83','#c2a151');bush(ctx,151,40);hex(ctx,193,40,24,'#b7d192','#719965');bush(ctx,193,40);ctx.fillStyle='#517b59';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillText('或',110,44);
 ctx=$('rangeGuide').getContext('2d');ctx.clearRect(0,0,220,116);
 const R=14;for(let q=-2;q<=2;q++)for(let r=-2;r<=2;r++){let d=Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));if(d>2)continue;hex(ctx,110+Math.sqrt(3)*R*(q+r/2),58+1.5*R*r,R-.45,d===0?'#e5c599':d===1?'#efb5a6':'#f4d4c5',d===0?'#bb8a64':'#d69c87');}
 rabbitIcon(ctx,110,58,8);
}
drawGuides();
const panelObserver=new ResizeObserver(()=>{const b=$('tools').getBoundingClientRect();$('log').style.bottom=(innerHeight-b.top+9)+'px';});panelObserver.observe($('tools'));drawBoard();refresh();requestAnimationFrame(tick);

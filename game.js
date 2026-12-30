import * as T from './vendor/three.module.min.js';
import {SoftwareRenderer} from './software.js';
const $=id=>document.getElementById(id), world=$('world');
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true});}catch(e){renderer=new SoftwareRenderer();}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;world.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#b2dce2');scene.fog=new T.Fog('#b2dce2',37,95);
const camera=new T.OrthographicCamera(-15,15,10,-10,.1,130);
scene.add(new T.HemisphereLight(0xe9fbff,0x708066,2.4));
const sun=new T.DirectionalLight(0xffe4bb,3.1);sun.position.set(-12,23,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:1,far:65});sun.shadow.normalBias=.035;scene.add(sun);
const mat=(c,opts={})=>new T.MeshStandardMaterial({color:c,roughness:.84,...opts});
const materials={grass:mat(0x8dbb72),sand:mat(0xe5c18c),rock:mat(0xb3bfb0),path:mat(0xd3ba91),soil:mat(0xa78b62),edge:mat(0x759965),wood:mat(0x9d6d45),leaf1:mat(0x558d65),leaf2:mat(0x82b477),leaf3:mat(0xafd382),stone:mat(0x879b98),gold:mat(0xfee38d,{metalness:.28,roughness:.35,emissive:0x9b4a0f,emissiveIntensity:.18}),white:mat(0xfff5df),blue:mat(0x456e9e),coral:mat(0xec9167),black:mat(0x30434c)};
const geo={hex:new T.CylinderGeometry(.985,.985,1,6),box:new T.BoxGeometry(1,1,1),rock:new T.DodecahedronGeometry(1,0),tree:new T.IcosahedronGeometry(1,renderer.software?0:1),sphere:new T.SphereGeometry(1,renderer.software?8:16,renderer.software?6:10),gem:new T.OctahedronGeometry(1),cone:new T.ConeGeometry(1,1,5),cyl:new T.CylinderGeometry(1,1,1,9)};
function mesh(g,m,p,x,y,z,sx=1,sy=sx,sz=sx){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
let seed=82;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const water=new T.Mesh(new T.PlaneGeometry(220,220),mat(0x76bbce,{roughness:.55}));water.rotation.x=-Math.PI/2;water.position.y=-.68;water.receiveShadow=true;scene.add(water);
// Wind ripples and pale tidal rings around the island.
const rippleMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.27});
const ripples=[];for(let i=0;i<105;i++){const a=rand()*Math.PI*2,r=4+rand()*33;const o=new T.Mesh(new T.PlaneGeometry(.45+rand()*1.9,.025+rand()*.03),rippleMat);o.rotation.x=-Math.PI/2;o.position.set(Math.cos(a)*r,-.665,Math.sin(a)*r);scene.add(o);ripples.push([o,rand()*6.28]);}
const map=new Map(),pick=[],crystals=[],dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]],key=(q,r)=>q+','+r;
function hex(q,r){return [Math.sqrt(3)*(q+r/2),r*1.5]}
function tree(p,x,z,sz=1){mesh(geo.cyl,materials.wood,p,x,.42*sz,z,.095*sz,.83*sz,.095*sz);mesh(geo.tree,materials.leaf1,p,x,.96*sz,z,.54*sz,.64*sz,.51*sz);mesh(geo.tree,materials.leaf2,p,x-.18*sz,1.19*sz,z+.03,.44*sz,.51*sz,.43*sz);mesh(geo.tree,materials.leaf3,p,x+.23*sz,1.06*sz,z-.1,.33*sz,.4*sz,.35*sz)}
function stones(p){for(let i=0;i<3;i++){let a=i*2.2;let o=mesh(geo.rock,materials.stone,p,Math.cos(a)*.53,.12,Math.sin(a)*.53,.21+rand()*.13,.2+rand()*.1,.22);o.rotation.y=rand()*3}}
function flower(p,x,z){mesh(geo.cyl,materials.leaf1,p,x,.07,z,.022,.14,.022);mesh(geo.sphere,materials.white,p,x,.15,z,.06,.035,.06);mesh(geo.sphere,materials.gold,p,x,.18,z,.025)}
function tile(q,r,h,type){const [x,z]=hex(q,r);let group=new T.Group();group.position.set(x,h,z);scene.add(group);let thickness=h+.68;let base=mesh(geo.hex,materials.soil,group,0,-thickness/2-.05,0,1,thickness,1);let top=mesh(geo.hex,materials[type],group,0,-.06,0,1,.15,1);const t={q,r,h,type,group,top,base,original:h,walkable:type!=='rock'};base.userData.tile=t;top.userData.tile=t;pick.push(top,base);map.set(key(q,r),t);let decor=new T.Group();group.add(decor);t.decor=decor;
if(type==='rock'){mesh(geo.rock,materials.stone,decor,0,.52,0,.65,.75,.62);mesh(geo.rock,materials.rock,decor,.38,.28,.2,.35,.37,.36)}
else if(type==='grass'&&rand()<.34&&!(q===0&&r===3)){tree(decor,-.37,-.24,.78+rand()*.45);if(rand()<.5)tree(decor,.44,-.08,.58);stones(decor)}
else if(type==='grass'){for(let j=0;j<3;j++){const a=rand()*6.28;flower(decor,Math.cos(a)*.65,Math.sin(a)*.65)}}
else if(type==='sand'&&rand()<.5)stones(decor);
return t}
for(let r=-4;r<=4;r++)for(let q=-5;q<=5;q++){const d=Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));if(d>4|| (d===4&&rand()<.34))continue;let type=d===4?'sand':rand()<.12?'rock':'grass';if(q===0||r===0||q+r===0|| (q===-1&&r>0)||['-2,1','2,-2','0,1','-1,-2','2,1'].includes(key(q,r))){type='path'}let h=.34+(r< -1?.42:0)+(q<-2?.24:0);if(type==='rock')h+=.35;tile(q,r,h,type)}
// Connected outposts and a small stepped causeway.
for(const [q,r,h] of [[0,4,.34],[0,5,.34],[1,4,.34],[1,5,.45],[0,6,.65],[-1,6,.65],[1,6,.65]])if(!map.has(key(q,r)))tile(q,r,h,'path');
const start=map.get('0,5');
const goal=map.get('0,-3')||map.get('0,-2');goal.decor.clear();const g=goal.decor;
mesh(geo.hex,materials.stone,g,0,.13,0,.69,.24,.69);
for(const x of [-.46,.46]){mesh(geo.box,materials.stone,g,x,.72,0,.22,1.12,.28);mesh(geo.box,materials.white,g,x,1.29,0,.32,.13,.37)}
mesh(geo.box,materials.stone,g,0,1.4,0,1.25,.23,.36);mesh(geo.gem,materials.gold,g,0,1.74,0,.29,.35,.29);
const gemTiles=['-2,1','2,-2','0,1','-1,-2','2,1'].map(k=>map.get(k)).filter(t=>t&&t.walkable);
for(const t of gemTiles){t.decor.clear();mesh(geo.cyl,materials.rock,t.decor,0,.12,0,.28,.2,.28);let o=mesh(geo.gem,materials.gold,t.decor,0,.55,0,.23,.36,.23);crystals.push({tile:t,o,got:false});}
$('tilecount').textContent=map.size;$('gems').textContent='0 / '+crystals.length;
function character(color){let group=new T.Group();scene.add(group);let body=new T.Group();group.add(body);const suit=mat(color);mesh(geo.sphere,suit,body,0,.49,0,.27,.33,.23);mesh(geo.box,materials.wood,body,0,.48,-.25,.31,.38,.17);mesh(geo.sphere,materials.white,body,0,.91,0,.27,.27,.27);mesh(geo.sphere,materials.black,body,-.09,.94,.226,.042,.052,.03);mesh(geo.sphere,materials.black,body,.09,.94,.226,.042,.052,.03);mesh(geo.cyl,suit,body,0,1.1,0,.29,.1,.29);mesh(geo.box,suit,body,0,1.08,.26,.31,.06,.22);const legs=[];for(const sign of [-1,1]){legs.push(mesh(geo.box,materials.black,body,sign*.13,.13,0,.17,.19,.24));mesh(geo.sphere,suit,body,sign*.3,.5,0,.11,.25,.11)}return {group,body,legs,tile:start,queue:[],move:null}}
const player=character(0x327f93);const bot=character(0xdd8469);bot.group.visible=false;bot.tile=map.get('0,0');player.group.position.copy(start.group.position);bot.group.position.copy(bot.tile.group.position);
const ring=new T.Mesh(new T.RingGeometry(.66,.75,48),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,opacity:.9}));ring.rotation.x=-Math.PI/2;scene.add(ring);
const hoverRing=new T.Mesh(new T.RingGeometry(.78,.84,6),new T.MeshBasicMaterial({color:0xffe7a2,side:T.DoubleSide}));hoverRing.rotation.x=-Math.PI/2;scene.add(hoverRing);hoverRing.visible=false;
let chosen=null,editing=false,botOn=false,topView=false,angle=.67,elevation=.78,zoom=15,steps=0;const target=new T.Vector3(0,.2,1.4);
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h);let a=w/h;let v=zoom*(a<1?1.15/a:1);camera.left=-v*a/2;camera.right=v*a/2;camera.top=v/2;camera.bottom=-v/2;camera.updateProjectionMatrix()}
function cam(){let r=30;camera.position.set(target.x+Math.sin(angle)*Math.cos(elevation)*r,target.y+Math.sin(elevation)*r,target.z+Math.cos(angle)*Math.cos(elevation)*r);camera.lookAt(target)}
zoom=21;resize();cam();addEventListener('resize',resize);
function path(from,to){if(!to?.walkable)return null;let list=[from],visited=new Map([[key(from.q,from.r),null]]);for(let i=0;i<list.length;i++){const t=list[i];if(t===to){const result=[];let cur=t;while(cur!==from){result.unshift(cur);cur=visited.get(key(cur.q,cur.r))}return result}for(let [a,b] of dirs){let n=map.get(key(t.q+a,t.r+b));if(!n||!n.walkable||Math.abs(n.h-t.h)>1.05||visited.has(key(n.q,n.r)))continue;visited.set(key(n.q,n.r),t);list.push(n)}}return null}
function route(c,t){const p=path(c.move?c.move.to:c.tile,t);if(p){c.queue=p;return true}return false}
const hint=s=>$('hint').textContent=s;
function select(t){chosen=t;$('selected').textContent=({grass:'草地',sand:'沙地',rock:'岩石',path:'道路'})[t.type]+' · 高度 '+t.h.toFixed(2);for(const id of ['raise','lower','rotate'])$(id).disabled=!editing;hoverRing.visible=true;hoverRing.position.set(t.group.position.x,t.h+.04,t.group.position.z)}
function height(delta){if(!chosen)return;const t=chosen;t.h=Math.max(.12,Math.min(2.4,t.h+delta));t.group.position.y=t.h;let thickness=t.h+.68;t.base.scale.y=thickness;t.base.position.y=-thickness/2-.05;select(t);for(const c of [player,bot])if(c.tile===t&&!c.move)c.group.position.y=t.h}
$('raise').onclick=()=>height(.3);$('lower').onclick=()=>height(-.3);$('rotate').onclick=()=>{if(chosen)chosen.decor.rotation.y+=Math.PI/3};
$('walk').onclick=()=>mode(false);$('edit').onclick=()=>mode(true);function mode(v){editing=v;$('walk').classList.toggle('active',!v);$('edit').classList.toggle('active',v);for(const id of ['raise','lower','rotate'])$(id).disabled=!v||!chosen;hint(v?'点击地块，再使用升高、降低或旋转装饰':'点击可通行地块，角色自动逐格移动')}
$('view').onclick=()=>{topView=!topView;elevation=topView?1.48:.78;$('view').textContent=topView?'斜俯视镜头':'俯视镜头';cam()};
$('ai').onclick=()=>{botOn=!botOn;bot.group.visible=botOn;$('ai').classList.toggle('active',botOn);hint(botOn?'AI 在独立寻找可通行路线':'AI 演示已暂停')};
$('reset').onclick=()=>location.reload();
const ray=new T.Raycaster(),mouse=new T.Vector2();let down=null;function tileAt(e){let b=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(mouse,camera);return ray.intersectObjects(pick,false)[0]?.object.userData.tile}
renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,angle,elevation,moved:false};renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener('pointermove',e=>{if(!down)return;let dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.hypot(dx,dy)>6)down.moved=true;if(down.moved){angle=down.angle-dx*.008;elevation=Math.max(.38,Math.min(1.48,down.elevation+dy*.006));cam()}});
renderer.domElement.addEventListener('pointerup',e=>{if(down&&!down.moved){const t=tileAt(e);if(t){select(t);if(!editing){if(!route(player,t))hint('无法通过：岩石、断路或高差过大');else hint('正在探索地块…')}}}down=null});
renderer.domElement.addEventListener('pointercancel',()=>down=null);renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(7,Math.min(32,zoom+e.deltaY*.012));resize()},{passive:false});
addEventListener('keydown',e=>{if(e.repeat)return;let index=['d','a','s','w','e','q'].indexOf(e.key.toLowerCase());if(index<0||editing||player.move)return;let [a,b]=dirs[index],t=map.get(key(player.tile.q+a,player.tile.r+b));if(t&&t.walkable&&Math.abs(t.h-player.tile.h)<=1.05){player.queue=[t];select(t)}});
function arrive(c){if(c!==player)return;steps++;for(const item of crystals){if(item.tile===c.tile&&!item.got){item.got=true;item.o.visible=false;const got=crystals.filter(x=>x.got).length;$('gems').textContent=got+' / '+crystals.length;hint('收集晶石！ '+got+' / '+crystals.length)}}if(c.tile===goal)hint('已到达遗迹！继续探索，或切换地形编辑。')}
function tickChar(c,dt){if(!c.move&&c.queue.length){let to=c.queue.shift();if(Math.abs(to.h-c.tile.h)>1.05){c.queue=[];return}c.move={from:c.tile.group.position.clone(),to,t:0};let diff=to.group.position.clone().sub(c.group.position);c.body.rotation.y=Math.atan2(diff.x,diff.z)}
if(c.move){const m=c.move;m.t=Math.min(1,m.t+dt*3.5);let x=m.t*m.t*(3-2*m.t);c.group.position.lerpVectors(m.from,m.to.group.position,x);c.group.position.y+=Math.sin(m.t*Math.PI)*.32;c.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(m.t*Math.PI*2+i*Math.PI)*.65);if(m.t>=1){c.tile=m.to;c.move=null;c.legs.forEach(l=>l.rotation.x=0);arrive(c)}}}
let last=performance.now(),botTimer=0,statsTime=0,frames=0;
function render(now){requestAnimationFrame(render);let dt=Math.min(.05,(now-last)/1000);last=now;tickChar(player,dt);if(botOn){tickChar(bot,dt);botTimer-=dt;if(botTimer<=0&&!bot.move&&!bot.queue.length){let available=[...map.values()].filter(t=>t.walkable&&t!==bot.tile);let dest=available[Math.floor(rand()*available.length)];route(bot,dest);botTimer=1.5}}
ring.position.set(player.group.position.x,player.tile.h+.055,player.group.position.z);
for(const [i,item] of crystals.entries())if(!item.got){item.o.rotation.y=now*.0013+i;item.o.position.y=.56+Math.sin(now*.003+i)*.08}
renderer.render(scene,camera);frames++;statsTime+=dt;if(statsTime>1){$('stats').textContent=Math.round(frames/statsTime)+' FPS · '+(renderer.software?'兼容渲染':'实时 WebGL');frames=0;statsTime=0}}
requestAnimationFrame(render);

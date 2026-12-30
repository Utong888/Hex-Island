import * as T from './vendor/three.module.min.js';
export class SoftwareRenderer{
constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d');this.shadowMap={};this.software=true}
setPixelRatio(){}
setSize(w,h){this.domElement.width=w;this.domElement.height=h;this.width=w;this.height=h}
render(scene,camera){
 const ctx=this.ctx,w=this.width,h=this.height;if(!w||!h)return;
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 let grd=ctx.createLinearGradient(0,0,w,h);grd.addColorStop(0,'#b6e4e4');grd.addColorStop(.5,'#a1d6dc');grd.addColorStop(1,'#7cbecb');ctx.fillStyle=grd;ctx.fillRect(0,0,w,h);
 const faces=[],v=new T.Vector3(),vec=new T.Vector3(),norm=new T.Vector3(),normalMat=new T.Matrix3(),sun=new T.Vector3(-.5,.83,.3).normalize(),camdir=new T.Vector3();camera.getWorldDirection(camdir);
 const baseColor=new T.Color();
 scene.traverseVisible(obj=>{
  if(!obj.isMesh||obj.geometry.type==='PlaneGeometry'&&obj.scale.x>10)return;
  const geom=obj.geometry,attr=geom.attributes.position;if(!attr)return;
  if(geom.type==='PlaneGeometry'&&geom.parameters.width>10)return;
  const mat=Array.isArray(obj.material)?obj.material[0]:obj.material;if(!mat?.color)return;
  const index=geom.index, count=index?index.count:attr.count;
  const p=[],world=[];for(let i=0;i<attr.count;i++){v.fromBufferAttribute(attr,i).applyMatrix4(obj.matrixWorld);world.push([v.x,v.y,v.z]);v.applyMatrix4(vp);p.push([(v.x+1)*w/2,(1-v.y)*h/2,v.z]);}
  if(geom.type==='PlaneGeometry'&&geom.parameters.width<3){const a=p[0],b=p[3];if(!a||!b)return;ctx.globalAlpha=.36;ctx.strokeStyle='#f1fffa';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.globalAlpha=1;return;}
  normalMat.getNormalMatrix(obj.matrixWorld);
  for(let i=0;i<count;i+=3){const ia=index?index.getX(i):i,ib=index?index.getX(i+1):i+1,ic=index?index.getX(i+2):i+2;let a=p[ia],b=p[ib],c=p[ic];if(!a||!b||!c)continue;let area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(area>=0&&mat.side!==T.DoubleSide)continue;if(Math.abs(area)<.015)continue;
   const aw=world[ia],bw=world[ib],cw=world[ic];v.set(bw[0]-aw[0],bw[1]-aw[1],bw[2]-aw[2]);vec.set(cw[0]-aw[0],cw[1]-aw[1],cw[2]-aw[2]);norm.crossVectors(v,vec).normalize();let light=mat.isMeshBasicMaterial?1:.72+.44*Math.max(0,norm.dot(sun));baseColor.copy(mat.color).multiplyScalar(light);const color='#'+baseColor.getHexString();faces.push([a,b,c,(a[2]+b[2]+c[2])/3,color,mat.opacity??1]);
  }
 });
 faces.sort((a,b)=>b[3]-a[3]);for(const [a,b,c,z,color,opacity] of faces){ctx.globalAlpha=opacity;ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=.55;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fill();ctx.stroke()}ctx.globalAlpha=1;
}}

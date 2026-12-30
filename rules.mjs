export const dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
export const key=(q,r)=>q+','+r;
export const names={bare:'裸地',plant:'植物',rock:'岩石',water:'水域'};
export const FLEE_RADIUS=2, ATTRACTION_RADIUS=3, BUILD_LIMIT=2, MAP_RADIUS=7, BOAR_RADIUS=5;
export const tileName=t=>t.type==='bare'?'泥土':({plant:['草地','灌木','森林'],rock:['碎石','岩丘','岩壁'],water:['水洼','池塘','深水']}[t.type][t.level-1]);
export const distance=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
export const adjacent=(s,t)=>dirs.map(([q,r])=>s.map.get(key(t.q+q,t.r+r))).filter(Boolean);
export function makeGame(seed=Date.now()){
 const map=new Map();
 for(let r=-MAP_RADIUS;r<=MAP_RADIUS;r++)for(let q=-MAP_RADIUS;q<=MAP_RADIUS;q++){if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))>MAP_RADIUS)continue;map.set(key(q,r),{q,r,type:'plant',level:1,h:1,ladder:false,resource:null});}
 const patch=(k,v)=>Object.assign(map.get(k),v);
 // Neutral soil can accept any first resource. Once built, its type is locked.
 for(const k of ['0,3','0,2','-1,2','1,1','-2,2','-3,2','-2,1','-3,1','0,0','1,0','2,-1','1,-1','0,-1','-1,-1','2,-2'])patch(k,{type:'bare',level:0});
 for(const k of ['-3,0','-2,-1','0,-3','1,-3','3,-2'])patch(k,{h:2});
 patch('-3,1',{h:3});patch('-2,1',{h:2});patch('0,-3',{h:3});
 for(const k of ['-3,0','2,-3','3,-3','3,-2','2,1'])patch(k,{type:'rock',level:2});
 patch('3,-1',{type:'rock',level:1});patch('2,0',{type:'plant',level:2});
 patch('-1,-2',{type:'plant',level:3});patch('1,2',{type:'plant',level:2});
 patch('-1,0',{type:'water',level:1});patch('-2,0',{type:'water',level:2});
 for(const [k,type,amount] of [['0,2','plant',4],['-1,2','rock',4],['1,1','water',3],['-2,2','soil',2],['-3,2','ladder',1],['-2,1','shovel',2]])patch(k,{resource:{type,amount}});
 for(const k of ['-4,3','-4,2','-3,3','1,3','2,2','3,1','4,0','4,-1','3,-4','2,-4','-1,-3','-2,-2'])patch(k,{type:'bare',level:0});
 for(const k of ['-4,0','-3,-1','-2,-2','-1,-3','1,-4','4,-3'])patch(k,{h:2});
 for(const k of ['-4,4','4,-4','-1,-3'])patch(k,{h:3});
 for(const k of ['-4,0','4,-3'])patch(k,{type:'rock',level:2});
 for(const k of ['3,0','3,1','-3,-1'])patch(k,{type:'plant',level:2});
 patch('-4,1',{type:'water',level:1,h:0});patch('-1,3',{type:'water',level:1,h:1});
 for(const [k,type,amount] of [['1,3','plant',4],['3,1','rock',4],['-4,3','shovel',3],['-3,3','soil',2],['2,2','water',3]])patch(k,{resource:{type,amount}});
 // Larger island: open routes, mountain ridges, lakes, clearings and resource zones.
 for(const t of map.values()){
   const d=distance(t,{q:0,r:0});if(d<=4)continue;
   const n=((t.q*73+t.r*137+10000)%19+19)%19;
   const hill=t.q<=-4&&t.r<=1||t.r<=-5&&t.q>=1;
   if(hill)t.h=n%4===0?3:2;
   if(n<4){t.type='bare';t.level=0}
   else if(n<7){t.type='plant';t.level=2}
   else if(n===7){t.type='plant';t.level=3}
   else if(n===8&&hill){t.type='rock';t.level=2}
 }
 for(const k of ['-5,4','-6,4','-6,5','-5,5','-4,5','-5,6','0,-6','1,-6','0,-5','-1,-5','-1,-4'])patch(k,{type:'water',level:1,h:0});
 for(const k of ['5,-5','6,-6','6,-5','5,-4','-6,1','-6,2','-5,1','-5,2','1,5','2,5','2,4','0,5'])patch(k,{type:'plant',level:2,h:1});
 // A fenced supply pocket, with a clear line to bait a charge.
 for(const k of ['-3,3','-2,3','0,3','1,3','2,3','3,3','4,3'])patch(k,{type:'bare',level:0,h:1});
 patch('-1,3',{type:'bare',level:0,h:1});
 patch('-3,3',{resource:null});
 patch('3,3',{fence:2});
 for(const k of ['3,2','4,2','3,4','5,2'])patch(k,{type:'rock',level:2,h:2,resource:null});
 patch('4,3',{resource:{type:'rock',amount:12}});
 for(const [k,type,amount] of [['-4,4','soil',3],['-6,2','plant',5],['-5,0','shovel',4],['-2,5','rock',5],['-1,6','plant',5],['0,6','shovel',4],['3,-6','rock',5],['4,-5','water',4],['5,-3','plant',5],['6,-2','soil',4],['-4,-2','ladder',2],['-3,-3','water',4],['2,-5','shovel',3]])patch(k,{resource:{type,amount},type:'bare',level:0,h:1});
 for(const k of ['5,-5','-5,2','1,-2'])patch(k,{type:'plant',level:1,h:1});
 return {map,p:'0,3',rabbits:[{id:'a1',pos:'1,-2'},{id:'a2',pos:'5,-5'},{id:'a3',pos:'-5,2'}].map((r,i)=>({...r,name:'兔子 '+(i+1),previous:null,behavior:'wander',caught:false})),boar:{pos:'-3,3',phase:'wander',dir:null,trail:[],hits:0,broken:0},rng:(seed>>>0)||1,turn:0,budget:BUILD_LIMIT,inv:{plant:0,rock:0,water:0,soil:0,shovel:0,ladder:0},won:false,log:'诱导豪猪撞开篱笆，获取资源；围捕三只兔子。'};
}
export const pos=(s,who)=>s.map.get(who==='p'?s.p:who==='boar'?s.boar.pos:s.rabbits.find(r=>r.id===who)?.pos);
export const rabbitAt=(s,k)=>s.rabbits.find(r=>!r.caught&&r.pos===k);
export function pass(s,from,to,animal=false){if(!from||!to||distance(from,to)!==1||to.fence)return false;if(to.type==='water'||to.type==='rock'&&(animal||to.level>=2))return false;if(Math.abs(from.h-to.h)>1&&!(from.ladder||to.ladder)&&!animal)return false;if(animal&&Math.abs(from.h-to.h)>1)return false;return true}
export function habitat(s,t){return t.type==='plant'&&t.level===2&&adjacent(s,t).some(n=>n.type==='plant'&&n.level>=2)}
export function exits(s,t){return adjacent(s,t).filter(n=>pass(s,t,n,true)&&key(n.q,n.r)!==s.p&&!rabbitAt(s,key(n.q,n.r))&&key(n.q,n.r)!==s.boar.pos)}
export function canCapture(s,r){return !!r&&!r.caught&&pass(s,pos(s,'p'),pos(s,r.id))&&exits(s,pos(s,r.id)).length===0}
export function canPlayerMove(s,t){return pass(s,pos(s,'p'),t)&&key(t.q,t.r)!==s.boar.pos}
function rand(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function weighted(s,options,weights){let r=rand(s)*weights.reduce((sum,x)=>sum+x,0);for(let i=0;i<options.length;i++){r-=weights[i];if(r<0)return options[i]}return options.at(-1)}
export function animalStep(s,r){
 if(r.caught)return;
 const a=pos(s,r.id),p=pos(s,'p'),options=exits(s,a);
 if(!options.length){r.behavior='blocked';return}
 const old=r.pos, fleeing=distance(a,p)<=FLEE_RADIUS;
 let next;
 if(fleeing){
   const max=Math.max(...options.map(t=>distance(t,p)));
   const best=options.filter(t=>distance(t,p)===max);
   next=weighted(s,best,best.map(t=>key(t.q,t.r)===r.previous?.3:1));
   r.behavior='flee';
 }else{
   const local=[...s.map.values()].filter(t=>habitat(s,t)&&distance(a,t)<=ATTRACTION_RADIUS);
   const attraction=t=>local.reduce((sum,h)=>sum+([3.2,1.8,.65,.18][distance(t,h)]||0),0);
   const weights=options.map(t=>{
      let w=1+attraction(t)+(habitat(s,t)?1.8:0)+(t.type==='plant'&&t.level>=2?.35:0);
      if(key(t.q,t.r)===r.previous)w*=.55;
      return w;
   });
   next=weighted(s,options,weights);
   r.behavior=local.length?'roam':'wander';
 }
 r.previous=old;r.pos=key(next.q,next.r);
}
function straightDir(a,b){
 const d=distance(a,b);if(!d)return null;
 return dirs.find(([q,r])=>a.q+q*d===b.q&&a.r+r*d===b.r)||null;
}
function boarPass(a,b){return !!b&&Math.abs(a.h-b.h)<=1&&b.type!=='water'&&b.type!=='rock'&&!(b.type==='plant'&&b.level===3)}
export function chargePath(s,dir=s.boar.dir){
 if(!dir)return [];
 let a=pos(s,'boar'),path=[];
 while(a){
   const b=s.map.get(key(a.q+dir[0],a.r+dir[1]));
   if(!boarPass(a,b))break;
   path.push(b);
   if(b.fence||rabbitAt(s,key(b.q,b.r)))break;
   a=b;
 }
 return path;
}
export function boarStep(s){
 const b=s.boar,p=pos(s,'p'),a=pos(s,'boar');b.trail=[];
 if(b.phase==='windup'){
   let msg='豪猪沿锁定路线冲撞。';
   for(const t of chargePath(s)){
     const k=key(t.q,t.r);
     if(t.fence){t.fence--;const traveled=[key(a.q,a.r),...b.trail];for(let i=traveled.length-2;i>=Math.max(0,traveled.length-3);i--){b.pos=traveled[i];b.trail.push(b.pos)}if(!t.fence){b.broken++;msg='豪猪撞碎篱笆！资源通道已开启。'}else msg='豪猪撞坏篱笆一部分，再撞一次即可开启通道。';break}
     if(rabbitAt(s,k)){msg='豪猪遇到兔子，停止冲撞。';break}
     if(k===s.p){b.hits++;msg='被豪猪撞到了！本次实验只记录受撞次数。';break}
     b.pos=k;b.trail.push(k);
   }
   b.phase='recover';b.dir=null;return msg;
 }
 if(b.phase==='recover'){b.phase='wander';return '豪猪结束休整。'}
 const dir=straightDir(a,p),d=distance(a,p);
 if(dir&&d<=BOAR_RADIUS&&chargePath(s,dir).some(t=>key(t.q,t.r)===s.p)){
   b.phase='windup';b.dir=dir;return '豪猪已锁定直线！下一回合避开红色区域。';
 }
 let opts=adjacent(s,a).filter(t=>boarPass(a,t)&&!t.fence&&key(t.q,t.r)!==s.p&&!rabbitAt(s,key(t.q,t.r)));
 if(!opts.length)return '';
 // When close but not aligned, move toward a position that can lock a straight line.
 if(d<=BOAR_RADIUS){
   const score=t=>distance(t,p)+(straightDir(t,p)?-1:0);
   let min=Math.min(...opts.map(score));opts=opts.filter(t=>score(t)===min);
 }
 const next=opts[Math.floor(rand(s)*opts.length)];b.pos=key(next.q,next.r);return '';
}
export function advance(s,where=null){
 if(s.won)return false;
 let capture='',pushed=null;
 if(where){const t=s.map.get(where),r=rabbitAt(s,where);
   if(!t||!canPlayerMove(s,t)){s.log='无法移动：请选择相邻且可通行的地块。';return false}
   if(r&&canCapture(s,r)){r.caught=true;r.behavior='caught';capture='成功捕获 '+r.name+'！ '}
   s.p=where;
   if(r&&!r.caught){animalStep(s,r);pushed=r.id;capture=r.name+' 跳向邻格逃离。 '}
 }
 let t=pos(s,'p'),collect='';if(t.resource){let {type,amount}=t.resource;s.inv[type]+=amount;t.resource=null;collect='采集 '+labels[type]+' ×'+amount+'。'}
 s.turn++;s.budget=BUILD_LIMIT;
 for(let i=0;i<s.rabbits.length;i++){const r=s.rabbits[(i+s.turn-1)%s.rabbits.length];if(r.id!==pushed)animalStep(s,r)}
 const boar=boarStep(s);
 s.won=s.rabbits.every(r=>r.caught);
 const active=s.rabbits.filter(r=>!r.caught);
 s.log=capture+collect+(s.won?'全部捕获，关卡完成！':boar|| (active.some(r=>r.behavior==='blocked')?'有兔子被困住了，靠近并进入它的地块捕获。':'剩余 '+active.length+' 只兔子已行动。'));return true
}
export const labels={plant:'种子',rock:'石块',water:'水源',soil:'泥土',shovel:'铲子',ladder:'梯子'};
export function build(s,k,tool){
 const t=s.map.get(k), resource=tool==='clear'?'shovel':tool;
 if(s.won)return false;
 if(!t||!s.inv[resource]){s.log='该资源不足，先去采集。';return false}
 if(!s.budget){s.log='本回合两次构筑已用完，移动或等待进入下一回合。';return false}
 if(t.fence){s.log='篱笆只能由豪猪撞毁。';return false}
 if(rabbitAt(s,k)||k===s.p||k===s.boar.pos){s.log='不可改变角色或动物脚下地块。';return false}
 if(tool==='clear'){if(t.type!=='plant'||t.level!==1){s.log='只能铲除一级草地，灌木、森林和其他地形不能直接清除。';return false}t.type='bare';t.level=0;}
 else if(tool==='soil'||tool==='shovel'){const next=t.h+(tool==='soil'?1:-1);if(next>3||next<0||t.type==='water'&&next>1){s.log='无法继续改变高度，水域只能位于低地。';return false}t.h=next;if(tool==='shovel'&&t.type==='plant'&&t.level===1){t.type='bare';t.level=0;}}
 else if(tool==='ladder'){if(t.ladder){s.log='该处已有梯子。';return false}t.ladder=true;}
 else {
   if(!['plant','rock','water'].includes(tool)){s.log='无效资源。';return false}
   if(t.type!=='bare'&&t.type!==tool){s.log='已有'+names[t.type]+'，只能叠加同类型资源。请在裸地构筑新地形。';return false}
   if(tool==='water'&&t.h>1){s.log='水域只能构筑在低地。先用铲子降低地势。';return false}
   if(t.type===tool){if(t.level>=3){s.log='该地形已达到最高等级。';return false}t.level++}
   else{t.type=tool;t.level=1}
 }
 s.inv[resource]--;s.budget--;s.log='构筑完成：'+tileName(t)+'。动物将在下一回合行动。';return true
}

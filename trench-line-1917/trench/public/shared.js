export const W={
 smg:{name:'MP18',dmg:24,rpm:480,mag:32,reserve:128,reload:2.4,spread:.03,kick:.012,auto:1},
 rifle:{name:'Lee-Enfield',dmg:70,rpm:50,mag:10,reserve:50,reload:2.8,spread:.012,kick:.05},
 lewis:{name:'Lewis Gun',dmg:28,rpm:520,mag:47,reserve:141,reload:4,spread:.045,kick:.014,auto:1},
 scoped:{name:'Scoped Mauser',dmg:90,rpm:38,mag:5,reserve:30,reload:3,spread:.004,kick:.07,zoom:22},
 pistol:{name:'Webley',dmg:34,rpm:200,mag:6,reserve:36,reload:2,spread:.025,kick:.03}};
export const CLASSES={
 assault:{gun:'smg',ability:'Grenade',cd:12},
 medic:{gun:'rifle',ability:'Heal nearby',cd:15},
 support:{gun:'lewis',ability:'Resupply nearby',cd:18},
 scout:{gun:'scoped',ability:'Flare: reveal enemies',cd:25}};
// Maps: boxes are [x,z,width,depth,height,base,type]. Add maps here.
const b=[],wire=[];
const add=(x,z,w,d,h,y=0,t='bag')=>b.push([x,z,w,d,h,y,t]);
for(const s of[1,-1]){
 for(const z of[30,14]) for(const x of[-23,-8,8,23]) add(x,s*z,11,1,1.4);
 for(const x of[-15,16]){add(x-2.5,s*23,.6,5,2.4,0,'wood');add(x+2.5,s*23,.6,5,2.4,0,'wood');add(x,s*25.5,5.6,.6,2.4,0,'wood');add(x,s*23,6,5.6,.5,2.4,'wood');}
 for(const x of[-18,0,18]) wire.push([x,s*9,10,1.5]);
}
for(const[x,z]of[[-20,3],[-9,-4],[0,2],[11,-2],[22,4]]) add(x,z,3,2,1.2,0,'mud');
for(const x of[-31,31]) add(x,0,1,92,4,0,'mud');
for(const z of[-46,46]) add(0,z,63,1,4,0,'mud');
export const MAP={boxes:b,wire};
export function blocked(x,z){return b.some(([bx,bz,w,d,,y])=>y<1.2&&Math.abs(x-bx)<w/2+.4&&Math.abs(z-bz)<d/2+.4)}
export function rayBox(o,d,min,max){let a=0,z=1e9;for(let i=0;i<3;i++){const inv=1/(d[i]||1e-9);let p=(min[i]-o[i])*inv,q=(max[i]-o[i])*inv;if(p>q)[p,q]=[q,p];a=Math.max(a,p);z=Math.min(z,q);}return a<=z?a:Infinity}
export function wallDist(o,d){let t=d[1]<0?-o[1]/d[1]:200;for(const[x,z,w,dp,h,y]of b)t=Math.min(t,rayBox(o,d,[x-w/2,y,z-dp/2],[x+w/2,y+h,z+dp/2]));return t}

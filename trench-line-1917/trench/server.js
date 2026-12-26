import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
import {WebSocketServer} from 'ws';
import {W,CLASSES,blocked,rayBox,wallDist} from './public/shared.js';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'public'),LIMIT=40,TIME=600,TICK=.05;
const server=http.createServer((q,r)=>{const n=q.url.split('?')[0],f=path.join(root,path.normalize(n==='/'?'index.html':n));
 if(!f.startsWith(root))return r.writeHead(403).end();
 fs.readFile(f,(e,d)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});r.end(d)})});
const lobbies=new Map();let nid=1;
const now=()=>Date.now()/1000,rnd=(a,b)=>a+Math.random()*(b-a);
const send=(p,m)=>p.ws?.readyState===1&&p.ws.send(JSON.stringify(m));
const all=(l,m)=>l.players.forEach(p=>send(p,m));
const eye=p=>[p.x,p.crouch?1:1.65,p.z];
function arm(p){const g=[CLASSES[p.cls].gun,'pistol'];p.guns=g;p.mag=g.map(k=>W[k].mag);p.res=g.map(k=>W[k].reserve);p.slot=0;p.reload=0;p.next=0}
function spawn(p){arm(p);p.hp=100;p.down=0;p.revive=0;p.helper=null;let x,z=p.team?-38:38;do x=rnd(-25,25);while(blocked(x,z));
 Object.assign(p,{x,z,yaw:p.team?Math.PI:0,pitch:0,crouch:false,moved:now()});send(p,{t:'spawn',x,z,yaw:p.yaw})}
function smaller(l){const n=[0,0];l.players.forEach(p=>n[p.team]++);return n[0]<=n[1]?0:1}
function addPlayer(l,ws,name){const p={id:nid++,ws,name,team:smaller(l),cls:'assault',k:0,d:0,hp:0,x:0,z:0,yaw:0,pitch:0,cd:0,dead:true,down:0};arm(p);l.players.set(p.id,p);return p}
function hurt(l,v,dmg,by,how){if(l.over||v.hp<=0||v.dead)return;v.hp-=dmg;send(v,{t:'hurt'});
 if(v.hp>0)return;v.hp=0;v.down=now()+8;v.d++;
 if(by&&by.team!==v.team){by.k++;l.score[by.team]++}
 all(l,{t:'kill',a:by?.name||'Artillery',at:by?.team,v:v.name,vt:v.team,how});
 if(by&&l.score[by.team]>=LIMIT)finish(l)}
function finish(l){l.over=now()+10;const[a,b]=l.score;all(l,{t:'over',winner:a===b?-1:a>b?0:1})}
function shoot(l,p,dir,ads){const t=now(),s=p.slot,g=W[p.guns[s]];
 if(p.hp<=0||p.dead||l.over||t<p.next||t<p.reload||p.mag[s]<=0)return;
 p.next=t+60/g.rpm*.9;p.mag[s]--;
 const sp=g.spread*(ads?.25:1)*(p.crouch?.7:1),d=dir.map(v=>v+rnd(-sp,sp)),len=Math.hypot(...d)||1;d.forEach((v,i)=>d[i]=v/len);
 const o=eye(p);let best=wallDist(o,d),hit=null,head=false;
 for(const e of l.players.values()){if(e.team===p.team||e.hp<=0||e.dead)continue;const top=e.crouch?1.25:1.85;
  const k=rayBox(o,d,[e.x-.4,0,e.z-.4],[e.x+.4,top,e.z+.4]);if(k<best){best=k;hit=e;head=o[1]+d[1]*k>top-.35}}
 all(l,{t:'shot',id:p.id,o,end:o.map((v,i)=>v+d[i]*best),gun:p.guns[s]});
 if(hit){send(p,{t:'hit',head});hurt(l,hit,g.dmg*(head?2:1),p,g.name)}}
function blast(l,x,z,by){all(l,{t:'boom',x,z});for(const e of l.players.values()){const r=Math.hypot(e.x-x,e.z-z);
 if(r<6&&(!by||e.team!==by.team||e===by)&&wallDist([x,.8,z],[(e.x-x)/(r||1),0,(e.z-z)/(r||1)])>=r-.4)hurt(l,e,130*(1-r/6),by===e?null:by,'blast')}}
function ability(l,p){const t=now(),c=CLASSES[p.cls];if(p.hp<=0||p.dead||t<p.cd)return;p.cd=t+c.cd;
 const near=[...l.players.values()].filter(e=>e.team===p.team&&e.hp>0&&!e.dead&&Math.hypot(e.x-p.x,e.z-p.z)<7);
 if(p.cls==='medic')near.forEach(e=>e.hp=Math.min(100,e.hp+60));
 if(p.cls==='support')near.forEach(e=>e.res=e.guns.map(k=>W[k].reserve));
 if(p.cls==='scout')l.flare[p.team]=t+6;
 if(p.cls==='assault'){const x=p.x-Math.sin(p.yaw)*12,z=p.z-Math.cos(p.yaw)*12;l.timers.push({at:t+1.2,f:()=>blast(l,x,z,p)})}}
function bot(l,p){const foes=[...l.players.values()].filter(e=>e.team!==p.team&&e.hp>0&&!e.dead);
 const e=foes.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(!e)return;
 const dx=e.x-p.x,dz=e.z-p.z,r=Math.hypot(dx,dz)||1,o=eye(p),dir=[dx/r,(1.3-o[1])/r,dz/r];
 p.yaw=Math.atan2(-dx,-dz);
 if(r<40&&wallDist(o,dir)>r){if(!p.mag[0]&&now()>p.reload)reload(p);if(Math.random()<.06)shoot(l,p,dir.map(v=>v+rnd(-.04,.04)),false);return}
 for(const a of[0,.9,-.9,1.7,-1.7]){const q=Math.atan2(dz,dx)+a,x=p.x+Math.cos(q)*3*TICK,z=p.z+Math.sin(q)*3*TICK;if(!blocked(x,z)){p.x=x;p.z=z;break}}}
function reload(p){const s=p.slot,g=W[p.guns[s]];if(now()<p.reload||p.mag[s]>=g.mag||!p.res[s])return;p.reload=now()+g.reload;p.pending=s}
setInterval(()=>{const t=now();for(const l of lobbies.values()){
 if(l.over&&t>l.over){l.over=0;l.score=[0,0];l.end=t+TIME;l.players.forEach(p=>{p.k=p.d=0;if(!p.dead)spawn(p)})}
 else if(!l.over&&t>l.end)finish(l);
 l.timers=l.timers.filter(q=>q.at>t||(q.f(),false));
 if(!l.over&&t>l.shell){l.shell=t+rnd(4,10);const x=rnd(-28,28),z=rnd(-10,10);all(l,{t:'incoming'});l.timers.push({at:t+1.5,f:()=>blast(l,x,z,null)})}
 for(const p of l.players.values()){
  if(p.dead)continue;
  if(p.reload&&t>=p.reload){const s=p.pending,n=Math.min(W[p.guns[s]].mag-p.mag[s],p.res[s]);p.mag[s]+=n;p.res[s]-=n;p.reload=0}
  if(p.hp<=0){const h=l.players.get(p.helper);
   if(h&&h.hp>0&&Math.hypot(h.x-p.x,h.z-p.z)<2.5){p.revive+=TICK;if(p.revive>=(h.cls==='medic'?1:3)){p.hp=50;p.revive=0;p.helper=null}}
   else{p.revive=0;if(t>p.down)spawn(p)}}
  else if(!p.ws&&!l.over)bot(l,p)}
 const list=[...l.players.values()].map(p=>({id:p.id,n:p.name,team:p.team,cls:p.cls,x:p.x,z:p.z,yaw:p.yaw,crouch:p.crouch,hp:Math.ceil(p.hp),dead:p.dead,k:p.k,d:p.d}));
 for(const p of l.players.values())if(p.ws)send(p,{t:'snap',list,score:l.score,time:Math.max(0,l.end-t),flare:l.flare[p.team]>t,me:{mag:p.mag[p.slot],res:p.res[p.slot],gun:p.guns[p.slot],reloading:p.reload>t,cd:Math.max(0,Math.ceil(p.cd-t))}})
}},TICK*1000);
new WebSocketServer({server,maxPayload:2048}).on('connection',ws=>{let l,p;
 const leave=()=>{if(!l)return;l.players.delete(p.id);if(![...l.players.values()].some(q=>q.ws))lobbies.delete(l.code);l=null};
 ws.on('close',leave);ws.on('error',()=>{});
 ws.on('message',raw=>{try{const m=JSON.parse(raw),t=now();
  if(m.t==='list')return ws.send(JSON.stringify({t:'lobbies',list:[...lobbies.values()].filter(x=>x.public).map(x=>({code:x.code,n:[...x.players.values()].filter(q=>q.ws).length}))}));
  if(m.t==='create'||m.t==='join'){leave();const name=String(m.name||'Soldier').slice(0,16);
   if(m.t==='create'){const code=Math.random().toString(36).slice(2,7).toUpperCase();
    l={code,public:!!m.public,players:new Map(),score:[0,0],end:t+TIME,over:0,timers:[],shell:t+8,flare:[0,0]};lobbies.set(code,l)}
   else l=lobbies.get(String(m.code).toUpperCase());
   if(!l||[...l.players.values()].filter(q=>q.ws).length>=16){l=null;return ws.send(JSON.stringify({t:'error',msg:'Lobby not found or full'}))}
   p=addPlayer(l,ws,name);
   if(m.t==='create')for(let i=0;i<Math.min(12,m.bots|0);i++){const q=addPlayer(l,null,'[BOT] '+(i+1));q.dead=false;spawn(q)}
   return send(p,{t:'joined',id:p.id,code:l.code})}
  if(!l)return;
  if(m.t==='setup'&&(p.dead||p.hp<=0)){if(CLASSES[m.cls]&&Object.hasOwn(CLASSES,m.cls))p.cls=m.cls;if(p.dead&&(m.team===0||m.team===1))p.team=m.team}
  if(m.t==='deploy'&&p.dead){p.dead=false;spawn(p)}
  if(p.dead||p.hp<=0)return;
  if(m.t==='state'&&[m.x,m.z,m.yaw,m.pitch].every(Number.isFinite)){
   const max=8*Math.min(.5,t-p.moved)+.3;p.moved=t;p.yaw=m.yaw;p.pitch=m.pitch;p.crouch=!!m.crouch;
   if(Math.hypot(m.x-p.x,m.z-p.z)<=max&&!blocked(m.x,m.z)){p.x=m.x;p.z=m.z}else send(p,{t:'spawn',x:p.x,z:p.z,yaw:p.yaw})}
  if(m.t==='fire'&&Array.isArray(m.dir)&&m.dir.length===3&&m.dir.every(Number.isFinite))shoot(l,p,m.dir,!!m.ads);
  if(m.t==='reload')reload(p);
  if(m.t==='switch'&&(m.slot===0||m.slot===1)){p.slot=m.slot;p.reload=0}
  if(m.t==='ability')ability(l,p);
  if(m.t==='revive'){for(const e of l.players.values()){if(e.helper===p.id)e.helper=null;if(m.on&&e.team===p.team&&e.hp<=0&&!e.dead&&Math.hypot(e.x-p.x,e.z-p.z)<2.5)e.helper=p.id}}
 }catch(e){console.error(e.message)}})});
server.listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)));

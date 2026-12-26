import * as THREE from 'three';
import {W,CLASSES,MAP,blocked} from './shared.js';
import {buildWorld,soldier,mesh} from './world.js';import {play,audio} from './audio.js';
const $=id=>document.getElementById(id),renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.prepend(renderer.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,1,.05,200);cam.rotation.order='YXZ';scene.add(cam);buildWorld(scene);
const resize=()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};onresize=resize;resize();
const gun=new THREE.Group();cam.add(gun);mesh(.07,.1,.55,0x4a2f18,0,0,0,gun);mesh(.035,.035,.55,0x222222,0,.05,-.4,gun);
const me={x:0,z:38,yaw:0,pitch:0,hp:0,dead:true},keys={},others=new Map(),fx=[];
let ws,id,snap,ads=false,crouch=false,trigger=false,slot=0,lastShot=0,sentAt=0,recoil=0,msgTimer;
const tx=m=>ws?.readyState===1&&ws.send(JSON.stringify(m));
const note=s=>{$('msg').textContent=s;clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('msg').textContent='',2500)};
function connect(first){if(ws?.readyState===1)return tx(first);ws=new WebSocket(location.origin.replace('http','ws'));
 ws.onopen=()=>tx(first);ws.onmessage=e=>handle(JSON.parse(e.data));ws.onclose=()=>{alert('Disconnected from server');location.reload()}}
const name=()=>$('name').value;
$('create').onclick=()=>connect({t:'create',name:name(),public:$('public').checked,bots:+$('bots').value});
$('join').onclick=()=>connect({t:'join',name:name(),code:$('code').value});
$('refresh').onclick=()=>connect({t:'list'});
$('deploy').onclick=()=>{tx({t:'setup',team:+$('team').value,cls:$('cls').value});tx({t:'deploy'});play('click');document.activeElement.blur();setPlaying(true);lock()};
$('quit').onclick=()=>location.reload();
$('vol').oninput=e=>audio.vol=+e.target.value;
let playing=false,locked=false;
function setPlaying(on){playing=on;$('lobby').hidden=on;if(!on){trigger=ads=false;for(const k in keys)keys[k]=false}}
function lock(){try{renderer.domElement.requestPointerLock()?.catch(()=>note('Mouse not captured. Click the game to try again.'))}catch{}}
document.onpointerlockchange=()=>{const on=!!document.pointerLockElement;if(on||locked)setPlaying(on);locked=on};
function handle(m){
 if(m.t==='error')alert(m.msg);
 if(m.t==='lobbies'){$('list').replaceChildren(...m.list.map(l=>{const b=document.createElement('button');b.textContent=`Join ${l.code} (${l.n} players)`;b.onclick=()=>connect({t:'join',name:name(),code:l.code});return b}));if(!m.list.length)$('list').textContent='No public matches. Create one.'}
 if(m.t==='joined'){id=m.id;$('menu').hidden=true;$('lobby').hidden=$('hud').hidden=false;$('title').textContent='Lobby code '+m.code}
 if(m.t==='spawn'){const far=Math.hypot(m.x-me.x,m.z-me.z)>5;me.x=m.x;me.z=m.z;if(far||me.hp<=0){me.yaw=m.yaw;me.pitch=0;slot=0}}
 if(m.t==='snap')update(m);
 if(m.t==='shot'){play('shot',Math.hypot(m.o[0]-me.x,m.o[2]-me.z));const a=new THREE.Vector3(...m.o);a.y-=.15;
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,new THREE.Vector3(...m.end)]),new THREE.LineBasicMaterial({color:0xffd88a}));scene.add(line);fx.push({o:line,life:.06})}
 if(m.t==='incoming')play('whistle');
 if(m.t==='boom'){play('boom',Math.hypot(m.x-me.x,m.z-me.z));for(let i=0;i<24;i++){const fire=i<6,s=new THREE.Mesh(new THREE.IcosahedronGeometry(fire?.8:.5),new THREE.MeshBasicMaterial({color:fire?0xffa030:i%2?0x4a4035:0x2e2418,transparent:true}));
   s.position.set(m.x,.5,m.z);scene.add(s);fx.push({o:s,life:fire?.25:2,v:new THREE.Vector3((Math.random()-.5)*4,Math.random()*3,(Math.random()-.5)*4),smoke:1})}}
 if(m.t==='hurt'){$('hurt').style.opacity=1;setTimeout(()=>$('hurt').style.opacity=0,200)}
 if(m.t==='hit'){$('cross').textContent=m.head?'✖':'×';setTimeout(()=>$('cross').textContent='+',150)}
 if(m.t==='kill'){const d=document.createElement('p');d.style.margin=0;d.textContent=`${m.a} [${m.how}] ${m.v}`;$('feed').append(d);setTimeout(()=>d.remove(),5000)}
 if(m.t==='over')note(m.winner<0?'Draw':`${m.winner?'Central Powers':'Entente'} win. Next round in 10 seconds.`)}
function update(m){snap=m;const seen=new Set();
 for(const p of m.list){if(p.id===id){me.hp=p.hp;me.dead=p.dead;me.team=p.team;continue}
  seen.add(p.id);let o=others.get(p.id);if(o&&o.team!==p.team){scene.remove(o.g);o=null}
  if(!o){o={g:soldier(p.team),team:p.team};o.g.position.set(p.x,0,p.z);o.mark=mesh(.15,.15,.15,0x66ccff,0,2.2,0,o.g);others.set(p.id,o);scene.add(o.g)}
  o.p=p;o.g.visible=!p.dead;
  const enemy=p.team!==me.team;o.mark.visible=!enemy||m.flare;o.mark.material.color.set(enemy?0xff3020:p.hp?0x66ccff:0xffffff);o.mark.material.depthTest=false}
 for(const[k,o]of others)if(!seen.has(k)){scene.remove(o.g);others.delete(k)}
 const s=Math.floor(m.time),a=m.me;
 $('top').textContent=`Entente ${m.score[0]}   ${s/60|0}:${String(s%60).padStart(2,'0')}   ${m.score[1]} Central Powers (first to 40)`;
 $('hp').textContent=me.dead?'':me.hp?`Health ${me.hp}`:'Down: wait for a revive or respawn';
 $('ammo').innerHTML='';$('ammo').textContent=`${W[a.gun].name} ${a.reloading?'reloading':a.mag+' / '+a.res}  |  ${CLASSES[$('cls').value].ability} ${a.cd||'ready'}`;
 $('roster').textContent=m.list.map(p=>`${p.n} (${p.team?'Central':'Entente'}, ${p.cls})`).join('\n');
 $('board').textContent=[0,1].map(t=>(t?'Central Powers':'Entente')+'\n'+m.list.filter(p=>p.team===t).sort((x,y)=>y.k-x.k).map(p=>`${p.n.padEnd(18)}${p.k} K  ${p.d} D`).join('\n')).join('\n\n')}
onkeydown=e=>{if(!playing)return;if(e.code==='Escape')return setPlaying(false);e.preventDefault();keys[e.code]=true;if(e.repeat)return;
 if(e.code==='KeyC')crouch=!crouch;if(e.code==='KeyR')tx({t:'reload'});if(e.code==='KeyQ')tx({t:'ability'});
 if(e.code==='KeyE')tx({t:'revive',on:true});if(e.code==='Tab')$('board').hidden=false;
 if(e.code==='Digit1'||e.code==='Digit2'){slot=e.code==='Digit2'?1:0;tx({t:'switch',slot})}};
onkeyup=e=>{keys[e.code]=false;if(e.code==='KeyE')tx({t:'revive',on:false});if(e.code==='Tab')$('board').hidden=true};
onmousedown=e=>{if(!playing)return;if(!locked)lock();if(e.button===2)ads=true;if(e.button===0){trigger=true;fire()}};
onmouseup=e=>{if(e.button===2)ads=false;if(e.button===0)trigger=false};oncontextmenu=e=>e.preventDefault();
onmousemove=e=>{if(!playing)return;const s=.002*$('sens').value*(ads?.5:1);me.yaw-=e.movementX*s;me.pitch=Math.max(-1.4,Math.min(1.4,me.pitch-e.movementY*s))};
function fire(){const a=snap?.me,t=performance.now();if(!a||!me.hp||me.dead)return;const g=W[a.gun];
 if(t-lastShot<60000/g.rpm)return;if(!a.mag||a.reloading){play('click');tx({t:'reload'});trigger=false;return}
 lastShot=t;tx({t:'fire',dir:cam.getWorldDirection(new THREE.Vector3()).toArray(),ads});recoil+=g.kick;me.pitch+=g.kick*(ads?.4:.7)}
let last=performance.now();
renderer.setAnimationLoop(t=>{const dt=Math.min(.05,(t-last)/1000);last=t;
 if(me.hp&&!me.dead){const f=(keys.KeyW?1:0)-(keys.KeyS?1:0),r=(keys.KeyD?1:0)-(keys.KeyA?1:0),n=Math.hypot(f,r)||1;
  let v=crouch?2.2:keys.ShiftLeft&&f>0&&!ads?7:4.2;if(MAP.wire.some(([x,z,w,d])=>Math.abs(me.x-x)<w/2&&Math.abs(me.z-z)<d))v*=.35;
  const s=Math.sin(me.yaw),c=Math.cos(me.yaw),x=me.x+(-s*f+c*r)/n*v*dt,z=me.z+(-c*f-s*r)/n*v*dt;
  if(!blocked(x,me.z))me.x=x;if(!blocked(me.x,z))me.z=z;
  if(trigger&&W[snap.me.gun].auto)fire();
  if(t-sentAt>50){sentAt=t;tx({t:'state',x:me.x,z:me.z,yaw:me.yaw,pitch:me.pitch,crouch})}}
 cam.position.set(me.x,me.dead?9:!me.hp?.35:crouch?1:1.65,me.z);cam.rotation.set(me.pitch,me.yaw,0);
 recoil*=Math.exp(-10*dt);const zoom=ads&&W[snap?.me.gun]?.zoom;cam.fov+=((ads?zoom||52:75)-cam.fov)*Math.min(1,dt*12);cam.updateProjectionMatrix();
 gun.visible=me.hp>0&&!me.dead&&!zoom;gun.position.set(ads?0:.22,ads?-.11:-.22,-.55+recoil);gun.scale.z=slot?.5:1;
 for(const o of others.values()){const p=o.p,k=Math.min(1,dt*14);o.g.position.x+=(p.x-o.g.position.x)*k;o.g.position.z+=(p.z-o.g.position.z)*k;o.g.rotation.y=p.yaw;o.g.rotation.x=p.hp?0:-1.5;o.g.scale.y=p.crouch?.68:1}
 for(let i=fx.length-1;i>=0;i--){const e=fx[i];e.life-=dt;if(e.v){e.o.position.addScaledVector(e.v,dt);e.o.scale.addScalar(dt);e.o.material.opacity=Math.min(.8,e.life)}
  if(e.life<=0){scene.remove(e.o);e.o.geometry.dispose();e.o.material.dispose();fx.splice(i,1)}}
 renderer.render(scene,cam)});

import * as THREE from 'three';import {MAP} from './shared.js';
const mat=c=>new THREE.MeshLambertMaterial({color:c});
export function mesh(w,h,d,c,x,y,z,parent){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);parent.add(m);return m}
export function buildWorld(scene){
 scene.background=new THREE.Color(0x77776c);scene.fog=new THREE.Fog(0x77776c,8,75);
 scene.add(new THREE.HemisphereLight(0xcfd0c4,0x35291c,2));
 const g=new THREE.PlaneGeometry(64,94,64,94),p=g.attributes.position,col=[];
 for(let i=0;i<p.count;i++){p.setZ(i,Math.random()*.08);const k=.6+Math.random()*.5;col.push(.11*k,.075*k,.04*k)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
 const ground=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));ground.rotation.x=-Math.PI/2;scene.add(ground);
 for(const[x,z,w,d,h,y,t]of MAP.boxes){
  if(t==='bag'){for(let r=0;r<4;r++)for(let i=-w/2+.5+(r%2)*.2;i<w/2-.3;i+=.9)mesh(.86,h/4-.03,d,r%2?0x8a7a55:0x7c6d4a,x+i,h/8+r*h/4,z,scene)}
  else mesh(w,h,d,t==='wood'?0x4a3521:0x3d2f20,x,y+h/2,z,scene)}
 const pts=[];for(const[x,z,w,d]of MAP.wire){for(let i=0;i<220;i++){const a=i*.7,px=x-w/2+w*i/220;pts.push(new THREE.Vector3(px,.5+Math.sin(a)*.4,z+Math.cos(a)*d/2))}
  for(let i=-w/2;i<=w/2;i+=2)mesh(.1,1,.1,0x2b2118,x+i,.5,z,scene)}
 scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x222222})))}
export function soldier(team){const g=new THREE.Group(),c=team?0x5b6058:0x7a6a43;
 mesh(.6,.75,.35,c,0,1.05,0,g);mesh(.22,.7,.25,0x3b3426,-.16,.35,0,g);mesh(.22,.7,.25,0x3b3426,.16,.35,0,g);
 mesh(.3,.3,.3,0xb08a6a,0,1.58,0,g);mesh(.46,.12,.46,team?0x34382f:0x4c4a2c,0,1.77,0,g);mesh(.08,.1,.9,0x2a1c10,.2,1.2,-.45,g);return g}

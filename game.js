import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.185.1/build/three.module.js';

const $ = (id) => document.getElementById(id);
const gameEl = $('game');
const menu = $('menu');
const promptEl = $('prompt');
const promptText = $('promptText');
const toastEl = $('toast');
const hpFill = $('hpFill');
const hpText = $('hpText');
const crystalText = $('crystalText');
const objectiveText = $('objectiveText');
const checkpointText = $('checkpointText');
const bossHud = $('bossHud');
const bossFill = $('bossFill');
const deathEl = $('death');
const victoryEl = $('victory');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x172014);
scene.fog = new THREE.FogExp2(0x26331f, 0.018);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.08, 400);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio * 1.25, 2.25));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.useLegacyLights = false;
gameEl.appendChild(renderer.domElement);

const world = new THREE.Group();
scene.add(world);

const hemi = new THREE.HemisphereLight(0xa8c98a, 0x24170d, 1.0);
scene.add(hemi);
const keyLight = new THREE.DirectionalLight(0xffe3a3, 2.0);
keyLight.position.set(12, 24, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -45; keyLight.shadow.camera.right = 45; keyLight.shadow.camera.top = 30; keyLight.shadow.camera.bottom = -80;
scene.add(keyLight);

const fireLight = new THREE.PointLight(0xff8a35, 38, 48, 2); fireLight.position.set(-9, 8, -24); scene.add(fireLight);
const templeLight = new THREE.PointLight(0xc5d66f, 26, 58, 2); templeLight.position.set(10, 10, -74); scene.add(templeLight);

// Star / dust field
{
  const count = 1800;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i*3] = (Math.random() - .5) * 220;
    pos[i*3+1] = Math.random() * 100 - 12;
    pos[i*3+2] = -Math.random() * 210 + 25;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({color:0xd3c58f,size:.10,transparent:true,opacity:.22,depthWrite:false});
  scene.add(new THREE.Points(g,m));
}

const mats = {
  dark: new THREE.MeshStandardMaterial({ color:0x34382d, roughness:.95, metalness:.02 }),
  dark2: new THREE.MeshStandardMaterial({ color:0x20241d, roughness:.98, metalness:.01 }),
  cyan: new THREE.MeshStandardMaterial({ color:0x809f42, emissive:0x4b721b, emissiveIntensity:1.0, roughness:.62, metalness:.02 }),
  pink: new THREE.MeshStandardMaterial({ color:0x806132, emissive:0xb87822, emissiveIntensity:.65, roughness:.7, metalness:.03 }),
  yellow: new THREE.MeshStandardMaterial({ color:0xa67d35, emissive:0xff9d2f, emissiveIntensity:1.6, roughness:.58, metalness:.05 }),
  red: new THREE.MeshStandardMaterial({ color:0x6d2f1d, emissive:0xb3411d, emissiveIntensity:1.2, roughness:.7, metalness:.02 }),
  white: new THREE.MeshStandardMaterial({ color:0x9a9a78, roughness:.9, metalness:.02 }),
  lava: new THREE.MeshStandardMaterial({ color:0x34150b, emissive:0xe84d14, emissiveIntensity:2.0, roughness:.72, metalness:0 })
};
const jungleMats = {
  bark:new THREE.MeshStandardMaterial({color:0x4b2f19,roughness:1}),
  leaf:new THREE.MeshStandardMaterial({color:0x2f5b2b,roughness:.95}),
  leaf2:new THREE.MeshStandardMaterial({color:0x55763c,roughness:.95}),
  rock:new THREE.MeshStandardMaterial({color:0x4d5143,roughness:1}),
  flame:new THREE.MeshStandardMaterial({color:0xff8d30,emissive:0xff5a11,emissiveIntensity:2.8,roughness:.4})
};

const colliders = [];
const platforms = [];
const movingPlatforms = [];
const interactables = [];

function addBox({x=0,y=0,z=0,w=4,h=1,d=4,mat=mats.dark,collide=true,cast=true,receive=true,name=''}){
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
  mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=receive; mesh.name=name;
  world.add(mesh);
  if(collide){
    const c={mesh,w,h,d,enabled:true,top:()=>mesh.position.y+h/2};
    colliders.push(c); platforms.push(c);
  }
  return mesh;
}

function neonRail(x,y,z,w,d,color='cyan'){
  const mesh=addBox({x,y,z,w,h:.08,d,mat:mats[color],collide:false,cast:false});
  return mesh;
}


function addTree(x,z,scale=1){
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28*scale,.42*scale,4.8*scale,8),jungleMats.bark);trunk.position.set(x,-2.4+2.4*scale,z);trunk.rotation.z=(Math.random()-.5)*.12;world.add(trunk);
  for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry((1.5-i*.18)*scale,1),i%2?jungleMats.leaf2:jungleMats.leaf);crown.scale.set(1.15,.75,1.05);crown.position.set(x+(Math.random()-.5)*.5,(-.3+i*.8)*scale,z+(Math.random()-.5)*.5);world.add(crown);}
}
function addRock(x,y,z,scale=1){const r=new THREE.Mesh(new THREE.DodecahedronGeometry(scale,0),jungleMats.rock);r.position.set(x,y,z);r.scale.set(1.2,.7,1);r.rotation.set(Math.random(),Math.random(),Math.random());r.castShadow=true;r.receiveShadow=true;world.add(r);}
function addTorch(x,y,z){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.11,2.2,8),jungleMats.bark);pole.position.set(x,y,z);world.add(pole);const flame=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),jungleMats.flame);flame.scale.y=1.6;flame.position.set(x,y+1.15,z);world.add(flame);const l=new THREE.PointLight(0xff7424,9,13,2);l.position.copy(flame.position);scene.add(l);return {flame,l,phase:Math.random()*6.28};}
const torches=[];
for(let z=6;z>-110;z-=18){addTree(-19-Math.random()*8,z,1+Math.random()*.55);addTree(19+Math.random()*8,z-7,1+Math.random()*.55);if(z>-70){addRock(-12+Math.random()*4,-4.8,z-4,.8+Math.random()*.7);addRock(12-Math.random()*4,-4.8,z+3,.7+Math.random()*.8);}}
torches.push(addTorch(-6,2.1,-34),addTorch(6,2.1,-34),addTorch(-6,9.3,-63),addTorch(6,9.3,-63),addTorch(-14,9.7,-86),addTorch(14,9.7,-86));

// Environment abyss + lava
addBox({x:0,y:-6,z:-65,w:120,h:1,d:185,mat:mats.lava,collide:false,receive:false});

// Start platform
addBox({x:0,y:0,z:8,w:18,h:2,d:18});
neonRail(0,1.03,8,17.3,17.3,'cyan');

// Obby platforms
const p1=addBox({x:0,y:1,z:-6,w:9,h:1.2,d:9}); neonRail(0,1.63,-6,8.4,8.4,'cyan');
const p2=addBox({x:6,y:2.3,z:-16,w:8,h:1.2,d:8}); neonRail(6,2.93,-16,7.4,7.4,'pink');
const p3=addBox({x:-5,y:4.2,z:-26,w:8,h:1.2,d:8}); neonRail(-5,4.83,-26,7.4,7.4,'yellow');
const cp=addBox({x:0,y:5.8,z:-35,w:12,h:1.4,d:10}); neonRail(0,6.53,-35,11.4,9.4,'cyan');

// Rotating hazard bars
const rotorHub=addBox({x:0,y:7,z:-35,w:1.2,h:1.2,d:1.2,mat:mats.white,collide:false});
const rotor=new THREE.Mesh(new THREE.BoxGeometry(16,.45,.7),mats.red); rotor.position.set(0,7.2,-35); rotor.castShadow=true; world.add(rotor);

// Moving platform
const mover=addBox({x:-7,y:7.2,z:-46,w:8,h:1,d:8,mat:mats.dark}); neonRail(-7,7.72,-46,7.5,7.5,'pink');
const moverCollider=colliders[colliders.length-1];
movingPlatforms.push({mesh:mover, collider:moverCollider, baseX:-5.5, amp:9, speed:.48, phase:0, lastX:-7});

// Console island + bridge gap
addBox({x:0,y:8.2,z:-55,w:13,h:1.3,d:11}); neonRail(0,8.88,-55,12.4,10.4,'cyan');

// Door wall frame
addBox({x:-7,y:10,z:-64,w:3,h:8,d:2,mat:mats.dark2});
addBox({x:7,y:10,z:-64,w:3,h:8,d:2,mat:mats.dark2});
addBox({x:0,y:14,z:-64,w:17,h:2,d:2,mat:mats.dark2});
const door=addBox({x:0,y:10,z:-64,w:11,h:8,d:1.4,mat:mats.red,name:'door'});
const doorCollider=colliders[colliders.length-1];

// Boss arena
addBox({x:0,y:8,z:-87,w:34,h:1.6,d:36});
neonRail(0,8.84,-87,33.2,35.2,'pink');
for(let i=0;i<8;i++){
  const a=i/8*Math.PI*2;
  const pillar=addBox({x:Math.cos(a)*15,y:11,z:-87+Math.sin(a)*15,w:1.4,h:6,d:1.4,mat:i%2?mats.pink:mats.cyan,collide:false});
  pillar.rotation.y=a;
}

// Decorative floating monoliths
for(let i=0;i<20;i++){
  const h=4+Math.random()*15;
  const x=(Math.random()>.5?1:-1)*(22+Math.random()*25);
  const z=8-Math.random()*130;
  const m=addBox({x,y:h/2-3,z,w:2+Math.random()*4,h,d:2+Math.random()*4,mat:i%3===0?mats.dark2:mats.dark,collide:false});
  m.rotation.y=Math.random();
}

// Crystals
function createCrystal(x,y,z,label){
  const g=new THREE.OctahedronGeometry(.65,0);
  const mesh=new THREE.Mesh(g,mats.cyan); mesh.position.set(x,y,z); mesh.castShadow=true; world.add(mesh);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.05,8,48),mats.pink); ring.position.copy(mesh.position); ring.rotation.x=Math.PI/2; world.add(ring);
  const obj={type:'crystal',label,mesh,ring,active:true,position:mesh.position.clone()}; interactables.push(obj); return obj;
}
const crystals=[createCrystal(0,3,-6,'Reliquia del Jaguar'),createCrystal(6,4.2,-16,'Reliquia del Sol'),createCrystal(-5,6.1,-26,'Reliquia de la Serpiente')];

// Console
const consoleBase=addBox({x:3.5,y:9.35,z:-56,w:2.2,h:1.7,d:1.8,mat:mats.dark2,collide:false});
const consoleScreen=addBox({x:3.5,y:10.4,z:-55.55,w:1.65,h:.9,d:.12,mat:mats.yellow,collide:false});
interactables.push({type:'console',label:'Altar ancestral',mesh:consoleScreen,position:consoleScreen.position,active:true});

// Checkpoint beacon
const beacon=new THREE.Mesh(new THREE.CylinderGeometry(.35,.65,3,16),mats.yellow); beacon.position.set(-3.5,8.1,-35); world.add(beacon);
const beaconRing=new THREE.Mesh(new THREE.TorusGeometry(1.3,.08,8,40),mats.yellow); beaconRing.position.set(-3.5,9.2,-35); beaconRing.rotation.x=Math.PI/2; world.add(beaconRing);

// Boss model
const boss=new THREE.Group(); boss.position.set(0,12,-92); boss.visible=true; world.add(boss);
const bossCore=new THREE.Mesh(new THREE.IcosahedronGeometry(2.35,2),new THREE.MeshStandardMaterial({color:0x44351f,emissive:0xff5d1f,emissiveIntensity:2.1,metalness:.08,roughness:.72})); bossCore.castShadow=true; boss.add(bossCore);
const bossRing1=new THREE.Mesh(new THREE.TorusGeometry(3.4,.18,12,64),mats.pink); bossRing1.rotation.x=Math.PI/2; boss.add(bossRing1);
const bossRing2=new THREE.Mesh(new THREE.TorusGeometry(4.2,.1,10,64),mats.cyan); bossRing2.rotation.y=Math.PI/2; boss.add(bossRing2);
for(let i=0;i<4;i++){
  const arm=addBox({x:0,y:0,z:0,w:1.1,h:4.2,d:1.1,mat:mats.dark2,collide:false}); world.remove(arm); boss.add(arm); arm.position.set(Math.cos(i*Math.PI/2)*4.4,0,Math.sin(i*Math.PI/2)*4.4); arm.rotation.z=i%2?Math.PI/5:-Math.PI/5;
}

// First-person hands / arms. They are children of the camera, so they move naturally with the view.
scene.add(camera);
const viewModel = new THREE.Group();
camera.add(viewModel);
viewModel.position.set(0, -0.56, -0.78);

const skinMat = new THREE.MeshStandardMaterial({color:0xc98d6b, roughness:.72, metalness:0, depthTest:false, depthWrite:false});
const gloveMat = new THREE.MeshStandardMaterial({color:0x161a22, roughness:.58, metalness:.18, depthTest:false, depthWrite:false});
const cuffMat = new THREE.MeshStandardMaterial({color:0x232b37, roughness:.5, metalness:.28, depthTest:false, depthWrite:false});

function makeHand(side){
  const arm = new THREE.Group();
  const sign = side === 'left' ? -1 : 1;
  arm.position.set(sign*.34, -.04, 0);
  arm.rotation.z = sign * -.10;
  const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(.115,.52,8,14), skinMat);
  forearm.rotation.x = Math.PI/2.15;
  forearm.position.set(0,-.14,.06);
  forearm.castShadow = false;
  arm.add(forearm);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.18,16), cuffMat);
  cuff.rotation.x = Math.PI/2;
  cuff.position.set(0,-.02,.31);
  arm.add(cuff);
  const palm = new THREE.Mesh(new THREE.BoxGeometry(.22,.16,.28), gloveMat);
  palm.position.set(0,.015,-.28);
  palm.rotation.x = -.18;
  arm.add(palm);
  for(let i=0;i<4;i++){
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(.027,.12,4,8), gloveMat);
    finger.rotation.x=Math.PI/2;
    finger.position.set((i-1.5)*.052,.025,-.43);
    arm.add(finger);
  }
  return arm;
}
const leftHand=makeHand('left'), rightHand=makeHand('right');
viewModel.add(leftHand,rightHand);
viewModel.traverse(o=>{if(o.isMesh){o.renderOrder=999;o.frustumCulled=false;}});
let handRecoil=0, walkPhase=0;

// Player state
const player={pos:new THREE.Vector3(0,1.05,10),vel:new THREE.Vector3(),moveVel:new THREE.Vector3(),radius:.34,height:1.75,eye:1.62,grounded:false,hp:100,crystals:0,respawn:new THREE.Vector3(0,1.05,10),checkpoint:'Inicio',dashCooldown:0,coyote:0,jumpBuffer:0};
let yaw=0,pitch=0,locked=false,doorOpening=false,doorOpen=false,bossActive=false,bossHP=260,bossMaxHP=260,bossDead=false,bossTimer=0,bossSpecial=3.6;
const keys={};
const shots=[]; const enemyShots=[]; const shockwaves=[];
const raycaster=new THREE.Raycaster();

let cameraBob=0;
function syncCamera(){camera.position.set(player.pos.x,player.pos.y+player.eye+cameraBob,player.pos.z);camera.rotation.set(pitch,yaw,0);}
syncCamera();

function toast(msg,ms=1600){toastEl.textContent=msg;toastEl.classList.add('show');clearTimeout(toastEl._t);toastEl._t=setTimeout(()=>toastEl.classList.remove('show'),ms)}
function updateHud(){hpText.textContent=Math.max(0,Math.round(player.hp));hpFill.style.width=`${Math.max(0,player.hp)}%`;crystalText.textContent=`${player.crystals}/3`;checkpointText.textContent=`Checkpoint: ${player.checkpoint}`;if(player.crystals<3)objectiveText.textContent='Recoge 3 reliquias del templo.';else if(!doorOpen)objectiveText.textContent='Activa el altar para romper el sello.';else if(!bossDead)objectiveText.textContent='Entra al santuario y derrota al Guardián.';else objectiveText.textContent='¡Victoria!';}
updateHud();

function resetPlayer(full=false){
  player.pos.copy(player.respawn);player.vel.set(0,0,0);player.moveVel.set(0,0,0);player.hp=100;updateHud();
  if(full){location.reload();}
}

function damage(amount){
  if(bossDead)return;player.hp-=amount;updateHud();
  if(player.hp<=0){document.exitPointerLock?.();deathEl.style.display='grid';setTimeout(()=>{deathEl.style.display='none';resetPlayer();menu.style.display='grid';toast('Haz clic en ENTRAR AL JUEGO para continuar.');},1100)}
}

function isWithinXZ(x,z,c,extra=.34){
  return Math.abs(x-c.mesh.position.x) <= c.w/2+extra && Math.abs(z-c.mesh.position.z) <= c.d/2+extra;
}

function verticalLand(prevY,nextY){
  let landed=false; let best=-Infinity;
  for(const c of colliders){
    if(!c.enabled || !isWithinXZ(player.pos.x,player.pos.z,c))continue;
    const top=c.top();
    if(player.vel.y<=0 && prevY>=top-.12 && nextY<=top+.08 && top>best){best=top;landed=true;}
  }
  if(landed){player.pos.y=best;player.vel.y=0;player.grounded=true;return true;}return false;
}

function blockedAt(x,z){
  for(const c of colliders){
    if(!c.enabled)continue;
    // Only treat tall objects as side blockers. This keeps platforms easy to navigate.
    if(c.h<2.5)continue;
    const minY=c.mesh.position.y-c.h/2,maxY=c.mesh.position.y+c.h/2;
    if(player.pos.y+player.height<minY || player.pos.y>maxY)continue;
    if(Math.abs(x-c.mesh.position.x)<=c.w/2+player.radius && Math.abs(z-c.mesh.position.z)<=c.d/2+player.radius)return true;
  }return false;
}

function interact(){
  const nearest=getNearestInteractable(); if(!nearest)return;
  if(nearest.type==='crystal' && nearest.active){nearest.active=false;nearest.mesh.visible=false;nearest.ring.visible=false;player.crystals++;toast(`🗿 ${nearest.label} recuperada`);updateHud();if(player.crystals===3)toast('✓ Las 3 reliquias están reunidas. Busca el altar.',2200);}
  if(nearest.type==='console'){
    if(player.crystals<3){toast(`Faltan ${3-player.crystals} reliquia(s).`);return;}
    if(!doorOpen&&!doorOpening){doorOpening=true;toast('🔥 El sello del Guardián se ha roto',2200);}
    else toast('Acceso autorizado.');
  }
}

function getNearestInteractable(){
  let best=null,dist=2.6;
  for(const it of interactables){if(!it.active)continue;const d=camera.position.distanceTo(it.position);if(d<dist){dist=d;best=it;}}
  return best;
}

function shoot(){
  if(!bossActive||bossDead)return;
  handRecoil=1;
  const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation).normalize();
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(.12,10,10),mats.cyan);mesh.position.copy(camera.position).addScaledVector(dir,1);world.add(mesh);shots.push({mesh,vel:dir.multiplyScalar(38),life:2});
}

function bossShoot(){
  const origin=boss.position.clone();const target=camera.position.clone();const dir=target.sub(origin).normalize();
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(.42,14,14),mats.red);mesh.position.copy(origin);mesh.castShadow=true;world.add(mesh);enemyShots.push({mesh,vel:dir.multiplyScalar(12),life:5});
}

function bossWave(){
  const ring=new THREE.Mesh(new THREE.RingGeometry(.7,1.05,64),new THREE.MeshBasicMaterial({color:0xff335a,transparent:true,opacity:.9,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(boss.position.x,8.9,boss.position.z);world.add(ring);shockwaves.push({mesh:ring,r:1,life:2.8,hit:false});toast('⚠ ONDA DE CHOQUE — ¡SALTA!',1200);
}

function activateBoss(){if(bossActive||bossDead)return;bossActive=true;bossHud.style.display='block';toast('⚠ EL GUARDIÁN HA DESPERTADO',2200);bossTimer=.8;bossSpecial=4;}
function hitBoss(dmg){if(!bossActive||bossDead)return;bossHP-=dmg;bossFill.style.width=`${Math.max(0,bossHP/bossMaxHP*100)}%`;bossCore.material.emissiveIntensity=5;setTimeout(()=>bossCore.material.emissiveIntensity=3,70);if(bossHP<=0){bossDead=true;bossActive=false;bossHud.style.display='none';for(const s of enemyShots)world.remove(s.mesh);enemyShots.length=0;boss.visible=false;updateHud();document.exitPointerLock?.();victoryEl.style.display='grid';}}

function updateMoving(dt,t){
  for(const m of movingPlatforms){const old=m.mesh.position.x;const nx=m.baseX+Math.sin(t*m.speed+m.phase)*m.amp;m.mesh.position.x=nx;const dx=nx-old;
    // carry the player if standing on it
    const top=m.collider.top();if(Math.abs(player.pos.y-top)<.08 && isWithinXZ(player.pos.x,player.pos.z,m.collider,.1))player.pos.x+=dx;
  }
}

function updateInteractables(t){
  for(const tr of torches){const flick=.82+Math.sin(t*10+tr.phase)*.12+Math.sin(t*17+tr.phase)*.06;tr.flame.scale.set(.85*flick,1.6*flick,.85*flick);tr.l.intensity=8+flick*3;}
  for(const c of crystals){if(c.active){c.mesh.rotation.y=t*1.8;c.mesh.position.y=c.position.y+Math.sin(t*2+c.position.z)*.18;c.ring.position.y=c.mesh.position.y;c.ring.rotation.z=t*.8;}}
  beaconRing.rotation.z=t*1.4;beacon.material.emissiveIntensity=1.5+Math.sin(t*3)*.7;
  rotor.rotation.y=t*1.55;
  bossRing1.rotation.z=t*1.2;bossRing2.rotation.x=t*.9;bossCore.rotation.y=t*.7;
  if(!bossDead)boss.position.x=Math.sin(t*.8)*5.5;
}

function updateDoor(dt){if(doorOpening&&!doorOpen){door.position.y+=dt*6;if(door.position.y>17){doorOpen=true;doorOpening=false;doorCollider.enabled=false;toast('Puerta abierta — entra a la arena',1600);updateHud();}}}

function updateProjectiles(dt){
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.mesh.position.addScaledVector(s.vel,dt);s.life-=dt;if(bossActive&&s.mesh.position.distanceTo(boss.position)<2.8){hitBoss(24);world.remove(s.mesh);shots.splice(i,1);continue;}if(s.life<=0){world.remove(s.mesh);shots.splice(i,1);}}
  for(let i=enemyShots.length-1;i>=0;i--){const s=enemyShots[i];s.mesh.position.addScaledVector(s.vel,dt);s.life-=dt;if(s.mesh.position.distanceTo(camera.position)<.75){damage(9);world.remove(s.mesh);enemyShots.splice(i,1);continue;}if(s.life<=0){world.remove(s.mesh);enemyShots.splice(i,1);}}
  for(let i=shockwaves.length-1;i>=0;i--){const w=shockwaves[i];w.r+=dt*8;w.life-=dt;w.mesh.scale.setScalar(w.r);w.mesh.material.opacity=Math.max(0,w.life/2.8);const planar=Math.hypot(player.pos.x-w.mesh.position.x,player.pos.z-w.mesh.position.z);if(!w.hit&&Math.abs(planar-w.r)<.9&&player.pos.y<10){w.hit=true;damage(14);}if(w.life<=0){world.remove(w.mesh);shockwaves.splice(i,1);}}
}

function updateBoss(dt){if(!bossActive||bossDead)return;bossTimer-=dt;bossSpecial-=dt;if(bossTimer<=0){bossShoot();bossTimer=1.45+Math.random()*.75;}if(bossSpecial<=0){bossWave();bossSpecial=6.4;}}

function updatePlayer(dt){
  if(!locked)return;
  const walkSpeed=6.4, sprintSpeed=8.0;
  player.dashCooldown=Math.max(0,player.dashCooldown-dt);
  player.jumpBuffer=Math.max(0,player.jumpBuffer-dt);
  player.coyote=player.grounded ? .14 : Math.max(0,player.coyote-dt);

  const fwd=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const wish=new THREE.Vector3();
  if(keys.KeyW)wish.add(fwd); if(keys.KeyS)wish.sub(fwd); if(keys.KeyD)wish.add(right); if(keys.KeyA)wish.sub(right);
  if(wish.lengthSq()>0)wish.normalize();

  const targetSpeed=(keys.ShiftLeft||keys.ShiftRight)?sprintSpeed:walkSpeed;
  const target=wish.multiplyScalar(targetSpeed);
  // Exponential acceleration/deceleration: responsive, but never jerky.
  const accel=player.grounded?14:5.5;
  const lerp=1-Math.exp(-accel*dt);
  player.moveVel.x=THREE.MathUtils.lerp(player.moveVel.x,target.x,lerp);
  player.moveVel.z=THREE.MathUtils.lerp(player.moveVel.z,target.z,lerp);
  if(wish.lengthSq()===0){
    const drag=1-Math.exp(-12*dt);
    player.moveVel.x=THREE.MathUtils.lerp(player.moveVel.x,0,drag);
    player.moveVel.z=THREE.MathUtils.lerp(player.moveVel.z,0,drag);
  }

  const dx=player.moveVel.x*dt, dz=player.moveVel.z*dt;
  if(!blockedAt(player.pos.x+dx,player.pos.z))player.pos.x+=dx; else player.moveVel.x=0;
  if(!blockedAt(player.pos.x,player.pos.z+dz))player.pos.z+=dz; else player.moveVel.z=0;

  if(player.jumpBuffer>0 && player.coyote>0){
    player.vel.y=8.15; player.grounded=false; player.coyote=0; player.jumpBuffer=0;
  }
  const prevY=player.pos.y;
  player.vel.y-=17.2*dt; // softer gravity = easier jumps
  const nextY=player.pos.y+player.vel.y*dt;
  player.grounded=false;
  if(!verticalLand(prevY,nextY))player.pos.y=nextY;

  if(player.pos.y<-4.5)killByFall();
  if(player.pos.z<-31&&player.pos.z>-40&&player.pos.y>5.8&&player.checkpoint!=='Nexus Medio'){
    player.checkpoint='Nexus Medio';player.respawn.set(0,6.55,-35);toast('✓ CHECKPOINT ACTIVADO');updateHud();
  }
  if(doorOpen&&player.pos.z<-70)activateBoss();

  // subtle head-bob + animated hands
  const planarSpeed=Math.hypot(player.moveVel.x,player.moveVel.z);
  if(player.grounded && planarSpeed>.35) walkPhase += dt*(7.4+planarSpeed*.45);
  const bobTarget=(player.grounded&&planarSpeed>.35)?Math.sin(walkPhase*2)*.018:0;
  cameraBob=THREE.MathUtils.lerp(cameraBob,bobTarget,1-Math.exp(-10*dt));
  handRecoil=Math.max(0,handRecoil-dt*8);
  const sway=(player.grounded&&planarSpeed>.35)?Math.sin(walkPhase)*.035:0;
  const lift=(player.grounded&&planarSpeed>.35)?Math.abs(Math.cos(walkPhase))*.022:0;
  viewModel.position.x=THREE.MathUtils.lerp(viewModel.position.x,sway*.4,1-Math.exp(-12*dt));
  viewModel.position.y=THREE.MathUtils.lerp(viewModel.position.y,-.56-lift+handRecoil*.035,1-Math.exp(-14*dt));
  viewModel.position.z=THREE.MathUtils.lerp(viewModel.position.z,-.78+handRecoil*.13,1-Math.exp(-14*dt));
  leftHand.rotation.x=.02+Math.sin(walkPhase)*.025;
  rightHand.rotation.x=.02-Math.sin(walkPhase)*.025-handRecoil*.16;
  syncCamera();
}

let dying=false;
function killByFall(){if(dying)return;dying=true;document.exitPointerLock?.();deathEl.style.display='grid';setTimeout(()=>{deathEl.style.display='none';resetPlayer();dying=false;menu.style.display='grid';},900)}

function showPrompt(){
  if(!locked){promptEl.classList.remove('show');return;}
  const n=getNearestInteractable();if(n){promptText.textContent=n.type==='crystal'?`Recoger ${n.label}`:'Usar consola';promptEl.classList.add('show');}else promptEl.classList.remove('show');
}

// Controls / pointer lock
$('startBtn').addEventListener('click',()=>renderer.domElement.requestPointerLock());
renderer.domElement.addEventListener('click',()=>{if(locked)shoot();});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;menu.style.display=locked?'none':'grid';});
document.addEventListener('mousemove',(e)=>{if(!locked)return;const sens=.00175;yaw-=e.movementX*sens;pitch-=e.movementY*sens;pitch=Math.max(-1.45,Math.min(1.45,pitch));syncCamera();});
document.addEventListener('keydown',(e)=>{keys[e.code]=true;if(e.code==='Space'&&locked){player.jumpBuffer=.15;}if(e.code==='KeyE'&&locked)interact();});
document.addEventListener('keyup',(e)=>keys[e.code]=false);

$('restartBtn').addEventListener('click',()=>location.reload());
$('howBtn').addEventListener('click',()=>toast('3 cristales → consola → arena → click para disparar.',2600));

let quality=0;
$('qualityBtn').addEventListener('click',()=>{quality=(quality+1)%3;const values=[Math.min(devicePixelRatio*1.25,2.25),Math.min(devicePixelRatio,1.5),1];const names=['ULTRA ✦','ALTO','RÁPIDO'];renderer.setPixelRatio(values[quality]);renderer.setSize(innerWidth,innerHeight);$('qualityBtn').textContent=names[quality];toast(`Calidad: ${names[quality]}`);});

$('shotBtn').addEventListener('click',()=>{
  const oldPR=renderer.getPixelRatio();const oldW=innerWidth,oldH=innerHeight;
  renderer.setPixelRatio(1);renderer.setSize(3840,2160,false);camera.aspect=3840/2160;camera.updateProjectionMatrix();renderer.render(scene,camera);
  const a=document.createElement('a');a.download='neon-titan-obby-4k.png';a.href=renderer.domElement.toDataURL('image/png');a.click();
  renderer.setPixelRatio(oldPR);renderer.setSize(oldW,oldH);camera.aspect=oldW/oldH;camera.updateProjectionMatrix();toast('📸 Captura 4K guardada');
});

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

const clock=new THREE.Clock();let elapsed=0;
function animate(){
  const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;
  updateMoving(dt,elapsed);updateInteractables(elapsed);updateDoor(dt);updatePlayer(dt);updateProjectiles(dt);updateBoss(dt);showPrompt();
  renderer.render(scene,camera);requestAnimationFrame(animate);
}
animate();

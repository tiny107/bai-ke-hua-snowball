function freeSpot(minPlayerDist,maxPlayerDist){
  for(var tries=0;tries<90;tries++){
    var x=rand(-ARENA+2.4,ARENA-2.4),z=rand(-ARENA+2.4,ARENA-2.4);
    var d=Math.hypot(x-player.x,z-player.z);
    if(d<minPlayerDist||d>maxPlayerDist)continue;
    if(pointInCollider(x,z,.85,1.2))continue;
    return {x:x,z:z};
  }
  /* 回退改玩家附近: ±6内重试并 clamp 到场内 (原固定小区域在110m大图上会把生成物刷到玩家远处) */
  for(var fb=0;fb<8;fb++){
    var fbx=clamp(player.x+rand(-6,6),-ARENA+2.4,ARENA-2.4);
    var fbz=clamp(player.z+rand(-6,6),-ARENA+2.4,ARENA-2.4);
    if(!pointInCollider(fbx,fbz,.85,1.2))return {x:fbx,z:fbz};
  }
  return {x:fbx,z:fbz};
}
function pointInCollider(x,z,pad,minH){
  for(var i=0;i<colliders.length;i++){
    var c=colliders[i];
    if(c.h<minH)continue;
    if(x>c.minX-pad&&x<c.maxX+pad&&z>c.minZ-pad&&z<c.maxZ+pad)return c;
  }
  return null;
}
function circleHitsCollider(x,z,r){
  for(var i=0;i<colliders.length;i++){
    var c=colliders[i];
    var nx=clamp(x,c.minX,c.maxX),nz=clamp(z,c.minZ,c.maxZ);
    if(Math.hypot(x-nx,z-nz)<r)return c;
  }
  return null;
}
function colliderDist(x,z){
  var best=1e9;
  for(var i=0;i<colliders.length;i++){
    var c=colliders[i];
    var nx=clamp(x,c.minX,c.maxX),nz=clamp(z,c.minZ,c.maxZ);
    var d=Math.hypot(x-nx,z-nz);
    if(d<best)best=d;
  }
  return best;
}
function moveWithCollision(ent,dx,dz,r){
  var steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.28));
  for(var i=0;i<steps;i++){
    var nx=clamp(ent.x+dx/steps,-ARENA+.7,ARENA-.7);
    /* 已贴进碰撞余量时, 允许朝远离掩体的方向脱困, 不然拐角处两个轴都被堵死永远出不来 */
    if(!circleHitsCollider(nx,ent.z,r)||colliderDist(nx,ent.z)>colliderDist(ent.x,ent.z)+1e-6)ent.x=nx;
    var nz=clamp(ent.z+dz/steps,-ARENA+.7,ARENA-.7);
    if(!circleHitsCollider(ent.x,nz,r)||colliderDist(ent.x,nz)>colliderDist(ent.x,ent.z)+1e-6)ent.z=nz;
  }
}
/* 把实体推出碰撞体(横移/冲锋穿障碍后结束在掩体内时脱困) */
function pushOutOfColliders(ent,r){
  r=r||.7;
  for(var iter=0;iter<4;iter++){
    var hit=null;
    for(var i=0;i<colliders.length;i++){
      var c=colliders[i];
      if(ent.x>c.minX-r&&ent.x<c.maxX+r&&ent.z>c.minZ-r&&ent.z<c.maxZ+r){hit=c;break;}
    }
    if(!hit)break;
    var dl=ent.x-(hit.minX-r),dr=(hit.maxX+r)-ent.x;
    var dn=ent.z-(hit.minZ-r),df=(hit.maxZ+r)-ent.z;
    var m=Math.min(dl,dr,dn,df);
    if(m===dl)ent.x=hit.minX-r;
    else if(m===dr)ent.x=hit.maxX+r;
    else if(m===dn)ent.z=hit.minZ-r;
    else ent.z=hit.maxZ+r;
    ent.x=clamp(ent.x,-ARENA+1.2,ARENA-1.2);
    ent.z=clamp(ent.z,-ARENA+1.2,ARENA-1.2);
  }
  return ent;
}
/* slab segment vs AABB line-of-sight (tall cover blocks) */
function losClear(x1,z1,x2,z2){
  var dx=x2-x1,dz=z2-z1;
  for(var i=0;i<colliders.length;i++){
    var c=colliders[i];
    if(!c.sight)continue;
    var tmin=0,tmax=1,ok=true;
    if(Math.abs(dx)<1e-9){if(x1<c.minX||x1>c.maxX)ok=false;}
    else{
      var ta=(c.minX-x1)/dx,tb=(c.maxX-x1)/dx;
      if(ta>tb){var tmp=ta;ta=tb;tb=tmp;}
      tmin=Math.max(tmin,ta);tmax=Math.min(tmax,tb);
      if(tmin>tmax)ok=false;
    }
    if(ok){
      if(Math.abs(dz)<1e-9){if(z1<c.minZ||z1>c.maxZ)ok=false;}
      else{
        var tc=(c.minZ-z1)/dz,td=(c.maxZ-z1)/dz;
        if(tc>td){var tmp2=tc;tc=td;td=tmp2;}
        tmin=Math.max(tmin,tc);tmax=Math.min(tmax,td);
        if(tmin>tmax)ok=false;
      }
    }
    if(ok&&tmax>.02&&tmin<.98)return false;
  }
  return true;
}
function ballBlocked(x,y,z){
  for(var i=0;i<colliders.length;i++){
    var c=colliders[i];
    if(y<c.h&&x>c.minX-.1&&x<c.maxX+.1&&z>c.minZ-.1&&z<c.maxZ+.1)return c;
  }
  return null;
}

/* 武器雪球装饰子模型：每种武器一个 Group 挂在球 mesh 上，默认隐藏，
   spawnPlayerBall 按武器只显示对应装饰。userData.spin 是旋转动画子组。 */
function buildWeaponBallDecor(handVariant){
  var decor={},g,spin,i,a;
  if(handVariant){
    /* 手上散射: 三颗小金球在雪球上方扇形排开, 不旋转 */
    g=new THREE.Group();
    var fanA=[-.55,0,.55];
    for(i=0;i<3;i++)
      ball3(.075,MAT.gold,Math.sin(fanA[i])*.24,.3,-Math.cos(fanA[i])*.1+.06,g);
    g.userData.spin=null;decor.scatter=g;
  }else{
    /* 飞行散射：三颗小金球环绕主球 */
    g=new THREE.Group();spin=new THREE.Group();g.add(spin);
    for(i=0;i<3;i++){a=i*Math.PI*2/3;
      ball3(.07,MAT.gold,Math.cos(a)*.27,0,Math.sin(a)*.27,spin);}
    g.userData.spin=spin;decor.scatter=g;
  }
  /* frost（眩晕）：三根冰晶锥 + 头顶小星星 */
  g=new THREE.Group();
  for(i=0;i<3;i++){a=i*Math.PI*2/3;
    var cone=cyl(0,.06,.24,MAT.ice,Math.cos(a)*.13,.16,Math.sin(a)*.13,g,6);
    cone.rotation.z=Math.cos(a)*.45;cone.rotation.x=-Math.sin(a)*.45;}
  var fst=starMesh(.11,.05,.04,MAT.gold);fst.position.set(0,.36,0);g.add(fst);
  g.userData.spin=null;decor.frost=g;
  /* blast：斜插引信 + 星星火花 */
  g=new THREE.Group();
  var fuse=cyl(.025,.032,.18,lam(0x3a2a1e),.09,.22,0,g,6);
  fuse.rotation.z=-.5;
  var bst=starMesh(.11,.05,.04,weaponBallMats.blast);bst.position.set(.19,.34,0);g.add(bst);
  ball3(.045,MAT.gold,.19,.34,0,g);
  g.userData.spin=null;decor.blast=g;
  /* pierce：薄荷绿光环套球身（带小珠，旋转看得见） */
  g=new THREE.Group();spin=new THREE.Group();g.add(spin);
  var pring=new THREE.Mesh(cachedGeo("tor.27,.04",function(){return new THREE.TorusGeometry(.27,.04,8,24);}),MAT.mint);
  spin.add(pring);
  ball3(.06,MAT.white,.27,0,0,spin);
  g.userData.spin=spin;decor.pierce=g;
  /* homing：金星贴球前 + 粉色光环绕球旋转 */
  g=new THREE.Group();spin=new THREE.Group();g.add(spin);
  var hst=starMesh(.13,.06,.05,MAT.gold);hst.position.set(0,0,.21);g.add(hst);
  var hring=new THREE.Mesh(cachedGeo("tor.29,.035",function(){return new THREE.TorusGeometry(.29,.035,8,26);}),weaponBallMats.homing);
  spin.add(hring);
  ball3(.055,MAT.white,.29,0,0,spin);
  g.userData.spin=spin;decor.homing=g;
  /* split：三颗小绿球绕主球公转(手上用水平环绕, 同原散射旋转方式) */
  g=new THREE.Group();spin=new THREE.Group();g.add(spin);
  for(i=0;i<3;i++){a=i*Math.PI*2/3;
    if(handVariant)ball3(.075,weaponBallMats.split,Math.cos(a)*.29,0,Math.sin(a)*.29,spin);
    else ball3(.075,weaponBallMats.split,Math.cos(a)*.31,Math.sin(a)*.31,0,spin);}
  g.userData.spin=spin;decor.split=g;
  for(var k in decor)decor[k].visible=false;
  return decor;
}
function setBallDecor(b,wType){
  if(!b.decor)return;
  for(var k in b.decor)b.decor[k].visible=(k===wType);
  b.decorSpin=(wType&&b.decor[wType])?b.decor[wType].userData.spin:null;
}

/* 追踪雪球索敌：敌人 state 不是 gone/down/hit，Boss 须可被命中 */
function homingTargetAlive(t){
  if(!t)return false;
  if(t.isClone)return t.hp>0;
  if(t.isBoss)return isBossTargetable();
  if(t.cfg)return t.state!=="gone"&&t.state!=="down"&&t.state!=="hit";
  return t.state==="up";
}
function findHomingTarget(b,maxDist,frontOnly){
  var best=null,bestD=maxDist,sp=Math.hypot(b.vx,b.vz)||1;
  function consider(t){
    if(!homingTargetAlive(t))return;
    if(b.hitList&&b.hitList.indexOf(t)!==-1)return; /* 已击杀过的目标不再索 */
    var dx=t.x-b.x,dz=t.z-b.z,d=Math.hypot(dx,dz);
    if(d>=bestD||d<.01)return;
    if(frontOnly&&(dx*b.vx+dz*b.vz)/(d*sp)<=0)return;
    bestD=d;best=t;
  }
  for(var i=0;i<enemies.length;i++)consider(enemies[i]);
  consider(boss);
  if(auroraClones)for(i=0;i<auroraClones.length;i++)consider(auroraClones[i]);
  return best;
}
function steerHomingBall(b,dt){
  if(!homingTargetAlive(b.target)||(b.hitList&&b.hitList.indexOf(b.target)!==-1))b.target=findHomingTarget(b,35,false);
  var t=b.target;
  if(!t)return;
  var ty=t.isBoss?1.6:1.1;
  var dx=t.x-b.x,dy=ty-b.y,dz=t.z-b.z;
  var dl=Math.hypot(dx,dy,dz);if(dl<.01)return;
  dx/=dl;dy/=dl;dz/=dl;
  var speed=Math.hypot(b.vx,b.vy,b.vz);if(speed<.01)return;
  var cx=b.vx/speed,cy=b.vy/speed,cz=b.vz/speed;
  var dot=clamp(cx*dx+cy*dy+cz*dz,-1,1);
  var ang=Math.acos(dot),maxAng=3.5*dt; /* 角速度上限约 3.5 rad/s */
  var nx,ny,nz;
  if(ang<=maxAng||ang<.0001){nx=dx;ny=dy;nz=dz;}
  else{
    var px=dx-cx*dot,py=dy-cy*dot,pz=dz-cz*dot;
    var pl=Math.hypot(px,py,pz)||1;px/=pl;py/=pl;pz/=pl;
    var ca=Math.cos(maxAng),sa=Math.sin(maxAng);
    nx=cx*ca+px*sa;ny=cy*ca+py*sa;nz=cz*ca+pz*sa;
  }
  b.vx=nx*speed;b.vy=ny*speed;b.vz=nz*speed; /* 转向不加速不减速 */
}

function makePools(){
  exclaimTex=exclaimTexture();
  var kinds=["star","flower","snowman"];
  for(var i=0;i<ENEMY_POOL;i++){
    var kind=kinds[i%3];
    var mesh=kind==="star"?enemyStarMesh():kind==="flower"?enemyFlowerMesh():snowmanMesh(true);
    var mark=new THREE.Sprite(new THREE.SpriteMaterial({map:exclaimTex,transparent:true,depthWrite:false}));
    mark.scale.set(.55,.82,1);mark.position.y=mesh.headY+.55;mark.visible=false;
    mesh.group.add(mark);
    mesh.group.visible=false;scene.add(mesh.group);
    var en={modelKind:kind,mesh:mesh,mark:mark,x:0,z:0,vx:0,vz:0,kx:0,kz:0,
      state:"gone",timer:0,cool:rand(1.5,3),tx:0,tz:0,face:0,ph:rand(0,6.28),
      stuckT:0,lastX:0,lastZ:0,stun:0,
      kind:"normal",cfg:ENEMY_KINDS.normal,eliteType:null,
      hp:1,maxHp:1,shieldHp:0,shieldMax:0,shieldCool:0,summonCool:0,
      burstLeft:0,burstT:0,chargeDx:0,chargeDz:0,chargeHit:false,chargeCool:0,
      scale:1,hitFlash:0,eliteDecor:null};
    initEnemyRuntime(en,"normal");
    en.eliteDecor=attachEliteDecor(en);
    enemies.push(en);
  }
  for(i=0;i<6;i++){
    var sm=snowmanMesh(false);sm.group.visible=false;scene.add(sm.group);
    snowmen.push({kind:"snowman",mesh:sm,x:0,z:0,state:"gone",timer:i*.4,ph:rand(0,6.28)});
  }
  for(i=0;i<3;i++){
    var gm=giftTargetMesh();gm.group.visible=false;scene.add(gm.group);
    gifts.push({kind:"gift",mesh:gm,x:0,z:0,state:"gone",timer:i*.7,ph:rand(0,6.28)});
  }
  var ballGeo=new THREE.SphereGeometry(.19,14,11);
  for(i=0;i<PLAYER_BALL_POOL_SIZE;i++){
    var bm=new THREE.Mesh(ballGeo,MAT.snowPlain);bm.castShadow=true;bm.visible=false;scene.add(bm);
    var decor=buildWeaponBallDecor();
    for(var dk in decor)bm.add(decor[dk]);
    playerBalls.push({mesh:bm,active:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,weapon:null,dmg:1,isSub:false,trailT:0,hitList:[],decor:decor,decorSpin:null,target:null,noSplit:false,dist:0});
  }
  var eBallMat=lam(0xd8ecff,{emissive:0x2b4a7a});
  for(i=0;i<96;i++){ /* 敌球池56->96: 雪后狂暴新星+双分身新星瞬时44槽, 防打满丢球 */
    var em=new THREE.Mesh(ballGeo,eBallMat);em.castShadow=true;em.visible=false;scene.add(em);
    enemyBalls.push({mesh:em,active:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,owner:null,minD:1e9,dmg:12});
  }
  makeParticles();
  makeBoss();
  initBossHUD();
  initEliteHUD();
}
function makeParticles(){
  var N=700,pos=new Float32Array(N*3),col=new Float32Array(N*3);
  for(var i=0;i<N;i++){pos[i*3+1]=-50;particleData.push({life:0,t:0,vx:0,vy:0,vz:0,grav:0});}
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.BufferAttribute(col,3));
  particles=new THREE.Points(geo,new THREE.PointsMaterial({
    size:.17,map:softDotTexture(),transparent:true,opacity:.95,
    depthWrite:false,vertexColors:true}));
  particles.frustumCulled=false;
  scene.add(particles);
}
var particleCursor=0;
function burst(x,y,z,n,colors,speed,up){
  var pos=particles.geometry.attributes.position.array;
  var col=particles.geometry.attributes.color.array;
  var c=new THREE.Color();
  for(var i=0;i<n;i++){
    var idx=particleCursor;particleCursor=(particleCursor+1)%particleData.length;
    var p=particleData[idx],a=rand(0,Math.PI*2),e=rand(-.4,1);
    var sp=rand(speed*.35,speed);
    p.t=0;p.life=rand(.35,.85);p.grav=7;
    p.vx=Math.cos(a)*sp;p.vz=Math.sin(a)*sp;p.vy=e*sp*.7+(up||1.2);
    pos[idx*3]=x;pos[idx*3+1]=y;pos[idx*3+2]=z;
    c.set(pick(colors));
    col[idx*3]=c.r;col[idx*3+1]=c.g;col[idx*3+2]=c.b;
  }
  particles.geometry.attributes.position.needsUpdate=true;
  particles.geometry.attributes.color.needsUpdate=true;
}
function updateParticles(dt){
  var pos=particles.geometry.attributes.position.array,any=false;
  for(var i=0;i<particleData.length;i++){
    var p=particleData[i];
    if(p.t>=p.life)continue;
    any=true;p.t+=dt;
    if(p.t>=p.life){pos[i*3+1]=-50;continue;}
    p.vy-=p.grav*dt;
    pos[i*3]+=p.vx*dt;pos[i*3+1]+=p.vy*dt;pos[i*3+2]+=p.vz*dt;
    if(pos[i*3+1]<.05){pos[i*3+1]=.05;p.vy*=-.25;p.vx*=.6;p.vz*=.6;}
  }
  if(any)particles.geometry.attributes.position.needsUpdate=true;
}


/* ================= 新增 Boss：刻线官 / 霜旋 / 落星钟 ================= */
function buildNewBossMesh(kind){
  var g=new THREE.Group(),body=new THREE.Group();g.add(body);
  var palette={
    ruler:{main:0x253b72,accent:0x75e5ff,glow:0xb8f5ff},
    frostspin:{main:0xeaf7ff,accent:0x65e8c5,glow:0xb58cff},
    fallingstar:{main:0x243e68,accent:0xffd166,glow:0x9be7ff}
  }[kind];
  var mat=lam(palette.main,{emissive:palette.accent,emissiveIntensity:.18});
  var accent=lam(palette.accent,{emissive:palette.glow,emissiveIntensity:.35});
  var base=new THREE.Mesh(new THREE.SphereGeometry(.62,16,12),mat);
  base.position.y=.62;base.scale.set(1.05,.9,1.05);body.add(base);
  var chest=new THREE.Mesh(new THREE.SphereGeometry(.39,14,10),mat);
  chest.position.y=1.28;body.add(chest);
  var head=new THREE.Mesh(new THREE.SphereGeometry(.32,14,10),mat);
  head.position.y=1.83;body.add(head);
  var eyeMat=lam(0x14243d,{emissive:palette.glow});
  for(var i=0;i<2;i++){
    var eye=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),eyeMat);
    eye.position.set(i? .12:-.12,1.88,.28);body.add(eye);
  }
  var crown=new THREE.Group();crown.position.y=2.18;body.add(crown);
  if(kind==="ruler"){
    var hoop=new THREE.Mesh(new THREE.TorusGeometry(.55,.055,8,24),accent);
    hoop.rotation.x=Math.PI/2;crown.add(hoop);
    for(var q=0;q<4;q++){
      var tick=new THREE.Mesh(new THREE.BoxGeometry(.09,.42,.09),accent);
      var a=q*Math.PI/2;tick.position.set(Math.cos(a)*.55,0,Math.sin(a)*.55);crown.add(tick);
    }
  }else if(kind==="frostspin"){
    for(var q=0;q<2;q++){
      var hoop2=new THREE.Mesh(new THREE.TorusGeometry(.58+q*.18,.045,8,28),accent);
      hoop2.rotation.x=Math.PI/2+(q?-.38:.38);hoop2.position.y=.12;hoop2.rotation.z=q?-.5:.5;crown.add(hoop2);
    }
    for(var q=0;q<3;q++){
      var shard=new THREE.Mesh(new THREE.OctahedronGeometry(.16),accent);
      shard.position.set(Math.cos(q*2.094)*.55,.1,Math.sin(q*2.094)*.55);crown.add(shard);
    }
  }else{
    var bell=new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,.5,10),accent);
    bell.position.y=.1;crown.add(bell);
    for(var q=0;q<3;q++){
      var star=new THREE.Mesh(new THREE.OctahedronGeometry(.13),accent);
      star.position.set((q-1)*.35,-.28,.05);crown.add(star);
    }
  }
  var armGeo=new THREE.CylinderGeometry(.055,.075,.7,8);
  var armL=new THREE.Group();armL.position.set(-.43,1.28,0);armL.rotation.z=.85;body.add(armL);
  var armR=new THREE.Group();armR.position.set(.43,1.28,0);armR.rotation.z=-.85;body.add(armR);
  armL.add(new THREE.Mesh(armGeo,mat));armR.add(new THREE.Mesh(armGeo,mat));
  var held=new THREE.Group();held.position.set(0,-.62,0);armR.add(held);
  var orb=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),accent);held.add(orb);
  var ringMat=new THREE.MeshBasicMaterial({color:palette.accent,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false});
  var ring=new THREE.Mesh(new THREE.RingGeometry(.82,1.06,28),ringMat);
  ring.rotation.x=-Math.PI/2;ring.position.y=.035;g.add(ring);
  var rageRing=new THREE.Mesh(new THREE.TorusGeometry(.9,.06,8,24),
    new THREE.MeshBasicMaterial({color:0xff4d6d,transparent:true,opacity:.85}));
  rageRing.rotation.x=Math.PI/2;rageRing.position.y=1.1;rageRing.visible=false;g.add(rageRing);
  var lane=new THREE.Group();lane.visible=false;g.add(lane);
  var mark=new THREE.Sprite(new THREE.SpriteMaterial({map:exclaimTex,transparent:true,depthWrite:false}));
  mark.scale.set(.62,.92,1);mark.position.y=2.8;mark.visible=false;g.add(mark);
  var warningGroup=new THREE.Group();g.add(warningGroup);
  var warningMat=new THREE.MeshBasicMaterial({color:palette.glow,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false});
  var warningRings=[];
  for(var w=0;w<7;w++){
    var wr=new THREE.Mesh(new THREE.RingGeometry(.52,.68,24),warningMat.clone());
    wr.rotation.x=-Math.PI/2;wr.position.y=.055;wr.visible=false;warningGroup.add(wr);warningRings.push(wr);
  }
  warningGroup.visible=false;
  return {group:g,body:body,armL:armL,armR:armR,held:held,crown:crown,
    ring:ring,ringMat:ringMat,rageRing:rageRing,lane:lane,mark:mark,
    warningGroup:warningGroup,warningRings:warningRings};
}
function newBossBall(x,y,z,vx,vy,vz,dmg,scale,grav){
  return spawnEnemyBallRaw(x,y,z,vx,vy,vz,dmg,scale,grav);
}
function newBossLine(count,angle,spacing,speed,dmg,originY,offsetX,offsetZ,grav){
  var px=Math.cos(angle),pz=-Math.sin(angle),dx=Math.sin(angle),dz=Math.cos(angle);
  for(var i=0;i<count;i++){
    var off=(i-(count-1)/2)*spacing;
    newBossBall(boss.x+px*off+(offsetX||0),originY||1.5,boss.z+pz*off+(offsetZ||0),
      dx*speed,1.25,dz*speed,dmg,1,grav === undefined ? 0.45 : grav);
  }
}
function newBossRadial(count,startAngle,speed,dmg){
  for(var i=0;i<count;i++){
    var a=startAngle+i*Math.PI*2/count;
    newBossBall(boss.x,1.55,boss.z,Math.sin(a)*speed,1.15,Math.cos(a)*speed,dmg,1,.45);
  }
}
function newBossWarn(points){
  var m=boss.mesh;
  m.warningGroup.visible=true;
  m.warningGroup.scale.setScalar(1/(boss.scale||1));
  for(var i=0;i<m.warningRings.length;i++){
    var r=m.warningRings[i],p=points[i];
    r.visible=!!p;
    if(p){r.position.x=p.x-boss.x;r.position.z=p.z-boss.z;r.scale.setScalar((p.r||1)/.6);}
  }
}
function newBossClearWarn(){
  if(!boss||!boss.mesh)return;
  boss.mesh.warningGroup.visible=false;
  boss.mesh.warningRings.forEach(function(r){r.visible=false;});
}
function newBossDropAt(x,z){
  newBossBall(x,5.6,z,0,-1,0,12,1,1);
}
function updateNewBoss(dt,t){
  var b=boss,c=b.cfg,m=b.mesh,g=m.group,body=m.body;
  if(b.state==="gone")return;
  if(b.stun>0){
    b.stun-=dt;body.rotation.z=Math.sin(t*38)*.05;
    if(b.stun<=0){b.stun=0;body.rotation.z=0;}
    updateBossHUD();return;
  }
  var dx=player.x-b.x,dz=player.z-b.z,dist=Math.hypot(dx,dz)||1;
  var base=Math.min(c.maxSpeed,c.baseSpeed+(b.tier-1)*c.speedPerTier);
  var speed=base*(b.phase===2?1.28:1);
  m.crown.rotation.y+=dt*(b.phase===2?2.8:1.25);
  m.ring.rotation.z+=dt*(b.phase===2?1.8:.8);
  if(m.rageRing.visible)m.rageRing.rotation.z-=dt*3;
  if(b.state==="pop"){
    b.timer-=dt;var pk=1-Math.max(0,b.timer)/1.15;
    g.scale.setScalar(b.scale*(.15+.85*(1-Math.pow(1-pk,3))));
    g.position.y=Math.sin(pk*Math.PI)*.6;
    if(b.timer<=0){g.scale.setScalar(b.scale);g.position.y=0;b.state="walk";}
  }else if(b.state==="enrage"){
    b.timer-=dt;body.rotation.z=Math.sin(t*32)*.08;
    if(b.timer<=0){body.rotation.z=0;b.state="walk";b.skillCool=1.1;}
  }else if(b.state==="down"){
    b.timer-=dt;var dk=1-Math.max(0,b.timer)/1.8;
    g.scale.set(b.scale*(1+dk*.25),b.scale*Math.max(.12,1-dk*.88),b.scale*(1+dk*.25));
    if(b.timer<=0){b.state="gone";g.visible=false;newBossClearWarn();updateBossHUD();}
    return;
  }else if(b.state==="walk"){
    b.cool-=dt;b.skillCool-=dt;b.passiveCool-=dt;
    var keep=c.keepDist;
    if(dist>keep[1]){b.vx=dx/dist*speed;b.vz=dz/dist*speed;}
    else if(dist<keep[0]){b.vx=-dx/dist*speed*.72;b.vz=-dz/dist*speed*.72;}
    else{
      var sign=b.orbitDir||1;b.vx=-dz/dist*speed*.62*sign;b.vz=dx/dist*speed*.62*sign;
      b.orbitT-=dt;if(b.orbitT<=0){b.orbitDir=-sign;b.orbitT=rand(3.5,5);}
    }
    moveWithCollision(b,b.vx*dt,b.vz*dt,1.0);
    body.position.y=.08+Math.abs(Math.sin(t*4.5))*.08;
    if(b.passiveCool<=0){
      if(b.kind==="ruler"){
        var a=Math.atan2(dx,dz);
        newBossLine(2,a,2.8,9,12,1.5,0,0,.45);
      }else if(b.kind==="frostspin"){
        var a2=Math.atan2(dx,dz)+(b.orbitDir>0?Math.PI/2:-Math.PI/2);
        newBossLine(3,a2,1.8,9.2,12,1.5,0,0,.45);
      }else{
        var pts=[{x:player.x,z:player.z,r:1.15}];newBossWarn(pts);
        b.passiveX=player.x;b.passiveZ=player.z;b.passiveMarkT=.4;b.state="passive_mark";
      }
      b.passiveCool=b.phase===2?6.5:7.5;
    }
    if(b.state!=="walk")return;
    if(b.skillCool<=0){
      if(b.kind==="ruler"){
        b.state="ruler_ult_prep";b.timer=.78;b.ultKind=b.ultToggle++%2;
      }else if(b.kind==="frostspin"){
        b.state="spin_ult_prep";b.timer=.82;b.ultKind=b.ultToggle++%2;
      }else{
        b.state="star_ult_prep";b.timer=.88;b.ultKind=b.ultToggle++%2;
      }
      m.mark.visible=true;sfx.windup();
    }else if(b.cool<=0){
      if(b.kind==="ruler"){
        b.state="ruler_basic_prep";b.timer=.55;
      }else if(b.kind==="frostspin"){
        b.state="spin_basic_prep";b.timer=.5;b.sweepI=0;b.sweepT=0;b.sweepBaseAngle=Math.atan2(dx,dz);
      }else{
        b.state="star_basic_prep";b.timer=.7;
        var a3=Math.atan2(dx,dz),px=Math.cos(a3),pz=-Math.sin(a3);
        var pts3=[];
        for(var q=-1;q<=1;q++)pts3.push({x:player.x+px*q*2.8,z:player.z+pz*q*2.8,r:1});
        newBossWarn(pts3);
      }
      m.mark.visible=true;sfx.windup();
      b.cool=b.phase===2?2.15:2.8;
    }
  }else if(b.state==="ruler_basic_prep"){
    b.timer-=dt;if(b.timer<=0){
      m.mark.visible=false;var a=Math.atan2(dx,dz);
      newBossLine(b.phase===2?7:5,a,b.phase===2?2.7:2.8,b.phase===2?14:13,12,1.5,0,0,.45);
      b.state="walk";
    }
  }else if(b.state==="ruler_ult_prep"){
    b.timer-=dt;if(b.timer<=0){
      m.mark.visible=false;var a=Math.atan2(dx,dz);
      if(b.ultKind===0){
        for(var row=0;row<3;row++)newBossLine(5,a+(row-1)*.279,2.8,11.5,24,1.5,0,0,.45);
      }else{
        newBossLine(3,a+.314,2.6,13.5,24,1.5,-1.4,0,.45);
        newBossLine(3,a-.314,2.6,13.5,24,1.5,1.4,0,.45);
      }
      b.state="recover";b.timer=.75;b.skillCool=b.phase===2?4.2:5.2;
    }
  }else if(b.state==="spin_basic_prep"){
    b.timer-=dt;b.sweepT-=dt;
    if(b.timer<=0){m.mark.visible=false;
      if(b.sweepI<7&&b.sweepT<=0){
        var a=(b.sweepBaseAngle||Math.atan2(dx,dz))+(-54+b.sweepI*18)*Math.PI/180;
        newBossLine(1,a,0,12,12,1.5,0,0,.45);b.sweepI++;b.sweepT=.16;
      }
      if(b.sweepI>=7){b.state="walk";}
    }
  }else if(b.state==="spin_ult_prep"){
    b.timer-=dt;if(b.timer<=0){m.mark.visible=false;var a=Math.atan2(dx,dz);
      if(b.ultKind===0){
        for(var arm=0;arm<2;arm++)for(var j=0;j<5;j++){
          var ang=a+(arm?-.61:.61)+(arm?1:-1)*j*.454;
          newBossBall(b.x,1.55,b.z,Math.sin(ang)*10.8,1.1,Math.cos(ang)*10.8,24,1,.45);
        }
      }else{
        newBossRadial(6,0,11.8,24);
        b.delayedRadialT=.58;
      }
      b.state=b.ultKind===1?"spin_second_ring":"recover";b.timer=.7;b.skillCool=b.phase===2?4.2:5.2;
    }
  }else if(b.state==="spin_second_ring"){
    b.timer-=dt;if(b.timer<=0){newBossRadial(6,Math.PI/6,11.8,24);b.state="recover";b.timer=.7;}
  }else if(b.state==="star_basic_prep"){
    b.timer-=dt;if(b.timer<=0){m.mark.visible=false;newBossClearWarn();
      var a=Math.atan2(dx,dz),px=Math.cos(a),pz=-Math.sin(a);
      var count=b.phase===2?4:3;
      for(var q=0;q<count;q++){var off=(q-(count-1)/2)*2.8;newBossDropAt(player.x+px*off,player.z+pz*off);}
      b.state="recover";b.timer=.8;
    }
  }else if(b.state==="star_ult_prep"){
    b.timer-=dt;if(b.timer<=0){m.mark.visible=false;
      var pts=[];
      if(b.ultKind===0){
        for(var q=0;q<5;q++){var a=(q-2)*Math.PI*2/5;pts.push({x:b.x+Math.cos(a)*3.8,z:b.z+Math.sin(a)*3.8,r:1.1});}
      }else{
        for(var q=0;q<6;q++){var a=(q%2===0?-1:1)*2.4;pts.push({x:player.x+a,z:player.z+Math.floor(q/2)*2.8,r:1.05});}
      }
      newBossWarn(pts);b.starPoints=pts;b.state="star_ult_mark";b.timer=.55;
    }
  }else if(b.state==="star_ult_mark"){
    b.timer-=dt;if(b.timer<=0){
      var pts=b.starPoints||[];newBossClearWarn();
      for(var q=0;q<pts.length;q++)newBossDropAt(pts[q].x,pts[q].z);
      b.state="recover";b.timer=.9;b.skillCool=b.phase===2?4.4:5.4;
    }
  }else if(b.state==="passive_mark"){
    b.passiveMarkT-=dt;if(b.passiveMarkT<=0){newBossClearWarn();newBossDropAt(b.passiveX,b.passiveZ);b.state="walk";}
  }else if(b.state==="recover"){
    b.timer-=dt;body.position.y=Math.abs(Math.sin(t*12))*.05;
    if(b.timer<=0){body.position.y=0;b.state="walk";}
  }
  if(b.state!=="ruler_basic_prep"&&b.state!=="ruler_ult_prep"&&b.state!=="spin_basic_prep"&&b.state!=="spin_ult_prep"&&b.state!=="spin_second_ring"&&b.state!=="star_basic_prep"&&b.state!=="star_ult_prep"&&b.state!=="star_ult_mark"&&b.state!=="passive_mark"){
    var face=Math.atan2(dx,dz);g.rotation.y+=wrapAngle(face-g.rotation.y)*Math.min(1,dt*6);
  }
  g.position.x=b.x;g.position.z=b.z;
  if(m.mark.visible)m.mark.position.y=2.9+Math.sin(t*10)*.1;
  updateBossHUD();
}

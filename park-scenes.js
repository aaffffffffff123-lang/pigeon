// The two incidents share the existing proximity button. Their clocks advance in world time.
function createParkScenes() {
  const material = (color, metalness = 0) => new THREE.MeshStandardMaterial({
    color, metalness, roughness: metalness ? 0.46 : 0.88
  });
  const steel = material(0x839095, 0.60), frame = material(0x495751, 0.35);
  const wood = material(0xa07a56), canvas = material(0x485651), rubber = material(0x343733);
  const paper = material(0xe2d2b8), brass = material(0xbe9952, 0.35);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const unitBall = new THREE.SphereGeometry(1, 12, 8);
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const mix = THREE.MathUtils.lerp;
  function progress(time, start, end) {
    const k = THREE.MathUtils.clamp((time - start) / (end - start), 0, 1);
    return k * k * (3 - 2 * k);
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new THREE.Group();
    parent.add(g); g.position.set(x, y, z); return g;
  }
  function mesh(parent, geom, mat, x, y, z, w, h, d) {
    const m = new THREE.Mesh(geom, mat);
    parent.add(m); m.position.set(x, y, z); m.scale.set(w, h, d);
    m.castShadow = true; m.receiveShadow = true; return m;
  }
  function box(parent, mat, x, y, z, w, h, d) {
    return mesh(parent, cube, mat, x, y, z, w, h, d);
  }
  function actor(parent, options, x, z, angle) {
    const p = buildPerson(false, options);
    parent.add(p.group); p.group.position.set(x, 0, z); p.group.rotation.y = angle;
    p.phase = 0;
    return p;
  }
  function worker(parent) {
    const p = actor(parent, {top:0x667e73, bottom:0x484d4b, cap:true, capColor:0x435b53}, 0, 0, 0);
    box(p.upper, paper, -0.086, 0.48, 0.115, 0.066, 0.041, 0.008);
    return p;
  }
  function sitPose(p, amount) {
    p.group.position.y = -0.425 * amount;
    p.legs.forEach(({leg, shin}) => {
      leg.rotation.x = -1.52 * amount; shin.rotation.x = 1.48 * amount;
    });
    p.upper.rotation.x = 0.12 * amount;
  }
  function carryCase(parent, mat, size) {
    const g = group(parent);
    box(g, mat, 0, -0.12, 0, 0.34, 0.22, 0.17);
    box(g, rubber, 0, 0.017, 0, 0.135, 0.025, 0.033);
    for (const side of [-1, 1]) box(g, rubber, side * 0.058, -0.003, 0, 0.022, 0.044, 0.033);
    box(g, brass, 0, -0.08, 0.09, 0.036, 0.045, 0.014);
    g.scale.setScalar(size); return g;
  }
  function localSound(origin, kind) {
    const volume = 1 - Math.min(1, bird.pos.distanceTo(origin) / 12);
    if (volume > 0.02) SFX.parkSound(kind, volume * volume);
  }
  function move(p, x, z, speed, dt) {
    const remaining = walkTo(p, x, z, speed, dt);
    if (remaining < 0.03) { animIdle(p); return true; }
    return false;
  }
  function divider(parent) {
    const g = group(parent);
    // A short blunt steel partition across the depth of the central seat.
    box(g, steel, 0, 0.16, 0, 0.07, 0.29, 0.42);
    box(g, steel, 0, 0.315, 0, 0.09, 0.035, 0.46);
    box(g, frame, 0, 0.015, 0, 0.17, 0.03, 0.45);
    return g;
  }
  function benchIncident() {
    const site = W.benches.find(b => !people.some(p => p.sit && Math.hypot(p.group.position.x-b.x, p.group.position.z-b.z)<1));
    const base = site.group;
    const center = v(site.x, 0.5, site.z);
    const seat = W.perches.find(p => p.kind === 'benchseat' && p.pos.distanceTo(center) < 0.1);
    if (seat) W.perches.splice(W.perches.indexOf(seat), 1);
    const sleeper = actor(base, {top:0x69715f, bottom:0x56575c, hair:0x59534b}, 0, 0, 0);
    const coat = box(base, material(0x68534c), -0.77, 0.535, -0.06, 0.32, 0.10, 0.34);
    const bag = group(base, 0.53, 0.26, 0.36);
    mesh(bag, unitBall, canvas, 0,-0.115,0,0.235,0.145,0.135);
    for (const z of [-0.065, 0.065]) {
      const handle = new THREE.TorusGeometry(0.068,0.009,5,12,Math.PI);
      mesh(bag,handle,rubber,0,-0.012,z,1,1,1);
    }
    let staff, rail, toolCase, driver, phase = 'sleep', time = 0, breath = 0, carried = false;
    function lie(wake) {
      const tilt = (1 - wake) * 1.47;
      const hipY = mix(0.592, 0.495, wake);
      sleeper.group.rotation.z = tilt;
      sleeper.group.position.set(0.10 + 0.92 * Math.sin(tilt), hipY - 0.92 * Math.cos(tilt), -0.01);
      sleeper.upper.rotation.x = 0.05 + 0.08 * wake;
      sleeper.upper.scale.z = 1 + 0.025 * Math.sin(breath * 2.1);
      sleeper.legs.forEach(({leg, shin}, i) => {
        leg.rotation.x = mix(i ? -0.30 : -0.16, -1.52, wake);
        shin.rotation.x = mix(0.28, 1.48, wake);
      });
      sleeper.arms[0].arm.rotation.x = mix(-0.42, -0.16, wake);
      sleeper.arms[1].fore.rotation.x = mix(-1.38, -0.50, wake);
    }
    lie(0);
    const event = {
      anchors:[center], labelHeight:0.51, reported:false,
      report() {
        if (event.reported) return;
        event.reported = true; phase = 'approach';
        staff = worker(base); staff.group.position.set(-2.5, 0, 5.3);
        rail = divider(staff.arms[0].hand); rail.rotation.x = Math.PI * 0.5;
        toolCase = carryCase(staff.arms[1].hand, rubber, 0.86);
        driver = group(staff.arms[1].hand);
        box(driver, frame, 0,0,0,0.043,0.10,0.047);
        box(driver, canvas, 0,0.054,0.041,0.071,0.067,0.14);
        box(driver, steel, 0,0.054,0.135,0.017,0.018,0.052);
        driver.visible = false;
      },
      update(dt) {
        breath += dt;
        if (phase === 'done') return;
        if (carried && !sleeper.leaving && phase !== 'wake') {
          if (move(sleeper, 0.32, 1.32, 1.05, dt) && !sleeper.leaving) sleeper.leaving = true;
        }
        if (phase === 'sleep' || phase === 'approach') {
          lie(0);
          if (staff && move(staff, -0.55, 0.91, 1.5, dt)) {
            staff.group.rotation.y = Math.PI; phase = 'wake'; time = 0;
          }
          return;
        }
        const prev = time; time += dt;
        if (phase === 'wake') {
          const wake = progress(time, 0.75, 2.55);
          lie(wake);
          sleeper.head.rotation.y = -0.5 * progress(time, 0.55, 1.45);
          if (time > 2.55) {
            const rise = progress(time, 3.95, 4.95);
            sitPose(sleeper, 1-rise);
            sleeper.group.position.z = mix(-0.01, 0.58, rise);
            sleeper.upper.rotation.x += 0.72 * Math.sin(Math.PI * progress(time, 3.15, 4.95));
            sleeper.arms[1].arm.rotation.z = 0.46 * Math.sin(Math.PI * progress(time, 3.15, 4.95));
          }
          if (time >= 3.0 && coat.parent === base) {
            sleeper.arms[0].hand.add(coat); coat.position.set(0,-0.08,0); coat.scale.set(0.23,0.23,0.15);
          }
          if (time >= 3.95 && !carried) {
            sleeper.arms[1].hand.add(bag); bag.position.set(0,-0.03,0); carried = true;
          }
          if (time >= 5.05) { phase = 'clear'; time = 0; }
          return;
        }
        if (phase === 'clear' && time > 1.25) { phase = 'install'; time = 0; }
        if (phase === 'install') {
          staff.group.position.x = mix(-0.55, 0, progress(time, 0, 0.65));
          staff.group.position.z = mix(0.91, 0.49, progress(time, 0, 0.65));
          staff.upper.rotation.x = 0.72 * progress(time, 0, 0.8) * (1-progress(time, 3.0, 3.65));
          staff.arms[0].arm.rotation.x = -0.7 * Math.sin(Math.PI * progress(time, 0.15, 2.8));
          if (time >= 0.85 && rail.parent !== base) {
            base.add(rail); rail.position.set(0,0.49,0); rail.rotation.set(0,0,0);
            base.add(toolCase); toolCase.position.set(-0.43,0.20,0.55);
            driver.visible = true;
          }
          if ((prev < 1.35 && time >= 1.35) || (prev < 2.23 && time >= 2.23)) localSound(center, 'drill');
          staff.arms[1].arm.rotation.x = -0.55 - 0.13 * Math.cos(time * 23);
          if (time >= 3.65) {
            const normal = v(Math.sin(site.rot),0,Math.cos(site.rot));
            W.perches.unshift({pos:v(site.x,0.825,site.z), normal, hard:0, kind:'divider'});
            driver.visible = false;
            staff.arms[1].hand.add(toolCase); toolCase.position.set(0,0,0);
            phase = 'leave'; time = 0;
          }
        }
        if (phase === 'leave' && move(staff, -2.5, 5.3, 1.45, dt)) {
          base.remove(staff.group); phase = 'finishedWork';
        }
        if (sleeper.leaving && sleeper.group.visible) {
          if (move(sleeper, 7, 3.3, 1.15, dt)) sleeper.group.visible = false;
        }
        if (phase === 'finishedWork' && !sleeper.group.visible) phase = 'done';
      }
    };
    return event;
  }
  function janggiBoard(parent, variant) {
    const [c, grid] = makeCanvas(512, 560);
    const [faces, ctx] = makeCanvas(512, 560);
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.77, 0.83), new THREE.MeshStandardMaterial({map:tex, roughness:0.9}));
    top.rotation.x = -Math.PI/2; top.position.y = 0.037; parent.add(top);
    box(parent, wood, 0,0.012,0, 0.79,0.046,0.85);
    const pieces = [[0,0,'車'],[2,0,'象'],[4,1,'漢'],[7,2,'包'],[1,3,'兵'],[6,3,'兵'],[3,4,'馬'],
      [0,9,'車'],[2,7,'包'],[4,8,'楚'],[7,9,'象'],[6,6,'卒'],[1,6,'卒'],[5,5,'馬']];
    const chips = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), wood, pieces.length);
    chips.castShadow = true; parent.add(chips);
    const pose = new THREE.Object3D();
    const ink = new THREE.CanvasTexture(faces); ink.encoding = THREE.sRGBEncoding; ink.anisotropy = 4;
    const labels = new THREE.Mesh(top.geometry, new THREE.MeshStandardMaterial({map:ink, transparent:true, alphaTest:0.15}));
    labels.rotation.copy(top.rotation); labels.position.y = 0.055; parent.add(labels);
    const x = n=>36+n*55, y = n=>32+n*55;
    function drawGrid() {
      grid.fillStyle = '#d9b882'; grid.fillRect(0,0,c.width,c.height);
      grid.strokeStyle = '#705237'; grid.lineWidth = 2;
      grid.beginPath();
      for (let i=0;i<9;i++) { grid.moveTo(x(i),y(0)); grid.lineTo(x(i),y(9)); }
      for (let i=0;i<10;i++) { grid.moveTo(x(0),y(i)); grid.lineTo(x(8),y(i)); }
      for (const rank of [0,7]) {
        grid.moveTo(x(3),y(rank)); grid.lineTo(x(5),y(rank+2));
        grid.moveTo(x(5),y(rank)); grid.lineTo(x(3),y(rank+2));
      }
      grid.stroke();
    }
    drawGrid();
    function draw(turn, remaining) {
      ctx.clearRect(0,0,faces.width,faces.height);
      chips.count = remaining;
      ctx.textAlign='center'; ctx.textBaseline='middle';ctx.font='bold 26px serif';
      pieces.slice(0,remaining).forEach(([col,row,label], i) => {
        if (i===4 && turn%4 >= 1 && turn%4 <= 2) col++;
        if (i===12 && turn%4 >= 2) col++;
        if (variant) {col=8-col;row=9-row;}
        const px=x(col), py=y(row), radius=label==='漢'||label==='楚'?25:19;
        pose.position.set((px/512-0.5)*0.77,0.046,(py/560-0.5)*0.83);
        pose.scale.set(radius*0.77/512,0.016,radius*0.83/560); pose.rotation.y=Math.PI/8;
        pose.updateMatrix(); chips.setMatrixAt(i,pose.matrix);
        ctx.beginPath();
        for(let k=0;k<8;k++) {
          const angle = (k+0.5)*Math.PI/4;
          const dx=px+Math.cos(angle)*radius,dy=py+Math.sin(angle)*radius;
          if(k===0) ctx.moveTo(dx,dy); else ctx.lineTo(dx,dy);
        }
        ctx.closePath();ctx.fillStyle='#fbebc2';ctx.fill();
        ctx.lineWidth=3;ctx.strokeStyle='#8b6d45';ctx.stroke();
        ctx.fillStyle=i<7?'#9d3024':'#264f4c';ctx.fillText(label,px,py+1);
      });
      ink.needsUpdate=true; chips.instanceMatrix.needsUpdate=true;
    }
    draw(variant,14); return draw;
  }
  function makeChair(parent,x,z,yaw) {
    const g=group(parent,x,0.44,z);
    g.rotation.order='YXZ'; g.rotation.y=yaw;
    const seat=group(g,0,0,-0.105);
    box(seat,wood,0,0,0.115,0.46,0.06,0.44);
    const feet=group(g,0,-0.02,-0.02);
    const openAngle=-Math.atan2(0.19,0.42);
    const length=(0.42-0.021*Math.abs(Math.sin(openAngle)))/Math.cos(openAngle);
    for(const side of [-1,1]){
      box(g,frame,side*0.174,-0.02,-0.10,0.045,0.035,0.17);
      box(feet,frame,side*0.174,-length/2,0,0.042,length,0.042);
      box(g,frame,side*0.174,-0.03,-0.18,0.042,0.82,0.055);
    }
    box(g,wood,0,0.305,-0.18,0.46,0.16,0.055);
    feet.rotation.x=openAngle;
    return {kind:'chair',g,yaw,fold(k){
      seat.rotation.x=-Math.PI/2*k;
      feet.rotation.x=openAngle*(1-k);
    }};
  }
  function makeNotice(parent) {
    const post=group(parent,0,0,-1.52);
    box(post,frame,0,0.73,0,0.06,1.46,0.065);
    box(post,wood,0,1.30,0,0.91,0.54,0.07);
    const [mapCanvas,mapInk]=makeCanvas(256,128);
    mapInk.fillStyle='#ece9d8'; mapInk.fillRect(0,0,256,128);
    mapInk.fillStyle='#b3c2a0'; mapInk.fillRect(9,8,173,112);
    mapInk.strokeStyle='#f1e5ca';mapInk.lineWidth=12;
    mapInk.beginPath();mapInk.moveTo(12,99);mapInk.lineTo(85,62);
    mapInk.lineTo(173,41);mapInk.moveTo(52,12);mapInk.lineTo(91,64);mapInk.lineTo(115,119);mapInk.stroke();
    mapInk.fillStyle='#7e8980';
    for(let i=0;i<4;i++)mapInk.fillRect(195,28+i*16, i%2?33:45,3);
    const mapTexture=new THREE.CanvasTexture(mapCanvas);mapTexture.encoding=THREE.sRGBEncoding;
    const map=new THREE.Mesh(new THREE.PlaneGeometry(0.84,0.46),new THREE.MeshStandardMaterial({map:mapTexture, roughness:0.95}));
    map.position.set(0,1.30,0.036);post.add(map);
    const [c,ctx]=makeCanvas(768,448);
    const texture = signTexture(c, () => {
      ctx.fillStyle='#f6f3e6';ctx.fillRect(0,0,768,448);
      ctx.fillStyle='#37574b';ctx.fillRect(0,0,768,25);
      ctx.textAlign='center';ctx.fillStyle='#262c28';
      function line(text, baseline, size) {
        ctx.font='bold '+size+'px sans-serif';
        const width=ctx.measureText(text).width;
        if(width>720)ctx.font='bold '+(size*720/width)+'px sans-serif';
        ctx.fillText(text,384,baseline);
      }
      line(pigeonLocale.text('park'),145,80);
      const games=pigeonLocale.text('boardGames').split('\n');
      const size=games.length===1?86:64;
      games.forEach((text,i)=>line(text,258+(i-(games.length-1)/2)*68,size));
      ctx.fillStyle='#9c4034';line(pigeonLocale.text('forbidden'),371,86);
    });
    const sheet=new THREE.Mesh(new THREE.PlaneGeometry(0.86,0.50), new THREE.MeshBasicMaterial({map:texture}));
    sheet.position.set(0,1.30,0.040);post.add(sheet);sheet.visible=false;
    return sheet;
  }
  function boardsIncident() {
    const base=group(scene,-13.3,0,20.4);
    const origin=base.position;
    const sheet=makeNotice(base);
    const tables=[],chairs=[],players=[];
    const tops=[0x676657,0x655363,0x4b626d,0x826f58];
    const anchors=[];
    for (let tableIndex=0;tableIndex<2;tableIndex++) {
      const x=(tableIndex-0.5)*2.02;
      anchors.push(v(origin.x+x,0.76,origin.z));
      const g=group(base,x,0.72,0);
      box(g,wood,0,0,0,1.04,0.07,1.02);
      const hinges=[-1,1].map(end=>{
        // The two U-frames nest at different heights under the tabletop.
        const hinge=group(g,0,end<0?-0.115:-0.064,end*0.34);
        const length=(g.position.y+hinge.position.y-0.021*Math.sin(0.10))/Math.cos(0.10);
        const width=end<0?0.354:0.41;
        for(const side of [-1,1])
          box(hinge,frame,side*width,-length/2,0,0.042,length,0.042);
        box(hinge,frame,0,-length+0.14,0,width*2,0.037,0.037);
        hinge.rotation.x=-end*0.10;
        return hinge;
      });
      const board=group(g,0,0.04,0);
      const draw=janggiBoard(board,tableIndex);
      const bounds=new THREE.Box3(v(origin.x+x-0.52,0.685,origin.z-0.51),v(origin.x+x+0.52,0.81,origin.z+0.51));
      W.platforms.push(bounds);
      tables.push({kind:'table',g,draw,bounds,fold(k){
        hinges.forEach((hinge,i)=>hinge.rotation.x=(i?1:-1)*mix(-0.10,Math.PI/2,k));
      },turn:tableIndex,clock:tableIndex*1.3,remaining:14});
      for(const side of [-1,1]){
        const z=side*0.76,yaw=side<0?0:Math.PI;
        chairs.push(makeChair(base,x,z,yaw));
        const p=actor(base,{top:tops[players.length],hair:[0xaaaa9c,0x69635b,0x807c72,0xb1aca0][players.length]},x,z,yaw);
        sitPose(p,1); p.head.rotation.x=0.25;
        players.push(p);
      }
    }
    const watcher=actor(base,{top:0x63574b,hair:0x938f84},-2.10,0.32,Math.PI*0.52);
    const cart=group(base,0,0,0);
    const deckTop=0.265, cartStop=v(4.15,0,-0.05), exitZ=-6.3;
    box(cart,frame,0,0.22,0,1.16,0.09,2.16);
    for(const x of [-0.46,0.46]){
      for(const z of [-0.90,0.90]) mesh(cart,unitBall,rubber,x,0.105,z,0.07,0.105,0.105);
      box(cart,frame,x,0.58,-1.055,0.046,0.72,0.046);
    }
    box(cart,frame,0,0.94,-1.055,0.96,0.05,0.05); cart.visible=false;
    const handleOffset=1.41;
    const stacks={chair:{x:-0.325,z:0.57,top:deckTop}, table:{x:0,z:-0.49,top:deckTop}};
    const loads=[chairs[2],chairs[3],chairs[0],chairs[1],tables[1],tables[0]];
    const aisleX=cartStop.x-2.18;
    let staff,phase='play',t=0,handled=0,item,stack,aisleZ,pickX;
    let stops=[],startY,slot,atHeight,carryY;
    const box3=new THREE.Box3(), partBox=new THREE.Box3(), inverse=new THREE.Matrix4(), matrix=new THREE.Matrix4();
    const grips=[v(0,0,0),v(0,0,0)], down=v(0,-1,0), aim=v(0,0,0), elbow=v(0,0,0), axis=v(0,0,0);
    function change(next){phase=next;t=0;}
    function follow(stops,dt){
      const point=stops[0];
      if(!move(staff,point[0],point[1],1.55,dt))return false;
      staff.group.position.set(point[0],0,point[1]);
      stops.shift();return !stops.length;
    }
    function resetPose(){
      staff.upper.position.y=0.92;staff.upper.rotation.x=0;
      staff.legs.forEach(({leg})=>leg.position.y=0.92);
      staff.arms.forEach(({arm,fore})=>{arm.rotation.set(0,0,0);fore.rotation.set(0,0,0);});
      animIdle(staff);
    }
    // Solve the two arm joints against contact points in world space.
    function reach(grip,weight,walking){
      const height=(grip[0].y+grip[1].y)/2;
      const drop=THREE.MathUtils.clamp(1.11-height,0,0.69)*weight;
      staff.upper.position.y=0.92-drop;
      staff.upper.rotation.x=(0.12+0.33*drop)*weight;
      const bend=Math.acos(1-drop/0.88);
      const stride=walking?Math.sin(staff.phase*5.2)*0.42:0;
      staff.legs.forEach(({leg,shin},i)=>{
        const step=i?-stride:stride;
        leg.position.y=0.92-drop;leg.rotation.x=-bend+step;
        shin.rotation.x=2*bend+Math.max(0,-step)*0.55;
      });
      staff.arms.forEach(({arm,fore},i)=>{
        const target=staff.upper.worldToLocal(aim.copy(grip[i])).sub(arm.position);
        const d=THREE.MathUtils.clamp(target.length(),0.025,0.5799);
        axis.copy(target).normalize();
        const along=(0.30**2-0.28**2+d*d)/(2*d);
        elbow.set(i?0.7:-0.7,-1,-0.45);
        elbow.addScaledVector(axis,-elbow.dot(axis)).normalize()
          .multiplyScalar(Math.sqrt(Math.max(0,0.30**2-along**2))).addScaledVector(axis,along);
        arm.quaternion.setFromUnitVectors(down,elbow.normalize());
        target.copy(axis).multiplyScalar(d).addScaledVector(elbow,-0.30);
        target.applyQuaternion(inverseArm.copy(arm.quaternion).invert()).normalize();
        fore.quaternion.setFromUnitVectors(down,target);
        if(weight<1){
          arm.quaternion.slerp(identity,1-weight);fore.quaternion.slerp(identity,1-weight);
        }
      });
    }
    const identity=new THREE.Quaternion(), inverseArm=new THREE.Quaternion();
    function holdItem(weight=1,walking=false){
      // Left and right hands meet the near edge, including while the chair tilts.
      if(item.kind==='table'){
        grips.forEach((p,i)=>item.g.localToWorld(p.set(-0.51,0,(i?-1:1)*0.185)));
      }else{
        const near=item.yaw===0?-0.174:0.174;
        grips.forEach((p,i)=>{
          const high=item.yaw===0?i===1:i===0;
          item.g.localToWorld(p.set(near,high?0.295:0.075,-0.18));
        });
      }
      reach(grips,weight,walking);
    }
    function holdCart(walking){
      grips.forEach((p,i)=>cart.localToWorld(p.set(i?0.185:-0.185,0.94,-1.055)));
      reach(grips,1,walking);
    }
    // Empty chip instances and transparent labels have no load-bearing surface.
    function packedBounds(){
      item.g.updateWorldMatrix(true,true);
      inverse.copy(base.matrixWorld).invert();box3.makeEmpty();
      item.g.traverse(m=>{
        if(!m.isMesh || m.isInstancedMesh || m.geometry.type==='PlaneGeometry')return;
        if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
        matrix.multiplyMatrices(inverse,m.matrixWorld);
        box3.union(partBox.copy(m.geometry.boundingBox).applyMatrix4(matrix));
      });
      return box3;
    }
    function nextLoad(){
      item=loads[handled];
      const chair=item.kind==='chair';
      stack=stacks[item.kind];
      aisleZ=chair?Math.sign(item.g.position.z)*2.35:2.35;
      pickX=item.g.position.x-(chair?0.62:0.97);
      // Leave clearance over the highest load until the worker starts lowering it.
      carryY=Math.max(0.98,stack.top+0.27);
      const gripZ=item.g.position.z-(chair?0.18*Math.cos(item.yaw):0);
      stops=[[aisleX,staff.group.position.z],[aisleX,aisleZ],[pickX,aisleZ],[pickX,gripZ]];
      change('approachLoad');
    }
    function carry(stops,dt){
      const arrived=follow(stops,dt);
      // Keep the load level and sidestep through the clear aisle.
      staff.group.rotation.y=Math.PI/2;holdItem(1,!arrived);
      return arrived;
    }
    function play(dt) {
      tables.forEach((table,i)=>{
        table.clock+=dt;
        if(table.clock>=3.4){
          table.clock-=3.4;
          table.turn++;table.draw(table.turn,14);
          localSound(anchors[i],'wood');
        }
        const p=players[2*i+table.turn%2], other=players[2*i+1-table.turn%2];
        const reach = progress(table.clock,2.65,3.35);
        p.arms[1].arm.rotation.x=-0.24-0.84*reach;
        other.arms[1].arm.rotation.x=-0.28-0.72*(1-progress(table.clock,0,0.48));
        p.upper.rotation.x=0.14+0.12*reach;
        p.head.rotation.y=0.13*Math.sin(table.clock);
      });
      watcher.upper.rotation.x=0.18;
      watcher.arms[1].arm.rotation.x=-0.32-0.61*progress(Math.sin(t*0.9),0.35,1);
    }
    function walkAway(dt) {
      players.concat(watcher).forEach((p,i)=>{
        if(!p.group.visible) return;
        const lane=i===4?-2.5:(i<2?-1:1);
        const side=i%2===0?-1:1;
        if(!p.clearChair) {
          // Slip sideways out of the chair before turning down the aisle.
          if(move(p, lane*1.75, i===4?0.55:side*0.79,1.35,dt)) p.clearChair=true;
        } else if(move(p,lane*(3.4+i*0.2),side*(7.1+i*0.45),1.18,dt)) {
          p.group.visible=false;
        }
      });
    }
    const event={
      anchors,labelHeight:0.40,reported:false,
      report(){
        if(event.reported)return;
        event.reported=true;phase='arrive';t=0;
        staff=worker(base);staff.group.position.set(cartStop.x,0,exitZ);
        cart.position.set(cartStop.x,0,exitZ+handleOffset);cart.visible=true;
      },
      update(dt){
        if(phase==='done')return;
        t+=dt;
        if(phase==='play'){play(dt);return;}
        if(phase==='arrive'){
          play(dt);
          const arrived=move(staff,cartStop.x,cartStop.z-handleOffset,1.6,dt);
          cart.position.set(cartStop.x,0,staff.group.position.z+handleOffset);
          staff.group.rotation.y=0;holdCart(!arrived);
          if(arrived){cart.position.copy(cartStop);resetPose();phase='post';t=0;}
          return;
        }
        if(phase==='post'){
          if(move(staff,0.12,-1.02,1.45,dt)){
            staff.group.rotation.y=Math.PI;phase='pin';t=0;
          }
          return;
        }
        if(phase==='pin'){
          staff.arms[1].arm.rotation.x=-1.8*progress(t,0,0.55);
          if(t>=0.50)sheet.visible=true;
          if(t>=1.15){animIdle(staff);phase='pack';t=0;}
          return;
        }
        if(phase==='pack'){
          tables.forEach((table,i)=>{
            const k=progress(t,0.55+i*0.25,2.95+i*0.25);
            const left=Math.ceil(14*(1-k));
            if(left!==table.remaining){
              table.remaining=left;table.draw(table.turn,left);
              if(left%4===0)localSound(anchors[i],'wood');
            }
            for(const p of players.slice(i*2,i*2+2)){
              p.arms[1].arm.rotation.x=-0.48-0.58*Math.abs(Math.sin(k*Math.PI*3));
              p.arms[1].arm.rotation.z=0.28*Math.sin(k*Math.PI*4);
              p.upper.rotation.x=0.19+0.14*Math.sin(k*Math.PI);
            }
          });
          if(t>=3.3){
            const rise=progress(t,3.3,4.35);
            players.forEach((p,i)=>{
              sitPose(p,1-rise);
              p.group.position.x=chairs[i].g.position.x+(i%2?1:-1)*0.32*rise;
              p.arms[1].arm.rotation.x*=(1-rise);
            });
          }
          if(t>=4.35)nextLoad();
          return;
        }
        walkAway(dt);
        if(phase==='approachLoad'){
          if(follow(stops,dt)){
            staff.group.rotation.y=Math.PI/2;
            startY=item.g.position.y;change('lift');
          }
          return;
        }
        if(phase==='lift'){
          const lift=progress(t,0.38,1.08);
          if(lift>0 && item.bounds){
            const at=W.platforms.indexOf(item.bounds);
            if(at>=0)W.platforms.splice(at,1);
            item.bounds=null;
          }
          item.g.position.y=mix(startY,carryY,lift);
          holdItem(progress(t,0,0.38));
          if(t>=1.08){
            staff.group.attach(item.g);
            stops=[[pickX,aisleZ]];change('clearLoad');
          }
          return;
        }
        if(phase==='clearLoad'){
          if(carry(stops,dt))change('fold');
          return;
        }
        if(phase==='fold'){
          item.fold(progress(t,0,0.72));
          if(item.kind==='chair'){
            // Temporarily use the plaza axes to tip the folded chair onto its back.
            if(item.g.parent!==base)base.attach(item.g);
            item.g.rotation.x=-Math.PI/2*progress(t,0.72,1.38);
          }
          holdItem();
          if(t>=1.38){
            base.attach(item.g);
            const bounds=packedBounds();
            const center=bounds.getCenter(aim);
            slot=v(cart.position.x+stack.x+item.g.position.x-center.x,
              stack.top+item.g.position.y-bounds.min.y,
              cart.position.z+stack.z+item.g.position.z-center.z);
            atHeight=slot.y+bounds.max.y-item.g.position.y;
            const dockX=staff.group.position.x+slot.x-item.g.position.x;
            const dockZ=staff.group.position.z+slot.z-item.g.position.z;
            staff.group.attach(item.g);
            // Approach the open long side. Slide above the stack before lowering.
            stops=[[aisleX,aisleZ],[aisleX,dockZ],[dockX,dockZ]];
            change('carry');
          }
          return;
        }
        if(phase==='carry'){
          if(carry(stops,dt)){
            base.attach(item.g);startY=item.g.position.y;change('lower');
          }
          return;
        }
        if(phase==='lower'){
          if(item.g.parent===base){
            item.g.position.y=mix(startY,slot.y,progress(t,0,0.8));
            if(t>=0.8){cart.attach(item.g);stack.top=atHeight;}
          }
          holdItem(1-progress(t,0.8,1.12));
          if(t>=1.12){
            resetPose();handled++;
            if(handled<loads.length)nextLoad();
            else{
              stops=[[aisleX,staff.group.position.z],[aisleX,cartStop.z-handleOffset],
                [cartStop.x,cartStop.z-handleOffset]];
              change('returnCart');
            }
          }
          return;
        }
        if(phase==='returnCart'){
          if(follow(stops,dt)){staff.group.rotation.y=0;change('leave');}
          return;
        }
        if(phase==='leave'){
          const arrived=move(staff,cartStop.x,exitZ,1.55,dt);
          staff.group.rotation.y=0;
          cart.position.set(cartStop.x,0,staff.group.position.z+handleOffset);
          holdCart(!arrived);
          if(arrived){base.remove(cart,staff.group);phase='done';}
        }
      }
    };
    return event;
  }
  return [benchIncident(),boardsIncident()];
}

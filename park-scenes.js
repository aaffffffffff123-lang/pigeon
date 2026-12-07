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
    const chair=group(parent,x,0,z);
    chair.rotation.y=yaw;
    box(chair,wood,0,0.442,0,0.46,0.065,0.46);
    for(const side of [-1,1]){
      box(chair,frame,side*0.174,0.21,0.17,0.042,0.42,0.048);
      box(chair,frame,side*0.174,0.41,-0.17,0.042,0.82,0.048);
    }
    box(chair,wood,0,0.745,-0.18,0.46,0.16,0.055);
    return chair;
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
    ctx.fillStyle='#f6f3e6';ctx.fillRect(0,0,768,448);
    ctx.fillStyle='#37574b';ctx.fillRect(0,0,768,25);
    ctx.textAlign='center';ctx.fillStyle='#262c28';
    ctx.font='bold 80px sans-serif';ctx.fillText('공원 내',384,145);
    ctx.font='bold 86px sans-serif';ctx.fillText('장기·바둑 등',384,258);
    ctx.fillStyle='#9c4034';ctx.fillText('오락행위 금지',384,371);
    const texture=new THREE.CanvasTexture(c);texture.encoding=THREE.sRGBEncoding;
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
      const g=group(base,x,0,0);
      box(g,wood,0,0.72,0,1.04,0.07,1.02);
      const legs=group(g,0,0.69,0);
      for (const side of [-1,1]) {
        for (const end of [-1,1]) {
          const leg = box(legs,frame,side*0.37,-0.34,end*0.32,0.046,0.69,0.046);
          leg.rotation.x = -end*0.11;
        }
        box(legs,frame,side*0.37,-0.49,0,0.037,0.037,0.68);
      }
      const board=group(g,0,0.76,0);
      const draw=janggiBoard(board,tableIndex);
      const bounds=new THREE.Box3(v(origin.x+x-0.52,0.685,origin.z-0.51),v(origin.x+x+0.52,0.81,origin.z+0.51));
      W.platforms.push(bounds);
      tables.push({g,legs,board,draw,bounds,turn:tableIndex,clock:tableIndex*1.3,remaining:14});
      for(const side of [-1,1]){
        const z=side*0.72,yaw=side<0?0:Math.PI;
        chairs.push(makeChair(base,x,z,yaw));
        const p=actor(base,{top:tops[players.length],hair:[0xaaaa9c,0x69635b,0x807c72,0xb1aca0][players.length]},x,z,yaw);
        sitPose(p,1); p.head.rotation.x=0.25;
        players.push(p);
      }
    }
    const watcher=actor(base,{top:0x63574b,hair:0x938f84},-2.10,0.32,Math.PI*0.52);
    const cart=group(base,0,0,0);
    box(cart,frame,0,0.22,0,1.12,0.09,1.08);
    for(const x of [-0.44,0.44]){
      for(const z of [-0.4,0.4]) mesh(cart,unitBall,rubber,x,0.105,z,0.07,0.105,0.105);
      box(cart,frame,x,0.57,-0.49,0.046,0.70,0.046);
    }
    box(cart,frame,0,0.9,-0.49,0.91,0.05,0.05); cart.visible=false;
    let staff,phase='play',t=0,handled=0,seatProgress=0;
    const cartStop = v(2.09,0,-0.05);
    const exitZ = -6.3;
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
        staff=worker(base);staff.group.position.set(2.1,0,exitZ);
        cart.visible=true;
      },
      update(dt){
        if(phase==='done')return;
        t+=dt;
        if(phase==='play'){play(dt);return;}
        if(phase==='arrive'){
          play(dt);
          const arrived=move(staff,cartStop.x,cartStop.z-0.9,1.6,dt);
          cart.position.set(staff.group.position.x,0,staff.group.position.z+0.88);
          if(arrived){phase='post';t=0;}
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
              p.group.position.x=chairs[i].position.x+(i%2?1:-1)*0.32*rise;
              p.arms[1].arm.rotation.x*=(1-rise);
            });
          }
          if(t>=4.35){phase='collect';t=0;}
          return;
        }
        walkAway(dt);
        if(phase==='collect'){
          const table=tables[handled];
          if(!move(staff,table.g.position.x,-0.66,1.6,dt))return;
          staff.group.rotation.y=0;phase='load';t=0;return;
        }
        if(phase==='load'){
          const table=tables[handled];
          const lift=progress(t,0.10,0.82);
          staff.upper.rotation.x=0.58*(1-progress(t,0.4,1.05));
          staff.arms[0].arm.rotation.x=staff.arms[1].arm.rotation.x=-0.95*lift;
          table.legs.scale.y=1-0.94*lift;
          if(t>=0.45 && table.bounds){
            const at=W.platforms.indexOf(table.bounds);if(at>=0)W.platforms.splice(at,1);
            table.bounds=null;
          }
          table.g.position.y=0.24*lift;
          if(t>=0.90){phase='haul';t=0;} return;
        }
        if(phase==='haul'){
          const table=tables[handled];
          const x=staff.group.position.x,z=staff.group.position.z;
          const arrived=move(staff,cartStop.x,cartStop.z-0.66,1.5,dt);
          table.g.position.x+=staff.group.position.x-x;table.g.position.z+=staff.group.position.z-z;
          staff.group.rotation.y=0;
          staff.arms.forEach(a=>a.arm.rotation.x=-1.0);
          if(arrived){phase='stack';t=0;}
          return;
        }
        if(phase==='stack'){
          const table=tables[handled];
          table.g.position.y=mix(0.24,-0.425+handled*0.145,progress(t,0,0.64));
          if(t>=0.65){
            cart.attach(table.g);handled++;animIdle(staff);t=0;
            phase=handled<2?'collect':'chairs';
          }
          return;
        }
        if(phase==='chairs'){
          const chair=chairs[seatProgress], startX=anchors[Math.floor(seatProgress/2)].x-origin.x;
          const z=seatProgress%2?0.72:-0.72;
          if(!chair.userData.taken){
            if(move(staff,startX-0.32,z-0.28,1.65,dt)){
              chair.userData.taken=true;t=0;
            }
            return;
          }
          const k=progress(t,0,1.0);
          chair.position.set(mix(startX,(seatProgress-1.5)*0.68,k),0.085*Math.sin(k*Math.PI),mix(z,0.48,k));
          chair.rotation.y=mix(seatProgress%2?Math.PI:0,0,k);
          staff.group.position.set(chair.position.x-0.32,0,chair.position.z-0.28);
          staff.group.rotation.y=0.55;staff.upper.rotation.x=0.33;
          if(t>=1){seatProgress++;t=0;if(seatProgress===4){staff.upper.rotation.x=0;phase='returnCart';}}
          return;
        }
        if(phase==='returnCart'){
          if(move(staff,cartStop.x,cartStop.z-0.87,1.6,dt)){phase='leave';t=0;}
          return;
        }
        if(phase==='leave'){
          const arrived=move(staff,cartStop.x,exitZ,1.55,dt);
          cart.position.set(staff.group.position.x,0,staff.group.position.z+0.87);
          if(arrived){cart.visible=false;staff.group.visible=false;phase='done';}
        }
      }
    };
    return event;
  }
  return [benchIncident(),boardsIncident()];
}

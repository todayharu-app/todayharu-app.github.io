import "./vendor/three-r147.js";

// 같은 방을 다시 열어도 결 무늬가 바뀌지 않도록 고정 시드를 쓴다.
function surface(T,kind,w,h){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext("2d");
  let seed=28;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  ctx.fillStyle="#fff";
  ctx.fillRect(0,0,512,512);
  function board(x,y,width,depth){
    ctx.save();
    ctx.translate(x,y);
    ctx.beginPath();
    ctx.rect(0,0,width,depth);
    ctx.clip();
    ctx.fillStyle="rgba(95,62,30,"+random()*.1+")";
    ctx.fillRect(0,0,width,depth);
    for(let j=0;j<depth;j+=2){
      ctx.strokeStyle="rgba(100,62,25,"+random()*.21+")";
      ctx.beginPath();
      ctx.moveTo(0,j);
      ctx.bezierCurveTo(width*.4,j+7,width*.6,j-10*random(),width,j);
      ctx.stroke();
    }
    if(kind!=="oak"){
      ctx.strokeStyle="#bca893";
      ctx.lineWidth=2;
      ctx.strokeRect(0,0,width,depth);
    }
    ctx.restore();
  }
  if(kind==="oak")board(0,0,512,512);
  else if(kind==="plank"){
    for(let row=0;row<8;row++)for(let col=-1;col<2;col++)
      board(col*256+row%3*84,row*64,256,64);
  }else if(kind==="herring"){
    for(let j=-4;j<8;j++)for(let i=-4;i<12;i+=8){
      const x=(i+j)*64,y=j*64;
      board(x,y,256,64);
      ctx.save();
      ctx.translate(x+320,y-192);
      ctx.rotate(Math.PI/2);
      board(0,0,256,64);
      ctx.restore();
    }
  }else if(kind.startsWith("tile")){
    ctx.strokeStyle="#bbb";
    ctx.lineWidth=5;
    ctx.strokeRect(0,0,512,512);
  }else{
    for(let i=0;i<512;i+=4){
      ctx.fillStyle="rgba(45,40,35,"+(kind==="cloth"?.08+random()*.19:random()*.04)+")";
      ctx.fillRect(0,i,512,2);
      if(kind==="cloth")ctx.fillRect(i,0,2,512);
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.encoding=T.sRGBEncoding;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  const span={plank:160,herring:120,tile:30,tile60:60}[kind];
  if(span)map.repeat.set(w/span,h/span);
  return map;
}

// 세분한 상자의 각 꼭짓점을 안쪽 상자에서 반지름만큼 밀어낸다.
function roundedBox(T,width,height,depth,radius){
  const geometry=new T.BoxGeometry(width,height,depth,5,5,5);
  const {position,normal}=geometry.attributes;
  const limit=new T.Vector3(width,height,depth).multiplyScalar(.5).subScalar(radius);
  const min=limit.clone().negate(), p=new T.Vector3(), core=p.clone();
  // 긴 면에서도 곡면에 정점이 모이도록 축마다 중앙 평면을 늘린다.
  function edge(value,size){
    const t=Math.round(Math.abs(value)*10/size);
    return Math.sign(value)*(size/2-radius+(t-1)*radius/4);
  }
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    p.set(edge(p.x,width),edge(p.y,height),edge(p.z,depth));
    core.copy(p).clamp(min,limit);
    p.sub(core).normalize();
    normal.setXYZ(i,p.x,p.y,p.z);
    p.multiplyScalar(radius).add(core);
    position.setXYZ(i,p.x,p.y,p.z);
  }
  return geometry;
}

// 마주 보는 벽 사이의 짧은 틈만 연결한다. 외벽 문 너머는 이동할 수 없다.
function passages(rooms,ops){
  const spans=[];
  for(const o of ops){
    if(o.t!=="door"&&o.t!=="open")continue;
    const [u,v,width,depth]=o.o==="h"?["x","y","w","h"]:["y","x","h","w"];
    for(const near of rooms)for(const far of rooms){
      const a=near[v]+near[depth], b=far[v];
      if(near===far||b-a < -12||b-a>40||Math.min(Math.abs(o[v]-a),Math.abs(o[v]-b))>6)continue;
      const start=Math.max(o[u],near[u],far[u]);
      const end=Math.min(o[u]+o.len,near[u]+near[width],far[u]+far[width]);
      if(end<=start)continue;
      spans.push({[u]:start,[v]:a,[width]:end-start,[depth]:b-a,
        room:near,other:far,opening:{...o,[u]:start,len:end-start},axis:v,a,b});
    }
  }
  return spans;
}

// 평면 좌표(cm)의 이동 기준점과 시선 카메라를 분리한다.
function walkCamera(T,tour,view,update){
  const origin=new T.Group(), camera=new T.PerspectiveCamera(72,1,1,30000);
  origin.add(camera);
  camera.position.y=145;
  const {rooms,blocks,select}=tour, pos=origin.position;
  const canvas=view.querySelector("canvas"), label=view.querySelector("output");
  let drag, last=0, active;
  const roomAt=(x,y)=>{
    const inside=r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
    return rooms.find(inside)||tour.spans.find(inside)?.room;
  };
  function clear(x,y){
    return roomAt(x,y)&&!blocks.some(b=>x>b.x-16&&x<b.x+b.w+16&&y>b.y-16&&y<b.y+b.h+16);
  }
  function identify(){
    active=roomAt(pos.x,pos.z);
    select.selectedIndex=rooms.indexOf(active);
    label.textContent=active.n;
  }
  function enter(r){
    const cx=r.x+r.w/2, cy=r.y+r.h/2;
    const target=r.doors.find(d=>d.open)||r.doors[0];
    const tx=target?.x??cx, ty=target?.y??cy;
    // 통로 반대편에서 시작하고 가구가 있으면 가장 가까운 빈 자리로 옮긴다.
    const sx=cx+Math.sign(target?cx-tx:1)*r.w*.29;
    const sy=cy+Math.sign(target?cy-ty:1)*r.h*.29;
    let x=sx,y=sy;
    if(!clear(x,y)){
      let best=Infinity;
      for(let a=r.x+22;a<r.x+r.w-20;a+=10)for(let b=r.y+22;b<r.y+r.h-20;b+=10){
        const distance=(a-sx)**2+(b-sy)**2;
        if(distance<best&&clear(a,b)){best=distance;x=a;y=b;}
      }
      if(!isFinite(best))return false;
    }
    pos.set(x,0,y);
    origin.rotation.y=Math.atan2(x-tx,y-ty);
    camera.rotation.x=-.34;
    identify();
    update();
    return true;
  }
  const initial=rooms[select.selectedIndex];
  const rank=r=>r===initial?-1:/현관/.test(r.n)?0:/거실/.test(r.n)?1:2;
  if(![...rooms].sort((a,b)=>rank(a)-rank(b)).some(enter))throw Error("No walkable floor");
  tour.enter=r=>{
    if(!enter(r)){
      identify();
      label.textContent+=" · 선택한 방에 설 자리가 없어요";
    }
  };
  canvas.onpointerdown=e=>{
    if(drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:origin.rotation.y,pitch:camera.rotation.x};
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    origin.rotation.y=drag.yaw+(e.clientX-drag.x)*.006;
    camera.rotation.x=Math.max(-1.45,Math.min(1.45,drag.pitch+(e.clientY-drag.y)*.006));
    update();
  };
  canvas.onlostpointercapture=()=>drag=null;
  const keys=new Set(), stick=view.querySelector(".stick30"), knob=stick.querySelector("circle");
  let pointer, lateral=0, forward=0;
  function steer(e){
    if(pointer!==e.pointerId)return;
    const box=stick.getBoundingClientRect();
    const x=e.clientX-box.left-box.width/2, y=e.clientY-box.top-box.height/2;
    const scale=Math.max(32,Math.hypot(x,y));
    lateral=x/scale;
    forward=-y/scale;
    knob.setAttribute("cx",50+30*lateral);
    knob.setAttribute("cy",50-30*forward);
    update();
  }
  function resetStick(){
    pointer=null;
    lateral=forward=0;
    knob.setAttribute("cx",50);
    knob.setAttribute("cy",50);
  }
  stick.onpointerdown=e=>{
    if(pointer!=null)return;
    pointer=e.pointerId;
    stick.setPointerCapture(pointer);
    steer(e);
  };
  stick.onpointermove=steer;
  stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
    if(e.pointerId===pointer)resetStick();
  };
  const listeners=new AbortController(), options={signal:listeners.signal};
  window.addEventListener("keydown",e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches?.("select,input,textarea"))return;
    if(!/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code))return;
    e.preventDefault();
    keys.add(e.code);
    update();
  },options);
  window.addEventListener("keyup",e=>keys.delete(e.code),options);
  window.addEventListener("blur",()=>{keys.clear();resetStick();drag=null;},options);
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  const map=view.querySelector(".map30").getContext("2d");
  const {minX,minY,width,height}=tour.bounds, scale=200/Math.max(width,height);
  function drawMap(){
    map.setTransform(1,0,0,1,0,0);
    map.clearRect(0,0,220,220);
    map.translate(110,110);
    map.scale(scale,scale);
    map.translate(-minX-width/2,-minY-height/2);
    map.fillStyle="#fffaf0";
    for(const r of [...rooms,...tour.spans])map.fillRect(r.x,r.y,r.w,r.h);
    map.fillStyle="#59635d";
    for(const b of tour.wallBlocks)map.fillRect(b.x,b.y,Math.max(b.w,2/scale),Math.max(b.h,2/scale));
    map.translate(pos.x,pos.z);
    map.scale(1/scale,1/scale);
    map.rotate(-origin.rotation.y);
    map.fillStyle="#ff572f";
    map.beginPath();
    map.moveTo(0,-15);map.lineTo(9,9);map.lineTo(0,5);map.lineTo(-9,9);
    map.fill();
  }
  function move(side,ahead){
    const n=Math.max(1,Math.ceil(Math.hypot(side,ahead)/4));
    const sin=Math.sin(origin.rotation.y),cos=Math.cos(origin.rotation.y);
    const dx=(cos*side-sin*ahead)/n, dy=(-sin*side-cos*ahead)/n;
    for(let i=0;i<n;i++){
      if(clear(pos.x+dx,pos.z))pos.x+=dx;
      if(clear(pos.x,pos.z+dy))pos.z+=dy;
    }
    if(roomAt(pos.x,pos.z)!==active)identify();
  }
  return {camera,dispose:()=>listeners.abort(),step(){
    const x=lateral+held("KeyD","ArrowRight")-held("KeyA","ArrowLeft");
    const y=forward+held("KeyW","ArrowUp")-held("KeyS","ArrowDown");
    if(x||y){
      const now=performance.now(), stride=(last?Math.min(50,now-last):16)*.13/Math.max(1,Math.hypot(x,y));
      move(x*stride,y*stride);
      last=now;
      update();
    }else last=0;
    drawMap();
    origin.updateMatrixWorld();
  }};
}

export function mount(host,r,ops,parts,floor,wall,release,tour){
  let walk;
  const T=window.THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(33);
  const view=document.createElement("div");
  view.className="room3d";
  view.innerHTML=`<canvas aria-label="3D 조감도"></canvas>
    <div class="camera25">
      <button type="button" class="sec" aria-label="왼쪽 회전">↶</button>
      <button type="button" class="sec" aria-label="오른쪽 회전">↷</button>
      <button type="button" class="sec" aria-label="축소">−</button>
      <button type="button" class="sec" aria-label="확대">+</button>
      <button type="button" class="sec">초기화</button>
    </div>
    <label class="daylight">햇빛<select>
      <option>아침</option><option selected>낮</option><option>저녁</option>
    </select></label><output></output>`;
  if(tour){
    view.classList.add("tour29");
    view.querySelector("canvas").tabIndex=0;
    view.querySelector("canvas").setAttribute("aria-label","집 구경 · 드래그로 둘러보기");
    view.querySelector(".camera25").remove();
    view.insertAdjacentHTML("beforeend",`
      <canvas width="220" height="220" class="map30" aria-label="현재 위치와 시선 방향"></canvas>
      <svg class="stick30" viewBox="0 0 100 100" aria-label="이동 조이스틱">
        <path d="M50 6v8M50 86v8M6 50h8M86 50h8" stroke="white" stroke-width="3"/>
        <circle cx="50" cy="50" r="18" fill="white"/>
      </svg>
      <p class="note">드래그로 둘러보고 조이스틱, WASD 또는 방향키로 걸어요.</p>`);
  }
  const expand=document.createElement("button");
  expand.type="button";
  expand.className="expand30 sec";
  expand.textContent="전체 화면";
  view.append(expand);
  function resize(){
    expand.textContent=document.fullscreenElement===view||view.classList.contains("wide30")?"화면 축소":"전체 화면";
    update();
  }
  view.onfullscreenchange=resize;
  expand.onclick=async()=>{
    if(document.fullscreenElement===view)await document.exitFullscreen();
    else if(view.classList.contains("wide30"))view.classList.remove("wide30");
    else try{await view.requestFullscreen();}catch{view.classList.add("wide30");}
    resize();
  };

  const canvas=view.querySelector("canvas"), output=view.querySelector("output");
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  const mobile=matchMedia("(pointer: coarse), (max-width: 760px)").matches;
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.5:2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const time=view.querySelector("select");
  const sun=new T.DirectionalLight(), sky=new T.HemisphereLight(0xffffff,0xffebda);
  const textures=new Map(), shapes=new Map();
  const invisible=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  renderer.setClearColor(0xf7f7f5);
  const cube=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(.5,.5,1,28);
  const materials=new Map(), walls=[], targets=[];
  const {w,h}=r, height=Math.max(230,...parts.map(p=>p.Z));
  const center=new T.Vector3(w/2,height/2,h/2);
  let angle=Math.PI/4, zoom=1, frame=0, observer, disposed=false;
  function dispose(){
    if(disposed)return;
    disposed=true;
    walk?.dispose();
    observer?.disconnect();
    cancelAnimationFrame(frame);
    canvas.removeEventListener("webglcontextlost",release);
    view.remove();
    host.classList.remove("has3d");
    host.querySelectorAll("li").forEach(li=>li.classList.remove("active"));
    sun.shadow.dispose();
    invisible.dispose();
    textures.forEach(t=>t.dispose());
    shapes.forEach(g=>g.dispose());
    cube.dispose();
    cylinder.dispose();
    materials.forEach(m=>m.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  }
  // 평면도 x,y를 Three.js의 X,Z에 놓고 높이는 Y로 변환한다.
  function solid(parent,x,y,X,Y,z,Z,color,kind="",round=false,radius=0){
    const floorSize=parent.userData.floorSize;
    const textureKey=floorSize?kind+":"+floorSize.join(","):kind;
    const key=textureKey+":"+color;
    if(!materials.has(key)){
      if(kind&&!textures.has(textureKey))textures.set(textureKey,surface(T,kind,...(floorSize||[w,h])));
      materials.set(key,new T.MeshStandardMaterial({
        color:new T.Color(color).convertSRGBToLinear(),map:textures.get(textureKey)||null,
        roughness:kind==="metal"?.32:kind==="white"?.48:.85,
        metalness:kind==="metal"?.55:0
      }));
    }
    const dims=[Math.abs(X-x),Z-z,Math.abs(Y-y)];
    let geometry=round?cylinder:cube;
    if(radius&&!round){
      const size=dims.join(",")+":"+radius;
      if(!shapes.has(size))shapes.set(size,roundedBox(T,...dims,Math.min(radius,.46*Math.min(...dims))));
      geometry=shapes.get(size);
    }
    const mesh=new T.Mesh(geometry,materials.get(key));
    mesh.receiveShadow=true;
    mesh.castShadow=!!tour;
    mesh.position.set((x+X)/2,(z+Z)/2,(y+Y)/2);
    if(geometry===cube||round)mesh.scale.set(...dims);
    parent.add(mesh);
    return mesh;
  }
  function buildRoom(r,parts,floor,wall){
    const {w,h}=r, root=new T.Group();
    scene.add(root);
    if(tour){
      r.doors=[];
      root.position.set(r.x,0,r.y);
      solid(root,0,0,w,h,230,236,0xfaf8f3);
    }
    root.userData.floorSize=[w,h];
    solid(root,0,0,w,h,-6,0,floor.c,floor.k);
    delete root.userData.floorSize;
    let windowWall;
    for(const horizontal of [true,false])for(const far of [false,true]){
      const group=new T.Group();
      root.add(group);
      walls.push({group,horizontal,far});
      const length=horizontal?w:h, edge=far?(horizontal?h:w):0, outer=edge+(far?1:-1)*(tour?-5:12);
      function segment(a,b,z,Z,c=wall){
        if(b<=a)return;
        if(tour&&z===0){
          const low=Math.min(edge,outer);
          tour.blocks.push(horizontal?{x:r.x+a,y:r.y+low,w:b-a,h:5}:{x:r.x+low,y:r.y+a,w:5,h:b-a});
        }
        if(tour&&z===0){
          const lip=outer+(far?-1:1);
          if(horizontal)solid(group,a,outer,b,lip,0,8,0xb9aa99);
          else solid(group,outer,a,lip,b,0,8,0xb9aa99);
        }
        if(horizontal)solid(group,a,edge,b,outer,z,Z,c);
        else solid(group,edge,a,outer,b,z,Z,c);
      }
      let end=0;
      for(const o of (tour?r.cuts:ops).filter(o=>o.o===(horizontal?"h":"v")).sort((a,b)=>horizontal?a.x-b.x:a.y-b.y)){
        if(Math.abs((horizontal?o.y-r.y:o.x-r.x)-edge)>6)continue;
        const start=horizontal?o.x-r.x:o.y-r.y;
        const a=Math.max(end,start), b=Math.min(length,start+o.len);
        if(b<=a)continue;
        segment(end,a,0,230);
        if(o.t==="win"){
          segment(a,b,0,82);
          segment(a,b,82,86,0xf4f3ef);
          segment((a+b)/2-1,(a+b)/2+1,86,210,0xf4f3ef);
          const direction=far?1:-1;
          if(!windowWall||b-a>windowWall.width)windowWall={group,horizontal,direction,width:b-a};
        }
        else if(tour){
          const mid=(a+b)/2, inset=edge;
          r.doors.push({open:o.t==="open",x:r.x+(horizontal?mid:inset),y:r.y+(horizontal?inset:mid)});
        }
        if(tour && o.t!=="win"){
          const lip=outer+(far?-1:1);
          for(const at of [a,b]){
            if(horizontal)solid(group,at-1,edge,at+1,lip,0,o.t==="open"?230:210,0xb9aa99);
            else solid(group,edge,at-1,lip,at+1,0,o.t==="open"?230:210,0xb9aa99);
          }
        }
        if(o.t!=="open")segment(a,b,210,230);
        end=b;
      }
      segment(end,length,0,230);
    }
    const finishes={"#C89F6D":"oak","#8E9A8B":"cloth","#F4F3EF":"white","#2B2B2B":"metal","#D8DBDC":"white"};
    for(const {x,y,X,Y,z,Z,c,num,k,finish} of parts){
      const kind=finish||finishes[c]||"";
      const round=["roundDining","floorLamp","plant"].includes(k);
      const radius=kind==="cloth"?6:kind==="white"?2:0;
      const mesh=solid(root,x,y,X,Y,z,Z,c,kind,round,radius);
      mesh.castShadow=true;
      mesh.userData.num=num;
      targets.push(mesh);
    }
    return windowWall;
  }
  function build(){
    let windowWall, spanW=w, spanH=h;
    const lamps=[];
    if(tour){
      const {rooms,blocks}=tour, firstWall=blocks.length;
      const minX=Math.min(...rooms.map(r=>r.x)), minY=Math.min(...rooms.map(r=>r.y));
      spanW=Math.max(...rooms.map(r=>r.x+r.w))-minX;
      spanH=Math.max(...rooms.map(r=>r.y+r.h))-minY;
      tour.bounds={minX,minY,width:spanW,height:spanH};
      center.set(minX+spanW/2,115,minY+spanH/2);
      tour.spans=[];
      for(const room of rooms)room.cuts=ops.slice();
      for(const span of passages(rooms,ops)){
        const {x,y,w,h,room,other,opening,axis,a,b}=span;
        room.cuts.push({...opening,[axis]:a});
        other.cuts.push({...opening,[axis]:b});
        if(b<=a)continue;
        tour.spans.push(span);
        for(const side of [0,1]){
          const X=x+side*w,Y=y+side*h;
          if(axis==="y")solid(scene,X-1,y,X+1,y+h,0,230,room.wall);
          else solid(scene,x,Y-1,x+w,Y+1,0,230,room.wall);
        }
        solid(scene,x,y,x+w,y+h,-6,0,room.floor.c);
        solid(scene,x,y,x+w,y+h,230,236,0xfaf8f3);
      }
      for(const room of rooms){
        const win=buildRoom(room,room.parts,room.floor,room.wall);
        if(win&&(!windowWall||win.width>windowWall.width))windowWall=win;
        const lamp=new T.PointLight(0xffeed7,1,Math.hypot(room.w,room.h,440)*.58,1);
        lamp.position.set(room.x+room.w/2,212,room.y+room.h/2);
        lamps.push(lamp);
        scene.add(lamp);
      }
      tour.wallBlocks=blocks.slice(firstWall);
      renderer.setClearColor(0xdcebf5);
      walk=walkCamera(T,tour,view,update);
    }else windowWall=buildRoom(r,parts,floor,wall);
    // 카메라가 앞벽을 숨겨도 창틀과 벽의 그림자는 유지한다.
    if(!tour&&windowWall)for(const panel of windowWall.group.children){
      const caster=panel.clone();
      caster.material=invisible;
      caster.castShadow=true;
      scene.add(caster);
    }
    const extent=Math.hypot(spanW+24,spanH+24,height+6)*.52;
    const resolution=Math.min(renderer.capabilities.maxTextureSize,mobile?1024:2048);
    sun.castShadow=true;
    sun.shadow.mapSize.set(resolution,resolution);
    Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:1,far:4*extent});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.0003;
    sun.shadow.normalBias=tour ? .2 : .65;
    sun.target.position.copy(center);
    scene.add(sun,sun.target,sky);
    function illuminate(){
      const [offset,elevation,color,power,ambient]=[
        [-.52,.55,0xffdda8,.87,.65],
        [.22,1.12,0xfff5e7,.73,.74],
        [.68,.33,0xffae72,.92,.48]
      ][time.selectedIndex];
      const {horizontal=true,direction=1}=windowWall||{};
      sun.position.set(horizontal?offset:direction,elevation,horizontal?direction:offset)
        .normalize().multiplyScalar(extent*2).add(center);
      sun.color.setHex(color);
      sun.intensity=power*1.55;
      for(const lamp of lamps)lamp.intensity=[.72,.84,1.15][time.selectedIndex];
      sky.intensity=ambient;
      renderer.shadowMap.needsUpdate=true;
    }
    illuminate();
    time.onchange=()=>{illuminate();update();if(tour)canvas.focus({preventScroll:true});};
  }
  function draw(){
    frame=0;
    const width=canvas.clientWidth, depth=canvas.clientHeight;
    if(!width||!depth)return;
    if(canvas.width!==Math.floor(width*renderer.getPixelRatio()) || canvas.height!==Math.floor(depth*renderer.getPixelRatio()))
      renderer.setSize(width,depth,false);
    if(walk){
      walk.step();
      walk.camera.aspect=width/depth;
      walk.camera.updateProjectionMatrix();
      renderer.render(scene,walk.camera);
      return;
    }
    camera.aspect=width/depth;
    const tilt=38*Math.PI/180;
    const radius=Math.hypot(w+24,h+24,height+6)/2;
    const distance=radius/Math.sin(Math.atan(Math.tan(33*Math.PI/360)*Math.min(1,camera.aspect)));
    camera.far=distance+radius*2;
    camera.zoom=zoom;
    camera.updateProjectionMatrix();
    camera.position.setFromSphericalCoords(distance,Math.PI/2-tilt,angle).add(center);
    camera.lookAt(center);
    for(const {group,horizontal,far} of walls){
      const axis=horizontal?"z":"x";
      group.visible=far?camera.position[axis]<center[axis]:camera.position[axis]>center[axis];
    }
    renderer.render(scene,camera);
  }
  function update(){
    zoom=Math.max(.7,Math.min(3,zoom));
    if(!frame&&!disposed)frame=requestAnimationFrame(draw);
  }
  function pick(e){
    const rect=canvas.getBoundingClientRect(), ray=new T.Raycaster();
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
    const n=ray.intersectObjects(targets,false)[0]?.object.userData.num;
    output.textContent="";
    host.querySelectorAll("li").forEach((li,j)=>{
      li.classList.toggle("active",j+1===n);
      if(j+1===n)output.textContent=n+". "+li.textContent;
    });
  }
  try{
    build();
    if(!tour){
      const actions=[()=>angle-=Math.PI/6,()=>angle+=Math.PI/6,()=>zoom/=1.2,()=>zoom*=1.2,
        ()=>{angle=Math.PI/4;zoom=1;}];
      view.querySelectorAll(".camera25 button").forEach((button,j)=>button.onclick=()=>{actions[j]();update();});
      let drag;
      canvas.onpointerdown=e=>{
        if(!e.isPrimary)return;
        canvas.setPointerCapture(e.pointerId);
        drag={x:e.clientX,y:e.clientY,angle};
      };
      canvas.onpointermove=e=>{
        if(!drag||!e.isPrimary)return;
        const dx=e.clientX-drag.x;
        if(Math.abs(dx)>4||drag.moved){
          drag.moved=true;
          angle=drag.angle-dx*.012;
          update();
        }
      };
      canvas.onpointerup=e=>{
        if(!e.isPrimary)return;
        if(drag&&!drag.moved)pick(e);
        drag=null;
      };
      canvas.onpointercancel=()=>drag=null;
      canvas.onwheel=e=>{e.preventDefault();zoom*=Math.exp(-e.deltaY*.001);update();};
    }
    canvas.addEventListener("webglcontextlost",release);
    host.prepend(view);
    host.querySelectorAll("li").forEach(li=>li.classList.remove("active"));
    host.classList.add("has3d");
    draw();
    observer=new ResizeObserver(()=>{
      const scale=renderer.getPixelRatio();
      if(canvas.width!==Math.floor(canvas.clientWidth*scale) || canvas.height!==Math.floor(canvas.clientHeight*scale))update();
    });
    observer.observe(canvas);
    return dispose;
  }catch(error){
    dispose();
    throw error;
  }
}

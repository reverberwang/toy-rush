function room(sceneryRoot){
  const world=group(sceneryRoot);world.scale.set(2.26,1.75,2.26);
  for(let i=0;i<27;i++)box(world,3,-.45,-64+i*5,184,.88,4.985,[0xf3c889,0xedb879,0xeaba7f,0xf5ca90][i%4]);
  for(let i=0;i<4;i++){
    let wall=group(world);wall.rotation.y=i*PI/2;
    let z=i%2?-88:-64,w=i%2?128:176;
    box(wall,0,38,z,w+2,76,1,0x94d8ef);
    box(wall,0,7,z+1,w,14,1,0x65addc);
    for(let x=1-w/2;x<w/2;x+=4)box(wall,x,7,z+1.56,.13,14,.14,0xa8d5e3);
    for(let h of [1,14])box(wall,0,h,z+1.68,w,1.31,1.2,ivory,.21);
    for(let x=-w/2+12;x<w/2;x+=18){
      let cloud=group(wall,x,25+(round(x)%3)*2.2,z+1);
      for(let j=-1;j<=1;j++)sphere(cloud,j*2.9,abs(j)*-1,0,3.6,abs(j)?2:3.4,.51,0xf7fcf6);
    }
    let win=group(wall,i%2?-22:15,35,z+2);
    box(win,0,0,0,44,34,1.4,ivory,.62);
    box(win,0,0,.8,41,31,.3,new T.MeshBasicMaterial({color:0xfffadb}));
    for(let j=-1;j<=1;j++)box(win,j*10,0,1.2,.84,32,.57,ivory);
    box(win,0,0,1.2,42,.9,.67,ivory);
    box(win,0,-17,1.5,48,2,4,ivory,.6);
    for(let side of [-1,1])for(let k=0;k<4;k++){
      let dx=side*(17+k*2.5);
      tube(win,dx,0,2.3,1.7,37,k%2?0x23c8bb:0x41d6be);
      box(win,dx,-8,3.87,2.5,2,1,yellow)
    }
    for(let j=0;j<17;j++){
      let x=(j-8)*w/17;
      let flag=mesh(wall,new T.ConeGeometry(2.85,5,3),swatches[(i+j)%7],x,34+8*(x/w)**2+6*sin(j*.46),z+5);
      flag.rotation.z=PI
    }
  }
  const carpet=group(world,-1,.06,1);
  for(let j=0;j<8;j++)tube(carpet,0,j*.02,0,30-1.25*j,.026,[teal,ivory,pink,ivory,yellow,ivory,teal,0x38b8cb][j],72);
  function brick(x,y,z,c,w=6,h=3,d=3,angle=0){
    let o=group(world,x,y+h/2,z);o.rotation.y=angle;
    box(o,0,0,0,w,h,d,c,.17);
    for(let a=1.5-w/2;a<w/2;a+=3)for(let j=1.5-d/2;j<d/2;j+=3)tube(o,a,h/2,j,.91,.75,c)
  }
  function books(x,z,y,count,angle=0){
    const stack=group(world,x,y,z);stack.rotation.y=angle;
    for(let i=0;i<count;i++){
      let o=group(stack,0,i*2.1,0);o.rotation.y=.09*sin(i*5);
      box(o,0,1,0,15,1.91,9.8,ivory);
      for(let h of [.14,1.95])box(o,0,h,0,15.8,.24,10.3,swatches[(i+3)%7],.09);
      box(o,-7.62,1,0,.68,2.02,10.28,swatches[(i+3)%7],.26)
    }
  }
  function bear(x,z,size,a){
    let o=group(world,x,0,z);o.rotation.y=a;o.scale.setScalar(size);
    const cocoa=0xc47742,milk=0xffd7a1;
    sphere(o,0,5.3,0,5.35,5.96,4.8,cocoa);sphere(o,0,4.7,2.4,4.2,4.68,3,milk);
    sphere(o,0,13,0,7.36,6.24,6.18,cocoa);
    for(let k of [-1,1]){
      sphere(o,k*5.31,17.1,0,2.59,2.76,2.16,cocoa);
      sphere(o,k*5.31,17,1.32,1.69,1.76,1.14,0xf4a081);
      sphere(o,k*2.82,13.95,5.62,.51,.69,.48,0x402449);
      sphere(o,k*2.82-.13,14.18,6.01,.154,.16,.15,0xffffff);
      sphere(o,k*4.23,12.15,4.94,.85,.44,.41,0xfb9881);
      sphere(o,k*5.06,6.4,.98,2.09,3.68,2.28,cocoa).rotation.z=k*.68;
      sphere(o,k*4.51,2.73,4.09,2.76,2.93,2.85,cocoa);
      sphere(o,k*4.51,2.69,6.36,1.79,1.9,.82,milk);
      sphere(o,k*1.05,8.28,5.1,1.22,1.01,.67,red)
    }
    sphere(o,0,11.98,5.97,2.88,1.9,1.37,milk);sphere(o,0,12.44,7.19,.85,.58,.52,0x492741);
    sphere(o,0,8.3,5.62,.68,.62,.54,0xf94454)
  }
  bear(-19,-15,1.44,.67);bear(76,32,1.06,-2.04);
  books(17,-18,0,6,.13);books(-23,24,0,5,-.48);books(-49,28,0,8,.37);
  for(let k=0;k<4;k++){
    let x=10+k*6,z=-11;
    for(let j=0;j<k+1;j++)brick(x,3*j,z,swatches[(k+j)%7],5.95,3,5.96);
  }
  for(let i=0;i<6;i++)brick(-9,3*i,12,swatches[(i+1)%7],6,3,4,-.34);
  for(let i=0;i<24;i++){
    let x=rand(-74,60);brick(x,0,rand(49,57),swatches[i%7],6,3,3,i);
    brick(x,0,rand(-55,-46),swatches[(i+1)%7],6,3,3,i)
  }
  function tower(x,z){
    const o=group(world,x,0,z);tube(o,0,7,0,5.7,14,teal);
    for(let i=0;i<6;i++){
      let pencil=group(o,cos(i)*2,10,sin(i)*2);pencil.rotation.z=sin(i)*.28;pencil.rotation.x=cos(i)*.24;
      tube(pencil,0,10,0,1.13,20,swatches[i],6);
      mesh(pencil,new T.ConeGeometry(1.13,4,6),wood,0,22,0);
      mesh(pencil,new T.ConeGeometry(.32,1,6),swatches[i],0,23.65,0)
    }
  }
  tower(12,15);tower(-71,-27);tower(70,-45);
  for(let x of [-57,-28,1,30]){
    let shelf=group(world,x,0,-54);
    box(shelf,0,15,-5,30,30,1,0xb5774d);
    for(let j=0;j<4;j++)box(shelf,0,.54+j*10,30*.0,30,1.03,11.6,0xf1bb77,.15);
    for(let s of [-1,1])box(shelf,s*14.6,15,0,.96,31,11,wood);
    for(let i=0;i<3;i++)for(let j=0;j<9;j++){
      let h=5+(j*17+i*3)%4;
      box(shelf,j*3-12,1+i*10+h/2,0,2.86,h,8.34,swatches[(i*3+j)%7],.17);
      box(shelf,j*3-12,2.3+i*10,4.19,2.5,.51,.08,ivory)
    }
  }
  for(let i=0;i<5;i++){
    const x=-72+i*8,z=18+sin(i)*4;
    let cube=group(world,x,4,z);cube.rotation.y=.43;
    box(cube,0,0,0,7.98,7.98,7.98,swatches[i],.5);
    label(cube,'TURBO'[i],0,0,4.02,6.38,7.25,'#ffffff','',.85)
  }
}
// Batch scenery by shape, retaining per-instance toy colours.
function batch(){
  world.updateMatrixWorld(true);
  const groups=new Map();
  world.traverse(o=>{
    if(!o.isMesh||o.material.map||!o.material.isMeshStandardMaterial)return;
    if(!groups.has(o.geometry))groups.set(o.geometry,[]);
    groups.get(o.geometry).push(o)
  });
  for(let [geo,list] of groups){
    if(list.length<2)continue;
    let inst=new T.InstancedMesh(geo,mat(0xffffff),list.length);
    inst.castShadow=inst.receiveShadow=true;
    list.forEach((o,i)=>{inst.setMatrixAt(i,o.matrixWorld);inst.setColorAt(i,o.material.color);o.removeFromParent()});
    root.add(inst)
  }
  world.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true});
}
const surfaces={'Tangerine':0xff5922,'Ice blue':0x47eeff,'Citrus':0xffbf24,'Black composite':0x17152a,'Shadow':0x100f21,'Smoked glazing':0x102142,'Ruby':0xb6072c,'Alloy':0xd9def2,'Forged metal':0x5d657c,'Projector lens':0x24324c,'Porcelain':0xeeefff,'Daylight':0xe8ffff,'Enamel':0x2076eb,'Brake light':0xff352a,'Caliper':0xfe4427,'Tyre compound':0x201b2b,'Rotor':0x8c8c97};
async function carMesh([names,encoded],i,wheels){
  const bytes=Uint8Array.from(atob(encoded),x=>x.charCodeAt(0));
  const data=new DataView(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const len=data.byteLength/10,points=new Float32Array(len*3),norms=new Float32Array(len*3),cols=new Float32Array(len*3);
  const palette=names.map(k=>new T.Color(surfaces[k]??specs[i][4]));
  for(let k=0;k<len;k++){
    for(let j=0;j<3;j++){
      points[k*3+j]=data.getInt16(k*10+j*2,true)/8000;
      norms[k*3+j]=data.getInt8(k*10+6+j)/126
    }
    palette[data.getUint8(k*10+9)].toArray(cols,k*3)
  }
  const geom=new T.BufferGeometry();
  for(let [k,v] of Object.entries({position:points,normal:norms,color:cols}))geom.setAttribute(k,new T.BufferAttribute(v,3));
  return new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,roughness:wheels?.53:.27,metalness:.27,side:T.DoubleSide}))
}
async function carModel(i){
  let [pack,centres]=FLEET[i],o=group(scene);
  const [body,wheels]=await Promise.all(pack.map((p,k)=>carMesh(p,i,k)));
  o.add(body);let spinners=[];
  for(let [x,y,z] of centres){
    const a=wheels.geometry.attributes, g=new T.BufferGeometry();
    const v=[],n=[],c=[];
    for(let k=0;k<a.position.count;k++)if(sign(a.position.getX(k))===sign(x)&&sign(a.position.getZ(k))===sign(z)){
      v.push(a.position.getX(k)-x,a.position.getY(k)-y,a.position.getZ(k)-z);
      for(let j=0;j<3;j++){n.push(a.normal.array[k*3+j]);c.push(a.color.array[k*3+j])}
    }
    for(let [key,val] of Object.entries({position:v,normal:n,color:c}))g.setAttribute(key,new T.Float32BufferAttribute(val,3));
    let wheel=mesh(o,g,wheels.material,x,y,z);
    spinners.push(wheel)
  }
  wheels.geometry.dispose();body.receiveShadow=true;
  let shield=sphere(o,0,.77,0,1.81,1.66,2.74,new T.MeshBasicMaterial({color:0x59e8ff,transparent:true,opacity:.19,depthWrite:false}));
  let jets=group(o);
  for(let s of [-1,1]){
    let fire=mesh(jets,new T.ConeGeometry(.194,1.8,9),new T.MeshBasicMaterial({color:0x55ffff}),s*.59,.24,2.99);
    fire.rotation.x=PI/2
  }
  let shade=shadow(scene,2.85,4.4);
  return {o,body,spinners,shade,bubble:shield,jets}
}
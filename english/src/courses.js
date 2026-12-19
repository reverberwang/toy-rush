const maps=[
  {name:'Toy Room',title:'BEDROOM',road:0xf76328,rail:0xd73823,sky:0xffedd2,fog:0xfff2df,gates:[31,64,97,183,211,384,418,452,486,676,703,730]},
  {name:'Sugar Run',title:'KITCHEN',road:0xe53477,rail:0x9a2053,sky:0xffead5,fog:0xfff0e1,gates:[35,64,94,213,247,281,315,349,494,526,558,735,785,925,961]},
  {name:'Orbit 9',title:'OUTER SPACE',road:0x4141b5,rail:0x24255b,sky:0x151543,fog:0x292961,gates:[50,77,158,190,273,307,361,390,449,480,516,647,683,716,742,781,826]}
];
maps.forEach((m,i)=>m.path=makePath(i));
const tracks=[];
function loadCourse(){
  const info=maps[course];curve=info.path;L=curve.getLength();
  if(root)root.visible=false;
  if(!tracks[course]){
    root=group(scene);world=group(root);roadSurface=null;objects=[];picks=[];
    if(course===0)room(world);
    if(course===1)kitchen();
    if(course===2)cosmos();
    ribbon();stages();batch();
    tracks[course]={root,world,roadSurface,objects,picks}
  }else ({root,world,roadSurface,objects,picks}=tracks[course]);
  root.visible=true;scene.background.setHex(info.sky);scene.fog.color.setHex(info.fog);
  scene.fog.density=course===2?.0052:.00465;
  sun.color.setHex(course===2?0xb0baff:0xffedd3);
  fill.color.setHex(course===2?0x9ae8ff:0xd6eaff);
  renderer.shadowMap.needsUpdate=true
}
function kitchen(){
  const cream=0xfff3d5,cocoa=0x73352d,berry=0xf03862,mint=0x14c7b7;
  for(let i=-10;i<10;i++)for(let j=-8;j<8;j++)
    box(world,i*20+10,-.56,j*20+10,19.96,1,19.96,(i+j)%2?0xffceac:0xffefd6);
  for(let side of [-1,1]){
    for(let x=-165;x<=165;x+=33){
      const cab=group(world,x,0,side*147);if(side===1)cab.rotation.y=PI;
      box(cab,0,31,0,32.9,62,16,mint,1);
      box(cab,0,30,8,28,53,1,0x87eedb,.48);
      box(cab,0,30,9,23,48,1,0x45c9bd,.4);
      sphere(cab,10,36,10,1.6,1.6,1.6,goldTint);
      box(cab,0,63,0,33,3,21,cream,.62);
      tube(cab,0,74,0,8,19,[pink,blue,yellow][(x/33+6)%3]);
      tube(cab,0,84,0,8.7,2,cream);
    }
    box(world,side*194,36,0,7,72,324,0xffadc1);
    for(let z=-118;z<130;z+=48){
      box(world,side*188,45,z,7,39,39,cream,1);
      box(world,side*183,45,z,4,34,34,0x7cdeff);
      for(let x of [-1,1])box(world,side*180,45+12*x,z,3,2,34,cream)
    }
  }
  function donut(x,y,z,r,angle){
    const g=group(world,x,y,z);g.rotation.y=angle;g.scale.setScalar(r);
    ring(g,0,0,0,1,.34,0xd98143);
    ring(g,0,0,.105,1,.285,berry);ring(g,0,0,-.105,1,.285,berry);
    for(let i=0;i<32;i++){
      const a=i*TAU/32;
      for(let side of [-1,1])box(g,cos(a),sin(a),side*.391,.161,.047,.045,[cream,mint,yellow,ivory][i%4]).rotation.z=i*2.2
    }
  }
  for(let s of [54,255,333,523,776,938]){
    const {p,f}=frame(s);donut(p.x,p.y+1.5,p.z,13,Math.atan2(f.x,f.z))
  }
  function cake(x,z,r,n){
    for(let i=0;i<n;i++){
      const y=i*5.8;
      tube(world,x,y+2.37,z,r,4.7,0xdb7d3e,48);
      tube(world,x,y+4.95,z,r+1,1.67,i===n-1?berry:cream,48)
    }
    for(let i=0;i<12;i++){
      let a=i*TAU/12,dx=x+r*.8*cos(a),dz=z+r*.8*sin(a);
      sphere(world,dx,n*5.8,dz,2.6,2.9,2.6,cream);
      sphere(world,dx,n*5.8+2.25,dz,1.97,2.4,1.97,red)
    }
    tube(world,x,n*5.8+4,z,1.8,9,mint);
    sphere(world,x,n*5.8+10,z,1.56,3,1.56,yellow)
  }
  cake(-89,-12,29,7);cake(98,-8,27,5);cake(10,39,18,4);
  for(let i=0;i<24;i++){
    const x=[-167,-126,-10,169,128,66][i%6],z=-82+floor(i/6)*53;
    if(i%6===2&&z<0)continue;
    const pole=group(world,x,0,z),h=24+8*(i%3);
    pole.rotation.y=i*1.6;tube(pole,0,h/2,0,1.12,h,cream);
    barrelSweet(pole,h,[pink,mint,red][i%3])
  }
  function barrelSweet(g,h,col){
    tube(g,0,h,0,8.5,3.2,col,36).rotation.x=PI/2;
    for(let j=0;j<10;j++){
      const a=j*TAU/10;
      box(g,4.1*cos(a),h+4.1*sin(a),0,7.8,1.8,3.35,cream,.46).rotation.z=a+.21
    }
    for(let side of [-1,1])sphere(g,0,h,side*1.65,2,2,.47,col)
  }
}
const goldTint=0xffab17;
function cosmos(){
  const navy=0x121234,ice=0x42eeff,violet=0x7431de;
  box(world,0,-1,0,440,1.9,360,navy);
  for(let i=-17;i<=17;i++){
    box(world,i*12,0,0,.175,.07,360,0x333595);
    box(world,0,0,i*12,440,.07,.175,0x333595)
  }
  for(let i=0;i<4;i++){
    const side=group(world);side.rotation.y=i*PI/2;
    const z=i%2?-207:-161;
    box(side,0,62,z,430,130,2,navy);
    for(let j=0;j<96;j++){
      const x=(j*89+i*23)%408-204,y=(j*37+i*7)%109+5;
      let r=j%7?.39:1.17;
      box(side,x,y,z+1.21,r,r,.5,j%3?ivory:yellow).rotation.z=PI/4;
      if(j%7===0){
        box(side,x,y,z+1.22,.46,4.05,.59,ivory);
        box(side,x,y,z+1.22,3.45,.45,.62,ivory)
      }
    }
    for(let j=-9;j<=9;j++){
      const h=9+(j+10)*17%28;
      box(side,j*22,h*.5,z+6,16,h,8,0x222267);
      for(let k=-1;k<=1;k++)box(side,j*22+k*4,h-3,z+10.1,1.9,1.6,.6,ice)
    }
  }
  function planet(x,y,z,r,c,shade){
    const g=group(world,x,y,z);g.rotation.z=.35;g.rotation.x=.25;
    sphere(g,0,0,0,r,r,r,c);
    for(let i of [-.49,-.25,.18,.31])tube(g,0,i*r,0,sqrt(1-i*i)*r+.4,r*.094,shade,48);
    for(let j=0;j<3;j++)ring(g,0,0,0,r*(1.31+j*.15),r*.054,[ivory,shade,yellow][j]).rotation.x=PI/2
  }
  planet(82,39,0,29,violet,pink);planet(-81,43,12,23,blue,ice);planet(2,52,-131,21,red,yellow);
  for(let [x,z,a] of [[-32,-86,.23],[37,82,-.27],[123,115,.25],[-123,-108,-.23],[177,-35,.32],[-173,11,-.29]]){
    const g=group(world,x,0,z);g.rotation.z=a;g.rotation.y=x*.7;
    tube(g,0,20,0,7.25,29,ivory,24);tube(g,0,9,0,7.48,5,red);
    mesh(g,geometry('nose',()=>new T.ConeGeometry(7.4,15,24)),red,0,42,0);
    for(let s of [-1,1]){
      ring(g,0,25,s*6.77,3.61,.62,ink);
      sphere(g,0,25,s*6.72,3.53,3.5,1.41,ice);
      box(g,s*8.3,9,0,5.85,17,3.65,red,1.2).rotation.z=-s*.34
    }
    tube(g,0,4,0,5.84,3,steelGrey);sphere(g,0,2,0,4,4,4,yellow)
  }
  for(let s of [16,28,119,208,227,246,404,420,437,558,575,595,615,674,796,857,878,901]){
    const g=fixed(s,0,1.7);
    ring(g,0,0,0,8.73,.64,ink);ring(g,0,0,.45,8.66,.26,s%2?ice:pink);
    for(let j=0;j<8;j++){
      let a=j*PI/4;
      box(g,8.8*cos(a),8.8*sin(a),0,1.6,2.7,1.6,violet,.32).rotation.z=a
    }
  }
}
const steelGrey=0x6873a9;
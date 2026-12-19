const T=THREE, V=T.Vector3;
const {PI,sin,cos,min,max,abs,round,floor,sqrt,exp,sign}=Math, TAU=PI*2;
const clamp=(x,l,h)=>max(l,min(h,x)), mix=(a,b,t)=>a+(b-a)*t, rand=(a,b)=>a+(b-a)*Math.random();
const blue=0x286ddd,teal=0x16bfbe,red=0xfb4547,yellow=0xffc224,orange=0xff671f,pink=0xff578f,purple=0x9160ef,
  ivory=0xfff4d2,ink=0x16254b,wood=0xe9a55c,green=0x8ac942,swatches=[red,yellow,teal,blue,pink,green,purple];
// Different heights at the two passages through the centre keep collisions on the correct deck.
let course=0,curve,L,root;
const half=5.6;
function makePath(index){
  const nodes=[];
  function point(x,y,z){nodes.push(new V(x,y,z))}
function arc(cx,cz,r,from,to,low,high,n=6){
  for(let i=1;i<=n;i++){
    let t=i/n,a=mix(from,to,t)*PI/180;
    point(cx+r*cos(a),mix(low,high,t),cz+r*sin(a))
  }
}
if(index===0){
point(0,3,60);point(0,3,37);point(0,3,15);point(0,3,-7);point(0,4,-30);point(0,7,-56);
arc(-28,-56,28,0,-90,7,13);
point(-49,16,-84);point(-72,18,-84);point(-96,19,-84);
arc(-96,-51,33,-90,-180,19,18);
point(-129,17,-24);arc(-96,-24,33,180,90,17,14);
point(-65,14,9);point(-32,17,9);point(0,19,9);point(32,17,9);point(62,14,9);
arc(62,-19,28,90,0,14,12);
point(90,10,-45);arc(118,-45,28,180,360,10,4,12);
point(146,3,-19);point(146,3,11);point(146,4,35);
arc(111,35,35,0,90,4,7);
point(96,7,70);point(82,7,75);point(68,10,89);point(54,10,96);point(32,7,96);
arc(32,64,32,90,180,7,3);

}else if(index===1){
  point(-148,4,40);point(-148,5,5);point(-148,10,-34);point(-148,15,-70);
  arc(-106,-70,42,180,270,15,21);
  point(-69,22,-112);point(-29,17,-112);point(10,9,-112);point(56,4,-112);point(106,4,-112);
  arc(106,-70,42,270,360,4,7);
  point(148,14,-31);point(148,20,3);point(148,19,36);point(148,14,70);
  arc(106,70,42,0,90,14,9);point(87,9,112);
  arc(87,74,38,90,180,9,6);
  point(49,4,39);point(49,5,6);point(49,9,-23);
  arc(10,-23,39,0,-180,9,17,12);
  point(-29,19,14);point(-29,14,45);point(-29,10,74);
  arc(-67,74,38,0,90,10,5);point(-106,5,112);
  arc(-106,70,42,90,180,5,4)
}else{
  point(0,4,40);point(0,4,10);point(0,4,-19);point(0,6,-46);
  arc(54,-46,54,180,270,6,17);point(78,20,-100);point(101,23,-100);
  arc(101,-50,50,270,360,23,25);
  point(151,24,-15);point(151,18,14);point(151,14,44);
  arc(101,44,50,0,90,14,9);
  point(73,10,84);point(46,15,54);point(21,21,26);point(0,23,4);
  point(-26,23,-21);point(-55,18,-60);point(-77,13,-80);point(-101,11,-86);
  arc(-101,-37,49,-90,-180,11,6);point(-150,5,4);point(-150,9,49);
  arc(-100,49,50,180,90,9,22);point(-65,22,99);point(-35,19,99);
  arc(-35,64,35,90,0,19,7);
}
const path=new T.CatmullRomCurve3(nodes,true);
path.arcLengthDivisions=8192;return path
}
const wrap=s=>((s%L)+L)%L, delta=(a,b)=>wrap(a-b+L*.5)-L*.5;
const basis=new T.Matrix4();
function frame(s){
  let t=wrap(s)/L,p=curve.getPointAt(t),f=curve.getTangentAt(t),r=new V(-f.z,0,f.x).normalize();
  const bend=r.dot(curve.getTangentAt((t+1.6/L)%1).sub(curve.getTangentAt(((t-1.6/L)+1)%1)))/3.2;
  r.applyAxisAngle(f,clamp(bend*1.52,-.115,.115));
  let u=r.clone().cross(f);
  return {p,f,r,u,bend,at:(x,h=0)=>p.clone().addScaledVector(r,x).addScaledVector(u,h)}
}
function place(o,s,x=0,h=0){
  let {at,r,u,f}=frame(s);o.position.copy(at(x,h));o.quaternion.setFromRotationMatrix(basis.makeBasis(r,u,f.clone().negate()));return o
}
const specs=[
  ['JUMPER','POGO','Spring Jump','Leap over hazards and knock rivals away on landing.',0x075cec,38,11,6],
  ['BRAWLER','BASH','Rocket Ram','Charge ahead and launch rivals on impact.',0xd9e3f5,41,10,8],
  ['BASS','THUMP','Sonic Pulse','Blast nearby cars and blocks away.',0xffb000,39.5,10.5,7],
  ['RALLY','SPARK','Barrage','Reload and fire three triple volleys.',0xff333a,38.7,12,10],
  ['OFF-ROAD','ATLAS','Fortress','Grow huge with a shield for 3 seconds.',0x08c78e,37.8,9.8,11],
  ['HYPER','VOLT','Overdrive','Thaw instantly and boost for 2.4 seconds.',0x9846ff,42,9.6,9]
];
function laneGeometry(path,x,y,X,Y){
    let points=[],idx=[];
    path.forEach(({at},i)=>{
      points.push(...at(x,y).toArray(),...at(X,Y).toArray());
      let j=i*2;if(i)idx.push(j-2,j-1,j,j-1,j+1,j)
    });
    let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);g.computeVertexNormals();
    return g
}
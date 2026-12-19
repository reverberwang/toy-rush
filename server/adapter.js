// Keep transforms and the drivable surface for hit tests. No renderer is needed.
const SERVER=true,events=[],scene=new T.Group();
const geometry=()=>null,canvasMat=()=>null,label=()=>null;
function group(parent,x=0,y=0,z=0){
  const o=new T.Object3D();
  o.position.set(x,y,z);
  return o
}
const sphere=group,box=group,tube=group,ring=group;
function mesh(parent,shape,color,x,y,z){return group(parent,x,y,z)}
course=route;
curve=makePath(course);
L=curve.getLength();
root=scene;
const roadSurface=new T.Mesh(laneGeometry(Array.from({length:1881},(_,i)=>frame(i*L/1880)),
  -half,0,half,0),new T.MeshBasicMaterial({side:T.DoubleSide}));

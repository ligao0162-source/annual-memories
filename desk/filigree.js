import * as T from 'three';

// Reuse the lacquer, pearl and metal finishes embedded in the desk.
export function decorate(scene,desk,register){
 const materials=new Map();
 desk.traverse(o=>{if(o.material)materials.set(o.material.name,o.material)});
 const brass=materials.get('Aged satin brass'), pearl=materials.get('Subtle cream pearl'),
 rose=materials.get('Shell pink paint'), leaf=materials.get('Celadon painted wood'),
 satin=materials.get('Velvet rose fabric');
 function cluster(g,wall){
  const beads=new Map();
  function bead(mat,x,y,z,w,h,d,angle=0,tilt=0){
   const ob=new T.Object3D();ob.position.set(x,y,z);ob.rotation.set(tilt,0,angle);ob.scale.set(w,h,d);ob.updateMatrix();
   if(!beads.has(mat))beads.set(mat,[]);
   beads.get(mat).push(ob.matrix);
  }
  function cord(mat,points,r){
   const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
   g.add(new T.Mesh(new T.TubeGeometry(path,28,r,7,false),mat));
  }
  function bloom(x,y,r){
   for(let i=0;i<13;i++){
    const a=i*2.4,s=i<8?1:.57;
    bead(i<8?rose:pearl,x+r*s*.58*Math.cos(a),y+r*s*.58*Math.sin(a),r*(i<8?.14:.37),r*s*.59,r*s*.32,r*.18,a,.35);
   }
   bead(brass,x,y,r*.5,r*.22,r*.22,r*.2);
  }
  for(const sign of [-1,1]){
   const pts=[];
   for(let i=0;i<=30;i++){
    const t=i/30,a=t*Math.PI*1.9,x=sign*(.12+.45*t+.105*Math.sin(a)),y=.11*Math.sin(a)+.10*t;
    pts.push([x,y,.006]);
    if(i%2===0)bead(pearl,x,y,.027,.019,.019,.019);
    if(i===4||i===10||i===24)bead(leaf,x,y-.054,.01,.086,.033,.017,sign*.6);
   }
   cord(brass,pts,.009);
   bloom(.36*sign,-.016,.069);
   // Gently twisted silk loops, with a raised gold edge.
   const v=[],idx=[],edge=[];
   for(let i=0;i<=24;i++){
    const t=i/24,a=t*2*Math.PI,x=sign*(.21*Math.sin(a/2)+.012),y=.067*Math.sin(a)+.076*Math.sin(a/2),z=.02+.035*Math.sin(a/2);
    for(const d of [-1,1])v.push(x,y+d*.035*Math.cos(a*.5),z+d*.022*Math.sin(a*.5));
    edge.push(v.slice(-3));
    if(i){const j=i*2;idx.push(j-2,j-1,j,j,j-1,j+1)}
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
   const silk=satin.clone();silk.side=T.DoubleSide;g.add(new T.Mesh(geo,silk));cord(brass,edge,.004);
  }
  bloom(0,0,.101);
  for(const [m,all] of beads){
   const inst=new T.InstancedMesh(new T.SphereGeometry(1,12,8),m,all.length);
   all.forEach((mat,i)=>inst.setMatrixAt(i,mat));g.add(inst);
  }
  g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
  scene.add(g);
 }
 for(const x of [-.04,1.33,2.57]){
  const g=new T.Group();g.position.set(x,3.58,-2.17);g.scale.setScalar(.83);cluster(g,true);
 }
 for(const [i,x] of [-.386,1.13].entries()){
  const g=new T.Group();g.position.set(x,1.361,.106);g.rotation.x=-Math.PI/2;g.scale.setScalar(.32);
  cluster(g,false);register(g,'corsage'+i);
 }
 // Close the gap between the old window wall and the entrance. An opal pane
 // admits diffuse window light and hides the exterior set at grazing angles.
 function panel(x,y,z,w,h,d,color,glow=0){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.86}));
  m.position.set(x,y,z);scene.add(m);
 }
 panel(3.76,2.33,2.72,.27,4.7,.48,'#efdbdb');
 panel(3.72,2.44,-.55,.05,3.2,3.28,'#fff0d6',.68);
 panel(0,4.69,0,7.8,.1,6.1,'#f2dfcf');
}

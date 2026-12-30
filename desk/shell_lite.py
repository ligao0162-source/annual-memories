import bpy,math,sys
from pathlib import Path
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);sc=bpy.context.scene
args=sys.argv[sys.argv.index('--')+1:];out=Path(args[0]);tex=Path(args[1])
def mat(name,h,metal=0,rough=.78):
 v=[int(h[i:i+2],16)/255 for i in (0,2,4)];v=[((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in v];m=bpy.data.materials.new(name);m.diffuse_color=(*v,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*v,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
pl=mat('Rose lime plaster','ead1ce');ivory=mat('Cream edge paint','fcf0de');cream=mat('Ivory lacquer','f3e6cf');pink=mat('Shell pink panel','f0c5cc');gold=mat('Aged satin brass','b99b67',.48,.46)
brocade=mat('Antique floral brocade','e5d1bc');nodes=brocade.node_tree.nodes;p=nodes.get('Principled BSDF');im=nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(str(tex));brocade.node_tree.links.new(im.outputs['Color'],p.inputs['Base Color'])
def mesh(n,v,faces,m,uv=None):
 me=bpy.data.meshes.new(n);me.from_pydata(v,[],faces);me.update();me.materials.append(m);o=bpy.data.objects.new(n,me);sc.collection.objects.link(o)
 if uv:
  layer=me.uv_layers.new(name='UVMap')
  for poly in me.polygons:
   for i in poly.loop_indices:layer.data[i].uv=uv[me.loops[i].vertex_index]
 return o
def box(n,loc,d,m,r=.01):
 x,y,z=[a/2 for a in d];xx,yy,zz=loc
 v=[(xx+u,yy+v,zz+w) for u,v,w in [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]]
 o=mesh(n,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
 if r:q=o.modifiers.new('Rounded trim','BEVEL');q.width=r;q.segments=2
 return o
box('Closed left plaster wall',(-3.76,-.02,2.34),(.24,5.9,4.68),pl,0);box('Closed front wall',(0,-2.96,2.34),(7.75,.23,4.68),pl,0)
for z,h,m in [(0.12,.18,cream),(.27,.045,ivory),(1.08,.11,cream),(1.16,.035,gold),(4.25,.12,cream),(4.36,.08,ivory),(4.45,.06,gold)]:
 box('Left continuous moulding',(-3.602,-.02,z),(.07,5.77,h),m);box('Entry continuous moulding',(0,-2.79,z),(7.52,.07,h),m)
for cy in [-2.37,-1.22,-.07,1.08,2.23]:
 box('Left blush boiserie',(-3.61,cy,.63),(.055,1.04,.67),pink)
 for z in [.30,.96]:
  box('Ivory wainscot border',(-3.568,cy,z),(.045,1.08,.042),ivory)
  box('Gilt trim',(-3.541,cy,z+.026),(.018,1.00,.012),gold)
 for y in [cy-.52,cy+.52]:box('Ivory vertical border',(-3.564,y,.63),(.045,.040,.65),ivory)
 mesh('Authentic floral silk panel',[(-3.625,cy-.43,1.50),(-3.625,cy+.43,1.50),(-3.625,cy+.43,3.86),(-3.625,cy-.43,3.86)],[(0,1,2,3)],brocade,[(0,0),(1,0),(1,1),(0,1)])
 for z in [1.48,3.88]:box('Gilt silk frame',(-3.58,cy,z),(.05,.98,.038),gold)
 for y in [cy-.49,cy+.49]:
  box('Gilt silk frame',(-3.58,y,2.68),(.05,.035,2.38),gold);box('Ivory frame rim',(-3.59,y+(.032 if y<cy else -.032),2.68),(.045,.027,2.35),ivory)
for x in [-2.65,-1.32,0,1.32,2.65]:
 box('Entry rose panel',(x,-2.81,.65),(1.15,.05,.72),pink)
 for z in [.29,1.00]:box('Entry panel border',(x,-2.77,z),(1.18,.05,.034),ivory)
 for xx in [x-.57,x+.57]:box('Entry panel border',(xx,-2.77,.65),(.04,.05,.70),ivory)
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=next(iter(sc.objects));bpy.ops.object.convert(target='MESH');bpy.ops.object.join();bpy.context.object.name='closed_room_shell';bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_apply=True)
print('SHELL',out.stat().st_size,flush=True)

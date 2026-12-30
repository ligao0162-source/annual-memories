import bpy,sys,math
from mathutils import Vector
from pathlib import Path
sc=bpy.context.scene;args=sys.argv[sys.argv.index('--')+1:];out,render,edit=map(Path,args)
C=bpy.data.collections.new('18 · 左侧与入口实体墙、法式线脚');sc.collection.children.link(C)
mats=bpy.data.materials
pl=mats.get('Fine rose lime plaster');ivory=mats.get('Cream edge paint');cream=mats.get('Old ivory lacquer');pink=mats.get('Shell pink paint');gold=mats.get('Aged satin brass');brocade=mats.get('真实古织物 CC0 1929.837')
def box(n,loc,d,m,bevel=.012):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;C.objects.link(o)
 for c in list(o.users_collection):
  if c!=C:c.objects.unlink(o)
 o.scale=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bevel:
  q=o.modifiers.new('Rounded joinery','BEVEL');q.width=bevel;q.segments=2
 return o
box('Closed left plaster wall',(-3.76,-.02,2.34),(.24,5.9,4.68),pl,0)
box('Closed front wall',(0,-2.96,2.34),(7.75,.23,4.68),pl,0)
for z,h,m in [(0.12,.18,cream),(.27,.045,ivory),(1.08,.11,cream),(1.16,.035,gold),(4.25,.12,cream),(4.36,.08,ivory),(4.45,.06,gold)]:
 box('Left wall continuous moulding',(-3.60,-.02,z),(.07,5.77,h),m)
 box('Entry wall continuous moulding',(0,-2.79,z),(7.52,.07,h),m)
for cy in [-2.37,-1.22,-.07,1.08,2.23]:
 box('Left rose boiserie inset',(-3.61,cy,.63),(.055,1.04,.67),pink)
 for z in [.30,.96]:
  box('Ivory wainscot border',(-3.568,cy,z),(.045,1.08,.042),ivory)
  box('Gilt wainscot detail',(-3.541,cy,z+.026),(.018,1.00,.012),gold)
 for y in [cy-.52,cy+.52]:
  box('Ivory vertical border',(-3.564,y,.63),(.045,.040,.65),ivory)
 for yi in [cy-.34,cy+.34]:
  for zi in [.44,.82]:
   bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=.026,location=(-3.53,yi,zi));o=bpy.context.object;C.objects.link(o)
   for c in list(o.users_collection):
    if c!=C:c.objects.unlink(o)
   o.scale.x=.3;o.data.materials.append(gold)
 # Soft textile wall panels; preserve the same authentic antique fabric used in the original room.
 if brocade:
  bpy.ops.mesh.primitive_plane_add(size=2,location=(-3.626,cy,2.68));o=bpy.context.object;o.name='Floral silk left wall panel';C.objects.link(o)
  for c in list(o.users_collection):
   if c!=C:c.objects.unlink(o)
  o.rotation_euler=(0,math.pi/2,0);o.scale=(1.18,.43,1);o.data.materials.append(brocade)
 for z in [1.48,3.88]:box('Gilt floral textile frame',(-3.58,cy,z),(.05,.98,.038),gold)
 for y in [cy-.49,cy+.49]:
  box('Gilt floral textile frame',(-3.58,y,2.68),(.05,.035,2.38),gold)
  box('Ivory raised textile edge',(-3.59,y+(.032 if y<cy else -.032),2.68),(.045,.027,2.35),ivory)
# Small front-wall facing art moldings, only relevant with a permitted small camera turn.
for x in [-2.65,-1.32,0,1.32,2.65]:
 box('Entry rose panel',(x,-2.81,.65),(1.15,.05,.72),pink)
 for z in [.29,1.00]:box('Entry panel top bottom trim',(x,-2.77,z),(1.18,.05,.034),ivory)
 for xx in [x-.57,x+.57]:box('Entry panel side trim',(xx,-2.77,.65),(.04,.05,.70),ivory)
# Browser export new walls only. Save a fully editable Blender version without touching prior archive.
bpy.ops.wm.save_as_mainfile(filepath=str(edit))
obs=list(C.objects);bpy.ops.object.select_all(action='DESELECT')
for o in obs:o.select_set(True)
bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.convert(target='MESH');bpy.ops.object.join();bpy.context.object.name='closed_room_shell'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT')
print('SHELL EXPORTED',out.stat().st_size,flush=True)
# Actual front-on Blender room preview with all walls closed. Existing table and props unmodified.
for l in [((-2.5,-2.56,3.8),210,3.2,(1,.93,.88)),((2.5,-2.55,3.9),130,3,(.94,.96,1))]:
 loc,pow,size,color=l;bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=pow;o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((.38,.68,1.75))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.38,-2.655,2.48));cam=bpy.context.object;cam.rotation_euler=(Vector((.38,.68,2.04))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=18.0;cam.data.sensor_width=36;sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=14;sc.cycles.use_denoising=False;sc.render.resolution_x=1200;sc.render.resolution_y=750;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False;sc.render.filepath=str(render);bpy.ops.render.render(write_still=True)
print('ROOM FRONT COMPLETE',flush=True)

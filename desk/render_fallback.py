import bpy,math,json,sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
src=Path(args[0]);out=Path(args[1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(src))
scene=bpy.context.scene
props={o.name.removeprefix('prop_'):o for o in scene.objects if o.name.startswith('prop_')}
def mat(name,hex):
 c=[int(hex[i:i+2],16)/255 for i in (0,2,4)]
 c=[((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in c]
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.78;return m
velvet=mat('Lilac closed album','b5a2c3');gold=mat('Gilt border','c4a474');paper=mat('Ivory pages','f1e2c2');pink=mat('Rose ribbon','cb9eae');floorMat=mat('Soft cream floor','e8d9cd');rugMat=mat('Dusty rose carpet','d4bdb9');rim=mat('Muted gilt rug rim','b59b84')
def cube(name,loc,dims,m,bev=.006):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.scale=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bev:
  q=o.modifiers.new('Small rounded edge','BEVEL');q.width=bev;q.segments=3
 return o
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.018));bpy.context.object.data.materials.append(floorMat)
def ellipse(name,loc,r,sy,m):
 bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=.012,location=loc);o=bpy.context.object;o.name=name;o.scale.y=sy;o.data.materials.append(m)
ellipse('rug border',(.38,.25,-.007),2.84,.79,rim);ellipse('rug',(.38,.25,.002),2.78,.78,rugMat)
for i in range(5):
 x,z,s,r,c=[(-1.25,1.04,.90,-.24,'d9b0bc'),(1.74,.92,.66,.28,'a9bed0'),(.07,1.66,.52,-.17,'d0b3da'),(-1.76,-.47,.62,-.44,'dec693'),(2.12,-.36,.73,.15,'a9c4b6')][i]
 o=props['gift'].copy();o.data=props['gift'].data.copy();scene.collection.objects.link(o);o.name='gift'+str(i);o.scale*=s;o.location=(x,-z,.255*s+.015);o.rotation_euler.z=r;props['gift'+str(i)]=o
 for j,m in enumerate(o.data.materials):
  if m and any(k in m.name.lower() for k in ('celadon','pink','rose','velvet','blush','ribbon')):
   o.data.materials[j]=mat(m.name+' custom '+str(i),c)
closed=[]
x,y=.36,.46
closed.append(cube('closed back',(x,y,1.377),(.68,.80,.035),velvet))
closed.append(cube('page block',(x,y,1.425),(.63,.75,.083),paper))
closed.append(cube('closed cover',(x,y,1.491),(.68,.80,.037),velvet))
for xx,yy,dx,dy in [(x,y+.369,.63,.008),(x,y-.369,.63,.008),(x+.31,y,.008,.737),(x-.31,y,.008,.737)]:
 closed.append(cube('closed gilt',(xx,yy,1.511),(dx,dy,.004),gold,0))
closed.append(cube('bookmark',(x+.18,y-.43,1.417),(.044,.18,.012),pink))
def text(name,body,loc,size):
 bpy.ops.object.text_add(location=loc);o=bpy.context.object;o.name=name;o.data.body=body;o.data.size=size;o.data.align_x='CENTER';o.data.materials.append(gold);return o
closed.append(text('cover title','Mémoires',(x,y+.065,1.513),.085));closed.append(text('cover year','2026',(x,y-.055,1.513),.064))
for i in range(8):
 for j in range(6):
  a=j*math.pi/3;xx=x+(-1 if i%2 else 1)*.254+.018*math.cos(a);yy=y+(-1 if i%4<2 else 1)*.30+.018*math.sin(a)
  bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=.009,location=(xx,yy,1.512));o=bpy.context.object;o.scale.z=.18;o.data.materials.append(gold);closed.append(o)
props['closed']=closed[0]
# Soft natural illumination.
world=bpy.data.worlds.new('Soft studio world');world.use_nodes=True;world.node_tree.nodes['Background'].inputs['Color'].default_value=(.85,.79,.75,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.6;scene.world=world
def area(name,loc,target,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Soft window',(-3,-4,6),(.38,.45,1),800,5,(1,.93,.84))
area('Cool bounce',(5,1,5),(.38,.45,1),500,4,(.81,.89,1))
area('Rim',(0,5,4),(.4,.45,1.4),400,3,(1,.86,.78))
scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=False
scene.render.resolution_x=1120;scene.render.resolution_y=840;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX';scene.render.film_transparent=False
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam
meta={}
def bounds(o):
 bpy.context.view_layer.update()
 points=[world_to_camera_view(scene,cam,o.matrix_world@Vector(v)) for v in o.bound_box]
 xs=[v.x for v in points];ys=[1-v.y for v in points]
 a,b=max(0,min(xs)),max(0,min(ys));c,d=min(1,max(xs)),min(1,max(ys))
 return [a,b,c-a,d-b]
views=[('front',(2.55,-4.82,3.04),(.38,.45,.95),False,False),('side',(-3.6,-4.6,3.1),(.38,.45,1),False,False),('top',(.38,.448,4.85),(.38,.45,1.35),True,False),('open',(.38,.448,4.85),(.38,.45,1.35),True,True)]
for name,pos,target,ort,op in views:
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO' if ort else 'PERSP'
 cam.data.ortho_scale=3.75;cam.data.lens=42
 props['album'].hide_render=not op
 for o in closed:o.hide_render=op
 bpy.context.view_layer.update()
 coords={k:bounds(o) for k,o in props.items() if k!='table' and not (k=='album' and not op) and not(k=='closed' and op)}
 if not op:coords['album']=coords.pop('closed')
 meta[name]=coords
 scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True);print('DONE',name,flush=True)
(out/'hotspots.json').write_text(json.dumps(meta,separators=(',',':')))

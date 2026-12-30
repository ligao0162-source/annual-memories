import bpy, math, random, sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi,tau
random.seed(724)
args=sys.argv[sys.argv.index('--')+1:];out=Path(args[0]);render=Path(args[1]);src=Path(args[2])
sc=bpy.context.scene;C=bpy.data.collections.new('17 · 新年花卉珠链雕饰');sc.collection.children.link(C)
def mat(name,h,metal=0,rough=.68):
 v=[int(h[i:i+2],16)/255 for i in (0,2,4)];v=[((a+.055)/1.055)**2.4 if a>.04045 else a/12.92 for a in v]
 m=bpy.data.materials.new(name);m.diffuse_color=(*v,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*v,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
gold=mat('Holiday satin antique gilding','b69866',.50,.38);ivory=mat('Cream pearl glints','f8e6d3',.10,.30);rose=mat('Muted antique rose petals','d3a2ad',0,.78);pink=mat('Pale blush petals','ecd3d4',0,.72);lav=mat('Powder lilac petals','c3bddb',0,.73);mint=mat('Sage silk foliage','9bb8a5',0,.62);green=mat('Dark sage foliage','6d8d7c',0,.68)
# One real sphere mesh per authored material, with independent editable transforms.
bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=1);template=bpy.context.object;mesh=template.data.copy();bpy.data.objects.remove(template,do_unlink=True)
meshes={}
def bead(name,loc,scale,m,rot=None):
 if m.name not in meshes:
  me=mesh.copy();me.materials.append(m);meshes[m.name]=me
 o=bpy.data.objects.new(name,meshes[m.name]);C.objects.link(o);o.location=loc;o.scale=scale
 if rot is not None:o.rotation_euler=rot
 for p in o.data.polygons:p.use_smooth=True
 return o
def line(name,pts,rad,m):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=7;cu.bevel_depth=rad;cu.bevel_resolution=2
 sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
 for i,p in enumerate(pts):
  b=sp.bezier_points[i];b.co=p;b.handle_left_type='AUTO';b.handle_right_type='AUTO'
 cu.materials.append(m);o=bpy.data.objects.new(name,cu);C.objects.link(o);return o
def flower(x,y,z,r,color,side=False,phase=0):
 # petals sit on a plane facing into the room; two-tier sculpted relief.
 for k in range(7):
  a=k*tau/7+phase
  if not side:
   bead('Sculpted petal',(x+r*.49*cos(a),y-.009,z+r*.49*sin(a)),(r*.51,r*.20,r*.30),color,(0,-a,0))
  else:
   bead('Curtain petal',(x-.009,y+r*.49*cos(a),z+r*.49*sin(a)),(r*.20,r*.51,r*.30),color,(a,0,0))
 if not side:bead('Rose centre',(x,y-.026,z),(r*.22,r*.22,r*.22),gold)
 else:bead('Rose centre',(x-.026,y,z),(r*.22,r*.22,r*.22),gold)
# Authentic rococo-inspired draping garlands, layered from vine, pearls and little silk flowers.
for segment,(a,b,base) in enumerate([(-3.36,-1.53,3.95),(-1.40,.40,4.04),(.52,2.03,4.04),(2.14,3.40,3.94)]):
 pts=[]
 for j in range(9):
  t=j/8;x=a+(b-a)*t;z=base-.16*sin(pi*t);pts.append((x,2.185,z))
 line('Delicate new-year gilt festoon',pts,.010,gold)
 pts2=[(a+(b-a)*j/12,2.178,base-.225*sin(pi*j/12)-.055) for j in range(13)]
 line('Pearl festival cord',pts2,.004,ivory)
 for j in range(15):
  t=j/14;x=a+(b-a)*t;z=base-.225*sin(pi*t)-.055
  bead('Individual pearl on chain',(x,2.145,z),(.017,.016,.017),ivory)
 for j in range(7):
  t=(j+.5)/7;x=a+(b-a)*t;z=base-.16*sin(pi*t)
  flower(x,2.14,z,.041+random.random()*.011,[pink,ivory,lav,rose][(j+segment)%4],phase=j)
  bead('Sculptured leaf',(x+.052,2.155,z-.024),(.036,.009,.015),mint,(0,.5,0))
  bead('Sculptured leaf',(x-.049,2.154,z+.016),(.036,.009,.014),green,(0,-.54,0))
# Vertical gold stems round the existing wall panels but do not cover the framed art.
for p,x in enumerate([-1.83,-.55,1.87,3.47]):
 pts=[(x+.028*sin(j*1.22),2.159,1.68+j*.28) for j in range(8)]
 line('Scrolled wall floral stem',pts,.008,gold)
 for j in range(7):
  z=1.82+j*.25;sign=(-1)**j;xx=x+sign*.062
  line('Curling gilt branch',[(x,2.159,z-.05),(xx,2.147,z),(x+sign*.11,2.147,z+.07)],.006,gold)
  bead('Lacquer foliage',(xx,2.14,z+.026),(.043,.011,.020),mint,(0,sign*.66,0))
  if j%2==0:flower(x+sign*.109,2.134,z+.069,.047,[rose,pink,lav,ivory][(p+j)%4],phase=j)
# Small silk flower tiebacks on the inner sides of the two original window curtains.
for j,y in enumerate([-.53,1.65]):
 for h in [2.05,2.27,2.50,2.73]:
  flower(3.43,y+.027*sin(h*6),h,.060,[rose,pink,ivory,lav][(j+int(h*10))%4],side=True)
 line('Window tieback gilding',[(3.44,y-.08,2.0),(3.43,y+.08,2.32),(3.44,y-.08,2.74)],.012,gold)
 for h in [2.0,2.14,2.38,2.62,2.80]:bead('Window pearl',(3.395,y,h),(.022,.022,.022),ivory)
# Floor-standing ceramic arrangement beside the left-hand furniture, as additional room dressing.
vx,vy=-2.87,.79
# A petite antique urn, actual revolved geometry and gilt rim.
profile=[(.055,.0),(.12,.03),(.17,.12),(.19,.23),(.16,.35),(.10,.45),(.105,.49)]
verts=[];faces=[];n=40
for r,z in profile:
 for i in range(n):
  a=i*tau/n;verts.append((vx+r*cos(a),vy+r*sin(a),.04+z))
for j in range(len(profile)-1):
 for i in range(n):a=j*n+i;b=j*n+(i+1)%n;faces.append((a,b,b+n,a+n))
me=bpy.data.meshes.new('Turned ceramic bouquet urn');me.from_pydata(verts,[],faces);me.materials.append(ivory);o=bpy.data.objects.new('Turned ceramic bouquet urn',me);C.objects.link(o)
line('Gilt porcelain lip',[(vx+.106*cos(a*tau/32),vy+.106*sin(a*tau/32),.53) for a in range(33)],.009,gold)
for i in range(9):
 a=i*tau/9;rr=.13+random.random()*.11;xx=vx+rr*cos(a);yy=vy+rr*sin(a);zz=.83+random.random()*.30
 line('Real floral stem',[(vx,vy,.49),(vx+rr*.4*cos(a),vy+rr*.4*sin(a),.66),(xx,yy,zz)],.008,green)
 bead('Ceramic bouquet leaf',((vx+xx)*.5,(vy+yy)*.5,zz-.15),(.07,.024,.014),mint,(.24,.45,a))
 for h in [0,1]:
  for j in range(7):
   b=j*tau/7+h*.4;rho=.032*(1-h*.28)
   bead('Sculpted curved bouquet rose',(xx+rho*cos(b),yy+rho*sin(b),zz+h*.012),(.036,.025,.016),[rose,pink,lav,ivory][i%4],(0,.25,b))
 bead('Bouquet flower core',(xx,yy,zz+.026),(.017,.017,.013),gold)
# Save the additive editable scene before browser merging. Original file remains untouched.
bpy.ops.wm.save_as_mainfile(filepath=str(src))
bpy.ops.object.select_all(action='DESELECT')
objs=list(C.objects)
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=objs[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.select_all(action='DESELECT')
for o in objs:
 if o.name in bpy.data.objects and o.type=='MESH':
  if o.data.users>1:o.data=o.data.copy()
  o.select_set(True)
bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();ob=bpy.context.object;ob.name='new_year_ornament'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT')
print('ORNAMENTS EXPORTED',out.stat().st_size,flush=True)
# One new actual Blender preview, with camera on the central axis inside the room.
bpy.ops.object.camera_add(location=(.38,-2.655,2.48));cam=bpy.context.object;cam.name='Front room inside view';cam.rotation_euler=(Vector((.38,.68,1.85))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=23.5;cam.data.sensor_width=36;sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.use_denoising=False;sc.render.resolution_x=1360;sc.render.resolution_y=850;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False;sc.render.filepath=str(render);bpy.ops.render.render(write_still=True);print('FRONT COMPLETE',flush=True)

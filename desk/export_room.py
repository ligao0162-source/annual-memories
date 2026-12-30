import bpy, sys, math
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]);bpy.context.view_layer.update()
def xyz(o):return sum((o.matrix_world@Vector(c) for c in o.bound_box),Vector())/8
groups={}
for c in bpy.data.collections:
 k=c.name[:2]
 if k not in ('01','02','03','04','08','09','11','12','13','14','15'):continue
 for o in c.objects:
  if o.type not in ('MESH','CURVE','FONT','SURFACE') or o.hide_render:continue
  p=xyz(o)
  if k=='09' and -.4<p.x<.8 and .67<p.y<1.55:continue # desk bouquet already exported
  if k=='13' and p.z>1.23 and -1.12<p.x<1.83 and -.4<p.y<1.23:continue # desk detail already exported
  if o.name.startswith('PIVOT_'):continue
  groups.setdefault(k,[]).append(o)
print('ROOM GROUPS',{k:len(v) for k,v in groups.items()},flush=True)
# Each original architectural collection is converted and merged independently; keep original textures and authored colors.
result=[]
for k,objs in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:
  w=o.matrix_world.copy();o.parent=None;o.matrix_world=w;o.hide_set(False);o.hide_viewport=False;o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 bpy.ops.object.convert(target='MESH')
 valid=[o for o in objs if o.name in bpy.data.objects and o.type=='MESH']
 if not valid:continue
 bpy.ops.object.select_all(action='DESELECT')
 for o in valid:o.select_set(True)
 bpy.context.view_layer.objects.active=valid[0]
 if len(valid)>1:bpy.ops.object.join()
 o=bpy.context.object
 if o.data.users>1:o.data=o.data.copy()
 bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
 bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY',center='BOUNDS');o.name='room_'+k
 tris=sum(max(1,len(p.vertices)-2) for p in o.data.polygons)
 limit={'01':80000,'02':60000,'03':45000,'04':55000,'08':26000,'09':30000,'11':50000,'12':70000,'13':26000,'14':14000,'15':16000}.get(k,40000)
 if tris>limit:
  mod=o.modifiers.new('Web mesh optimization','DECIMATE');mod.ratio=max(.15,limit/tris);bpy.ops.object.modifier_apply(modifier=mod.name)
 result.append(o);print(k,len(o.data.vertices),len(o.data.polygons),flush=True)
mats={m for o in result for m in o.data.materials if m}
for m in mats:
 if not m.use_nodes:continue
 n=m.node_tree.nodes;l=m.node_tree.links;p=next((a for a in n if a.type=='BSDF_PRINCIPLED'),None)
 if not p:continue
 c=p.inputs['Base Color']
 if c.is_linked and c.links[0].from_node.type!='TEX_IMAGE':
  for link in list(c.links):l.remove(link)
  c.default_value=m.diffuse_color
 for key in ['Normal','Coat Normal','Roughness','Metallic']:
  if key in p.inputs:
   for link in list(p.inputs[key].links):l.remove(link)
bpy.ops.object.select_all(action='DESELECT')
for o in result:o.select_set(True)
bpy.context.view_layer.objects.active=result[0]
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_apply=True,export_extras=True,export_materials='EXPORT')
print('ROOM EXPORTED',out,out.stat().st_size,flush=True)

import bpy, math, json, sys
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1])
bpy.context.view_layer.update()
def center(obj):
 return sum((obj.matrix_world@Vector(c) for c in obj.bound_box),Vector())/8
def classify(o,col):
 n=o.name
 parent=o.parent
 if parent and parent.name.startswith('PIVOT_'):
  key=parent.name.split(' |')[0].removeprefix('PIVOT_')
  # Make tiny stationery independently movable where possible.
  if key=='letter':
   if 'pen' in n.lower():return 'pen'
   if 'stamp' in n.lower() or 'sealing handle' in n.lower():return 'stamp'
   if 'note papers' in n.lower():return 'notes'
  return key
 c=center(o)
 if col=='05':return 'table' if c.x<1.98 and c.y<1.35 else None
 if col=='06':
  if n.startswith(('FRAME_BACKING','PHOTO_SLOT','Album photo','Tiny embossed album','Embossed album','Pearl at bookmark')):return 'album'
  if n.startswith(('Pen brass','Laquered fountain')):return 'pen'
  if n.startswith(('Wax stamp','Turned sealing')):return 'stamp'
  if n.startswith(('Layered note','Note')):return 'notes'
  if c.x<-.17 and c.z<1.95:return 'gift'
  return 'album' if abs(c.x-.36)<.63 and abs(c.y-.46)<.40 else 'letter'
 if col=='07':
  if n.startswith(('Ceramic fluted','Delicate teacup','Teacup','Actual curved cup','Tea liquid')):return 'cup'
  if n.startswith(('Wax stamp','Turned sealing')):return 'stamp'
  if n.startswith(('Layered note','Note')):return 'notes'
  if n.startswith(('Antique locket','Pressed locket','Locket flower')):return 'locket'
  if c.x<-.55:return 'lamp'
  if c.x>.95 and c.y>.37:return 'carousel'
  return 'cup'
 if col=='09':
  return 'flowers' if -.40<c.x<.80 and .67<c.y<1.55 else None
 if col=='13':
  if c.z<1.23 or not (-1.12<c.x<1.83 and -.4<c.y<1.23):return None
  if c.x<-.15:return 'gift'
  if c.x>1 and c.y>.40:return 'carousel'
  return 'album'
 if col=='16' and n.startswith('PHOTO_SLOT'): return 'album'
 return None
groups={}
for c in bpy.data.collections:
 col=c.name[:2]
 if col not in ('05','06','07','09','13','16'):continue
 for o in c.objects:
  if o.type not in ('MESH','CURVE','FONT','SURFACE') or o.hide_render:continue
  k=classify(o,col)
  if not k:continue
  if o in groups.get(k,[]):continue
  groups.setdefault(k,[]).append(o)
print('GROUPS', {k:len(v) for k,v in groups.items()},flush=True)
# Copy or clear parents preserving world transforms. Restrict to selected objects.
for k,objs in groups.items():
 for o in objs:
  w=o.matrix_world.copy()
  o.parent=None;o.matrix_world=w;o.hide_set(False);o.hide_viewport=False
bpy.ops.object.select_all(action='DESELECT')
for objs in groups.values():
 for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=next(iter(groups.values()))[0]
# Apply all currently visible modifiers with conversion; orphan curves become meshes.
bpy.ops.object.convert(target='MESH')
result=[]
for k,objs in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 valid=[o for o in objs if o.name in bpy.data.objects and o.type=='MESH']
 if not valid:continue
 for o in valid:o.select_set(True)
 bpy.context.view_layer.objects.active=valid[0]
 if len(valid)>1:bpy.ops.object.join()
 o=bpy.context.object
 bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
 bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY',center='BOUNDS')
 o.name='prop_'+k
 # modest geometric decimation on heavy unified meshes, keeping material boundaries.
 tris=sum(max(1,len(p.vertices)-2) for p in o.data.polygons)
 limit=42000 if k in ('table','album','gift','flowers','carousel') else 20000
 if tris>limit:
  m=o.modifiers.new('Browser optimized','DECIMATE');m.ratio=max(.15,limit/tris)
  bpy.ops.object.modifier_apply(modifier=m.name)
 o['interaction_id']=k
 result.append(o)
 print(k,len(o.data.vertices),len(o.data.polygons),list(o.location),flush=True)
# Preserve original palette and image textures; use glTF-compatible Principled.
used={m for o in result for m in o.data.materials if m}
for m in used:
 if not m.use_nodes:continue
 n=m.node_tree.nodes;l=m.node_tree.links;p=next((a for a in n if a.type=='BSDF_PRINCIPLED'),None)
 if not p:continue
 # Existing genuine textile/art texture remains if direct image link. Other noise ramps use original authored colors.
 col=p.inputs['Base Color']
 if col.is_linked and col.links[0].from_node.type!='TEX_IMAGE':
  for link in list(col.links):l.remove(link)
  col.default_value=m.diffuse_color
 for key in ['Normal','Coat Normal','Roughness','Metallic']:
  if key in p.inputs:
   inp=p.inputs[key]
   for link in list(inp.links):l.remove(link)
bpy.ops.object.select_all(action='DESELECT')
for o in result:o.select_set(True)
bpy.context.view_layer.objects.active=result[0]
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_apply=True,export_extras=True,export_materials='EXPORT')
print('EXPORTED',out,out.stat().st_size,flush=True)

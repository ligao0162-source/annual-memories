import bpy,sys
from mathutils import Vector
sc=bpy.context.scene
bpy.ops.object.camera_add(location=(.38,-2.655,2.48));cam=bpy.context.object;cam.rotation_euler=(Vector((.38,.68,2.04))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=18.0;cam.data.sensor_width=36;sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=18;sc.cycles.use_denoising=False;sc.render.resolution_x=1280;sc.render.resolution_y=800;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False;sc.render.filepath=sys.argv[sys.argv.index('--')+1];bpy.ops.render.render(write_still=True)

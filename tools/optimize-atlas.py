# Decimate authored static meshes for integrated GPUs. Retain materials and shading.
import bpy,os
root=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),"dist","models")
for name,ratio in [('palm',.18),('wheel',.42),('lab',.60),('library',.48),('arena',.48),('education',.64),('contact',.65)]:
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    path=os.path.join(root,name+'.glb')
    bpy.ops.import_scene.gltf(filepath=path)
    for o in list(bpy.context.scene.objects):
        if o.type!='MESH':continue
        if len(o.data.polygons)<100:continue
        bpy.context.view_layer.objects.active=o
        m=o.modifiers.new("WebGL mesh budget","DECIMATE");m.ratio=ratio;m.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=m.name)
    temp=path+'.tmp.glb';bpy.ops.export_scene.gltf(filepath=temp,export_format='GLB',export_texcoords=False,export_animations=False,export_cameras=False,export_lights=False,export_apply=True)
    os.replace(temp,path)

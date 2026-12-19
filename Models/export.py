"""Build nine static meshes per vehicle. Body + four carriers + four wheels."""
import bpy as b, math, sys
from mathutils import Matrix, Vector
from pathlib import Path
D=Path(__file__).parent
def export(car):
    b.ops.wm.open_mainfile(filepath=str(D/(car+'.blend')),use_scripts=False)
    for name in ('FL','FR','RL','RR'):
        wh=b.data.objects['Wheel_'+name]
        assert wh.parent.name=='Carrier_'+name
    assert b.ops.file.report_missing_files()=={'FINISHED'}
    b.ops.object.select_all(action='DESELECT')
    for ob in b.context.scene.objects:
        if ob.type in {'MESH','FONT','CURVE'} and ob.users_collection[0].name!='Studio':
            ob.select_set(True)
            b.context.view_layer.objects.active=ob
    b.ops.object.convert(target='MESH')
    groups={'Body':[]}
    centers={'Body':Vector((0,0,0))}
    for ob in list(b.context.selected_objects):
        k=ob.parent.name if ob.parent else 'Body'
        if k!='Body': centers[k]=ob.parent.matrix_world.translation.copy()
        groups.setdefault(k,[]).append(ob)
    assert len(groups)==9
    pieces={}
    rot=Matrix.Rotation(math.pi/2,4,'Z')
    for k,parts in groups.items():
        b.ops.object.select_all(action='DESELECT')
        for ob in parts:
            mx=ob.matrix_world.copy()
            ob.parent=None
            ob.matrix_world=mx
            ob.select_set(True)
        mesh=b.data.meshes.new('Geo_'+k)
        o=b.data.objects.new('Export_'+k,mesh)
        b.context.scene.collection.objects.link(o)
        o.location=centers[k];o.select_set(True)
        b.context.view_layer.objects.active=o
        b.ops.object.join()
        o.data.transform(rot)
        o.location=rot@centers[k]
        o.data.update()
        pieces[k]=o
    for key,ob in pieces.items():
        prev=b.data.objects.get(key)
        if prev:prev.name='Source_'+key
        ob.name=key
        if key.startswith('Wheel'):
            parent=pieces['Carrier_'+key[-2:]]
            ob.parent=parent
            ob.location=(0,0,0)
    b.context.view_layer.update()
    b.ops.object.select_all(action='DESELECT')
    for ob in pieces.values():ob.select_set(True)
    assert len(b.context.selected_objects)==9
    print('Stats',car,sum(len(o.data.loop_triangles) for o in pieces.values()),[(k,tuple(round(v,3) for v in o.matrix_world.translation)) for k,o in pieces.items()])
    path=D/(car+'.fbx')
    b.ops.export_scene.fbx(filepath=str(path),use_selection=True,object_types={'MESH'},bake_anim=False,apply_scale_options='FBX_SCALE_UNITS',axis_forward='-Z',axis_up='Y',use_triangles=True)
    b.ops.wm.read_factory_settings(use_empty=True)
    b.ops.wm.fbx_import(filepath=str(path))
    assert len(b.data.objects)==9
    for k in ['FL','FR','RL','RR']:
        wh=b.data.objects['Wheel_'+k]
        assert wh.parent.name=='Carrier_'+k
        assert .58<max(wh.dimensions)<1.16
    print('ROUNDTRIP OK',car,tuple(round(x,3) for x in b.data.objects['Body'].dimensions))
for name in sys.argv[sys.argv.index('--')+1:]:
    export(name)
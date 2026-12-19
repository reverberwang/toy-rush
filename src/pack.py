"""Bake Blender cars into compact, self-contained browser meshes in toy units."""
from pathlib import Path
import bpy as b, struct, gzip, base64, json
D=Path(__file__).resolve().parents[1]
cars=[]
def chunk(objs):
    raw=bytearray(); keys=[]
    for obj in objs:
        data=obj.data
        M=obj.matrix_world
        normals=M.to_3x3().inverted().transposed()
        palette=[]
        for slot in obj.material_slots:
            name=slot.material.name.split('.')[0]
            if name not in keys:keys.append(name)
            palette.append(keys.index(name))
        data.calc_loop_triangles()
        coords=[M@v.co for v in data.vertices]
        for face in data.loop_triangles:
            for li in face.loops:
                x,y,z=coords[data.loops[li].vertex_index]
                i,j,k=(normals@data.corner_normals[li].vector).normalized()
                raw+=struct.pack('<hhhbbbB',round(-x*8000),round(z*8000),round(y*8000),round(-i*126),round(k*126),round(j*126),palette[face.material_index])
    return [keys,base64.b64encode(gzip.compress(raw,compresslevel=6,mtime=0)).decode()]
for name in ['POGO','BASH','THUMP','SPARK','ATLAS','VOLT']:
    b.ops.wm.read_factory_settings(use_empty=True)
    b.ops.wm.fbx_import(filepath=str(D/'Models'/(name+'.fbx')))
    b.ops.object.select_all(action='DESELECT')
    body=b.data.objects['Body']
    wheels=[]
    objects=sorted(b.context.scene.objects,key=lambda o:o.name)
    for ob in objects:
        if ob.name.startswith('Wheel_'):
            x,y,z=ob.matrix_world.translation;wheels.append([-x,z,y])
    assert len(wheels)==4
    parts=[chunk([body]+[o for o in objects if o.name.startswith('Carrier')]),
           chunk([o for o in objects if o.name.startswith('Wheel_')])]
    print(name,[(p[0],len(p[1])) for p in parts],wheels)
    cars.append([parts,wheels])
(D/'media/coupe.js').write_text('const FLEET='+json.dumps(cars,separators=(',',':'))+';',encoding='utf8')
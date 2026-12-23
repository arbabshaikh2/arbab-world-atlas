# Original Atlas asset kit. Run using Blender 4.x --background --python tools/model-atlas.py.
import bpy, math, random, os, bmesh
from mathutils import Vector
from math import sin,cos,pi
OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),"dist","models")
os.makedirs(OUT,exist_ok=True)
random.seed(24)
def mat(name,hex,rough=.52,metal=.0,emit=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    v=[int(hex[i:i+2],16)/255 for i in (0,2,4)]
    rgb=[c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4 for c in v]
    m.diffuse_color=(*rgb,1);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if emit:p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=emit
    return m
ivory=mat("Limestone ceramic","e8ddd0",.66);white=mat("Porcelain","f5f7ec",.34)
steel=mat("Graphite anodized alloy","283b48",.3,.72);bronze=mat("Brushed champagne aluminium","bb9255",.31,.68)
glass=mat("Ocean blue architectural glazing","316578",.17,.62);black=mat("Carbon polymer","1c2930",.73)
teal=mat("Ocean enamel","268f98",.28,.3);orange=mat("Copper terracotta","ba633c",.52)
clay=mat("Warm ceramic","e49e6e",.58);violet=mat("Iris anodized metal","6760a3",.36,.48);green=mat("Jade green enamel","518670",.4,.18)
light=mat("Warm illuminated strip","fff1ce",.35,.1,.75);cyan=mat("Cool luminous glass","6cf8ef",.25,.2,.8);red=mat("Rear LED","ff4933",.27,.15,.85)
paint=mat("Coral red lacquer","d65336",.21,.52);paint2=mat("Ivory racing stripe","f3db9e",.26,.25)
rubber=mat("Tread rubber","263138",.83);tirewall=mat("Sidewall rubber","37424b",.72)
leafm=[mat("Leaf "+str(i),c,.84) for i,c in enumerate(["6c934d","476c3d","86a957","9cb863"])]
bark=mat("Palm bark","916c48",.91);rockm=[mat("Coastal rock "+str(i),c,.95) for i,c in enumerate(["989a8d","737f80","c1b8a4","86918c"])]
def clear():
    bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
def finish(o,m,smooth=False):
    o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o
def mesh(name,verts,faces,m,smooth=False):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(data);bm.free()
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);return finish(o,m,smooth)
def bevel(o,width=.06,segments=3):
    if width:
        m=o.modifiers.new("Machined edge radii","BEVEL");m.width=width;m.segments=segments
        m=o.modifiers.new("Weighted surface normals","WEIGHTED_NORMAL");m.keep_sharp=True
    return o
def cube(name,pos,dim,m,rad=.04):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);finish(o,m);return bevel(o,rad)
def cyl(name,pos,r,d,m,n=48,r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=d,location=pos);o=bpy.context.object;o.name=name;finish(o,m,True);return bevel(o,.02,2)
def torus(name,pos,r,t,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=12,location=pos,rotation=rot,major_radius=r,minor_radius=t);o=bpy.context.object;o.name=name;return finish(o,m,True)
def beam(name,a,b,width,depth,m,rad=.025):
    av,bv=Vector(a),Vector(b);o=cube(name,(av+bv)/2,(width,depth,(av-bv).length),m,rad);o.rotation_euler=(bv-av).to_track_quat('Z','Y').to_euler();return o
def polyprism(name,pts,z0,z1,m,rad=.05):
    n=len(pts);v=[(x,y,z) for z in (z0,z1) for x,y in pts];f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return bevel(mesh(name,v,f,m),rad,3)
def rounded_outline(w,d,r,n=8):
    pts=[]
    for cx,cy,start in [(w/2-r,d/2-r,0),(-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180),(w/2-r,-d/2+r,270)]:
        for i in range(n+1):
            a=math.radians(start+i*90/n);pts.append((cx+r*cos(a),cy+r*sin(a)))
    return pts
def slab(name,w,d,r,z0,z1,m):return polyprism(name,rounded_outline(w,d,r),z0,z1,m,.045)
def loft(name,sections,m):
    # Ring surfaces around longitudinal Y axis, with custom profile at every station.
    v=[];n=12
    for y,w,bot,top in sections:
        h=top-bot
        profile=[(0,1),(.64,.99),(.90,.86),(1,.64),(.99,.32),(.82,.03),(0,0),(-.82,.03),(-.99,.32),(-1,.64),(-.90,.86),(-.64,.99)]
        v.extend([(x*w,y,bot+z*h) for x,z in profile])
    f=[tuple(range(n-1,-1,-1)),tuple(range((len(sections)-1)*n,len(sections)*n))]
    for j in range(len(sections)-1):
        for i in range(n):f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    return mesh(name,v,f,m,True)
def apply(o,mod):
    bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
def flush(name):
    # Bake transforms/modifiers and combine material-identical pieces for economical GLB draw calls.
    groups={}
    for o in list(bpy.context.scene.objects):
        if o.type!='MESH':continue
        bpy.context.view_layer.objects.active=o
        for mod in list(o.modifiers):
            try:apply(o,mod)
            except RuntimeError:pass
        key=o.data.materials[0].name if len(o.data.materials)==1 else o.name
        groups.setdefault(key,[]).append(o)
    for key,objs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0]
        if len(objs)>1:bpy.ops.object.join()
        bpy.context.object.name=name+"_"+key
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,name+".glb"),export_format='GLB',export_apply=True,export_texcoords=False,export_cameras=False,export_lights=False,export_animations=False)
    clear()
clear()
# Car: body has curved lofted fenders, actual cuts for the four wheel arches, separate canopy and trim.
body=loft("Sculpted fastback lower shell",[
(-1.52,.55,.42,.78),(-1.45,.72,.34,.87),(-1.26,.82,.30,.96),(-.95,.88,.28,1.00),(-.56,.86,.29,.97),(-.10,.81,.31,.93),(.41,.82,.31,.93),(.72,.88,.28,1.00),(1.02,.87,.28,.99),(1.33,.75,.32,.88),(1.51,.57,.40,.74)],paint)
sub=body.modifiers.new("Continuous coachwork","SUBSURF");sub.levels=2;apply(body,sub)
for x in (-.85,.85):
    for y in (-.86,.86):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.435,depth=.65,location=(x,y,.38),rotation=(0,pi/2,0));cut=bpy.context.object
        mod=body.modifiers.new("Wheel arch cutout","BOOLEAN");mod.operation='DIFFERENCE';mod.object=cut;apply(body,mod);bpy.data.objects.remove(cut,do_unlink=True)
bevel(body,.032,3)
canopy=loft("Wraparound curved glass canopy",[(-.83,.50,.92,.99),(-.65,.62,.93,1.24),(-.28,.64,.93,1.49),(.15,.61,.93,1.48),(.48,.56,.93,1.31),(.72,.44,.93,1.00)],glass);sub=canopy.modifiers.new("Glass curvature","SUBSURF");sub.levels=2
roof=loft("Floating sculpted roof",[(-.56,.41,1.28,1.32),(-.31,.54,1.45,1.52),(.08,.52,1.45,1.52),(.34,.43,1.33,1.41)],paint2);sub=roof.modifiers.new("Roof curvature","SUBSURF");sub.levels=2
# sculpted pillars, intakes, side mirrors, light housings and rear diffuser
for x in (-1,1):
    beam("A-pillar",(x*.49,.64,.99),(x*.51,.19,1.47),.065,.075,steel)
    beam("Rear buttress",(x*.53,-.65,.99),(x*.51,-.26,1.46),.07,.075,paint)
    cube("Sill insert",(x*.76,0,.44),(.15,1.12,.17),black,.045)
    cube("Flush door handle",(x*.817,-.15,.83),(.045,.19,.055),bronze,.02)
    beam("Mirror stalk",(x*.62,.34,1.10),(x*.88,.36,1.11),.05,.05,steel)
    cube("Streamlined mirror",(x*.91,.36,1.13),(.24,.21,.135),paint,.055)
    cube("Headlight recess",(x*.53,1.43,.71),(.36,.10,.22),black,.07)
    cube("Projector LED",(x*.53,1.48,.72),(.29,.04,.13),light,.045)
    cube("Rear LED",(x*.53,-1.46,.73),(.32,.065,.12),red,.045)
    cube("Brake cooling scoop",(x*.58,1.42,.46),(.34,.13,.10),black,.035)
    for j in range(3):cube("Rear diffuser vane",(x*(.15+j*.18),-1.41,.38),(.06,.28,.15),steel,.015)
    beam("Racing stripe",(x*.09,.79,.976),(x*.09,1.30,.88),.085,.035,paint2,.015)
cube("Nose intake",(0,1.46,.48),(.64,.12,.15),black,.045);cube("Front splitter",(0,1.42,.35),(1.28,.20,.075),steel,.03)
cube("Rear bumper",(0,-1.44,.43),(1.30,.16,.09),steel,.035);cube("License insert",(0,-1.501,.63),(.36,.04,.15),ivory,.015)
for j in range(5):cube("Central grille louver",(0,1.52,.43+j*.024),(.5,.025,.013),steel,.005)
flush("car")
# Wheel model, along X axis (rotatable about X in WebGL).
for r,t,m,x in [(.278,.112,rubber,0),(.273,.021,tirewall,.107),(.273,.021,tirewall,-.107),(.235,.026,steel,.125),(.235,.026,steel,-.125)]:
    torus("Radial tire profile",(x,0,0),r,t,m,(0,pi/2,0))
for x in (-.13,.13):
    o=cyl("Brake hub",(x,0,0),.115,.045,steel,48);o.rotation_euler.y=pi/2
    for j in range(10):
        a=j*2*pi/10;beam("Machined rim spoke",(x,.06*cos(a),.06*sin(a)),(x,.225*cos(a+.12),.225*sin(a+.12)),.037,.045,bronze,.009)
    for j in range(5):
        a=j*2*pi/5;o=cyl("Lugnut",(x*1.18,.075*cos(a),.075*sin(a)),.014,.02,black,6);o.rotation_euler.y=pi/2
for j in range(42):
    a=j*2*pi/42;o=cube("Tread groove", (0,.385*cos(a),.385*sin(a)),(.19,.019,.012),tirewall,.003);o.rotation_euler.x=a-pi/2
flush("wheel")
# Architectural models: continuous silhouettes / deeply recessed glazing and entry portals.
def base(w,d,r):slab("Stone plinth",w+.48,d+.48,r,.28,.48,ivory);slab("Dark footing",w+.1,d+.1,r,.48,.59,steel)
def entry(front,accent,w=2.55):
    # clear opening: animated doors in runtime fit between jambs.
    for x in (-w/2,w/2):cube("Entry jamb",(x,front,1.94),(.23,.43,2.86),steel,.08);cube("Illuminated reveal",(x*.91,front-.22,1.97),(.07,.07,2.62),light,.026)
    cube("Portal lintel",(0,front,3.39),(w+.30,.43,.27),steel,.065)
    cube("Canopy underside",(0,front-.26,3.62),(w+1.35,1.04,.19),accent,.12)
def facade(w,d,h,accent):
    # Side/rear continuous walls; front side banks leave door aperture.
    cube("Back volume",(0,d/2-.16,(.6+h)/2),(w,.32,h-.6),ivory,.10)
    for x in (-w/2+.15,w/2-.15):
        cube("Side wall",(x,0,(.6+h)/2),(.3,d,h-.6),ivory,.12)
        for j in range(6):
            y=-d/2+.7+j*(d-1.4)/5
            cube("Recessed side glazing",(x*1.035,y,2.4),(.12,.86,2.36),glass,.045)
            cube("Side mullion",(x*1.05,y,2.4),(.11,.075,2.3),steel,.012)
            cube("Side sill",(x*1.05,y,1.18),(.25,.97,.09),bronze,.025)
    for sx in (-1,1):
        width=(w-2.6)/2;cx=sx*(1.3+width/2)
        cube("Front wall wing",(cx,-d/2+.02,(.6+h)/2),(width,.34,h-.6),accent,.11)
        for j in range(3):
            x=sx*(1.67+j*(width-.4)/3)
            cube("Inset curtain wall",(x,-d/2-.19,2.35),(.75,.18,2.30),glass,.06)
            cube("Front vertical fin",(x+.42*sx,-d/2-.34,2.35),(.09,.25,2.56),ivory,.02)
            cube("Front lighting bar",(x,-d/2-.30,1.13),(.63,.07,.048),cyan,.014)
    cube("Full level lintel",(0,-d/2, (3.35+h)/2),(w,.42,h-3.35),ivory,.08)
def rooftop_ac(x,y,z):
    cube("Vent housing",(x,y,z),(1.6,1.3,.42),steel,.11)
    for j in range(7):cube("Cooling louvre",(x,y-.48+j*.16,z+.23),(1.36,.07,.04),bronze,.018)
def lab():
    w,d,h=11,8,4.65;base(w,d,.64);facade(w,d,h,teal);entry(-4.16,teal)
    slab("Sweeping roof slab",11.55,8.55,1.05,4.55,4.97,steel);slab("Ceramic upper deck",10.8,7.8,1.05,4.97,5.10,ivory)
    # signature cantilever, curved layered observation module.
    cyl("Elevated observatory",(-2.65,1.25,5.43),1.38,.68,glass,64,1.33);cyl("Observatory rim",(-2.65,1.25,5.81),1.48,.20,teal,64)
    for j in range(20):
        a=j*2*pi/20;beam("Observatory mullion",(-2.65+1.40*cos(a),1.25+1.40*sin(a),5.12),(-2.65+1.35*cos(a),1.25+1.35*sin(a),5.77),.05,.05,steel)
    for i in range(3):rooftop_ac(1.2+i*1.6,1.45,5.35)
    for i in range(8):cube("Canopy fins",(-4.5+i*1.28,-3.7,5.2),(.11,1.85,.2),bronze,.025)
def library():
    w,d,h=11,8,4.6;base(w,d,.40);facade(w,d,h,orange);entry(-4.16,bronze)
    for sx in (-1,1):
        for i in range(4):
            x=sx*(1.65+i*.94);cyl("Fluted classical column",(x,-4.38,2.4),.145,3.55,ivory,16,.13);cyl("Column plinth",(x,-4.38,.70),.23,.19,bronze,32);cyl("Column capital",(x,-4.38,4.12),.24,.19,ivory,32)
    for i in range(4):slab("Stepped roof cornice",11.55-i*.3,8.52-i*.28,.65,4.6+i*.15,4.75+i*.15,[bronze,orange,clay,ivory][i])
    # Geodesic-like reading rotunda with segmented ribs.
    n=64;verts=[];rings=10
    for j in range(rings+1):
        a=j*pi/(2*rings)
        for i in range(n):
            t=i*2*pi/n;verts.append((3.35*cos(t)*cos(a),2.60*sin(t)*cos(a),5.18+1.60*sin(a)))
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(rings) for i in range(n)]
    mesh("Copper reading dome",verts,faces,orange,True)
    for i in range(16):
        t=i*2*pi/16
        for j in range(9):
            a=j*pi/20;b=(j+1)*pi/20
            beam("Dome ribs",(3.37*cos(t)*cos(a),2.62*sin(t)*cos(a),5.2+1.62*sin(a)),(3.37*cos(t)*cos(b),2.62*sin(t)*cos(b),5.2+1.62*sin(b)),.055,.055,bronze,.018)
    cyl("Dome apex",(0,0,6.88),.39,.21,bronze,48,.26)
def arena():
    r=5.25; base(10.7,10.7,5.15)
    # Curved segmented wall around clear doorway.
    for i in range(48):
        a=i*2*pi/48
        x,y=r*cos(a),r*sin(a)
        if y<-4.7 and abs(x)<1.35:continue
        o=cube("Arena curtain glazing",(x*.976,y*.976,2.36),(.72,.19,3.35),glass,.04);o.rotation_euler.z=a+pi/2
        o=cube("Radial structural rib",(x,y,2.50),(.11,.28,3.72),ivory,.035);o.rotation_euler.z=a+pi/2
    entry(-5.23,violet)
    cyl("Arena roof extrusion",(0,0,4.48),5.62,.39,steel,96);cyl("Metal upper fascia",(0,0,4.79),5.43,.24,violet,96);torus("Continuous bronze ring",(0,0,4.94),5.27,.095,bronze)
    # elliptical dome and long sweeping ring with radial roof ribs.
    n=64;verts=[];rings=10
    for j in range(rings+1):
        a=j*pi/(2*rings)
        for i in range(n):
            t=i*2*pi/n;verts.append((5*cos(t)*cos(a),5*sin(t)*cos(a),4.91+1.48*sin(a)))
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(rings) for i in range(n)]
    mesh("Arena curved skylight",verts,faces,violet,True)
    for i in range(24):
        t=i*2*pi/24
        for j in range(5):
            a=j*pi/10;b=(j+1)*pi/10
            beam("Skylight sweeping fin",(5.0*cos(t)*cos(a),5*sin(t)*cos(a),4.94+1.49*sin(a)),(5*cos(t)*cos(b),5*sin(t)*cos(b),4.94+1.49*sin(b)),.095,.095,ivory,.022)
    torus("Orbital crown",(0,0,6.47),1.13,.11,cyan);cyl("Central crown",(0,0,6.48),.53,.48,steel,32,.3)
def education():
    w,d,h=11,8,4.42;base(w,d,.58);facade(w,d,h,green);entry(-4.16,green)
    for i in range(3):slab("Terraced roof",11.5-i*1.82,8.45-i*1.45,.58,4.40+i*.62,4.76+i*.62,[ivory,green,ivory][i])
    for x in (-3.4,-1.7,0,1.7,3.4):
        cube("Upper classroom window",(x,-2.85,5.10),(.92,.17,.56),glass,.07)
    for x in (-4.6,4.6):
        cube("Solar pergola column",(x,-3.2,5.12),(.16,.18,1.6),steel,.035)
        for j in range(6):cube("Pergola louvre",(x,-2.8+j*.68,5.92),(1.36,.18,.10),bronze,.025)
    cyl("Monument base",(0,0,6.05),.91,.30,steel,48);torus("Learning sculpture",(0,0,7.0),.73,.13,bronze,(pi/2,.35,0))
def contact():
    w,d,h=8,5,3.95;base(w,d,.65);facade(w,d,h,teal);entry(-2.66,teal)
    slab("Control room roof",8.5,5.55,.75,3.92,4.22,steel);slab("Ivory cap",7.9,4.9,.60,4.22,4.34,ivory)
    cyl("Communications tower",(2.55,.80,5.25),.77,1.84,steel,48,.59)
    for i in range(5):torus("Tower horizontal rib",(2.55,.8,4.51+i*.30),.69,.065,ivory)
    cyl("Observation lantern",(2.55,.8,6.35),.69,.49,glass,48,.64);cyl("Lantern crown",(2.55,.8,6.74),.79,.27,teal,48,.30)
    beam("Antenna shaft",(-2.2,1.1,4.25),(-2.2,1.1,6.10),.16,.16,steel)
    # Parabolic mesh dish on tilt
    center=Vector((-2.2,1.0,6.02));rot=Vector((0,-.7,.72)).to_track_quat('Z','Y')
    v=[];n=48;rs=8
    for j in range(rs+1):
        r=1.36*j/rs
        for i in range(n):
            a=i*2*pi/n;p=center+rot@Vector((r*cos(a),r*sin(a),.31*(r/1.36)**2));v.append(tuple(p))
    f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(rs) for i in range(n)]
    o=mesh("Parabolic satellite dish",v,f,ivory,True);mod=o.modifiers.new("Dish thickness","SOLIDIFY");mod.thickness=.08
    beam("Dish receiver",center,center+rot@Vector((0,0,.95)),.12,.12,bronze)
for name,fn in [("lab",lab),("library",library),("arena",arena),("education",education),("contact",contact)]:fn();flush(name)
# Original sculpted palm with tapered curved trunk and individually modelled leaf blades.
def palm():
    n=14;levels=15;v=[]
    for j in range(levels+1):
        t=j/levels;z=t*2.82;cx=.31*t*t;cy=.15*sin(t*pi*.6);r=.16-.09*t
        for i in range(n):
            a=i*2*pi/n;v.append((cx+r*cos(a),cy+r*sin(a),z))
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(levels) for i in range(n)]
    mesh("Bent tapered trunk",v,faces,bark,True)
    for i in range(10):
        a=i*2.4;length=1.55+random.random()*.45;tipz=2.53+random.random()*.8
        v=[];f=[]
        for j in range(13):
            t=j/12;r=length*t;z=2.8+sin(t*pi)*.71+(tipz-2.8)*t;width=.25*sin(pi*t)**.7
            for k in (-1,0,1):
                v.append((.31+r*cos(a)+k*width*sin(a),.15+r*sin(a)-k*width*cos(a),z-abs(k)*width*.33))
        for j in range(12):
            for k in range(2):f.append((j*3+k,j*3+k+1,(j+1)*3+k+1,(j+1)*3+k))
        o=mesh("Palm curved frond",v,f,leafm[i%4],True);mod=o.modifiers.new("Leaf thickness","SOLIDIFY");mod.thickness=.017
        for j in range(3,11):
            t=j/12;r=length*t;z=2.8+sin(t*pi)*.71+(tipz-2.8)*t;width=.28*sin(pi*t)**.7
            for k in (-1,1):
                a0=(.31+r*cos(a),.15+r*sin(a),z);a1=(.31+(r+.15)*cos(a)+k*width*sin(a),.15+(r+.15)*sin(a)-k*width*cos(a),z-.12)
                beam("Frond vein",a0,a1,.015,.01,leafm[(i+1)%4],.003)
    for i in range(3):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.16,location=(.31+.12*cos(i*2.1),.15+.12*sin(i*2.1),2.68));finish(bpy.context.object,bark,True)
palm();flush("palm")
# Sculpted rock cluster, real irregular topology.
for i in range(5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=((i-2)*.58,random.uniform(-.35,.35),.22+random.random()*.32));o=bpy.context.object;finish(o,rockm[i%4])
    for vert in o.data.vertices:
        v=vert.co;f=random.uniform(.81,1.18);v.x*=f*.68;v.y*=f*.60;v.z*=f*.49
    o.rotation_euler.z=random.random()*6.28
flush("rocks")
# Arena centerpiece: a sculpted orbital machine, multiple machined rings and cut facets.
cyl("Machine plinth",(0,0,.22),1.75,.43,steel,64,1.61);torus("Plinth illuminated ring",(0,0,.45),1.49,.05,cyan);cyl("Column",(0,0,.76),.68,.65,violet,48,.5)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1.05,location=(0,0,2.05));finish(bpy.context.object,violet,True)
for i in range(3):
    torus("Orbital gyroscope",(0,0,2.05),1.4+i*.12,.065,[bronze,cyan,ivory][i],(pi/2+i*.43,.5+i*.67,i*.4))
for i in range(8):
    a=i*pi/4;beam("Reactor supporting strut",(.8*cos(a),.8*sin(a),.47),(1.01*cos(a),1.01*sin(a),.93),.10,.1,bronze)
flush("reactor")
# Exhibit station with curved sculpted workstation, integrated keyboard, light grooves
# and a recessed monitor aperture. Display artwork remains interactive HTML-generated texture.
def console():
    slab("Workstation platform",3.2,1.95,.26,0,.19,steel)
    polyprism("Tapered pedestal",[(-1.25,-.53),(1.25,-.53),(1.35,.59),(-1.35,.59)],.19,.97,teal,.16)
    slab("Porcelain desk",3.04,1.68,.27,1.0,1.16,ivory)
    cube("Recessed keyboard",(0,-.44,1.19),(1.2,.45,.07),steel,.07)
    for i in range(4):
        for j in range(12):cube("Key switch",(-.50+j*.09,-.60+i*.09,1.24),(.074,.068,.026),ivory,.009)
    cube("Trackpad",(.89,-.42,1.215),(.36,.32,.025),glass,.025)
    for x in (-.76,.76):
        beam("Monitor support",(x,.29,1.16),(x,.3,1.70),.11,.12,steel,.04)
    cube("Cinema screen housing",(0,.30,2.48),(2.76,.20,1.98),steel,.12)
    cube("Screen surround",(0,.20,2.48),(2.65,.07,1.90),black,.06)
    cube("Screen accent stripe",(0,.15,1.50),(2.25,.045,.045),cyan,.016)
    for x in (-1.23,1.23):
        cube("Inlaid side illumination",(x,-.59,.65),(.06,.035,.52),light,.018)
console();flush('console')
# Octagonal skills display pedestal, tapered central column and layered rings.
def pedestal():
    cyl("Octagonal footing",(0,0,.16),1.34,.31,steel,8,1.25);cyl("Raised inset",(0,0,.38),1.08,.16,violet,48,.99)
    torus("Pedestal light band",(0,0,.46),.99,.045,cyan)
    cyl("Central tapered column",(0,0,.71),.75,.48,steel,12,.58)
    for i in range(8):
        a=i*pi/4;beam("Sloped support rib",(.97*cos(a),.97*sin(a),.43),(.56*cos(a),.56*sin(a),.91),.105,.12,bronze,.025)
    cyl("Floating platform",(0,0,1.01),.76,.17,violet,48,.68);torus("Platform rim",(0,0,1.09),.65,.045,light)
pedestal();flush('pedestal')

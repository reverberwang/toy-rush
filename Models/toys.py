"""Build editable toy cars. Pass model names after -- to rebuild just those cars. Local nose -X, vertical Z. Use export.py for FBX."""
import bpy as b, bmesh, sys
from pathlib import Path
from math import tau,cos,sin,pi
from mathutils import Vector
D=Path(__file__).parent
colours={'POGO':0x075cec,'BASH':0xd9e3f5,'THUMP':0xffb000,'SPARK':0xff3434,'ATLAS':0x0ac794,'VOLT':0x994aff}
hot='Tangerine'; aqua='Ice blue'
paint='Lacquer'; black='Black composite'; steel='Forged metal'; white='Porcelain'
glass='Smoked glazing'; red='Brake light'; lamp='Daylight'; gold='Citrus'; tire='Tyre compound'
def make(name,verts,faces,m,r=0,parent=None):
    data=b.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    bm=bmesh.new();bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(data);bm.free();data.update()
    obj=b.data.objects.new(name,data)
    scene.collection.objects.link(obj);obj.data.materials.append(mats[m])
    if parent:obj.parent=parent
    if r:
        mod=obj.modifiers.new('Moulded edge','BEVEL');mod.width=r;mod.segments=2
        mod.harden_normals=True
        obj.modifiers.new('Panel normals','WEIGHTED_NORMAL')
    return obj
def loft(name,rings,m,r=0,parent=None):
    n=len(rings[0]);k=(len(rings)-1)*n
    faces=[list(range(n)),list(range(k,k+n))]
    for i in range(0,k,n):
        for j in range(n):
            a=i+j;c=i+(j+1)%n;faces.append([a,c,c+n,a+n])
    return make(name,sum(rings,[]),faces,m,r,parent)
def box(name,x,y,z,w,d,h,m,r=0,tilt=0,parent=None):
    o=loft(name,[[(X*w/2,Y*d/2,Z*h/2) for X,Y in ((-1,-1),(1,-1),(1,1),(-1,1))] for Z in (-1,1)],m,r,parent)
    o.location=(x,y,z);o.rotation_euler.y=tilt
    return o
def barrel(name,x,y,z,r,d,m,n=28,parent=None,along=False):
    rings=[]
    for h in [-d/2,d/2]:
        rings.append([(h,r*cos(i*tau/n),r*sin(i*tau/n)) if along else (r*cos(i*tau/n),h,r*sin(i*tau/n)) for i in range(n)])
    o=loft(name,rings,m,.008,parent);o.location=(x,y,z)
def shell(name,seq,m,r=.025):
    return loft(name,[[(x,-w,l),(x,w,l),(x,u,h),(x,-u,h)] for x,l,h,w,u in seq],m,r)
def empty(name,p):
    o=b.data.objects.new(name,None);scene.collection.objects.link(o);o.location=p;o.empty_display_size=.14;return o
def wheel(x,y,r,label):
    s=1 if y>0 else -1
    hub=empty('Carrier_'+label,(x,y,r));rot=empty('Wheel_'+label,(0,0,0));rot.parent=hub
    depth=.36 if truck else .293
    face=s*depth*.5
    barrel('Axle',0,-face,0,.135,.12,steel,20,hub)
    barrel('Rubber',0,0,0,r,depth,tire,36,rot)
    rim={'POGO':white,'BASH':hot,'THUMP':aqua,'SPARK':white}.get(model,steel)
    spoke={'BASH':steel,'THUMP':black,'VOLT':paint,'ATLAS':gold}.get(model,white)
    count={'POGO':5,'BASH':6,'THUMP':5,'ATLAS':6}.get(model,8)
    barrel('Rim lip',0,face,0,r*.77,.03,rim,32,rot)
    barrel('Recess',0,face*1.08,0,r*.65,.04,black,30,rot)
    for j in range(count):
        a=tau*j/count
        box('Forged spoke',.38*r*cos(a),face*1.21,.38*r*sin(a),.54*r,.048,(.253 if count==5 else .136)*r,spoke,.009,-a+.16,rot)
    barrel('Lock',0,face*1.31,0,r*.22,.056,steel,16,rot)
    barrel('Nut',0,face*1.47,0,r*.14,.055,aqua if model=='THUMP' else hot if model=='BASH' else gold,6,rot)
    if truck:
        for j in range(22):
            a=tau*j/22
            box('Tread',r*cos(a),0,r*sin(a),.044,depth+.03,.092,tire,.007,-a,rot)
    for i in range(10):
        a=-.1+i*(pi+.2)/10; q=a+(pi+.2)/10
        pts=[[(x+R*cos(t),side,r+R*sin(t)) for R,t in [(r+.025,a),(r+.104,a),(r+.104,q),(r+.025,q)]] for side in (s*(width-.135),s*(width+.047))]
        loft('Flare',pts,paint if sport or model=='POGO' else black,.004)
def pillars(start,finish,side,colour):
    rings=[]
    for x,w,z in (start,finish):
        rings.append([(x+dx,side*w+dy,z) for dx,dy in ((-.061,-.041),(.061,-.041),(.061,.041),(-.061,.041))])
    loft('Screen rim',rings,colour,.014)

def baseplate(axle,w,r,bottom,trim):
    box('Floor',0,0,bottom,axle*2+.7,1.57,.155,black,.047)
    for s in (-1,1):
        wheel(-axle,s*(w-.048),r,'FL' if s==1 else 'FR')
        wheel( axle,s*(w-.048),r,'RL' if s==1 else 'RR')
        box('Running board',0,s*w,bottom+.041,(axle-r-.079)*2,.112,.137,black,.028)
        box('Highlight',0,s*(w+.046),bottom+.086,(axle-r-.089)*2,.038,.046,trim,.009)

def build_pogo():
    # A short bobtail with a raised single seat canopy and a candy stripe.
    baseplate(1.205,.93,.364,.206,white)
    shell('Bouncy shell',[
        (-1.99,.287,.732,.747,.702),(-1.78,.212,.875,.894,.842),
        (-1.3,.207,.928,.941,.879),(-.79,.206,.93,.931,.891),
        (.57,.219,.928,.929,.887),(1.25,.207,.999,.937,.884),
        (1.74,.245,.985,.873,.837),(1.93,.353,.858,.756,.739)],paint,.083)
    shell('Bubble glass',[
        (-1.016,.84,.935,.735,.704),(-.46,.863,1.405,.828,.669),
        (-.204,.879,1.507,.839,.649),(.448,.9,1.496,.835,.647),
        (.819,.926,1.351,.814,.658),(1.311,.93,.995,.752,.661)],glass,.057)
    shell('Roof cap',[(-.397,1.412,1.47,.676,.632),(-.189,1.48,1.551,.69,.633),
                      (.47,1.467,1.55,.684,.635),(.756,1.368,1.434,.681,.646)],white,.029)
    # A raised stripe follows the slope of the nose.
    for y,span,col in [(0,.29,white),(-.211,.053,gold),(.211,.053,gold)]:
        path=[(-2.004,.518),(-2.004,.733),(-1.781,.891),(-1.29,.938),(-.942,.939)]
        loft('Nose stripe',[[(x+dx,y+dy,z+dz) for dx,dy,dz in [(0,-span/2,0),(0,span/2,0),(.022,span/2,-.027),(.022,-span/2,-.027)]] for x,z in path],col)
    for s in (-1,1):
        pillars((-.998,.766,.876),(-.397,.659,1.438),s,paint)
        pillars((1.261,.772,.962),(.706,.681,1.387),s,paint)
        box('Mirror bracket',-.525,s*.891,1.024,.11,.224,.053,black,.014)
        box('Mirror',-.526,s*1.017,1.077,.176,.188,.121,gold,.046)
        # Big round lamps, without emblems or a marque-specific grille.
        barrel('Lamp bezel',-1.943,s*.547,.661,.191,.152,black,18,along=True)
        barrel('Lamp glass',-2.035,s*.547,.661,.146,.056,lamp,18,along=True)
        barrel('Button',-.153,s*.931,.595,.225,.054,white,24)
        for j in [-1,1]:
            box('Spring arrow',-.151+j*.064,s*.967,.612,.187,.032,.068,paint,.014,j*.69)
        box('Skid cap',-1.922,s*.71,.322,.261,.275,.113,white,.036)
        box('Tail fin',1.608,s*.697,1.062,.243,.129,.191,paint,.034)
        box('Tail light',1.907,s*.538,.731,.101,.335,.156,black,.042)
        box('Brake bar',1.967,s*.538,.731,.034,.27,.092,red,.016)
        barrel('Exhaust',1.914,.521*s,.365,.108,.217,steel,12,along=True)
        barrel('Bore',2.026,.521*s,.365,.081,.027,black,12,along=True)
    box('Smile',-1.991,0,.425,.089,.961,.196,black,.042)
    box('Lower lip',-2.023,0,.304,.14,1.192,.064,gold,.02)
    box('Kick tail',1.69,0,1.166,.326,1.797,.106,gold,.044,-.117)
    box('Rear bumper',1.886,0,.373,.186,1.564,.216,black,.05)
    for y,span,col in [(0,.29,white),(-.211,.053,gold),(.211,.053,gold)]:
        path=[(1.317,1.007),(1.744,.996),(1.946,.866),(1.946,.47)]
        loft('Tail stripe',[[(x+dx,y+dy,z+dz) for dx,dy,dz in [(0,-span/2,0),(0,span/2,0),(-.022,span/2,-.027),(-.022,-span/2,-.027)]] for x,z in path],col)

def build_bash():
    # Heavy bumper, blunt cab and paired rectangular thruster housings.
    baseplate(1.326,1.002,.404,.247,hot)
    shell('Armour',[
        (-2.116,.33,.959,.89,.855),(-1.895,.248,1.021,.971,.942),
        (-1.34,.244,1.024,1.002,.966),(.74,.249,1.053,.997,.966),
        (1.44,.251,1.087,1.004,.963),(2.007,.298,1.01,.918,.901)],paint,.043)
    shell('Armoured glass',[(-.948,.971,1.041,.866,.834),(-.476,.984,1.603,.878,.747),
                             (.499,1.002,1.614,.871,.748),(.936,1.04,1.105,.863,.802)],glass,.031)
    box('Visor',.004,0,1.632,1.122,1.568,.107,black,.042)
    box('Cab stripe',0,0,1.691,1.024,.306,.023,hot,.008)
    box('Armoured bonnet',-1.469,0,1.037,1.045,.875,.073,black,.028)
    box('Blower',-1.405,0,1.139,.533,.742,.174,steel,.029)
    box('Intake',-1.681,0,1.15,.032,.637,.11,black,.008)
    for j in (-1,0,1):box('Heat vane',-1.704,j*.173,1.149,.015,.062,.092,hot,.004)
    box('Bumper',-2.107,0,.486,.272,1.988,.331,black,.052)
    box('Armour beam',-2.243,0,.464,.121,1.846,.152,steel,.028)
    box('Lamp band',-2.117,0,.786,.119,1.69,.273,black,.035)
    box('Tail',1.997,0,.627,.22,1.864,.662,black,.049)
    box('Rear light',2.118,0,.901,.047,1.638,.082,red,.019)
    for j in range(4):
        box('Engine rib',1.166+j*.19,0,1.101,.109,1.218,.097,steel,.018)
    for s in (-1,1):
        pillars((-.925,.839,1.026),(-.464,.755,1.628),s,paint)
        pillars((.919,.843,1.057),(.466,.762,1.617),s,paint)
        box('Cab guard',.46,.816*s,1.334,.221,.141,.58,paint,.024).rotation_euler.x=s*.194
        box('Mirror',-.536,1.038*s,1.178,.24,.241,.16,hot,.025)
        box('Mirror link',-.528,.942*s,1.106,.12,.222,.076,black,.012)
        box('Bumper brace',-2.278,s*.481,.519,.14,.189,.446,hot,.025,-.148)
        for j in range(2):box('Beam',-2.191,s*.598,.736+.106*j,.042,.4,.062,lamp,.012)
        box('Panel',0,s*.993,.669,1.388,.067,.431,black,.026)
        for j in range(3):
            for k in (-1,1):
                box('Thrust arrow',-.387+.367*j,s*1.032,.671+k*.081,.239,.023,.093,hot if j<2 else white,.011,-k*.785)
        box('Tail guard',1.463,.824*s,1.146,.892,.21,.229,paint,.036)
        box('Thruster shroud',2.103,s*.524,.58,.221,.624,.388,steel,.045)
        box('Heat shield',2.223,s*.524,.58,.042,.536,.312,hot,.02)
        box('Exhaust slot',2.252,s*.524,.58,.032,.413,.2,black,.011)
        box('Glow',2.272,s*.524,.58,.025,.302,.057,gold,.011)

def build_thump():
    # One continuous visor, side speakers and a graphic equalizer across the tail.
    baseplate(1.329,.995,.359,.177,aqua)
    shell('Bass deck',[(-2.117,.246,.626,.841,.821),(-1.853,.187,.824,.963,.949),
                       (-1.36,.177,.925,.996,.933),(-.794,.177,.89,.984,.932),
                       (.47,.177,.886,.986,.928),(1.35,.186,1.02,.998,.966),
                       (1.8,.206,1.074,.951,.936),(2.074,.247,.941,.866,.877)],paint,.052)
    shell('Wraparound canopy',[(-1.33,.817,.924,.794,.726),(-.567,.833,1.316,.853,.695),
                             (-.146,.829,1.404,.858,.685),(.395,.852,1.37,.853,.696),
                             (.975,.886,1.033,.834,.72),(1.146,.946,.994,.781,.714)],glass,.046)
    box('Band',-2.12,0,.518,.1,1.734,.209,black,.034)
    box('Spectrum',-2.181,0,.531,.029,1.545,.064,aqua,.013)
    box('Air inlet',-2.112,0,.32,.093,1.113,.153,black,.027)
    box('Tray',-2.063,0,.203,.314,1.878,.096,black,.025)
    box('Tray trim',-2.224,0,.205,.036,1.76,.043,aqua,.009)
    for s in (-1,1):
        pillars((1.23,.764,.957),(.37,.689,1.343),s,paint)
        box('Mirror',-.602,s*1.004,.972,.21,.255,.115,black,.032)
        box('Mirror flash',-.706,s*1.004,.968,.027,.149,.047,aqua,.008)
        box('Eye',-2.183,s*.657,.519,.037,.258,.121,lamp,.012)
        box('Headphone',.51,s*.967,.628,.436,.104,.52,black,.048)
        barrel('Speaker rim',.46,s*1.03,.628,.229,.058,aqua,16)
        barrel('Speaker cone',.46,s*1.069,.628,.176,.054,black,16)
        barrel('Speaker core',.46,s*1.1,.628,.091,.039,steel,12)
        for j,h in enumerate([.093,.212,.319,.195,.11]):
            box('Wave',-.642+j*.171,s*.988,.58,.086,.06,h,black,.014)
        box('Fin',1.676,s*.864,1.132,.67,.119,.201,black,.022,-.131)
        box('Light surround',2.034,s*.664,.743,.146,.396,.212,black,.022)
        box('Tail blade',2.115,s*.664,.743,.064,.348,.124,red,.019)
        box('Exhaust',2.084,s*.596,.332,.176,.363,.134,steel,.023)
        box('Outlet',2.181,s*.596,.332,.049,.266,.086,black,.013)
    box('Tail grille',2.084,0,.694,.093,.942,.352,black,.035)
    for j,h in enumerate([.083,.141,.254,.127,.207,.119,.261,.154,.088]):
        box('Equalizer',2.138, (j-4)*.091,.696,.026,.044,h,aqua,.007)
    box('Tail lip',1.897,0,1.165,.331,1.894,.094,paint,.024,-.161)
    box('Bass line',2.061,0,1.171,.031,1.755,.044,black,.011)
    for j in range(4):box('Vent',1.247+.142*j,0,1.018+j*.018,.083,1.173,.078,black,.012)

def build(name):
    global mats,scene,truck,rally,sport,width,model
    model=name
    b.ops.wm.read_factory_settings(use_empty=True);scene=b.context.scene
    truck=name=='ATLAS';sport=name=='VOLT';rally=name=='SPARK'
    mats={}
    for key,value in {paint:colours[name],hot:0xff5922,aqua:0x47eeff,black:0x14172c,glass:0x163254,steel:0x55627b,white:0xfffcf2,red:0xff1930,lamp:0xb7fcff,gold:0xffbb16,tire:0x201c29}.items():
        mat=mats[key]=b.data.materials.new(key)
        mat.diffuse_color=(*[((value>>s&255)/255)**2.2 for s in [16,8,0]],1)
        mat.metallic=.23;mat.roughness=.33
    if name=='POGO':
        width=.93;build_pogo()
    elif name=='BASH':
        width=1.002;build_bash()
    elif name=='THUMP':
        width=.995;build_thump()
    else:
        build_sport_family()
    # Save a material-colour inspection view with the front of the car visible.
    for area in b.context.screen.areas:
        if area.type!='VIEW_3D':continue
        space=area.spaces.active
        space.shading.color_type='MATERIAL'
        space.shading.studio_light='paint.sl'
        space.overlay.show_extras=False
        space.region_3d.view_rotation=Vector((5.7,4.2,-2.9)).to_track_quat('-Z','Y')
        space.region_3d.view_location=(0,0,.78)
        space.region_3d.view_distance=6.7
    b.context.preferences.filepaths.save_version=0
    b.ops.wm.save_as_mainfile(filepath=str(D/(name+'.blend')),compress=True)

def build_sport_family():
    global width
    if truck: length,width,R,base,axle,top=2.38,1.02,.487,.47,1.48,1.22
    elif sport:length,width,R,base,axle,top=2.32,1.00,.358,.147,1.42,.791
    else:length,width,R,base,axle,top=1.96,.892,.34,.205,1.2,.966
    L=length;W=width;H=top
    box('Floor',0,0,base,.8*L*2,1.52,.19,black,.054)
    shell('Coachwork',[(-L,base+.05,H-(.31 if sport else .094),W*.81,W*.84),(-L+.32,base,H-(.2 if sport else 0),W*.958,W*.938),(-axle,base,H,W*.98,W*.96),(.28,base,H,W*.991,W*.954),(axle,base,H,W*.978,W*.96),(L-.21,base,H,W*.956,W*.94),(L,base+.09,H-.061,W*.89,W*.881)],paint,.058)
    # Each car has a different screen rake, beltline, roof, pillars and rear overhang.
    a,bx,c,d,h= (-1.02,-.55,.43,.61,1.956) if truck else (-1.24,-.34,.45,1.61,1.186) if sport else (-1.04,-.39,1.04,1.52,1.543)
    shell('Glasshouse',[(a,H-.07,H+.02,.87*W,.87*W),(bx,H-.035,h,.9*W,.727*W),(c,H-.04,h,.88*W,.725*W),(d,H-.08,H+.02,.86*W,.86*W)],glass,.034)
    box('Roof',(bx+c)/2,0,h,c-bx+.11,W*1.5,.079,white if rally else paint,.038)
    for s in [-1,1]:
        wheel(-axle,s*(W-.048),R,'FL' if s==1 else 'FR')
        wheel(axle,s*(W-.048),R,'RL' if s==1 else 'RR')
        for start,end in [(a,bx),(d,c)]:
            loft('Pillar',[[(x+dx,y*s+dy,z) for dx,dy in [(-.063,-.045),(.063,-.045),(.063,.045),(-.063,.045)]] for x,y,z in [(start,.875*W,H),(end,.722*W,h+.02)]],paint,.017)
        if not sport:box('B pillar',.24,s*W*.823,(h+H)/2,.11,.091,h-H,black,.016).rotation_euler.x=s*.26
        box('Mirror stalk',bx,s*(W-.02),H+.065,.12,.28,.061,black,.016)
        box('Mirror cap',bx,s*(W+.11),H+.12,.19,.216,.114,gold if not sport else paint,.045)
        box('Rocker',0,s*W,base+.022,2*(axle-R-.07),.116,.127,black,.022)
        box('Side flash',0,s*(W+.003),base+.134,2*(axle-R-.06),.026,.056,white if rally else gold,.009)
        box('Latch',.213,s*(W-.018),H-.13,.192,.054,.046,black,.012)
        if rally:
            box('Competition panel',-.12,s*W,.638,.613,.047,.438,white,.035)
            for j in [-1,1]:box('Eleven',-.119+j*.084,s*(W+.026),.638,.079,.021,.329,black,.004,.192)
            box('Mud flap',axle+.363,s*(W-.071),.24,.049,.264,.396,red,.013)
        if sport:
            box('Side intake',.61,s*(W-.012),.502,.46,.079,.324,black,.024,-.31)
            for j in range(3):box('Fin',.49+j*.11,s*(W+.029),.512,.039,.042,.275,steel,.006,-.31)
        if truck:
            box('Step',0,s*(W+.057),.414,1.8,.21,.095,steel,.032)
            box('Bed rail',1.42,s*.89,H+.11,1.77,.147,.24,paint,.036)
            box('Roll cage',1.01,s*.785,H+.375,.12,.11,.879,black,.04,.79)
            box('Cab stripe',0,s*(W-.013),.87,1.62,.08,.129,black,.02)
            for j in range(3):box('Chevron',-.54+j*.21,s*(W+.04),.87,.106,.036,.14,gold,.006,.38)
    front=H-(.31 if sport else .094)
    box('Air dam',-L-.033,0,base+.194,.091,W*1.51,.278 if truck else .199,black,.041)
    box('Splitter',-L+.057,0,base+.014,.363,1.81*W,.089,black,.026)
    box('Splitter lip',-L-.125,0,base+.033,.046,1.66*W,.022,gold if not rally else white,.006)
    box('Grille',-L-.033,0,front-.126,.103,.877*W,.231 if truck else .13,black,.026)
    for j in range(-3,4):box('Grille ribs',-L-.088,j*.104,front-.13,.021,.036,.18 if truck else .09,steel,.004)
    box('Rear valance',L-.049,0,base+.169,.221,W*1.72,.322,black,.032)
    box('Tail trim',L,0,H-.198,.106,W*1.72,.191,black,.032)
    box('Plate',L+.085,0,base+.202,.04,.409,.122,gold,.01)
    for s in [-1,1]:
        box('Lamp surround',-L,s*W*.667,front-.11,.16,.387,.195 if not sport else .114,black,.03)
        box('Daylight',-L-.084,s*W*.667,front-.094,.022,.314,.102 if not sport else .048,lamp,.009)
        box('Indicator',-L-.08,s*W*.813,front-.139,.025,.05,.069,gold,.009)
        box('Brake lamp',L+.062,s*W*.605,H-.192,.035,.418,.106,red,.017)
        box('Brake filament',L+.083,s*W*.605,H-.182,.02,.314,.023,white,.004)
        barrel('Tail pipe',L+.082,s*.59,base+.118,.095,.126,steel,16,along=True)
        barrel('Bore',L+.15,s*.59,base+.118,.072,.012,black,16,along=True)
    if rally:
        for j in [-3,-1,1,3]:
            barrel('Spotlight',-L-.142,j*.132,.645,.127,.124,black,20,along=True)
            barrel('Lens',-L-.208,j*.132,.645,.102,.052,gold,20,along=True)
        box('Bonnet intake',-1.411,0,H+.04,.39,.61,.115,white,.03)
        box('Scoop',-1.615,0,H+.054,.019,.54,.061,black,.005)
        box('Roof spoiler',1.19,0,1.589,.298,1.62,.078,black,.027,-.08)
    if truck:
        box('Cargo liner',1.47,0,H+.031,1.66,1.65,.08,black,.02)
        box('Tailgate',L-.126,0,H+.083,.139,1.79,.305,paint,.033)
        box('Light bar',-.391,0,h+.138,.168,1.447,.225,black,.041)
        for j in range(6):box('Floodlight',-.48,(j-2.5)*.23,h+.138,.051,.183,.107,gold,.017)
        box('Skid plate',-L-.122,0,.527,.17,1.989,.164,steel,.036)
        for s in [-1,1]:box('Tow hook',-L-.247,s*.483,.534,.14,.124,.097,gold,.025)
    if sport:
        for s in [-1,1]:
            box('Wing stay',1.898,s*.565,.919,.117,.058,.418,black,.012,.33)
            box('End plate',1.983,s*1.015,1.136,.412,.058,.203,paint,.012)
            box('Hood blade',-1.543,s*.63,.753,.776,.105,.04,lamp,.012,-.175)
        box('Race wing',1.997,0,1.139,.36,2.027,.084,black,.023,.11)
        box('Lip',2.172,0,1.143,.036,2.02,.079,gold,.011)
        for j in range(4):box('Louvre',1.65+j*.117,0,H+.022,.074,1.29,.051,black,.012)
        for j in range(5):box('Diffuser',L,(j-2)*.17,.176,.237,.04,.157,steel,.007)

requested=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for car in requested or colours:build(car)
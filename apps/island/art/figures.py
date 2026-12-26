"""Original toy models for the local game. Run in a fresh Blender background process.
Camera looks down slightly from -Y. Each actor shares a 12-frame articulated walk cycle.
"""
import bpy, sys, math
from math import sin,cos,pi,radians
from mathutils import Vector
from pathlib import Path
from functools import lru_cache

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
folder=Path(__file__).resolve().parents[1]/'render'
folder.mkdir(exist_ok=True)
scene=bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
if 'cpu' not in args:
    prefs=bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='OPTIX'
    devices=prefs.get_devices_for_type('OPTIX')
    for d in devices: d.use=d.type=='OPTIX'
    if any(d.use for d in devices): scene.cycles.device='GPU'
scene.cycles.samples=56
scene.cycles.max_bounces=3
scene.cycles.use_denoising=False
scene.cycles.use_adaptive_sampling=False
scene.render.use_persistent_data=True
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.compression=12
scene.render.resolution_percentage=100
scene.render.fps=20
scene.view_settings.view_transform='Standard'
scene.view_settings.exposure=-.47
scene.world=bpy.data.worlds.new('Warm reflected light')
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.79,.84,1,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.65
def make(name,data=None,parent=None,pos=(0,0,0),rot=(0,0,0)):
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.parent=parent
    ob.location=pos
    ob.rotation_euler=rot
    return ob
def aim(obj,at):
    obj.rotation_euler=(Vector(at)-obj.location).to_track_quat('-Z','Y').to_euler()
cam=make('Camera',bpy.data.cameras.new('Portrait'),pos=(0,-14,4.65))
aim(cam,(0,0,1.56))
cam.data.type='ORTHO'
cam.data.ortho_scale=3.76
scene.camera=cam
for name,pos,power,width,col in [
    ('Key',(-4,-6,8),640,4.6,(1,.87,.72)),
    ('Soft fill',(5,-4,4.8),240,4,(.77,.91,1)),
    ('Rim',(3,3,6),760,3.4,(1,.84,.58)),
    ('Back',(-5,1,3),240,3,(.66,.88,1))]:
    light=make(name,bpy.data.lights.new(name,'AREA'),pos=pos)
    light.data.shape='DISK';light.data.energy=power;light.data.size=width;light.data.color=col
    aim(light,(0,0,1.5))

@lru_cache(None)
def rgb(code):
    return tuple(((int(code[k:k+2],16)/255+.055)/1.055)**2.4 for k in (0,2,4))+(1.,)
@lru_cache(None)
def mat(code):
    m=bpy.data.materials.new(code)
    m.use_nodes=True
    n=m.node_tree.nodes
    bs=n.get('Principled BSDF')
    base=code[1:] if code[0]=='!' else code
    if base=='paint':
        a=n.new('ShaderNodeVertexColor');a.layer_name='Pigment'
        m.node_tree.links.new(a.outputs[0],bs.inputs['Base Color'])
    else: bs.inputs['Base Color'].default_value=rgb(base)
    glossy=code.startswith('!')
    bs.inputs['Roughness'].default_value=.27 if glossy else .49
    bs.inputs['Specular IOR Level'].default_value=.14 if not glossy else .28
    return m
ink='!281620';milk='FFF2DF';gold='!FFAC12';pink='FF8080'
fur=['FF9133','2364CE','FFF9ED','FFF2EC']
dress=['E93727','1655C3','00A568','A459ED']
trim=['FF5336','59C8FF','39E592','E58DF9']
dark='222032'
def pattern(face,x,y,z):
    i=int(face[-1])
    if 'coat' in face:
        if y<0 and (x/.68)**2+((z+.14)/.83)**2<1: return milk
        return [fur[0],fur[1],milk,'BC7AFF'][i]
    if i==0:
        if y<0 and z<(-.15-.37*abs(x)+.16*math.exp(-12*x*x)):return milk
        if y<0 and z>.28:
            for j in (-1,0,1):
                if ((x-.29*j+.12*j*z)/.085)**2+((z-.81)/(.44-.11*abs(j)))**2<1:return 'BC4F1B'
        if abs(x)>.73 and (abs(z-.035)<.041 or abs(z+.12)<.046): return 'D45A1F'
    if i==1 and y<0:
        if ((abs(x)-.32)/.50)**2+((z+.05)/.74)**2<1 or (x/.87)**2+((z+.38)/.59)**2<1:return milk
    if i==2 and y<0:
        dx=abs(x)-.435;dz=z+.025
        if ((dx*.90+dz*.43)/.255)**2+((dz*.90-dx*.43)/.365)**2<1:return dark
    return fur[i]

@lru_cache(None)
def shell(code,power=1.0):
    paint=code.startswith(('head','coat'))
    nx,nz=(288,192) if paint else (32,24)
    verts=[];faces=[];colors=[]
    def curve(v):return math.copysign(abs(v)**power,v)
    for j in range(nz+1):
        lat=(j/nz-.5)*pi
        for k in range(nx):
            t=2*pi*k/nx
            x,y,z=sin(t)*cos(lat),-cos(t)*cos(lat),sin(lat)
            pt=(curve(x),curve(y),curve(z))
            verts.append(pt)
            if paint:colors.extend(rgb(pattern(code,*pt)))
            if j:
                a=(j-1)*nx+k;b=(j-1)*nx+(k+1)%nx
                faces.append((a,b,b+nx,a+nx))
    data=bpy.data.meshes.new(code)
    data.from_pydata(verts,[],faces)
    if paint:
        attr=data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        attr.data.foreach_set('color',colors)
    data.materials.append(mat('paint' if paint else code))
    data.polygons.foreach_set('use_smooth',[True]*len(faces))
    data.update()
    return data
def orb(parent,pos,r,code,rot=(0,0,0),power=1):
    ob=make(code,shell(code,power),parent,pos,rot)
    ob.scale=r if isinstance(r,tuple) else (r,r,r)
    return ob
def line(parent,points,w,color):
    data=bpy.data.curves.new('Stitch','CURVE')
    data.dimensions='3D';data.resolution_u=6;data.bevel_depth=w;data.bevel_resolution=3;data.use_fill_caps=True
    spl=data.splines.new('BEZIER');spl.bezier_points.add(len(points)-1)
    for p,v in zip(spl.bezier_points,points):
        p.co=v;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    data.materials.append(mat(color))
    return make('Stitch',data,parent)
def ear(parent,side):
    for inner in [False,True]:
        w,h,y,d,color=(.19,.365,-.198,.124,'FF7E71') if inner else (.37,.68,0,.32,fur[0])
        obj=make('Ear',bpy.data.meshes.new('Ear'),parent,(side*.64,y,.49),(0,side*.24,0))
        obj.data.from_pydata([(x,depth,z) for depth in (-d/2,d/2) for x,z in ((-w,-.12),(w,-.12),(0,h))],
        [],[(0,1,2),(5,4,3),(0,3,4,1),(2,1,4,5),(2,5,3,0)])
        obj.data.materials.append(mat(color))
        mod=obj.modifiers.new('Rounded edges','BEVEL');mod.width=.067 if inner else .147;mod.segments=6
        mod=obj.modifiers.new('Soft toy','SUBSURF');mod.levels=1;mod.render_levels=1

def figure(i):
    root=make('Footprint')
    hips=make('Hips',parent=root,pos=(0,0,.73))
    body=make('Body',parent=hips)
    head=make('Head',parent=body,pos=(0,-.04,1.23))
    arms=[];legs=[];ears=[]
    orb(body,(0,.015,.12),(.575,.495,.61),'coat'+str(i))
    if i==3:
        orb(body,(0,0,-.055),(.62,.545,.36),dress[3])
        orb(body,(0,0,-.182),(.63,.545,.13),trim[3])
    if i==0:
        line(body,[(0,.3,-.16),(.53,.6,.03),(.75,.55,.29),(.7,.52,.5)],.106,fur[0])
        orb(body,(.7,.52,.5),.11,milk)
    elif i==3:orb(body,(0,.53,0),.184,milk)
    elif i==2:orb(body,(0,.46,-.08),.145,dark)
    for s in (-1,1):
        leg=make('Leg',parent=hips,pos=(s*.245,0,-.205))
        legs.append(leg)
        sock=[fur[0],gold,dark,fur[3]][i]
        orb(leg,(0,0,-.18),(.192,.18,.29),sock)
        shoe=[milk,gold,dark,dress[3]][i]
        orb(leg,(0,-.098,-.378),(.234,.32,.161),shoe,power=.84)
        if i not in [1,2]:orb(leg,(0,-.09,-.46),(.23,.314,.076),[dress[0],gold,dark,'782EB3'][i])
        arm=make('Shoulder',parent=body,pos=(s*.475,-.06,.38))
        arms.append(arm)
        paw=[milk,fur[1],dark,fur[3]][i]
        orb(arm,(0,0,-.265),(.158,.165,.365),[fur[0],fur[1],dark,dress[3]][i])
        orb(arm,(0,-.035,-.49),(.17,.172,.19),paw)
    orb(body,(0,-.015,.551),(.617,.573,.164),dress[i])
    orb(body,(0,-.042,.476),(.587,.55,.131),dress[i])
    if i!=1:
        orb(body,(.222,-.53,.28),(.134,.07,.3),dress[i],(.18,-.33,0),.82)
        orb(body,(.348,-.44,.26),(.13,.056,.236),trim[i],(.18,-.68,0),.8)
    else:
        for s in [-1,1]:line(body,[(s*.378,-.43,.5),(s*.235,-.5,.34),(0,-.533,.205)],.052,dress[i])
    orb(body,(.06 if i!=1 else 0,-.594,.405 if i!=1 else .209),(.122,.072,.122),gold)
    orb(head,(0,0,0),(.94,.805,.845),'head'+str(i),power=.923)
    for s in [-1,1]:
        if i==0: ear(head,s)
        if i==2: orb(head,(s*.656,.042,.564),(.36,.264,.352),dark)
        if i==3:
            hinge=make('Floppy ear',parent=head,pos=(s*.706,.021,.39))
            ears.append(hinge)
            orb(hinge,(0,.03,-.263),(.235,.22,.62),fur[3])
            orb(hinge,(0,-.138,-.33),(.129,.071,.446),'FF909B')
        ex=.389 if i!=2 else .416
        e=make('Eye',parent=head,pos=(s*ex,-.754,-.012),rot=(0,0,s*.31))
        orb(e,(0,0,0),(.135,.088,.168),ink)
        orb(e,(-.042,-.077,.065),.044,'FFFFFF')
        orb(e,(.047,-.069,-.053),.02,'FFFFFF')
        orb(head,(s*.599,-.598,-.227),(.112,.028,.062),pink,(.22,0,s*.63))
    if i==1:
        orb(head,(0,-.826,-.154),(.178,.152,.126),'!FF8118')
        orb(head,(0,-.869,-.121),(.202,.125,.09),gold)
        hat=make('Sailor cap',parent=head,pos=(0,0,.718),rot=(.04,.13,0))
        orb(hat,(0,0,.085),(.617,.578,.236),milk,power=.78)
        orb(hat,(0,0,-.009),(.592,.57,.119),'173C92',power=.75)
        orb(hat,(0,-.536,.102),(.122,.037,.126),gold)
        orb(hat,(0,-.573,.102),(.049,.014,.051),'FFEE97')
        for s in [-1,1]:orb(hat,(.59,.26,.03+s*.088),(.295,.12,.061),dress[1],(0,-s*.36,0))
    else:
        if i==0:
            for s in (-1,1):orb(head,(s*.108,-.77,-.172),(.196,.083,.109),milk)
        orb(head,(0,-.858,-.135),(.084,.052,.057),pink if i==3 else ink)
        orb(head,(0,-.789,-.276),(.106,.032,.077),'681E26')
        orb(head,(0,-.81,-.302),(.074,.015,.041),'FF7479')
        line(head,[(-.134,-.81,-.194),(0,-.826,-.223),(.134,-.81,-.194)],.016,'56172B')
    if i==2:
        for u in range(2):
            orb(head,(.31+u*.19,-.39,.764-u*.05),(.13,.069,.266),['79DA29','19AF45'][u],(.1,-.61+u*1.73,0))
    if i==3:
        for k in range(5):
            t=2*pi*k/5
            orb(head,(.589+.166*sin(t),-.539,.54+.166*cos(t)),(.131,.105,.169),dress[3],(0,t,0))
        orb(head,(.589,-.615,.54),.13,gold)
    return root,hips,body,head,arms,legs,ears

def pose(actor,row,col):
    root,hips,body,head,arms,legs,ears=actor
    phase=col*pi/6
    stride=cos(phase) if row else 0
    step=sin(phase) if row else 0
    root.rotation_euler.z=radians((col*30,64,0,-64,-147)[row])
    hips.location.z=.727-.076*stride**2
    hips.location.x=.038*step
    hips.rotation_euler.z=.15*stride
    body.rotation_euler=(-.005+.111*bool(row),-.073*step,-.29*stride)
    head.rotation_euler=(-.135-.09*bool(row)-.043*stride**2,.026*step,.075*stride)
    for n,s in enumerate([-1,1]):
        arms[n].rotation_euler=(-.155-s*.8*stride,-s*(.37+.103*step**2),0)
        legs[n].rotation_euler=(s*.677*stride,0,0)
        legs[n].location.z=-.205+.146*max(0,s*step)
        if ears:ears[n].rotation_euler=(.08*stride,-s*(.39+.19*stride**2),.06*step)

def shot(name,size):
    scene.render.resolution_x=scene.render.resolution_y=size
    scene.render.filepath=str(folder/name)
    bpy.ops.render.render(write_still=True)

if 'sheet' in args:
    # Native 3D rigs are rendered before shipping. No GPU or 3D library is required at play time.
    for i in range(4):
        if str(i) not in args and 'all' not in args:continue
        actor=figure(i)
        for frame in range(60):
            pose(actor,frame//12,frame%12)
            shot(f'{i}-{frame:02d}.png',200)
        for ob in list(actor[0].children_recursive)+[actor[0]]:
            bpy.data.objects.remove(ob,do_unlink=True)
else:
    models=[figure(i) for i in range(4)]
    for i,a in enumerate(models):
        a[0].location.x=(i-1.5)*3
        pose(a,0,0)
    scene.render.resolution_x=1360
    scene.render.resolution_y=420
    cam.data.ortho_scale=12.85
    scene.render.filepath=str(folder/'lineup.png')
    bpy.ops.render.render(write_still=True)
    for i,a in enumerate(models):pose(a,[1,4,2,3][i],0)
    scene.render.filepath=str(folder/'stride.png')
    bpy.ops.render.render(write_still=True)

"""Rebuild the original orthographic art with blender -b -t 4 -P tools/models.py"""
import bpy as b, math, mathutils, random, os, sys
from math import cos,sin,pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
S.render.engine="CYCLES"
S.cycles.samples=12
S.cycles.max_bounces=2
S.cycles.use_denoising=False
S.render.resolution_percentage=100
S.render.film_transparent=True
S.world=b.data.worlds.new("Sky")
S.world.use_nodes=True
S.world.node_tree.nodes.get('Background').inputs[0].default_value=(.48,.65,.95,1)
S.world.node_tree.nodes.get('Background').inputs[1].default_value=.84
S.view_settings.view_transform="AgX"
S.view_settings.look="AgX - Medium High Contrast"
b.ops.object.light_add(type='SUN',location=(-8,-5,9))
sun=b.context.object
sun.rotation_euler=Vector((7,3,-8)).to_track_quat('-Z','Y').to_euler()
sun.data.energy=5.5
sun.data.angle=.11
sun.data.color=(1,.79,.51)
b.ops.object.camera_add()
cam=b.context.object
S.camera=cam;cam.data.type="ORTHO"
palette={}
def mat(h):
 if h not in palette:
  m=b.data.materials.new(h);m.use_nodes=True;shader=m.node_tree.nodes.get('Principled BSDF')
  color=tuple((int(h[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
  shader.inputs['Base Color'].default_value=color
  shader.inputs['Roughness'].default_value=.69
  if len(h)>6:
   shader.inputs['Emission Color'].default_value=color
   shader.inputs['Emission Strength'].default_value=4
  palette[h]=m
 return h
black="17202a"; steel="475364"; rim="97a5a9"; ivory="ddd9bc"; sand="9f906e"; kh="606353";rubber="10141b"; orange="ee711d";sunny="ffbf36";teal="58fff5!";red="f52707!";light="ffee9b!";wood="77513a"
def part(points,faces,color):
 n=len(vs); vs.extend(points)
 fs.extend([tuple(i+n for i in f) for f in faces]); cs.extend([mat(color)]*len(faces))
def drum(x,y,z,r,h,color,n=12,top=None,angle=0):
 pts=[(x+(r if not j or top==None else top)*cos(i*2*pi/n+angle),y+(r if not j or top==None else top)*sin(i*2*pi/n+angle),z+h*j) for j in [0,1] for i in range(n)]
 part(pts,[list(reversed(range(n))),list(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],color)
def block(x,y,z,w,d,h,col,a=0):
 pts=[(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z+j*h) for j in [0,1] for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
 part(pts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],col)
def rod(p,q,r,col,n=8):
 a,b=Vector(p),Vector(q);v=(b-a).normalized()
 x=v.orthogonal().normalized()*r;y=x.cross(v)
 part([tuple(u+x*cos(i*2*pi/n)+y*sin(i*2*pi/n)) for u in [a,b] for i in range(n)], [list(range(n)), list(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],col)
def vent(x,y,z,w=.7):
 block(x,y,z,w,w,.16,black)
 for i in range(6):block(x-w*.4+i*w*.16,y,z+.16,w*.09,w*.91,.06,rim)
def crates(x,y,z=0):
 for a,d in [(-.36,0),(.36,0),(-.32,.68)]:
  block(x+a,y,z+d,.68,.78,.64,wood if d else kh)
  for s in [-1,1]:block(x+a+s*.2,y,z+d,.07,.8,.67,sand)
  block(x+a,y-.401,z+d+.22,.22,.02,.1,sunny)
def mast(x,y,z,h):
 drum(x,y,z,.16,h,black,8,.047)
 for i in range(4):drum(x,y,z+h*i/4,.14-.02*i,.15,orange)
 rod((x-.3,y,z+h*.72),(x+.3,y,z+h*.72),.04,rim)
 drum(x,y,z+h,.076,.12,red)
def base(r=2):
 drum(0,0,0,r,.28,black,8,r*.94,pi/8)
 drum(0,0,.28,r*.94,.18,rim,8,r*.9,pi/8)
 drum(0,0,.46,r*.89,.14,steel,8,r*.81,pi/8)
 for i in range(8):
  a=i*pi/4
  block(cos(a)*r*.78,sin(a)*r*.78,.5,.18,.5,.12,orange if i%2 else teal,a)
def hq():
 block(0,0,0,7.9,6.1,.4,black)
 block(0,0,.4,7.6,6,.22,steel)
 block(0,0,.62,6.6,5,1.9,kh)
 block(0,0,2.52,6.8,5.25,.25,rim)
 for i in [-1,1]:
  block(i*3.1,-.8,.4,1.4,4.2,2.1,steel)
  block(i*3.1,-.8,2.5,1.46,4.4,.28,sand)
  block(i*3.1,-1.7,2.79,1.48,.65,.04,orange)
  vent(i*3.1,0,2.78,.93)
  for j in range(5):block(i*3.78,j*.77-2.6,.38,.32,.28,2.14,black)
  block(i*3.1,-2.93,1.3,1.28,.08,.54,black)
  block(i*3.1,-3,1.55,1.1,.06,.12,light)
  for j in [-1,1]:
   block(i*2,j*2.59,.48,.5,.36,2.24,black)
   block(i*2,j*2.61,1.23,.54,.39,.68,orange)
 block(0,-2.82,.61,3.2,.7,1.86,black)
 for j in range(9):block(0,-3.18,.61+j*.16,2.7,.11,.12,steel)
 for i in range(4):block(0,-3.7-i*.23,0,3.5,.9,.61-i*.15,rim)
 block(0,-3.25,2.24,2.8,.16,.12,teal)
 block(0,.35,2.78,4,3.25,.6,black)
 block(0,.35,3.38,4.29,3.46,.3,orange)
 block(0,.35,3.68,4.15,3.24,.72,black)
 for i in range(6):block(-1.72+i*.68,-1.28,3.75,.54,.08,.41,teal if i in (0,1,4) else "387080")
 for i in range(4):block(2.07,-.76+i*.71,3.75,.09,.55,.44,"54969e")
 block(0,.35,4.4,4.5,3.62,.23,ivory)
 block(0,.35,4.64,4,3.2,.1,steel)
 vent(-1,-.18,4.74,1.04)
 mast(-1.38,1.38,4.7,2.42);mast(1.43,1.48,4.7,1.53)
 drum(.72,-.1,4.75,.55,.65,black)
 drum(.72,-.1,5.4,.4,.47,ivory,16,1.12)
 drum(.72,-.1,5.87,1.12,.03,sand,16)
 rod((.72,-.1,5.87),(.98,-.1,6.47),.065,steel)
 for i in range(3):drum(2.74,1.15+i*.54,2.8,.23,.6,black);drum(2.74,1.15+i*.54,3.37,.26,.1,orange)
 crates(-4.42,-2.4);crates(4.5,.6)
def plant(t):
 if t==0:
  base()
  for a in range(3):
   u=a*2*pi/3
   rod((1.24*cos(u),1.24*sin(u),.5),(.27*cos(u),.27*sin(u),3.7),.12,rim)
  for z in [1.1,2,3.4]:drum(0,0,z,1.27-z*.2,.2,orange,3)
  drum(0,0,.58,.47,3.8,steel)
  drum(0,0,4,.85,.25,black);drum(0,0,4.26,.66,.23,teal)
  mast(0,0,4.5,1.33);block(.76,0,4.92,1.52,.07,.82,orange)
 elif t==1:
  base()
  drum(0,0,.53,1.32,.52,black);drum(0,0,1.05,1.28,.15,orange)
  block(0,0,1.2,1.55,1.85,.94,kh);block(0,0,2.14,1.58,1.81,.17,sand)
  vent(0,.22,2.29)
  for i in [-1,1]:
   block(i*1.04,.22,1.25,.54,1.34,.83,steel)
   rod((i*.48,0,1.65),(i*.48,-2.59,1.78),.18,black)
   rod((i*.48,-1.95,1.75),(i*.48,-2.53,1.78),.213,rim)
   block(i*1.05,-.46,1.73,.42,.04,.16,light)
 elif t==2:
  for i in [-1,0,1]:
   block(i*1.7,0,0,1.63,1.25,.42,steel);block(i*1.7,0,.42,1.48,.83,1.55,rim)
   block(i*1.7,0,1,1.5,.85,.62,black)
   for j in [-1,1]:block(i*1.7+j*.39,0,1.02,.37,.87,.57,sunny)
   block(i*1.7,0,1.97,1.55,.93,.1,steel)
   drum(i*1.7,0,2.08,.12,.19,orange)
 elif t in (3,4,9):
  block(0,0,0,4.5,3.88,.4,black);block(0,0,.4,4.3,3.64,1.86,kh)
  block(0,0,2.26,4.4,3.85,.18,rim)
  for i in range(7):
   block(-1.91+i*.63,-1.83,.4,.14,.19,1.86,steel)
   block(-1.91+i*.63,-1.84,.93,.16,.21,.53,orange)
  for j in [-1,1]:block(2.18,j*.86,.5,.2,1.2,1.5,black)
  vent(1.23,-.52,2.43,1.4)
  if t==3:
   for j in [-1,1]:
    drum(-.98,j*.79,2.45,.69,1.39,steel)
    for z,col in [(2.56,sunny),(3.48,sunny),(3.85,black),(3.99,teal)]:drum(-.98,j*.79,z,.72,.15,col)
    drum(-.98,j*.79,4.14,.42,.37,black)
   mast(1.41,1.14,2.45,2)
  elif t==4:
   crates(0,-2.36);crates(-1.6,0,2.45)
   drum(.12,.79,2.47,.56,1.3,orange)
   rod((.12,.79,3.46),(3.26,.79,5.12),.23,sunny);rod((3.26,.79,5.12),(3.26,.79,2),.045,black)
   block(3.26,.79,1.84,.4,.4,.4,steel)
  else:
   block(-.9,0,2.45,1.85,3,.14,ivory);block(-.9,0,2.6,.48,2,.06,"ae2622");block(-.9,0,2.6,1.48,.48,.07,"ae2622")
   mast(1.4,1.5,2.4,1.7)
 elif t==5:
  base()
  drum(0,0,.6,.54,2.8,rim)
  for j in range(5):
   drum(0,0,1.2+j*.48,1.2-j*.11,.25,steel)
   drum(0,0,1.47+j*.48,.86-j*.08,.14,teal)
  drum(0,0,3.66,.47,.42,teal,8,.1)
 elif t==6:
  base()
  for i in [-1,1]:
   drum(i*.85,.6,.6,.43,1.8,"be3920");drum(i*.85,.6,2.4,.34,.18,rim)
  block(0,0,.6,1.2,1.3,2,steel);rod((0,0,2.23),(0,-1.84,2.34),.41,black)
  rod((0,-1.83,2.34),(0,-2.03,2.34),.46,orange)
 elif t==7:
  base()
  rod((0,.45,.6),(0,-1.34,3.14),.74,kh)
  rod((0,-1.14,2.88),(0,-1.45,3.3),.79,rim);rod((0,-1.45,3.3),(0,-1.48,3.34),.61,black)
  for i in [-1,1]:block(i*.85,0,.6,.38,1.2,1.3,orange)
 elif t==8:
  for x,y in [(-.8,0),(.8,0),(0,-1.14)]:
   drum(x,y,0,.72,.3,steel);drum(x,y,.3,.53,.17,kh);drum(x,y,.47,.15,.13,red)
def render(name,size,res=320,angle=.61):
 mesh=b.data.meshes.new("mesh");mesh.from_pydata(vs,[],fs)
 obj=b.data.objects.new("obj",mesh);S.collection.objects.link(obj)
 for m in palette.values():mesh.materials.append(m)
 index={k:i for i,k in enumerate(palette)}
 for i,f in enumerate(mesh.polygons):f.material_index=index[cs[i]]
 bevel=obj.modifiers.new("Edge","BEVEL");bevel.width=.028;bevel.segments=1;bevel.use_clamp_overlap=False;bevel.harden_normals=True
 cam.data.ortho_scale=size;cam.location=(30*sin(angle),-30*cos(angle),28+size*.26)
 cam.rotation_euler=(Vector((0,0,size*.26))-cam.location).to_track_quat('-Z','Y').to_euler()
 S.render.resolution_x=S.render.resolution_y=res
 S.render.filepath=os.path.abspath('assets/'+name+'.png');b.ops.render.render(write_still=True)
 b.data.objects.remove(obj,do_unlink=True);b.data.meshes.remove(mesh)
 vs.clear();fs.clear();cs.clear()
vs=[];fs=[];cs=[]
if __name__=="__main__":
 hq();render("hq",14,512)
 for i in range(10):
  plant(i);render(str(i),[9,6,7,8,9,7,6,6,5,8][i])

import os, sys
sys.path.insert(0,os.path.abspath("tools"))
from models import *
random.seed(134)
R=random.uniform
pick=random.choice
def tree(pine):
 drum(0,0,0,.24,7,wood,7,.055)
 for j in range(44):
  a=j*2.39
  z=1+j*.14
  length=(7.4-z)*.37 if pine else (7.4-z)*.58
  x,y=length*cos(a),length*sin(a)
  rod((0,0,z),(x,y,z+.48),.045,wood,5)
  col=pick(["223632","233c35","404b30","375244","1f3534"] if pine else ["99512c","b7712f","b98935","953f23","6b4c29"])
  for i in range(9):
   t=R(.3,1.08);size=(1.15-t)*.35+.24
   if not pine:size*=1.6
   drum(x*t+R(-.4,.4),y*t+R(-.4,.4),z+R(-.4,.33),size,R(.59,1.4),col,5,R(.03,.24),a)
def wreck(n):
 col=[kh,'93472a','626566'][n]
 block(0,0,.37,2.4,5.3,.96,col)
 block(0,-1.61,1.3,2.34,1.45,.17,sand)
 block(0,-2.66,.47,2.5,.19,.3,black)
 for s in [-1,1]:
  for t in [-1,1]:
   rod((s*.88,t*1.72,.47),(s*1.3,t*1.72,.47),.54,rubber)
   rod((s*1.27,t*1.72,.47),(s*1.33,t*1.72,.47),.22,steel)
  block(s*.78,-2.66,1,.4,.06,.24,ivory)
 block(0,.15,1.31,2.07,2.1,1,black);block(0,.17,2.3,2.25,2.23,.12,col)
 for i in [-1,1]:
  for k in [-1,0,1]:block(i*1.05,.14+k*1.05,1.3,.1,.11,1.03,col)
 if n==0:crates(0,1.85,1.33)
def ruin(n):
 col=pick(["71635a","686862","674c3c"])
 count=[3,2,1,4][n]
 block(0,0,0,8.5,7.4,.46,steel)
 for floor in range(count):
  z=floor*2.36+.44
  block(0,0,z,8,7,.32,"514f48")
  for s in [-1,1]:
   for i in range(6):
    x=i*1.42-3.55
    h=2.36 if floor<count-1 else R(.08,2.34)
    if not (floor and s<0 and i<2):
     block(x,3.38*s,z,1.42,.25,h*.36,col)
     block(x+.5,3.37*s,z,.46,.32,h,col)
     if h>2:block(x,3.34*s,z+1.86,1.42,.4,.51,col)
     if R(0,1)<.47:block(x,3.2*s,z,.92,.09,h*.83,black)
    if i<5:
     block(s*3.86,x+.69,z,.28,1.44,.68,col)
     block(s*3.86,x+.26,z,.29,.49,h,col)
     if h>2:block(s*3.8,x+.69,z+1.86,.42,1.44,.51,col)
  for k in range(5):block(-3.2+k*1.46,0,z,.3,.34,2.37,steel)
 if n%2==1:
  block(0,0,z+2.35,8.2,7.3,.26,steel)
  vent(2,1.57,z+2.61,1.54)
  block(-1,-1.6,z+2.61,2.1,1.8,.66,col)
 else:
  for i in range(32):block(R(-3,3),R(-3,3),z+.26,R(.2,2),R(.15,.83),R(.12,.6),pick([black,col,steel]),R(-1,1))
 for i in range(60):
  a=R(0,pi*2);block(4.5*cos(a),4.4*sin(a),0,R(.2,1.3),R(.14,.69),R(.1,.68),pick([black,col,steel]),a)
def person(friendly,frame):
 col=kh if friendly else ("7c4636" if frame%2 else "6b6251")
 skin=sand if friendly else "a4af80"
 for i in [-1,1]:
  y=i*(.2 if frame else -.19)
  rod((i*.14,0,.89),(i*.16,y,.13),.125,black)
  block(i*.16,y-.06,.04,.22,.33,.15,rubber)
  rod((i*.3,0,1.39),(i*.32,-.41,1.26-y),.12,col)
  rod((i*.32,-.39,1.26-y),(i*.27,-.78,1.23-y),.084,skin)
 block(0,0,.82,.59,.49,.68,col)
 if friendly:
  block(0,.28,.84,.57,.29,.62,steel)
  block(0,-.7,1.17,.14,1.04,.17,black)
  block(0,0,1.28,.65,.51,.09,teal)
 drum(0,-.14,1.47,.23,.47,skin)
 drum(0,-.14,1.79,.275,.24,kh if friendly else black,8,.16)
 if not friendly:block(0,-.36,1.61,.32,.05,.077,red)
if __name__=="__main__":
 S.cycles.samples=6
 for i in range(4):ruin(i);render('ruin'+str(i),[18,18,16,23][i],350)
 for i in range(3):wreck(i);render("car"+str(i),8,168,.61 if i!=1 else -.96)
 for i in range(3):tree(i!=2);render("tree"+str(i),10,190)
 for i in range(2):
  for j in range(2):person(i,j);render(("troop" if i else "zed")+str(j),2.95,96,.86)
 for i in range(3):
  for k in range(29):
   a=R(0,pi*2);r=R(0,2.2);h=R(.27,1.22)
   if i==1:h*=2.6
   drum(r*cos(a),r*sin(a),0,R(.32,.75),h,pick(([steel,sand,'535449'],['672f2f','431f25','672b28'],[wood,'744729',steel])[i]),6,R(.08,.51),a)
   if i==1:drum(r*cos(a),r*sin(a),h,.18,.18,red,5,.06)
  if i==2:crates(0,0,.74)
  render(['rocks','nest','cache'][i],8,200)

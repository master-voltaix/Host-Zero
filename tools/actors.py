"""Render directional walk cycles, idle and attack poses with Blender."""
import os, sys, tempfile, subprocess
sys.path.insert(0, os.path.abspath('tools'))
from models import *

S.cycles.samples=5
cloth="77795b"
web="4e513d"
kevlar="303735"
helmet="939474"
edge="cac69a"
face="b07e58"
def actor(kind,frame):
    human=kind==0
    heavy=kind==2
    run=1<=frame<=8
    strike=frame==9
    phi=(frame-1)*pi/4
    swing=sin(phi) if run else 0
    bob=(.082*abs(swing) if run else .02)+(.065 if strike else 0)
    lean=(.12 if run else .04) if human else (.46 if strike else .22)
    if kind==5:lean+=.2
    y=-lean+(.082 if human and strike else 0)
    h=.94-bob
    skin=face if human else "9ca281" if not heavy else "977c5a"
    jacket=[cloth,"874b36","492e2b","74852d","bb6020","516482"][kind]
    if kind==3:skin="9ac132"

    for side in (-1,1):
        lift=max(0,side*cos(phi)) if run else 0
        hip=(side*.165,0,h)
        foot=(side*(.21 if not run else .16),side*(.5*swing if run else .175),.105+lift*.28)
        knee=(side*.19,foot[1]*.45-.095-.21*lift,.52-bob+.08*lift)
        rod(hip,knee,.15,web if human else "3e4140")
        rod(knee,foot,.115,cloth if human else steel)
        block(foot[0],foot[1]-.055,foot[2]-.09,.25,.38,.175,rubber)
        block(knee[0],knee[1]-.11,knee[2]-.1,.22,.11,.21,kevlar)
    block(0,0,h-.165,.61,.41,.27,black)
    rod((0,0,h-.05),(0,y,h+.57),.356,jacket)
    block(0,y,h+.1,.63,.44,.47,jacket)
    if human:
        block(0,y,h+.04,.665,.56,.47,kevlar)
        block(0,y+.34,h,.59,.28,.62,web)
        block(0,y+.37,h+.4,.62,.3,.16,cloth)
        for side in (-1,1):
            block(side*.22,y,h+.23,.109,.62,.38,cloth)
            block(side*.276,y-.18,h-.055,.2,.232,.24,web)
        for i in range(-1,2):block(i*.16,y-.305,h+.08,.14,.12,.19,cloth)
        rod((.27,y+.38,h+.52),(.31,y+.4,h+.957),.016,black)
        block(0,y+.49,h+.31,.42,.025,.075,teal)
        for side in (-1,1):
            elbow=(side*.443,y-.25,h+.11+(.12 if strike else 0))
            hand=(.126,y-.455 if side==1 else y-.836,h+.32+(.045 if strike else 0))
            rod((side*.31,y,h+.475),elbow,.144,cloth)
            rod((side*.314,y-.03,h+.457),(side*.37,y-.137,h+.32),.153,teal)
            rod(elbow,hand,.11,web)
            drum(*hand,.109,.14,rubber,8)
        block(.13,y-.575,h+.431,.16,1.04,.183,black)
        block(.13,y-.76,h+.466,.17,.465,.126,"624433")
        block(.13,y-.558,h+.26,.12,.173,.22,rubber)
        block(.13,y-.428,h+.61,.113,.187,.062,steel)
        rod((.13,y-.892,h+.494),(.13,y-1.42,h+.494),.053,black)
        drum(0,y-.095,h+.58,.234,.416,face,10)
        drum(0,y-.095,h+.58,.251,.195,kevlar,10)
        block(0,y-.301,h+.798,.432,.098,.121,black)
        block(0,y-.36,h+.842,.337,.02,.034,sunny)
        drum(0,y-.064,h+.907,.313,.152,helmet,12,.245)
        drum(0,y-.078,h+.872,.332,.056,web,12)
        drum(0,y-.068,h+1.052,.247,.053,helmet,12,.15)
        block(0,y-.062,h+1.10,.09,.303,.011,edge)
        for x in [-.27,.27]:block(x,y-.07,h+.683,.102,.196,.257,kevlar)
    else:
        if kind==3:
            for i in [-1,1]:
                drum(.235*i,y+.18,h+.25,.223,.48,"627c25",7,.134)
                drum(.235*i,y+.18,h+.73,.14,.12,"cdea36!",7,.099)
        if kind==4:
            for j in range(3):
                drum((j-1)*.23,y+.31,h,.16,.6,"9d3823",8)
                drum((j-1)*.23,y+.31,h+.6,.13,.06,orange)
                drum((j-1)*.23,y+.31,h+.66,.07,.07,red)
            block(0,y-.29,h+.21,.58,.085,.15,sunny)
        if heavy:
            block(0,y,h+.04,.86,.61,.53,kevlar)
            block(0,y-.33,h+.23,.74,.075,.088,orange)
        for side in (-1,1):
            spread=side*(.49 if heavy else .415)
            sway=side*swing*.235
            elbow=(spread,y-.39,h+.27+sway)
            hand=(spread*.78,y-(1.012 if strike else .734),h+.44+sway)
            rod((side*.29,y,h+.476),elbow,.212 if heavy else .137,jacket)
            rod(elbow,hand,.157 if heavy else .088,skin)
            drum(*hand,.14 if heavy else .091,.16,skin,7)
        drum(0,y-.187,h+.496,.261,.456,skin,9,.227)
        drum(0,y-.18,h+.876,.241,.124,"382c29",8,.13)
        if kind==5:
            drum(0,y-.167,h+.681,.285,.37,"34425a",9,.176)
        block(0,y-.418,h+.782,.37,.056,.09,red)
        if kind==3:
            drum(0,y-.417,h+.536,.153,.143,"9cca39!",8)
        block(0,y-.432,h+.586,.247,.064,.116,"51161a")
        for i in [-1,0,1]:block(i*.182,y-.286,h+.205,.105,.093,.132+i*.049,"571519")
def sheet(name,kind,folder):
    files=[]
    for d in range(5):
        for frame in range(10):
            actor(kind,frame)
            file=folder+'/'+name+str(d)+'_'+str(frame)
            render(os.path.relpath(file, 'assets'),3.54,112,-d*pi/4)
            files.append(file+'.png')
    subprocess.run(['montage',*files,'-background','none','-tile','10x5','-geometry','+0+0','assets/'+name+'.png'],check=True)
with tempfile.TemporaryDirectory() as folder:
    # Optional subset for quick iteration while changing a pose.
    subset=set(sys.argv[sys.argv.index("--")+1:]) if "--" in sys.argv else set()
    actor(0,0)
    S.cycles.samples=22
    render("operator",3.42,384,-.79)
    S.cycles.samples=5
    for i,name in enumerate(['patrol','infected','brute','spitter','bomber','runner']):
        if not subset or name in subset:sheet(name,i,folder)
    files=[]
    for i in range(16):
        plant(1)
        file=folder+'/turret'+str(i)
        render(os.path.relpath(file, 'assets'),6.45,144,-i*pi/8)
        files.append(file+'.png')
    subprocess.run(['montage',*files,'-background','none','-tile','4x4','-geometry','+0+0','assets/turret.png'],check=True)

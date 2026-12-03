import json
E=[]
Z=[50,None]
def tag(z,part=None): Z[0]=z; Z[1]=part
def poly(pts,fill,stroke="transparent",fs="solid",sw=1,rough=1,op=100):
    x0,y0=pts[0]; p=[[x-x0,y-y0] for x,y in pts]+[[0,0]]
    E.append(dict(z=Z[0],part=Z[1],type="line",x=x0,y=y0,points=p,backgroundColor=fill,strokeColor=stroke,fillStyle=fs,strokeWidth=sw,roughness=rough,opacity=op))
def line(pts,stroke,sw=1,rough=1,op=100):
    x0,y0=pts[0]; E.append(dict(z=Z[0],part=Z[1],type="line",x=x0,y=y0,points=[[x-x0,y-y0] for x,y in pts],strokeColor=stroke,strokeWidth=sw,roughness=rough,opacity=op))
def rect(x,y,w,h,fill,stroke="transparent",fs="solid",sw=1,rough=0,op=100):
    E.append(dict(z=Z[0],part=Z[1],type="rectangle",x=x,y=y,width=w,height=h,backgroundColor=fill,strokeColor=stroke,fillStyle=fs,strokeWidth=sw,roughness=rough,opacity=op))
def ell(cx,cy,w,h,fill,stroke="transparent",fs="solid",sw=1,rough=1,op=100):
    E.append(dict(z=Z[0],part=Z[1],type="ellipse",x=cx-w/2,y=cy-h/2,width=w,height=h,backgroundColor=fill,strokeColor=stroke,fillStyle=fs,strokeWidth=sw,roughness=rough,opacity=op))
X=1400; W=900; H=1050
# sky, sunset bands
tag(10)
for i,c in enumerate(["#d0bfff","#e5dbff","#fcc2d7","#ffd8a8","#ffec99"]):
    rect(X,i*160,W,170,c)
ell(2170,600,150,150,"#fff3bf","#fab005",rough=0)
ell(2170,600,220,220,"#fff9db",op=40,rough=0)
# clouds
tag(12)
for cx,cy,s in [(1560,140,1),(1800,90,.8),(2150,200,1.1),(1700,300,.7)]:
    for dx,dy,w,h in [(0,0,120,40),(40,-18,90,45),(-45,-8,70,32),(80,4,80,30)]:
        ell(cx+dx*s,cy+dy*s,w*s,h*s,"#ffffff",op=75,rough=0)
# birds
tag(14)
for bx,by in [(1620,230),(1650,215),(1680,240),(2230,330),(2255,318)]:
    line([(bx-10,by-5),(bx,by),(bx+10,by-6)],"#495057",sw=2)
# distant rooftops
tag(20)
poly([(X,730),(X,690),(1450,690),(1460,670),(1500,670),(1510,690),(1560,685),(1575,660),(1590,685),(1650,690),(1700,672),(1760,672),(1770,690),(2240,690),(2250,665),(2270,665),(2280,690),(X+W,690),(X+W,730)],"#b197fc",op=55)
# Eiffel tower
tag(30,"tower")
T="#5c3d2e"; F="#8a5a44"
poly([(1850,770),(1870,705),(1892,645),(1910,605),(2090,605),(2108,645),(2130,705),(2150,770),(2095,770),(2085,725),(2060,692),(2030,674),(2000,670),(1970,674),(1940,692),(1915,725),(1905,770)],F,T,"cross-hatch",2)
rect(1890,592,220,14,"#4a2f22",T,rough=1)
poly([(1915,592),(1932,525),(1946,462),(2054,462),(2068,525),(2085,592)],F,T,"cross-hatch",2)
rect(1936,450,128,13,"#4a2f22",T,rough=1)
poly([(1950,450),(1965,380),(1978,300),(1988,232),(2012,232),(2022,300),(2035,380),(2050,450)],F,T,"cross-hatch",2)
rect(1980,222,40,11,"#4a2f22",T,rough=1)
poly([(1989,222),(1994,192),(2006,192),(2011,222)],"#4a2f22",T)
line([(2000,192),(2000,145)],T,sw=2)
for lx,ly in [(1900,598),(1940,598),(1980,598),(2020,598),(2060,598),(2100,598),(1950,456),(2000,456),(2050,456),(2000,226)]:
    ell(lx,ly,6,6,"#ffd43b",rough=0)
# trees
tag(40)
for i in range(25):
    tx=X+36+i*34; ty=740+(i%3)*8
    ell(tx,ty,70,55,["#2f9e44","#40c057","#37b24d"][i%3],"#2b8a3e",rough=1)
# stone balustrade
tag(50)
rect(X,800,W,72,"#e9ecef","#868e96",rough=1)
rect(X,795,W,12,"#dee2e6","#868e96",rough=1)
for i in range(30):
    bx=X+10+i*30
    E.append(dict(z=Z[0],part=Z[1],type="ellipse",x=bx,y=815,width=16,height=50,backgroundColor="#f8f9fa",strokeColor="#adb5bd",fillStyle="solid",roughness=1))
# paved ground
tag(55)
rect(X,872,W,H-872,"#ced4da","#868e96",rough=1)
for i in range(1,6):
    line([(X,872+i*32),(X+W,872+i*32)],"#adb5bd",op=60)
for i in range(2,17):
    line([(X+i*50,872),(X+i*50-80+i*10,H)],"#adb5bd",op=40)
# lamp post
tag(65,"lamp")
G="#1f3a2a"
ell(1470,1012,50,10,"#495057",op=40)
rect(1462,640,16,370,G,G,rough=1)
rect(1452,990,36,20,G,G,rough=1)
ell(1470,610,70,70,"#fff3bf",op=50,rough=0)
poly([(1450,640),(1490,640),(1496,590),(1444,590)],"#ffe066",G,sw=2)
poly([(1440,590),(1500,590),(1470,565)],G,G)
line([(1470,565),(1470,550)],G,sw=2)
# woman, seen from behind
tag(70,"woman")
SK="#f3c9a5"; HR="#6b3e26"
ell(1630,1002,120,16,"#495057",op=35,rough=0)
poly([(1606,788),(1628,788),(1625,880),(1621,958),(1614,986),(1605,986),(1606,958),(1603,880)],SK,"#c99a77")
poly([(1634,788),(1656,788),(1656,880),(1653,958),(1647,986),(1638,986),(1636,958),(1633,880)],SK,"#c99a77")
poly([(1602,982),(1617,982),(1615,996),(1604,996)],"#212529","#212529")
line([(1605,996),(1605,1006)],"#212529",sw=3)
poly([(1636,982),(1650,982),(1648,996),(1637,996)],"#212529","#212529")
line([(1639,996),(1639,1006)],"#212529",sw=3)
poly([(1601,720),(1659,720),(1678,792),(1582,792)],"#e03131","#a61e1e",sw=2)
for a,b in [((1616,724),(1605,790)),((1630,724),(1630,791)),((1644,724),(1655,790))]:
    line([a,b],"#a61e1e",op=70)
poly([(1584,605),(1572,660),(1565,720),(1573,760),(1585,758),(1588,720),(1594,660),(1598,620)],"#f1e3c8","#b08d57")
poly([(1676,605),(1690,660),(1698,715),(1690,756),(1679,754),(1676,715),(1666,660),(1662,620)],"#f1e3c8","#b08d57")
poly([(1589,598),(1671,598),(1677,622),(1663,700),(1659,724),(1601,724),(1597,700),(1583,622)],"#f1e3c8","#b08d57",sw=2)
line([(1630,600),(1630,712)],"#b08d57",op=60)
rect(1600,708,60,10,"#5c3d2e","#5c3d2e",rough=1)
ell(1578,768,14,18,SK,"#c99a77")
ell(1686,764,14,18,SK,"#c99a77")
line([(1578,760),(1566,770),(1562,790)],"#212529",sw=2)
line([(1578,760),(1590,770),(1592,790)],"#212529",sw=2)
rect(1552,786,48,34,"#212529","#000000",rough=1)
ell(1576,794,6,6,"#fab005",rough=0)
ell(1630,520,50,62,HR,"#4a2a18")
ell(1652,532,10,18,SK,"#c99a77")
poly([(1602,500),(1596,540),(1590,580),(1597,612),(1614,600),(1630,614),(1646,600),(1663,612),(1670,580),(1662,545),(1655,505)],HR,"#4a2a18")
for xs in [1606,1620,1640,1654]:
    line([(xs,520),(xs-4,560),(xs+2,600)],"#4a2a18",op=60)
poly([(1650,596),(1700,584),(1748,592),(1760,612),(1722,606),(1688,614),(1660,612)],"#c2255c","#862e9c")
line([(1700,590),(1745,600)],"#ffdeeb",sw=2)
ell(1630,498,176,40,"#212529","#000000")
poly([(1596,498),(1600,470),(1615,456),(1645,456),(1660,470),(1664,498)],"#343a40","#000000")
poly([(1597,488),(1663,488),(1664,498),(1596,498)],"#e03131","#a61e1e")
poly([(1660,490),(1690,486),(1680,496)],"#e03131","#a61e1e")
# frame + title
tag(90)
rect(X,0,W,H,"transparent","#343a40",sw=4,rough=1); E[-1]["covers"]=["woman","lamp","tower"]
E.append(dict(z=Z[0],part=Z[1],type="text",x=X+300,y=H-50,text="Paris at golden hour",fontSize=36,strokeColor="#5c3d2e"))
print(len(E)); json.dump(E,open(__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)),"base-scene.json"),"w"))

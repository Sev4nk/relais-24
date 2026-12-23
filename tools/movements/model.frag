// Zones illustratives tracées dans le repère au repos. Le relief et la teinte
// accompagnent la déformation de la surface. Les numéros suivent moves.js.
varying vec3 p,n,world;
varying float id;
uniform float phase,move,support;
float muscle=0.,shadow=0.,bulge=0.,textureLine=0.;
float sat(float v){return clamp(v,0.,1.);}
float ramp(float a,float b,float x){return smoothstep(0.,1.,(x-a)/(b-a));}
void belly(float x,float y,float a,float b,float power,float gate,float warp) {
 vec2 v=vec2(x/a,y/b);
 float t=dot(v,v),inside=gate*ramp(1.09,.86,t);
 muscle=max(muscle,power*inside);
 shadow=max(shadow,(.019+.075*power)*gate*ramp(.28,.0,abs(1.-t)));
 bulge=max(bulge,inside*(.55+.45*max(0.,1.-t))*(.028+.06*power));
 if(power>.0)textureLine+=inside*.022*sin(warp+v.y*v.y*2.);
}
void main(){
 float x=abs(p.x),y=p.y,z=p.z;
 vec3 N=normalize(n);
 int m=int(move+.5);
 bool left=p.x>0.;
 float flex=.5-.5*cos(3.14159*phase);
 float act=.83+.17*flex;
 float quad=0.,glute=0.,ham=0.,inner=0.,core=0.,spine=0.,oblique=0.,chest=0.,tri=0.,delt=0.,traps=0.,lats=0.,fore=0.;
 if(m==0){quad=act;glute=act;}
 if(m==1){delt=.4+.6*flex;lats=delt;traps=delt*.73;}
 if(m==2){delt=act;traps=act;}
 if(m==3){chest=act;tri=act;}
 if(m==4){quad=.82+phase*.18;core=.82;glute=.78;}
 if(m==5){glute=.65+.35*flex;ham=.65+.22*flex;}
 if(m==6){core=.9;oblique=.85;}
 if(m==7){inner=.58+.42*flex;}
 if(m==8){quad=.54+(p.x*support>0.?.46:-.39)*flex;glute=quad;inner=.55;}
 if(m==9){ham=act;glute=act;spine=.69;}
 if(m==11){fore=1.;}
 if(m==12){oblique=left?.53:.91;glute=left?.72:.98;}
 float shorts=ramp(1007.,1004.,y)*ramp(759.,762.,y)*ramp(226.,219.,x);
 vec3 base=mix(vec3(.79,.80,.81),vec3(.195,.215,.24),shorts);
 if(y>978.&&shorts>.5)base*=.74;
 if(y<770.&&shorts>.5)base*=.78;
 if(y>994.&&y<997.&&shorts>.5)base*=1.24;
 if(y>495.&&y<1002.&&x<220.){
   float center=113.+(790.-y)*.133;
   float a=atan(x-center,z-34.);
   float gate=ramp(497.,536.,y)*ramp(937.,869.,y);
   float b=a-.0015*(y-677.);
   belly(74.*(b-.02),y-719.,31.,174.,quad,gate,32.*b);
   belly(76.*(b-1.11+.000004*(y-651.)*(y-651.)),y-713.,50.,163.,quad,gate,36.*b);
   belly(64.*(a+.74-.0028*(y-614.)),y-637.,28.,105.,quad,gate,40.*a);
   belly(65.*(a+1.79+.0023*(y-706.)),y-754.,45.,175.,inner,gate*ramp(905.,822.,y),42.*a);
   belly(65.*(a+1.095+.002*(y-726.)),y-778.,28.,142.,inner,gate*ramp(888.,827.,y),40.*a);
   float rear=atan(x-center,34.-z);
   belly(70.*(rear-.57+.0018*(y-652.)),y-695.,46.,153.,ham,gate,46.*rear);
   belly(68.*(rear+.54-.0012*(y-666.)),y-692.,36.,151.,ham,gate,42.*rear);
   float gl=ramp(30.,-4.,z)*ramp(0.,13.,x);
   float gy=y-887.-.28*(x-76.);
   if(m==12){
     belly(x-155.+.29*z,gy-10.,72.,63.,glute,ramp(98.,57.,z)*ramp(81.,135.,x),x*.4+z*.37);
   }else{
     belly(x-84.,gy,96.,82.,glute,gl,x*.41-y*.23+z*.28);
   }
 }
 float front=ramp(57.,102.,z);
 float behind=ramp(-10.,-50.,z);
 if(y>985.&&y<1480.&&x<250.){
   float line=ramp(0.,4.,x);
   for(int i=0;i<4;i++){
     float fi=float(i);
     float height=1193.-fi*57.-(i==3?24.:0.);
     vec2 ab=vec2((x-32.)/32.,(y-height+.09*x)/(i==3?56.:29.));
     belly(ab.x*abs(ab.x),ab.y*abs(ab.y),1.,1.,core,front*line,x*.68);
   }
   float mid=atan(x,z-21.);
   belly(83.*(mid-1.15-(y-1090.)*.0016),y-1106.,59.,120.,max(oblique,.72*core),ramp(49.,88.,x)*ramp(177.,136.,x),x*.42+y*.26-z*.31);
   belly(x-34.,y-1155.,27.,150.,spine,behind*line,x*.63);
   belly(x-80.-.32*(y-1220.),y-1234.,62.,139.,lats,behind*line,x*.49-y*.25);
   belly(x-57.-.31*(y-1362.),y-1362.,89.,86.,traps,behind*line,y*.48+x*.25);
   belly(x-24.-(y-1294.)*.20,y-1301.,32.,91.,traps,behind*line,y*.41-x*.26);
   float cx=(x-80.-.09*(y-1304.))/79.;
   float cy=(y-1303.-.19*(x-80.))/72.;
   belly(cx*abs(cx)*.95,cy*abs(cy),1.,1.,chest,front*line,y*.56+x*.12);
   belly(x-199.+.24*(y-1405.),y-1383.,59.,62.,delt,ramp(31.,-22.,z),x*.42+.21*y);
 }
 if(x>153.&&y>1090.&&y<1460.){
   vec3 rel=vec3(x,y,z)-vec3(186.,1379.,18.);
   float q=dot(rel,normalize(vec3(166.,-190.,-2.)));
   float across=dot(rel,normalize(vec3(190.,166.,0.)));
   float ang=atan(across,z-18.);
   float tr=atan(across,18.-z);
   belly(42.*(tr-.42+.002*(q-149.)),q-145.,54.,104.,tri,ramp(0.,32.,q),tr*35.);
   belly(40.*ang,q-148.,44.,81.,0.,ramp(0.,32.,q),ang*29.);
 }
 if(x>295.&&y>998.){
   vec3 v=vec3(x-352.,y-1189.,z-16.);
   vec3 axis=normalize(vec3(135.,-129.,192.));
   float q=dot(v,axis);
   vec3 thumb=normalize(vec3(-28.,32.,59.)-axis*dot(axis,vec3(-28.,32.,59.)));
   float a=atan(dot(v,thumb),dot(v,cross(axis,thumb)));
   float b=atan(dot(v,thumb),-dot(v,cross(axis,thumb)));
   float ga=ramp(0.,40.,q)*ramp(262.,223.,q);
   belly(37.*(a-.18),q-115.,55.,116.,fore*(.45+.55*flex),ga,30.*a-.022*q);
   belly(37.*(b-.21),q-113.,57.,122.,fore*(1.-.55*flex),ga,33.*b+.024*q);
 }
 if(m==10){
   belly(z-42.-.22*(y-1482.),y-1483.,14.,60.,.6+.4*flex,ramp(0.,25.,x)*ramp(86.,46.,x),z*.7-y*.1);
 }
 if(id>1.3) base=vec3(.30,.31,.32);
 if(id>2.65&&id<3.6)base=vec3(.69);
 if(id>4.5)base=vec3(.18);
 vec3 red=vec3(1.,.181,.195);
 base=mix(base,red,muscle);
 float lit=dot(N,normalize(vec3(-.57,.82,.59)));
 float light=.64+.41*lit+.25*max(0.,dot(N,normalize(vec3(.95,.5,-.4))))+.11*pow(1.-abs(N.z),2.);
 float rim=pow(1.-abs(N.z),3.);
 float ao=1.-.27*ramp(34.,-3.,world.y);
 float shine=pow(max(0.,dot(N,normalize(vec3(-.32,.42,.865)))),20.);
 vec3 col=base*ao*(light+bulge-shadow+textureLine-.25*rim)+.115*shine*mix(.8,1.,muscle);
 gl_FragColor=vec4(col,1.);
}

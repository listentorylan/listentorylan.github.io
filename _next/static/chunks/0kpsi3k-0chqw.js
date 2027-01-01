(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,87940,a=>{"use strict";let b;var c=a.i(35856);let d=`#version 300 es
precision highp float;
layout(location=0) in vec4 aP; // x, y -1..1 in its box (y down), depth -1..1, a random number -1..1
layout(location=1) in vec4 aC; // colour, brightness
layout(location=2) in vec4 bP;
layout(location=3) in vec4 bC;
uniform vec2 uView;     // the window
uniform float uDots;    // canvas pixels per CSS px
uniform vec4 uA, uB;    // the two boxes: middle, size
uniform vec4 uAs, uBs;  // size of one cell, round corners, relief at rest, brightness
uniform vec4 uAk, uBk;  // disc, wave, beams, loose
uniform vec2 uInk;      // 1: a word or a wave, made of round lights also at rest
uniform vec4 uNow;      // flight 0..1, seconds, out of the depth 1..0, burst 0..1
uniform vec4 uRest;     // 1: the photo covers it, only sparks are drawn | turn of the disc | beat | how strong the sparks are
uniform vec4 uHand;     // pointer: x, y, radius, strength
uniform vec2 uTilt;
uniform vec2 uLamp;     // where the two beams point to: radians from straight down, to the right
uniform vec4 uBeam;     // a narrow place every point flies through: x, y, depth, strength
uniform vec4 uPulse[3]; // x, y, seconds, strength
uniform vec4 uLive;     // a photo awake under the pointer: where it began to open, how far that has come (px), how awake 0..1
uniform vec2 uMove;     // how fast the pointer moves, px per second
uniform vec4 uTrail[5]; // where it has just been: x, y, seconds ago, strength
uniform float uSlope;   // 1: the last 8 bits of the depth say how steep the picture is there, to the right and downwards (4 bits each)
out vec4 vC;            // colour (premultiplied with its strength), how much it covers
out vec2 vS;            // how round, how starry

float ease(float x){ x=clamp(x,0.,1.); return x*x*x*(x*(x*6.-15.)+10.); }
float soft(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }

// currents: every step pushes along one direction by what the others are, so nothing is squeezed together or torn: neighbours stay neighbours
vec3 current(vec3 p,float t){
  vec3 q=p;
  q+=.62*sin(q.yzx*1.05+vec3(0.,1.7,3.1)+t*.31);
  q+=.40*sin(q.zxy*1.90+vec3(2.2,.4,5.)-t*.27);
  q+=.15*sin(q.yzx*3.70+vec3(1.1,4.2,.3)+t*.43);
  q+=.045*sin(q.zxy*7.30+vec3(.7,2.9,1.9)-t*.52);
  return q-p;
}
// where a point stands in its picture, and how bright it is there
vec3 stand(vec4 p,vec4 box,vec4 s,vec4 k,float w,out float lit){
  lit=1.;
  vec2 q=p.xy;
  float z=p.z*(s.z>.1?.04:s.z)*min(box.z,box.w);
  vec2 h=box.zw*.5, c=abs(q)*h-(h-s.y);
  if(c.x>0.&&c.y>0.&&length(c)>s.y) lit=0.;
  if(k.x>.001){ // a record: turning, with grooves, two streaks of light that stand still; what does not fit on it circles around it
    float r=length(q), a=atan(q.y,q.x), out1=step(1.,r);
    float R=mix(r,1.03+.30*fract(w*7.3)*fract(w*13.7),out1);
    a+=uRest.y*mix(1.,.35+.5*fract(w*5.1),out1);
    vec2 d=vec2(cos(a),sin(a))*R;
    float groove=.80+.20*sin(r*150.)+.10*sin(r*41.);
    float shine=pow(abs(cos(a-.75)),26.)*.85+pow(abs(cos(a+.95)),40.)*.4;
    float label=soft(.36,.345,r), hole=soft(.028,.04,r);
    float l=mix(mix(groove*(.72+shine*1.1),1.05,label)*hole*soft(1.,.985,r),.55*step(.45,fract(w*3.7)),out1);
    q=mix(q,d,k.x); lit=mix(lit,l,k.x);
    z+=k.x*(d.y*-.30+out1*(fract(w*17.)-.5)*.3)*box.w*.5;
    q.y*=1.-.07*k.x;
  }
  if(s.z>.1) q+=(vec2(fract(w*71.7),fract(w*193.3))-.5)*s.x*1.3/h; // (off the grid, or the eye sees rings in it)
  if(s.z>.1) lit*=soft(.02,.36,1.-max(abs(q.x),abs(q.y))+.13*sin(q.x*9.+sin(q.y*7.)*2.)*cos(q.y*8.+q.x*3.)); // (no photo: no edge either)
  if(k.y>.001){ // a sound wave: several slow swings on one string, still at both ends
    float e=cos(q.x*1.5708); e*=e;
    float y=sin(q.x*9.+uNow.y*1.9)*.30+sin(q.x*17.-uNow.y*2.7+1.)*.18+sin(q.x*31.+uNow.y*3.9)*.09;
    q.y=q.y*(.55+.45*e)+y*e*k.y*(1.+uRest.z*.6);
  }
  if(k.z>.001){ // two beams sweep over it
    vec2 o1=q*h-vec2(-.36*box.z,-h.y-290.), o2=q*h-vec2(.36*box.z,-h.y-290.);
    float a1=atan(o1.x,o1.y)-uLamp.x, a2=atan(o2.x,o2.y)-uLamp.y;
    float b=exp(-a1*a1*55.)+exp(-a2*a2*55.);
    lit*=mix(1.,.34+b*1.9,k.z);
  }
  return vec3(box.xy+q*h,z);
}
void away(){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; vC=vec4(0.); vS=vec2(0.); }

float sq(float x){ return x*x; }

void main(){
  float w=aP.w*.5+.5, w2=fract(w*57.31+.17), w3=fract(w*131.7+.53);
  float lo=min(uView.x,uView.y), C=max(uView.x,uView.y)*1.05;
  // the first and the last 5 % belong to the change between photo and points
  float t=clamp((uNow.x-.05)/.9,0.,1.);
  float la,lb;
  vec3 A=stand(aP,uA,uAs,uAk,w,la), B=stand(bP,uB,uBs,uBk,w,lb);

  // a word has a body: half of its points are its bright front, the others lie behind it
  float inkA=uInk.x*(1.-step(.1,uAs.z)), inkB=uInk.y*(1.-step(.1,uBs.z)), wordA=inkA*step(.01,uAs.z), wordB=inkB*step(.01,uBs.z), layer=w3<.5?1.:fract(w*311.3);
  A.z+=wordA*(layer-1.)*uA.w*.55; B.z+=wordB*(layer-1.)*uB.w*.55;

  // who lifts off when: the edges first, in patches, not one by one
  float eA=1.-max(abs(aP.x),abs(aP.y)), eB=1.-max(abs(bP.x),abs(bP.y));
  float patchA=.5+.5*sin(aP.x*4.1+sin(aP.y*5.3+1.)*1.6)*cos(aP.y*3.7-sin(aP.x*4.7)*1.3);
  float dA=clamp(.60*sqrt(eA)+.32*patchA+.08*w2,0.,1.);
  float dB=clamp(.46*(1.-eB)+.34*(.5-.5*bP.z)+.12*(1.-bC.a)+.08*w3,0.,1.);
  float up=soft(0.,1.,(t-.22*dA)/.34);
  float down=soft(0.,1.,(t-.58-.24*dB)/.18);
  float free=min(up,1.-down);
  // (each one on its own time: halfway one still guesses the old picture and already the new one)
  float j=soft(0.,1.,(t-.12-.36*mix(dA,w2,.35))/.38);
  free=max(free,mix(uAk.w,uBk.w,j)*(.55+.45*w2));

  float depth=mix(aP.z,bP.z,j), bright=mix(aC.a*mix(1.,.12+.88*w2*w2*w2,inkA),bC.a*mix(1.,.12+.88*w2*w2*w2,inkB),j), ink=mix(uInk.x,uInk.y,j);
  bright=mix(bright,sqrt(bright),max(uInk.x,uInk.y)*(1.-mix(inkA,inkB,j))); // (a dark picture on its way to a word: stronger)
  vec3 P=mix(A,B,j);

  // the way between two places: a bend, and narrower in the middle
  vec2 D=uB.xy-uA.xy; float far=length(D), bell=4.*j*(1.-j);
  if(far>8.){
    vec2 side=vec2(-D.y,D.x)/far, line=mix(uA.xy,uB.xy,j);
    float much=soft(.15,.9,far/uView.y);
    P.xy=line+(P.xy-line)*(1.-.42*bell*much)+(uView*.5-line)*bell*.45*much; // (and it is drawn into the window)
    P.xy+=side*far*bell*(.13*sign(D.x+.01)+.10*(w2-.5));
    P.z+=bell*much*C*.16*(w3-.35);
  }
  if(uBeam.w>.001){ float g=uBeam.w*soft(0.,1.,bell); P.xy=mix(P.xy,uBeam.xy+(P.xy-uBeam.xy)*.05,g); P.z=mix(P.z,uBeam.z,g); }

  // pulses: rings that lift what they pass
  float glow=0., string=mix(uAk.y,uBk.y,j); // (a wave is a string: it swings up and down, it never comes apart)
  for(int i=0;i<3;i++){
    vec4 u=uPulse[i];
    if(u.w>.001){
      vec2 o=P.xy-u.xy; float l=mix(length(o),abs(o.x),string), R=u.z*lo*1.5+10., g=(l-R)/(lo*.11);
      g=exp(-g*g)*u.w*exp(-u.z*1.7);
      P.z+=g*lo*.22*(1.-string); P.xy+=o/max(l,1.)*g*lo*.03*(1.-string); P.y+=string*g*sin((l-R)/(lo*.035))*min(lo*.05,38.); glow+=g;
    }
  }
  free=max(free,min(.8,glow*.7)*(1.-string));

  // the hand: they rise under it, as small round lights, but nothing tears open
  float lift=0.;
  if(uHand.w>.001){
    vec2 o=P.xy-uHand.xy; float g=uHand.w*sq(1.-uLive.w)*exp(-dot(o,o)/(uHand.z*uHand.z)*2.2);
    float cloud=1.-string;
    float paper=1.-max(inkA,inkB); // (a picture stays where it is and turns to light, a few points rise; a word gives way)
    P.z+=g*lo*mix(.06+.30*w2*w2,.03*w2+.30*pow(w2,12.),paper)*cloud;
    P.xy+=o*g*.22*cloud*(1.-paper);
    P.y+=string*g*clamp(uHand.y-uA.y,-1.,1.)*13.;
    lift=min(.6,g*1.1)*cloud; glow+=g*mix(.2,.55,cloud);
  }

  // a photo that is awake: a sculpture of points. The pointer is a lamp in front of it, a small galaxy turns around the lamp.
  // The first 62 % of the list stay the picture (they close the gaps), the others can leave it as lights: nothing ever becomes a hole.
  float live=0., late=0., area=0., burn=0., arc=0., core=0., hue=.5, steep=0., shade=1., rim=0., gleam=0., wide=1., over=1., m=lo, calm0=1.-soft(0.,.3,free), ball=0.;
  if(uLive.w>.001){
    bool one=uNow.x<.5; vec4 box=one?uA:uB; float cell=one?uAs.x:uBs.x, s=uNow.y;
    m=min(box.z,box.w); late=step(.62,(float(gl_VertexID)+.5)*cell*cell/(box.z*box.w));
    float z=one?aP.z:bP.z; vec2 tip=vec2(0.);
    if(uSlope>.5){ float v=floor(z*32767.+.5), h=floor(v/256.), n=v-h*256.; z=h/127.; tip=(vec2(floor(n/16.),mod(n,16.))-8.)/7.; }
    vec2 e=(1.-abs(one?aP.xy:bP.xy))*box.zw*.5/m; float pin=soft(0.,.11,e.x)*soft(0.,.11,e.y); // (the rim stays on its frame)

    // it catches fire where the pointer came in, and the burning edge runs out from there
    float far1=length(abs(uLive.xy-box.xy)+box.zw*.5), way=uLive.z/(far1*1.45+20.), d=length(P.xy-uLive.xy);
    vec2 x1=P.xy/m; float rag=.5+.26*sin(x1.x*9.+sin(x1.y*8.+s*2.)*1.1)*cos(x1.y*10.-s)+.15*sin(x1.x*31.+2.*sin(x1.y*23.))*cos(x1.y*37.-x1.x*9.)+.09*sin(x1.x*83.-x1.y*41.)*cos(x1.y*97.+x1.x*29.);
    float front=uLive.z*.74*(1.-.14*rag)+far1*.8*soft(.74,1.,way);
    live=soft(front,front*.78-m*.05,d)*soft(0.,.4,uLive.w)*calm0;
    float in2=(front*.955-d)/m, when=soft(0.,.07,way)*(1.-soft(.72,.95,way))*calm0*soft(0.,.3,uLive.w); // (a thin torn edge, and embers that stay behind it)
    burn=when*(exp(-sq(in2/.0065))*(.25+.75*soft(.35,.75,rag+.35*(w3-.5)))+step(0.,in2)*exp(-in2*17.)*step(.955,fract(w*419.9+.61))*.9);

    // real depth, and it breathes
    float a=live*pin;
    steep=soft(.62,1.,max(abs(tip.x),abs(tip.y)));
    P.xy+=(vec2(fract(w*71.7),fract(w*193.3))-.5)*cell*(.30+.9*steep)*a;
    P.z+=a*m*((z>0.?.105*tanh(z*2.9):z*.17)+.008*sin(s*1.2+P.x/m*5.+z*3.));
    wide=1.+a*(.34+.85*steep)+live*3.6*pin*(1.-pin); // (larger where they are pulled apart)

    // the ball of light: it swells under the pointer (and goes out when the pointer crosses the frame)
    vec2 in1=(box.zw*.5-abs(uHand.xy-box.xy))/m, o=P.xy-uHand.xy;
    float B=uHand.w*soft(-.09,.06,min(in1.x,in1.y))*live, turn=atan(o.y,o.x);
    float R=uHand.z*1.08, r=length(o)/(R*(1.+.035*sin(turn*3.+s*1.1)+.025*sin(turn*5.-s*1.7)));
    ball=B*max(0.,1.-r*r); float dome=B*sq(max(0.,1.-r*r)), edge=B*exp(-sq((r-.90)/.10));
    area=B*soft(1.04,.62,r);

    // the lamp: it hangs in front of the picture, where the pointer is
    vec3 L=vec3(uHand.xy-P.xy,m*.30-P.z*.5); float l2=dot(L,L); L/=sqrt(l2);
    vec3 N=normalize(vec3(-atanh(clamp(tip,-.93,.93))*.9,1.));
    float near1=1./(1.+l2/(m*m*.20)), on=uHand.w*live*soft(-.25,.05,min(in1.x,in1.y));
    shade=1.+on*(near1*(1.15*max(0.,dot(N,L))-.46)+.34*(1.-near1)*dot(N.xy,L.xy)+min(z,0.)*.08);
    shade=max(shade,mix(.6,.95,soft(.5,.85,bright))); // (what is white stays white, also on the far side of the lamp)
    rim=on*near1*sqrt(near1)*(1.-N.z)*max(0.,dot(normalize(N.xy+1e-4),L.xy))*soft(-.45,.1,z);
    gleam=on*near1*pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),24.);

    P.xy+=o*.25*dome*pin; P.z+=dome*m*.19*pin; // (it swells: towards the viewer, and the outlines with it)
    float w4=fract(w*977.3+.29), w5=fract(w*419.9+.61);
    if(late>.5){
      float go=B*soft(1.06,.60,r+(w4-.5)*.34);
      // most of them: fireflies, each on its own small round above its place, slowly drawn along around the lamp
      float ph=w5*6.283+s*(.5+1.3*w4);
      P.xy+=(vec2(cos(ph),sin(ph))*(1.5+13.*w3*w3*w3)*m/500.+vec2(-o.y,o.x)*.10*sin(s*.7+r*4.+w4))*go*pin;
      P.z+=go*pin*m*(.02+.20*pow(w5,5.));
      lift=max(lift,go);
      if(w4<.24){ // the galaxy: eleven comets and fine dust in one tilted disc around the lamp
        bool dust=w4>.15; float n=floor(w2*11.), c=fract(n*.618+.13), t1=dust?w3*3.6:w3, rr=R*(.24+.083*n), g=soft(0.,1.,B*soft(1.30,.95,r));
        float th=s*(2.5-.16*n)+n*2.05-t1*(1.7+.5*c), flat1=.40+.13*c, ps=-.42+s*.10+c*.22;
        rr+=dust?(w5-.5)*R*.15:0.;
        vec2 q=vec2(cos(th),sin(th)*flat1); q=vec2(q.x*cos(ps)-q.y*sin(ps),q.x*sin(ps)+q.y*cos(ps));
        vec2 T=uHand.xy+q*rr+(vec2(w5,fract(w*613.7))-.5)*(.5+8.*min(1.,t1*t1))*m/500.;
        P.xy=mix(P.xy,T,g); P.z=mix(P.z,m*.13+sin(th)*rr*.6,g);
        float front1=.62+.38*sin(th); // (what runs in front of the lamp is brighter than what runs behind it)
        arc=g*(dust?.16*(1.-t1/3.6)*(.5+w5):sq(1.-t1)*.85)*front1; core=dust?0.:g*soft(.022,0.,t1)*front1; lift=max(lift,g); hue=c;
      } else if(w4<.40){ // a quick hand draws long ribbons behind it
        float v=length(uMove), q=soft(220.,1300.,v)*B*soft(1.75,1.0,r), n=floor(w2*6.), t1=w3;
        vec2 dir=uMove/max(v,1.), T=uHand.xy-dir*min(v,2000.)*t1*.17+vec2(-dir.y,dir.x)*((n-2.5)*.030*(1.-t1*.5)+.045*t1*sin(t1*6.+n*1.9+s*3.))*m*(.5+t1)+(vec2(w5,fract(w*613.7))-.5)*(1.+10.*t1)*m/500.;
        P.xy=mix(P.xy,T,q); P.z=mix(P.z,m*.10*(1.-t1),q); arc=q*sq(1.-t1)*.8; core=q*soft(.03,0.,t1); lift=max(lift,q);
      }
      float fire=burn*step(.55,w5); // sparks of the burning edge
      P.xy+=vec2(cos(w*400.),sin(w*400.)-.6)*fire*pin*m*.075*w4*w4*w4; P.z+=fire*pin*m*.16*w3*w3; lift=max(lift,fire);
      vec2 x=abs(P.xy-box.xy)-box.zw*.5; over=1.-soft(-.005,.022,max(x.x,x.y)/m)*.93; // (only single sparks fly over the frame)
    }
    glow+=edge*.95*(1.-.92*bright);
  }

  // depth: the figure towards the viewer, what is behind it away
  float spread=free*free*(3.-2.*free);
  P.z+=spread*C*((depth>0.?depth*.40:depth*.85)+(w3-.5)*(w3-.5)*(w3-.5)*1.1+.05*sin(uNow.y*.6+w*6.3));
  vec2 mid=mix(uA.xy,uB.xy,j);
  float unit=lo*.30;
  P.xy=mid+(P.xy-mid)*(1.+vec2(.22,.62)*bell*soft(1.,.6,uView.x/uView.y)); // (a tall window: the cloud fills more of it)
  P.y+=(uView.y*.5-mid.y)*bell*.55*soft(1.,.6,uView.x/uView.y);
  vec3 flow=current(vec3((P.xy-mid)/unit,P.z/(unit*2.2)+uNow.x*1.4),uNow.y);
  P+=flow*vec3(1.,1.,1.6)*lo*.035*lift*(1.-max(inkA,inkB))*(1.-min(1.,uLive.w*20.));
  P+=flow*unit*spread*mix(spread,1.,.25)*mix(.32,.70,soft(.1,.7,far/uView.y))*mix(1.,.5,mix(inkA,inkB,j))*vec3(1.,1.,1.4)*(.94+.10*w2+.6*pow(w2,14.));
  float still=mix(uAs.z,uBs.z,j);
  if(still>.001) P.z+=still*lo*.10*sin(uNow.y*.9+P.x/lo*5.+depth*2.)*(1.-spread);

  if(uNow.z>.001){ float i1=uNow.z; P.z-=i1*C*(1.1+2.6*w2); P.xy=mid+(P.xy-mid)*(1.+i1*(.9+w3)); }
  float burst=uNow.w;
  if(burst>.001){ P.z+=burst*C*(.30+1.2*w2); P.xy=mid+(P.xy-mid)*(1.+burst*.9*w3); free=max(free,min(1.,burst*3.)); }

  free=max(free,lift);
  // sparks that leave the edges of a picture at rest
  float calm=1.-soft(0.,.08,free), spark=0.;
  bool isSpark=calm>.5&&uRest.w>.01&&((uNow.x>.5?eB:eA)<.05&&uInk.y<.5?w2>.955:w2>mix(1.,.9965,uInk.y));
  if(isSpark){
    float age=fract(uNow.y*(.10+.09*w3)+w*17.);
    vec2 n=normalize(P.xy-mid+vec2(.01)); vec3 f=current(vec3(P.xy/unit*1.3,w*3.),uNow.y*.6);
    P.xy+=(n*.55+f.xy*.8+vec2(0.,-.35))*age*lo*.13; P.z+=age*lo*.25*(w3+.1);
    spark=soft(0.,.12,age)*soft(1.,.35,age)*uRest.w;
  }
  if(uRest.x>.5&&!isSpark){ away(); return; }

  // the eye
  float word=mix(wordA,wordB,j);
  vec2 turned=mix(uTilt,.24*tanh(uTilt/.24),min(1.,uLive.w*3.)); // (the figure is never pulled far out of its place)
  P.xy+=(turned*(1.+word)+word*vec2(.15*sin(uNow.y*.41),.07+.07*cos(uNow.y*.33)))*P.z; // (a word turns a little by itself)
  float near=P.z/C;
  if(near>.93){ away(); return; }
  float k=1./(1.-near);
  vec2 eye=mix(uView*.5,mid,.6), S=eye+(P.xy-eye)*k;
  gl_Position=vec4(S.x/uView.x*2.-1.,1.-S.y/uView.y*2.,live*calm0>fract(w*733.1)?clamp(-near*.55-.06*lift*late+.012*steep,-.98,.98):-.99,1.); // (the engine lets what is in front hide what is behind, only while a photo is awake; the others are in front of all: as without it)

  vec3 col=mix(aC.rgb,bC.rgb,j);
  float keep=mix(la*uAs.w,lb*uBs.w,j);
  float fly=isSpark?1.:soft(0.,.45,free);
  float cell=mix(uAs.x,uBs.x,j)*k;
  // in flight: most points are faint, a few are bright. Out of focus: larger and fainter
  float star=pow(w3,60.)*soft(.12,.5,bright);
  float blur=clamp(abs(near-.04)*1.5-.12,0.,1.6);
  float size=(.90+.35*w2+.9*pow(w2,9.)+star*3.6)*clamp(lo/700.,1.12,1.3)*clamp(k,.6,2.1)*(1.+blur*1.1);
  float power=(.12+pow(bright,1.25)*(.38+1.5*w2*w2*w2*w2)+star*2.)*soft(.015,.16,bright)/(1.+blur*1.8);
  power*=depth>0.?1.+depth*.5:1.+depth*.55;     // what is behind gives way
  power*=soft(.93,.55,near)*mix(2.,1.35,soft(500.,900.,lo))*mix(1.,.5,max(uInk.x,uInk.y))*mix(1.,mix(.15,.36,soft(500.,900.,lo)),mix(inkA,inkB,j)*(1.-.5*free)); // (a phone's points are finer: stronger; on the way to a word there is text to be read in front of it: weaker)
  float g1=dot(col,vec3(.3,.59,.11));
  vec3 lively=max(vec3(0.),mix(vec3(g1),col,1.6));
  // light without a photo, at rest: most points faint, some bright, and a shimmer that wanders through a word
  float sweep=sin(P.x/uView.x*5.-uNow.y*.8+P.y/uView.y*3.); sweep=max(0.,sweep); sweep*=sweep*sweep;
  float letters=still>.1?1.+.6*w2*w2:.34+2.4*pow(w2,5.)+sweep*(.35+1.6*w3*w3);
  if(word>.01){ // light runs through the letters in veins, and streaks of the colours of the picture the points come from
    vec3 v=current(vec3(P.xy/unit*1.5,2.),uNow.y*1.7), tone=aC.rgb/max(.22,max(aC.r,max(aC.g,aC.b)));
    float vein=exp(-abs(v.x+.35*v.y)*5.), body=mix(.16,1.,layer*layer*layer);
    letters=mix(letters,(.9+.3*w2+1.5*vein+sweep*1.8)*body*mix(2.,1.6,soft(500.,900.,lo)),word);
    col=mix(col,mix(bC.rgb,mix(vec3(dot(tone,vec3(.3,.59,.11))),tone,1.5),.75*soft(-.1,.7,v.z+.35*(w2-.5)))*mix(vec3(.45,.62,1.),vec3(1.),layer),word*(1.-fly));
  }
  float I=mix(mix(1.,letters,ink),power,fly);
  I*=1.+glow*1.3+uRest.z*.28*max(fly,ink);
  // very large and very faint ones: the glow in the picture's own colours that hangs in the air between the others
  if(live>.001){ // lights of the sculpture: many fine ones, few with a core; where the picture is dark faint stars in its own colours
    float u=clamp(m/480.,.85,1.5), night=soft(.24,.06,bright), few=step(.90,w3), p=fly*late;
    vec3 pure=col/max(.04,max(col.r,max(col.g,col.b)));
    size=mix(size,(1.30+.75*w2+1.5*pow(w2,10.)+few*night*.5+arc*.55+core*2.6)*u*clamp(k,.7,1.9),p);
    float fine=pow(bright,.9)*mix(.50+2.1*w2*w2,.10+3.4*w2*w2*w2*w2,soft(.4,.8,bright))*(.80+.55*sin(uNow.y*(2.+4.*w3)+w*90.))+star*1.8+few*night*(.16+.34*w2)*(.7+.3*sin(uNow.y*2.+w*90.));
    float line=min(1.,arc*9.);
    I=mix(I,mix(fine,0.,line)+arc*.85+core*1.5,p)*mix(1.,max(shade,mix(0.,1.,p)),1.-line); star=mix(star,max(star,min(1.,core+arc*.15)),p);
    if(late>.5&&area>.01&&arc<.001&&bright>.3&&fract(w*87.3)>.975){ float h=area*fly; size=mix(size,m*.085,h); I=mix(I,.050*bright*sqrt(bright)*ball*2.,h); star*=1.-h; } // (the air glows between them)
    lively=mix(lively,mix(pure,mix(vec3(.55,.74,1.),vec3(1.,.93,.86),hue),.15+.55*step(.001,arc)),p*max(few*night,min(1.,arc*9.))); lively=mix(lively,vec3(1.),min(1.,core));
    float firm=1.-fly, white=soft(.45,.85,bright), g5=fract(w*419.9+.61);
    I*=1.-firm*area*mix(.50,.10,white);
    I*=1.+firm*live*mix((w2-.5)*.34+.9*pow(w3,14.),.05-.20*step(.86,g5)+.12*w2,white)*(1.-area); // (all of it is made of fine points, as bright as the photo)
    float warm=step(col.b+.004,col.r); if(warm>.5) col*=mix(vec3(1.),vec3(1.,.90,.76),white*firm*area*(1.-w3)); // (white that glows, not grey)
    I*=mix(1.,mix(.48+1.15*w2*w2,mix(.26,.55,warm)+1.1*w3*w3,white),firm*area); // (under the lamp they sparkle)
    lively*=mix(vec3(1.),vec3(1.06,1.,.92),white*p*(1.-line)*step(col.b,col.r));
    vec3 fire=mix(vec3(1.,.50,.20),vec3(1.,.93,.84),burn*burn), cold=mix(pure,vec3(.80,.90,1.),.65);
    vec3 more=(cold*(rim*.75+gleam*.10*bright)+fire*burn*(.10+2.2*w2*w2*w2))*(1.-fly*.3);
    col+=more/max(I,.25); lively+=more/max(I,.25);
    I*=over;
  }
  if(w2>.986&&!isSpark&&near<.6&&live<.001){ size=mix(size,lo*mix(.075,.05,soft(500.,900.,lo)),spread); I=mix(I,mix(.06,.032,soft(500.,900.,lo))*(.4+.6*spread)*pow(bright,.8)*soft(.02,.2,bright),fly); star=0.; }
  if(isSpark){ I=spark*(.35+1.3*bright); size=(1.1+1.5*w3)*clamp(lo/700.,.9,1.3); }
  I*=mix(1.,keep,isSpark?0.:1.)*(1.-uNow.z*.92)*(1.-soft(.35,1.,burst));
  float rest=mix(cell*uDots*(wide+.62*area*(1.-late))+mix(1.,.55,live),max(1.6,cell*uDots*mix(2.05,1.5,soft(500.,900.,lo))),ink);
  float px=mix(rest,max(1.15,size*uDots),isSpark?1.:soft(0.,.5,free));
  gl_PointSize=min(px,120.);
  vC=vec4(mix(col,lively,fly)*I,(1.-soft(0.,.5,fly))*min(1.,keep*2.)*(isSpark?0.:1.)*(1.-ink));
  vS=vec2(max(fly,ink),star*fly);
}`,e=`#version 300 es
precision mediump float;
in vec4 vC; in vec2 vS;
out vec4 o;
void main(){
  float s=1.;
  if(vS.x>.01){
    vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p);
    float body=max(0.,1.-r), star=body*body*body*.34+pow(max(0.,1.-r*6.),2.);
    s=mix(1.,mix(body*body*1.5,star*1.5,min(1.,vS.y*2.)),min(1.,vS.x*1.25));
    if(s<.004) discard;
  }
  o=vec4(vC.rgb*s,vC.a*s);
}`,f=["uView","uDots","uA","uB","uAs","uBs","uAk","uBk","uInk","uNow","uRest","uHand","uTilt","uLamp","uBeam","uPulse","uLive","uMove","uTrail","uSlope"],g=3/255;function h(a){let b=a.getContext("webgl2",{alpha:!1,antialias:!1,depth:!0,stencil:!1,powerPreference:"high-performance"});if(!b)return null;let c=b.getExtension("WEBGL_debug_renderer_info");if(/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(b.getParameter(c?c.UNMASKED_RENDERER_WEBGL:b.RENDERER))))return null;let h=(a,c)=>{let d=b.createShader(a);return b.shaderSource(d,c),b.compileShader(d),d},i=b.createProgram(),j=h(b.VERTEX_SHADER,d),k=h(b.FRAGMENT_SHADER,e);if(b.attachShader(i,j),b.attachShader(i,k),b.linkProgram(i),!b.getProgramParameter(i,b.LINK_STATUS))return b.isContextLost()||console.warn("light:",b.getShaderInfoLog(j)||b.getShaderInfoLog(k)||b.getProgramInfoLog(i)),null;let l=Object.fromEntries(f.map(a=>[a,b.getUniformLocation(i,a)]));b.bindVertexArray(b.createVertexArray());for(let a=0;a<4;a+=1)b.enableVertexAttribArray(a);b.useProgram(i),b.disable(b.DEPTH_TEST),b.enable(b.BLEND),b.blendFunc(b.ONE,b.ONE_MINUS_SRC_ALPHA),b.clearColor(g,g,g,1);let m=1,n=1,o=1,p=null,q=null,r=(a,c)=>{b.bindBuffer(b.ARRAY_BUFFER,a.buffer),b.vertexAttribPointer(c,4,b.SHORT,!0,12,0),b.vertexAttribPointer(c+1,4,b.UNSIGNED_BYTE,!0,12,8)},s=(a,c,d,e,f)=>{b.uniform4f(d,a.box[0]+a.box[2]/2,a.box[1]+a.box[3]/2,a.box[2],a.box[3]),b.uniform4f(e,c*a.box[2],a.round,a.relief,a.dim),b.uniform4f(f,a.disc,a.wave,a.beams,a.loose)};return{load(a){if(b.isContextLost())return null;let c=b.createBuffer();if(!c)return null;let d=new ArrayBuffer(288e3),e=new Int16Array(d),f=new Uint8Array(d),{place:g,colour:h}=a;b.bindBuffer(b.ARRAY_BUFFER,c),b.bufferData(b.ARRAY_BUFFER,12*a.count,b.STATIC_DRAW);let i=0;return{set:{buffer:c,count:a.count,cell:a.cell,aspect:a.aspect},step:()=>{let d=Math.min(24e3,a.count-i);for(let a=0,b=4*i,c=0,j=8;a<d;a+=1,b+=4,c+=6,j+=12)e[c]=(2*g[b]-1)*32767,e[c+1]=(2*g[b+1]-1)*32767,e[c+2]=32767*g[b+2],e[c+3]=(2*g[b+3]-1)*32767,f[j]=h[b],f[j+1]=h[b+1],f[j+2]=h[b+2],f[j+3]=h[b+3];return b.bindBuffer(b.ARRAY_BUFFER,c),b.bufferSubData(b.ARRAY_BUFFER,12*i,f,0,12*d),(i+=d)>=a.count}}},free(a){b.deleteBuffer(a.buffer),p=q=null},size(b,c,d){let e=Math.round(b*d),f=Math.round(c*d);(a.width!==e||a.height!==f)&&(a.width=e,a.height=f),n=b,o=c,m=d},draw(c,d,e){b.viewport(0,0,a.width,a.height),b.clear(b.COLOR_BUFFER_BIT|b.DEPTH_BUFFER_BIT),c!==p&&r(p=c,0),d!==q&&r(q=d,2);let f=Math.sqrt(1/e.share);b.uniform2f(l.uView,n,o),b.uniform1f(l.uDots,m),s(e.a,c.cell*f,l.uA,l.uAs,l.uAk),s(e.b,d.cell*f,l.uB,l.uBs,l.uBk),b.uniform2f(l.uInk,e.a.ink,e.b.ink),b.uniform4f(l.uNow,e.t,e.seconds,e.intro,e.burst),b.uniform4f(l.uRest,+!!e.covered,e.spin,e.beat,e.sparks),b.uniform4f(l.uHand,...e.hand),b.uniform2f(l.uTilt,...e.tilt),b.uniform2f(l.uLamp,...e.lamps),b.uniform4f(l.uBeam,...e.beam),b.uniform4fv(l.uPulse,e.pulses),b.uniform4f(l.uLive,...e.live),b.uniform2f(l.uMove,...e.move),b.uniform4fv(l.uTrail,e.trail),b.uniform1f(l.uSlope,1);let g=Math.floor(Math.min(c.count,d.count)*e.share);if(e.live[3]>0){let a=Math.floor(.62*g);b.enable(b.DEPTH_TEST),b.depthFunc(b.LEQUAL),b.drawArrays(b.POINTS,0,a),b.depthMask(!1),b.drawArrays(b.POINTS,a,g-a),b.depthMask(!0),b.disable(b.DEPTH_TEST)}else b.drawArrays(b.POINTS,0,g)},clear(){b.clear(b.COLOR_BUFFER_BIT)},end(){b.getExtension("WEBGL_lose_context")?.loseContext()}}}let i=(a,b)=>b*Math.tanh(a/b),j=[[1,1],[1,.62],[.9,.5],[.8,.36]];function k(a){let b=navigator,c=b.deviceMemory,d=b.hardwareConcurrency||8;return a?void 0===c?{pixels:22e5,points:1e5,sharp:2.6}:c<=3||d<=4?{pixels:115e4,points:6e4,sharp:2.6}:c<=4?{pixels:15e5,points:8e4,sharp:2.6}:{pixels:22e5,points:11e4,sharp:2.6}:{pixels:52e5,points:void 0!==c&&(c<=4||d<=4)?16e4:22e4,sharp:2}}var l=a.i(23266);let m=new Map,n=0;async function o(a){let b=await (0,l.T)(a);for(;;){let a=performance.now()+5;do{let a=b.next();if(a.done)return a.value}while(performance.now()<a)await new Promise(a=>setTimeout(a,0))}}function p(){for(let[a,{job:c,done:d,fail:e}]of(b?.terminate(),b=null,m))m.delete(a),o(c).then(d,e)}let q=new Map,r=(c,d,e)=>{let f,g=(f="picture"===c.kind?`${c.src}@${c.focus.toFixed(3)}~${c.depth??""}`:"text"===c.kind?`"${c.text}"`:"wave",`${c.kind} ${f} ${d.toFixed(3)} ${e}`),h=q.get(g);if(h)return q.delete(g),q.set(g,h),h;let i=(async()=>{let f,h;if("picture"===c.kind){let a=a=>new URL(a,location.href).href;f={kind:"picture",src:a(c.src),focus:c.focus,depth:c.depth&&a(c.depth),aspect:d,count:e}}else f="text"===c.kind?{kind:"text",pixels:await async function(a,b){let c=getComputedStyle(document.documentElement).getPropertyValue("--inter").trim()||"Inter, sans-serif",d=a=>`600 ${a}px ${c}`;try{await document.fonts.load(d(100),a)}catch{}let e=b>=1?1400:Math.max(200,Math.round(1400*b)),f=Math.max(40,Math.round(e/b)),{canvas:g,pen:h}=(0,l.Y)(e,f);h.font=d(200);let i=[...a],j=[],k=0;i.forEach((a,b)=>{j.push(k);let c=i[b+1];k+=(c?h.measureText(a+c).width-h.measureText(c).width:0)-10});let m=1/0,n=-1/0,o=0,p=0;i.forEach((a,b)=>{let c=h.measureText(a);m=Math.min(m,j[b]-c.actualBoundingBoxLeft),n=Math.max(n,j[b]+c.actualBoundingBoxRight),o=Math.max(o,c.actualBoundingBoxAscent),p=Math.max(p,c.actualBoundingBoxDescent)});let q=.995*Math.min(e/(n-m),f/(o+p));h.font=d(200*q),h.fillStyle="#fff",h.textBaseline="alphabetic";let r=(e-(n-m)*q)/2-m*q,s=(f-(o+p)*q)/2+o*q;i.forEach((a,b)=>h.fillText(a,r+j[b]*q,s));let{data:t}=h.getImageData(0,0,e,f);return g.width=g.height=1,{data:t,w:e,h:f}}(c.text,d),aspect:d,count:e}:{kind:"wave",aspect:d,count:e};return{key:g,...await (h=f,new Promise((c,d)=>{let e=function(){if(void 0!==b)return b;try{(b=a.r(35523)(Worker,{type:"module"})).onmessage=({data:a})=>{let b=m.get(a.id);b&&(m.delete(a.id),a.made?b.done(a.made):o(b.job).then(b.done,b.fail))},b.onerror=p,b.onmessageerror=p}catch{b=null}return b}();if(!e)return void o(h).then(c,d);let f=++n;m.set(f,{job:h,done:c,fail:d}),e.postMessage({id:f,job:h})}))}})();for(let a of(q.set(g,i),i.catch(()=>q.delete(g)),q.keys())){if(q.size<=10)break;q.delete(a)}return i},s=(a,b=0,c=1)=>Math.max(b,Math.min(c,a)),t=(a,b,c)=>{let d=s((c-a)/(b-a));return d*d*(3-2*d)},u=1.7;a.s(["startStage",0,function(a){let b,d,e,f,g,l,m,n,o=document.documentElement,p=window.matchMedia("(max-width: 767.98px)"),q=p.matches,v=k(q),w=v.points,x=(b=[],d=0,e=0,f=0,g=6,l=performance.now()+3500,m=a=>{d=Math.max(0,Math.min(j.length-1,a)),[n.q,n.share]=j[d],b.length=e=f=0},n={q:1,share:1,step(a,c){if(a<=0||a>.25||c<l||(b.push(1e3*a),b.length<40))return;let h=Math.max(8,[...b].sort((a,b)=>a-b)[12]),i=b.reduce((a,b)=>a+b,0),k=b.filter(a=>a>1.6*h&&a>20).length/40;b.length=0;let n=k>.33||i/40>42;e=n?e+1:0,f=n?0:f+i/1e3,e>=2&&d<j.length-1?(m(d+1),g=Math.min(90,1.6*g)):d>0&&f>g&&m(d-1)},spare(a,c=1500){l=Math.max(l,a+c),b.length=e=0}}),y,z=null,A=!1,B=[],C=[],D=[],E=c.T.pick,F=c.T.play,G=1,H=1,I=0,J={kind:"wait",a:null,b:null,t:0,long:1},K=new Map,L=null,M="",N=!1,O=0,P=!1,Q=[],R=new Float32Array(12),S=[],T=new Float32Array(20),U=[0,0],V=0,W=0,X=null,Y=0,Z=!1,$=0,_=null,aa=null,ab=0,ac=0,ad=0,ae=0,af=1,ag=50*Math.random(),ah=a=>{let b=a.dataset,c=b.src?{kind:"picture",src:b.src,focus:b.focus?Number(b.focus):.5,depth:b.depth||void 0}:b.text?{kind:"text",text:b.text}:void 0!==b.wave?{kind:"wave"}:null;return c?{el:a,source:c,name:b.swarm??"",id:JSON.stringify(c),photo:void 0!==b.photo,hand:void 0!==b.hand||"hero"===b.swarm,disc:"disc"===b.shape,wave:"wave"===c.kind,beams:void 0!==b.beams,beam:"beam"===b.enter,pick:void 0!==b.pick,dim:b.dim?Number(b.dim):1,loose:"cloud"===b.shape?.72:b.loose?Number(b.loose):0,rest:null,box:{x:0,y:0,w:0,h:0},own:null,round:0,set:null,key:"",failed:!1,odd:0,turning:0,lit:-1,hole:0,from:[.5,.5],life:0,soft:!1,state:"",gone:!1}:null},ai=(a,b)=>{.004>Math.abs(b-a.lit)&&b>.002&&1!==b||b!==a.lit&&(a.lit=b,a.el.style.setProperty("--lit",b.toFixed(3)))},aj=(a,b)=>{b!==a.state&&(a.state=b,b?a.el.dataset.awake=b:delete a.el.dataset.awake)},ak=a=>{a.hole=a.life=0,a.soft=!1,aj(a,"")},al=()=>{let a=[...document.querySelectorAll("[data-swarm]")].map(a=>{let b=ah(a),c=b&&B.find(c=>c.el===a&&c.id===b.id);return b&&c?(Object.assign(c,{name:b.name,photo:b.photo,hand:b.hand,disc:b.disc,beams:b.beams,beam:b.beam,pick:b.pick,dim:b.dim,loose:b.loose}),c):b}).filter(a=>null!==a);for(let b of B)a.includes(b)||(b.gone=!0,ak(b));for(let b of a)b.lit<0&&b.photo&&ai(b,0);B=a,am()},am=()=>{let b=a.getBoundingClientRect();G=b.width||window.innerWidth,H=b.height||window.innerHeight,I=Math.max(0,o.scrollHeight-window.innerHeight);let c=window.scrollY,d=B.filter(a=>{let b=a.el.getBoundingClientRect();if(b.width<2||b.height<2)return!1;let d=getComputedStyle(a.el);a.round=parseFloat(d.borderTopLeftRadius)||0,a.rest=null;let e=q?a.el.closest("[data-track]"):null;if(e){let d=a.el;for(;d&&d!==e&&"sticky"!==getComputedStyle(d).position;)d=d.parentElement;if(d&&d!==e){let e=getComputedStyle(d),f=d.parentElement,g=f.getBoundingClientRect(),h=getComputedStyle(f),i=d.getBoundingClientRect(),j=parseFloat(e.top)||0,k=g.top+c+(parseFloat(h.paddingTop)||0)+(parseFloat(h.borderTopWidth)||0)+(parseFloat(e.marginTop)||0)-j,l=Math.max(k,g.bottom+c-(parseFloat(h.paddingBottom)||0)-(parseFloat(e.marginBottom)||0)-d.offsetHeight-j)-k,m=Number(a.el.dataset.from??0),n=Number(a.el.dataset.to??.35);a.rest=[k+m*l,k+n*l],a.box={x:b.left,y:b.top-i.top+j,w:b.width,h:b.height}}}return a.rest||(a.box={x:b.left,y:b.top,w:b.width,h:b.height}),!0});C=[];for(let a=0;a<d.length;a+=1){if(!d[a].pick){C.push(d[a]);continue}let b=a;for(;b+1<d.length&&d[b+1].pick;)b+=1;let c=d.slice(a,b+1);C.push(c.find(a=>a.name===E)??c.find(a=>a===J.b)??c[0]),a=b}an(),aD()},an=()=>{if(!q)return;let a=window.scrollY;D=C.map(b=>{if(b.rest)return[b.rest[0],b.rest[1]];let c=b.box.y+b.box.h/2+a;return[Math.min(c-.8*H,I-3),c-.12*H]});for(let a=0;a+1<D.length;a+=1){let b=D[a],c=D[a+1];c[0]-b[1]<80&&(C[a].rest?c[0]=b[1]+80:b[1]=Math.max(b[0],c[0]-.45*H)),c[1]=Math.max(c[1],c[0])}},ao=a=>a.box.w/Math.max(1,a.box.h),ap=a=>`${a.id} ${ao(a).toFixed(2)}`,aq=(a,b=u)=>{Object.assign(J,{kind:"intro",a:a,b:a,t:0,long:b})},ar=a=>{let b=Math.hypot(Math.max(a.from[0],1-a.from[0])*a.box.w,Math.max(a.from[1],1-a.from[1])*a.box.h);return a.hole*a.hole*(3-2*a.hole)*(1.45*b+20)},as=(a,b,c)=>b>a.box.x&&b<a.box.x+a.box.w&&c>a.box.y&&c<a.box.y+a.box.h,at=a=>(a-$>90&&($=a,Z=!!document.elementFromPoint(aF.aim[0],aF.aim[1])?.closest("dialog, .top, .menu, .player")),Z),au=a=>Math.round(a*window.devicePixelRatio)/window.devicePixelRatio,av=a=>{let b=aw(a);return"fly"===J.kind&&(b.box[1]=s(b.box[1],-(.8*b.box[3]),H-.2*b.box[3])),b},aw=a=>({box:[a.photo&&(a.rest||a.lit>0)?au(a.box.x):a.box.x,a.photo&&(a.rest||a.lit>0)?au(a.box.y):!q||a.rest||a.gone?a.box.y:Math.min(a.box.y,window.innerHeight-a.box.h-64),a.box.w,a.box.h],round:a.round*(a.photo&&!a.gone&&a.el.offsetWidth?a.box.w/a.el.offsetWidth:1),relief:a.photo?0:"picture"===a.source.kind?.16:.05*!a.wave,dim:a.dim,disc:a.turning*a.turning*(3-2*a.turning),wave:+!!a.wave,beams:+!!a.beams,loose:a.loose,ink:+!a.photo}),ax=0,ay=0,az=0,aA=performance.now(),aB=-1,aC=a=>{if(ax=0,A||!z)return;let b=ay?Math.min(.1,(a-ay)/1e3):1/60;ay=a,window.scrollY!==aB&&(aB=window.scrollY,aA=a),(a=>{let b=!1;for(let c of B){if(c.gone||q&&c.rest||!(C.includes(c)||c===J.a||c===J.b))continue;let d=c.el.getBoundingClientRect(),e=window.scrollY;if(!(d.width<2))if(c.photo)c.box={x:d.left,y:d.top,w:d.width,h:d.height};else{let f={x:d.left,y:d.top+e,w:d.width,h:d.height};c.own??={...f};let g=1-Math.exp(-(7*a)),h=c.own,i=Math.abs(f.y-h.y)+Math.abs(f.h-h.h)+Math.abs(f.w-h.w);i>.4&&(b=!0),h.x+=(f.x-h.x)*g,h.y+=(f.y-h.y)*(i<.4?1:g),h.w+=(f.w-h.w)*g,h.h+=(f.h-h.h)*g,c.box={x:h.x,y:h.y-e,w:h.w,h:h.h}}}b&&(aA=performance.now(),q&&an())})(b);let c=(()=>{let a=C.length,b=window.scrollY;if(a<2)return 0;if(q){for(let c=0;c<a;c+=1){if(b<D[c][0])return 0===c?0:c-1+s((b-D[c-1][1])/Math.max(1,D[c][0]-D[c-1][1]));if(b<=D[c][1])return c}return a-1}let c=window.innerHeight,d=I<.9*c?c*(.3+.7*(I>0?b/I:0)):c*(.5-.3*(1-t(0,.4*c,b))+.5*(1-t(0,.45*c,I-b))),e=C.map(a=>a.box.y+a.box.h/2-d);if(e[0]>=0)return 0;for(let b=0;b+1<a;b+=1)if(e[b+1]>0)return b+s((-e[b]/Math.max(1,e[b+1]-e[b])-(b?.27:.12))/(b?.46:.54));return a-1})();if(((a,b)=>{if(!z)return;if(L){L()&&(L=null);return}let c=performance.now(),d=(a=>{let b=C.map((b,c)=>({s:b,far:Math.abs(c-a)})).filter(a=>a.far<2.6||C.length<=7);b.sort((a,b)=>a.far-b.far);let c=b.map(a=>a.s);for(let a of B)a.pick&&!c.includes(a)&&c.some(a=>a.pick)&&a.box.w>1&&c.push(a);return c})(a);for(let a of d){if(a.set&&Math.abs(ao(a)/a.set.aspect-1)>.02&&Number.isFinite(a.set.aspect)?a.odd+=b:a.odd=0,a.set&&a.odd<.3){let b=K.get(a.key);b&&(b.used=c);continue}let d=ap(a),e=K.get(d);if(e){a.set=e.set,a.key=d,e.used=c,a.odd=0;continue}if(M||a.failed)continue;M=d;let f=z,g=ao(a);r(a.source,g,w).then(a=>{if(A||f!==z)return;let b=z.load(a);if(aD(),!b){M="";return}b.set.aspect=g,L=()=>!!b.step()&&(K.set(d,{set:b.set,used:performance.now()}),M="",!0)},()=>{M="",a.failed=!0,aD()})}let e=q?9:14;if(K.size>e){let a=new Set([J.a?.set,J.b?.set,...d.map(a=>a.set)]),b=[...K].filter(([,b])=>!a.has(b.set)).sort((a,b)=>a[1].used-b[1].used)[0];if(b){for(let a of(K.delete(b[0]),B))a.set===b[1].set&&(a.set=null);z.free(b[1].set)}}})(c,b),!N&&C.length){let b,c,d=(b=document.querySelector(".opening"),(c=b?.getAnimations?.().find(a=>"curtain-up"===a.animationName))&&"finished"!==c.playState?performance.now()+Number(c.effect?.getTiming().delay??0)-Number(c.currentTime??0):0);N=!0,O=d?d+260:a,P=d<a-400}let d=J.t,e=J.kind;((a,b,c)=>{let d=C[Math.round(a)];if("wait"===J.kind){if(!J.a){if(!d?.set||!N||c<O)return;P&&d.photo?Object.assign(J,{kind:"scroll",a:d,b:d,t:0}):aq(d);return}if(d&&d===J.a)J.kind="scroll";else{var e;d?.set&&(e=Math.hypot(d.box.x-J.a.box.x,d.box.y-J.a.box.y)>.25*H?1.15:.95,J.b=d,J.t=0,J.kind="fly",J.long=e)}return}if("intro"===J.kind||"fly"===J.kind){J.t=Math.min(1,J.t+b/J.long*(d&&(d!==J.b||Math.abs(a-Math.round(a))>.08)?1.8:1)),J.t>=1&&Object.assign(J,{a:J.b,t:0,kind:C.includes(J.b)?"scroll":"wait"});return}if("hurry"===J.kind){let a=J.t<.5?0:1;J.t=a?Math.min(1,J.t+3.4*b):Math.max(0,J.t-3.4*b),J.t===a&&Object.assign(J,{a:a?J.b:J.a,b:a?J.b:J.a,t:0,kind:"wait"});return}let f=C.indexOf(J.a),g=C.indexOf(J.b),h=f+(f===g?0:J.t),i=a-h;if(f<0||g<0||f!==g&&g!==f+1||Math.abs(i)>1.75){J.kind=f===g||J.t<.03||J.t>.97?"wait":"hurry","wait"===J.kind&&Object.assign(J,{a:J.t>.5?J.b:J.a,b:J.t>.5?J.b:J.a,t:0});return}let j=i*(1-Math.exp(-b/(q?.11:.14))),k=b*(1.6+1.8*Math.abs(i)),l=6e-4>Math.abs(i)?a:h+s(j,-k,k),m=Math.min(C.length-1,Math.floor(l)),n=Math.min(C.length-1,m+1);!(l>m)||C[m].set&&C[n].set||(l=C[m].set?m:n);let o=Math.max(0,Math.min(C.length-2,Math.floor(l)));Object.assign(J,{a:C[o],b:C[Math.min(C.length-1,o+1)],t:l-o})})(c,b,a);let f=J.t!==d||J.kind!==e||"intro"===J.kind||"fly"===J.kind||"hurry"===J.kind;f&&(aA=a);let g=J.t<.5?J.a:J.b,h=!!g&&aF.on&&as(g,aF.aim[0],aF.aim[1]),i=!!_&&!!g?.photo&&!h&&(g.el.contains(_)||!!g.el.closest(".card")?.contains(_));for(aF.step(b,i?[g.box.x+g.box.w*(.5+.05*Math.sin(.7*ag)),g.box.y+g.box.h*(.5+.05*Math.sin(.9*ag+1))]:void 0),ag+=b;Q.length&&a-Q[0].at>2600;)Q.shift();let j=Q.some(b=>a-b.at<1150*Math.min(1,b.power+.3));for(let a of(ab=s(ab+(j?11*b:-(2.6*b))),ae+=(!!F-ae)*(1-Math.exp(-(2.5*b))),ad=ae*Math.exp(-(1.45*ag%1*4.2)),ac+=1.7*b*ae,B))a.disc&&(a.turning=s(a.turning+(F?b/1.1:-b/.8)));let k=0;if(aa){let b=(a-aa.at)/1e3;if(k=s(b/Math.min(.42,aa.long))**1.6,b>aa.long){let a=aa.then&&C.find(a=>a.name===aa.then)||C[Math.round(c)]||J.b;aa=null,k=0,a?.set&&aq(a,1.2)}aA=a}let{a:l,b:m}=J,n="intro"===J.kind?.42+.58*J.t:J.t;for(let a of B){if(!a.photo)continue;let b=0;a===m&&"intro"===J.kind?b=t(.95,1,n):a===l?b=1-t(0,.05,n):a===m&&(b=t(.95,1,n)),q&&a.rest&&a===C[Math.round(c)]?b=Math.min(b,1-t(0,.05,Math.abs(c-Math.round(c)))):q&&a.rest&&(b="scroll"===J.kind?0:b),b*=(1-t(0,1,ab))*(1-t(0,.25,a.turning)),aa&&(b=0),q&&b<.002&&(b=.002),(a.failed||P&&"wait"===J.kind&&!J.a&&a===C[Math.round(c)])&&(b=1),ai(a,b)}let o=n<.5?l:m,p=aF.x,u=aF.y,y=o?.box,E=1-Math.exp(-(9*b)),Z=Math.max(b,.004),$=p-(y?.x??0),ah=u-(y?.y??0),al=o===X;U[0]+=(s((al?$-V:0)/Z,-2600,2600)-U[0])*E,U[1]+=(s((al?ah-W:0)/Z,-2600,2600)-U[1])*E,V=$,W=ah,X=o,al||(S.length=0);let am="intro"===J.kind?1-n:l===m?0:Math.min(n,1-n);q&&o?.rest&&(am=Math.max(am,o===C[Math.round(c)]?Math.abs(c-Math.round(c)):1));let au=!1;for(let c of B){if(!c.photo)continue;let d=c===o&&!!c.set&&!c.failed&&!aa&&c.turning<.3&&am<.38&&(i||h&&aF.ready&&!at(a));if(d&&(au=!0),!d&&0===c.hole&&0===c.life)continue;let e=c.lit<.05;d&&e&&c.hole<1?(c.soft=0===c.life,c.hole=1):d?c.hole=Math.min(1,c.hole+b/.6):e||!(c.lit>.9)&&f||(c.hole=Math.max(0,c.hole-b/.8)),d&&(c.hole<.05||c.hole>.98)&&(c.from=[s((p-c.box.x)/c.box.w),s((u-c.box.y)/c.box.h)]);let g=(c===o?1-t(.05,.38,am):0)*(1-t(0,.3,c.turning))*(1-t(0,1,k)),j=e&&!d?0:t(0,.5,c.hole),l=b/(e||c.soft?.7:.16);if(c.life=Math.min(g,c.life+s(j-c.life,e&&!d?-b/.4:-l,l)),1===c.life&&(c.soft=!1),c.life<.004&&!d&&(e||c.hole<.004)){ak(c);continue}if(c.hole<1){let a=c.el.offsetWidth/c.box.w||1;c.el.style.setProperty("--hx",`${(c.from[0]*c.box.w*a).toFixed(1)}px`),c.el.style.setProperty("--hy",`${(c.from[1]*c.box.h*a).toFixed(1)}px`),c.el.style.setProperty("--hr",`${(ar(c)*a).toFixed(1)}px`)}aj(c,1===c.hole?"full":d?"opens":"closes"),aA=a}if((Y+=(!!au-Y)*(1-Math.exp(-b*(au?9:4.5))))<.002&&(Y=0),l?.set&&m?.set){let c=o?.photo&&!o.gone?o.lit:0,d=c>.995&&(o?.hole??0)===0&&!o?.life,e=d&&!f&&!j&&0===ab;af=s(af+(e&&a-aA>15e3?-(.7*b):1.5*b));let g=e||q&&!f&&!j&&(0===J.t||1===J.t)&&aF.force<.01&&!o?.hole&&!F;if(!g||a-az>27){let e=Math.min(G,H),f=o?.photo?o.life:0,h=f*Y,i=1-c,j=h>0?h/Math.max(h,i):0,r=e*(q?.24:.17),w=[p,u,r+(f?(.3*Math.min(o.box.w,o.box.h)-r)*j:0),aF.force*Math.max(h,i*(1-f*(1-Y)))],A=S[S.length-1];for(f&&au&&(!A||a-A.at>50&&Math.hypot(A.x-$,A.y-ah)>12)&&S.push({x:$,y:ah,at:a,power:s(Math.hypot(U[0],U[1])/900)});S.length>5||S.length&&a-S[0].at>1600;)S.shift();T.fill(0),y&&S.forEach((b,c)=>T.set([b.x+y.x,b.y+y.y,(a-b.at)/1e3,b.power],4*c));let B=aF.force*h,C=B?[.55*s((y.x+y.w/2-p)/y.w,-.5,.5)*B,.4*s((y.y+y.h/2-u)/y.h,-.5,.5)*B]:[0,0];R.fill(0),Q.slice(-3).forEach((b,c)=>R.set([b.x,b.y,(a-b.at)/1e3,b.power],4*c));let D=[.1+.5*Math.sin(.47*ag),-.1+.5*Math.sin(.39*ag+2)];for(let a of[l,m])a.beams&&!a.gone&&(a.el.style.setProperty("--beam-1",D[0].toFixed(4)),a.el.style.setProperty("--beam-2",D[1].toFixed(4)));let E={a:av(l),b:av(m),t:n,covered:d,seconds:ag,spin:ac,beat:ad,burst:k,pulses:R,intro:"intro"===J.kind?(1-t(0,.62,J.t))*(m.beam?.5:1):0,sparks:af*!o?.loose,hand:w,tilt:[aF.tilt[0]+C[0],aF.tilt[1]+C[1]],lamps:D,move:U,trail:T,live:o&&f?[o.box.x+o.from[0]*o.box.w,o.box.y+o.from[1]*o.box.h,ar(o),f]:[0,0,0,0],beam:m.beam&&("intro"===J.kind||"fly"===J.kind)?[m.box.x+m.box.w/2,1.04*H,-(.5*H),1]:[0,0,0,0],share:x.share},F=Math.min(window.devicePixelRatio||1,v.sharp,Math.sqrt(v.pixels/(G*H)))*x.q;z.size(G,H,F),z.draw(l.set,m.set,E),g||x.step(b,a),az=a}if(e&&0===af&&!M)return}ax=requestAnimationFrame(aC)},aD=()=>{ax||A||(ay=0,aA=performance.now(),ax=requestAnimationFrame(aC))},aE=(a=1,b,c)=>{let d=J.t<.5?J.a:J.b;d&&(Q.push({x:b??d.box.x+d.box.w/2,y:c??d.box.y+d.box.h/2,at:performance.now(),power:s(a,0,2)}),Q.length>3&&Q.shift(),aD())},aF=function(a,b){let c={id:-1,x0:0,y0:0,t0:0,far:0},d={on:!1,b:0,g:0,b0:0,g0:0,x:0,y:0},e=0,f=0,g=!0,h=0,j=0,k=0,l=0,m=0,n={x:0,y:0,force:0,on:!1,aim:[0,0],ready:!1,finger:!1,held:-1e9,tilt:[0,0],last:performance.now(),step(a,b){let o=n.on||!!b,p=b?b[0]:e,q=b?b[1]:f;g&&(n.x=p,n.y=q,g=!1);let r=window.scrollY;l=Math.max(l*Math.exp(-(14*a)),(Math.hypot(e-h,f-j)+Math.abs(r-k))/Math.max(a,.004)),h=e,j=f,k=r,m=c.id>=0&&l<240?m+a:0,c.id<0?n.ready=n.on:m>=.13&&(n.ready=!0);let s=1-Math.exp(-(16*a));n.x+=(p-n.x)*s,n.y+=(q-n.y)*s,n.force+=(!!o-n.force)*(1-Math.exp(-a*(o?7:3.2))),!o&&n.force<.002&&(n.force=0,g=!0);let t=1-Math.exp(-(.35*a)),u=1-Math.exp(-(6*a)),v=n.on&&c.id<0;d.b0+=(d.b-d.b0)*t,d.g0+=(d.g-d.g0)*t;let w=d.on?i((d.g-d.g0)*.012,.3):v?-((e/window.innerWidth-.5)*.22):0,x=d.on?i((d.b-d.b0)*.009,.2):v?-((f/window.innerHeight-.5)*.16):0;d.x+=(w-d.x)*u,d.y+=(x-d.y)*u,n.tilt[0]=d.x,n.tilt[1]=d.y},end(){for(let[a,b]of r)window.removeEventListener(a,b);document.documentElement.removeEventListener("mouseleave",q)}},o=(a,c)=>{!n.on&&n.force<.05&&(g=!0),n.on=!0,e=n.aim[0]=a,f=n.aim[1]=c,n.last=performance.now(),b()},p=d=>{for(let e of d.changedTouches){if(e.identifier!==c.id)continue;c.id=-1,n.on=!1,n.ready&&performance.now()-c.t0>450&&(n.held=performance.now()),n.ready=!1;let f=d.target instanceof Element?d.target.closest("a, button, input, textarea, select, label, summary, video, dialog"):null;"touchend"===d.type&&c.far<10&&performance.now()-c.t0<350&&!f&&a(e.clientX,e.clientY),b()}},q=()=>{n.on=!1,b()},r=[["touchstart",a=>{let b=a.changedTouches[0];!(c.id>=0)&&1===a.touches.length&&b&&(Object.assign(c,{id:b.identifier,x0:b.clientX,y0:b.clientY,t0:performance.now(),far:0}),n.finger=!0,n.ready=!1,m=l=0,h=b.clientX,j=b.clientY,k=window.scrollY,o(b.clientX,b.clientY))}],["touchmove",a=>{for(let b of a.changedTouches)b.identifier===c.id&&(c.far=Math.max(c.far,Math.hypot(b.clientX-c.x0,b.clientY-c.y0)),o(b.clientX,b.clientY))}],["touchend",p],["touchcancel",p],["pointermove",a=>{"mouse"===a.pointerType&&(n.finger=!1,o(a.clientX,a.clientY))}],["pointerdown",b=>{"mouse"===b.pointerType&&0===b.button&&(b.target instanceof Element&&b.target.closest("a, button, input, textarea, select, label, dialog, tr")||a(b.clientX,b.clientY))}],["blur",q],["deviceorientation",a=>{if(null===a.beta||null===a.gamma||Math.abs(a.beta)>88)return;let b=((window.screen.orientation?.angle??0)%360+360)%360,[c,e]=90===b?[-a.gamma,a.beta]:270===b?[a.gamma,-a.beta]:[a.beta,a.gamma];d.on||Object.assign(d,{on:!0,b0:c,g0:e}),d.b=c,d.g=e}]];for(let[a,b]of r)window.addEventListener(a,b,{passive:!0});return document.documentElement.addEventListener("mouseleave",q),n}((a,b)=>{let c=J.t<.5?J.a:J.b;c&&a>c.box.x-40&&a<c.box.x+c.box.w+40&&b>c.box.y-40&&b<c.box.y+c.box.h+40&&aE(1,a,b)},()=>aD()),aG=a=>{let b="focusin"===a.type&&a.target instanceof HTMLElement&&a.target.matches(":focus-visible")?a.target:null;b!==_&&(_=b,aD())},aH=(a,b)=>B.some(c=>c.photo&&c.hole>0&&as(c,a,b)),aI=a=>{"mouse"!==a.pointerType&&aF.finger&&aF.ready&&aH(a.clientX,a.clientY)&&a.preventDefault()},aJ=a=>{!(0===a.detail||!aF.finger||performance.now()-aF.held>400)&&aH(a.clientX,a.clientY)&&(a.preventDefault(),a.stopPropagation())},aK=()=>{for(let a of(o.removeAttribute("data-lit"),B))a.el.style.setProperty("--lit","1"),ak(a);aR()},aL=0,aM=a=>{for(let b of(a.preventDefault(),z=null,K.clear(),L=null,M="",[...B,J.a,J.b]))b&&(b.set=null,ak(b),b.gone||ai(b,1));aL=window.setTimeout(aK,5e3)},aN=()=>{if(window.clearTimeout(aL),!(z=h(y)))return aK();Object.assign(J,{kind:"wait",a:null,b:null,t:0}),N=!0,O=0,aD()},aO=new ResizeObserver(()=>am()),aP=new MutationObserver(a=>{a.some(a=>"attributes"===a.type||[...a.addedNodes,...a.removedNodes].some(a=>a instanceof Element&&(a.matches("[data-swarm]")||a.querySelector("[data-swarm]"))))&&al()}),aQ=()=>{v=k(q=p.matches),am()};function aR(){A||(A=!0,cancelAnimationFrame(ax),window.clearTimeout(aL),aO.disconnect(),aP.disconnect(),aF.end(),p.removeEventListener("change",aQ),window.removeEventListener("scroll",aD),window.removeEventListener("focusin",aG),window.removeEventListener("focusout",aG),window.removeEventListener("contextmenu",aI),window.removeEventListener("click",aJ,!0),y.removeEventListener("webglcontextlost",aM),y.removeEventListener("webglcontextrestored",aN),z?.end(),z=null,y.remove(),c.U.pick=a=>void(c.T.pick=a),c.U.play=a=>void(c.T.play=a),c.U.pulse=c.U.burst=()=>{})}return(y=document.createElement("canvas"),a.append(y),z=h(y))?(y.addEventListener("webglcontextlost",aM),y.addEventListener("webglcontextrestored",aN),c.U.pick=a=>{c.T.pick=a,E!==a&&(E=a,am())},c.U.play=a=>{c.T.play=a,F=a,aD()},c.U.pulse=aE,c.U.burst=(a=.9,b)=>{aa={at:performance.now(),long:Math.max(.2,a),then:b},aD()},p.addEventListener("change",aQ),window.addEventListener("scroll",aD,{passive:!0}),window.addEventListener("focusin",aG),window.addEventListener("focusout",aG),window.addEventListener("contextmenu",aI),window.addEventListener("click",aJ,!0),aO.observe(a),aO.observe(document.body),aP.observe(document.body,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["data-swarm","data-src","data-text","data-focus","data-from","data-to","data-pick","data-photo","data-shape","data-loose","data-dim","data-beams"]}),al(),aR):(B=[...document.querySelectorAll("[data-swarm]")].map(ah).filter(a=>null!==a),aK(),()=>{})}],87940)},10914,a=>{"use strict";a.s(["f",0,function(b,c){return(d,e)=>(function(b,c,d,e){let f="SharedWorker"===b.name,g=a.b,h=[d.map(b=>a.h("string"==typeof b?b:b.path,g)).reverse(),a.X,g],i=["NEXT_DEPLOYMENT_ID","NEXT_CLIENT_ASSET_SUFFIX"];for(let a=0;a<i.length;a++)h.push(globalThis[i[a]]);let j=new URL(a.h(c,g),location.origin),k=JSON.stringify(h);return f?j.searchParams.set("params",k):j.hash="#params="+encodeURIComponent(k),new b(j,e?{...e,type:void 0}:void 0)})(d,b,c,e)}])},35523,a=>{a.v(a.r(10914).f("static/chunks/turbopack-worker-1hrsqshz0gfey.js",["static/chunks/44sui9_zbxo8d.js","static/chunks/turbopack-123omaznm2s9b.js","static/chunks/turbopack-2lihmh2pdnr2x.js"]))}]);
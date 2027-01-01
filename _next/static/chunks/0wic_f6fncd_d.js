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
    vec2 o=P.xy-uHand.xy; float g=uHand.w*exp(-dot(o,o)/(uHand.z*uHand.z)*2.2);
    float cloud=1.-string;
    float paper=1.-max(inkA,inkB); // (a picture stays where it is and turns to light, a few points rise; a word gives way)
    P.z+=g*lo*mix(.06+.30*w2*w2,.03*w2+.30*pow(w2,12.),paper)*cloud;
    P.xy+=o*g*.22*cloud*(1.-paper);
    P.y+=string*g*clamp(uHand.y-uA.y,-1.,1.)*13.;
    lift=min(.6,g*1.1)*cloud; glow+=g*mix(.2,.55,cloud);
  }

  // depth: the figure towards the viewer, what is behind it away
  float spread=free*free*(3.-2.*free);
  P.z+=spread*C*((depth>0.?depth*.40:depth*.85)+(w3-.5)*(w3-.5)*(w3-.5)*1.1+.05*sin(uNow.y*.6+w*6.3));
  vec2 mid=mix(uA.xy,uB.xy,j);
  float unit=lo*.30;
  P.xy=mid+(P.xy-mid)*(1.+vec2(.22,.62)*bell*soft(1.,.6,uView.x/uView.y)); // (a tall window: the cloud fills more of it)
  P.y+=(uView.y*.5-mid.y)*bell*.55*soft(1.,.6,uView.x/uView.y);
  vec3 flow=current(vec3((P.xy-mid)/unit,P.z/(unit*2.2)+uNow.x*1.4),uNow.y);
  P+=flow*vec3(1.,1.,1.6)*lo*.035*lift*(1.-max(inkA,inkB));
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
  P.xy+=(uTilt*(1.+word)+word*vec2(.15*sin(uNow.y*.41),.07+.07*cos(uNow.y*.33)))*P.z; // (a word turns a little by itself)
  float near=P.z/C;
  if(near>.93){ away(); return; }
  float k=1./(1.-near);
  vec2 eye=mix(uView*.5,mid,.6), S=eye+(P.xy-eye)*k;
  gl_Position=vec4(S.x/uView.x*2.-1.,1.-S.y/uView.y*2.,0.,1.);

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
  if(w2>.986&&!isSpark&&near<.6){ size=mix(size,lo*mix(.075,.05,soft(500.,900.,lo)),spread); I=mix(I,mix(.06,.032,soft(500.,900.,lo))*(.4+.6*spread)*pow(bright,.8)*soft(.02,.2,bright),fly); star=0.; }
  if(isSpark){ I=spark*(.35+1.3*bright); size=(1.1+1.5*w3)*clamp(lo/700.,.9,1.3); }
  I*=mix(1.,keep,isSpark?0.:1.)*(1.-uNow.z*.92)*(1.-soft(.35,1.,burst));
  float rest=mix(cell*uDots+1.,max(1.6,cell*uDots*mix(2.05,1.5,soft(500.,900.,lo))),ink);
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
}`,f=["uView","uDots","uA","uB","uAs","uBs","uAk","uBk","uInk","uNow","uRest","uHand","uTilt","uLamp","uBeam","uPulse"],g=3/255;function h(a){let b=a.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:"high-performance"});if(!b)return null;let c=b.getExtension("WEBGL_debug_renderer_info");if(/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(b.getParameter(c?c.UNMASKED_RENDERER_WEBGL:b.RENDERER))))return null;let h=(a,c)=>{let d=b.createShader(a);return b.shaderSource(d,c),b.compileShader(d),d},i=b.createProgram(),j=h(b.VERTEX_SHADER,d),k=h(b.FRAGMENT_SHADER,e);if(b.attachShader(i,j),b.attachShader(i,k),b.linkProgram(i),!b.getProgramParameter(i,b.LINK_STATUS))return b.isContextLost()||console.warn("light:",b.getShaderInfoLog(j)||b.getShaderInfoLog(k)||b.getProgramInfoLog(i)),null;let l=Object.fromEntries(f.map(a=>[a,b.getUniformLocation(i,a)]));b.bindVertexArray(b.createVertexArray());for(let a=0;a<4;a+=1)b.enableVertexAttribArray(a);b.useProgram(i),b.disable(b.DEPTH_TEST),b.enable(b.BLEND),b.blendFunc(b.ONE,b.ONE_MINUS_SRC_ALPHA),b.clearColor(g,g,g,1);let m=1,n=1,o=1,p=null,q=null,r=(a,c)=>{b.bindBuffer(b.ARRAY_BUFFER,a.buffer),b.vertexAttribPointer(c,4,b.SHORT,!0,12,0),b.vertexAttribPointer(c+1,4,b.UNSIGNED_BYTE,!0,12,8)},s=(a,c,d,e,f)=>{b.uniform4f(d,a.box[0]+a.box[2]/2,a.box[1]+a.box[3]/2,a.box[2],a.box[3]),b.uniform4f(e,c*a.box[2],a.round,a.relief,a.dim),b.uniform4f(f,a.disc,a.wave,a.beams,a.loose)};return{load(a){if(b.isContextLost())return null;let c=b.createBuffer();if(!c)return null;let d=new ArrayBuffer(288e3),e=new Int16Array(d),f=new Uint8Array(d),{place:g,colour:h}=a;b.bindBuffer(b.ARRAY_BUFFER,c),b.bufferData(b.ARRAY_BUFFER,12*a.count,b.STATIC_DRAW);let i=0;return{set:{buffer:c,count:a.count,cell:a.cell,aspect:a.aspect},step:()=>{let d=Math.min(24e3,a.count-i);for(let a=0,b=4*i,c=0,j=8;a<d;a+=1,b+=4,c+=6,j+=12)e[c]=(2*g[b]-1)*32767,e[c+1]=(2*g[b+1]-1)*32767,e[c+2]=32767*g[b+2],e[c+3]=(2*g[b+3]-1)*32767,f[j]=h[b],f[j+1]=h[b+1],f[j+2]=h[b+2],f[j+3]=h[b+3];return b.bindBuffer(b.ARRAY_BUFFER,c),b.bufferSubData(b.ARRAY_BUFFER,12*i,f,0,12*d),(i+=d)>=a.count}}},free(a){b.deleteBuffer(a.buffer),p=q=null},size(b,c,d){let e=Math.round(b*d),f=Math.round(c*d);(a.width!==e||a.height!==f)&&(a.width=e,a.height=f),n=b,o=c,m=d},draw(c,d,e){b.viewport(0,0,a.width,a.height),b.clear(b.COLOR_BUFFER_BIT),c!==p&&r(p=c,0),d!==q&&r(q=d,2);let f=Math.sqrt(1/e.share);b.uniform2f(l.uView,n,o),b.uniform1f(l.uDots,m),s(e.a,c.cell*f,l.uA,l.uAs,l.uAk),s(e.b,d.cell*f,l.uB,l.uBs,l.uBk),b.uniform2f(l.uInk,e.a.ink,e.b.ink),b.uniform4f(l.uNow,e.t,e.seconds,e.intro,e.burst),b.uniform4f(l.uRest,+!!e.covered,e.spin,e.beat,e.sparks),b.uniform4f(l.uHand,...e.hand),b.uniform2f(l.uTilt,...e.tilt),b.uniform2f(l.uLamp,...e.lamps),b.uniform4f(l.uBeam,...e.beam),b.uniform4fv(l.uPulse,e.pulses),b.drawArrays(b.POINTS,0,Math.floor(Math.min(c.count,d.count)*e.share))},clear(){b.clear(b.COLOR_BUFFER_BIT)},end(){b.getExtension("WEBGL_lose_context")?.loseContext()}}}let i=(a,b)=>b*Math.tanh(a/b),j=[[1,1],[1,.62],[.9,.5],[.8,.36]];function k(a){let b=navigator,c=b.deviceMemory,d=b.hardwareConcurrency||8;return a?void 0===c?{pixels:22e5,points:1e5,sharp:2.6}:c<=3||d<=4?{pixels:115e4,points:6e4,sharp:2.6}:c<=4?{pixels:15e5,points:8e4,sharp:2.6}:{pixels:22e5,points:11e4,sharp:2.6}:{pixels:52e5,points:void 0!==c&&(c<=4||d<=4)?16e4:22e4,sharp:2}}var l=a.i(23266);let m=new Map,n=0;async function o(a){let b=await (0,l.T)(a);for(;;){let a=performance.now()+5;do{let a=b.next();if(a.done)return a.value}while(performance.now()<a)await new Promise(a=>setTimeout(a,0))}}function p(){for(let[a,{job:c,done:d,fail:e}]of(b?.terminate(),b=null,m))m.delete(a),o(c).then(d,e)}let q=new Map,r=(c,d,e)=>{let f,g=(f="picture"===c.kind?`${c.src}@${c.focus.toFixed(3)}~${c.depth??""}`:"text"===c.kind?`"${c.text}"`:"wave",`${c.kind} ${f} ${d.toFixed(3)} ${e}`),h=q.get(g);if(h)return q.delete(g),q.set(g,h),h;let i=(async()=>{let f,h;if("picture"===c.kind){let a=a=>new URL(a,location.href).href;f={kind:"picture",src:a(c.src),focus:c.focus,depth:c.depth&&a(c.depth),aspect:d,count:e}}else f="text"===c.kind?{kind:"text",pixels:await async function(a,b){let c=getComputedStyle(document.documentElement).getPropertyValue("--inter").trim()||"Inter, sans-serif",d=a=>`600 ${a}px ${c}`;try{await document.fonts.load(d(100),a)}catch{}let e=b>=1?1400:Math.max(200,Math.round(1400*b)),f=Math.max(40,Math.round(e/b)),{canvas:g,pen:h}=(0,l.Y)(e,f);h.font=d(200);let i=[...a],j=[],k=0;i.forEach((a,b)=>{j.push(k);let c=i[b+1];k+=(c?h.measureText(a+c).width-h.measureText(c).width:0)-10});let m=1/0,n=-1/0,o=0,p=0;i.forEach((a,b)=>{let c=h.measureText(a);m=Math.min(m,j[b]-c.actualBoundingBoxLeft),n=Math.max(n,j[b]+c.actualBoundingBoxRight),o=Math.max(o,c.actualBoundingBoxAscent),p=Math.max(p,c.actualBoundingBoxDescent)});let q=.995*Math.min(e/(n-m),f/(o+p));h.font=d(200*q),h.fillStyle="#fff",h.textBaseline="alphabetic";let r=(e-(n-m)*q)/2-m*q,s=(f-(o+p)*q)/2+o*q;i.forEach((a,b)=>h.fillText(a,r+j[b]*q,s));let{data:t}=h.getImageData(0,0,e,f);return g.width=g.height=1,{data:t,w:e,h:f}}(c.text,d),aspect:d,count:e}:{kind:"wave",aspect:d,count:e};return{key:g,...await (h=f,new Promise((c,d)=>{let e=function(){if(void 0!==b)return b;try{(b=a.r(35523)(Worker,{type:"module"})).onmessage=({data:a})=>{let b=m.get(a.id);b&&(m.delete(a.id),a.made?b.done(a.made):o(b.job).then(b.done,b.fail))},b.onerror=p,b.onmessageerror=p}catch{b=null}return b}();if(!e)return void o(h).then(c,d);let f=++n;m.set(f,{job:h,done:c,fail:d}),e.postMessage({id:f,job:h})}))}})();for(let a of(q.set(g,i),i.catch(()=>q.delete(g)),q.keys())){if(q.size<=10)break;q.delete(a)}return i},s=(a,b=0,c=1)=>Math.max(b,Math.min(c,a)),t=(a,b,c)=>{let d=s((c-a)/(b-a));return d*d*(3-2*d)},u=1.7;a.s(["startStage",0,function(a){let b,d,e,f,g,l,m,n,o=document.documentElement,p=window.matchMedia("(max-width: 767.98px)"),q=p.matches,v=k(q),w=v.points,x=(b=[],d=0,e=0,f=0,g=6,l=performance.now()+3500,m=a=>{d=Math.max(0,Math.min(j.length-1,a)),[n.q,n.share]=j[d],b.length=e=f=0},n={q:1,share:1,step(a,c){if(a<=0||a>.25||c<l||(b.push(1e3*a),b.length<40))return;let h=Math.max(8,[...b].sort((a,b)=>a-b)[12]),i=b.reduce((a,b)=>a+b,0),k=b.filter(a=>a>1.6*h&&a>20).length/40;b.length=0;let n=k>.33||i/40>42;e=n?e+1:0,f=n?0:f+i/1e3,e>=2&&d<j.length-1?(m(d+1),g=Math.min(90,1.6*g)):d>0&&f>g&&m(d-1)},spare(a,c=1500){l=Math.max(l,a+c),b.length=e=0}}),y,z=null,A=!1,B=[],C=[],D=[],E=c.T.pick,F=c.T.play,G=1,H=1,I=0,J={kind:"wait",a:null,b:null,t:0,long:1},K=new Map,L=null,M="",N=!1,O=0,P=!1,Q=[],R=new Float32Array(12),S=null,T=0,U=0,V=0,W=0,X=1,Y=50*Math.random(),Z=a=>{let b=a.dataset,c=b.src?{kind:"picture",src:b.src,focus:b.focus?Number(b.focus):.5,depth:b.depth||void 0}:b.text?{kind:"text",text:b.text}:void 0!==b.wave?{kind:"wave"}:null;return c?{el:a,source:c,name:b.swarm??"",id:JSON.stringify(c),photo:void 0!==b.photo,hand:void 0!==b.hand||"hero"===b.swarm,disc:"disc"===b.shape,wave:"wave"===c.kind,beams:void 0!==b.beams,beam:"beam"===b.enter,pick:void 0!==b.pick,dim:b.dim?Number(b.dim):1,loose:"cloud"===b.shape?.72:b.loose?Number(b.loose):0,rest:null,box:{x:0,y:0,w:0,h:0},own:null,round:0,set:null,key:"",failed:!1,odd:0,turning:0,lit:-1,hole:0,gone:!1}:null},$=(a,b)=>{.004>Math.abs(b-a.lit)&&b>.002&&1!==b||b!==a.lit&&(a.lit=b,a.el.style.setProperty("--lit",b.toFixed(3)))},_=()=>{let a=[...document.querySelectorAll("[data-swarm]")].map(a=>{let b=Z(a),c=b&&B.find(c=>c.el===a&&c.id===b.id);return b&&c?(Object.assign(c,{name:b.name,photo:b.photo,hand:b.hand,disc:b.disc,beams:b.beams,beam:b.beam,pick:b.pick,dim:b.dim,loose:b.loose}),c):b}).filter(a=>null!==a);for(let b of B)a.includes(b)||(b.gone=!0);for(let b of a)b.lit<0&&b.photo&&$(b,0);B=a,aa()},aa=()=>{let b=a.getBoundingClientRect();G=b.width||window.innerWidth,H=b.height||window.innerHeight,I=Math.max(0,o.scrollHeight-window.innerHeight);let c=window.scrollY,d=B.filter(a=>{let b=a.el.getBoundingClientRect();if(b.width<2||b.height<2)return!1;let d=getComputedStyle(a.el);a.round=parseFloat(d.borderTopLeftRadius)||0,a.rest=null;let e=q?a.el.closest("[data-track]"):null;if(e){let d=a.el;for(;d&&d!==e&&"sticky"!==getComputedStyle(d).position;)d=d.parentElement;if(d&&d!==e){let e=getComputedStyle(d),f=d.parentElement,g=f.getBoundingClientRect(),h=getComputedStyle(f),i=d.getBoundingClientRect(),j=parseFloat(e.top)||0,k=g.top+c+(parseFloat(h.paddingTop)||0)+(parseFloat(h.borderTopWidth)||0)+(parseFloat(e.marginTop)||0)-j,l=Math.max(k,g.bottom+c-(parseFloat(h.paddingBottom)||0)-(parseFloat(e.marginBottom)||0)-d.offsetHeight-j)-k,m=Number(a.el.dataset.from??0),n=Number(a.el.dataset.to??.35);a.rest=[k+m*l,k+n*l],a.box={x:b.left,y:b.top-i.top+j,w:b.width,h:b.height}}}return a.rest||(a.box={x:b.left,y:b.top,w:b.width,h:b.height}),!0});C=[];for(let a=0;a<d.length;a+=1){if(!d[a].pick){C.push(d[a]);continue}let b=a;for(;b+1<d.length&&d[b+1].pick;)b+=1;let c=d.slice(a,b+1);C.push(c.find(a=>a.name===E)??c.find(a=>a===J.b)??c[0]),a=b}ab(),ao()},ab=()=>{if(!q)return;let a=window.scrollY;D=C.map(b=>{if(b.rest)return[b.rest[0],b.rest[1]];let c=b.box.y+b.box.h/2+a;return[Math.min(c-.8*H,I-3),c-.12*H]});for(let a=0;a+1<D.length;a+=1){let b=D[a],c=D[a+1];c[0]-b[1]<80&&(C[a].rest?c[0]=b[1]+80:b[1]=Math.max(b[0],c[0]-.45*H)),c[1]=Math.max(c[1],c[0])}},ac=a=>a.box.w/Math.max(1,a.box.h),ad=a=>`${a.id} ${ac(a).toFixed(2)}`,ae=(a,b=u)=>{Object.assign(J,{kind:"intro",a:a,b:a,t:0,long:b})},af=a=>Math.round(a*window.devicePixelRatio)/window.devicePixelRatio,ag=a=>{let b=ah(a);return"fly"===J.kind&&(b.box[1]=s(b.box[1],-(.8*b.box[3]),H-.2*b.box[3])),b},ah=a=>({box:[a.photo&&(a.rest||a.lit>0)?af(a.box.x):a.box.x,a.photo&&(a.rest||a.lit>0)?af(a.box.y):!q||a.rest||a.gone?a.box.y:Math.min(a.box.y,window.innerHeight-a.box.h-64),a.box.w,a.box.h],round:a.round*(a.photo&&!a.gone&&a.el.offsetWidth?a.box.w/a.el.offsetWidth:1),relief:a.photo?0:"picture"===a.source.kind?.16:.05*!a.wave,dim:a.dim,disc:a.turning*a.turning*(3-2*a.turning),wave:+!!a.wave,beams:+!!a.beams,loose:a.loose,ink:+!a.photo}),ai=0,aj=0,ak=0,al=performance.now(),am=-1,an=a=>{if(ai=0,A||!z)return;let b=aj?Math.min(.1,(a-aj)/1e3):1/60;aj=a,window.scrollY!==am&&(am=window.scrollY,al=a),(a=>{let b=!1;for(let c of B){if(c.gone||q&&c.rest||!(C.includes(c)||c===J.a||c===J.b))continue;let d=c.el.getBoundingClientRect(),e=window.scrollY;if(!(d.width<2))if(c.photo)c.box={x:d.left,y:d.top,w:d.width,h:d.height};else{let f={x:d.left,y:d.top+e,w:d.width,h:d.height};c.own??={...f};let g=1-Math.exp(-(7*a)),h=c.own,i=Math.abs(f.y-h.y)+Math.abs(f.h-h.h)+Math.abs(f.w-h.w);i>.4&&(b=!0),h.x+=(f.x-h.x)*g,h.y+=(f.y-h.y)*(i<.4?1:g),h.w+=(f.w-h.w)*g,h.h+=(f.h-h.h)*g,c.box={x:h.x,y:h.y-e,w:h.w,h:h.h}}}b&&(al=performance.now(),q&&ab())})(b);let c=(()=>{let a=C.length,b=window.scrollY;if(a<2)return 0;if(q){for(let c=0;c<a;c+=1){if(b<D[c][0])return 0===c?0:c-1+s((b-D[c-1][1])/Math.max(1,D[c][0]-D[c-1][1]));if(b<=D[c][1])return c}return a-1}let c=window.innerHeight,d=I<.9*c?c*(.3+.7*(I>0?b/I:0)):c*(.5-.3*(1-t(0,.4*c,b))+.5*(1-t(0,.45*c,I-b))),e=C.map(a=>a.box.y+a.box.h/2-d);if(e[0]>=0)return 0;for(let b=0;b+1<a;b+=1)if(e[b+1]>0)return b+s((-e[b]/Math.max(1,e[b+1]-e[b])-(b?.27:.12))/(b?.46:.54));return a-1})();if(((a,b)=>{if(!z)return;if(L){L()&&(L=null);return}let c=performance.now(),d=(a=>{let b=C.map((b,c)=>({s:b,far:Math.abs(c-a)})).filter(a=>a.far<2.6||C.length<=7);b.sort((a,b)=>a.far-b.far);let c=b.map(a=>a.s);for(let a of B)a.pick&&!c.includes(a)&&c.some(a=>a.pick)&&a.box.w>1&&c.push(a);return c})(a);for(let a of d){if(a.set&&Math.abs(ac(a)/a.set.aspect-1)>.02&&Number.isFinite(a.set.aspect)?a.odd+=b:a.odd=0,a.set&&a.odd<.3){let b=K.get(a.key);b&&(b.used=c);continue}let d=ad(a),e=K.get(d);if(e){a.set=e.set,a.key=d,e.used=c,a.odd=0;continue}if(M||a.failed)continue;M=d;let f=z,g=ac(a);r(a.source,g,w).then(a=>{if(A||f!==z)return;let b=z.load(a);if(ao(),!b){M="";return}b.set.aspect=g,L=()=>!!b.step()&&(K.set(d,{set:b.set,used:performance.now()}),M="",!0)},()=>{M="",a.failed=!0,ao()})}let e=q?9:14;if(K.size>e){let a=new Set([J.a?.set,J.b?.set,...d.map(a=>a.set)]),b=[...K].filter(([,b])=>!a.has(b.set)).sort((a,b)=>a[1].used-b[1].used)[0];if(b){for(let a of(K.delete(b[0]),B))a.set===b[1].set&&(a.set=null);z.free(b[1].set)}}})(c,b),!N&&C.length){let b,c,d=(b=document.querySelector(".opening"),(c=b?.getAnimations?.().find(a=>"curtain-up"===a.animationName))&&"finished"!==c.playState?performance.now()+Number(c.effect?.getTiming().delay??0)-Number(c.currentTime??0):0);N=!0,O=d?d+260:a,P=d<a-400}let d=J.t,e=J.kind;((a,b,c)=>{let d=C[Math.round(a)];if("wait"===J.kind){if(!J.a){if(!d?.set||!N||c<O)return;P&&d.photo?Object.assign(J,{kind:"scroll",a:d,b:d,t:0}):ae(d);return}if(d&&d===J.a)J.kind="scroll";else{var e;d?.set&&(e=Math.hypot(d.box.x-J.a.box.x,d.box.y-J.a.box.y)>.25*H?1.15:.95,J.b=d,J.t=0,J.kind="fly",J.long=e)}return}if("intro"===J.kind||"fly"===J.kind){J.t=Math.min(1,J.t+b/J.long*(d&&(d!==J.b||Math.abs(a-Math.round(a))>.08)?1.8:1)),J.t>=1&&Object.assign(J,{a:J.b,t:0,kind:C.includes(J.b)?"scroll":"wait"});return}if("hurry"===J.kind){let a=J.t<.5?0:1;J.t=a?Math.min(1,J.t+3.4*b):Math.max(0,J.t-3.4*b),J.t===a&&Object.assign(J,{a:a?J.b:J.a,b:a?J.b:J.a,t:0,kind:"wait"});return}let f=C.indexOf(J.a),g=C.indexOf(J.b),h=f+(f===g?0:J.t),i=a-h;if(f<0||g<0||f!==g&&g!==f+1||Math.abs(i)>1.75){J.kind=f===g||J.t<.03||J.t>.97?"wait":"hurry","wait"===J.kind&&Object.assign(J,{a:J.t>.5?J.b:J.a,b:J.t>.5?J.b:J.a,t:0});return}let j=i*(1-Math.exp(-b/(q?.11:.14))),k=b*(1.6+1.8*Math.abs(i)),l=6e-4>Math.abs(i)?a:h+s(j,-k,k),m=Math.min(C.length-1,Math.floor(l)),n=Math.min(C.length-1,m+1);!(l>m)||C[m].set&&C[n].set||(l=C[m].set?m:n);let o=Math.max(0,Math.min(C.length-2,Math.floor(l)));Object.assign(J,{a:C[o],b:C[Math.min(C.length-1,o+1)],t:l-o})})(c,b,a);let f=J.t!==d||J.kind!==e||"intro"===J.kind||"fly"===J.kind||"hurry"===J.kind;for(f&&(al=a),aq.step(b),Y+=b;Q.length&&a-Q[0].at>2600;)Q.shift();let g=Q.some(b=>a-b.at<1150*Math.min(1,b.power+.3));for(let a of(T=s(T+(g?11*b:-(2.6*b))),W+=(!!F-W)*(1-Math.exp(-(2.5*b))),V=W*Math.exp(-(1.45*Y%1*4.2)),U+=1.7*b*W,B))a.disc&&(a.turning=s(a.turning+(F?b/1.1:-b/.8)));let h=0;if(S){let b=(a-S.at)/1e3;if(h=s(b/Math.min(.42,S.long))**1.6,b>S.long){let a=S.then&&C.find(a=>a.name===S.then)||C[Math.round(c)]||J.b;S=null,h=0,a?.set&&ae(a,1.2)}al=a}let{a:i,b:j}=J,k="intro"===J.kind?.42+.58*J.t:J.t;for(let a of B){if(!a.photo)continue;let b=0;a===j&&"intro"===J.kind?b=t(.95,1,k):a===i?b=1-t(0,.05,k):a===j&&(b=t(.95,1,k)),q&&a.rest&&a===C[Math.round(c)]?b=Math.min(b,1-t(0,.05,Math.abs(c-Math.round(c)))):q&&a.rest&&(b="scroll"===J.kind?0:b),b*=(1-t(0,1,T))*(1-t(0,.25,a.turning)),S&&(b=0),q&&b<.002&&(b=.002),(a.failed||P&&"wait"===J.kind&&!J.a&&a===C[Math.round(c)])&&(b=1),$(a,b)}let l=k<.5?i:j,m=aq.x,n=aq.y;for(let c of B){if(!c.hand||!c.photo)continue;let d=c===l&&c.lit>.9&&aq.on&&m>c.box.x&&m<c.box.x+c.box.w&&n>c.box.y&&n<c.box.y+c.box.h,e=s(c.hole+(!!d-c.hole)*(1-Math.exp(-b*(d?6:5))));if(e<.004&&c.hole<.004){0!==c.hole&&c.el.style.setProperty("--hr","0px"),c.hole=0;continue}c.hole=e;let f=c.el.offsetWidth/c.box.w||1;c.el.style.setProperty("--hx",`${((m-c.box.x)*f).toFixed(1)}px`),c.el.style.setProperty("--hy",`${((n-c.box.y)*f).toFixed(1)}px`),c.el.style.setProperty("--hr",`${(e*(q?120:175)*f).toFixed(1)}px`),al=a}if(i?.set&&j?.set){let c=l?.photo&&!l.gone?l.lit:0,d=c>.995&&(l?.hole??0)===0,e=d&&!f&&!g&&0===T;X=s(X+(e&&a-al>15e3?-(.7*b):1.5*b));let o=e||q&&!f&&!g&&(0===J.t||1===J.t)&&aq.force<.01&&!F;if(!o||a-ak>27){let e=Math.min(G,H),f=l?.hole?[m,n,q?105:150,l.hole]:[m,n,e*(q?.24:.17),aq.force*(1-c)];R.fill(0),Q.slice(-3).forEach((b,c)=>R.set([b.x,b.y,(a-b.at)/1e3,b.power],4*c));let g=[.1+.5*Math.sin(.47*Y),-.1+.5*Math.sin(.39*Y+2)];for(let a of[i,j])a.beams&&!a.gone&&(a.el.style.setProperty("--beam-1",g[0].toFixed(4)),a.el.style.setProperty("--beam-2",g[1].toFixed(4)));let p={a:ag(i),b:ag(j),t:k,covered:d,seconds:Y,spin:U,beat:V,burst:h,pulses:R,intro:"intro"===J.kind?(1-t(0,.62,J.t))*(j.beam?.5:1):0,sparks:X*!l?.loose,hand:f,tilt:aq.tilt,lamps:g,beam:j.beam&&("intro"===J.kind||"fly"===J.kind)?[j.box.x+j.box.w/2,1.04*H,-(.5*H),1]:[0,0,0,0],share:x.share},r=Math.min(window.devicePixelRatio||1,v.sharp,Math.sqrt(v.pixels/(G*H)))*x.q;z.size(G,H,r),z.draw(i.set,j.set,p),o||x.step(b,a),ak=a}if(e&&0===X&&!M)return}ai=requestAnimationFrame(an)},ao=()=>{ai||A||(aj=0,al=performance.now(),ai=requestAnimationFrame(an))},ap=(a=1,b,c)=>{let d=J.t<.5?J.a:J.b;d&&(Q.push({x:b??d.box.x+d.box.w/2,y:c??d.box.y+d.box.h/2,at:performance.now(),power:s(a,0,2)}),Q.length>3&&Q.shift(),ao())},aq=function(a,b){let c={id:-1,x0:0,y0:0,t0:0,far:0},d={on:!1,b:0,g:0,b0:0,g0:0,x:0,y:0},e=0,f=0,g=!0,h={x:0,y:0,force:0,on:!1,tilt:[0,0],last:performance.now(),step(a){g&&(h.x=e,h.y=f,g=!1);let b=1-Math.exp(-(16*a));h.x+=(e-h.x)*b,h.y+=(f-h.y)*b,h.force+=(!!h.on-h.force)*(1-Math.exp(-a*(h.on?7:3.2))),!h.on&&h.force<.002&&(h.force=0,g=!0);let j=1-Math.exp(-(.35*a)),k=1-Math.exp(-(6*a)),l=h.on&&c.id<0;d.b0+=(d.b-d.b0)*j,d.g0+=(d.g-d.g0)*j;let m=d.on?i((d.g-d.g0)*.012,.3):l?-((e/window.innerWidth-.5)*.22):0,n=d.on?i((d.b-d.b0)*.009,.2):l?-((f/window.innerHeight-.5)*.16):0;d.x+=(m-d.x)*k,d.y+=(n-d.y)*k,h.tilt[0]=d.x,h.tilt[1]=d.y},end(){for(let[a,b]of m)window.removeEventListener(a,b);document.documentElement.removeEventListener("mouseleave",l)}},j=(a,c)=>{!h.on&&h.force<.05&&(g=!0),h.on=!0,e=a,f=c,h.last=performance.now(),b()},k=d=>{for(let e of d.changedTouches){if(e.identifier!==c.id)continue;c.id=-1,h.on=!1;let f=d.target instanceof Element?d.target.closest("a, button, input, textarea, select, label, summary, video, dialog"):null;"touchend"===d.type&&c.far<10&&performance.now()-c.t0<350&&!f&&a(e.clientX,e.clientY),b()}},l=()=>{h.on=!1,b()},m=[["touchstart",a=>{let b=a.changedTouches[0];!(c.id>=0)&&1===a.touches.length&&b&&(Object.assign(c,{id:b.identifier,x0:b.clientX,y0:b.clientY,t0:performance.now(),far:0}),j(b.clientX,b.clientY))}],["touchmove",a=>{for(let b of a.changedTouches)b.identifier===c.id&&(c.far=Math.max(c.far,Math.hypot(b.clientX-c.x0,b.clientY-c.y0)),j(b.clientX,b.clientY))}],["touchend",k],["touchcancel",k],["pointermove",a=>{"mouse"===a.pointerType&&j(a.clientX,a.clientY)}],["pointerdown",b=>{"mouse"===b.pointerType&&0===b.button&&(b.target instanceof Element&&b.target.closest("a, button, input, textarea, select, label, dialog, tr")||a(b.clientX,b.clientY))}],["blur",l],["deviceorientation",a=>{if(null===a.beta||null===a.gamma||Math.abs(a.beta)>88)return;let b=((window.screen.orientation?.angle??0)%360+360)%360,[c,e]=90===b?[-a.gamma,a.beta]:270===b?[a.gamma,-a.beta]:[a.beta,a.gamma];d.on||Object.assign(d,{on:!0,b0:c,g0:e}),d.b=c,d.g=e}]];for(let[a,b]of m)window.addEventListener(a,b,{passive:!0});return document.documentElement.addEventListener("mouseleave",l),h}((a,b)=>{let c=J.t<.5?J.a:J.b;c&&a>c.box.x-40&&a<c.box.x+c.box.w+40&&b>c.box.y-40&&b<c.box.y+c.box.h+40&&ap(1,a,b)},()=>ao()),ar=()=>{for(let a of(o.removeAttribute("data-lit"),B))a.el.style.setProperty("--lit","1"),a.el.style.setProperty("--hr","0px");ay()},as=0,at=a=>{for(let b of(a.preventDefault(),z=null,K.clear(),L=null,M="",[...B,J.a,J.b]))b&&(b.set=null,b.gone||$(b,1));as=window.setTimeout(ar,5e3)},au=()=>{if(window.clearTimeout(as),!(z=h(y)))return ar();Object.assign(J,{kind:"wait",a:null,b:null,t:0}),N=!0,O=0,ao()},av=new ResizeObserver(()=>aa()),aw=new MutationObserver(a=>{a.some(a=>"attributes"===a.type||[...a.addedNodes,...a.removedNodes].some(a=>a instanceof Element&&(a.matches("[data-swarm]")||a.querySelector("[data-swarm]"))))&&_()}),ax=()=>{v=k(q=p.matches),aa()};function ay(){A||(A=!0,cancelAnimationFrame(ai),window.clearTimeout(as),av.disconnect(),aw.disconnect(),aq.end(),p.removeEventListener("change",ax),window.removeEventListener("scroll",ao),y.removeEventListener("webglcontextlost",at),y.removeEventListener("webglcontextrestored",au),z?.end(),z=null,y.remove(),c.U.pick=a=>void(c.T.pick=a),c.U.play=a=>void(c.T.play=a),c.U.pulse=c.U.burst=()=>{})}return(y=document.createElement("canvas"),a.append(y),z=h(y))?(y.addEventListener("webglcontextlost",at),y.addEventListener("webglcontextrestored",au),c.U.pick=a=>{c.T.pick=a,E!==a&&(E=a,aa())},c.U.play=a=>{c.T.play=a,F=a,ao()},c.U.pulse=ap,c.U.burst=(a=.9,b)=>{S={at:performance.now(),long:Math.max(.2,a),then:b},ao()},p.addEventListener("change",ax),window.addEventListener("scroll",ao,{passive:!0}),av.observe(a),av.observe(document.body),aw.observe(document.body,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["data-swarm","data-src","data-text","data-focus","data-from","data-to","data-pick","data-photo","data-shape","data-loose","data-dim","data-beams"]}),_(),ay):(B=[...document.querySelectorAll("[data-swarm]")].map(Z).filter(a=>null!==a),ar(),()=>{})}],87940)},10914,a=>{"use strict";a.s(["f",0,function(b,c){return(d,e)=>(function(b,c,d,e){let f="SharedWorker"===b.name,g=a.b,h=[d.map(b=>a.h("string"==typeof b?b:b.path,g)).reverse(),a.X,g],i=["NEXT_DEPLOYMENT_ID","NEXT_CLIENT_ASSET_SUFFIX"];for(let a=0;a<i.length;a++)h.push(globalThis[i[a]]);let j=new URL(a.h(c,g),location.origin),k=JSON.stringify(h);return f?j.searchParams.set("params",k):j.hash="#params="+encodeURIComponent(k),new b(j,e?{...e,type:void 0}:void 0)})(d,b,c,e)}])},35523,a=>{a.v(a.r(10914).f("static/chunks/turbopack-worker-1hrsqshz0gfey.js",["static/chunks/0vtvab4cefcle.js","static/chunks/turbopack-0ml7qvjle5f8f.js","static/chunks/turbopack-2lihmh2pdnr2x.js"]))}]);
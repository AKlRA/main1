/** Per-model movement. Every pose rotates the normal with the surface so the engraving stays true. */
const POSE = /* glsl */ `
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}

#ifdef M_HORSE
// Neck leads, muzzle follows: the turn builds up along the length of the head.
void pose(inout vec3 p,inout vec3 n){
  float w=smoothstep(.55,-.55,p.x);
  float yaw=uLook.x*.62*w+sin(uTime*.55)*.045*w;
  float nod=(-uLook.y*.24+sin(uTime*.8)*.035)*w*w;
  vec2 c=vec2(.45,0.);
  p.xz=rot(yaw)*(p.xz-c)+c;n.xz=rot(yaw)*n.xz;
  vec2 k=vec2(.35,.1);
  p.xy=rot(nod)*(p.xy-k)+k;n.xy=rot(nod)*n.xy;
}
#endif

#ifdef M_CRAB
// Legs step in sequence, the big claw beckons.
void pose(inout vec3 p,inout vec3 n){
  float side=sign(p.x);
  float w=smoothstep(.26,.85,abs(p.x))*smoothstep(-.35,-.05,p.y);
  float g=uTime*uPace+p.y*7.+side*1.6;
  p.z+=(max(sin(g),0.)*.13)*w;
  p.y+=cos(g)*.07*w;
  float c=smoothstep(-.12,-.55,p.y)*step(p.x,.12);
  float a=(sin(uTime*1.3)*.5+.5)*.24*c;
  vec2 k=vec2(-.42,-.2);
  p.xy=rot(-a)*(p.xy-k)+k;n.xy=rot(-a)*n.xy;
}
#endif

#ifdef M_EAGLE
// Quick, held glances, the way a raptor looks around.
void pose(inout vec3 p,inout vec3 n){
  float w=smoothstep(.42,.72,p.y);
  float s=uTime*.33;
  float glance=mix(sin(floor(s)*2.4),sin(floor(s+1.)*2.4),smoothstep(.0,.16,fract(s)));
  float a=(glance*.42+uLook.x*.5)*w;
  vec2 c=vec2(.38,0.);
  p.xz=rot(a)*(p.xz-c)+c;n.xz=rot(a)*n.xz;
}
#endif

#ifdef M_LION
void pose(inout vec3 p,inout vec3 n){
  float w=smoothstep(.3,.62,p.y);
  float a=(uLook.x*.5+sin(uTime*.5)*.05)*w;
  p.xz=rot(a)*p.xz;n.xz=rot(a)*n.xz;
}
#endif

#ifdef M_SHELL
void pose(inout vec3 p,inout vec3 n){}
#endif

#ifdef M_OCTOPUS
attribute float kind;
vec3 armSpine(float t,float k,out float r){
  float th=(k+.5)/8.*6.28318;
  float ph=k*2.1;
  vec2 dir=vec2(cos(th),sin(th));
  vec3 q=vec3(dir.x*.1,-.02,dir.y*.1);
  float ang=-.95,yaw=0.;
  const int N=22;
  float ds=1.3/float(N);
  for(int i=0;i<N;i++){
    float s=(float(i)+.5)/float(N);
    float on=clamp(t*float(N)-float(i),0.,1.);
    if(on<=0.)break;
    float wave=sin(uTime*1.15-s*5.+ph);
    ang+=(mix(2.3,.4,smoothstep(0.,.35,s))+smoothstep(.45,1.,s)*(4.6+1.6*sin(ph))+wave*1.5)*ds;
    yaw+=(cos(uTime*.85-s*4.+ph*1.7)*1.5+sin(ph)*1.1*s)*ds;
    vec2 d=rot(yaw)*dir;
    q+=vec3(d.x*cos(ang),sin(ang),d.y*cos(ang))*ds*on;
  }
  r=.092*pow(1.-t,.85)+.004;
  return q;
}
vec3 octo(vec2 uv){
  float t=uv.x,a=uv.y,r;
  if(kind<7.5){
    vec3 c=armSpine(t,kind,r),d=armSpine(min(t+.012,1.),kind,r);
    if(t>.985)d=c+(c-armSpine(t-.012,kind,r));
    vec3 T=normalize(d-c+vec3(1e-5)),S=normalize(cross(T,vec3(0.,1.,0.))+vec3(1e-4)),U=cross(S,T);
    r=.092*pow(1.-t,.85)+.004;
    float suck=smoothstep(.75,1.,-sin(a))*max(sin(t*150.),0.)*.16;
    return c+(S*cos(a)+U*sin(a))*r*(1.+suck);
  }
  if(kind<8.5){
    float b=1.+sin(uTime*1.4)*.025;
    float h=t;
    float prof=mix(.2,.17,smoothstep(0.,.2,h));
    prof=mix(prof,.345*b,smoothstep(.18,.52,h));
    prof*=sqrt(max(1.-pow(max((h-.5)/.5,0.),2.4),0.));
    prof*=smoothstep(-.02,.06,h);
    vec3 p=vec3(cos(a)*prof,-.1+h*.98,sin(a)*prof*.94);
    p.x+=pow(max(h-.2,0.),1.6)*.42+sin(uTime*.7)*.02*h;
    p.z-=h*h*.1;
    return p;
  }
  float s=kind<9.5?-1.:1.;
  float th=t*3.14159;
  vec3 e=vec3(sin(th)*cos(a),cos(th),sin(th)*sin(a))*.062;
  return e+vec3(s*.135,.13,.125);
}
#endif
`;

export const VERT = /* glsl */ `
uniform float uTime;uniform vec2 uLook;uniform float uPace;uniform float uD;
attribute float ao;
varying vec3 vN,vV;varying float vA,vU,vU2;
${POSE}
void main(){
  vA=ao;
#ifdef M_OCTOPUS
  vec2 uv=position.xy;
  float e1=.006,e2=.05;
  vec3 p=octo(uv);
  vec3 du=octo(vec2(min(uv.x+e1,1.),uv.y))-octo(vec2(max(uv.x-e1,0.),uv.y));
  vec3 dv=octo(vec2(uv.x,uv.y+e2))-octo(vec2(uv.x,uv.y-e2));
  vec3 n=cross(dv,du);
  float nl=length(n);n=nl>1e-9?n/nl:vec3(0.,1.,0.);
  vec3 q=p;
  if(kind<7.5){vU=uv.x*uD*1.45;vU2=uv.y*3.;}
  else if(kind<8.5){vU=uv.x*uD+sin(uv.y*3.)*.8;vU2=uv.y*7.+uv.x*9.;}
  else{vU=uv.x*9.;vU2=uv.y*3.;}
#else
  vec3 p=position,n=normal;
  // Line coordinates are fixed to the resting surface, so the engraving travels with the form.
  vU=dot(p,normalize(vec3(.16,1.,.22)))*uD+n.x*1.3;
  vU2=dot(p,normalize(vec3(.8,.45,-.5)))*uD*.85+n.y;
  pose(p,n);
#endif
  vN=normalize(normalMatrix*n);
  vec4 m=modelViewMatrix*vec4(p,1.);
  vV=-m.xyz;
  gl_Position=projectionMatrix*m;
}`;

/** Writes engraving data, not colour: R ink, G wash level, B depth of ink, A coverage. */
export const FRAG = /* glsl */ `
precision highp float;
varying vec3 vN,vV;varying float vA,vU,vU2;
uniform float uFlat;
float lines(float u,float k){
  float w=fwidth(u),d=abs(fract(u)-.5)*2.;
  float a=1.-smoothstep(k-w*1.5,k+w*1.5,d);
  return mix(a,k,smoothstep(.45,.95,w));
}
void main(){
  vec3 N=normalize(vN),V=normalize(vV);
#ifdef M_OCTOPUS
  if(!gl_FrontFacing)N=-N;
#endif
  vec3 L=normalize(vec3(-.5,.7,.65));
  float t=pow(clamp(dot(N,L)*.62+.34,0.,1.),1.35)*1.1;
  t*=mix(.18,1.08,smoothstep(.12,.8,vA));
  float s=pow(max(dot(N,normalize(L+V)),0.),18.)*.25;
  float dark=clamp(1.-t-s,0.,1.);
  float rim=1.-max(dot(N,V),0.);
  float ink=lines(vU,smoothstep(.12,.9,dark));
  ink=max(ink,lines(vU2,smoothstep(.52,1.,dark)*.8));
  float w=fwidth(dark)+.02;
  float wash=smoothstep(.34-w,.34+w,dark)*.5+smoothstep(.66-w,.66+w,dark)*.5;
  float edge=smoothstep(.74,.88,rim);
  ink=mix(max(ink,edge),edge,uFlat);
  wash*=1.-uFlat;
  gl_FragColor=vec4(ink,wash,smoothstep(.55,.95,dark)*(1.-uFlat),1.);
}`;

/** Prints the plate through a grid of tiles. Each tile can turn over: blank, printed, or reversed. */
export const TILE_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uA,uB,uTiles;
uniform vec2 uGrid,uCell;
uniform float uTiled,uReverse;
uniform vec3 uPaper,uWash,uMid,uInk,uDeep;
vec4 plate(vec4 d,float inv){
  vec3 c=mix(uPaper,uWash,min(d.g*2.,1.));
  c=mix(c,uMid,max(d.g*2.-1.,0.));
  c=mix(c,mix(uInk,uDeep,d.b),d.r);
  vec4 pos=vec4(c,1.)*d.a;
  // Reversed: white line on a solid blue ground, highlights carry the ink.
  vec3 r=mix(uInk,uPaper,d.a*(1.-d.r)*mix(1.,.3,d.g));
  return mix(pos,vec4(r,1.),inv);
}
void main(){
  if(uTiled<.5){gl_FragColor=plate(texture2D(uA,vUv),uReverse);return;}
  vec2 g=vUv*uGrid,cell=floor(g),f=fract(g)-.5;
  vec4 s=texture2D(uTiles,(cell+.5)/uGrid);
  float show=s.r,inv=s.g,sw=s.b;
  // Three independent turns share one hinge; the tile is edge-on when any is half way.
  float squash=abs(cos(3.14159*inv))*abs(cos(3.14159*sw))*sin(1.5708*show);
  float px=1./uCell.x;
  if(squash<.02||abs(f.x)>squash*.5+px*.5){gl_FragColor=vec4(0.);return;}
  vec2 uv=(cell+vec2(f.x/squash,f.y)+.5)/uGrid;
  vec4 d=sw>.5?texture2D(uB,uv):texture2D(uA,uv);
  vec4 c=plate(d,step(.5,inv));
  float turning=1.-squash;
  c.rgb=mix(c.rgb,uDeep*c.a,turning*.28);
  // A hairline appears around tiles that are in play.
  float e=min(.5-abs(f.x)/squash,.5-abs(f.y));
  float line=(1.-smoothstep(px*.8,px*1.8,e))*max(s.a,smoothstep(.02,.3,turning));
  c=mix(c,vec4(uInk,1.),line);
  gl_FragColor=c;
}`;

export const QUAD_VERT = /* glsl */ `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

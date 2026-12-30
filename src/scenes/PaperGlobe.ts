import { damp, frameLoop, ramp } from './loop';

const HOME = { lat: 12.97, lon: 77.59 };
const RAD = Math.PI / 180;

const VERT = `#version 300 es
precision highp float;
in vec2 aCorner;in vec2 aHome;in vec2 aDest;in vec4 aSeed;
uniform vec2 uView,uCentre,uPointer;uniform float uS,uForm,uTime;
out vec2 vHome,vText,vCorner;flat out float vFace;out float vTurn;out float vAir;
void main(){
  float d=aSeed.x*.34+clamp(.5-aHome.y*.0009,0.,1.)*.2;
  float m=smoothstep(d,d+.46,uForm);
  float arc=sin(3.14159*m);
  vec2 from=uCentre+aHome;
  vec2 to=aDest;
  vec2 c=mix(from,to,m);
  float a=aSeed.y*6.2832;
  c+=vec2(cos(a)*1.3,sin(a)-.55)*arc*uView.y*(.08+.2*aSeed.z);
  // Turning over: each square shows the globe on its front and the headline on its back.
  float near=exp(-dot(c-uPointer,c-uPointer)/9000.)*m;
  float th=3.14159*(m+(aSeed.w>.5?1.:-1.)*floor(aSeed.z*1.99)*2.*m)+near*1.25*sin(uTime*2.4+aSeed.y*20.);
  float ct=cos(th);
  float rz=arc*(aSeed.y-.5)*3.;
  float s=uS*(1.+arc*.28);
  vec2 q=(aCorner-.5)*(s+.6*(1.-min(1.,arc*8.)));
  vec2 f=aSeed.w>.5?vec2(q.x*ct,q.y):vec2(q.x,q.y*ct);
  f=mat2(cos(rz),sin(rz),-sin(rz),cos(rz))*f;
  vec2 p=c+f;
  vFace=step(0.,ct);vTurn=abs(ct);
  // In the air each piece is a leaf; at rest it closes up to a full square, so neither picture has gaps.
  vAir=max(smoothstep(.0,.3,arc),smoothstep(.12,.5,near));vCorner=aSeed.x>.5?aCorner:vec2(1.-aCorner.x,aCorner.y);
  vHome=aHome+(aCorner-.5)*(uS+.6);
  // Seen from behind, the back of the sheet runs the other way.
  vec2 b=aSeed.w>.5?vec2(1.-aCorner.x,aCorner.y):vec2(aCorner.x,1.-aCorner.y);
  vText=(aDest+(b-.5)*uS)/uView;
  gl_Position=vec4(p.x/uView.x*2.-1.,1.-p.y/uView.y*2.,0.,1.);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec2 vHome,vText,vCorner;flat in float vFace;in float vTurn;in float vAir;out vec4 o;
uniform sampler2D uLand,uText;uniform float uR,uSpin,uTilt,uForm,uS,uIn,uPx;
const vec3 INK=vec3(.122,.247,.933),PAPER=vec3(1.),PALE=vec3(.875,.906,1.),WASH=vec3(.737,.796,1.),BG=vec3(.957,.965,.984);
// One engraved line of a set: t is how thick, 0 to 1.
float rule(float v,float t){float w=max(fwidth(v),1e-4);float d=abs(fract(v)-.5);float k=smoothstep(t*.5+w*.6,t*.5-w*.6,d);return mix(k,t,smoothstep(.35,.9,w));}
// Distance to the edge of a square with two opposite corners rounded off, in px.
float leaf(vec2 q,float r){q-=.5;float k=q.x*q.y>0.?r:0.;vec2 d=abs(q)-.5+k;return -(min(max(d.x,d.y),0.)+length(max(d,0.))-k)*uS;}
void main(){
  float e=leaf(vCorner,.62*vAir);
  float shape=mix(1.,smoothstep(0.,1./uPx,e),step(.01,vAir));
  if(shape<=0.)discard;
  if(vFace<.5){
    float t=texture(uText,vText).a;
    vec3 c=mix(BG,INK,t);
    c=mix(c,INK,(1.-smoothstep(.6,1.5,e))*.7*vAir);
    float solid=max(t,smoothstep(0.,.1,vAir));
    o=vec4(mix(c*.86,c,vTurn),1.)*solid*shape;return;
  }
  vec2 p=vec2(vHome.x,-vHome.y)/uR;float r=length(p);
  float edge=smoothstep(1.,1.-1.4/(uR*uPx),r);
  if(edge<=0.)discard;
  float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(p,z);
  float ct=cos(uTilt),st=sin(uTilt);
  vec3 g=vec3(n.x,ct*n.y+st*n.z,-st*n.y+ct*n.z);
  float lat=asin(clamp(g.y,-1.,1.));float lon=atan(g.x,g.z)-uSpin;
  vec2 uv=vec2(lon/6.28318+.5,.5-lat/3.14159);
  // Explicit gradients: longitude jumps at the date line would smear the map there.
  vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  float s=(textureGrad(uLand,vec2(fract(uv.x),uv.y),dx,dy).r-.502)*21.;
  float land=smoothstep(-.18,.18,s);
  float tone=1.-clamp(dot(n,normalize(vec3(-.5,.62,.6))),0.,1.);
  tone=smoothstep(.12,1.05,tone);
  float gap=uR*uPx>330.?5.6:4.6;
  float sea=rule(lat*uR/gap+sin(lon*9.)*.12,mix(.08,.5,tone)+.26*smoothstep(-2.6,0.,s));
  float cross=rule((p.x+p.y)*uR/gap,smoothstep(.6,1.05,tone)*.45);
  float dots=rule(lat*uR/gap,.42)*rule(lon*cos(lat)*uR/gap,.42)*smoothstep(.2,.6,tone);
  float graticule=max(rule(lat/.2618+.5,.014),rule(lon/.2618+.5,.014)*step(abs(lat),1.4));
  vec3 cSea=mix(PALE,WASH,smoothstep(.5,.56,tone));
  vec3 cLand=mix(PAPER,PALE,smoothstep(.55,.6,tone));
  float inkSea=max(sea,cross);
  float inkLand=max(dots,cross*.8);
  vec3 c=mix(mix(cSea,INK,inkSea),mix(cLand,INK,inkLand),land);
  c=mix(c,INK,graticule*.55);
  float coast=1.-smoothstep(.12,.42,abs(s));
  c=mix(c,INK,coast);
  c=mix(c,INK,smoothstep(1.-3.6/uR,1.-2.2/uR,r));
  // Once the scissors start, the cuts show.
  float cut=e;
  c=mix(c,PAPER,(1.-smoothstep(.4,1.3,cut))*smoothstep(0.,.03,uForm)*.9);
  o=vec4(mix(c*.86,c,vTurn),1.)*edge*uIn*shape;
}`;

export interface PaperGlobe {
  setProgress: (p: number) => void;
  dispose: () => void;
}
export interface Stage {
  /** Top of the shell and the ground, in px, for the current size. */
  layout: (w: number, h: number) => { x: number; top: number; r: number; textY: number; textH: number };
  lines: { wide: string[]; narrow: string[] };
  /** Called every frame with eased progress. dip is how far the globe should sink with the shell. */
  onFrame: (p: number, dt: number) => { dy: number };
  marker: HTMLElement;
}

/** An engraved globe that turns to Bengaluru, is cut into leaves, and is turned over piece by piece into a headline. */
export async function paperGlobe(canvas: HTMLCanvasElement, stage: Stage): Promise<PaperGlobe> {
  const land = new Image();
  land.src = '/art/land.webp';
  await Promise.all([land.decode(), document.fonts.load("500 100px 'Host Grotesk Variable'")]);
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) throw new Error('webgl2');
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = { view: U('uView'), centre: U('uCentre'), pointer: U('uPointer'), s: U('uS'), form: U('uForm'), time: U('uTime'), r: U('uR'), spin: U('uSpin'), tilt: U('uTilt'), in: U('uIn'), px: U('uPx') };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const texture = (unit: number, src: TexImageSource, mip: boolean) => {
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mip ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };
  texture(0, land, true);
  gl.uniform1i(U('uLand'), 0); gl.uniform1i(U('uText'), 1);
  const buf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  let off = 0;
  for (const [n, size] of [['aCorner', 2], ['aHome', 2], ['aDest', 2], ['aSeed', 4]] as const) {
    const a = gl.getAttribLocation(prog, n);
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 40, off); off += size * 4;
  }

  let W = 1, H = 1, count = 0, dpr = 1, L = stage.layout(1, 1), textTex: WebGLTexture | null = null;
  const build = () => {
    const c = document.createElement('canvas');
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.scale(dpr, dpr);
    const rows = W < 720 ? stage.lines.narrow : stage.lines.wide;
    const font = (s: number) => { ctx.font = `500 ${s}px 'Host Grotesk Variable'`; ctx.letterSpacing = `${-0.035 * s}px`; };
    font(100);
    const widest = Math.max(...rows.map((l) => ctx.measureText(l).width));
    const size = Math.min(((W * 0.9) / widest) * 100, L.textH / rows.length);
    font(size);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    rows.forEach((l, i) => ctx.fillText(l, W / 2, L.textY + (i - (rows.length - 1) / 2) * size));
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    if (textTex) gl.deleteTexture(textTex);
    textTex = texture(1, c, false);
    // The globe and the headline are cut from the same squares.
    const n = Math.round((L.r * 2) / Math.max(13, Math.min(30, size * 0.15)));
    const s = (L.r * 2) / n;
    gl.uniform1f(u.s, s);
    const homes: number[][] = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * s - L.r, y = (j + 0.5) * s - L.r;
      if (Math.hypot(Math.max(0, Math.abs(x) - s / 2), Math.max(0, Math.abs(y) - s / 2)) < L.r) homes.push([x, y]);
    }
    const dests: number[][] = [];
    const ox = ((W / 2) % s) - s / 2, oy = (L.textY % s) - s / 2;
    for (let y = oy; y < H + s; y += s) for (let x = ox; x < W + s; x += s) {
      let ink = false;
      for (let b = 0.1; b < 1 && !ink; b += 0.2) for (let a = 0.1; a < 1; a += 0.2) {
        const X = Math.floor((x - s / 2 + a * s) * dpr), Y = Math.floor((y - s / 2 + b * s) * dpr);
        if (X >= 0 && Y >= 0 && X < c.width && Y < c.height && px[(Y * c.width + X) * 4 + 3] > 60) { ink = true; break; }
      }
      if (ink) dests.push([x, y]);
    }
    if (!dests.length) return;
    // Deal the squares out left to right so neighbours travel together, with some shuffling.
    homes.sort((a, b) => a[0] - b[0] + (Math.random() - 0.5) * L.r * 0.7);
    dests.sort((a, b) => a[0] - b[0] + (Math.random() - 0.5) * W * 0.2);
    const N = Math.max(homes.length, dests.length);
    const data = new Float32Array(N * 60);
    let k = 0;
    for (let i = 0; i < N; i++) {
      const h = homes[Math.floor((i * homes.length) / N)], d = dests[Math.floor((i * dests.length) / N)];
      const seed = [Math.random(), Math.random(), Math.random(), Math.random()];
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) { data.set([a, b, h[0], h[1], d[0], d[1], ...seed], k); k += 10; }
    }
    count = N * 6;
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  };

  const pointer = { x: -1e4, y: -1e4 };
  const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; const b = canvas.getBoundingClientRect(); pointer.x = e.clientX - b.left; pointer.y = e.clientY - b.top; };
  window.addEventListener('pointermove', move, { passive: true });

  let target = 0, p = 0, intro = 0, idle = 0;
  const home = -HOME.lon * RAD;
  const stop = frameLoop(canvas, (dt, time) => {
    p = damp(p, target, 7, dt);
    intro = damp(intro, 1, 3, dt);
    const turn = ramp(0, 0.3, p);
    idle += dt * 0.16 * (1 - turn);
    const { dy } = stage.onFrame(p, dt);
    const spin = home + (3.4 + (idle % (Math.PI * 2))) * (1 - turn);
    const tilt = 0.34 - 0.12 * turn;
    const cx = L.x, cy = L.top - L.r * 0.93 + dy;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.view, W, H); gl.uniform2f(u.centre, cx, cy); gl.uniform2f(u.pointer, pointer.x, pointer.y);
    gl.uniform1f(u.form, ramp(0.4, 0.8, p) * 1.0); gl.uniform1f(u.time, time); gl.uniform1f(u.r, L.r);
    gl.uniform1f(u.spin, spin); gl.uniform1f(u.tilt, tilt); gl.uniform1f(u.in, intro); gl.uniform1f(u.px, dpr);
    gl.drawArrays(gl.TRIANGLES, 0, count);
    const lat = HOME.lat * RAD, lon = HOME.lon * RAD + spin;
    const y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon), x = Math.cos(lat) * Math.sin(lon);
    stage.marker.style.transform = `translate3d(${cx + x * L.r}px, ${cy - (Math.cos(tilt) * y - Math.sin(tilt) * z) * L.r}px, 0)`;
    stage.marker.style.opacity = String(ramp(0.22, 0.28, p) * (1 - ramp(0.37, 0.41, p)));
  }, (w, h) => {
    W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    L = stage.layout(w, h);
    build();
  });
  return {
    setProgress: (v) => { target = v; },
    dispose() { stop(); window.removeEventListener('pointermove', move); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

// Procedural surfaces, drawn on the GPU: each one gives colour, normal and roughness/metal maps from the same drawing.
import * as THREE from 'three';

const LIB = /* glsl */`
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p, vec2 per){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float a=h1(mod(i,per)), b=h1(mod(i+vec2(1.,0.),per)), c=h1(mod(i+vec2(0.,1.),per)), d=h1(mod(i+vec2(1.,1.),per)); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float fbm(vec2 uv, vec2 per, int oct){ float s=0., a=.5; vec2 p=uv*per; for(int i=0;i<8;i++){ if(i>=oct) break; s+=a*vn(p,per); p*=2.; per*=2.; a*=.5; } return s; }
float crumple(vec2 uv, vec2 per){ vec2 p=uv*per, i=floor(p), f=fract(p); float m=9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), c=mod(i+g,per), o=h2(c), r=f-(g+o), sl=(h2(c+11.7)-.5)*2.; m=min(m, dot(r,sl)*.9+dot(r,r)*.8+h1(c+3.1)*.25); }
  return m/per.x; }
float worley(vec2 uv, vec2 per){ vec2 p=uv*per, i=floor(p), f=fract(p); float m=9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), o=h2(mod(i+g,per)), r=g+o-f; m=min(m,dot(r,r)); } return sqrt(m); }
`;

export const SURF = {
  // aluminium shield panels of the US modules
  hull: /* glsl */`void surf(vec2 uv, out vec3 col, out float h, out float ro, out float me){
    vec2 G=vec2(4.,8.); vec2 g=uv*G; float row=floor(g.y); g.x+=.5*mod(row,2.);
    vec2 id=mod(floor(g),G), f=fract(g); float r1=h1(id+.1), r2=h1(id+3.7), r3=h1(id+9.2), r4=h1(id+14.5);
    vec2 pt=f/G, ps=1./G, din=min(pt,ps-pt); float d=min(din.x,din.y);
    float seam=smoothstep(.0008,.0024,d);
    float n=fbm(uv,vec2(8.),5), n2=fbm(uv+.37,vec2(64.),3), st=fbm(uv+.2,vec2(96.,6.),3);
    col=vec3(.74,.745,.755)*(.78+.32*r1)*mix(vec3(1.,.975,.94),vec3(.95,.98,1.),r2)*(.88+.16*n)*(.93+.14*st);
    float s=1./32.; vec2 rep=abs(fract(pt/s+.5)-.5)*s; float fd=min(length(vec2(rep.x,din.y-.006)), length(vec2(din.x-.006,rep.y)));
    float bolt=smoothstep(.0013,.0022,fd);
    h=seam*.0035*(.6+.8*r3)+(f.x-.5)*(r2-.5)*.004+(f.y-.5)*(r1-.5)*.002+(1.-bolt)*.0012+n2*.0005;
    col*=mix(.5,1.,bolt)*mix(.2,1.,seam);
    if(r4>.62){ vec2 ii=abs(f-.5); float fr=max(ii.x-.30,ii.y-.27); float ln=smoothstep(.0,.025,abs(fr)); col*=mix(.55,1.,ln); h-=(1.-ln)*.0015; if(fr<0.) col*=.95; }
    else if(r4<.2){ vec2 lp=abs(f-vec2(.25+.5*r1,.35+.3*r2))-vec2(.06,.04+.08*r3); float lb=step(max(lp.x,lp.y),0.); col=mix(col,vec3(.08,.08,.09)+.6*vec3(r1,r2*.6,0.)*step(.75,r3),lb); }
    ro=.27+.16*r3+.16*n2+.07*st; me=.8; }`,
  // white quilted blankets
  mli: /* glsl */`void surf(vec2 uv, out vec3 col, out float h, out float ro, out float me){
    vec2 G=vec2(5.,7.); vec2 g=uv*G; vec2 id=mod(floor(g),G), f=fract(g); float r1=h1(id+.1), r2=h1(id+3.7);
    vec2 e=min(f,1.-f); float pill=pow(clamp(e.x*e.y*16.,0.,1.),.3);
    float w1=fbm(uv+.11,vec2(6.,14.),5), w2=abs(fbm(uv+.5,vec2(12.,10.),5)-.5)*2., w3=fbm(uv+.7,vec2(90.),2);
    float d=min(e.x/G.x,e.y/G.y);
    float stitch=smoothstep(.0,.0012,abs(d-.004)), dash=step(.45,fract((f.x+f.y)*18.));
    col=vec3(.84,.832,.80)*(.9+.14*r1)*(.86+.22*w1)*(.96+.06*w3); col*=mix(1.,mix(.62,1.,stitch),dash); col*=mix(.6,1.,smoothstep(0.,.0025,d));
    h=pill*.006*(.5+r2)+w2*.005+w1*.004+w3*.0003; ro=.74+.2*w1; me=0.; }`,
  // crumpled metallised foil (colour comes from the vertex colour: silver or gold)
  foil: /* glsl */`void surf(vec2 uv, out vec3 col, out float h, out float ro, out float me){
    float c1=crumple(uv,vec2(9.)), c2=crumple(uv+.31,vec2(23.)), c3=crumple(uv+.77,vec2(57.)); float n=fbm(uv,vec2(5.),4);
    h=(c1+c2*.9+c3*.7)*.55; col=vec3(.95,.94,.92)*(.8+.3*n); ro=.24+.22*n; me=1.; }`,
  // old solar blankets, amber
  saw: /* glsl */`void surf(vec2 uv, out vec3 col, out float h, out float ro, out float me){
    vec2 G=vec2(6.,6.); vec2 g=uv*G; vec2 id=mod(floor(g),G), f=fract(g); float r1=h1(id+.1), r2=h1(id+3.7);
    vec2 e=min(f,1.-f); float maj=smoothstep(.015,.045,min(e.x,e.y));
    vec2 c=fract(f*5.), ce=min(c,1.-c); float mnr=smoothstep(.04,.11,min(ce.x,ce.y)); vec2 cid=mod(floor(g*5.),G*5.); float r3=h1(cid+1.3);
    float n=fbm(uv,vec2(4.),4);
    vec3 base=mix(vec3(.17,.062,.016),vec3(.21,.08,.021),r1)*(.78+.4*r3)*(.8+.4*n);
    col=base*mix(.62,1.,mnr); col=mix(vec3(.34,.18,.07),col,maj);
    h=(f.y-.5)*(mod(id.y,2.)-.5)*.014+(1.-maj)*.0015+r3*.0004+(f.x-.5)*(r2-.5)*.004; ro=.50+.22*r3; me=.0; }`,
  // roll-out arrays, dark blue glass
  irosa: /* glsl */`void surf(vec2 uv, out vec3 col, out float h, out float ro, out float me){
    vec2 G=vec2(3.,6.); vec2 g=uv*G; vec2 id=mod(floor(g),G), f=fract(g); float r1=h1(id+.1), r2=h1(id+3.7);
    vec2 e=min(f,1.-f)/G; float maj=smoothstep(.002,.0045,min(e.x,e.y));
    vec2 q=f*vec2(6.,3.), c=fract(q), ce=min(c,1.-c)/(G*vec2(6.,3.)); float mnr=smoothstep(.0006,.0018,min(ce.x,ce.y)); vec2 cid=mod(floor(g*vec2(6.,3.)),G*vec2(6.,3.)); float r3=h1(cid+1.3);
    vec3 base=mix(vec3(.014,.017,.034),vec3(.022,.026,.05),r1)*(.75+.5*r3);
    col=mix(vec3(.05,.05,.065),base,mnr); col=mix(vec3(.17,.16,.16),col,maj);
    h=(f.x-.5)*(r2-.5)*.003+(f.y-.5)*(r1-.5)*.003+(1.-maj)*.001; ro=.10+.06*r3+(1.-mnr)*.3; me=0.; }`,
  // Russian arrays, black cells in a silver grid
  rucell: /* glsl */`void surf(vec2 uv, out vec3 col, out float h, out float ro, out float me){
    vec2 G=vec2(4.,4.); vec2 g=uv*G; vec2 id=mod(floor(g),G), f=fract(g); float r1=h1(id+.1), r2=h1(id+3.7);
    vec2 e=min(f,1.-f)/G; float maj=smoothstep(.006,.010,min(e.x,e.y));
    vec2 q=f*vec2(4.,6.), c=fract(q), ce=min(c,1.-c)/(G*vec2(4.,6.)); float mnr=smoothstep(.001,.0026,min(ce.x,ce.y)); vec2 cid=mod(floor(g*vec2(4.,6.)),G*vec2(4.,6.)); float r3=h1(cid+1.3);
    vec3 base=mix(vec3(.04,.052,.10),vec3(.068,.085,.15),r1)*(.7+.6*r3);
    col=mix(vec3(.15,.16,.18),base,mnr); col=mix(vec3(.40,.40,.39),col,maj);
    h=maj*-.002+(f.x-.5)*(r2-.5)*.004; ro=.36+.15*r3+(1.-mnr)*.25; me=(1.-maj)*.35; }`,
  // radiator panels, white with fine flow-tube print
  rad: /* glsl */`void surf(vec2 uv, out vec3 col, out float h, out float ro, out float me){
    float n=fbm(uv,vec2(6.),5), n2=fbm(uv+.4,vec2(48.),3);
    float gl=abs(fract(uv.x*24.)-.5); float tube=smoothstep(.06,.16,gl);
    float cs=abs(fract(uv.y*3.)-.5); float cross=smoothstep(.006,.012,.5-cs);
    vec2 id=floor(uv*vec2(2.,3.)); float r1=h1(id+2.1);
    col=vec3(.90,.905,.91)*(.9+.1*n)*(.95+.07*r1)*mix(.90,1.,tube)*mix(.72,1.,cross);
    h=(1.-tube)*.0012+(1.-cross)*-.002+n*.002; ro=.42+.25*n2; me=0.; }`,
  // generic paint / anodised metal
  paint: /* glsl */`void surf(vec2 uv, out vec3 col, out float h, out float ro, out float me){
    float n=fbm(uv,vec2(6.),6), n2=fbm(uv+.4,vec2(40.),4), st=fbm(uv+.2,vec2(80.,5.),3);
    float sc=smoothstep(.72,.78,fbm(uv+.9,vec2(3.,70.),3));
    col=vec3(.93)*(.84+.2*n)*(.94+.1*st)*(1.-.25*sc); h=n2*.0012+n*.002; ro=.45+.3*n2+.1*n; me=1.; }`,
};

export function makeBaker(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); mesh.frustumCulled = false; scene.add(mesh);
  const run = (frag, size, srgb) => {
    const rt = new THREE.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace });
    rt.texture.anisotropy = 16;
    mesh.material = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; varying vec2 vUv;\n' + LIB + frag });
    const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(old); mesh.material.dispose(); return rt.texture;
  };
  const surface = (src, size = 1024, ns = 1) => {
    const body = m => `const float PX=${(1 / size).toFixed(8)};\n${src}\nvoid main(){ vec3 c; float h,r,m; surf(vUv,c,h,r,m);\n` + (m === 0 ? 'gl_FragColor=vec4(c,1.);}' : m === 1 ? `vec3 c2; float hx,hy,r2,m2; surf(vUv+vec2(PX,0.),c2,hx,r2,m2); surf(vUv+vec2(0.,PX),c2,hy,r2,m2); vec3 n=normalize(vec3((h-hx)/PX*${ns.toFixed(3)},(h-hy)/PX*${ns.toFixed(3)},1.)); gl_FragColor=vec4(n*.5+.5,1.);}` : 'gl_FragColor=vec4(1.,r,m,1.);}');
    return { map: run(body(0), size, true), normalMap: run(body(1), size, false), orm: run(body(2), size, false) };
  };
  // four independent noise fields for the planet: R,G smooth; B,A billows at two sizes
  const noise = (size = 1024) => run(`void main(){ float a=fbm(vUv,vec2(8.),2), b=fbm(vUv+.37,vec2(8.),2); float w1=1.-worley(vUv,vec2(8.)), w2=1.-worley(vUv+.21,vec2(20.)); float w3=1.-worley(vUv+.63,vec2(16.)); gl_FragColor=vec4(a,b,w1*.6+w2*.4,w3); }`, size, false);
  return { surface, noise, run };
}

// small painted marks: flags, labels, hazard stripes (one atlas)
export function makeDecals() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#e9e8e4'; g.fillRect(0, 0, 1024, 512);
  // 0: Japan  (0,0,192,128)
  g.fillStyle = '#f2f1ee'; g.fillRect(0, 0, 192, 128); g.fillStyle = '#b8142a'; g.beginPath(); g.arc(96, 64, 38, 0, 7); g.fill();
  // 1: Russia (192,0,192,128)
  g.fillStyle = '#f2f1ee'; g.fillRect(192, 0, 192, 43); g.fillStyle = '#1b3f94'; g.fillRect(192, 43, 192, 43); g.fillStyle = '#c1272d'; g.fillRect(192, 86, 192, 42);
  // 2: hazard stripes (384,0,256,64)
  g.fillStyle = '#d9b21c'; g.fillRect(384, 0, 256, 64); g.fillStyle = '#1a1a1a'; for (let i = -2; i < 12; i++) { g.beginPath(); g.moveTo(384 + i * 32, 64); g.lineTo(384 + i * 32 + 16, 64); g.lineTo(384 + i * 32 + 48, 0); g.lineTo(384 + i * 32 + 32, 0); g.fill(); }
  g.fillStyle = '#e9e8e4'; g.fillRect(640, 0, 64, 64);
  // 3: placard with lines of tiny text (384,64,256,64)
  g.fillStyle = '#1d1f24'; g.fillRect(384, 64, 256, 64); g.fillStyle = '#d8d8d2'; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 5; y++) { let x = 392; while (x < 620) { const w = 6 + rnd() * 26; g.fillRect(x, 72 + y * 11, w, 5); x += w + 5; } }
  // 4: green squares / status marks (640,64,128,64)
  g.fillStyle = '#e9e8e4'; g.fillRect(640, 64, 128, 64); g.fillStyle = '#3f9a4c'; g.fillRect(648, 72, 48, 48); g.fillRect(712, 72, 48, 48);
  // 5: white placard with dark text lines (0,128,256,128)
  g.fillStyle = '#efeeea'; g.fillRect(0, 128, 256, 128); g.fillStyle = '#23262c'; for (let y = 0; y < 8; y++) { let x = 10; while (x < 236) { const w = 8 + rnd() * 30; g.fillRect(x, 138 + y * 14, w, 6); x += w + 6; } } g.strokeStyle = '#23262c'; g.lineWidth = 3; g.strokeRect(3, 131, 250, 122);
  // 6: red stripe band (256,128,256,32)
  g.fillStyle = '#b3262b'; g.fillRect(256, 128, 256, 32);
  // 7: blue disc mark (512,128,128,128)
  g.fillStyle = '#efeeea'; g.fillRect(512, 128, 128, 128); g.fillStyle = '#1d3f8f'; g.beginPath(); g.arc(576, 192, 52, 0, 7); g.fill(); g.fillStyle = '#efeeea'; g.beginPath(); g.arc(560, 176, 5, 0, 7); g.arc(590, 200, 4, 0, 7); g.arc(575, 215, 3, 0, 7); g.fill();
  // 8: yellow caution label (640,128,128,64)
  g.fillStyle = '#d8b020'; g.fillRect(640, 128, 128, 64); g.fillStyle = '#1a1a1a'; for (let y = 0; y < 3; y++) g.fillRect(650, 138 + y * 16, 60 + rnd() * 40, 7);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.generateMipmaps = true;
  const R = (x, y, w, h) => [(x + 1) / 1024, 1 - (y + h - 1) / 512, (x + w - 1) / 1024, 1 - (y + 1) / 512];
  return { tex: t, rect: { japan: R(0, 0, 192, 128), russia: R(192, 0, 192, 128), hazard: R(384, 0, 256, 64), text: R(384, 64, 256, 64), green: R(640, 64, 128, 64), placard: R(0, 128, 256, 128), red: R(256, 128, 256, 32), disc: R(512, 128, 128, 128), caution: R(640, 128, 128, 64) } };
}

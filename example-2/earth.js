// The planet is not a mesh: one full-screen shader shoots a ray per pixel at a sphere of true size (km),
// so the horizon curve, the haze and the limb are exact for the altitude, and there is no depth-buffer trouble.
import * as THREE from 'three';

const FRAG = /* glsl */`
precision highp float;
uniform sampler2D tEarth, tCloud, tNoise;
uniform mat4 uInvProj, uCamWorld;
uniform mat3 uRot;
uniform vec3 uCam, uSun;
uniform float uSunI, uCover, uBias, uWx, uHaze, uPuff;
varying vec2 vNdc;
const float R=6371., CH=3., RC=R+CH, PI=3.14159265;
const vec3 BETA=vec3(.045,.105,.245);          // vertical optical depth of clear air, r g b
const vec2 K=vec2(1./40000.,1./20000.);        // km to map units

vec2 ll(vec3 n){ float u=atan(n.z,-n.x)/(2.*PI), v=asin(clamp(n.y,-1.,1.))/PI+.5; float ub=fract(u+.5)-.5; return vec2(fwidth(u)<fwidth(ub)+1e-7 ? u : ub, v); }
float airmass(float c){ c=max(c,0.); return 1./(c+.025*exp(-11.*c)); }
vec4 NZ(vec2 uv, float f){ return texture2D(tNoise, uv*vec2(2.*f,f)); }   // one tile = 20000/f km

// Cloud amount 0..1 on the cloud shell. The map only says where the weather is (it is 20 km per pixel);
// the masses, the fields of small cumulus and their ragged edges are noise, warped and eroded at five sizes.
vec2 cloud(vec2 uv, float fine){
  vec4 a=NZ(uv,9.), b=NZ(uv+(a.rg-.5)*180.*K,34.);
  vec2 w=((a.rg-.5)*240.+(b.rg-.5)*70.)*K;
  float m=texture2D(tCloud, uv+w).r;
  float cov=m*uCover+uBias+(a.b-.55)*uWx+(b.r-.5)*uWx*.8;
  vec4 c=NZ(uv+w*.4,140.), d=NZ(uv+w*.4+(c.rg-.5)*5.*K,560.);
  float f1=fine>0. ? NZ(uv+(d.rg-.5)*1.2*K,2300.).b : .55, f2=fine>0. ? NZ(uv,9000.).a : .55;
  // big masses: the weather says where, four sizes of billows say what it looks like; never a solid sheet
  float det=b.b*.26+c.b*.30+d.b*.22+f1*.14+f2*.08;
  float lump=b.a*.5+c.g*.5;
  float base=smoothstep(.30,1.0,cov)*.78;
  float mass=(base*1.5+(lump-.5)*.5*base-(1.-det)*(1.28-base*.42))*1.9;
  // fields of small cumulus: separate puffs gathered in patches and streets
  float ptc=smoothstep(.22,.66,b.a*.45+c.r*.55+(cov-.45)*.7)*uPuff;
  float puff=c.a*.42+d.a*.30+f1*.18+f2*.10;
  float cum=(puff-(.84-.28*ptc))*4.5*smoothstep(.0,.25,ptc);
  // thin veils between
  float veil=smoothstep(.45,.95,cov+(c.g-.5)*.5)*(.10+.14*d.g);
  return vec2(clamp(max(max(mass,cum),veil),0.,1.), max(base*.5+(b.b*.24+c.b*.46+d.b*.30+f1*.10+f2*.04)*1.15+lump*.3-.42, puff*1.1-.1));
}

void main(){
  vec4 v=uInvProj*vec4(vNdc,1.,1.); vec3 d=normalize(uRot*(mat3(uCamWorld)*normalize(v.xyz/v.w)));
  vec3 o=uCam; float b=dot(o,d); vec3 perp=o-b*d; float p2=dot(perp,perp);
  float sunLit=uSunI/PI;
  vec3 col=vec3(0.);
  if(b<0. && p2<R*R){
    float t=-b-sqrt(max(R*R-p2,0.)); vec3 p=o+t*d, n=normalize(p); vec2 uv=ll(n);
    float mu=dot(n,uSun), nv=dot(n,-d), day=smoothstep(-.08,.25,mu), mu0=max(mu,0.);
    vec3 a=texture2D(tEarth,uv).rgb;
    float wm=smoothstep(1.3,2.2,a.b/(a.r+.0015))*(1.-smoothstep(.25,.5,a.r));
    // surface detail below the resolution of the map
    vec4 n1=NZ(uv,210.), n2=NZ(uv+n1.rg*.0004,950.), n3=NZ(uv,3500.);
    float wn=wm+(n1.a-.5)*.22+(n2.b-.5)*.12+(n3.a-.5)*.05;     // the coast: a ragged, sharp line instead of the blur of the map
    float water=smoothstep(.47,.53,wn), coast=water*(1.-smoothstep(.53,.80,wn));
    float rough=n1.r*.5+n2.g*.3+n3.r*.2;
    vec2 du=ll(normalize(p+uSun*2.5))-uv; vec4 m1=NZ(uv+du,210.), m2=NZ(uv+du+m1.rg*.0004,950.);
    float relief=clamp(1.+((n1.r-m1.r)*1.6+(n2.g-m2.g)*1.2+(n1.b-m1.b)*.8)*1.5,.6,1.4);   // hills lit from the side of the sun
    vec3 land=mix(a,vec3(dot(a,vec3(.34)))*vec3(1.08,1.,.82),.42)*(.55+.9*rough);
    land=mix(land,vec3(.30,.25,.16)*(.6+.8*n2.r),smoothstep(.45,.75,n1.g*.6+n2.b*.4)*.55);        // dry fields and bare ground
    land=mix(land,land*vec3(.55,.78,.5),smoothstep(.55,.8,n2.a*.5+n3.g*.5)*.6);                    // dark woods
    land*=relief;
    float shelf=smoothstep(.03,.16,a.g);                       // shallow, turquoise water in the map
    vec3 sea=vec3(.026,.043,.088)*(.88+.24*n1.g)*(.9+.2*NZ(uv,40.).r)+a*vec3(.5,.95,1.0)*shelf*(.35+.3*n1.r);
    vec3 hv=normalize(uSun-d); float nh=max(dot(n,hv),0.);
    float fres=.02+.98*pow(1.-max(nv,0.),5.);
    float glint=pow(nh,24.)*.10+pow(nh,160.)*.35*(.6+.8*n2.r);
    sea+=vec3(.12,.22,.38)*fres*.8;                            // sky mirrored at grazing angles
    sea=mix(sea,vec3(.10,.42,.46)*(.8+.5*n2.r),coast*.75);                                  // bright shallows along the shore
    vec3 surf=mix(land,sea,water)*mu0 + water*glint*vec3(1.,.96,.88);
    // shadow of the clouds on the ground
    vec3 ps=normalize(p+uSun*(CH/max(mu,.3))); float shd=cloud(ll(ps),1.).x;
    surf*=1.-.45*smoothstep(.0,.8,shd);
    // clouds, seen on their own shell (parallax against the ground)
    float tc=-b-sqrt(max(RC*RC-p2,0.)); vec3 pc=o+tc*d, nc=normalize(pc); vec2 uc=ll(nc);
    vec2 c0=cloud(uc,1.); float den=c0.x;
    vec3 tl=normalize(uSun-nc*dot(uSun,nc));
    vec2 c1=cloud(ll(normalize(pc+tl*1.1)),1.), c2=cloud(ll(normalize(pc+tl*4.0)),1.);
    // the top of the cloud is a bumpy surface: slopes towards the sun are bright, the far sides and the hollows are blue-grey
    float slope=(c0.y-c1.y)*3.4+(c0.y-c2.y)*3.6;
    float hollow=clamp(1.+(c0.y-max(c1.y,c2.y))*1.6,.55,1.);      // down in a crease between two billows
    float lit=clamp(.66+slope,0.,1.)*hollow*exp(-.55*max(c1.x-den,0.)-.35*max(c2.x-den,0.));
    float core=smoothstep(.15,.95,den);
    vec3 cc=mix(vec3(.33,.41,.57),vec3(1.,.995,.98),lit*(.55+.45*core))*(.84+.16*core)*(1.+1.75*smoothstep(.9,1.,lit)*core);
    cc*=max(dot(nc,uSun),0.)*.95+.05;
    float al=smoothstep(.0,.5,den); al*=.40+.60*smoothstep(.12,.85,den);
    surf=mix(surf,cc,al);
    // air between the ground and the camera
    float am=airmass(nv); vec3 tau=BETA*pow(am,1.6)*uHaze, T=exp(-tau);
    vec3 air=mix(vec3(.30,.47,.86),vec3(.62,.80,.96),pow(1.-max(nv,0.),3.))*(.35+.65*day)*(1.+1.6*pow(1.-max(nv,0.),4.));
    col=(surf*T+air*(1.-T)*.60)*sunLit*day;
  } else {
    float hgt=sqrt(p2)-R;                                       // lowest point of the ray above the ground
    if(b<0. && hgt<110.){
      vec3 pn=normalize(perp); float day=smoothstep(-.15,.25,dot(pn,uSun));
      vec3 tau=BETA*76.*exp(-hgt/4.2)*.3; vec3 sc=1.-exp(-tau);
      vec3 air=vec3(.20,.42,.95)*2.2;
      col=air*sc*.60*sunLit*day + vec3(.03,.10,.42)*exp(-hgt/5.5)*.16*sunLit*day*(1.-sc.b*.6);
    }
  }
  if(!(col.r>=0.&&col.g>=0.&&col.b>=0.)) col=vec3(.20,.42,.95)*.6*sunLit;
  gl_FragColor=vec4(col,1.);
}`;

export function makeEarth({ earth, clouds, noise }) {
  const u = { tEarth: { value: earth }, tCloud: { value: clouds }, tNoise: { value: noise }, uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uRot: { value: new THREE.Matrix3() }, uCam: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uSunI: { value: 6 }, uCover: { value: 1 }, uBias: { value: 0 }, uWx: { value: .6 }, uHaze: { value: .10 }, uPuff: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vNdc; void main(){ vNdc=position.xy; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: FRAG });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.castShadow = mesh.receiveShadow = false;
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3(), N = new THREE.Vector3(), E = new THREE.Vector3(), m4 = new THREE.Matrix4(), att = new THREE.Matrix4(), tmp = new THREE.Vector3();
  // place: { lat, lon, heading (deg, from north to east), alt (km), roll, pitch (deg, attitude of the station against the local vertical) }, s: seconds flown, sun: direction to the sun in the station frame
  mesh.place = (camera, place, s, sun, yaw = 0) => {
    const la = place.lat * Math.PI / 180, th = (place.lon / 360 + .5) * Math.PI * 2, ps = place.heading * Math.PI / 180, alt = place.alt ?? 408;
    U.set(-Math.cos(la) * Math.cos(th), Math.sin(la), Math.cos(la) * Math.sin(th)); N.set(Math.sin(la) * Math.cos(th), Math.cos(la), -Math.sin(la) * Math.sin(th)); E.set(Math.sin(th), 0, Math.cos(th));
    F.copy(N).multiplyScalar(Math.cos(ps)).addScaledVector(E, Math.sin(ps));
    const w = s * 7.66 / (6371 + alt), c = Math.cos(w), sn = Math.sin(w); Y.copy(U).multiplyScalar(c).addScaledVector(F, sn); Z.copy(F).multiplyScalar(c).addScaledVector(U, -sn); X.crossVectors(Y, Z);
    m4.makeBasis(X, Y, Z); att.makeRotationFromEuler(new THREE.Euler((place.pitch || 0) * Math.PI / 180, 0, (place.roll || 0) * Math.PI / 180)); m4.multiply(att);
    u.uSun.value.copy(sun).normalize().applyMatrix4(m4);      // the light on the ground does not turn with the station
    m4.multiply(att.makeRotationY(yaw));                       // the station yaws under the camera; the ground holds still behind it
    u.uRot.value.setFromMatrix4(m4); camera.updateMatrixWorld(); u.uCamWorld.value.copy(camera.matrixWorld); u.uInvProj.value.copy(camera.projectionMatrixInverse);
    tmp.copy(camera.position).multiplyScalar(.001).applyMatrix4(m4); u.uCam.value.copy(Y).multiplyScalar(6371 + alt).add(tmp);
    u.uCover.value = place.cover ?? 1; u.uBias.value = place.bias ?? 0; u.uWx.value = place.wx ?? .6; u.uHaze.value = place.haze ?? .10; u.uPuff.value = place.puff ?? 1;
    return m4;
  };
  return mesh;
}

// What the metal sees: black sky, a bright blue-white planet below, a thin bright limb. Baked into a PMREM.
export function makeEnv(renderer, { down = new THREE.Vector3(0, -1, 0), sun = new THREE.Vector3(0, 1, 0), level = 1 } = {}) {
  const sc = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { uDown: { value: down.clone().normalize() }, uSun: { value: sun.clone().normalize() }, uL: { value: level } }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`precision highp float; varying vec3 vD; uniform vec3 uDown, uSun; uniform float uL;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
      float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 d=normalize(vD); float c=dot(d,uDown); float dip=.339;               // sine of the horizon dip at 408 km
        vec3 col=vec3(0.);
        if(c>dip){ float k=(c-dip)/(1.-dip); float cl=smoothstep(.42,.68,n3(d*5.)*.6+n3(d*13.)*.4);
          vec3 sea=mix(vec3(.30,.48,.85),vec3(.07,.16,.42),pow(k,.6)); col=mix(sea,vec3(.92,.94,.97),cl*(.35+.5*k))*uL; col+=vec3(.5,.7,1.)*exp(-k*30.)*uL*.8; }
        else col=vec3(.25,.5,1.)*exp(-(dip-c)*70.)*uL*.9;
        gl_FragColor=vec4(col,1.); }` });
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(20, 64, 32), mat));
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(sc, 0, .1, 100); pm.dispose(); mat.dispose(); return rt.texture;
}

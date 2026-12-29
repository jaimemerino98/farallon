/* Farallón: la escuela sitiada. Todo el juego está aquí; three.min.js es la librería 3D.
   Para ajustar la dificultad, mira AJUSTES, TIPOS, ARMAS y ESPECIALES. */
{
const DUELO = { bajas: 15, minutos: 8, dano: .35, tope: 45, vuelta: 3.5, radio: 52 }; // todos contra todos
const AJUSTES = { vida: 100, velocidad: 6.4, puntosIniciales: 500, maxVivos: 22, descanso: 6 };

const ARMAS = { // hechizo principal (botón amarillo)
  chispa:   { n: 'Chispa',          cad: .26, dano: 34,  vel: 30, color: 0xffe27a, tam: .55 },
  erizo:    { n: 'Erizo de luz',    cad: .5,  dano: 36,  vel: 28, color: 0xff8bd0, tam: .5, abanico: 5 },
  lanza:    { n: 'Lanza de luna',   cad: .55, dano: 125, vel: 46, color: 0xbfe6ff, tam: .8, atraviesa: 5 },
  enjambre: { n: 'Enjambre',        cad: .11, dano: 26,  vel: 27, color: 0x9dff70, tam: .38 },
  sol:      { n: 'Sol de bolsillo', cad: .75, dano: 110, vel: 22, color: 0xff9a3d, tam: 1, explota: 3.4 },
};
const ESPECIALES = [
  { n: 'Escarcha', cd: 11, dano: 45,  radio: 9 },   // congela alrededor
  { n: 'Ascua',    cd: 6,  dano: 190, radio: 5 },   // bola explosiva
  { n: 'Trueno',   cd: 8,  dano: 260, saltos: 7 },  // salta de uno a otro
];
const TIPOS = {
  algarero:  { n: 'Algarero',  vida: 1,   vel: 1,    dano: 30, r: .55, alto: 1.3, pts: 60 },
  grajo:     { n: 'Grajo de sal', vida: .55, vel: 1.55, dano: 18, r: .5, alto: 1.5, pts: 70, vuela: true },
  farolero:  { n: 'Pez farol', vida: 1.1, vel: .85, dano: 22, r: .6, alto: 1.4, pts: 80, dispara: true },
  campanudo: { n: 'Campanudo', vida: 4.5, vel: .62, dano: 48, r: .95, alto: 1.7, pts: 150 },
  rector:    { n: 'El Rector Ahogado', vida: 1, vel: .8, dano: 45, r: 1.5, alto: 3, pts: 1000, jefe: true },
};

/* ---------- utilidades ---------- */
const $ = id => document.getElementById(id), T = THREE;
const PI = Math.PI, { sin, cos, abs, min, max, hypot, atan2, floor, sqrt } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[floor(Math.random() * a.length)];
let semilla = 7; const sr = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
const angDif = (a, b) => { let d = (a - b) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };

/* piezas unidas en una sola malla. Cada color lleva su material: [color, textura, rugosidad, metal, luz] */
const LISO = 0, SILLAR = 1, MADERA = 2, TEJA = 3, HIERBA = 4, TIERRA = 5, LOSA = 6, METAL = 7, CORTEZA = 8, ROCA = 9;
const MATERIAL = {
  0x8d7d95: [0x9a9084, SILLAR, .95], 0x9a879b: [0xa79c8e, SILLAR, .95], 0x7f7089: [0x857d74, SILLAR, .95], 0x85728f: [0x9c9183, SILLAR, .95],
  0xcbb0a6: [0xb9ad9c, ROCA, .9], 0xd6bcae: [0xbfb3a2, ROCA, .9], 0xb59fa8: [0xa69b8d, ROCA, .9], 0x8d8bbd: [0x8d8f96, ROCA, .85],
  0xc9553f: [0x8e4a35, TEJA, .8], 0xe0674f: [0xa63c2c, SILLAR, .7], 0xf3e2d0: [0xe6dccb, SILLAR, .75],
  0xffd873: [0xffb45a, LISO, .5, 0, 1.5], 0xffe08a: [0xffc070, LISO, .4, 0, 3], 0xffe9a8: [0xffe0a0, LISO, .3, 0, 2], 0x7dffd6: [0x3fbf9f, LISO, .2, 0, .6],
  0x5f5270: [0x4c4742, ROCA, .8], 0x3a2546: [0x3a2a20, MADERA, .8], 0x333333: [0x3a3d40, METAL, .6, .5], 0x59d3cf: [0x2c6a6c, LISO, .08],
  0x7a5148: [0x6b4a34, MADERA, .85], 0x5b3a48: [0x4d3524, MADERA, .7], 0x7a4a3e: [0x5c4230, MADERA, .85], 0xd98a5f: [0x8a6a4a, MADERA, .85], 0x9a6048: [0x74502f, MADERA, .8],
  0x5c5a88: [0x7c7d84, SILLAR, .85], 0xffcf3f: [0xc9973c, METAL, .32, 1], 0xff7d5c: [0xb8643c, METAL, .35, 1], 0xd9f0dd: [0xb9c4b8, METAL, .5, .7], 0x3f7a4c: [0x3f6a35, LISO, .8],
};
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color();
function pz(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), a = geo.parameters || {}, u = g.attributes.uv, k = geo.type;
  if (k === 'BoxGeometry') for (let i = 0; i < u.count; i++) { const f = floor(i / 6), w = (f < 2 ? a.depth : a.width), h = f === 2 || f === 3 ? a.depth : a.height; u.setXY(i, u.getX(i) * w + x + z, u.getY(i) * h + (f === 2 || f === 3 ? 0 : y)); }
  else { const R = a.radiusBottom ?? a.radius ?? .5, U = /Cyl|Con/.test(k) ? [2 * PI * max(R, a.radiusTop || 0), a.height] : /Torus/.test(k) ? [2 * PI * R, 2 * PI * a.tube] : /Lathe|Capsule/.test(k) ? [2, 2] : [2 * PI * R, PI * R]; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * U[0] * sx + x, u.getY(i) * U[1] * sy + y); }
  if (/Cyl|Con/.test(k) && a.radialSegments < 6) g.computeVertexNormals();
  g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)));
  g.userData.c = color; return g;
}
function une(l) {
  let n = 0; for (const g of l) n += g.attributes.position.count;
  const r = new T.BufferGeometry(), P = new Float32Array(n * 3), Q = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), K = new Float32Array(n * 4); let o = 0;
  for (const g of l) {
    P.set(g.attributes.position.array, o * 3); Q.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2);
    const c = g.userData.c, m = Array.isArray(c) ? c : MATERIAL[c] || [c, LISO, .75]; _c.set(m[0]);
    for (let i = 0; i < g.attributes.position.count; i++) { _c.toArray(C, (o + i) * 3); K.set([m[1], m[2], m[3] || 0, m[4] || 0], (o + i) * 4); }
    o += g.attributes.position.count;
  }
  const A = (k, a, t) => r.setAttribute(k, new T.BufferAttribute(a, t)); A('position', P, 3); A('normal', Q, 3); A('uv', U, 2); A('color', C, 3); A('aMat', K, 4);
  return r;
}
/* normales suaves tras deformar */
function suave(g) {
  if (g.index) { const h = g.type, a = g.parameters; g = g.toNonIndexed(); g.type = h; g.parameters = a; } g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = [];
  for (let i = 0; i < p.count; i++) { const q = k[i] = Math.round(p.getX(i) * 500) + '_' + Math.round(p.getY(i) * 500) + '_' + Math.round(p.getZ(i) * 500), v = m.get(q) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(q, v); }
  for (let i = 0; i < p.count; i++) { const v = m.get(k[i]), l = hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } return g;
}
const defo = (g, a, f = 3) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + a * (sin(x * f + 1.3) * cos(y * f * 1.1) + .6 * sin(z * f * 1.9 + y * f) + .35 * cos(x * f * 3.7 + z * f * 2.9)); p.setXYZ(i, x * k, y * k, z * k); } return suave(g); };
/* torno con pliegues de tela: puntos [radio, altura] */
const lat = (pts, pl = 0, n = 26, k = 9) => { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n), p = g.attributes.position, y0 = pts[0][1], y1 = pts[pts.length - 1][1]; if (pl) for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = atan2(z, x), t = 1 - (p.getY(i) - y0) / (y1 - y0), q = 1 + pl * t * (sin(a * k) + .5 * sin(a * k * 2 + 2)); p.setX(i, x * q); p.setZ(i, z * q); } return suave(g); };
const caps = (r, l) => new T.CapsuleGeometry(r, l, 5, 12);
const caja = (w, h, d) => new T.BoxGeometry(w, h, d), cil = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n < 6 ? n : max(18, n * 2)),
  bola = (r, d = 1) => new T.IcosahedronGeometry(r, d ? 4 : 2), cono = (r, h, n = 7) => new T.ConeGeometry(r, h, n < 6 ? n : max(16, n * 2));

/* ---------- escena ---------- */
const lienzo = $('c'), escenario = $('stage');
const ren = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
let escalaPx = min(window.devicePixelRatio || 1, 1.75);
ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12;
ren.shadowMap.enabled = true;  ren.shadowMap.type = T.PCFShadowMap; ren.shadowMap.autoUpdate = false;
const esc = new T.Scene(); esc.fog = new T.Fog(0xb08a78, 45, 290);
const cam = new T.PerspectiveCamera(58, 2, .3, 900);
esc.add(new T.HemisphereLight(0xb9c4dd, 0x4a3f33, .75));
const sol = new T.DirectionalLight(0xffb679, 4.2); sol.position.set(-95, 58, 62); sol.castShadow = true;
Object.assign(sol.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, near: 1, far: 320 }); esc.add(sol.target);
sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0012; sol.shadow.normalBias = .25; esc.add(sol);
const luz = new T.PointLight(0xffc070, 14, 16, 1.7); esc.add(luz);
/* texturas de superficie generadas al cargar: R color, GB relieve, A rugosidad. Cada capa cubre 3 metros */
const TN = 512, texturas = (() => {
  const base = (() => { // ruido que se repite sin costuras
    const o = new Float32Array(TN * TN); let amp = .5;
    for (const f of [4, 8, 16, 32, 64]) { const g = Float32Array.from({ length: f * f }, sr), e = TN / f; for (let y = 0; y < TN; y++) { const v = y / e, j = floor(v), t = v - j, ty = t * t * (3 - 2 * t), a = j * f, b = ((j + 1) % f) * f; for (let x = 0; x < TN; x++) { const u = x / e, i = floor(u), q = u - i, tx = q * q * (3 - 2 * q), k = (i + 1) % f; o[y * TN + x] += amp * lerp(lerp(g[a + i], g[a + k], tx), lerp(g[b + i], g[b + k], tx), ty); } } amp *= .5; }
    return o;
  })();
  const R = (x, y) => base[((y | 0) & 511) * TN + ((x | 0) & 511)], az = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5; return v - floor(v); };
  const bloques = (x, y, nx, ny, junta, seed) => { const wx = x + (R(x * 2, y * 2) - .5) * 9, wy = y + (R(y * 2 + 99, x * 2) - .5) * 9, h = TN / ny, j = ((floor(wy / h) % ny) + ny) % ny, w = TN / nx, xx = wx + (j % 2 ? w / 2 : 0) + az(j, seed) * 30, i = ((floor(xx / w) % nx) + nx) % nx, fx = xx / w - floor(xx / w), fy = wy / h - floor(wy / h), d = min(min(fx, 1 - fx) * w, min(fy, 1 - fy) * h); return [smooth(junta * .3, junta, d), az(i + 7, j + seed)]; };
  const capas = [ // devuelven [altura, color, rugosidad]
    (x, y) => { const n = R(x, y), t = sin(x * .785) * sin(y * .785) * .06; return [n * .5 + t, .86 + n * .28 + t, .95 + n * .1]; },
    (x, y) => { const [b, t] = bloques(x, y, 4, 7, 9, 1), n = R(x, y), m = smooth(.56, .72, R(x * .5 + 80, y * .5)); return [b * (.8 + t * .3) + n * .7, (.5 + .5 * b) * (.72 + t * .32 + n * .35) * (1 - m * .3), .8 + n * .3]; },
    (x, y) => { const p = floor(y / 64), q = (y % 64) / 64, b = smooth(0, .06, min(q, 1 - q)), g = R(x * .25 + p * 57, y * 5 + p * 91), v = .5 + .5 * sin(g * 42); return [b * .9 + g * .5 + v * .12, (.4 + .6 * b) * (.6 + g * .55 + v * .1 + az(p, 3) * .16), .8 + g * .3]; },
    (x, y) => { const h = 64, j = floor(y / h), w = 64, xx = x + (j % 2) * 32, i = floor(xx / w) & 7, u = (xx / w - floor(xx / w)) * 2 - 1, v = y / h - j, c = clamp(1 - abs(u) ** 3 * .6, 0, 1), k = az(i, j), n = R(x, y); return [(1 - v) * 1.2 * c + n * .3, (.5 + .5 * smooth(0, .2, 1 - v)) * (.62 + k * .45 + n * .3) * (abs(u) > .93 ? .55 : 1), .85 + n * .2]; },
    (x, y) => { const n = R(x, y), f = R(x * 4, y * 2 + n * 60), g = R(x * 2 + 200, y * 4); return [f + g * .7, .45 + f * .55 + g * .35 + (n - .5) * .5, 1]; },
    (x, y) => { const n = R(x, y), f = R(x * 3, y * 3), c = smooth(.56, .66, R(x * 2 + 40, y * 2 + 90)); return [n * .7 + f * .5 + c * .7, .55 + n * .5 + f * .15 + c * .3, .95 + n * .1]; },
    (x, y) => { const [b, t] = bloques(x, y, 3, 4, 8, 5), n = R(x, y), f = R(x * 3 + 9, y * 3); return [b + n * .4 + f * .15, (.42 + .58 * b) * (.66 + t * .36 + n * .35), .72 + n * .4]; },
    (x, y) => { const n = R(x, y), l = R(x * .3, y * 6), p = smooth(.5, .68, n); return [n * .25 + l * .1 + p * .15, .8 + l * .3 - p * .3, .75 + p * .7 + l * .2]; },
    (x, y) => { const n = R(x * 2.0, y * .5), v = abs(sin(n * 26)); return [v * .9 + R(x * 2, y * 2) * .4, .45 + v * .5 + n * .3, 1]; },
    (x, y) => { const n = R(x, y), v = abs(R(x + 77, y + 31) - .5) * 4, f = R(x * 3, y * 3); return [n * 1.4 + min(1, v) * .5 + f * .25, .6 + n * .45 + min(1, v) * .12 + f * .1, .9 + n * .15]; },
  ], fuerza = [1.2, 5, 4, 7, 5, 5, 5, 1.3, 6, 6];
  const D = new Uint8Array(TN * TN * 4 * capas.length), h = new Float32Array(TN * TN);
  capas.forEach((f, c) => {
    const o0 = c * TN * TN * 4; for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) { const i = y * TN + x, v = f(x, y); h[i] = v[0]; D[o0 + i * 4] = clamp(v[1] * 127, 0, 255); D[o0 + i * 4 + 3] = clamp(v[2] * 200, 0, 255); }
    for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) { const i = y * TN + x, dx = (h[y * TN + ((x + 1) & 511)] - h[y * TN + ((x - 1) & 511)]) * fuerza[c], dy = (h[((y + 1) & 511) * TN + x] - h[((y - 1) & 511) * TN + x]) * fuerza[c], l = 1 / sqrt(dx * dx + dy * dy + 1); D[o0 + i * 4 + 1] = 127.5 - dx * l * 127; D[o0 + i * 4 + 2] = 127.5 - dy * l * 127; }
  });
  const t = new T.DataArrayTexture(D, TN, TN, capas.length); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
const RELIEVE = `uniform sampler2DArray tx;vec4 tm;vec3 relieve(vec3 N,vec2 uv,vec2 n){n=n*2.-1.;vec3 e=-vViewPosition,a=dFdx(e),b=dFdy(e);vec2 s=dFdx(uv),t=dFdy(uv);vec3 q=cross(b,N),r=cross(N,a),X=q*s.x+r*t.x,Y=q*s.y+r*t.y;float d=max(dot(X,X),dot(Y,Y)),k=d==0.?0.:inversesqrt(d);return normalize(X*k*n.x+Y*k*n.y+N*sqrt(max(.05,1.-dot(n,n))));}`;
const verdes = [], viento = { value: 0 }, vJug = { value: new T.Vector3(0, 0, -9) };
const APARTA = '{vec3 p=-vViewPosition;float k=clamp(dot(p,vj)/dot(vj,vj),0.,1.),d=length(p-vj*k);if(d<1.9+fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)*1.1)discard;}'; // ramas y hojas se apartan entre la cámara y el jugador
function superficie(op, aparta) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, ...op });
  m.onBeforeCompile = s => {
    s.uniforms.tx = { value: texturas };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat;varying vec4 vM;varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aMat;vU=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vM;varying vec2 vU;').replace('void main() {', RELIEVE + 'void main() {')
      .replace('#include <color_fragment>', '#include <color_fragment>\ntm=texture(tx,vec3(vU/3.,floor(vM.x+.5)));diffuseColor.rgb*=tm.r*2.;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*vM.y*tm.a*1.275,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.z;')
      .replace('#include <normal_fragment_maps>', 'normal=relieve(normal,vU,tm.gb);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor*vM.w;');
    if (aparta) { s.uniforms.vj = vJug; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 vj;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + APARTA); }
  };
  m.customProgramCacheKey = () => 'sup' + !!aparta;
  return m;
}
const M = superficie(), MTronco = superficie({}, true), MGolpe = superficie({ emissive: 0xc06a30 }), MHielo = superficie({ color: 0xbfeaff, emissive: 0x2c7fa6, roughness: .3 });

const dirSol = sol.position.clone().normalize(), dirCielo = new T.Vector3(-.82, .17, .55).normalize();
/* cielo con nubes: se dibuja una vez y sirve de fondo, de reflejos y de luz ambiente */
const cieloTx = (() => {
  const c = new T.Scene(), rt = new T.WebGLCubeRenderTarget(1024, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  c.add(new T.Mesh(new T.SphereGeometry(10, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { s: { value: dirCielo } },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 s;float h(vec3 p){p=fract(p*.3183+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float f(vec3 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=p*2.03+7.1;a*=.5;}return r;}
    void main(){vec3 d=normalize(v);float y=max(d.y,0.),k=max(dot(d,s),0.);
    vec3 c=mix(vec3(.62,.36,.22),vec3(.23,.27,.37),smoothstep(0.,.32,y));c=mix(c,vec3(.055,.085,.17),smoothstep(.25,.95,y));
    c=mix(c,vec3(1.15,.55,.22),pow(k,5.)*.75*(1.-smoothstep(.1,.6,y)));c+=vec3(2.2,1.1,.4)*pow(k,60.)*.7;c+=vec3(30.,17.,7.)*smoothstep(.9994,.9997,k);
    vec2 q=d.xz/(d.y+.16);vec3 p=vec3(q*1.15,3.);p.xy+=f(p*1.4)*.7;float m=f(p*1.7),e=f(p*1.7+vec3(s.xz*.28,.1));float a=smoothstep(.47,.74,m)*smoothstep(.0,.09,d.y);
    float l=clamp(.5+(m-e)*3.2,0.,1.);vec3 w=mix(vec3(.10,.10,.145),vec3(1.05,.56,.34),l*(.35+.65*pow(k,1.5)+.12));w+=vec3(1.4,.7,.3)*pow(k,9.)*l;c=mix(c,w,a*.92);
    c=mix(c,vec3(.43,.27,.2)*(1.+k*.7),1.-smoothstep(-.02,.07,d.y));gl_FragColor=vec4(c,1.);}` })));
  new T.CubeCamera(.1, 50, rt).update(ren, c); return rt.texture;
})();
esc.background = cieloTx; esc.environment = new T.PMREMGenerator(ren).fromCubemap(cieloTx).texture; esc.environmentIntensity = .75;

/* mar: olas, reflejo del cielo, brillo del sol y espuma en la orilla */
const mar = new T.Mesh(new T.CircleGeometry(800, 64).rotateX(-PI / 2), new T.ShaderMaterial({
  uniforms: { t: { value: 0 }, tx: { value: texturas }, cielo: { value: cieloTx }, s: { value: dirCielo }, nb: { value: esc.fog.color } },
  vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `uniform highp sampler2DArray tx;uniform samplerCube cielo;uniform vec3 s,nb;uniform float t;varying vec3 w;
  void main(){vec3 e=w-cameraPosition;float D=length(e);vec3 v=e/D;float a=atan(w.z,w.x),d=188.+11.*sin(a*3.+1.)+7.*sin(a*7.)+4.*sin(a*13.+2.)-length(w.xz);
  vec2 n=(texture(tx,vec3(w.xz/19.+t*vec2(.012,.007),9.)).gb+texture(tx,vec3(w.zx/11.-t*vec2(.013,.011),9.)).gb+texture(tx,vec3(w.xz/4.3+t*vec2(-.03,.024),9.)).gb*.7-1.35)*.62;
  n*=mix(1.,.25,smoothstep(30.,220.,D));vec3 N=normalize(vec3(n.x,1.,n.y));vec3 r=reflect(v,N);r.y=abs(r.y);
  float f=.03+.97*pow(1.-max(dot(-v,N),0.),5.);vec3 c=mix(vec3(.008,.035,.05),vec3(.03,.13,.13),smoothstep(-22.,0.,d));c=mix(c,textureLod(cielo,r,1.5).rgb,clamp(f,0.,.85));
  c+=vec3(3.,1.6,.7)*pow(max(dot(r,s),0.),260.);float z=texture(tx,vec3(w.xz/7.+t*.01,9.)).r,o=sin(d*1.1+t*.9+z*5.)*.5+.5;c=mix(c,vec3(.62,.58,.54),smoothstep(-7.,-.5,d)*smoothstep(.62,.95,o*.55+z*.75)*.8);
  c=mix(c,nb,smoothstep(90.,480.,D)*.8);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }));
mar.position.y = -.8; esc.add(mar);

/* ---------- isla ---------- */
const ZONAS = [ // x,z centro · hw,hd medio tamaño · h altura · puerta: lado abierto
  { id: 'patio', n: 'Patio de los fareros', x: 0, z: 0, hw: 17, hd: 17, h: 3 },
  { id: 'faro', n: 'El gran faro', x: 0, z: -40, hw: 22, hd: 15, h: 3.5 },
  { id: 'inv', n: 'Invernadero', x: -52, z: -10, hw: 11, hd: 13, h: 4.5, puerta: 'e', coste: 750 },
  { id: 'bib', n: 'Biblioteca hundida', x: 53, z: -14, hw: 12, hd: 12, h: 5, puerta: 'o', coste: 1250 },
  { id: 'obs', n: 'Observatorio', x: -34, z: 48, hw: 12, hd: 12, h: 8, puerta: 'n', coste: 2000 },
  { id: 'mue', n: 'Embarcadero', x: 38, z: 50, hw: 12, hd: 11, h: 1 },
  { id: 'int', n: 'El internado', x: 0, z: -92, hw: 30, hd: 22, h: 3.5 },
  { id: 'sal', n: 'Laberinto de sal', x: -112, z: -62, hw: 23, hd: 23, h: 4 },
  { id: 'lun', n: 'Círculo de la luna', x: -80, z: -118, hw: 14, hd: 14, h: 7 },
  { id: 'fue', n: 'Fuerte viejo', x: 72, z: -104, hw: 22, hd: 20, h: 6 },
  { id: 'min', n: 'Mina de ámbar', x: 122, z: -50, hw: 21, hd: 21, h: 4 },
  { id: 'pue', n: 'Pueblo pesquero', x: 112, z: 58, hw: 27, hd: 24, h: 1.8 },
  { id: 'bar', n: 'Cementerio de barcos', x: 38, z: 126, hw: 25, hd: 14, h: 1 },
  { id: 'mol', n: 'Molino y granja', x: -118, z: 48, hw: 22, hd: 20, h: 6 },
  { id: 'vig', n: 'Torre del vigía', x: -62, z: 116, hw: 13, hd: 12, h: 8 },
];
const Z = Object.fromEntries(ZONAS.map(z => [z.id, z]));
const costa = a => 188 + 11 * sin(a * 3 + 1) + 7 * sin(a * 7) + 4 * sin(a * 13 + 2);
const MUNDO = 424; // metros que cubre el mapa
const dCosta = (x, z) => costa(atan2(z, x)) - hypot(x, z);
const dRect = (o, x, z) => hypot(max(0, abs(x - o.x) - o.hw), max(0, abs(z - o.z) - o.hd));
function H(x, z) {
  let h = 3 + 1.5 * sin(x * .07 + 1) * cos(z * .06) + .8 * sin(x * .15 + z * .11) + .4 * cos(z * .23 - x * .05);
  for (const o of ZONAS) h = lerp(o.h, h, smooth(1.5, 17, dRect(o, x, z)));
  return lerp(-6, h, smooth(-7, 5, dCosta(x, z)));
}
const CAMINOS = [[0, 14, 0, -26], [0, 0, -42, -10], [0, 0, 42, -14], [0, 10, -34, 36], [0, 10, 36, 44], [-34, 36, -42, -10], [36, 44, 42, -14],
  [-26, -20, -36, -66], [26, -20, 36, -66], [-36, -66, 36, -66], [-36, -66, -36, -90], [36, -66, 36, -90], [-36, -90, -29, -90], [36, -90, 29, -90], [-64, -10, -88, -56], [-36, -80, -88, -62], [-36, -90, -68, -114], [36, -90, 52, -104], [66, -14, 102, -46], [72, -84, 102, -56], [48, 46, 86, 58], [122, -28, 112, 34], [38, 60, 38, 112], [-46, 46, -96, 48], [-64, -10, -104, 28], [-34, 60, -58, 104], [-49, 116, 14, 126]];
const dCam = (x, z) => { let d = 99; for (const [a, b, c, e] of CAMINOS) { const vx = c - a, vz = e - b, t = clamp(((x - a) * vx + (z - b) * vz) / (vx * vx + vz * vz), 0, 1); d = min(d, hypot(x - a - vx * t, z - b - vz * t)); } return d + sin(x * .4) * .5 + cos(z * .5) * .5; };
const ZCOL = { patio: 0x9b9184, faro: 0x958b7f, inv: 0x5d4a35, bib: 0x8d8378, obs: 0x85868c, mue: 0x7a5d40, int: 0x958b7f, sal: 0xcfc6b8, lun: 0x6f7a52, fue: 0x8d8378, min: 0x6a4d33, pue: 0x927a5c, bar: 0xb59c74, mol: 0x7d6a3f, vig: 0x85868c };
const SUELO = { mue: 'mad', inv: 'tierra', min: 'tierra', pue: 'tierra', mol: 'tierra', lun: '', bar: 'arena', sal: 'arena' }; // el resto, losas
function colorSuelo(x, z, o) { // colores del mapa
  const d = dCosta(x, z), n = sin(x * .9) * cos(z * .8) * .5 + .5;
  o.set(0x5c6b38).lerp(_c.set(0x43532c), n * .8);
  const c = dCam(x, z); if (c < 2.6) o.lerp(_c.set(0xa08463), 1 - smooth(1.5, 2.6, c));
  for (const q of ZONAS) if (dRect(q, x, z) < 1) o.set(ZCOL[q.id]);
  if (d < 7) o.lerp(_c.set(0xc4ac82), 1 - smooth(3, 7, d));
  return o;
}
{
  const trozo = (cx, cz, L) => {
  const g = new T.PlaneGeometry(L, L, 46, 46).rotateX(-PI / 2).translate(cx, 0, cz), p = g.attributes.position, n = p.count, K = new Float32Array(n * 4), U = g.attributes.uv, Q = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z)); { const a = H(x - 1, z) - H(x + 1, z), b = H(x, z - 1) - H(x, z + 1), l = hypot(a, 2, b); Q.setXYZ(i, a / l, 2 / l, b / l); } U.setXY(i, x, z);
    let losa = 0, mad = 0, are = 0, cam = 1 - smooth(1.2, 3, dCam(x, z)); for (const q of ZONAS) { const w = 1 - smooth(0, 1.6, dRect(q, x, z)); const k = SUELO[q.id] ?? 'losa'; if (k === 'mad') mad = max(mad, w); else if (k === 'tierra') cam = max(cam, w); else if (k === 'arena') are = max(are, w * .98); else if (k) losa = max(losa, w); }
    K.set([cam, losa, mad, max(are, 1 - smooth(2.5, 8, dCosta(x, z)))], i * 4);
  }
  g.setAttribute('aS', new T.BufferAttribute(K, 4)); return g; };
  const m = new T.MeshStandardMaterial();
  m.onBeforeCompile = s => {
    s.uniforms.tx = { value: texturas };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS;varying vec4 vS;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS;vP=vec3(position.xz,normal.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vS;varying vec3 vP;').replace('void main() {', RELIEVE + `
      void capa(inout vec3 c,inout vec4 m,vec3 col,float l,float w,float e){if(w<.01)return;vec4 q=texture(tx,vec3(vP.xy/e,l));w=smoothstep(.25,.75,w+(q.r-.5)*.55*(1.-abs(w*2.-1.)));c=mix(c,col*q.r*2.,w);m=mix(m,q,w);}
      void main() {`)
      .replace('#include <color_fragment>', `float gr=texture(tx,vec3(vP.xy/41.,5.)).r;tm=texture(tx,vec3(vP.xy/2.6,4.));vec3 cs=mix(vec3(.045,.075,.018),vec3(.15,.135,.05),smoothstep(.32,.6,gr))*tm.r*2.;
        capa(cs,tm,vec3(.23,.15,.09),5.,vS.x*.95+smoothstep(.58,.7,gr)*.45,3.4);capa(cs,tm,vec3(.46,.35,.22),0.,vS.w,2.);capa(cs,tm,vec3(.33,.29,.24),6.,vS.y,4.6);capa(cs,tm,vec3(.2,.13,.08),2.,vS.z,3.4);capa(cs,tm,vec3(.2,.18,.16),9.,smoothstep(.86,.68,vP.z),5.);
        cs*=.78+.5*gr;if(vS.w>.5)cs*=.55+.45*smoothstep(-.5,.6,vS.w<.99?1.:0.);diffuseColor.rgb=cs;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(tm.a*1.2,.4,1.);').replace('#include <normal_fragment_maps>', 'normal=relieve(normal,vP.xy,tm.gb);');
  };
  const L = 72; for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) { const cx = (i + .5) * L, cz = (j + .5) * L; if (hypot(max(0, abs(cx) - L / 2), max(0, abs(cz) - L / 2)) > 212) continue; const q = new T.Mesh(trozo(cx, cz, L), m); q.receiveShadow = true; esc.add(q); }
}

/* sólidos: cajas {hx,hz} o círculos {r}; t = altura absoluta del borde superior */
const solidos = [], cubos = new Map(), NADA = [];
const porCubo = (s, f) => { const a = (s.r || s.hx) + 3, b = (s.r || s.hz) + 3; for (let i = floor((s.x - a) / 8); i <= floor((s.x + a) / 8); i++) for (let j = floor((s.z - b) / 8); j <= floor((s.z + b) / 8); j++) f(i * 1000 + j); };
const mete = s => { solidos.push(s); porCubo(s, k => { const c = cubos.get(k); c ? c.push(s) : cubos.set(k, [s]); }); return s; };
const saca = s => { const i = solidos.indexOf(s); if (i < 0) return; solidos.splice(i, 1); porCubo(s, k => { const c = cubos.get(k), n = c.indexOf(s); if (n >= 0) c.splice(n, 1); }); };
const junto = (x, z) => cubos.get(floor(x / 8) * 1000 + floor(z / 8)) || NADA; // sólidos a menos de 3 m
const sCaja = (x, z, hx, hz, h) => { const s = { x, z, hx, hz, t: H(x, z) + h }; return mete(s); };
const sCirc = (x, z, r, h) => { const s = { x, z, r, t: H(x, z) + h }; return mete(s); };
const fijo = []; // toda la arquitectura va en una malla
const F = (...a) => fijo.push(pz(...a));
const PIEDRA = [0x8d7d95, 0x9a879b, 0x7f7089];

function muro(x0, z0, x1, z1, alto = 2.7) {
  const L = hypot(x1 - x0, z1 - z0), n = max(1, floor(L / 3)), hor = abs(x1 - x0) > abs(z1 - z0);
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), h = alto * (.82 + sr() * .3), y = H(x, z), l = L / n;
    F(caja(hor ? l : .9, h + 1, hor ? .9 : l), PIEDRA[floor(sr() * 3)], x, y + h / 2 - .5, z);
    F(caja(hor ? l * .8 : 1.15, .25, hor ? 1.15 : l * .8), 0xcbb0a6, x, y + h, z);
  }
  sCaja((x0 + x1) / 2, (z0 + z1) / 2, hor ? L / 2 : .45, hor ? .45 : L / 2, alto + .3);
}
const pilar = (x, z, h = 3.6, col = 0xb59fa8) => { const y = H(x, z); F(cil(.5, .65, h, 8), col, x, y + h / 2, z); F(caja(1.5, .35, 1.5), 0xd6bcae, x, y + h, z); sCirc(x, z, .65, h); };
const ventana = (x, y, z) => { F(caja(1, 1.9, .16), 0xffd873, x, y, z); F(cil(.5, .5, .16, 12), 0xffd873, x, y + .95, z, PI / 2); F(caja(1.5, .2, .4), 0xcbb0a6, x, y - 1.05, z); F(caja(.09, 2.4, .2), 0x333333, x, y + .2, z + .02); for (const k of [-.5, .1, .7]) F(caja(1, .06, .2), 0x333333, x, y + k, z + .02); for (const k of [-.62, .62]) F(caja(.24, 2, .34), 0xcbb0a6, x + k, y, z); F(new T.TorusGeometry(.62, .13, 6, 14, PI), 0xcbb0a6, x, y + .95, z + .05); };

const luces = [], farol = (x, y, z) => { F(new T.IcosahedronGeometry(.17, 2), 0xffe08a, x, y, z); F(cil(.26, .26, .06, 6), 0x333333, x, y - .3, z); F(cono(.34, .3, 6), 0x333333, x, y + .42, z); for (let i = 0; i < 4; i++) F(cil(.02, .02, .6, 5), 0x333333, x + sin(i * PI / 2) * .24, y, z + cos(i * PI / 2) * .24); luces.push(x, y, z); };
/* patio */
for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
  muro(a * 17, b * 5, a * 17, b * 17); muro(a * 5, b * 17, a * 17, b * 17);
  pilar(a * 17, b * 5); pilar(a * 5, b * 17); pilar(a * 8, b * 8, 4.4);
  farol(a * 8, 3 + 5.1, b * 8);
}
F(cil(3.4, 3.7, .9, 12), 0x9a879b, 0, 3.4, 0); F(cil(3, 3, .1, 12), 0x59d3cf, 0, 3.86, 0); F(cil(.6, .9, 3, 8), 0xb59fa8, 0, 4.8, 0); F(cil(1.5, .5, .5, 10), 0xcbb0a6, 0, 6.2, 0); F(new T.OctahedronGeometry(.7), 0x7dffd6, 0, 7.3, 0);
sCirc(0, 0, 3.7, 1.3);

/* escuela y faro */
{
  const y = 3.5;
  for (const [x, w, h, d] of [[-13, 15, 11, 13], [13, 15, 11, 13], [0, 14, 15, 10]]) {
    F(caja(w, h, d), 0x85728f, x, y + h / 2 - 1, -46); F(caja(w + .8, .6, d + .8), 0xcbb0a6, x, y + h - 1, -46);
    F(cono(.72, 1, 4), 0xc9553f, x, y + h + 2.2, -46, 0, PI / 4, 0, w, 6.5, d);
    sCaja(x, -46, w / 2, d / 2, h);
    for (let i = 0; i <= 4; i++) { const bx = x - w / 2 + w * i / 4; if (abs(bx) < 5 && h < 12) continue; F(caja(.7, h - 1, .8), 0x9a879b, bx, y + h / 2 - 1.4, -46 + d / 2 + .3); F(caja(.8, .5, 1), 0xcbb0a6, bx, y + h - 2, -46 + d / 2 + .3, .5); }
    F(caja(w + .3, .3, d + .3), 0xcbb0a6, x, y + 5, -46); F(caja(w + .6, 1.4, d + .6), 0x7f7089, x, y - .2, -46); F(cil(.07, .1, 2.6, 6), 0x333333, x, y + h + 6.2, -46);
    for (let i = -1; i <= 1; i++) for (let k = 0; k < (h > 12 ? 3 : 2); k++) if (abs(x) > 1) ventana(x + i * 4.2, y + 3 + k * 4, -39.4);
  }
  for (const [x, z, h] of [[-22, -39, 17], [22, -39, 17], [-22, -53, 13], [22, -53, 14]]) {
    F(cil(3, 3.5, h, 10), 0x9a879b, x, y + h / 2 - 1, z); F(cil(3.5, 3.1, .9, 10), 0xcbb0a6, x, y + h - 1, z); F(cono(3.9, 7, 10), 0xc9553f, x, y + h + 2.9, z); F(cil(.06, .09, 2, 6), 0x333333, x, y + h + 7, z); for (let i = 0; i < 12; i++) { const a = i * PI / 6; F(caja(.8, .9, .5), 0xcbb0a6, x + sin(a) * 3.4, y + h - .1, z + cos(a) * 3.4, 0, a); }
    ventana(x, y + h - 4, z + 3.05); ventana(x, y + h - 9, z + 3.2); sCirc(x, z, 3.5, h);
  }
  for (let i = 0; i < 8; i++) { const a = 5 - i * .28; F(cil(a - .28, a, 4, 14), i % 2 ? 0xe0674f : 0xf3e2d0, 0, y + 1 + i * 4, -33); }
  F(cil(4.2, 3, .9, 14), 0x5f5270, 0, y + 31.4, -33); F(cil(2, 2, 3.4, 10), 0xffe9a8, 0, y + 33.5, -33); F(cono(3, 3, 12), 0xc9553f, 0, y + 36.6, -33);
  for (let i = 0; i < 16; i++) { const a = i * PI / 8; F(cil(.05, .05, 1.1, 6), 0x333333, sin(a) * 4, y + 32.4, -33 + cos(a) * 4); } F(new T.TorusGeometry(4, .06, 6, 30), 0x333333, 0, y + 33, -33, PI / 2); F(new T.TorusGeometry(1.2, .28, 8, 16, PI), 0xcbb0a6, 0, y + 3.2, -27.4); F(caja(2.6, 4, 1), 0x5f5270, 0, y + 1.8, -27.9); F(caja(1.8, 3.2, 1.1), 0x3a2546, 0, y + 1.5, -27.85); F(bola(.35), 0x7dffd6, 0, y + 4.4, -27.6);
  sCirc(0, -33, 5.1, 34);
}

/* recintos sellados */
const puertas = [];
const mSello = new T.MeshBasicMaterial({ color: 0x2f9f8a, transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending });
for (const o of ZONAS) if (o.puerta) {
  const { x, z, hw, hd, puerta: p } = o, g = 2.4;
  const lado = (s, x0, z0, x1, z1) => {
    if (s !== p) return muro(x0, z0, x1, z1);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ho = z0 === z1;
    muro(x0, z0, ho ? mx - g : mx, ho ? mz : mz - g); muro(ho ? mx + g : mx, ho ? mz : mz + g, x1, z1);
    pilar(ho ? mx - g : mx, ho ? mz : mz - g, 4.4); pilar(ho ? mx + g : mx, ho ? mz : mz + g, 4.4);
    const m = new T.Mesh(new T.PlaneGeometry(g * 2, 4.4, 6, 6), mSello); m.position.set(mx, o.h + 2.2, mz); if (!ho) m.rotation.y = PI / 2; esc.add(m);
    puertas.push({ o, m, x: mx, z: mz, s: { x: mx, z: mz, hx: ho ? g : .4, hz: ho ? .4 : g, t: o.h + 4 }, abierta: false });
  };
  lado('n', x - hw, z - hd, x + hw, z - hd); lado('s', x - hw, z + hd, x + hw, z + hd);
  lado('o', x - hw, z - hd, x - hw, z + hd); lado('e', x + hw, z - hd, x + hw, z + hd);
}
{ // invernadero: costillas y bancales
  const o = Z.inv;
  for (let i = -2; i <= 2; i++) F(new T.TorusGeometry(10.4, .16, 4, 14, PI), 0xd9f0dd, o.x, o.h + 2, o.z + i * 5.6, 0, 0, 0, 1, .62, 1);
  for (const [a, b] of [[-6, -7], [-6, 7], [4, -8], [4, 8]]) {
    F(caja(4, .8, 3), 0x7a5148, o.x + a, o.h + .4, o.z + b); sCaja(o.x + a, o.z + b, 2, 1.5, 1);
    for (let i = 0; i < 5; i++) { const x = o.x + a - 1.5 + i * .75, z = o.z + b + sr() - .5, h = 1 + sr() * 1.4; F(cil(.06, .1, h, 5), 0x3f7a4c, x, o.h + .8 + h / 2, z); F(bola(.35, 0), pick([0xff7d9c, 0xffcf3f, 0xb98bff]), x, o.h + .9 + h, z); }
  }
}
{ // biblioteca: estanterías
  const o = Z.bib;
  for (const [a, b] of [[-3, -6], [5, -6], [-3, 6], [5, 6]]) {
    F(caja(5, 3.4, 1.1), 0x5b3a48, o.x + a, o.h + 1.7, o.z + b); sCaja(o.x + a, o.z + b, 2.5, .6, 3.4);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const h = .6 + sr() * .3; F(caja(.34, h, 1.3), pick([0xe0674f, 0xffcf3f, 0x59b6c0, 0xf3e2d0, 0x9c6bd1]), o.x + a - 2.1 + i * .52, o.h + .45 + r * 1.05 + h / 2, o.z + b); }
  }
  for (let i = 0; i < 9; i++) F(caja(.7, .16, .5), pick([0xe0674f, 0xffcf3f, 0x59b6c0]), o.x - 8 + sr() * 17, o.h + .1, o.z - 3 + sr() * 6, 0, sr() * 3);
}
const esfera = new T.Group();
{ // observatorio: esfera armilar
  const o = Z.obs;
  F(cil(2.4, 2.8, 1.2, 10), 0x5c5a88, o.x, o.h + .6, o.z + 2); sCirc(o.x, o.z + 2, 2.8, 1.6);
  for (const [r, a, b] of [[2.6, 0, 0], [2.2, 1.1, .4], [1.8, .4, 1.2]]) { const m = new T.Mesh(une([pz(new T.TorusGeometry(r, .13, 5, 22), 0xffcf3f, 0, 0, 0, a, b)]), M); esfera.add(m); }
  esfera.add(new T.Mesh(une([pz(bola(.8), 0xff7d5c)]), M)); esfera.position.set(o.x, o.h + 4.2, o.z + 2); esc.add(esfera);
  for (const [a, b] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) pilar(o.x + a, o.z + b, 5, 0x8d8bbd);
}
{ // embarcadero: barco encallado y pantalán
  const o = Z.mue, y = o.h;
  F(caja(3.4, 1.6, 9), 0x7a4a3e, o.x + 7, y + .8, o.z + 3, 0, 0, .18); F(caja(3.8, .3, 9.4), 0xd98a5f, o.x + 6.9, y + 1.7, o.z + 3, 0, 0, .18);
  F(cono(1.7, 3.4, 4), 0x7a4a3e, o.x + 7, y + .9, o.z - 3, -PI / 2, PI / 4, 0); F(cil(.14, .2, 8, 6), 0x5b3a48, o.x + 6, y + 5, o.z + 3, 0, 0, .18); F(caja(.08, 3.6, 3.4), 0xf3e2d0, o.x + 5.4, y + 6, o.z + 3.4, 0, .15, .18);
  sCaja(o.x + 7, o.z + 2.4, 2.1, 6, 2);
  for (const [a, b] of [[-8, 7], [-7, 8.6], [-9.5, 8.4], [1, -8]]) { F(cil(.7, .7, 1.4, 9), 0x9a6048, o.x + a, y + .7, o.z + b); F(cil(.74, .74, .15, 9), 0x3a2546, o.x + a, y + 1, o.z + b); sCirc(o.x + a, o.z + b, .75, 1.4); }
}
/* farolas en los caminos */
for (const [a, b, c, e] of CAMINOS) { const L = hypot(c - a, e - b), nx = -(e - b) / L, nz = (c - a) / L; for (let d = 22; d < L - 6; d += 13) { const s = d % 26 < 13 ? 2.9 : -2.9, x = lerp(a, c, d / L) + nx * s, z = lerp(b, e, d / L) + nz * s, y = H(x, z); if (ZONAS.some(q => dRect(q, x, z) < 1)) continue; F(cil(.06, .11, 3.2, 6), 0x333333, x, y + 1.6, z); F(cil(.16, .24, .4, 8), 0x333333, x, y + .2, z); farol(x, y + 3.5, z); sCirc(x, z, .25, 3); } }
/* ---------- lugares con habitaciones ----------
   Un edificio se dibuja con letras: cada letra es una habitación y cada casilla mide 4 m. Entre dos habitaciones
   vecinas se abre una puerta sola. El tejado se esconde cuando entras. */
const techos = [], ESTILO = {
  piedra: { m: 0x9a879b, r: 0xcbb0a6, t: 0xc9553f, s: [0x7a5a3e, MADERA, .8] }, casa: { m: [0xc9bda6, ROCA, .95], r: 0x5b3a48, t: [0x5a5148, TEJA, .85], s: [0x74583c, MADERA, .85] },
  roca: { m: [0x6b5e50, ROCA, .95], r: [0x4f3a26, MADERA, .85], t: [0x6b6353, ROCA, .95], s: [0x5a4632, TIERRA, 1] }, madera: { m: 0x7a4a3e, r: 0xd98a5f, t: null, s: 0xd98a5f }, granja: { m: [0x7d3a2c, MADERA, .85], r: 0xf3e2d0, t: [0x4c4742, TEJA, .85], s: [0x8a7446, TIERRA, 1] },
};
function edificio(cx0, cz0, plano, est, entradas, muebles, alto = 3.4) {
  const E = ESTILO[est], R = plano.length, C = plano[0].length, x0 = cx0 - C * 2, z0 = cz0 - R * 2, y = H(cx0, cz0), en = (i, j) => plano[j]?.[i] ?? ' ', techo = [], TF = (...a) => techo.push(pz(...a));
  const ent = new Set(entradas.map(e => e.join())), bordes = { v: [], h: [] }, pares = new Map();
  for (let j = 0; j < R; j++) for (let i = 0; i <= C; i++) if (en(i - 1, j) !== en(i, j)) bordes.v.push({ i, j, a: en(i - 1, j), b: en(i, j), p: ent.has([i, j, 'o'].join()) || ent.has([i - 1, j, 'e'].join()) });
  for (let j = 0; j <= R; j++) for (let i = 0; i < C; i++) if (en(i, j - 1) !== en(i, j)) bordes.h.push({ i, j, a: en(i, j - 1), b: en(i, j), p: ent.has([i, j, 'n'].join()) || ent.has([i, j - 1, 's'].join()) });
  for (const k of ['v', 'h']) for (const b of bordes[k]) if (b.a !== ' ' && b.b !== ' ') { const q = [b.a, b.b].sort().join(''); pares.has(q) ? pares.get(q).push(b) : pares.set(q, [b]); }
  for (const l of pares.values()) l[l.length >> 1].p = true;
  const pared = (hor, fijoC, a, b, h = alto) => { const l = b - a, c = (a + b) / 2, x = hor ? c : fijoC, z = hor ? fijoC : c; F(caja(hor ? l + .5 : .5, h + .6, hor ? .5 : l + .5), E.m, x, y + h / 2 - .3, z); F(caja(hor ? l + .62 : .62, .16, hor ? .62 : l + .62), E.r, x, y + h, z); const s = sCaja(x, z, hor ? l / 2 + .25 : .25, hor ? .25 : l / 2 + .25, h); s.t = y + h; };
  for (const k of ['v', 'h']) {
    const hor = k === 'h', G = new Map(); for (const b of bordes[k]) { const f = hor ? b.j : b.i; G.has(f) ? G.get(f).push(b) : G.set(f, [b]); }
    for (const [f, l] of G) {
      const fc = (hor ? z0 : x0) + f * 4, o0 = hor ? x0 : z0, u = b => hor ? b.i : b.j; l.sort((a, b) => u(a) - u(b)); let ini = null, fin = null; const cierra = () => { if (ini !== null && fin - ini > .1) pared(hor, fc, ini, fin); ini = null; };
      for (const b of l) {
        const a = o0 + u(b) * 4; if (ini !== null && abs(fin - a) > .01) cierra(); if (ini === null) ini = a;
        if (b.p) { fin = a + .6; cierra(); ini = a + 3.4; const m = a + 2, x = hor ? m : fc, z = hor ? fc : m; for (const q of [-1.4, 1.4]) F(caja(hor ? .2 : .66, 2.9, hor ? .66 : .2), E.r, x + (hor ? q : 0), y + 1.45, z + (hor ? 0 : q)); TF(caja(hor ? 2.9 : .55, alto - 2.7, hor ? .55 : 2.9), E.m, x, y + (alto + 2.7) / 2, z); }
        else if ((b.a === ' ' || b.b === ' ') && est !== 'roca' && est !== 'madera' && u(b) % 2) { const m = a + 2, x = hor ? m : fc, z = hor ? fc : m; F(caja(hor ? 1 : .56, 1.3, hor ? .56 : 1), 0xffd873, x, y + 1.95, z); F(caja(hor ? .08 : .6, 1.3, hor ? .6 : .08), 0x333333, x, y + 1.95, z); F(caja(hor ? 1.3 : .7, .14, hor ? .7 : 1.3), E.r, x, y + 1.25, z); }
        fin = a + 4;
      } cierra();
    }
  }
  const hab = {}; for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const k = en(i, j); if (k === ' ') continue; const h = hab[k] ||= { i0: i, i1: i, j0: j, j1: j, n: 0 }; h.i0 = min(h.i0, i); h.i1 = max(h.i1, i); h.j0 = min(h.j0, j); h.j1 = max(h.j1, j); h.n++; }
  for (const k in hab) {
    const h = hab[k], ax = x0 + h.i0 * 4, az = z0 + h.j0 * 4, bx = x0 + h.i1 * 4 + 4, bz = z0 + h.j1 * 4 + 4, rect = h.n === (h.i1 - h.i0 + 1) * (h.j1 - h.j0 + 1), w = bx - ax, d = bz - az, mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (rect) { F(caja(w, .1, d), E.s, mx, y + .02, mz); if (E.t) { TF(caja(w + .5, .22, d + .5), E.r, mx, y + alto + .15, mz); est === 'roca' ? TF(defo(new T.SphereGeometry(.5, 22, 12), .1, 7), E.t, mx, y + alto, mz, 0, 0, 0, w * 1.25, 4.6, d * 1.25) : TF(cono(.72, 1, 4), E.t, mx, y + alto + .2 + min(w, d) * .2, mz, 0, PI / 4, 0, w + .9, min(w, d) * .42, d + .9); } }
    else for (let j = h.j0; j <= h.j1; j++) for (let i = h.i0, q; i <= h.i1; i = q + 1) { q = i; if (en(i, j) !== k) continue; while (en(q + 1, j) === k) q++; const c = x0 + (i + q + 1) * 2, L = (q - i + 1) * 4; F(caja(L, .1, 4), E.s, c, y + .02, z0 + j * 4 + 2); if (E.t) TF(caja(L + .3, .3, 4.3), E.t, c, y + alto + .2, z0 + j * 4 + 2); }
    if (muebles[k]) MUEBLES[muebles[k]](ax + .4, az + .4, bx - .4, bz - .4, y + .07);
    if (rect && est !== 'madera') { const lx = ax + .45, lz = az + .45; F(cil(.03, .03, .5, 5), 0x333333, lx, y + 2.5, lz, .8, .8); F(new T.IcosahedronGeometry(.13, 2), 0xffe08a, lx + .2, y + 2.35, lz + .2); luces.push(lx + .2, y + 2.35, lz + .2); }
  }
  if (techo.length) { const m = new T.Mesh(une(techo), M); m.castShadow = m.receiveShadow = true; esc.add(m); techos.push({ m, x: cx0, z: cz0, hw: C * 2, hd: R * 2 }); }
}
/* muebles: M dibuja una caja con choque; los huecos entre ellos dejan pasar */
const TABLA = [0x6b4a30, MADERA, .7], TELAS = [[0x7a2f2a, LISO, .95], [0x2f5a66, LISO, .95], [0x4f6a35, LISO, .95]], LATON = [0xb98d45, METAL, .32, 1], PAPEL = [0xe4d9c0, LISO, .95], AMBAR = [0xd9831f, LISO, .15, 0, .9];
const mu = (x, z, w, d, h, col, y) => { F(caja(w, h, d), col, x, y + h / 2, z); sCaja(x, z, w / 2, d / 2, h); };
const mesa = (x, z, w, d, y) => { F(caja(w, .12, d), TABLA, x, y + .92, z); for (const a of [-1, 1]) for (const b of [-1, 1]) F(caja(.13, .9, .13), TABLA, x + a * (w / 2 - .15), y + .45, z + b * (d / 2 - .15)); sCaja(x, z, w / 2, d / 2, 1); };
const cama = (x, z, y, c) => { F(caja(1.3, .4, 2.3), TABLA, x, y + .25, z); F(caja(1.2, .22, 2.1), PAPEL, x, y + .52, z); F(caja(1.24, .14, 1.4), c, x, y + .62, z + .35); F(caja(.8, .16, .42), PAPEL, x, y + .7, z - .8); F(caja(1.35, 1.1, .12), TABLA, x, y + .6, z - 1.15); sCaja(x, z, .65, 1.15, .9); };
const barril = (x, z, y) => { F(cil(.42, .42, 1.1, 8), 0x9a6048, x, y + .55, z); F(cil(.45, .45, .08, 8), 0x333333, x, y + .3, z); F(cil(.45, .45, .08, 8), 0x333333, x, y + .85, z); sCirc(x, z, .45, 1.1); };
const caj = (x, z, y, s = 1) => { F(caja(s, s, s), TABLA, x, y + s / 2, z, 0, sr() * .3); F(caja(s * 1.04, .1, s * 1.04), 0x5b3a48, x, y + s * .9, z); sCaja(x, z, s / 2, s / 2, s); };
const estante = (x, z, w, y) => { F(caja(w, 2.3, .55), 0x5b3a48, x, y + 1.15, z); for (let k = 0; k < 3; k++) for (let i = 0; i < w * 2.2 - 1; i++) F(caja(.2 + sr() * .14, .3 + sr() * .2, .62), pick2([...TELAS, PAPEL, LATON]), x - w / 2 + .35 + i * .44, y + .45 + k * .72, z); sCaja(x, z, w / 2, .3, 2.3); };
const pick2 = a => a[floor(sr() * a.length)];
const MUEBLES = {
  comedor(a, b, c, d, y) { const m = (a + c) / 2; for (const k of [.24, .5, .76]) { const z = lerp(b, d, k); mesa(m, z, (c - a) * .62, 1.3, y); for (const q of [-1.05, 1.05]) F(caja((c - a) * .6, .1, .4), TABLA, m, y + .5, z + q); for (let i = 0; i < 9; i++) F(cil(.16, .12, .06, 8), i % 3 ? PAPEL : LATON, m + (i - 4) * (c - a) * .065, y + 1.01, z + (sr() - .5) * .7); F(cil(.05, .07, .3, 6), LATON, m, y + 1.12, z); F(bola(.06, 0), 0xffe08a, m, y + 1.32, z); luces.push(m, y + 1.32, z); } for (const x of [a + 1, c - 1]) { F(caja(.1, 2, 1.4), TELAS[0], x < m ? a : c, y + 2.2, (b + d) / 2 + 3.5); } },
  dormitorio(a, b, c, d, y) { let k = 0; for (let x = a + 1.6; x < c - 1; x += 3.1) { cama(x, b + 1.4, y, TELAS[k++ % 3]); if (k % 2) mu(x, d - 3.4, 1.2, .7, .7, TABLA, y); } },
  aula(a, b, c, d, y) { const m = (a + c) / 2; F(caja(5, 1.7, .1), [0x1f3a33, LISO, .9], m, y + 1.9, b + .05); F(caja(5.2, .12, .2), TABLA, m, y + 1, b + .1); mesa(m, b + 2.6, 2.4, .9, y); F(new T.SphereGeometry(.3, 14, 10), [0x3c6d8a, LISO, .4], m + .7, y + 1.32, b + 2.6); for (const z of [b + 6, b + 9.2]) for (const q of [-4.4, 0, 4.4]) { mesa(m + q, z, 1.8, .8, y); F(caja(.4, .04, .3), PAPEL, m + q, y + 1, z); } },
  cocina(a, b, c, d, y) { const m = (a + c) / 2, z = (b + d) / 2; mesa(m, z, 5, 1.6, y); for (let i = 0; i < 6; i++) F(bola(.13, 0), pick2([[0xb5402c, LISO, .5], [0x8a9a3a, LISO, .6], [0xc98a3c, LISO, .6]]), m - 1.6 + i * .6, y + 1.08, z + (sr() - .5) * .8); mu(a + .8, b + 3.4, 1.2, 2.6, 1.1, 0x7f7089, y); F(cil(.5, .42, .6, 9), 0x333333, a + .8, y + 1.4, b + 3.4); F(caja(.9, .5, 1), [0xff7a2a, LISO, .5, 0, 1.6], a + 1, y + .45, b + 3.4); barril(c - .8, d - .9, y); barril(c - 1.8, d - .8, y); barril(c - .8, b + 1, y); },
  despensa(a, b, c, d, y) { estante(a + 2, b + .7, 3, y); caj(c - .9, d - 1, y); caj(c - .9, d - 2.1, y, .8); barril(a + .8, d - .9, y); },
  enfermeria(a, b, c, d, y) { for (const z of [b + 2.6, b + 8]) { cama(a + 1, z, y, PAPEL); F(caja(.05, 2, 2.6), PAPEL, a + 2, y + 1.1, z + 1.9 - 1.9); } mu(c - .7, b + 2, .8, 1.6, 1.5, 0x5b3a48, y); for (let i = 0; i < 4; i++) F(cil(.08, .1, .3, 7), pick2([[0x3fae8a, LISO, .15], [0xb5402c, LISO, .15], [0x4a78c0, LISO, .15]]), c - .7, y + 1.65, b + 1.5 + i * .33); },
  taller(a, b, c, d, y) { const m = (a + c) / 2; for (const z of [b + 4, b + 9]) { mesa(m, z, 5.6, 1.4, y); for (let i = 0; i < 4; i++) { F(new T.TorusGeometry(.28, .05, 7, 18), LATON, m - 2 + i * 1.3, y + 1.3, z, 0, sr()); F(cil(.26, .26, .04, 12), [0xa8d8e0, LISO, .05], m - 2 + i * 1.3, y + 1.3, z, PI / 2); } } estante(a + 3, b + .7, 4, y); caj(c - 1, d - 1, y); },
  almacen(a, b, c, d, y) { caj(a + 1, b + 1.1, y, 1.2); caj(a + 2.3, b + 1, y, .9); caj(c - 1, d - 1.1, y, 1.3); barril(a + .8, d - 1, y); barril(c - .9, b + 1, y); },
  cuartel(a, b, c, d, y) { for (let x = a + 1.4; x < c - 1; x += 3.4) cama(x, b + 1.4, y, TELAS[1]); for (let i = 0; i < 3; i++) F(cil(.03, .03, 2, 5), LATON, c - .3, y + 1, d - 1 - i * .4, 0, 0, .15); },
  casa(a, b, c, d, y) { mesa((a + c) / 2 + .6, (b + d) / 2 + .5, 1.8, 1.1, y); mu(a + .7, b + .9, 1, 1, 1.4, 0x7f7089, y); F(caja(.7, .5, .1), [0xff7a2a, LISO, .5, 0, 1.6], a + .7, y + .5, b + 1.4); barril(c - .7, b + .8, y); },
  alcoba(a, b, c, d, y) { cama(a + .9, b + 1.4, y, pick2(TELAS)); mu(c - .6, b + .9, .7, 1, 1, TABLA, y); },
  red(a, b, c, d, y) { mesa(c - 1, b + .7, 1.6, .8, y); for (let i = 0; i < 3; i++) F(caja(.4, .12, .2), [0x8a98a0, METAL, .35, .6], c - 1.4 + i * .4, y + 1.03, b + .7, 0, sr()); F(new T.TorusGeometry(.5, .16, 7, 16), [0x8a7a4a, TIERRA, 1], c - .9, y + .2, d - 1, PI / 2); },
  veta(a, b, c, d, y) { for (let i = 0; i < 9; i++) { const l = i % 4, t = .15 + sr() * .7, x = l === 0 ? a + .2 : l === 1 ? c - .2 : lerp(a, c, t), z = l < 2 ? lerp(b, d, t) : l === 2 ? b + .2 : d - .2; F(new T.OctahedronGeometry(.3 + sr() * .3), AMBAR, x, y + .4 + sr() * 1.4, z, sr(), sr(), sr(), .6, 1.2, .6); } const m = (a + c) / 2, z = (b + d) / 2; luces.push(m, y + 1.6, z); caj(m - 1.4, z, y, 1); F(caja(1.3, .7, 1.8), [0x5a5450, METAL, .6, .7], m + 1.2, y + .65, z); F(new T.IcosahedronGeometry(.5, 1), AMBAR, m + 1.2, y + 1, z, 0, 0, 0, 1, .6, 1.4); sCaja(m + 1.2, z, .65, .9, 1); },
  paja(a, b, c, d, y) { const P = [0xc9a24a, HIERBA, 1]; for (const [x, z, k] of [[a + 1.2, b + 1.2, 1], [a + 3.1, b + 1.1, 1], [c - 1.2, b + 1.3, 1], [c - 1.2, d - 1.3, 1]]) { F(caja(1.7, 1, 1.2), P, x, y + .5, z); if (k) F(caja(1.5, .9, 1.1), P, x + .1, y + 1.4, z, 0, .2); sCaja(x, z, .85, .6, 1.8); } },
};
semilla = 4242;
edificio(0, -92, ['AAAABBBBBBCCCC', 'AAAABBBBBBCCCC', 'AAAABBBBBBCCCC', 'AAAABBBBBBCCCC', 'HHHHHHHHHHHHHH', 'HHHHHHHHHHHHHH', 'DDDDEEHHFFGGGG', 'DDDDEEHHFFGGGG', 'DDDDEEHHFFGGGG', 'DDDDEEHHFFGGGG'], 'piedra', [[6, 9, 's'], [7, 9, 's'], [0, 4, 'o'], [13, 5, 'e'], [7, 0, 'n']], { A: 'dormitorio', B: 'comedor', C: 'aula', D: 'cocina', E: 'despensa', F: 'enfermeria', G: 'taller' });
edificio(122, -50, ['AAABBBBCCC', 'AAABBBBCCC', 'AAABBBBCCC', 'DDDHHHHEEE', 'DDDHHHHEEE', 'DDDHHHHEEE', 'FFFFHHGGGG', 'FFFFHHGGGG', 'FFFFHHGGGG'], 'roca', [[4, 8, 's'], [0, 4, 'o'], [5, 0, 'n']], { A: 'veta', B: 'almacen', C: 'veta', D: 'almacen', E: 'veta', F: 'veta', G: 'almacen' });
{ // fuerte: murallas, dos barracones, cañones y torres
  const o = Z.fue, y = o.h, { x, z, hw, hd } = o; muro(x - hw, z - hd, x - 3, z - hd, 3.6); muro(x + 3, z - hd, x + hw, z - hd, 3.6); muro(x - hw, z + hd, x - 3, z + hd, 3.6); muro(x + 3, z + hd, x + hw, z + hd, 3.6); muro(x - hw, z - hd, x - hw, z - 3, 3.6); muro(x - hw, z + 3, x - hw, z + hd, 3.6); muro(x + hw, z - hd, x + hw, z + hd, 3.6);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { F(cil(2.6, 3, 7.5, 10), 0x9a879b, x + a * hw, y + 3.2, z + b * hd); F(cil(3, 2.7, .8, 10), 0xcbb0a6, x + a * hw, y + 7, z + b * hd); for (let i = 0; i < 8; i++) F(caja(.8, .9, .5), 0xcbb0a6, x + a * hw + sin(i * PI / 4) * 2.7, y + 7.8, z + b * hd + cos(i * PI / 4) * 2.7, 0, i * PI / 4); sCirc(x + a * hw, z + b * hd, 3, 8); }
  edificio(x - 11, z - 8, ['AAA', 'AAA', 'BBC', 'BBC'], 'piedra', [[2, 1, 'e'], [2, 3, 'e']], { A: 'cuartel', B: 'almacen', C: 'despensa' }); edificio(x + 11, z + 6, ['AAAB', 'AAAB', 'CCCB'], 'piedra', [[0, 0, 'o'], [0, 2, 'o'], [3, 0, 'n']], { A: 'comedor', B: 'almacen', C: 'cuartel' });
  for (const a of [6, 10, 14]) { F(cil(.22, .32, 2.2, 9), 0x333333, x + a, y + 1, z - hd + 2.4, PI / 2 - .12); for (const q of [-.45, .45]) F(cil(.5, .5, .14, 10), 0x5b3a48, x + a + q, y + .5, z - hd + 3, 0, 0, PI / 2); sCaja(x + a, z - hd + 2.6, .6, 1.2, 1.2); } for (const [a, b] of [[-14, 11], [-12.6, 12], [-14, 13], [1, 0]]) barril(x + a, z + b, y);
}
{ // pueblo: seis casas, plaza con pozo y barcas
  const o = Z.pue, { x, z, h: y } = o;
  const casa = (a, b, pl, en) => edificio(x + a, z + b, pl, 'casa', en, { A: 'casa', B: 'alcoba', C: 'red' });
  casa(-17, -14, ['AAB', 'AAB'], [[1, 1, 's'], [0, 0, 'o']]); casa(0, -15, ['CAA', 'CAA', 'CBB'], [[2, 2, 's'], [0, 1, 'o']]); casa(17, -14, ['BAA', 'BAA'], [[1, 1, 's'], [2, 0, 'e']]); casa(-18, 12, ['AAC', 'AAC', 'BBC'], [[1, 0, 'n'], [2, 2, 'e']]); casa(0, 14, ['AA', 'AA', 'BB', 'CC'], [[0, 0, 'n'], [1, 3, 'e']]); casa(18, 12, ['AAA', 'AAA', 'BCC'], [[1, 0, 'n'], [0, 2, 'o']]);
  F(cil(1.3, 1.4, 1, 10), 0x9a879b, x, y + .5, z); F(cil(1.1, 1.1, .06, 10), 0x59d3cf, x, y + .95, z); for (const q of [-1.2, 1.2]) F(cil(.09, .09, 2.6, 6), 0x5b3a48, x + q, y + 1.6, z); F(cono(1.1, .9, 4), [0x5a5148, TEJA, .85], x, y + 3.3, z, 0, PI / 4, 0, 1.6, 1, 1.2); sCirc(x, z, 1.45, 1.2);
  for (const [a, b, c] of [[-10, -1, 0], [10, -1, 1], [-8, 4, 2]]) { mesa(x + a, z + b, 2.6, 1.3, y); for (const q of [-1.3, 1.3]) for (const w of [-.65, .65]) F(cil(.05, .05, 2.5, 5), 0x5b3a48, x + a + q, y + 1.25, z + b + w); F(caja(3, .07, 1.9), TELAS[c], x + a, y + 2.5, z + b, .16); for (let i = 0; i < 5; i++) F(bola(.12, 0), pick2([[0xb5402c, LISO, .5], [0x8a98a0, METAL, .3, .6], [0xc98a3c, LISO, .6]]), x + a - 1 + i * .5, y + 1.05, z + b); }
  for (const [a, b] of [[-6, -6], [7, 5], [-10, 20], [10, 22]]) { F(cil(.06, .11, 3.2, 6), 0x333333, x + a, y + 1.6, z + b); farol(x + a, y + 3.5, z + b); sCirc(x + a, z + b, .25, 3); }
}
{ // laberinto de sal: siempre el mismo, con atajos
  const o = Z.sal, n = 9, L = 4.8, x0 = o.x - n * L / 2, z0 = o.z - n * L / 2, v = new Set(), ab = new Set(), k = (a, b, c, d) => a + ',' + b + '|' + c + ',' + d, pila = [[4, 4]]; v.add('4,4');
  while (pila.length) { const [a, b] = pila[pila.length - 1], l = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([p, q]) => [a + p, b + q]).filter(([p, q]) => p >= 0 && q >= 0 && p < n && q < n && !v.has(p + ',' + q)); if (!l.length) { pila.pop(); continue; } const [p, q] = pick2(l); v.add(p + ',' + q); ab.add(k(a, b, p, q)); ab.add(k(p, q, a, b)); pila.push([p, q]); }
  const S = [0xd8d2c6, ROCA, .75], pared = (x, z, hor) => { F(caja(hor ? L + .8 : .8, 3.4, hor ? .8 : L + .8), S, x, o.h + 1.2, z); sCaja(x, z, hor ? L / 2 + .4 : .4, hor ? .4 : L / 2 + .4, 2.9); if (sr() < .3) F(new T.OctahedronGeometry(.35), [0xe9e2d6, LISO, .2], x, o.h + 3, z, sr(), sr(), 0, .8, 1.5, .8); };
  for (let a = 0; a <= n; a++) for (let b = 0; b < n; b++) { const borde = a === 0 || a === n; if (borde ? !(a === n && b === 4) && !(a === 0 && b === 2) : !ab.has(k(a - 1, b, a, b)) && sr() > .22) pared(x0 + a * L, z0 + (b + .5) * L, false); if (borde ? b !== 4 && !(a === n && b === 7) : !ab.has(k(b, a - 1, b, a)) && sr() > .22) pared(x0 + (b + .5) * L, z0 + a * L, true); }
  for (const [a, b] of [[4, 4], [1, 7], [7, 1]]) luces.push(x0 + (a + .5) * L, o.h + 2.5, z0 + (b + .5) * L);
}
{ // círculo de la luna
  const o = Z.lun, y = o.h; for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI, x = o.x + sin(a) * 11, z = o.z + cos(a) * 11, h = 3.6 + sr() * 1.8; F(defo(new T.BoxGeometry(1.5, h, .9, 4, 8, 3), .05, 2), [0x7d7a78, ROCA, .95], x, y + h / 2 - .2, z, .05 * (sr() - .5), a, .06 * (sr() - .5)); sCirc(x, z, .9, h); if (i % 3 === 0) F(new T.OctahedronGeometry(.16), 0x7dffd6, x - sin(a) * .5, y + 1.9, z - cos(a) * .5); }
  F(cil(2.6, 2.9, .5, 12), 0x8d8bbd, o.x, y + .1, o.z); F(new T.TorusGeometry(2, .08, 6, 40), 0x7dffd6, o.x, y + .4, o.z, PI / 2);
}
{ // cementerio de barcos: un galeón por el que se entra y cascos volcados
  const o = Z.bar, { x, z, h: y } = o; edificio(x - 6, z, ['ABBC', 'ABBC'], 'madera', [[1, 1, 's'], [2, 0, 'n'], [0, 0, 'o']], { A: 'despensa', B: 'almacen', C: 'alcoba' }, 2.8);
  for (const a of [-10, -2]) { F(cil(.16, .28, 11, 7), 0x5b3a48, x + a, y + 5.4, z, 0, 0, .07); F(caja(.14, .14, 6), 0x5b3a48, x + a - .3, y + 8, z); F(caja(.06, 3, 5), [0xb8a98c, LISO, .95], x + a - .15, y + 6.4, z, .06, 0, .1); sCirc(x + a, z, .4, 9); }
  F(cono(2.9, 6, 4), 0x7a4a3e, x + 5, y + 1.2, z, 0, PI / 4, -PI / 2, 1, 1, 1.2); sCaja(x + 4.6, z, 2.4, 2, 2.4);
  for (const [a, b, q] of [[15, -7, 0], [17, 6, 1], [-20, 8, 1]]) { F(cil(1.6, 1.6, 7, 9), 0x7a4a3e, x + a, y + .4, z + b, PI / 2, 0, q ? PI / 2 : 0, 1, 1, .7); F(caja(q ? 7 : .3, .3, q ? .3 : 7), 0xd98a5f, x + a, y + 1.6, z + b); sCaja(x + a, z + b, q ? 3.5 : 1.5, q ? 1.5 : 3.5, 1.9); } for (let i = 0; i < 7; i++) F(cil(.08, .13, 2.5 + sr() * 2, 5), 0x5b3a48, x + 8 + sr() * 14, y + 1, z - 2 + sr() * 4, sr() - .5, 0, sr() - .5);
}
const aspas = new T.Group();
{ // molino, granja y huerto
  const o = Z.mol, { x, z, h: y } = o; F(cil(2.6, 3.8, 9, 12), [0xd9cfbb, ROCA, .95], x - 12, y + 4.4, z - 9); F(cono(3.1, 3, 12), [0x5a5148, TEJA, .85], x - 12, y + 10.3, z - 9); F(caja(1.5, 2.4, .5), 0x3a2546, x - 12, y + 1.2, z - 5.4); sCirc(x - 12, z - 9, 3.7, 10);
  aspas.add(new T.Mesh(une([pz(cil(.3, .3, .9, 9), 0x5b3a48, 0, 0, 0, PI / 2), ...[0, 1, 2, 3].flatMap(i => [pz(caja(.16, 5.6, .12), 0x5b3a48, -sin(i * PI / 2) * 2.8, cos(i * PI / 2) * 2.8, .3, 0, 0, i * PI / 2), pz(caja(1.2, 4.2, .05), [0xcfc3a8, LISO, .95], -sin(i * PI / 2) * 3.3 + cos(i * PI / 2) * .6, cos(i * PI / 2) * 3.3 + sin(i * PI / 2) * .6, .3, 0, 0, i * PI / 2)])]), M)); aspas.position.set(x - 12, y + 7.6, z - 5.6); esc.add(aspas);
  edificio(x + 9, z - 8, ['AAAA', 'AAAA', 'BBCC'], 'granja', [[1, 2, 's'], [3, 0, 'e'], [2, 0, 'n']], { A: 'paja', B: 'casa', C: 'almacen' });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) { const a = x - 14 + j * 2, b = z + 5 + i * 2.6; F(cono(.32, .6 + sr() * .4, 6), pick2([[0x6a8a35, LISO, .9], [0x8a7a30, LISO, .9]]), a, y + .4, b); if (j % 3 === 0) F(new T.IcosahedronGeometry(.3, 1), [0xc8682a, LISO, .7], a + .7, y + .2, b, 0, 0, 0, 1.2, .8, 1.2); }
}
{ // torre del vigía
  const o = Z.vig, { x, z, h: y } = o; F(cil(2.4, 3.2, 14, 11), 0x9a879b, x, y + 6.8, z - 3); F(cil(3.4, 2.6, 1, 11), 0xcbb0a6, x, y + 14, z - 3); for (let i = 0; i < 6; i++) F(cil(.12, .12, 2.4, 5), 0x5b3a48, x + sin(i * PI / 3) * 2.8, y + 15.6, z - 3 + cos(i * PI / 3) * 2.8); F(cono(3.6, 2.4, 9), 0xc9553f, x, y + 18, z - 3); F(bola(.6), 0xffe08a, x, y + 15.4, z - 3); luces.push(x, y + 15.4, z - 3); sCirc(x, z - 3, 3.1, 15);
  edificio(x + 7, z + 5, ['AA', 'BB'], 'casa', [[0, 0, 'o'], [1, 0, 'n']], { A: 'casa', B: 'alcoba' });
}
{ // una malla por cada cuadro de 60 m, para no dibujar lo que no se ve
  const g = new Map(); for (const f of fijo) { const p = f.attributes.position, k = floor(p.getX(0) / 60) + '_' + floor(p.getZ(0) / 60); g.has(k) ? g.get(k).push(f) : g.set(k, [f]); }
  for (const l of g.values()) { const m = new T.Mesh(une(l), M); m.castShadow = m.receiveShadow = true; esc.add(m); } fijo.length = 0;
}

/* vegetación: ramas, hojas y hierba con textura recortada y viento */
{
  const lienzoTx = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const hoja = lienzoTx(256, 256, g => { for (let i = 0; i < 520; i++) { const a = sr() * 6.3, d = sqrt(sr()) * 104, l = 38 + sr() * 42; g.save(); g.translate(128 + cos(a) * d, 128 + sin(a) * d); g.rotate(sr() * 6.3); g.fillStyle = `hsl(${74 + sr() * 26} 16% ${l}%)`; g.beginPath(); g.ellipse(0, 0, 8, 3.8, 0, 0, 7); g.fill(); g.strokeStyle = `hsl(70 14% ${l - 14}%)`; g.beginPath(); g.lineWidth = .7; g.moveTo(-7, 0); g.lineTo(7, 0); g.stroke(); g.restore(); } });
  const rama = lienzoTx(256, 128, g => { g.strokeStyle = '#4a3a28'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 64); g.lineTo(240, 64); g.stroke(); for (let i = 0; i < 520; i++) { const x = sr() * 250, w = (1 - x / 256) * 50 + 9, s = sr() < .5 ? -1 : 1, y = 64 + s * sr() * w * .7; g.strokeStyle = `hsl(${95 + sr() * 40} ${18 + sr() * 14}% ${20 + sr() * 26}%)`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 12, y + s * (8 + sr() * 9)); g.stroke(); } });
  const brizna = lienzoTx(128, 128, g => { for (let i = 0; i < 46; i++) { const x = 12 + sr() * 104, h = 46 + sr() * 76, d = (sr() - .5) * 46, q = g.createLinearGradient(0, 128, 0, 128 - h), H = 62 + sr() * 30; q.addColorStop(0, `hsl(${H} 26% 20%)`); q.addColorStop(1, `hsl(${H - 14} 34% ${42 + sr() * 18}%)`); g.fillStyle = q; g.beginPath(); g.moveTo(x - 3, 128); g.quadraticCurveTo(x - 1, 128 - h * .6, x + d, 128 - h); g.quadraticCurveTo(x + 3, 128 - h * .5, x + 3, 128); g.fill(); } });
  const verde = (map, k) => { const m = new T.MeshStandardMaterial({ map, alphaTest: .42, alphaToCoverage: true, side: T.DoubleSide, roughness: .85, envMapIntensity: .8 }); m.onBeforeCompile = s => { s.uniforms.vt = viento; s.uniforms.vj = vJug; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float vt;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 o=instanceMatrix[3].xyz;float vv=vt*1.6+o.x*.25+o.z*.2+position.y*.5;transformed.xz+=vec2(sin(vv),cos(vv*.8))*${k}*max(0.,position.y);`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
    .replace('#include <common>', '#include <common>\nuniform vec3 vj;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + APARTA + ''); }; m.customProgramCacheKey = () => 'verde' + k; return m; };
  const mHoja = verde(hoja, '.013'), mRama = verde(rama, '.008'), mHierba = verde(brizna, '.16');
  const tarjetas = l => { const P = [], N = [], U = [], I = []; for (const [c, a, b, n] of l) { const k = P.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(c[0] + a[0] * u + b[0] * (v - .5), c[1] + a[1] * u + b[1] * (v - .5), c[2] + a[2] * u + b[2] * (v - .5)); N.push(...n); U.push(u, v); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
  const nm = v => { const l = hypot(...v) || 1; return v.map(q => q / l); };
  const pinoH = []; for (let k = 0; k < 13; k++) { const t = k / 12, y = 1.3 + t * 6.1, L = 2.7 * (1 - t) ** .85 + .3, n = 8 - floor(t * 3); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + k * 1.3 + sr() * .4, c = cos(a), s = sin(a), l = L * (.85 + sr() * .3), nn = nm([c * .8, .75, s * .8]); pinoH.push([[0, y, 0], [c * l, -l * .28, s * l], [-s * l * .62, .12, c * l * .62], nn], [[0, y, 0], [c * l, -l * .3, s * l], [0, l * .42, 0], nn]); } } pinoH.push([[-.25, 7.7, 0], [.5, 0, 0], [0, 1.1, 0], [0, 1, 0]]);
  const copas = [[0, 4.5, 0, 1.75], [1.35, 3.9, .5, 1.25], [-1.2, 4, -.6, 1.3], [.1, 3.8, -1.3, 1.1], [-.3, 5.6, .5, 1.1]], copaH = [];
  for (const [x, y, z, R] of copas) for (let i = 0; i < 17; i++) { const v = nm([sr() - .5, sr() - .42, sr() - .5]), d = R * (.55 + sr() * .45), w = nm([sr() - .5, sr() - .5, sr() - .5]), u = nm([v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]]), q = nm([w[0] + v[0] * .3, w[1] + v[1] * .3, w[2] + v[2] * .3]), S = 1.7; copaH.push([[x + v[0] * d - u[0] * S / 2, y + v[1] * d - u[1] * S / 2, z + v[2] * d - u[2] * S / 2], u.map(e => e * S), q.map(e => e * S), nm([v[0], v[1] + .35, v[2]])]); }
  const C = [0x5f4a38, CORTEZA, .95], tronco = une([pz(cil(.05, .3, 7.4, 8), C, 0, 3.6, 0), pz(cil(.26, .46, .8, 8), C, 0, .2, 0)]);
  const tronco2 = une([pz(cil(.2, .36, 3.4, 8), [0x6d5a48, CORTEZA, .95], 0, 1.6, 0, 0, 0, .04), ...[[.9, .5], [-.8, -.4], [.1, -.9]].map(([a, b]) => pz(cil(.06, .14, 2.2, 7), C, a * .55, 3.6, b * .55, b * .6, 0, -a * .6))]);
  const roca = une([pz(defo(bola(1), .16, 2.3), [0x857d74, ROCA, .95], 0, .25, 0, .4, .3, .2, 1.05, .72, 1.15), pz(defo(bola(.5), .2, 3), [0x7a736b, ROCA, .95], .95, .05, .4)]);
  const mata = tarjetas([0, 1, 2].map(i => { const a = i * 1.05, c = cos(a) * .95, s = sin(a) * .95; return [[-c / 2, .32, -s / 2], [c, 0, s], [0, .74, 0], [0, 1, 0]]; }));
  const planta = (piezas, n, radio, libre, tinte, lejos) => {
    const G = new Map(); let k = 0; const s0 = (planta.k = (planta.k || 0) + 1) * 7919;
    for (let t = 0; k < n && t < n * 5; t++) {
      semilla = ((s0 + t) * 48271) % 2147483647; sr(); sr(); const x = sr() * 392 - 196, z = sr() * 392 - 196, s = .75 + sr() * .6, gi = sr() * 6, al = .85 + sr() * .35;
      if (dCosta(x, z) < 7 || dCam(x, z) < libre || ZONAS.some(q => dRect(q, x, z) < libre)) continue;
      if (radio && junto(x, z).some(q => q.r && hypot(q.x - x, q.z - z) < q.r + 2.4)) continue;
      const q = floor(x / 60) + '_' + floor(z / 60); if (!G.has(q)) G.set(q, []); k++;
      G.get(q).push([new T.Matrix4().compose(_p.set(x, H(x, z) - .1, z), _q.setFromEuler(_e.set(0, gi, 0)), _s.set(s, s * al, s)), tinte && tinte(new T.Color())]);
      if (radio) sCirc(x, z, radio * s, radio > .8 ? 1.3 : 5).arbol = true;
    }
    for (const l of G.values()) piezas.forEach(([g, m, sombra], i) => { const im = new T.InstancedMesh(g, m, l.length); l.forEach(([a, c], j) => { im.setMatrixAt(j, a); if (c && i === piezas.length - 1) im.setColorAt(j, c); }); im.castShadow = sombra; im.receiveShadow = true; im.computeBoundingSphere(); esc.add(im); verdes.push({ im, d: lejos, c: im.boundingSphere }); });
  };
  planta([[tronco, MTronco, true], [tarjetas(pinoH), mRama, true]], 430, .5, 4, c => c.setHSL(.3 + sr() * .06, .25, .5 + sr() * .3), 125);
  planta([[tronco2, MTronco, true], [tarjetas(copaH), mHoja, true]], 210, .5, 4, c => sr() < .55 ? c.setHSL(.045 + sr() * .05, .75, .42 + sr() * .15) : c.setHSL(.2 + sr() * .06, .5, .4 + sr() * .15), 115);
  planta([[roca, M, true]], 170, 1, 4.5, null, 90); planta([[mata, mHierba, false]], 21000, 0, 1.2, c => c.setHSL(.14 + sr() * .1, .4, .5 + sr() * .28), 55);
  const arb = tarjetas(copaH.slice(0, 17).map(([c, a, b, n]) => [[c[0], c[1] - 4.2, c[2]], a, b, n])), im = new T.InstancedMesh(arb, mHoja, 16), o = Z.inv; let k = 0;
  for (const [a, b] of [[-6, -7], [-6, 7], [4, -8], [4, 8]]) for (let i = 0; i < 4; i++) { im.setColorAt(k, _c.setHSL(.25 + sr() * .08, .5, .45)); im.setMatrixAt(k++, _m.compose(_p.set(o.x + a - 1.5 + i, o.h + 1, o.z + b + sr() - .5), _q.setFromEuler(_e.set(0, i, 0)), _s.setScalar(.32 + sr() * .12))); } im.receiveShadow = true; esc.add(im);
}
/* ---------- colisiones y rutas ---------- */
function choca(p, r) {
  for (const s of junto(p.x, p.z)) {
    const dx = p.x - s.x, dz = p.z - s.z;
    if (s.r) { const m = s.r + r, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6) { const d = sqrt(d2); p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; } }
    else {
      const qx = s.hx + r - abs(dx), qz = s.hz + r - abs(dz);
      if (qx > 0 && qz > 0) { if (qx < qz) p.x += dx < 0 ? -qx : qx; else p.z += dz < 0 ? -qz : qz; }
    }
  }
  const d = dCosta(p.x, p.z); if (d < 3) { const h = hypot(p.x, p.z), k = (h + d - 3) / h; p.x *= k; p.z *= k; }
}
const dentro = (x, y, z, m = 0) => junto(x, z).some(s => y < s.t && (s.r ? (x - s.x) ** 2 + (z - s.z) ** 2 < (s.r + m) ** 2 : abs(x - s.x) < s.hx + m && abs(z - s.z) < s.hz + m));
function vista(a, b) { const n = min(24, floor(hypot(b.x - a.x, b.z - a.z) / .9)); for (let i = 1; i < n; i++) { const t = i / n; if (dentro(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t))) return false; } return true; }
const N = 280, CEL = 1.5, bloq = new Uint8Array(N * N), dist = new Uint16Array(N * N), cola = new Int32Array(N * N);
const ci = v => clamp(floor(v / CEL + N / 2), 0, N - 1), cx = i => (i - N / 2 + .5) * CEL;
let base = null;
function rejilla() { // casillas por las que no se puede pasar
  if (!base) { base = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) base[j * N + i] = dCosta(cx(i), cx(j)) < 3 ? 1 : 0; }
  bloq.set(base); const m = .45; for (const s of solidos) { const a = (s.r || s.hx) + m, b = (s.r || s.hz) + m; for (let j = ci(s.z - b); j <= ci(s.z + b); j++) for (let i = ci(s.x - a); i <= ci(s.x + a); i++) { const x = cx(i) - s.x, z = cx(j) - s.z; if (s.r ? x * x + z * z < a * a : abs(x) < a && abs(z) < b) bloq[j * N + i] = 1; } }
}
const abierto = new Uint8Array(N * N); // a dónde se puede llegar desde el patio
function inunda() { abierto.fill(0); let a = 0, b = 0; const s = ci(9) * N + ci(0); abierto[s] = 1; cola[b++] = s; while (a < b) { const c = cola[a++]; for (const n of [c - 1, c + 1, c - N, c + N]) if (n >= 0 && n < N * N && !abierto[n] && !bloq[n]) { abierto[n] = 1; cola[b++] = n; } } }
const seLlega = (x, z) => abierto[ci(z) * N + ci(x)] === 1;
function campo() { // distancia de cada casilla al jugador en pie más cercano
  dist.fill(65535); let a = 0, b = 0; for (const j of vivos()) { const s = ci(j.z) * N + ci(j.x); if (dist[s]) { dist[s] = 0; cola[b++] = s; } }
  while (a < b) { const c = cola[a++], d = dist[c] + 1, i = c % N; if (d > 100) continue; for (const n of [i > 0 ? c - 1 : -1, i < N - 1 ? c + 1 : -1, c - N, c + N]) if (n >= 0 && n < N * N && dist[n] > d && !bloq[n]) { dist[n] = d; cola[b++] = n; } }
}
const _d = { x: 0, z: 0 };
function rumbo(e, jug) {
  const i = ci(e.x), j = ci(e.z); let mejor = dist[j * N + i], bi = 0, bj = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    if (!a && !b) continue; const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
    if (a && b && (bloq[j * N + ii] || bloq[jj * N + i])) continue;
    const d = dist[jj * N + ii] + (a && b ? .1 : 0); if (d < mejor) { mejor = d; bi = a; bj = b; }
  }
  if (!bi && !bj) { _d.x = jug.x - e.x; _d.z = jug.z - e.z; } else { _d.x = cx(i + bi) - e.x; _d.z = cx(j + bj) - e.z; }
  const l = hypot(_d.x, _d.z) || 1; _d.x /= l; _d.z /= l; return _d;
}

/* ---------- sonido ---------- */
let ac, vol, mudo = false, ruido;
function audio() {
  if (ac) return ac.resume(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); vol = ac.createGain(); vol.gain.value = mudo ? 0 : .5; vol.connect(ac.destination);
  ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const o = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); // oleaje
  o.buffer = ruido; o.loop = true; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = .07; l.frequency.value = .11; lg.gain.value = .045; l.connect(lg).connect(g.gain); o.connect(f).connect(g).connect(vol); o.start(); l.start();
}
function tono(f0, f1, t, tipo = 'sine', v = .2, ret = 0) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + ret; o.type = tipo; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(max(20, f1), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g).connect(vol); o.start(n); o.stop(n + t); }
function soplo(t, f0, f1, v = .3) { if (!ac) return; const o = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime; o.buffer = ruido; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(f).connect(g).connect(vol); o.start(n, rnd(.4), t); }
const son = {
  tiro: () => tono(rnd(820, 980), 330, .13, 'triangle', .12), dado: () => tono(240, 120, .06, 'square', .04), muere: () => { tono(190, 45, .28, 'sawtooth', .08); soplo(.2, 900, 200, .12); },
  boom: () => { soplo(.6, 1600, 70, .6); tono(120, 30, .5, 'sine', .4); }, hielo: () => { for (let i = 0; i < 5; i++) tono(1300 + i * 320, 900 + i * 300, .35, 'sine', .07, i * .04); soplo(.5, 5000, 700, .15); },
  rayo: () => { soplo(.35, 7000, 300, .45); tono(900, 60, .3, 'sawtooth', .14); }, dano: () => { tono(150, 60, .22, 'square', .16); soplo(.12, 700, 200, .3); },
  compra: () => [523, 659, 784, 1047].forEach((f, i) => tono(f, f, .22, 'triangle', .12, i * .07)), no: () => tono(170, 130, .18, 'square', .07),
  ronda: () => { [147, 175, 220].forEach((f, i) => tono(f, f * .99, 1.9, 'sawtooth', .05, i * .25)); tono(73, 70, 2.4, 'sine', .3); }, jefe: () => { tono(55, 49, 2.6, 'sawtooth', .25); tono(82, 58, 2.6, 'square', .08, .3); },
};

/* ---------- jugador: aprendiz de farero ---------- */
const BLANCO = { alto: 1.3, r: .5 }; // un jugador, visto como objetivo
const jug = { x: 0, y: 3, z: 9, rot: PI, estado: 0, anim: 0, t: BLANCO, r: .5, vida: 1 }; // estado: 0 en pie, 1 caído, 2 fuera hasta la próxima ronda
const COLORES = [[0xc98a1c, 0x8f5f14, '#ffcf3f'], [0x1f6f86, 0x154a5a, '#59d3ff'], [0xa3352c, 0x6d211b, '#ff7d6b'], [0x5b7f35, 0x3b5522, '#a6e06a'], [0x6d4796, 0x472d66, '#c79bff']];
function viste(jug, color) {
  if (jug.g) { esc.remove(jug.g); } jug.g = new T.Group(); jug.color = color;
  const A = [COLORES[color][0], LISO, .42], B = [COLORES[color][1], LISO, .45], piel = [0xc99a7c, LISO, .6], CUERO = [0x4d321f, LISO, .55], TELA = [0x2c3a46, LISO, .95], g = jug.g;
  const abrigo = lat([[.44, .52], [.4, .75], [.33, 1.02], [.27, 1.16], [.29, 1.32], [.31, 1.48], [.23, 1.6], [.11, 1.66]], .07);
  g.add(jug.cuerpo = new T.Mesh(une([pz(abrigo, A, 0, 0, 0, 0, 0, 0, 1, 1, .82), pz(new T.TorusGeometry(.285, .032, 8, 26), CUERO, 0, 1.15, 0, PI / 2, 0, 0, 1, .82, 1), pz(caja(.09, .08, .03), [0xc9a050, METAL, .3, 1], 0, 1.15, .25), ...[1.28, 1.4, .98].map(y => pz(bola(.02), [0xc9a050, METAL, .3, 1], .03, y, .26)),
    pz(new T.TorusGeometry(.14, .065, 8, 18), [0x3c6d70, LISO, .95], 0, 1.66, .01, PI / 2 - .1), pz(caja(.12, .42, .04), [0x3c6d70, LISO, .95], -.1, 1.46, .27, -.1, 0, .12),
    pz(cil(.075, .085, .15), piel, 0, 1.7, 0), pz(bola(.155), piel, 0, 1.86, .015, 0, 0, 0, .9, 1.12, 1), pz(bola(.035), piel, 0, 1.84, .17, 0, 0, 0, .8, 1.2, 1), ...[-.055, .055].map(x => pz(bola(.02), [0x1a1210, LISO, .2], x, 1.88, .148)), pz(defo(bola(.17), .08, 14), [0x3b2214, LISO, .8], 0, 1.86, -.045, 0, 0, 0, .98, 1.12, .95),
    pz(lat([[.36, 1.88], [.27, 1.93], [.185, 1.965], [.175, 2.04], [.13, 2.12], [.02, 2.15]]), A, 0, .02, -.04, -.05, 0, 0, 1, 1, 1.1),
    pz(caps(.2, .16), CUERO, 0, 1.3, -.32, 0, 0, 0, .95, 1, .55), pz(caja(.24, .15, .08), CUERO, 0, 1.24, -.44), pz(cil(.065, .065, .46), [0x5a5f4a, LISO, .95], 0, 1.58, -.33, 0, 0, PI / 2), ...[-.16, .16].map(x => pz(caja(.05, .5, .03), CUERO, x, 1.36, .235, -.12))]), M));
  const bota = une([pz(caps(.095, .3), TELA, 0, -.12, 0), pz(cil(.1, .085, .26), CUERO, 0, -.34, 0), pz(caps(.075, .16), CUERO, 0, -.45, .07, PI / 2)]);
  g.add(jug.p1 = new T.Mesh(bota, M), jug.p2 = new T.Mesh(bota, M)); jug.p1.position.set(-.13, .54, 0); jug.p2.position.set(.13, .54, 0);
  const manga = [pz(caps(.085, .26), A, 0, -.1, .05, -.45), pz(caps(.075, .26), A, 0, -.24, .28, 1.25), pz(cil(.085, .09, .07), B, 0, -.2, .42, 1.25), pz(bola(.065), piel, 0, -.17, .52, 0, 0, 0, .9, 1, 1.2)];
  g.add(jug.brazo = new T.Mesh(une([...manga, pz(defo(cil(.026, .034, 2.5), .02, 5), [0x5b3f28, CORTEZA, .8], 0, .2, .57), pz(new T.TorusGeometry(.17, .018, 7, 20), [0xb98d45, METAL, .3, 1], 0, 1.5, .57), pz(new T.TorusGeometry(.17, .018, 7, 20), [0xb98d45, METAL, .3, 1], 0, 1.5, .57, 0, PI / 2), pz(new T.OctahedronGeometry(.1), [0xffd890, LISO, .2, 0, 4], 0, 1.5, .57, 0, 0, 0, .8, 1.3, .8), pz(cil(.05, .035, .12), [0xb98d45, METAL, .3, 1], 0, 1.32, .57)]), M));
  g.add(jug.brazo2 = new T.Mesh(une([pz(caps(.085, .26), A, 0, -.16, 0), pz(caps(.075, .22), A, 0, -.42, .06, -.35), pz(cil(.085, .09, .07), B, 0, -.52, .1, -.35), pz(bola(.065), piel, 0, -.6, .13, 0, 0, 0, .8, 1.2, 1)]), M));
  jug.brazo.position.set(.34, 1.5, .05); jug.brazo2.position.set(-.34, 1.5, 0); jug.brazo2.rotation.z = -.12; esc.add(g);
}
viste(jug, 0);
/* sombras redondas */
const gSombra = new T.PlaneGeometry(2, 2).rotateX(-PI / 2), mSombra = new T.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.5, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })(), transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const somb = new T.InstancedMesh(gSombra, mSombra, 90); somb.frustumCulled = false; esc.add(somb);

/* ---------- enemigos ---------- */
const PIELA = [0x6f7d6c, LISO, .45], ROPA = [0x2b3230, LISO, .6], ALGA = [0x3d4a1e, LISO, .35], HUESO = [0xb8ad98, ROCA, .7], COBRE = [0x9a6238, METAL, .42, 1], BRONCE = [0x5f6b52, METAL, .6, .8], OSC = [0x0a0c0c, LISO, .3];
const ojo = (c, l = 3) => [c, LISO, .3, 0, l];
const tiras = (n, R, y, l, col, w = .07) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI + sr() * .5, L = l * (.6 + sr() * .7); return pz(caja(w, L, .018), col, sin(a) * R, y - L / 2, cos(a) * R, .12 * cos(a), a, .1 * (sr() - .5)); });
const mano = (z, c, k = 1) => [pz(bola(.075 * k), c, 0, 0, z, 0, 0, 0, 1, .6, 1.2), ...[-.05, -.017, .017, .05].map(x => pz(caps(.014 * k, .13 * k), c, x * k, -.02, z + .13 * k, PI / 2 + .35))];
const GEO = {
  algarero: { cuerpo: une([ // marinero ahogado cubierto de algas
      pz(lat([[.4, .62], [.35, .85], [.29, 1.1], [.33, 1.35], [.35, 1.5], [.24, 1.66], [.1, 1.72]], .13, 28, 7), ROPA, 0, 0, 0, .06, 0, 0, 1, 1, .72), pz(caps(.08, .1), PIELA, 0, 1.74, .08, .5),
      pz(defo(bola(.17), .07, 9), PIELA, 0, 1.92, .15, 0, 0, 0, .88, 1.18, 1), pz(bola(.1), PIELA, 0, 1.79, .2, 0, 0, 0, 1, .7, 1), pz(bola(.06), OSC, 0, 1.79, .27, 0, 0, 0, 1, .7, .6), ...[-.062, .062].flatMap(x => [pz(bola(.045), OSC, x, 1.95, .275), pz(bola(.018), ojo(0xbfe8a0), x, 1.95, .312)]),
      ...tiras(16, .16, 2.06, .55, ALGA, .06).map(g => g.translate(0, 0, .1)), ...tiras(15, .33, 1.6, .85, ALGA), ...tiras(10, .3, 1.15, .7, [0x56602c, LISO, .35], .1), ...[[.2, 1.5, .2], [-.26, 1.4, .12], [.1, 1.25, .23], [-.12, 1.05, .22]].map(([x, y, z]) => pz(cil(.02, .05, .05), HUESO, x, y, z, 1.4))]),
    brazo: une([pz(caps(.085, .3), ROPA, 0, 0, .14, PI / 2), pz(caps(.055, .3), PIELA, 0, -.02, .48, PI / 2), ...mano(.72, PIELA), pz(caja(.06, .5, .015), ALGA, .03, -.25, .3), pz(caja(.05, .36, .015), ALGA, -.03, -.18, .5)]),
    pierna: une([pz(caps(.1, .4), ROPA, 0, -.26, 0), pz(caps(.075, .16), [0x1f1a16, LISO, .5], 0, -.63, .07, PI / 2)]), b: [.34, 1.5], p: .15, pa: .72 },
  grajo: { cuerpo: une([ // ave marina consumida
      pz(defo(bola(.3), .04, 8), [0x3b3b40, LISO, .8], 0, .2, 0, .1, 0, 0, .72, .75, 1.5), pz(caps(.1, .22), [0x5a5852, LISO, .85], 0, .34, .5, 1), pz(bola(.13), HUESO, 0, .47, .68, 0, 0, 0, .8, .85, 1.15), pz(cono(.065, .5, 8), [0x8a5a2a, LISO, .4], 0, .43, .98, PI / 2 + .12), ...[-.085, .085].map(x => pz(bola(.026), ojo(0xff5030), x, .51, .74)),
      ...[-.2, -.07, .07, .2].map(x => pz(caja(.13, .02, .6), [0x2a2a2f, LISO, .85], x, .16, -.62, .15, -x)), ...[-.1, .1].map(x => pz(cil(.015, .02, .34), HUESO, x, -.12, -.1, .5))]),
    brazo: une([pz(caps(.05, .6), [0x3b3b40, LISO, .8], .35, 0, .12, 0, 0, PI / 2), ...Array.from({ length: 11 }, (_, i) => pz(caja(.14, .014, .55 + .3 * sin(i / 10 * 2.4)), i % 3 ? [0x2f2f35, LISO, .8] : [0x54524e, LISO, .85], .15 + i * .14, 0, -.14 - .02 * i, 0, -.06 * i))]), ala: true, b: [.18, .32] },
  farolero: { cuerpo: une([ // pez abisal con patas
      pz(defo(bola(.66), .045, 5), [0x2c3438, LISO, .28], 0, 1.25, 0, 0, 0, 0, .92, .92, 1.15), pz(bola(.44), OSC, 0, 1.08, .48, 0, 0, 0, 1.05, .55, .7), ...Array.from({ length: 11 }, (_, i) => { const a = (i - 5) * .22; return pz(cono(.03, .24 + .1 * (i % 2), 6), HUESO, sin(a) * .5, i % 2 ? 1.18 : .98, .33 + cos(a) * .42, i % 2 ? PI : 0); }),
      ...[-.36, .36].flatMap(x => [pz(bola(.1), [0xaeb8a8, LISO, .08], x, 1.56, .5), pz(bola(.05), OSC, x * 1.05, 1.57, .575)]), pz(cil(.018, .035, .8), [0x2c3438, LISO, .4], 0, 2.15, .3, .7), pz(bola(.12), ojo(0x8fffe0, 2.6), 0, 2.45, .62), ...Array.from({ length: 7 }, (_, i) => pz(cono(.03, .4, 6), [0x3f4a4c, LISO, .4], 0, 1.85 - i * .05, -.05 - i * .13, -.5 - i * .1)), pz(caja(.03, .7, .6), [0x39464a, LISO, .4], 0, 1.35, -.95)]),
    brazo: une(Array.from({ length: 5 }, (_, i) => pz(caja(.02, .1, .55), [0x39464a, LISO, .4], 0, -.1 + i * .06, -.1, .4 - i * .2))), pierna: une([pz(caps(.1, .34), [0x2c3438, LISO, .35], 0, -.24, 0), pz(caja(.26, .05, .4), [0x39464a, LISO, .35], 0, -.55, .1)]), b: [.6, 1.1], p: .26, pa: .6 },
  campanudo: { cuerpo: une([ // buzo dentro de una campana de bronce
      pz(lat([[1.12, .82], [1.16, .9], [1.02, 1.08], [.84, 1.5], [.72, 1.95], [.66, 2.25], [.5, 2.48], [.2, 2.58], [.02, 2.6]]), COBRE), pz(new T.TorusGeometry(1.1, .07, 10, 34), BRONCE, 0, .88, 0, PI / 2), pz(new T.TorusGeometry(.78, .035, 8, 30), BRONCE, 0, 1.72, 0, PI / 2), pz(new T.TorusGeometry(.7, .035, 8, 30), BRONCE, 0, 2.08, 0, PI / 2),
      pz(new T.TorusGeometry(.27, .06, 10, 24), BRONCE, 0, 1.92, .73, -.17), pz(cil(.26, .26, .05), ojo(0xc8401c, 1.5), 0, 1.92, .7, PI / 2 - .17), ...[-.1, .1].map(x => pz(cil(.018, .018, .52), BRONCE, x, 1.92, .76, -.17)), ...Array.from({ length: 16 }, (_, i) => pz(bola(.035), BRONCE, sin(i * PI / 8) * 1.06, 1.02, cos(i * PI / 8) * 1.06)), pz(new T.TorusGeometry(.17, .045, 9, 18), BRONCE, 0, 2.72, 0), ...tiras(14, 1.02, 1.05, .7, ALGA, .09)]),
    brazo: une([pz(bola(.24), BRONCE), pz(caps(.17, .5), ROPA, 0, 0, .35, PI / 2), pz(new T.TorusGeometry(.17, .04, 8, 18), COBRE, 0, 0, .68), pz(defo(bola(.27), .08, 6), COBRE, 0, 0, .95, 0, 0, 0, 1, .85, 1.1)]), pierna: une([pz(caps(.2, .4), ROPA, 0, -.32, 0), pz(caps(.16, .22), COBRE, 0, -.74, .1, PI / 2)]), b: [.88, 1.8], p: .4, pa: .9 },
  rector: { cuerpo: une([ // jefe: toga rota, barba de percebes y cornamenta de coral
      pz(lat([[1.35, .1], [1.15, .6], [.95, 1.4], [.72, 2.3], [.66, 2.9], [.85, 3.45], [.78, 3.75], [.35, 4], [.2, 4.05]], .12, 40, 11), [0x1c1b26, LISO, .55], 0, 0, 0, 0, 0, 0, 1, 1, .8), pz(lat([[1, 2.9], [.98, 3.4], [.8, 3.78], [.4, 4.02]], .1, 34, 9), [0x4a1f26, LISO, .7], 0, .02, 0, 0, 0, 0, 1, 1, .82), ...tiras(30, 1.2, .95, .9, [0x24232e, LISO, .6], .16), ...tiras(18, .82, 3.5, 1.7, ALGA, .11),
      pz(cil(.18, .24, .5), PIELA, 0, 4.15, .05), pz(defo(bola(.38), .06, 6), PIELA, 0, 4.62, .12, 0, 0, 0, .82, 1.2, 1), ...[-.14, .14].flatMap(x => [pz(bola(.1), OSC, x, 4.7, .4), pz(bola(.042), ojo(0xff4a2a, 5), x, 4.7, .475)]), pz(bola(.13), OSC, 0, 4.4, .42, 0, 0, 0, 1, .55, .7), ...Array.from({ length: 19 }, (_, i) => pz(cono(.05, .6 + .5 * cos((i - 9) * .16), 7), i % 2 ? HUESO : [0x7f8676, LISO, .6], sin((i - 9) * .15) * .34, 4.02 - .1 * (i % 3), .4 + .06 * cos(i), PI)),
      ...[-1, 1].flatMap(q => [[.3, 5.25, .8, .5, .1], [.62, 5.75, .7, .15, .08], [.75, 5.4, .6, 1.1, .07], [.95, 5.65, .5, .3, .05], [.38, 5.95, .6, -.25, .06], [.72, 6.25, .5, .35, .045], [.55, 6.35, .4, -.4, .04]].map(([x, y, l, a, w]) => pz(defo(cil(w * .55, w, l), .06, 7), [0xa84a34, ROCA, .75], q * x, y, 0, 0, 0, -q * a)))]),
    brazo: une([pz(lat([[.32, -.75], [.27, -.2], [.2, .5], [.18, .7]], .1), [0x1c1b26, LISO, .55], 0, 0, .6, -PI / 2), pz(caps(.09, .4), PIELA, 0, 0, 1.4, PI / 2), ...mano(1.7, PIELA, 2), pz(cil(.07, .07, 3.4), BRONCE, 0, .3, 1.75), pz(new T.TorusGeometry(.85, .1, 10, 26, PI), BRONCE, 0, 1.85, 1.75), ...[-1, 1].map(q => pz(cono(.2, .45, 4), BRONCE, q * .85, 1.75, 1.75, PI)), pz(new T.TorusGeometry(.2, .05, 8, 18), BRONCE, 0, -1.5, 1.75), pz(cil(.05, .05, 1.1), BRONCE, 0, -1.1, 1.75, 0, 0, PI / 2)]), b: [.82, 3.5] },
};
const enemigos = [];
function crea(tipo, x, z) {
  const t = TIPOS[tipo], q = GEO[tipo], g = new T.Group(), r = E.ronda;
  const e = { id: ++E.ide, tipo, t, g, x, z, y: H(x, z), rot: rnd(6), r: t.r, nace: 1, fase: rnd(6), atq: 0, cd: rnd(.5), flash: 0, hielo: 0, haz: 0, kx: 0, kz: 0, mallas: [] };
  const base = 60 + 30 * min(r, 9), vida = r > 9 ? base * 1.11 ** (r - 9) : base;
  e.vida = e.max = t.jefe ? 1700 * (1 + (r / 5 - 1) * .9) * (.3 + .7 * E.nj) : vida * t.vida * (.88 + .12 * E.nj);
  e.vel = min(4.9, 1.9 + r * .22) * t.vel * rnd(.85, 1.15);
  const pon = (geo, x, y, z = 0, s = 1) => { const m = new T.Mesh(geo, M); m.position.set(x, y, z); m.scale.x = s; g.add(m); e.mallas.push(m); return m; };
  pon(q.cuerpo, 0, 0); e.b1 = pon(q.brazo, q.b[0], q.b[1]); e.b2 = pon(q.brazo, -q.b[0], q.b[1], 0, -1);
  if (tipo === 'rector') e.b2.visible = false;
  if (q.pierna) { e.p1 = pon(q.pierna, q.p, q.pa); e.p2 = pon(q.pierna, -q.p, q.pa); }
  if (e.b2.scale.x < 0) e.b2.scale.x = -1;
  esc.add(g); enemigos.push(e); return e;
}
function sitio() {
  const jug = pick(vivos()); if (!jug) return;
  for (let i = 0; i < 60; i++) {
    const a = rnd(2 * PI), d = rnd(16, 36), x = jug.x + cos(a) * d, z = jug.z + sin(a) * d;
    if (dCosta(x, z) < 5 || bloq[ci(z) * N + ci(x)] || dist[ci(z) * N + ci(x)] > 60) continue;
    return [x, z];
  }
}
function nacer(tipo) { const s = sitio(); if (!s) return; chispas(s[0], H(...s) + .3, s[1], 0x59d3cf, 8, 4); return crea(tipo, ...s); }
function quita(e) { esc.remove(e.g); const i = enemigos.indexOf(e); if (i >= 0) enemigos.splice(i, 1); }
function golpea(e, dano, silencio, quien = 'yo') {
  if (E.pvp) { // contra otro jugador: lo reparte el anfitrión
    if (e === jug || e.estado || jug.estado) return; const d = Math.round(min(DUELO.tope, dano * DUELO.dano)), f = e.hielo > 0 ? 1 : 0; e.hielo = 0; son.dado(); globo('' + d, e.x, e.y + 2.6, e.z);
    if (rol === 'h') hiereRival(e.id, d, f, 'host'); else golpes.push([e.id, d, f]); return;
  }
  if (e.vida <= 0) return;
  if (rol === 'c') { // invitado: lo cuenta al anfitrión, que decide
    e.vida -= E.buf.certero > 0 && !e.t.jefe ? 1e9 : dano; e.flash = .09; e.mio = tiempo; gana(10); if (!silencio) son.dado(); pega.push([e.id, Math.round(dano), e.hielo > 0 ? +e.hielo.toFixed(1) : 0, Math.round(e.kx), Math.round(e.kz)]); e.kx = e.kz = 0; return;
  }
  if (E.buf.certero > 0) dano = e.t.jefe ? dano * 3 : 1e9;
  e.vida -= dano; e.flash = .09; if (quien === 'yo') gana(10);
  if (e.vida > 0) { if (!silencio) son.dado(); return; }
  son.muere();
  if (quien !== 'yo') { const o = otros.get(quien); if (o) { o.gan += e.t.pts - 10; o.baj++; } }
  if (quien === 'yo' || quien === 'faro') { gana(e.t.pts - 10); E.bajas++; globo('+' + e.t.pts * (E.buf.doble > 0 ? 2 : 1), e.x, e.y + e.t.alto + 1, e.z); }
  if (quien === 'faro') for (const o of otros.values()) o.gan += e.t.pts - 10;
  chispas(e.x, e.y + e.t.alto, e.z, e.hielo > 0 ? 0xbff2ff : 0x9be8b0, e.t.jefe ? 60 : 14, e.t.jefe ? 12 : 7);
  if (e.t.jefe) { E.rector = true; suelta(e.x, e.z, 'marea'); suelta(e.x + 2, e.z, 'calma'); E.jefes++; hundeRector(); }
  else if (rnd() < .045 && E.gotas < 4) { E.gotas++; suelta(e.x, e.z, pick(['doble', 'certero', 'marea', 'calma'])); }
  quita(e);
}
function hundeRector() { E.rector = true; E.nivel++; aviso('El Rector se hunde', 'Tu magia gana un nivel gratis'); son.compra(); }
const area = (x, z, r, d, f) => { for (const e of [...dianas()]) { const q = hypot(e.x - x, e.z - z); if (q < r + e.r) { f && f(e); golpea(e, d * (1 - .4 * clamp(q / r, 0, 1)), true); } } };

/* ---------- efectos ---------- */
const NP = 320, parts = Array.from({ length: NP }, () => ({ v: 0 })); let ip = 0;
const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pTam = new Float32Array(NP), gp = new T.BufferGeometry();
gp.setAttribute('position', new T.BufferAttribute(pPos, 3)); gp.setAttribute('color', new T.BufferAttribute(pCol, 3)); gp.setAttribute('tam', new T.BufferAttribute(pTam, 1));
const mPart = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { alto: { value: 400 } }, vertexShader: 'attribute float tam;attribute vec3 color;varying vec3 c;uniform float alto;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(90.,tam*alto/-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)-.007;if(a<0.)discard;gl_FragColor=vec4(c*a*1.6+a*a*a*.5,1.);}' });
const mp = new T.Points(gp, mPart); mp.frustumCulled = false; esc.add(mp);
function chispas(x, y, z, color, n, f) { for (let i = 0; i < n; i++) { const p = parts[ip]; p.x = x; p.y = y; p.z = z; p.vx = rnd(-f, f); p.vy = rnd(f * .2, f); p.vz = rnd(-f, f); p.v = p.m = rnd(.35, .8); _c.set(color).toArray(pCol, ip * 3); ip = (ip + 1) % NP; } gp.attributes.color.needsUpdate = true; }
const brillo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const nuevoBrillo = (color, s) => { const m = new T.Sprite(new T.SpriteMaterial({ map: brillo, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); m.scale.setScalar(s); return m; };
{ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(luces, 3)); esc.add(new T.Points(g, new T.PointsMaterial({ map: brillo, color: 0xff9a45, size: 3.2, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false }))); }
const punta = nuevoBrillo(0xffe27a, 1.2); esc.add(punta);
const tiros = [], libres = [];
const gNucleo = bola(.2, 0), mBlanco = new T.MeshBasicMaterial({ color: 0xffffff });
function tira(o) { const t = libres.pop() || (() => { const g = nuevoBrillo(0xffffff, 1); g.add(new T.Mesh(gNucleo, mBlanco)); return { g }; })(); const g = t.g; Object.assign(t, { obj: null, enemigo: false, falso: false, pierce: 0, explota: 0, dados: null, grav: 0, vida: 1.6 }, o, { g }); g.material.color.set(o.color); g.scale.setScalar(o.tam * 3); g.position.set(o.x, o.y, o.z); esc.add(g); tiros.push(t); }
const quitaTiro = i => { const t = tiros[i]; esc.remove(t.g); libres.push(t); tiros[i] = tiros[tiros.length - 1]; tiros.pop(); };
const ondas = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.RingGeometry(.82, 1, 36).rotateX(-PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide })); m.visible = false; esc.add(m); return { m, t: 0, d: 1, r: 1, fija: false }; });
function onda(x, z, r, color, d = .45, fija = false) { const o = ondas.reduce((a, b) => a.t < b.t ? a : b); o.t = o.d = d; o.r = r; o.fija = fija; o.m.material.color.set(color); o.m.position.set(x, H(x, z) + .35, z); o.m.visible = true; }
const rayos = Array.from({ length: 60 }, () => { const m = new T.Mesh(caja(1, 1, 1), new T.MeshBasicMaterial({ color: 0xd9c2ff, transparent: true })); m.visible = false; esc.add(m); return { m, t: 0 }; }); let ir = 0;
function rayo(a, b) { let p = { ...a }; const n = 6; for (let i = 1; i <= n; i++) { const k = i / n, j = i < n ? .7 : 0, q = { x: lerp(a.x, b.x, k) + rnd(-j, j), y: lerp(a.y, b.y, k) + rnd(-j, j), z: lerp(a.z, b.z, k) + rnd(-j, j) }, r = rayos[ir = (ir + 1) % 60]; r.t = .22; r.m.visible = true; r.m.position.set((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); r.m.lookAt(q.x, q.y, q.z); r.m.scale.set(.13, .13, hypot(q.x - p.x, q.y - p.y, q.z - p.z)); p = q; } }
const globos = Array.from({ length: 10 }, () => { const s = document.createElement('span'); s.className = 'pop'; $('hud').appendChild(s); return { s, t: 0 }; }); let ig = 0;
function globo(txt, x, y, z) { const g = globos[ig = (ig + 1) % 10]; g.t = .9; g.x = x; g.y = y; g.z = z; g.s.textContent = txt; }

/* premios que caen */
const PREMIOS = { doble: ['Puntos dobles', 0xffcf3f], certero: ['Golpe certero', 0xff5c7d], marea: ['Gran marea', 0x59d3cf], calma: ['Calma', 0xa8ff9a] };
const premios = [];
let idp = 0;
function suelta(x, z, k, id = ++idp) { const g = new T.Group(), m = new T.Mesh(new T.OctahedronGeometry(.5), new T.MeshBasicMaterial({ color: PREMIOS[k][1] })); g.add(m, nuevoBrillo(PREMIOS[k][1], 3)); g.position.set(x, H(x, z) + 1.2, z); esc.add(g); premios.push({ id, g, m, k, x, z, t: 25 }); }
function premio(k) {
  if (rol !== 'c') { E.prem[0]++; E.prem[1] = k; }
  son.compra(); aviso(PREMIOS[k][0], { doble: 'Todo vale el doble durante 20 segundos', certero: 'Un toque y caen, durante 20 segundos', marea: 'Una ola barre la isla', calma: 'Vida y hechizos al máximo' }[k]);
  if (k === 'doble' || k === 'certero') E.buf[k] = 20;
  else if (k === 'calma') { E.vida = E.vidaMax; E.cd = [0, 0, 0]; }
  else { onda(jug.x, jug.z, 45, 0x59d3cf, .9); son.boom(); if (rol !== 'c') for (const e of [...enemigos]) if (e.t.jefe) golpea(e, e.max * .25); else { chispas(e.x, e.y + 1, e.z, 0x59d3cf, 8, 8); quita(e); E.bajas++; } gana(400); }
}

/* ---------- puestos de compra ---------- */
const puestos = [];
function puesto(x, z, color, d) {
  const y = H(x, z), g = new T.Group();
  g.add(new T.Mesh(une([pz(cil(.7, .95, 1, 8), 0x5f5270, 0, .5, 0), pz(cil(.95, .8, .22, 8), 0xcbb0a6, 0, 1.1, 0)]), M));
  const m = new T.Mesh(d.geo || new T.OctahedronGeometry(.42), new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .45, roughness: .12, metalness: .1 })); m.position.y = 2; g.add(m);
  const b = nuevoBrillo(color, 3.2); b.position.y = 2; b.material.opacity = .3; g.add(b);
  g.position.set(x, y, z); esc.add(g); sCirc(x, z, .95, 1.3); puestos.push({ x, z, rad: 2.9, g, m, b, color, ...d });
}
const frasco = new T.LatheGeometry([[0, -.45], [.38, -.4], [.42, -.05], [.14, .2], [.14, .48], [.2, .5]].map(p => new T.Vector2(...p)), 9);
const mejora = (k, n, txt, c) => ({ geo: frasco, n, txt, coste: () => c, hay: () => !E.mej[k], hecho: 'Ya lo llevas', usa() { E.mej[k] = 1; if (k === 'roca') { E.vidaMax = AJUSTES.vida * 2; E.vida = E.vidaMax; } aviso(n, txt); } });
puesto(12, 12, 0xe4572e, { n: 'Hechizo Ascua', coste: () => 600, hay: () => !E.esp[1], hecho: 'Ya lo dominas', usa() { E.esp[1] = 1; aviso('Ascua', 'Botón naranja: bola explosiva'); } });
puesto(-12, 12, 0xff6f8f, mejora('roca', 'Caldo de roca', 'El doble de vida', 1500));
puesto(Z.inv.x - 2, Z.inv.z, 0x9dff70, mejora('liebre', 'Té de liebre', 'Corres mucho más', 1000));
puesto(Z.bib.x + 8, Z.bib.z, 0x9c6bff, { n: 'Hechizo Trueno', coste: () => 1500, hay: () => !E.esp[2], hecho: 'Ya lo dominas', usa() { E.esp[2] = 1; aviso('Trueno', 'Botón morado: salta de enemigo en enemigo'); } });
puesto(Z.obs.x - 7, Z.obs.z - 2, 0x59d3ff, mejora('eco', 'Sirope de eco', 'Los hechizos vuelven antes', 1500));
puesto(Z.mue.x - 5, Z.mue.z - 5, 0xffa23f, mejora('llama', 'Segunda llama', 'Si caes, te levantas una vez', 1000));
puesto(Z.obs.x + 7, Z.obs.z - 2, 0xffcf3f, { n: 'Yunque astral', txt: 'Hechizos más fuertes', coste: () => 2000 + 1500 * E.yunque, hay: () => true, usa() { E.yunque++; E.nivel++; aviso('Magia de nivel ' + (E.nivel + 1), 'Todos tus hechizos pegan más'); } });
puesto(Z.mue.x + 1, Z.mue.z + 7, 0x7dffd6, { geo: caja(.8, .6, .6), n: 'Cofre errante', txt: 'Un hechizo principal al azar', coste: () => 950, hay: () => true, usa() { E.arma = pick(Object.keys(ARMAS).filter(k => k !== E.arma && k !== 'chispa')); aviso(ARMAS[E.arma].n, 'Nuevo hechizo en el botón amarillo'); } });
puesto(Z.min.x, Z.min.z - 14.5, 0xffa23f, mejora('coraza', 'Coraza de ámbar', 'Recibes un tercio menos de daño', 2000));
puesto(Z.mol.x + 1, Z.mol.z - 1, 0xa8ff9a, mejora('miel', 'Miel de brezo', 'La vida vuelve antes y más deprisa', 1200));
puesto(Z.fue.x, Z.fue.z - 14, 0x7dffd6, { geo: caja(.8, .6, .6), n: 'Cofre errante', txt: 'Un hechizo principal al azar', coste: () => 950, hay: () => true, usa() { E.arma = pick(Object.keys(ARMAS).filter(k => k !== E.arma && k !== 'chispa')); aviso(ARMAS[E.arma].n, 'Nuevo hechizo en el botón amarillo'); } });
/* arcones: cada jugador abre los suyos. En el todos contra todos se rellenan */
const ARCONES = [[-22, -83], [22, -103], [Z.sal.x, Z.sal.z], [Z.lun.x, Z.lun.z + 5], [Z.fue.x + 17.4, Z.fue.z - 13], [Z.min.x + 15, Z.min.z + 10], [Z.pue.x + 1, Z.pue.z - 6], [Z.pue.x + 19, Z.pue.z + 5], [Z.bar.x + 10, Z.bar.z + 9], [Z.mol.x + 15, Z.mol.z + 7], [Z.vig.x - 7, Z.vig.z + 5], [Z.bib.x - 1, Z.bib.z + 9.5]].map(([x, z], i) => {
  const g = new T.Group(), y = H(x, z) + .07; g.add(new T.Mesh(une([pz(caja(1.2, .6, .8), 0x5b3a48, 0, .3, 0), ...[-.45, .45].map(q => pz(caja(.1, .64, .84), LATON, q, .3, 0)), pz(caja(.2, .22, .06), LATON, 0, .52, .42)]), M)); const t = new T.Mesh(une([pz(cil(.4, .4, 1.2, 10), 0x5b3a48, 0, 0, .4, 0, 0, PI / 2, .7, 1, 1), ...[-.45, .45].map(q => pz(cil(.42, .42, .1, 10), LATON, q, 0, .4, 0, 0, PI / 2, .7, 1, 1))]), M); t.position.set(0, .6, -.4); g.add(t);
  const b = nuevoBrillo(0xffcf5a, 2.4); b.position.y = .8; b.material.opacity = .5; g.add(b); g.position.set(x, y, z); esc.add(g); sCaja(x, z, .6, .4, 1);
  const a = { x, z, t, b, i, rad: 2.4, arcon: true, color: 0xffcf5a, n: 'Abrir arcón', coste: () => 0, hay: () => a.lleno(), hecho: pvp => E.pvp ? 'Se está rellenando' : 'Vacío', lleno: () => E.pvp ? tiempo > (E.arc[i] || 0) : !E.arc[i], usa() {
    const otra = () => { E.arma = pick(Object.keys(ARMAS).filter(k => k !== E.arma && k !== 'chispa')); aviso(ARMAS[E.arma].n, 'Nuevo hechizo en el botón amarillo'); };
    if (E.pvp) { E.arc[i] = tiempo + 30; if (E.vida < E.vidaMax * .6) { E.vida = E.vidaMax; aviso('Calma', 'Vida al máximo'); } else otra(); return; }
    E.arc[i] = 1; const n = Object.keys(E.arc).length; if (n % 4 === 0) otra(); else { const p = 400 + 100 * n; gana(p); aviso('Arcón ' + n + ' de ' + ARCONES.length, '+' + p + ' puntos'); } } };
  puestos.push(a); return a;
});
/* arcos de marea: llevan de uno al siguiente */
const ARCOS = [['Patio de los fareros', 0, 13.2, 0, 11], ['Pueblo pesquero', Z.pue.x - 8, Z.pue.z - 3.2, Z.pue.x - 6, Z.pue.z + 1], ['Fuerte viejo', Z.fue.x + 3, Z.fue.z + 14, Z.fue.x, Z.fue.z + 11], ['Molino y granja', Z.mol.x - 3, Z.mol.z + 1, Z.mol.x - 3, Z.mol.z + 3.4], ['Internado', 0, -62, 0, -64.5]];
ARCOS.forEach(([n, x, z], i) => {
  const y = H(x, z), d = ARCOS[(i + 1) % ARCOS.length]; const m = new T.Mesh(une([pz(new T.TorusGeometry(1.5, .22, 9, 30), 0x8d8bbd, 0, 1.6, 0), pz(new T.TorusGeometry(1.24, .05, 6, 30), 0x7dffd6, 0, 1.6, 0), pz(caja(2.6, .4, 1.2), 0x9a879b, 0, .1, 0)]), M); m.position.set(x, y, z); m.castShadow = true; esc.add(m); const v = new T.Mesh(new T.CircleGeometry(1.3, 28), mSello); v.position.set(x, y + 1.6, z); esc.add(v); sCaja(x, z, 1.5, .3, 1);
  puestos.push({ x, z, rad: 2.6, arco: true, color: 0x7dffd6, n: 'Cruzar a ' + d[0], coste: () => 0, hay: () => true, usa() { onda(jug.x, jug.z, 4, 0x7dffd6, .5); jug.x = d[3]; jug.z = d[4]; choca(jug, .5); campo(); onda(jug.x, jug.z, 4, 0x7dffd6, .5); aviso('', d[0]); } });
});
for (const p of puertas) puestos.push({ x: p.x, z: p.z, rad: 4, n: 'Abrir ' + p.o.n, coste: () => p.o.coste, hay: () => true, oculto: () => p.abierta, usa() { abre(p, true); aviso(p.o.n, 'Dentro hay una lente del faro'); } });
const gLente = new T.TorusGeometry(.5, .14, 6, 16);
const lentes = [[Z.inv, 3, 0], [Z.bib, 1, 0], [Z.obs, 0, -4]].map(([o, a, b]) => { const g = new T.Group(); g.add(new T.Mesh(gLente, new T.MeshBasicMaterial({ color: 0xfff3b0 })), nuevoBrillo(0x7dffd6, 3.4)); g.position.set(o.x + a, o.h + 1.4, o.z + b); esc.add(g); return { x: o.x + a, z: o.z + b, g, o, cogida: false }; });
puestos.push({ x: 0, z: -26.8, rad: 3.6, n: 'Encender el gran faro', txt: 'Necesitas las 3 lentes', coste: () => 0, hay: () => E.lentes === 3, hecho: 'Faltan lentes', oculto: () => E.faro, usa: enciende });
function enciende() { E.faro = true; haz.visible = true; aviso('¡El faro está encendido!', 'Su luz barre la isla contigo. ¿Hasta qué ronda llegas?'); onda(0, -26, 60, 0xffe9a8, 1.4); son.boom(); gana(2000); }
function cogeLente(a) { a.cogida = true; a.g.visible = false; E.lentes++; son.compra(); gana(250); aviso('Lente ' + E.lentes + ' de 3', E.lentes === 3 ? 'Llévalas a la puerta del gran faro' : 'Hay otra en cada recinto sellado'); }
const haz = new T.Group(); { const g = new T.CylinderGeometry(12, 1, 210, 14, 1, true).rotateX(PI / 2).translate(0, 0, 105), m = new T.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false }); const a = new T.Mesh(g, m); a.rotation.x = .16; haz.add(a, nuevoBrillo(0xffe9a8, 14)); haz.position.set(0, 37, -33); haz.visible = false; esc.add(haz); }
function abre(p, si) { p.abierta = si; p.m.visible = !si; if (si) saca(p.s); else if (!solidos.includes(p.s)) mete(p.s); rejilla(); if (si) chispas(p.x, p.o.h + 2, p.z, 0x7dffd6, 40, 8); }

/* ---------- estado ---------- */
let rol = null, duelo = false, golpes = [], pega = [], fxYo = [0]; // rol: null en solitario, 'h' anfitrión, 'c' invitado
const otros = new Map(); // compañeros: id -> jugador
const vivos = () => { const v = []; if (!jug.estado) v.push(jug); for (const o of otros.values()) if (!o.estado && o.dentro) v.push(o); return v; };
const cercano = e => { let m = null, q = 1e9; for (const j of vivos()) { const d = hypot(j.x - e.x, j.z - e.z); if (d < q) { q = d; m = j; } } return m || jug; };
const miId = () => rol === 'h' ? 'host' : yo;
const dianas = () => E.pvp ? [...otros.values()].filter(o => o.dentro && !o.estado) : enemigos; // a quién se puede dar
const busca = id => E.pvp ? (id === miId() ? jug : otros.get(id)) : enemigos.find(e => e.id === id);
const activo = () => modo === 'juego' || (rol && (modo === 'pausa' || modo === 'mapa'));
let E, modo = 'menu', tiempo = 0, record = 0;
try { record = +localStorage.getItem('farallon-record') || 0; } catch {}
function reinicia() {
  while (enemigos.length) quita(enemigos[0]); while (tiros.length) quitaTiro(0); while (premios.length) esc.remove(premios.pop().g);
  E = { ronda: 0, pts: AJUSTES.puntosIniciales, bajas: 0, vida: AJUSTES.vida, vidaMax: AJUSTES.vida, sinDano: 9, inv: 0, arma: 'chispa', esp: [1, 0, 0], cd: [0, 0, 0], cad: 0, arc: {}, nivel: 0, yunque: 0, mej: {}, buf: { doble: 0, certero: 0 }, lentes: 0, faro: false, rector: false, cola: [], tn: 0, pausa: 3, gotas: 0, zona: '', anim: 0, lanza: 0, ide: 0, nj: 1, jefes: 0, prem: [0, ''], sangre: 0, rev: 0, lento: 0, pvp: duelo, zc: null, queda: DUELO.minutos * 60, muertes: 0, por: '', tpor: -9, mpor: '', feed: [0, ''], tBruma: 0 }; golpes = [];
  pega = []; jug.estado = 0; for (const o of otros.values()) Object.assign(o, { gan: 0, baj: 0, dn: 0, nrev: 0, rev: 0, estado: 0, mu: 0, fr: 0, por: '' });
  for (const p of puertas) abre(p, duelo); inunda(); for (const l of lentes) { l.cogida = false; l.g.visible = !duelo; } bruma.visible = false;
  if (duelo) { E.esp = [1, 1, 1]; E.pts = 0; } haz.visible = false; for (const o of ondas) o.t = 0;
  Object.assign(jug, { x: [0, 3, -3, 6, -6][jug.color], z: 9, rot: PI }); yaw = 0; incl = .36; campo();
}
const gana = n => { E.pts += n * (E.buf.doble > 0 ? 2 : 1); };
const poder = () => 1 + .7 * E.nivel;
function ronda() {
  E.nj = 1 + [...otros.values()].filter(o => o.dentro).length;
  const r = ++E.ronda, n = min(80, floor(min(48, 5 + r * 3) * (.4 + .6 * E.nj))), c = E.cola = []; E.gotas = 0;
  for (let i = 0; i < n; i++) { const a = rnd(); c.push(r >= 4 && a < .08 + r * .004 ? 'campanudo' : r >= 3 && a < .24 ? 'farolero' : r >= 2 && a < .44 ? 'grajo' : 'algarero'); }
  if (r % 5 === 0) { c.length = floor(n * .55); c.splice(2, 0, 'rector'); }
  E.tn = 1; avisaRonda(r);
}
function avisaRonda(r) {
  if (jug.estado) levanta(1); if (r % 5 === 0) setTimeout(son.jefe, 700); son.ronda(); aviso('Ronda ' + r, r === 1 ? 'Mantén pulsado el botón amarillo: apunta solo' : r === 2 ? 'Gasta puntos en los pedestales que brillan' : r % 5 === 0 ? 'Algo enorme sube del mar' : '');
}
function hiere(d) {
  if (E.inv > 0 || !activo() || jug.estado) return; E.vida -= E.mej.coraza ? d * .67 : d; E.sinDano = 0; E.inv = E.pvp ? 0 : .35; E.golpe = 1; son.dano(); if (navigator.vibrate) try { navigator.vibrate(40); } catch {}
  if (E.vida > 0) return;
  if (E.mej.llama) { E.mej.llama = 0; E.vida = E.vidaMax; E.inv = 3; aviso('Segunda llama', 'Arriba otra vez'); onda(jug.x, jug.z, 10, 0xffa23f, .7); son.boom(); area(jug.x, jug.z, 10, 200, e => empuja(e, 14)); return; }
  E.vida = 0; if (!rol) return acaba();
  if (E.pvp) { jug.estado = 1; E.sangre = DUELO.vuelta; E.muertes++; E.mpor = tiempo - E.tpor < 8 ? E.por : ''; soltar(); if (modo !== 'juego') sigue(); aviso(E.mpor ? quien(E.mpor) + ' te ha derribado' : 'Te ha llevado la bruma', 'Vuelves enseguida'); if (rol === 'h') cuentaBaja(E.mpor, 'host'); return; }
  jug.estado = 1; E.sangre = 35; E.rev = 0; soltar(); if (modo !== 'juego') sigue(); aviso('Has caído', 'Si un compañero se queda a tu lado, te levanta');
}
function golpeado(d, f, por) { E.por = por; E.tpor = tiempo; if (f) { E.lento = 1.6; aviso('', '¡Congelado!'); } hiere(d); }
function hiereRival(a, d, f, de) { if (a === de) return; if (a === 'host') return golpeado(d, f, de); const o = otros.get(a); if (o && o.dentro && !o.estado) { o.dn += d; o.fr += f; o.por = de; } }
const quien = id => id === miId() ? nombre : otros.get(id)?.nombre || '';
function cuentaBaja(k, v) { // solo el anfitrión
  if (k === 'host') E.bajas++; else if (otros.get(k)) otros.get(k).baj++; E.feed = [E.feed[0] + 1, k && quien(k) ? quien(k) + ' derriba a ' + quien(v) : quien(v) + ' se pierde en la bruma']; cuentaFeed();
  if (max(E.bajas, ...[...otros.values()].map(o => o.baj)) >= DUELO.bajas) acaba();
}
let vFeed = 0; function cuentaFeed() { if (E.feed[0] === vFeed) return; vFeed = E.feed[0]; if (!vFeed) return; $('feed').textContent = E.feed[1]; clearTimeout(cuentaFeed.t); cuentaFeed.t = setTimeout(() => $('feed').textContent = '', 4500); }
function aparece() { // vuelves lejos de los demás, dentro del círculo
  const [cx0, cz0, R] = E.zc; let b = null, q = -1; for (let i = 0; i < 160; i++) { const a = rnd(2 * PI), d = sqrt(rnd()) * (R - 5), x = cx0 + cos(a) * d, z = cz0 + sin(a) * d; if (!seLlega(x, z)) continue; const m = min(60, ...dianas().map(o => hypot(o.x - x, o.z - z))) + rnd(6); if (m > q) { q = m; b = [x, z]; } }
  if (b) [jug.x, jug.z] = b; jug.estado = 0; E.vida = E.vidaMax; E.inv = 2; E.sinDano = 9; E.cd = [0, 0, 0]; yaw = atan2(jug.x - cx0, jug.z - cz0); jug.rot = yaw + PI;
}
const bruma = new T.Mesh(new T.CylinderGeometry(1, 1, 26, 72, 1, true), new T.MeshBasicMaterial({ color: 0xd8405e, transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false, fog: false })); bruma.visible = false; esc.add(bruma);
const LIZAS = ['patio', 'int', 'pue', 'fue', 'min', 'mol', 'sal'];
function ponLiza(zc) { E.zc = zc; bruma.visible = true; bruma.scale.set(zc[2], 1, zc[2]); bruma.position.set(zc[0], 8, zc[1]); }
function pasoDuelo(dt) {
  if (rol === 'h' && (E.queda -= dt) <= 0) return acaba();
  if (jug.estado) { if ((E.sangre -= dt) < 0) aparece(); return; }
  if (E.zc && hypot(jug.x - E.zc[0], jug.z - E.zc[1]) > E.zc[2]) { if ((E.tBruma -= dt) < 0) { E.tBruma = 1; if (tAviso <= 0) aviso('Vuelve al círculo', 'La bruma te quita vida'); hiere(12); } } else E.tBruma = .8;
}
function levanta(v) { if (jug.estado === 2) Object.assign(jug, { x: 0, z: 9 }); jug.estado = 0; E.rev = 0; E.vida = E.vidaMax * v; E.sinDano = 0; E.inv = 2.5; aviso('', v < 1 ? 'Te han levantado' : 'Vuelves a la pelea'); son.compra(); }
const danar = (j, d) => { if (j === jug) hiere(d); else j.dn += d; };
function acaba() {
  if (modo === 'fin') return;
  modo = 'fin'; soltar(); muestra(); const nuevo = E.ronda > record; if (nuevo) { record = E.ronda; try { localStorage.setItem('farallon-record', record); } catch {} }
  bruma.visible = false; const h2 = $('oh'); h2.textContent = 'La marea te ha llevado';
  if (E.pvp) { const l = [[nombre, E.bajas, true], ...[...otros.values()].filter(o => o.dentro).map(o => [o.nombre, o.baj])].sort((a, b) => b[1] - a[1]), emp = l[1] && l[1][1] === l[0][1]; $('ot').textContent = emp ? 'Empate' : l[0][2] ? '¡Has ganado!' : 'Gana ' + l[0][0]; h2.textContent = 'Todos contra todos'; $('os').textContent = l.map((j, i) => (i + 1) + '. ' + j[0] + (j[2] ? ' (tú)' : '') + ': ' + j[1]).join(' · '); $('again').style.display = rol === 'c' ? 'none' : ''; $('espera').style.display = rol === 'c' ? '' : 'none'; setTimeout(() => { if (modo === 'fin') $('over').classList.add('on'); }, 900); return; }
  $('ot').textContent = 'Ronda ' + E.ronda; $('os').textContent = `${E.bajas} ahogados derrotados y ${E.pts} puntos en el bolsillo. ${nuevo ? '¡Récord nuevo!' : 'Tu récord es la ronda ' + record + '.'}` + (rol ? ' Bajas: tú ' + E.bajas + [...otros.values()].filter(o => o.dentro).map(o => ', ' + o.nombre + ' ' + o.baj).join('') + '.' : '');
  $('again').style.display = rol === 'c' ? 'none' : ''; $('espera').style.display = rol === 'c' ? '' : 'none';
  setTimeout(() => { if (modo === 'fin') $('over').classList.add('on'); }, 900);
}
const empuja = (e, f) => { if (e.t.jefe || E.pvp) return; const dx = e.x - jug.x, dz = e.z - jug.z, d = hypot(dx, dz) || 1; e.kx = dx / d * f; e.kz = dz / d * f; };

/* ---------- misiones ---------- */
const misionZona = (id, donde) => { const l = lentes.find(l => l.o.id === id), p = puertas.find(p => p.o.id === id); return { n: 'Consigue la lente: ' + p.o.n, corto: () => p.abierta ? 'Coge la lente: ' + p.o.n : 'Abre: ' + p.o.n + ' (' + p.o.coste + ')', d: () => p.abierta ? 'Ya está abierto. Entra y pisa el anillo de luz para coger la lente.' : `Está ${donde}. Reúne ${p.o.coste} puntos, acércate a la puerta de luz y toca «Abrir». Dentro está el anillo de luz.`, prog: () => p.abierta ? '' : min(E.pts, p.o.coste) + ' / ' + p.o.coste + ' puntos', ok: () => l.cogida, pos: () => p.abierta ? l : p }; };
const MISIONES = [
  { n: 'Sobrevive a la ronda 1', corto: () => 'Sobrevive a la ronda 1', d: () => 'Derrota a todos los ahogados. Cada golpe y cada baja dan puntos, que son tu dinero.', prog: () => '', ok: () => E.ronda > 1 || (E.ronda === 1 && !E.cola.length && !enemigos.length), pos: () => null },
  { n: 'Aprende el hechizo Ascua', corto: () => 'Aprende Ascua en el patio (600)', d: () => 'En el patio, en el pedestal de cristal naranja. Cuesta 600 puntos y revienta grupos enteros.', prog: () => min(E.pts, 600) + ' / 600 puntos', ok: () => E.esp[1] > 0, pos: () => puestos[0] },
  misionZona('inv', 'al oeste, a la izquierda en el mapa'), misionZona('bib', 'al este, a la derecha en el mapa'), misionZona('obs', 'al suroeste, en lo alto de la colina'),
  { n: 'Enciende el gran faro', corto: () => 'Enciende el gran faro', d: () => 'Con las tres lentes, ve a la puerta del faro, al norte del patio, y toca «Encender». Su luz atacará contigo.', prog: () => E.lentes + ' / 3 lentes', ok: () => E.faro, pos: () => ({ x: 0, z: -26.8 }) },
  { n: 'Encuentra los 12 arcones', corto: () => 'Busca arcones: ' + Object.keys(E.arc).length + ' de 12', d: () => 'Están repartidos por los lugares nuevos: internado, mina, fuerte, pueblo, laberinto, barcos, molino, torre, círculo y biblioteca. Dan puntos y hechizos.', prog: () => Object.keys(E.arc).length + ' / 12 arcones', ok: () => Object.keys(E.arc).length >= 12, pos: () => { let m = null, q = 1e9; for (const a of ARCONES) if (!E.arc[a.i]) { const d = hypot(a.x - jug.x, a.z - jug.z); if (d < q) { q = d; m = a; } } return m; } },
  { n: 'Vence al Rector Ahogado', corto: () => 'Vence al Rector (sale en la ronda ' + max(5, Math.ceil(E.ronda / 5) * 5) + ')', d: () => 'El jefe sale cada 5 rondas. Cuando aparezca el círculo rojo en el suelo, sal de él corriendo. Al caer, sube tu magia.', prog: () => '', ok: () => E.rector, pos: () => enemigos.find(e => e.t.jefe) || null },
];
const actual = () => MISIONES.find(m => !m.ok());
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt) e.textContent = txt; return e; };
function pintaMisiones(caja, corta) {
  $('mtit').textContent = E.pvp ? 'Todos contra todos' : 'Misiones: reúne las 3 lentes y enciende el faro';
  if (E.pvp) { caja.replaceChildren(...[['Derriba a los demás', 'Gana quien llegue antes a ' + DUELO.bajas + ' bajas, o quien lleve más al acabar el tiempo. Tienes los tres hechizos desde el principio.'], ['No salgas del círculo', 'Fuera, la bruma te quita vida. Cada partida toca en un lugar distinto de la isla.'], ['Abre arcones', 'Dan un hechizo nuevo, o vida si vas mal. Se rellenan cada 30 segundos.']].map(([a, b], i) => { const li = el('li', i ? '' : 'ahora'), t = el('div'); t.append(el('b', '', a)); if (!corta) t.append(el('p', '', b)); li.append(el('span', 'n', i + 1), t); return li; })); return; }
  const a = actual(); caja.replaceChildren(...MISIONES.map((m, i) => { const ok = m.ok(), li = el('li', ok ? 'ok' : m === a ? 'ahora' : ''), t = el('div'); li.append(el('span', 'n', ok ? '✓' : i + 1), t); t.append(el('b', '', m.n)); if (!corta && !ok) t.append(el('p', '', m.d())); if (!ok && m.prog()) t.append(el('small', '', m.prog())); return li; }));
  if (!a) caja.prepend(el('li', 'ahora', 'Lo has conseguido todo. Ahora, a por tu récord de rondas.'));
}

/* ---------- hechizos ---------- */
const boca = () => ({ x: jug.x + sin(jug.rot) * .8, y: jug.y + 1.8, z: jug.z + cos(jug.rot) * .8 });
const centro = e => ({ x: e.x, y: e.g.position.y + e.t.alto * (e.t.vuela ? .2 : 1), z: e.z });
function objetivo(alc = 30) {
  let m = null, v = 1e9; const o = { x: jug.x, y: jug.y + 1.7, z: jug.z };
  for (const e of dianas()) { if (e.nace > .5 || e.vida <= 0) continue; const d = hypot(e.x - jug.x, e.z - jug.z); if (d > alc) continue; const a = abs(angDif(atan2(e.x - jug.x, e.z - jug.z), yaw + PI)); let p = d * (1 + a * .55); if (p < v && !vista(o, centro(e))) p += 40; if (p < v) { v = p; m = e; } }
  return m;
}
function apunta() { const o = objetivo(); jug.rot = o ? atan2(o.x - jug.x, o.z - jug.z) : yaw + PI; E.lanza = .3; return o; }
function dispara() {
  if (E.cad > 0) return; const a = ARMAS[E.arma], o = apunta(), b = boca(), c = o ? centro(o) : { x: b.x + sin(jug.rot) * 20, y: b.y, z: b.z + cos(jug.rot) * 20 };
  E.cad = a.cad; jug.obj = o ? o.id : 0; son.tiro(); const n = a.abanico || 1, d = hypot(c.x - b.x, c.z - b.z) || 1;
  for (let i = 0; i < n; i++) { const g = jug.rot + (i - (n - 1) / 2) * .14 + (E.arma === 'enjambre' ? rnd(-.25, .25) : 0); tira({ x: b.x, y: b.y, z: b.z, vx: sin(g) * a.vel, vy: (c.y - b.y) / d * a.vel, vz: cos(g) * a.vel, obj: a.abanico ? null : o, dano: a.dano * poder(), color: a.color, tam: a.tam, pierce: a.atraviesa || 0, explota: a.explota || 0, vel: a.vel }); }
}
function especial(i) {
  if (modo !== 'juego' || jug.estado) return; if (!E.esp[i]) { aviso('', i === 1 ? 'Ascua se aprende en el patio (600)' : 'Trueno se aprende en la biblioteca (1500)'); son.no(); return; }
  if (E.cd[i] > 0) return; const s = ESPECIALES[i]; let FX = []; E.lanza = .4;
  if (i === 0) { son.hielo(); onda(jug.x, jug.z, s.radio, 0x9fe8ff, .5); chispas(jug.x, jug.y + 1, jug.z, 0xbff2ff, 34, 10); area(jug.x, jug.z, s.radio, s.dano * poder(), e => { e.hielo = e.t.jefe ? 1.2 : 4; empuja(e, 5); }); }
  if (i === 1) { const o = apunta(), b = boca(), d = o ? hypot(o.x - b.x, o.z - b.z) : 13, t = max(.3, d / 21), y = (o ? o.y : H(b.x + sin(jug.rot) * d, b.z + cos(jug.rot) * d)) + .4; FX = [+(b.x + sin(jug.rot) * d).toFixed(1), +(b.z + cos(jug.rot) * d).toFixed(1)]; tira({ ...b, vx: sin(jug.rot) * d / t, vz: cos(jug.rot) * d / t, vy: (y - b.y) / t + 9 * t, grav: 18, dano: s.dano * poder(), color: 0xff6a2b, tam: 1.3, explota: s.radio, vida: 4 }); tono(300, 90, .3, 'sawtooth', .1); }
  if (i === 2) { let o = apunta(); if (!o) { son.no(); return; } son.rayo(); let a = boca(); const v = new Set(); for (let k = 0; k < s.saltos && o; k++) { const c = centro(o); rayo(a, c); v.add(o); FX.push(o.id); chispas(c.x, c.y, c.z, 0xd9c2ff, 6, 6); golpea(o, s.dano * poder(), true); a = c; o = dianas().filter(e => !v.has(e) && e.vida > 0 && hypot(e.x - c.x, e.z - c.z) < 11).sort((p, q) => hypot(p.x - c.x, p.z - c.z) - hypot(q.x - c.x, q.z - c.z))[0]; } }
  E.cd[i] = s.cd * (E.mej.eco ? .62 : 1); fxYo = [fxYo[0] + 1, i, ...FX];
}
function explota(t) { const p = t.g.position; onda(p.x, p.z, t.explota, 0xffa04a, .4); chispas(p.x, p.y + .3, p.z, 0xff8a3d, 26, 9); son.boom(); if (!t.falso) area(p.x, p.z, t.explota, t.dano, e => empuja(e, 7)); }

/* ---------- controles ---------- */
let yaw = 0, incl = .36, rotado = false, W = 800, HH = 400, cerca = null;
const joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, mira = new Map(), teclas = {}; let fuego = null;
const local = ev => rotado ? [ev.clientY, window.innerWidth - ev.clientX] : [ev.clientX, ev.clientY];
function soltar() { joy.id = null; joy.x = joy.y = 0; mira.clear(); fuego = null; for (const k in teclas) teclas[k] = false; $('cast').classList.remove('on'); $('joy').style.cssText = ''; $('joy').firstElementChild.style.transform = ''; }
escenario.addEventListener('pointerdown', ev => {
  if (modo !== 'juego') return; const b = ev.target.closest('button'); const [x, y] = local(ev);
  if (b && b.id !== 'cast') { if (b.id[0] === 's' && b.classList.contains('sp')) { especial(+b.id[1]); mira.set(ev.pointerId, [x, y]); } else if (b.id === 'use') usar(); return; }
  ev.preventDefault();
  if (b) { fuego = ev.pointerId; b.classList.add('on'); mira.set(ev.pointerId, [x, y]); }
  else if (x < W * .45 && joy.id === null && ev.pointerType !== 'mouse') { joy.id = ev.pointerId; joy.ox = x; joy.oy = y; const s = $('joy').style; s.left = x - 58 + 'px'; s.top = y - 58 + 'px'; s.bottom = 'auto'; }
  else mira.set(ev.pointerId, [x, y]);
});
window.addEventListener('pointermove', ev => {
  const [x, y] = local(ev);
  if (ev.pointerId === joy.id) { let dx = x - joy.ox, dy = y - joy.oy; const d = hypot(dx, dy), k = d > 50 ? 50 / d : 1; dx *= k; dy *= k; joy.x = dx / 50; joy.y = dy / 50; $('joy').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; }
  const m = mira.get(ev.pointerId); if (m) { yaw -= (x - m[0]) * .0075; incl = clamp(incl + (y - m[1]) * .004, .12, .85); m[0] = x; m[1] = y; }
});
const arriba = ev => { mira.delete(ev.pointerId); if (ev.pointerId === fuego) { fuego = null; $('cast').classList.remove('on'); } if (ev.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joy').style.cssText = ''; $('joy').firstElementChild.style.transform = ''; } };
window.addEventListener('pointerup', arriba); window.addEventListener('pointercancel', arriba);
for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) escenario.addEventListener(n, e => { if (modo === 'juego' && !e.target.closest('#pause,#snd,#mapb')) e.preventDefault(); }, { passive: false });
window.addEventListener('keydown', e => { if (e.repeat) return; teclas[e.code] = true; if (modo === 'juego') { if (e.code === 'KeyM') { abreMapa(); return; } if (/Digit[123]/.test(e.code)) especial(+e.code[5] - 1); if (e.code === 'KeyE') usar(); if (/Space|Arrow/.test(e.code)) e.preventDefault(); } if (e.code === 'KeyP' || e.code === 'Escape') modo === 'juego' ? pausa() : modo === 'mapa' ? cierraMapa() : modo === 'pausa' && sigue(); else if (e.code === 'KeyM' && modo === 'mapa') cierraMapa(); });
window.addEventListener('keyup', e => teclas[e.code] = false); window.addEventListener('blur', soltar);
function usar() {
  const p = cerca; if (!p || modo !== 'juego' || jug.estado) return; const c = p.coste(); if (!p.hay() || E.pts < c) { son.no(); return; }
  E.pts -= c; son.compra(); p.usa(); chispas(p.x, H(p.x, p.z) + 2, p.z, p.color || 0x7dffd6, 20, 6);
}
const muestra = id => { for (const s of ['menu', 'pau', 'over', 'mapa', 'amigos', 'sala']) $(s).classList.toggle('on', s === id); };
function empieza() {
  audio(); if (!rol) duelo = false; reinicia(); if (rol === 'h') partida = Net.rid(6); entra(); completa();
  if (duelo) { const z = Z[pick(LIZAS)]; ponLiza([z.x, z.id === 'patio' ? -8 : z.z, DUELO.radio]); vFeed = 0; aparece(); empiezaDuelo(); }
}
function empiezaDuelo() { E.zona = 'x'; const z = ZONAS.reduce((a, b) => hypot(a.x - E.zc[0], a.z - E.zc[1]) < hypot(b.x - E.zc[0], b.z - E.zc[1]) ? a : b); aviso('Todos contra todos', z.n + '. Gana quien llegue a ' + DUELO.bajas + ' bajas'); son.ronda(); }
function entra() { muestra(); modo = 'juego'; $('hud').style.display = ''; $('again2').style.display = rol === 'c' ? 'none' : ''; $('salir').style.display = rol ? '' : 'none'; $('avp').style.display = rol ? '' : 'none'; despierta(); }
function completa() { try { const r = document.documentElement; if (matchMedia('(pointer:coarse)').matches && r.requestFullscreen) r.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')?.catch?.(() => {})).catch(() => {}); } catch {} }
function pausa() { if (modo !== 'juego') return; modo = 'pausa'; soltar(); pintaMisiones($('mis')); muestra('pau'); $('mis').parentNode.scrollTop = 0; $('mis').querySelector('.ahora')?.scrollIntoView({ block: 'nearest' }); !rol && ac && ac.suspend(); $('hud').style.visibility = 'hidden'; }
let vuelve = 'juego';
function abreMapa() { if (modo !== 'juego' && modo !== 'pausa') return; vuelve = modo; soltar(); modo = 'mapa'; $('hud').style.visibility = 'hidden'; muestra('mapa'); pintaMisiones($('mis2'), true); mapaGrande(); !rol && ac && ac.suspend(); }
function cierraMapa() { if (vuelve === 'pausa') { modo = 'pausa'; muestra('pau'); } else sigue(); }
$('mapb').onclick = $('verm').onclick = abreMapa; $('cierra').onclick = cierraMapa; $('mg').onclick = cierraMapa;
function sigue() { modo = 'juego'; muestra(); audio(); }
$('play').onclick = () => { rol = null; duelo = false; empieza(); }; $('again').onclick = $('again2').onclick = empieza; $('cont').onclick = sigue; $('pause').onclick = pausa;
$('snd').onclick = () => { mudo = !mudo; if (vol) vol.gain.value = mudo ? 0 : .5; $('sndw').setAttribute('d', mudo ? 'M17 9l5 6M22 9l-5 6' : 'M17 8q3 4 0 8'); };
document.addEventListener('visibilitychange', () => document.hidden && pausa());
let tAviso = 0; function aviso(a, b = '') { const t = $('toast'); t.firstElementChild.textContent = a; t.lastElementChild.textContent = b; t.style.opacity = 1; tAviso = 2.8; }

function medidas() {
  const w = window.innerWidth, h = window.innerHeight; rotado = h > w && matchMedia('(pointer:coarse)').matches;
  W = rotado ? h : w; HH = rotado ? w : h; escenario.style.width = W + 'px'; escenario.style.height = HH + 'px'; escenario.classList.toggle('rot', rotado);
  ren.setPixelRatio(escalaPx); ren.setSize(W, HH, false); cam.aspect = W / HH; cam.fov = cam.aspect < 1.2 ? 72 : 56; cam.updateProjectionMatrix(); mPart.uniforms.alto.value = HH * escalaPx / (2 * Math.tan(cam.fov * PI / 360));
}
window.addEventListener('resize', () => { medidas(); if (modo === 'mapa') mapaGrande(); }); window.addEventListener('orientationchange', () => setTimeout(medidas, 250));

/* mapa */
const mapa = $('map').getContext('2d'), fondo = document.createElement('canvas'); fondo.width = fondo.height = 424;
{ // 1 px por metro; se pinta a medio detalle y encima van los edificios
  const g = fondo.getContext('2d'), k = new T.Color(); for (let j = 0; j < 212; j++) for (let i = 0; i < 212; i++) { const x = (i - 106) * 2 + 1, z = (j - 106) * 2 + 1; if (dCosta(x, z) < 1) continue; colorSuelo(x, z, k); g.fillStyle = k.getStyle(); g.fillRect(i * 2, j * 2, 2, 2); }
  for (const t of solidos) { if (t.arbol || puertas.some(p => p.s === t)) continue; g.fillStyle = '#3b352f'; if (t.r) { g.beginPath(); g.arc(t.x + 212, t.z + 212, max(.6, t.r), 0, 7); g.fill(); } else g.fillRect(t.x - t.hx + 212, t.z - t.hz + 212, max(1, t.hx * 2), max(1, t.hz * 2)); }
}
let fondoG;
function mapaGrande() {
  const c = $('mg'), S = floor(min(HH - 24, W * .56)), k = 2, g = c.getContext('2d'); c.style.width = c.style.height = S + 'px'; c.width = c.height = S * k; const e = S * k / MUNDO, X = v => S * k / 2 + v * e, f = S * k / 380;
  if (!fondoG) { // una vez: relieve sombreado, árboles y edificios
    const n = 424; fondoG = document.createElement('canvas'); fondoG.width = fondoG.height = 1272; const h = document.createElement('canvas'); h.width = h.height = n; const q = h.getContext('2d'), im = q.createImageData(n, n), o = new T.Color();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i - n / 2, z = j - n / 2, d = dCosta(x, z), p = (j * n + i) * 4; if (d < -4) continue; colorSuelo(x, z, o); const l = d < 1 ? 1 : clamp(1 + (H(x + .7, z + .7) - H(x - .7, z - .7)) * -.55, .55, 1.4); o.getRGB(o, T.SRGBColorSpace); im.data[p] = o.r * 255 * l; im.data[p + 1] = o.g * 255 * l; im.data[p + 2] = o.b * 255 * l; im.data[p + 3] = 255 * smooth(-4, .5, d); }
    q.putImageData(im, 0, 0); const b = fondoG.getContext('2d'), s = 3, Y = v => 636 + v * s; b.drawImage(h, 0, 0, 1272, 1272);
    for (const t of solidos) { if (puertas.some(p => p.s === t)) continue; b.fillStyle = t.arbol ? (t.r > .6 ? '#8a8378' : '#2f4226') : t.t > 14 && t.r === 5.1 ? '#a63c2c' : '#4b443d'; b.beginPath(); if (t.r) b.arc(Y(t.x), Y(t.z), (t.arbol && t.r < .8 ? t.r * 2.6 : t.r) * s, 0, 7); else b.rect(Y(t.x - t.hx), Y(t.z - t.hz), t.hx * 2 * s, t.hz * 2 * s); b.fill(); }
  }
  g.drawImage(fondoG, 0, 0, S * k, S * k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const punto = (x, z, col, r) => { g.fillStyle = col; g.strokeStyle = '#1a0d28'; g.lineWidth = 2.5 * f; g.beginPath(); g.arc(X(x), X(z), r * f, 0, 7); g.fill(); g.stroke(); };
  const texto = (t, x, z, col = '#fff1dc', px = 12) => { g.font = `800 ${max(px * f, 9.5 * k)}px "Alegreya Sans",sans-serif`; g.strokeStyle = '#1a0d28'; g.lineWidth = 5 * f; g.strokeText(t, X(x), X(z)); g.fillStyle = col; g.fillText(t, X(x), X(z)); };
  for (const p of puestos) if (E.pvp ? p.arcon && p.hay() : p.g || (p.arcon && p.hay()) || p.arco) punto(p.x, p.z, '#' + _c.set(p.color).getHexString(), p.g ? 4.5 : 3.5);
  if (E.zc) { g.strokeStyle = '#ff5c7d'; g.lineWidth = 4 * f; g.beginPath(); g.arc(X(E.zc[0]), X(E.zc[1]), E.zc[2] * e, 0, 7); g.stroke(); }
  for (const e of enemigos) punto(e.x, e.z, '#e0263f', e.t.jefe ? 8 : 4);
  for (const p of puertas) if (!p.abierta) { punto(p.x, p.z, '#7dffd6', 6); texto(p.o.coste + '', p.x, p.z + (p.o.puerta === 'n' ? -12 : 12), '#7dffd6', 10); }
  for (const l of lentes) if (!l.cogida) { g.strokeStyle = '#fff3b0'; g.lineWidth = 3 * f; g.beginPath(); g.arc(X(l.x), X(l.z), 6 * f, 0, 7); g.stroke(); }
  for (const o of ZONAS) texto(o.n, o.x, o.id === 'faro' ? o.z + 6 : o.id === 'int' ? o.z : o.id === 'patio' ? o.z + 23 : o.z + o.hd + 8, '#fff1dc', 9.5);
  const m = actual(), q = m && m.pos(); if (q) { g.strokeStyle = '#ffcf3f'; g.lineWidth = 4 * f; g.beginPath(); g.arc(X(q.x), X(q.z), 14 * f, 0, 7); g.stroke(); g.setLineDash([7 * f, 6 * f]); g.beginPath(); g.moveTo(X(jug.x), X(jug.z)); g.lineTo(X(q.x), X(q.z)); g.stroke(); g.setLineDash([]); }
  for (const o of otros.values()) if (o.dentro && o.estado !== 2) { punto(o.x, o.z, o.estado ? '#ff3d6e' : COLORES[o.color][2], 8); texto(o.estado ? o.nombre + ' (caído)' : o.nombre, o.x, o.z - 7, COLORES[o.color][2]); }
  g.save(); g.translate(X(jug.x), X(jug.z)); g.rotate(-jug.rot + PI); g.scale(f, f); g.fillStyle = '#fff'; g.strokeStyle = '#1a0d28'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -12); g.lineTo(9, 9); g.lineTo(0, 4); g.lineTo(-9, 9); g.closePath(); g.stroke(); g.fill(); g.restore(); texto('Tú', jug.x, jug.z - 7, '#fff', 12);
}
function pintaMapa() {
  // vista cercana, centrada en ti: 65 m a cada lado
  const R = 65, s = 92 / R, px = v => 92 + (v - jug.x) * s, pz = v => 92 + (v - jug.z) * s; mapa.fillStyle = '#24485a'; mapa.fillRect(0, 0, 184, 184); mapa.drawImage(fondo, 92 - (jug.x + 212) * s, 92 - (jug.z + 212) * s, 424 * s, 424 * s);
  const punto = (x, z, c, r) => { if (hypot(x - jug.x, z - jug.z) > R + 4) return; mapa.fillStyle = c; mapa.beginPath(); mapa.arc(px(x), pz(z), r, 0, 7); mapa.fill(); };
  if (!E.pvp) { punto(0, -33, E.faro ? '#ffe9a8' : '#e0674f', 8); for (const p of puertas) if (!p.abierta) punto(p.x, p.z, '#7dffd6', 7); }
  for (const p of puestos) if (E.pvp ? p.arcon && p.hay() : p.g || p.arco || (p.arcon && p.hay())) punto(p.x, p.z, '#' + _c.set(p.color).getHexString(), 5);
  for (const e of enemigos) punto(e.x, e.z, '#e0263f', e.t.jefe ? 10 : 5);
  if (E.zc) { mapa.strokeStyle = '#ff5c7d'; mapa.lineWidth = 4; mapa.beginPath(); mapa.arc(px(E.zc[0]), pz(E.zc[1]), E.zc[2] * s, 0, 7); mapa.stroke(); }
  const q = !E.pvp && actual()?.pos(); if (q) { let dx = q.x - jug.x, dz = q.z - jug.z; const d = hypot(dx, dz); if (d > R - 9) { dx *= (R - 9) / d; dz *= (R - 9) / d; } mapa.strokeStyle = mapa.fillStyle = '#ffcf3f'; mapa.lineWidth = 5; mapa.beginPath(); mapa.arc(92 + dx * s, 92 + dz * s, 9 + sin(tiempo * 4) * 2, 0, 7); d > R - 9 ? mapa.fill() : mapa.stroke(); }
  for (const o of otros.values()) if (o.dentro && o.estado !== 2) punto(o.x, o.z, o.estado ? (floor(tiempo * 4) % 2 ? '#fff' : '#ff3d6e') : COLORES[o.color][2], o.estado ? 9 : 7);
  mapa.save(); mapa.translate(92, 92); mapa.rotate(-jug.rot + PI); mapa.fillStyle = '#fff'; mapa.strokeStyle = '#2b1b3d'; mapa.lineWidth = 3; mapa.beginPath(); mapa.moveTo(0, -11); mapa.lineTo(8, 8); mapa.lineTo(-8, 8); mapa.closePath(); mapa.stroke(); mapa.fill(); mapa.restore();
}

/* ---------- multijugador ----------
   Cada móvil mueve a su jugador y lanza sus hechizos sin esperar a nadie. El anfitrión lleva enemigos, rondas,
   puertas, lentes y premios, y manda una foto de la isla unas 12 veces por segundo. Lo que no puede perderse
   (daño recibido, puntos por bajas, reanimaciones) viaja como contador acumulado dentro de esa foto. */
const MAXJ = 5, TIPO = Object.keys(TIPOS), ARMA = Object.keys(ARMAS);
let red = null, sala = null, partida = '', yo = '', nombre = '', nFoto = 0, uFoto = -1, uHost = 0, uPartida = '', vistos = null, nTic = 0, cierre = null, llena = false;
const ls = { get(k) { try { return JSON.parse(localStorage.getItem('farallon-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('farallon-' + k, JSON.stringify(v)); } catch {} } };
const num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : 0, limpio = s => String(s || '').trim().slice(0, 12) || 'Aprendiz', r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
async function despierta() { try { if (!cierre || cierre.released) cierre = await navigator.wakeLock.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && modo !== 'menu') despierta(); if (!document.hidden && red && !red.up) red.kick(); });

function companero(id, nom, color) {
  const o = { id, t: BLANCO, r: .5, hielo: 0, mu: 0, fr: 0, por: '', nombre: limpio(nom), x: 0, y: 3, z: 9, tx: 0, tz: 9, rot: PI, tr: PI, anim: 0, mov: 0, estado: 0, vida: 1, arma: 'chispa', tira: false, obj: 0, cad: 0, fx: null, dentro: true, visto: performance.now(), gan: 0, baj: 0, dn: 0, nrev: 0, rev: 0, at: 0, gap: .1 };
  viste(o, color); o.br = nuevoBrillo(0xffe27a, 1.3); esc.add(o.br);
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; o.lz2 = c; o.nm = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true, fog: false })); o.nm.scale.set(3, .75, 1); esc.add(o.nm); rotulo(o); otros.set(id, o); return o;
}
function rotulo(o) { const g = o.lz2.getContext('2d'); g.clearRect(0, 0, 256, 64); g.font = '800 34px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = '#1a0d28'; const t = o.estado && !E.pvp ? '¡Ayuda, ' + o.nombre + '!' : o.nombre; g.strokeText(t, 128, 32, 250); g.fillStyle = o.estado ? '#ff6b8a' : COLORES[o.color][2]; g.fillText(t, 128, 32, 250); o.nm.material.map.needsUpdate = true; }
function quitaCompanero(o) { esc.remove(o.g, o.br, o.nm); otros.delete(o.id); }
/* movimiento continuo entre dos avisos de la red */
function meta(o, x, z, rot) { const t = performance.now(), g = o.at ? (t - o.at) / 1000 : .1; o.at = t; o.gap = clamp(lerp(o.gap || .1, g, .3), .05, .5); o.tx = x; o.tz = z; o.tr = rot; if (hypot(x - o.x, z - o.z) > 9) { o.x = x; o.z = z; } o.ux = (x - o.x) / (o.gap * 1.15); o.uz = (z - o.z) / (o.gap * 1.15); o.ut = o.gap * 1.15; }
function desliza(o, dt) { const k = min(dt, max(0, o.ut || 0)); o.ut = (o.ut || 0) - dt; o.x += (o.ux || 0) * k; o.z += (o.uz || 0) * k; o.rap = k ? hypot(o.ux, o.uz) : 0; o.rot += angDif(o.tr ?? o.rot, o.rot) * min(1, dt * 12); }

const orbe = o => { tira(o); if (rol === 'h') for (const p of otros.values()) if (p.dentro) red.send({ t: 'o', o: [o.x, o.y, o.z, o.vx, o.vy, o.vz, o.dano].map(r2) }, p.id); };
/* lo que hacen los demás: moverse, lanzar y caer */
function pasoEquipo(dt) {
  for (const o of otros.values()) {
    if (!o.dentro) continue; desliza(o, dt); o.y = H(o.x, o.z); o.mov = lerp(o.mov, min(1, o.rap / 5), min(1, dt * 10)); o.anim += o.mov * dt * 11; o.lz = o.tira;
    if (o.tira && !o.estado && (o.cad -= dt) < 0) { const a = ARMAS[o.arma], e = busca(o.obj), n = a.abanico || 1; o.cad = a.cad; const c = e ? centro(e) : { x: o.x + sin(o.rot) * 20, y: o.y + 1.8, z: o.z + cos(o.rot) * 20 }, d = hypot(c.x - o.x, c.z - o.z) || 1; for (let i = 0; i < n; i++) { const g = o.rot + (i - (n - 1) / 2) * .14; tira({ x: o.x + sin(g) * .8, y: o.y + 1.8, z: o.z + cos(g) * .8, vx: sin(g) * a.vel, vy: (c.y - o.y - 1.8) / d * a.vel, vz: cos(g) * a.vel, vel: a.vel, obj: a.abanico ? null : e, color: a.color, tam: a.tam, falso: true, de: o.id }); } }
  }
  if (E.pvp) return pasoDuelo(dt);
  if (jug.estado === 1 && (E.sangre -= dt) < 0) { jug.estado = 2; aviso('Fuera de combate', 'Vuelves al empezar la próxima ronda'); }
  if (rol !== 'h') return;
  const v = vivos(); for (const j of [jug, ...otros.values()]) { if (j.estado !== 1 || (j !== jug && !j.dentro)) { if (j !== jug) j.rev = 0; continue; } const ay = v.some(o => hypot(o.x - j.x, o.z - j.z) < 2.6), k = j === jug ? E : j; k.rev = clamp((k.rev || 0) + (ay ? dt / 3 : -dt / 2), 0, 1); if (k.rev >= 1) { k.rev = 0; if (j === jug) levanta(.5); else { j.nrev++; j.estado = 0; j.gracia = performance.now(); } } }
  if (!v.length) acaba();
}
function efecto(o, f) { // hechizo especial de un compañero
  if (!Array.isArray(f)) return; const s = ESPECIALES[f[1]]; if (!s) return;
  if (f[1] === 0) { son.hielo(); onda(o.x, o.z, s.radio, 0x9fe8ff, .5); chispas(o.x, o.y + 1, o.z, 0xbff2ff, 24, 10); }
  if (f[1] === 1) { const x = num(f[2], -250, 250), z = num(f[3], -250, 250), d = hypot(x - o.x, z - o.z), t = max(.3, d / 21); tira({ x: o.x, y: o.y + 1.8, z: o.z, vx: (x - o.x) / t, vz: (z - o.z) / t, vy: (H(x, z) + .4 - o.y - 1.8) / t + 9 * t, grav: 18, color: 0xff6a2b, tam: 1.3, explota: s.radio, vida: 4, falso: true, de: o.id }); }
  if (f[1] === 2) { son.rayo(); let a = { x: o.x, y: o.y + 1.8, z: o.z }; for (const id of f.slice(2, 10)) { const e = busca(id); if (e) { const c = centro(e); rayo(a, c); a = c; } } }
}
const miEstado = () => ({ t: 'y', p: uPartida, nm: nombre, x: r1(jug.x), z: r1(jug.z), r: r2(jug.rot), ti: jug.tira ? 1 : 0, a: ARMA.indexOf(E.arma), v: r2(E.vida / E.vidaMax), s: jug.estado, o: jug.obj || 0, fx: fxYo, d: puertas.reduce((m, p, i) => m | (p.abierta ? 1 << i : 0), 0), fa: E.faro ? 1 : 0, nr: vistos ? vistos.nrev : 0, mu: [E.muertes, E.mpor] });
function aplica(o, d) { // datos de movimiento de un compañero
  meta(o, num(d.x, -250, 250), num(d.z, -250, 250), num(d.r, -99, 99)); o.tira = !!d.ti; o.arma = ARMA[d.a] || 'chispa'; o.vida = num(d.v, 0, 1); o.obj = d.o;
  const s = num(d.s, 0, 2) | 0; if (s !== o.estado) { o.estado = s; rotulo(o); if (s === 1 && modo !== 'menu' && !E.pvp) aviso(o.nombre + ' ha caído', 'Quédate a su lado para levantarle'); }
  if (Array.isArray(d.fx)) { if (o.fx !== null && d.fx[0] !== o.fx) efecto(o, d.fx); o.fx = d.fx[0]; o.fxo = d.fx; }
}

/* anfitrión */
function recibeH(d, de) {
  if (!d || typeof d !== 'object' || typeof de !== 'string') return; let o = otros.get(de);
  if (d.t === 'adios') { if (o) { o.dentro = false; pintaSala(); } return; }
  if (d.t === 'y') {
    if (!o || !o.dentro) { const n = [...otros.values()].filter(q => q.dentro); if (n.length >= MAXJ - 1) return red.send({ t: 'lleno' }, de); if (!o) { for (const q of [...otros.values()]) if (!q.dentro && otros.size >= MAXJ - 1) quitaCompanero(q); o = companero(de, d.nm, [1, 2, 3, 4].find(c => ![...otros.values()].some(q => q.color === c)) || 1); } o.dentro = true; if (activo()) aviso('', o.nombre + ' entra en la isla'); pintaSala(); }
    o.visto = performance.now(); if (limpio(d.nm) !== o.nombre) { o.nombre = limpio(d.nm); rotulo(o); pintaSala(); }
    if (d.p !== partida) return; // aún está en otra partida
    if (E.pvp && Array.isArray(d.mu)) { const m = num(d.mu[0], 0, 9999); if (m > o.mu && activo()) cuentaBaja(d.mu[1] === de ? '' : d.mu[1], de); o.mu = m; if (modo === 'fin') return; }
    if (d.nr < o.nrev) d = { ...d, s: 0 }; // recién levantado: todavía no lo sabe
    aplica(o, d); if (!activo() || E.pvp) return;
    puertas.forEach((p, i) => { if (d.d >> i & 1 && !p.abierta) { abre(p, true); son.compra(); aviso(p.o.n, o.nombre + ' ha abierto la puerta'); } }); if (d.fa && !E.faro && E.lentes === 3) enciende();
  } else if (d.t === 'h' && o && E.pvp && d.p === partida && activo() && Array.isArray(d.h)) { for (const h of d.h.slice(0, 40)) hiereRival(h[0], num(h[1], 0, DUELO.tope), h[2] ? 1 : 0, de);
  } else if (d.t === 'g' && !E.pvp && o && d.p === partida && activo() && Array.isArray(d.h)) for (const h of d.h.slice(0, 60)) { const e = enemigos.find(e => e.id === h[0]); if (!e) continue; const hi = num(h[2], 0, 4); if (hi > 0) e.hielo = max(e.hielo, hi); if (h[3] || h[4]) { e.kx = num(h[3], -15, 15); e.kz = num(h[4], -15, 15); } golpea(e, num(h[1], 0, 9000), true, de); }
}
const foto = () => ({ t: 's', n: ++nFoto, p: partida, f: modo === 'fin' ? 1 : 0, r: E.ronda, nj: E.nj, q: E.cola.length + enemigos.length, d: puertas.reduce((m, p, i) => m | (p.abierta ? 1 << i : 0), 0), l: lentes.reduce((m, p, i) => m | (p.cogida ? 1 << i : 0), 0), fa: E.faro ? 1 : 0, hz: r2(haz.rotation.y), m: E.pvp ? [Math.ceil(E.queda), E.zc, E.feed] : 0, b: [r1(E.buf.doble), r1(E.buf.certero)], pr: E.prem, je: E.jefes,
  pm: premios.map(p => [p.id, p.k, r1(p.x), r1(p.z), r1(p.t)]), e: enemigos.map(e => [e.id, TIPO.indexOf(e.tipo), r1(e.x), r1(e.z), r2(e.rot), Math.ceil(e.vida), (e.nace > 0 ? 1 : 0) | (e.atq > 0 ? 2 : 0) | (e.slam > 0 ? 4 : 0) | (e.hielo > 0 ? 8 : 0)]),
  j: [['host', nombre, 0, { ...miEstado(), t: 0, p: 0, nm: 0 }, 0, E.bajas, 0, 0, r2(E.rev)], ...[...otros.values()].filter(o => o.dentro).map(o => [o.id, o.nombre, o.color, { x: r1(o.x), z: r1(o.z), r: r2(o.rot), ti: o.tira ? 1 : 0, a: ARMA.indexOf(o.arma), v: o.vida, s: o.estado, o: o.obj, fx: o.fxo }, o.gan, o.baj, o.dn, o.nrev, r2(o.rev), o.fr, o.por])] });

/* invitado */
function recibeC(d) {
  if (!d || typeof d !== 'object') return; uHost = performance.now();
  if (d.t === 'lleno') { llena = true; pintaSala(); return; } llena = false;
  if (d.t === 'sala') { duelo = !!d.m; equipo(d.j); const m = d.j.find(j => j[0] === yo); if (m && COLORES[m[2]] && jug.color !== m[2]) viste(jug, m[2]); if (modo !== 'menu' && d.p !== uPartida) { modo = 'menu'; muestra('sala'); } pintaSala(); return; }
  if (d.t === 'o' && activo() && Array.isArray(d.o)) { const [x, y, z, vx, vy, vz, dano] = d.o.map(v => num(v, -250, 250)); tira({ x, y, z, vx, vy, vz, dano, enemigo: true, color: 0x7dffd6, tam: .7, vida: 3 }); return; }
  if (d.t !== 's') return;
  const nueva = d.p !== uPartida; if (!nueva && d.n <= uFoto) return; if (nueva && d.f) return; uFoto = d.n;
  const mio = d.j.find(j => j[0] === yo); if (!mio) return;
  if (nueva) { // empieza una partida o entro a mitad
    uPartida = d.p; duelo = !!d.m; if (jug.color !== mio[2]) viste(jug, mio[2]); reinicia(); E.ronda = d.r; E.nivel = d.je; if (d.r > 1) E.pts += (d.r - 1) * 400; vistos = { gan: mio[4], baj: mio[5], dn: mio[6], nrev: mio[7], je: d.je, pr: d.pr[0], fr: mio[9] };
    if (duelo) { ponLiza(d.m[1]); vFeed = d.m[2][0]; aparece(); entra(); empiezaDuelo(); } else {
    const g = ls.get('yo'); if (g && g.p === d.p) { Object.assign(E, g.E); Object.assign(vistos, g.v); E.vida = E.vidaMax; }
    puertas.forEach((p, i) => d.d >> i & 1 && abre(p, true)); lentes.forEach((l, i) => { if (d.l >> i & 1) { l.cogida = true; l.g.visible = false; E.lentes++; } }); if (d.fa) { E.faro = true; haz.visible = true; } E.rector = d.je > 0; entra(); if (d.r) aviso('Ronda ' + d.r, 'Te unes a la partida'); }
  }
  equipo(d.j); if (modo === 'fin') return;
  if (E.pvp) { E.queda = d.m[0]; E.feed = d.m[2]; cuentaFeed(); E.bajas = mio[5]; if (mio[6] > vistos.dn) { const q = mio[6] - vistos.dn, f = mio[9] - vistos.fr; vistos.dn = mio[6]; vistos.fr = mio[9]; golpeado(q, f > 0, mio[10]); } if (d.f) acaba(); return; }
  E.nj = d.nj; if (d.r > E.ronda) { E.ronda = d.r; avisaRonda(d.r); }
  puertas.forEach((p, i) => { if (d.d >> i & 1 && !p.abierta) { abre(p, true); son.compra(); aviso(p.o.n, 'Un compañero ha abierto la puerta'); } });
  lentes.forEach((l, i) => { if (d.l >> i & 1 && !l.cogida) cogeLente(l); }); if (d.fa && !E.faro) enciende(); if (E.faro) haz.rotation.y += angDif(d.hz, haz.rotation.y) * .3;
  E.buf.doble = d.b[0]; E.buf.certero = d.b[1]; if (d.pr[0] > vistos.pr) { vistos.pr = d.pr[0]; if (PREMIOS[d.pr[1]]) premio(d.pr[1]); } if (d.je > vistos.je) { vistos.je = d.je; hundeRector(); }
  if (mio[4] > vistos.gan) { gana(mio[4] - vistos.gan); vistos.gan = mio[4]; } E.bajas = mio[5]; E.rev = mio[8];
  if (mio[7] > vistos.nrev) { vistos.nrev = mio[7]; if (jug.estado) levanta(.5); } if (mio[6] > vistos.dn) { const q = mio[6] - vistos.dn; vistos.dn = mio[6]; hiere(q); }
  const ids = new Set(); for (const [id, t, x, z, rot, vida, f] of d.e) {
    ids.add(id); let e = enemigos.find(e => e.id === id); if (!e) { if (!TIPO[t]) continue; e = crea(TIPO[t], x, z); e.id = id; e.rot = rot; e.nace = f & 1 ? 1 : 0; if (f & 1) chispas(x, H(x, z) + .3, z, 0x59d3cf, 8, 4); }
    meta(e, x, z, rot); e.vida = vida; if (f & 2 && !(e.atq > 0)) e.atq = .42; if (f & 8) e.hielo = max(e.hielo, .4); else e.hielo = 0;
    if (f & 4 && !e.sl) { e.slam = 1.1; onda(x, z, 7.5, 0xff3d6e, 1.1, true); tono(80, 200, 1, 'sawtooth', .12); } if (!(f & 4) && e.sl) { son.boom(); chispas(x, e.y + .4, z, 0xff7d5c, 40, 11); } e.sl = f & 4;
  }
  for (const e of [...enemigos]) if (!ids.has(e.id)) { son.muere(); chispas(e.x, e.y + e.t.alto, e.z, e.hielo > 0 ? 0xbff2ff : 0x9be8b0, 14, 7); if (tiempo - (e.mio ?? -9) < .8) globo('+' + e.t.pts * (E.buf.doble > 0 ? 2 : 1), e.x, e.y + e.t.alto + 1, e.z); quita(e); }
  E.cola = new Array(max(0, d.q - d.e.length));
  for (const [id, k, x, z, t] of d.pm) { const p = premios.find(p => p.id === id); if (p) p.t = t; else if (PREMIOS[k]) suelta(x, z, k, id); } for (const p of [...premios]) if (!d.pm.some(q => q[0] === p.id)) { esc.remove(p.g); premios.splice(premios.indexOf(p), 1); }
  if (d.f) acaba();
}
function equipo(l) { if (!Array.isArray(l)) return; const v = new Set(); for (const j of l.slice(0, MAXJ)) { if (j[0] === yo) continue; v.add(j[0]); let o = otros.get(j[0]); if (!o) o = companero(j[0], j[1], num(j[2], 0, COLORES.length - 1) | 0); if (j[3]) aplica(o, j[3]); o.baj = num(j[5], 0, 1e6); o.rev = num(j[8], 0, 1); } for (const o of [...otros.values()]) if (!v.has(o.id)) quitaCompanero(o); }

/* latido: el directo va a 12 por segundo; por el buzón, a 4 */
function tic() {
  if (!red) return; nTic++; const t = performance.now(), lento = nTic % 3 === 0;
  if (rol === 'h') {
    for (const o of otros.values()) if (o.dentro && t - o.visto > 8000) { o.dentro = false; red.drop(o.id); if (activo()) aviso('', o.nombre + ' se ha desconectado'); pintaSala(); }
    const enSala = modo === 'menu'; if (enSala && nTic % 12) return; const m = enSala ? { t: 'sala', p: partida, m: duelo ? 1 : 0, j: [['host', nombre, 0], ...[...otros.values()].filter(o => o.dentro).map(o => [o.id, o.nombre, o.color])] } : foto();
    for (const o of otros.values()) if (o.dentro && (enSala || red.isOpen(o.id) || lento)) red.send(m, o.id, true);
  } else {
    const dir = red.isOpen('host'); if (!activo() ? nTic % 12 === 0 : dir || lento) red.send(miEstado(), undefined, true);
    if (golpes.length && (dir || nTic % 2 === 0)) red.send({ t: 'h', p: uPartida, h: golpes.splice(0, 40) });
    if (pega.length && (dir || nTic % 2 === 0)) { red.send({ t: 'g', p: uPartida, h: pega.splice(0, 60) }); }
    if (activo() && !E.pvp && nTic % 24 === 0) ls.set('yo', { p: uPartida, E: { arc: E.arc, pts: E.pts, arma: E.arma, esp: E.esp, nivel: E.nivel, yunque: E.yunque, mej: E.mej, vidaMax: E.vidaMax }, v: { gan: vistos.gan, je: vistos.je } });
  }
  if (nTic % 12 === 0) pintaRed();
}
const pierde = () => rol === 'c' && performance.now() - uHost > 5000;
function pintaRed() { const t = rol === 'c' && pierde() ? (uHost ? 'Esperando al móvil que lleva la partida…' : 'Buscando la sala…') : !red.up && ![...otros.keys()].some(p => red.isOpen(p)) ? 'Sin conexión. Revisa los datos o la wifi.' : ''; $('red').textContent = modo === 'menu' ? '' : t; $('red2').textContent = t; }
function pintaSala() {
  if (!rol) return; const l = [...(rol === 'h' ? [[nombre + ' (tú, llevas la partida)', 0]] : [[nombre + ' (tú)', jug.color]]), ...[...otros.values()].filter(o => o.dentro).map(o => [o.nombre, o.color])];
  $('gente').replaceChildren(...l.map(([n, c]) => { const li = el('li', '', n); li.style.borderColor = COLORES[c][2]; return li; }));
  $('mA').classList.toggle('si', !duelo); $('mB').classList.toggle('si', duelo); $('modos').style.display = rol === 'h' ? '' : 'none'; $('mt').textContent = rol === 'c' && uHost ? (duelo ? 'Modo: todos contra todos' : 'Modo: juntos contra los ahogados') : '';
  $('estado').textContent = llena ? 'La sala está llena: caben 5 jugadores.' : rol === 'c' ? (uHost ? 'Estás dentro. Empieza cuando pulse quien creó la sala.' : 'Conectando con la sala…') : l.length < 2 ? 'Que escaneen el QR con la cámara o abran el enlace.' : l.length < MAXJ ? 'Podéis empezar. Los que falten pueden entrar después.' : 'Estáis los cinco.';
}
function pintaEquipo() {
  const l = [...otros.values()].filter(o => o.dentro); pon('eq', E.pvp + l.map(o => o.nombre + Math.round(o.vida * 20) + o.estado + (E.pvp ? o.baj : '')).join(), () => $('equipo').replaceChildren(...l.map(o => { const d = el('div', o.estado ? 'mal' : ''), b = el('i'), k = el('i'); d.append(el('span', '', E.pvp ? o.baj + ' ' + o.nombre : o.nombre), b); b.append(k); k.style.cssText = `width:${o.estado ? 0 : o.vida * 100}%;background:${COLORES[o.color][2]}`; return d; })));
  const c = !E.pvp && !jug.estado && l.find(o => o.estado === 1 && hypot(o.x - jug.x, o.z - jug.z) < 2.8); pon('ay', E.pvp ? (jug.estado ? 'Vuelves en ' + Math.ceil(max(0, E.sangre)) : '') : jug.estado === 1 ? 'Caído: ' + Math.ceil(max(0, E.sangre)) + ' s' + (E.rev > 0 ? '. Te levantan ' + Math.round(E.rev * 100) + ' %' : '') : jug.estado === 2 ? 'Vuelves en la próxima ronda' : c ? 'Levantando a ' + c.nombre + ' ' + Math.round(c.rev * 100) + ' %' : '', v => { $('ayuda').textContent = v; $('ayuda').style.display = v ? 'block' : 'none'; });
}
const enlace = () => location.origin + location.pathname + location.search + '#' + sala.id + '.' + sala.key;
function pintaQR() { const q = qrcode(0, 'M'); q.addData(enlace()); q.make(); const c = q.getModuleCount(); let d = ''; for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; $('qr').innerHTML = `<svg viewBox="-3 -3 ${c + 6} ${c + 6}" shape-rendering="crispEdges" role="img" aria-label="QR para entrar"><rect x="-3" y="-3" width="${c + 6}" height="${c + 6}" fill="#fff"/><path d="${d}" fill="#1a0d28"/></svg>`; }
const posible = () => window.isSecureContext && window.crypto?.subtle && !/claude/.test(location.hostname) && location.origin !== 'null';
async function conecta(r, datos) {
  audio(); nombre = limpio($('nom').value); ls.set('nombre', nombre); despierta(); rol = r; sala = datos;
  if (r === 'h') { ls.set('sala', { ...datos, t: Date.now() }); pintaQR(); } $('sala').classList.toggle('inv', r === 'c'); $('ini').style.display = r === 'h' ? '' : 'none'; pintaSala(); muestra('sala');
  try { red = await Net.connect({ room: datos.id, key: datos.key, role: r, me: r === 'h' ? 'host' : yo, onmsg: r === 'h' ? recibeH : recibeC, onstate: () => { if (red) pintaRed(); } }); } catch { $('estado').textContent = 'El enlace no es válido. Pide otro a quien creó la sala.'; return; }
  setInterval(tic, 80);
}
function iniciaRed() {
  yo = ls.get('pid') || Net.rid(9); ls.set('pid', yo); $('nom').value = ls.get('nombre') || '';
  const m = location.hash.match(/^#([\w-]{16})\.([\w-]{22})$/), invitado = m && posible();
  $('amigo').onclick = () => { muestra('amigos'); $('crear').style.display = posible() ? '' : 'none'; $('nored').style.display = posible() ? 'none' : ''; };
  $('volver').onclick = () => muestra('menu');
  if (invitado) { $('at').textContent = 'Te han invitado'; $('ap').textContent = 'Pon tu nombre y entra. Jugáis todos en la misma isla.'; $('crear').textContent = 'Entrar en la sala'; muestra('amigos'); }
  $('crear').onclick = () => { if (invitado) { completa(); return conecta('c', { id: m[1], key: m[2] }); } const g = ls.get('sala'); conecta('h', g && Date.now() - g.t < 216e5 ? { id: g.id, key: g.key } : { id: Net.rid(12), key: Net.rid(16) }); };
  $('mA').onclick = () => { duelo = false; pintaSala(); }; $('mB').onclick = () => { duelo = true; pintaSala(); };
  $('ini').onclick = () => { if (duelo && ![...otros.values()].some(o => o.dentro)) { $('estado').textContent = 'Para el todos contra todos hace falta al menos otro jugador.'; return; } empieza(); }; $('salir').onclick = $('salir2').onclick = () => { if (rol === 'c' && red) red.send({ t: 'adios' }); setTimeout(() => location.replace(location.pathname + location.search), 150); };
  $('comp').onclick = async () => { const u = enlace(); try { if (navigator.share) await navigator.share({ title: 'Farallón', text: 'Entra en mi partida', url: u }); else { await navigator.clipboard.writeText(u); $('comp').textContent = 'Enlace copiado'; } } catch {} };
  window.addEventListener('beforeunload', e => { if (rol === 'h' && activo() && [...otros.values()].some(o => o.dentro)) e.preventDefault(); });
}

/* ---------- bucle ---------- */
let tCampo = 0;
function paso(dt) {
  tiempo += dt; E.cad -= dt; E.inv -= dt; E.lanza -= dt; E.sinDano += dt; for (let i = 0; i < 3; i++) E.cd[i] = max(0, E.cd[i] - dt); for (const k in E.buf) E.buf[k] = max(0, E.buf[k] - dt);
  if (E.sinDano > (E.mej.miel ? 2 : 4) && !jug.estado) E.vida = min(E.vidaMax, E.vida + dt * E.vidaMax * (E.mej.miel ? .4 : .22)); E.lento -= dt;
  // jugador
  let mx = joy.x + (teclas.KeyD || teclas.ArrowRight ? 1 : 0) - (teclas.KeyA || teclas.ArrowLeft ? 1 : 0), my = joy.y + (teclas.KeyS || teclas.ArrowDown ? 1 : 0) - (teclas.KeyW || teclas.ArrowUp ? 1 : 0), l = hypot(mx, my); if (jug.estado || modo !== 'juego') l = 0;
  if (l < .12) l = 0; else { if (l > 1) { mx /= l; my /= l; l = 1; } if (!mira.size || fuego !== null) yaw -= mx * 1.25 * dt; const v = AJUSTES.velocidad * (E.mej.liebre ? 1.3 : 1) * (E.lento > 0 ? .4 : 1), dx = cos(yaw) * mx + sin(yaw) * my, dz = -sin(yaw) * mx + cos(yaw) * my; jug.x += dx * v * dt; jug.z += dz * v * dt; if (E.lanza <= 0) jug.rot += angDif(atan2(dx, dz), jug.rot) * min(1, dt * 14); }
  choca(jug, .5); jug.y = H(jug.x, jug.z); E.anim += l * dt * 11; E.mov = l;
  jug.tira = !jug.estado && modo === 'juego' && (fuego !== null || !!teclas.Space); if (jug.tira) dispara();
  if (rol) pasoEquipo(dt);
  if ((tCampo -= dt) < 0) { tCampo = .3; campo(); const z = ZONAS.find(o => dRect(o, jug.x, jug.z) < 1); if (z && z.n !== E.zona) { if (E.zona && tAviso <= 0) aviso('', z.n); E.zona = z.n; } }
  // rondas
  if (rol === 'c' || E.pvp) {} else if (!E.cola.length && !enemigos.length) { if ((E.pausa -= dt) < 0) { ronda(); E.pausa = AJUSTES.descanso; } }
  else if (E.cola.length && enemigos.length < min(AJUSTES.maxVivos + 3 * (E.nj - 1), 4 + 3 * E.nj + E.ronda * 1.6) && (E.tn -= dt) < 0) { if (nacer(E.cola[0])) E.cola.shift(); E.tn = max(.28, 1.5 - E.ronda * .1); }
  // enemigos
  for (let i = enemigos.length - 1; i >= 0; i--) {
    const e = enemigos[i]; if (!e) continue; e.flash -= dt; e.haz -= dt;
    if (rol === 'c') { e.nace = max(0, e.nace - dt * 1.3); e.atq -= dt; e.slam -= dt; e.hielo -= dt; desliza(e, dt); e.fase += dt * (e.rap || 0) * 3; e.y = H(e.x, e.z); continue; }
    if (e.nace > 0) { e.nace -= dt * 1.3; } else if ((e.hielo -= dt) <= 0) {
      const J = cercano(e), dx = J.x - e.x, dz = J.z - e.z, d = hypot(dx, dz), al = 1.15 + e.r; if (d > 75) { const s = sitio(); if (s) { [e.x, e.z] = s; e.nace = 1; } continue; } e.cd -= dt; let anda = true, vx = dx / (d || 1), vz = dz / (d || 1);
      if (e.t.dispara && d < 17 && d > 4) { if (e.cd < 0 && vista(centro(e), { x: J.x, y: J.y + 1.4, z: J.z })) { e.cd = 2.8; const v = 11; orbe({ x: e.x, y: e.y + 2.3, z: e.z, vx: vx * v, vy: (J.y + 1.2 - e.y - 2.3) / d * v, vz: vz * v, enemigo: true, dano: e.t.dano, color: 0x7dffd6, tam: .7, vida: 3 }); tono(420, 700, .2, 'sine', .08); } if (d < 11) anda = e.cd < 1.8 && d > 8; }
      if (e.t.jefe) { if (e.slam > 0) { anda = false; if ((e.slam -= dt) <= 0) { son.boom(); chispas(e.x, e.y + .4, e.z, 0xff7d5c, 40, 11); for (const j of vivos()) if (hypot(j.x - e.x, j.z - e.z) < 7.5) danar(j, e.t.dano); e.cd = 4.5; } } else if (e.cd < 0 && d < 7) { e.slam = 1.1; onda(e.x, e.z, 7.5, 0xff3d6e, 1.1, true); tono(80, 200, 1, 'sawtooth', .12); } }
      else if (e.atq > 0) { anda = false; if ((e.atq -= dt) <= 0) { if (d < al + .7) danar(J, e.t.dano); e.cd = .9; } }
      else if (d < al) { anda = false; if (e.cd < 0) e.atq = .42; }
      if (anda) { if (!e.t.vuela && d > 2.5) { const r = rumbo(e, J); vx = r.x; vz = r.z; } e.sx = lerp(e.sx || 0, vx, min(1, dt * 7)); e.sz = lerp(e.sz || 0, vz, min(1, dt * 7)); e.x += e.sx * e.vel * dt; e.z += e.sz * e.vel * dt; e.fase += dt * e.vel * 3; }
      e.rot += angDif(anda ? atan2(e.sx, e.sz) : atan2(dx, dz), e.rot) * min(1, dt * 9);
    }
    e.x += e.kx * dt; e.z += e.kz * dt; e.kx *= 1 - min(1, dt * 5); e.kz *= 1 - min(1, dt * 5);
    for (const o of enemigos) if (o !== e) { const dx = e.x - o.x, dz = e.z - o.z, m = e.r + o.r, q = dx * dx + dz * dz; if (q < m * m && q > 1e-5) { const d = sqrt(q), k = (m - d) / d * .25; e.x += dx * k; e.z += dz * k; } }
    if (!e.t.vuela) choca(e, e.r * .8); e.y = H(e.x, e.z);
    if (E.faro && e.haz < 0 && abs(angDif(haz.rotation.y, atan2(e.x, e.z + 33))) < .09) { e.haz = 1; chispas(e.x, e.y + 1.5, e.z, 0xffe9a8, 10, 7); golpea(e, e.t.jefe ? 250 : e.max * .7, true, 'faro'); }
  }
  // proyectiles
  for (let i = tiros.length - 1; i >= 0; i--) {
    const t = tiros[i], p = t.g.position; t.vida -= dt; let fin = t.vida < 0;
    if (t.obj && t.obj.vida > 0) { const c = centro(t.obj), dx = c.x - p.x, dy = c.y - p.y, dz = c.z - p.z, d = hypot(dx, dy, dz) || 1, k = min(1, dt * (E.pvp ? 2.4 : 9)); t.vx = lerp(t.vx, dx / d * t.vel, k); t.vy = lerp(t.vy, dy / d * t.vel, k); t.vz = lerp(t.vz, dz / d * t.vel, k); }
    t.vy -= t.grav * dt; p.x += t.vx * dt; p.y += t.vy * dt; p.z += t.vz * dt;
    if (rnd() < .45) { chispas(p.x, p.y, p.z, t.color, 1, 1); }
    if (t.enemigo) { if (!jug.estado && hypot(p.x - jug.x, p.y - jug.y - 1.2, p.z - jug.z) < .95) { hiere(t.dano); fin = true; } }
    else for (const e of E.pvp && t.falso ? [jug, ...dianas()] : dianas()) { if (e.vida <= 0 || e.nace > .6 || e.estado || e.id && e.id === t.de || t.dados?.has(e)) continue; const c = centro(e); if (hypot(p.x - c.x, p.z - c.z) < e.r + .45 && abs(p.y - c.y) < e.t.alto + .5) { if (t.explota) { fin = true; break; } if (!t.falso) golpea(e, t.dano); chispas(p.x, p.y, p.z, t.color, 5, 4); if (t.pierce-- > 0) { (t.dados ||= new Set()).add(e); t.obj = null; } else fin = true; break; } }
    if (!fin && (p.y < H(p.x, p.z) || dentro(p.x, p.y, p.z))) fin = true;
    if (fin) { if (t.explota) explota(t); quitaTiro(i); }
  }
  // premios y lentes
  for (let i = premios.length - 1; i >= 0; i--) { const p = premios[i]; p.t -= dt; p.m.rotation.y += dt * 3; p.g.visible = p.t > 5 || floor(p.t * 6) % 2 === 0; const c = rol !== 'c' && vivos().some(j => hypot(p.x - j.x, p.z - j.z) < 1.7); if (c || p.t < 0) { esc.remove(p.g); premios.splice(i, 1); if (c) premio(p.k); } }
  for (const a of lentes) { a.g.rotation.y += dt * 2; if (rol !== 'c' && !E.pvp && !a.cogida && vivos().some(j => hypot(a.x - j.x, a.z - j.z) < 1.8)) cogeLente(a); }
  cerca = null; let q = 9; if (!jug.estado) for (const p of puestos) { if ((p.oculto && p.oculto()) || (E.pvp && !p.arcon)) continue; const d = hypot(p.x - jug.x, p.z - jug.z); if (d < p.rad && d < q) { q = d; cerca = p; } }
}
const cache = {}; const pon = (id, v, f) => { if (cache[id] !== v) { cache[id] = v; f(v); } };
let tMapa = 0; const _v = new T.Vector3();
const foco = () => jug.estado === 2 ? vivos()[0] || jug : jug;
function pose(j, tumbado) {
  const g = j.g, s = sin(j.anim) * .8 * j.mov; g.position.set(j.x, j.y + abs(sin(j.anim)) * .09 + (tumbado ? .25 : 0), j.z); g.rotation.y = j.rot; g.rotation.x = lerp(g.rotation.x, tumbado ? -PI / 2 : 0, .12);
  j.p1.rotation.x = s; j.p2.rotation.x = -s; j.cuerpo.rotation.x = j.mov * .1; j.brazo.rotation.x = lerp(j.brazo.rotation.x, j.lz ? .7 : s * .12, .35); j.brazo2.rotation.x = s * .8; j.giro = clamp(j.brazo.rotation.x / .7, 0, 1);
}
let sx0 = 1e9, sz0 = 1e9, tVer = 0;
function entorno(dt) { // sombras alrededor de ti, tejado escondido si estás dentro y vegetación lejana fuera
  const f = modo === 'menu' ? { x: 0, z: -20 } : foco(); aspas.rotation.z += dt * .5;
  for (const t of techos) { const v = !(modo !== 'menu' && abs(f.x - t.x) < t.hw + .3 && abs(f.z - t.z) < t.hd + .3); if (t.m.visible !== v) { t.m.visible = v; ren.shadowMap.needsUpdate = true; } }
  if (hypot(f.x - sx0, f.z - sz0) > 16) { sx0 = f.x; sz0 = f.z; sol.target.position.set(sx0, 0, sz0); sol.position.set(sx0, 0, sz0).addScaledVector(dirSol, 150); sol.target.updateMatrixWorld(); ren.shadowMap.needsUpdate = true; }
  if ((tVer -= dt) < 0) { tVer = .25; for (const v of verdes) v.im.visible = v.c.center.distanceTo(cam.position) - v.c.radius < v.d; }
}
function dibuja(dt) {
  entorno(dt);
  // jugador
  Object.assign(jug, { anim: E.anim, mov: E.mov || 0, lz: E.lanza > 0 }); pose(jug, modo === 'fin' || jug.estado === 1); jug.g.visible = jug.estado !== 2 && !(E.inv > 0 && floor(tiempo * 14) % 2); punta.visible = !jug.estado;
  for (const o of otros.values()) { o.g.visible = o.nm.visible = o.br.visible = o.dentro && o.estado !== 2; if (!o.g.visible) continue; pose(o, o.estado === 1); o.nm.position.set(o.x, o.y + (o.estado ? 1.9 : 3.4), o.z); o.br.visible = !o.estado; o.br.position.set(o.x + sin(o.rot) * .8 + cos(o.rot) * .34, o.y + 2.9, o.z + cos(o.rot) * .8 - sin(o.rot) * .34); }
  punta.position.set(jug.x + sin(jug.rot) * lerp(.62, 1.5, jug.giro || 0) + cos(jug.rot) * .34, jug.y + lerp(3, 2.45, jug.giro || 0), jug.z + cos(jug.rot) * lerp(.62, 1.5, jug.giro || 0) - sin(jug.rot) * .34); punta.material.color.set(ARMAS[E.arma].color); punta.scale.setScalar(E.lanza > 0 ? 2.1 : 1.2 + sin(tiempo * 4) * .15);
  luz.position.copy(punta.position); luz.intensity = E.lanza > 0 ? 14 : 6;
  // enemigos
  let ns = 0; const sombra = (x, z, r) => { if (ns > 88) return; const a = atan2(-dirSol.x, -dirSol.z); somb.setMatrixAt(ns++, _m.compose(_p.set(x, H(x, z) + .06, z), _q.identity(), _s.set(r, 1, r))); const X = x + sin(a) * r * 1.5, Z = z + cos(a) * r * 1.5; somb.setMatrixAt(ns++, _m.compose(_p.set(X, max(H(X, Z), H(x, z)) + .07, Z), _q.setFromEuler(_e.set(0, a, 0)), _s.set(r * .85, 1, r * 2.1))); };
  for (const j of vivos()) sombra(j.x, j.z, .75);
  for (const e of enemigos) {
    const f = e.fase, sw = sin(f) * .6, sube = e.nace > 0 ? -e.nace * (e.t.jefe ? 6 : 2.5) : 0; let y = e.y + sube;
    if (e.t.vuela) { const J = cercano(e), d = hypot(e.x - J.x, e.z - J.z); e.vy = lerp(e.vy ?? 3, d > 5 ? 3.6 : 1.2, min(1, dt * 3)); y += e.vy + sin(tiempo * 5 + f) * .2; const a = sin(tiempo * 15 + e.fase * .1) * .7; e.b1.rotation.z = a; e.b2.rotation.z = -a; e.g.rotation.x = e.atq > 0 ? .5 : 0; }
    else { if (e.p1) { e.p1.rotation.x = sw; e.p2.rotation.x = -sw; } const k = e.slam > 0 ? -1.5 * min(1, (1.1 - e.slam) * 2) : e.atq > 0 ? -1.3 + e.atq * 2 : sw * .3 - .15; e.b1.rotation.x = k; e.b2.rotation.x = e.atq > 0 ? k : -sw * .3 - .15; e.g.rotation.z = sin(f * .5) * .07; }
    e.g.position.set(e.x, y, e.z); e.g.rotation.y = e.rot; const mt = e.flash > 0 ? MGolpe : e.hielo > 0 ? MHielo : M; if (e.mt !== mt) { e.mt = mt; for (const m of e.mallas) m.material = mt; }
    sombra(e.x, e.z, e.r * 1.35);
  }
  somb.count = ns; somb.instanceMatrix.needsUpdate = true;
  // efectos
  for (let i = 0; i < NP; i++) { const p = parts[i]; if (p.v <= 0) { pTam[i] = 0; continue; } p.v -= dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z; pTam[i] = .55 * max(0, p.v / p.m); } gp.attributes.position.needsUpdate = gp.attributes.tam.needsUpdate = true; viento.value = mar.material.uniforms.t.value = tiempo;
  for (const o of ondas) { if (o.t <= 0) { o.m.visible = false; continue; } o.t -= dt; const k = 1 - o.t / o.d; o.m.scale.setScalar(o.fija ? o.r : max(.1, o.r * (1 - (1 - k) ** 2))); o.m.material.opacity = o.fija ? .35 + k * .6 : 1 - k; }
  for (const r of rayos) if (r.m.visible) { r.t -= dt; r.m.material.opacity = max(0, r.t / .22); if (r.t <= 0) r.m.visible = false; }
  for (const p of puestos) if (p.m) { p.m.rotation.y += dt; p.m.position.y = 2 + sin(tiempo * 2 + p.x) * .12; p.b.visible = p.hay() && !E.pvp; }
  for (const a of ARCONES) { const l = a.lleno(); a.b.visible = l; a.t.rotation.x = lerp(a.t.rotation.x, l ? 0 : -1.5, .15); }
  esfera.rotation.y += dt * .4; esfera.children.forEach((m, i) => m.rotation.x += dt * .15 * i); mSello.opacity = .42 + sin(tiempo * 3) * .12; if (E.faro) haz.rotation.y = angDif(haz.rotation.y + dt * .62, 0);
  mar.position.y = -.8 + sin(tiempo * .7) * .12;
  // cámara
  if (modo === 'menu') { const a = tiempo * .05 + .5; cam.position.set(sin(a) * 58, 25, cos(a) * 58 - 10); cam.lookAt(-sin(a + 1.57) * 14, 13, -20 - cos(a + 1.57) * 14); }
  else {
    const jug = foco(), D = 8.6, bajo = techos.some(t => !t.m.visible); E.alza = lerp(E.alza || 0, bajo ? 1 : 0, min(1, dt * 3)); const inc = lerp(incl, max(incl, .86), E.alza), h = cos(inc), ox = sin(yaw) * h, oy = sin(inc), oz = cos(yaw) * h, by = jug.y + 2.1 + .6 * E.alza; let d = D;
    for (let k = 1.2; k <= D; k += .5) { const x = jug.x + ox * k, y = by + oy * k, z = jug.z + oz * k; if (junto(x, z).some(s => !s.arbol && y < s.t && (s.r ? s.r > 1 && hypot(x - s.x, z - s.z) < s.r + .3 : abs(x - s.x) < s.hx + .3 && abs(z - s.z) < s.hz + .3))) { d = max(1.4, k - .6); break; } }
    E.dc = d < (E.dc ?? D) ? d : lerp(E.dc ?? D, d, min(1, dt * 4)); const t = (E.golpe = max(0, (E.golpe || 0) - dt * 4)) * .25;
    const x = jug.x + ox * E.dc, z = jug.z + oz * E.dc; cam.position.set(x + rnd(-t, t), max(by + oy * E.dc, H(x, z) + .7), z + rnd(-t, t)); cam.lookAt(jug.x - sin(yaw) * 3, jug.y + 2.1, jug.z - cos(yaw) * 3);
  }
  cam.updateMatrixWorld(); if (modo === 'menu') vJug.value.set(0, 0, -.1); else vJug.value.set(foco().x, foco().y + 1.3, foco().z).applyMatrix4(cam.matrixWorldInverse); ren.render(esc, cam);
  // marcadores
  $('hud').style.visibility = modo === 'juego' ? '' : 'hidden'; if (modo === 'menu') return;
  pon('r', E.pvp ? E.bajas : E.ronda || 1, v => $('round').textContent = v); pon('pts', E.pvp ? floor(E.queda / 60) + ':' + String(floor(max(0, E.queda) % 60)).padStart(2, '0') : E.pts, v => $('pts').textContent = v); pon('vida', floor(E.vida), () => $('hp').firstElementChild.style.transform = `scaleX(${E.vida / E.vidaMax})`); pon('vm', E.vidaMax, v => $('hp').style.width = v > 100 ? '190px' : '150px');
  const q = E.cola.length + enemigos.length; pon('left', E.pvp ? 'bajas de ' + DUELO.bajas : q ? q + ' ahogados · ' + E.lentes + '/3 lentes' : 'Respira y compra', v => $('left').textContent = v);
  pon('mision', E.pvp ? '' : actual()?.corto() || 'Todo hecho: a por el récord', v => $('obj').textContent = v);
  pon('arma', E.arma + E.nivel, () => $('wname').textContent = ARMAS[E.arma].n + (E.nivel ? ' ' + (E.nivel + 1) : ''));
  for (let i = 0; i < 3; i++) { pon('l' + i, E.esp[i], v => $('s' + i).classList.toggle('lock', !v)); pon('c' + i, Math.round(E.cd[i] / (ESPECIALES[i].cd * (E.mej.eco ? .62 : 1)) * 40), v => $('s' + i).lastElementChild.style.transform = `scaleY(${v / 40})`); }
  pon('buf', [E.buf.doble > 0 && 'Puntos dobles ' + Math.ceil(E.buf.doble), E.buf.certero > 0 && 'Golpe certero ' + Math.ceil(E.buf.certero), E.mej.llama && 'Segunda llama lista'].filter(Boolean).join('\n'), v => { $('buffs').style.whiteSpace = 'pre'; $('buffs').textContent = v; });
  const j = enemigos.find(e => e.t.jefe); pon('j', !!j, v => $('boss').style.display = v ? 'block' : 'none'); if (j) { $('boss').firstElementChild.textContent = j.t.n; $('boss').querySelector('i').style.transform = `scaleX(${max(0, j.vida / j.max)})`; }
  const c = cerca, ok = c && c.hay(), co = c ? c.coste() : 0; pon('use', c ? c.n + ok + co + (E.pts >= co) : '', v => { const u = $('use'); u.style.display = v ? 'block' : 'none'; if (!v) return; u.className = ok && E.pts >= co ? '' : 'no'; u.textContent = c.n; const m = document.createElement('small'); m.textContent = !ok ? (typeof c.hecho === 'function' ? c.hecho() : c.hecho) : (c.txt && co ? c.txt + ' · ' : '') + (co ? co + ' puntos' : c.arcon ? 'Toca para abrir' : c.arco ? 'Viaje rápido' : 'Listo'); u.append(m); });
  $('hurt').style.opacity = modo === 'fin' ? .9 : max(E.golpe || 0, (1 - E.vida / E.vidaMax) * .75);
  if (rol) pintaEquipo();
  if (tAviso > 0 && (tAviso -= dt) <= 0) $('toast').style.opacity = 0;
  for (const g of globos) if (g.t > 0) { g.t -= dt; _v.set(g.x, g.y + (1 - g.t) * 1.2, g.z).project(cam); g.s.style.opacity = _v.z < 1 && g.t > 0 ? min(1, g.t * 2) : 0; g.s.style.transform = `translate(${(_v.x + 1) / 2 * W}px,${(1 - _v.y) / 2 * HH}px) translate(-50%,-50%)`; }
  if ((tMapa -= dt) < 0) { tMapa = .12; pintaMapa(); }
}
let ant = 0, lento = 0, manual = false;
function cuadro(t) {
  if (manual) return; requestAnimationFrame(cuadro); const real = (t - ant) / 1000, dt = min(.05, real || 0); ant = t;
  if (!activo() && (modo === 'pausa' || modo === 'mapa')) return; if (activo()) paso(dt); else tiempo += dt; dibuja(dt);
  // si el móvil va justo, baja la resolución poco a poco
  if (real < .5) lento = lento * .97 + real * .03; if (lento > .027 && escalaPx > .8) { escalaPx = max(.8, escalaPx * .85); lento = .016; medidas(); }
}
reinicia(); medidas(); iniciaRed(); $('rec').textContent = record ? 'Tu récord: ronda ' + record : '';
requestAnimationFrame(cuadro);
window.farallon = { get E() { return E; }, jug, enemigos, puestos, puertas, lentes, crea, empieza, usar, especial, vista, get dist() { return dist; }, set yaw(v) { yaw = v; }, set modo(v) { modo = v; }, get modo() { return modo; }, abreMapa, MISIONES, ren, otros, hiere, golpea, E_: () => E, seLlega, inunda, ARCONES, ARCOS, techos, H, ZONAS, set duelo(v) { duelo = v; }, esc, cam, dibuja, get rol() { return rol; }, get red() { return red; }, aNet: () => tic(), avanza(n, dt = 1 / 30) { manual = true; for (let i = 0; i < n; i++) if (activo()) paso(dt); dibuja(dt); }, fuego(v) { fuego = v ? 99 : null; }, joy }; // para pruebas
}

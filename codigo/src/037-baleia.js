// ===== Baleia espacial: modelo de Vitu nadando pelo céu =====
/*BALEIA_DATA*/
// esc = metros por unidade do modelo (a baleia tem 15 unidades); volta = segundos para dar a volta no vale
const BALEIA = { x: 0, z: -30, r: 212, y: 158, esc: 7.8, volta: 230, inicio: .07, nado: 1.05 };
// o nado é uma conta só, repetida aqui (para o rastro sair da cauda) e na placa de vídeo
const nadoY = (z, t) => { const k = smooth(2.5, -9, z); return 1.75 * k * k * Math.sin(t * BALEIA.nado + z * .3) + .16 * Math.sin(t * BALEIA.nado + 1.9); };
const GLSL_NADO = `uniform float bT,bC;varying vec3 bP;
float bY(float z){float k=1.-smoothstep(-9.,2.5,z);return 1.75*k*k*sin(bT*${BALEIA.nado.toFixed(3)}+z*.3)+.16*sin(bT*${BALEIA.nado.toFixed(3)}+1.9);}
float bN(vec3 p){float f=max(abs(p.x)-1.7,0.)*smoothstep(-4.5,-2.6,p.z);return f*(.10+.26*sin(bT*${(BALEIA.nado * .5).toFixed(3)}+.8-f*.45));}\n`;
Object.assign(World.prototype, {
  whale() {
    const D = BALEIA_DATA, J = D.info, L = LITE.on, raw = abreBin(D.bin), g = new THREE.BufferGeometry(), at = (T, k, w, nm = true) => new THREE.BufferAttribute(new T(raw, ...J[k]), w, nm);
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(raw, ...J.p), v => v / 32767 * J.esc), 3)); g.setAttribute('uv', at(Uint16Array, 'uv', 2)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(raw, ...J.n), v => v / 127), 3)); g.setIndex(at(Uint16Array, 'ix', 1, false));
    g.boundingSphere = new THREE.Sphere(new V3(0, 0, -1.4), 11);
    const tex = k => { const t = new THREE.Texture(); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = L ? 1 : 4; createImageBitmap(new Blob([Uint8Array.from(atob(D[k]), c => c.charCodeAt(0))], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).then(b => { t.image = b; t.needsUpdate = true; }); return t; };
    const m = this.whaleM = new THREE.MeshStandardMaterial({ map: tex('cor'), emissiveMap: tex('luz'), emissive: 0xffffff, roughness: .55, side: THREE.DoubleSide, fog: false }), U = this.whaleU = { bT: { value: 0 }, bC: { value: -BALEIA.esc / BALEIA.r / 2 }, bAr: { value: 0 }, bRim: { value: 0 }, bRef: { value: 1 }, hor: this.wU.hor, top: this.wU.top };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = GLSL_NADO + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      {float z=position.z,x=position.x;objectNormal.z-=(bY(z+.05)-bY(z-.05))*10.*objectNormal.y+2.*bC*z*objectNormal.x;objectNormal.x-=(bN(position+vec3(.05,0.,0.))-bN(position-vec3(.05,0.,0.)))*10.*objectNormal.y;objectNormal=normalize(objectNormal);}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      bP=position;transformed.y+=bY(position.z)+bN(position);transformed.x+=bC*position.z*position.z;`);
      // a luz corre do focinho até a cauda; o ar entre a câmera e a baleia clareia o corpo de dia
      s.fragmentShader = 'uniform float bT,bAr,bRim,bRef;uniform vec3 hor,top;varying vec3 bP;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.+.45*sin(bP.z*.55+bT*1.1);').replace('#include <opaque_fragment>', 'float bF=1.-abs(dot(normal,normalize(vViewPosition)));outgoingLight+=vec3(.16,.22,.75)*bF*bF*bF*bRim;outgoingLight=mix(outgoingLight,mix(hor,top,.45),bAr)*bRef;\n#include <opaque_fragment>'); };
    const o = this.whaleO = new THREE.Mesh(g, m); o.name = 'Baleia'; o.scale.setScalar(BALEIA.esc); this.scene.add(o);
    o.onBeforeRender = (_, s, c) => { U.bRef.value = c === cam ? 1 : 6; }; // a água devolve pouca luz: no reflexo do lago ela brilha mais
    // o rastro de Vitu, com vida mais longa para aparecer de longe
    const r = this.whaleR = criarRastro(o, { ...PRESETS_RASTRO.baleia, vida: [5, 16], tamanho: [.11, .55], espalhar: 1.15, brilho: 1.05, ...(L ? { maximo: 700, porSegundo: 45, porMetro: 8 } : { maximo: 2600, porSegundo: 170 }) }); this.whaleP = PRESETS_RASTRO.baleia.pontos; this.scene.add(r.objeto); this.whaleUpdate(0, 0);
  },
  whaleUpdate(t, dt) {
    const o = this.whaleO, B = BALEIA, a = B.inicio - t / B.volta * TAU, at = (a, v) => v.set(B.x + Math.cos(a) * B.r, B.y + Math.sin(a * 2 + .6) * 13, B.z + Math.sin(a) * B.r), n = 1, d = 0;
    if (this.whaleFim) t *= 1.9; const F = this.whaleFim; /* caminho da cena final, em 06-final.js */ if (F) { F(o.position, _b); o.lookAt(_a.copy(o.position).add(_b)); } else { at(a, o.position); o.lookAt(at(a - .02, _a)); } o.rotateZ(-.30 + Math.sin(t * .21) * .07); const U = this.whaleU; U.bT.value = t; U.bAr.value = lerp(.10, .30, d); U.bRim.value = lerp(.35, 1, n);
    this.whaleM.emissiveIntensity = this.whaleFim ? 3.6 : 2.3;
    this.whaleR.locais.forEach((p, i) => { const q = this.whaleP[i]; p.set(q[0] + U.bC.value * q[2] * q[2], q[1] + nadoY(q[2], t), q[2]); }); o.visible = VIS.ve(o.position.x, o.position.y, o.position.z, 95); if (dt > 0) { this.whaleR.noite(n); this.whaleR.atualizar(dt); }
  }
});

// ===== Chuva (opção, desligada no começo) =====
// Só os riscos, o som (chuvaL em 0368-sons.js) e um pouco mais de névoa; sem poças. Nada é criado antes de ligar pela primeira vez, e desligada ela sai da cena.
const CHUVA = {
  on: false, m: null,
  cria() {
    const n = Q.rough ? 1000 : Q.pr > 1 ? 4000 : 3000, R = rng(91), s = new Float32Array(n * 3); for (let i = 0; i < s.length; i++) s[i] = R();
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('sd', new THREE.InstancedBufferAttribute(s, 3)); g.instanceCount = n;
    // cada gota cai em uma caixa que acompanha a câmera; dentro da biblioteca não chove
    const m = this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: windU, h: world.pH }, vertexShader: `attribute vec3 sd;uniform float t,h;varying float vA,vY;
      void main(){vec3 b=vec3(26.,16.,26.),v=vec3(2.2,-15.-5.*fract(sd.x*37.),.9),c=cameraPosition;vec3 o=c-b*vec3(.5,.42,.5);vec3 p=mod(sd*b+v*t-o,b)+o;
      float lib=step(abs(p.x-${LIB.x.toFixed(1)}),9.8)*step(abs(p.z-${LIB.z.toFixed(1)}),12.8);vec3 d=normalize(v),e=p-c;float D=length(e),w=max(.0045,1.1*D/h);
      p+=d*(position.y*(.38+.32*sd.z))+normalize(cross(d,e))*position.x*w;vY=position.y;vA=(1.-lib)*smoothstep(.8,2.2,D)*smoothstep(13.,9.,length(e.xz))*mix(.45,1.,min(1.,.0045/w*1.8));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(vA<.01)gl_Position=vec4(2.,2.,2.,1.);}`, fragmentShader: `varying float vA,vY;void main(){gl_FragColor=vec4(vec3(.34,.38,.62),vA*.42*smoothstep(0.,.5,vY));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.castShadow = m.receiveShadow = false;
  },
  liga(v) {
    this.on = !!v; if (v && !this.m) this.cria(); if (this.m) v ? scene.add(this.m) : scene.remove(this.m);
  },
  quadro(p) { // depois de world.noite, que refaz luz e névoa a cada quadro
    const d = inLib(p.x, p.z); if (!d) { world.wU.fogD.value = scene.fog.density = .0058; world.sun.intensity *= .82; }
  }
};

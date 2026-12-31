// ===== Teia no céu: só aparece na cena final =====
// É uma teia de verdade no espaço, atrás das ilhas: cada fio é uma fita fina, com a hora em que nasce gravada nela. A placa de vídeo só compara com o relógio (T).
// Fica ligada nos primeiros quadros da capa, para o desenho já estar pronto e o final não travar; start() desliga.
const CENA = { x: 30, z: 37 }; // onde Pads fica na cena final
// dir: para onde fica o centro; d: distância; R: raio; N: fios que saem do centro; v: voltas da espiral; a: pontas que se tecem ao mesmo tempo; t e dur: quando a espiral começa e quanto demora; bojo: quanto a beira vem para a frente
const TEIAS = [
  { dir: [.06, .60, -.80], d: 400, R: 385, N: 42, v: 23, a: 6, t: 3, dur: 6, bojo: 95, w: 1, semente: 5 },
  { dir: [-.76, .30, -.58], d: 210, R: 62, N: 22, v: 12, a: 2, t: 5.2, dur: 3.4, bojo: 6, w: .62, semente: 11 },
  { dir: [.66, .30, -.70], d: 260, R: 74, N: 24, v: 13, a: 2, t: 5.8, dur: 3.4, bojo: -7, w: .62, semente: 23 }];
const GLSL_TEIA = `uniform float t,T,onda;
  vec3 balanca(vec3 p,float r){float k=smoothstep(0.,300.,r);p.z+=sin(t*.55+p.x*.012+p.y*.009)*5.*k+sin(t*1.3+p.x*.031)*1.2*k;p.y+=sin(t*.7+p.x*.017)*2.4*k;float o=(r-onda)/26.;p.z+=9.*exp(-o*o);return p;}
  vec3 cor(float h){h=fract(h);return h<.33?mix(vec3(.46,.34,1.25),vec3(.20,.62,1.30),h/.33):h<.66?mix(vec3(.20,.62,1.30),vec3(1.10,.38,1.),(h-.33)/.33):mix(vec3(1.10,.38,1.),vec3(.46,.34,1.25),(h-.66)/.34);}`;
Object.assign(World.prototype, {
  teiaCeu() {
    const U = this.teiaU = { t: windU, T: { value: -1 }, onda: { value: -999 }, f: { value: 1 }, mao: { value: new V3(CENA.x, 6, CENA.z) }, alt: { value: 720 } }, L = LITE.on, G = this.teiaO = new THREE.Group(); G.name = 'Teia'; this.scene.add(G);
    const A = [], B = [], S = [], E = [], gP = [], gD = [], fio = (a, b, ta, tb, ra, rb, w, h, tipo) => { A.push(a.x, a.y, a.z); B.push(b.x, b.y, b.z); S.push(ta, tb, ra, rb); E.push(w, h, R(), tipo); }, gota = (p, tn, r, s, h) => { gP.push(p.x, p.y, p.z); gD.push(tn, r, s, h); }; let R = rng(5);
    const olho = new V3(CENA.x, 3, CENA.z);
    for (const w of TEIAS) {
      R = rng(w.semente); const C = new V3(...w.dir).normalize(), e1 = new V3().crossVectors(C, new V3(0, 1, 0)).normalize(), e2 = new V3().crossVectors(e1, C), O = olho.clone().addScaledVector(C, w.d), g0 = w == TEIAS[0], esc = w.R / 385;
      const P = (r, a, v = new V3()) => v.copy(O).addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r * .97).addScaledVector(C, -w.bojo * (r / w.R) ** 2);
      const an = Array.from({ length: w.N + 1 }, (_, i) => (i + (R() - .5) * .42) / w.N * TAU); an[w.N] = an[0] + TAU; const ang = i => { const q = Math.floor(i / w.N); return an[i - q * w.N] + q * TAU; };
      const t0 = g0 ? 1.05 : w.t - 1.1, ordem = Array.from({ length: w.N }, (_, i) => i).sort((a, b) => (a * 17) % w.N - (b * 17) % w.N);
      // fios que saem do centro: crescem um depois do outro; alguns passam da beira e somem ao longe
      ordem.forEach((i, q) => { const fim_ = w.R * (i % 3 == 0 ? 1.5 : 1.04 + R() * .10), n = g0 ? 14 : 5, b = t0 + q / w.N * (g0 ? 1.2 : .7), dur = g0 ? 1.1 : .7, a = ang(i); for (let k = 0; k < n; k++) { const r0 = fim_ * k / n, r1 = fim_ * (k + 1) / n, d = j => b + dur * (j / n) ** .8; fio(P(r0, a), P(r1, a), d(k), d(k + 1), r0, r1, (g0 ? 1.25 : 1) * w.w * (i % 3 ? .9 : 1.2), .02 + i * .13, 0); } });
      // moldura: liga as pontas, com barriga para dentro
      for (let i = 0; i < w.N; i++) for (let s = 0; s < 4; s++) { const a0 = ang(i), a1 = ang(i + 1), r0 = w.R * 1.02, q = u => r0 * (1 - .10 * u * (1 - u)); fio(P(q(s / 4), lerp(a0, a1, s / 4)), P(q(s / 4 + .25), lerp(a0, a1, s / 4 + .25)), w.t - .5 + s * .07, w.t - .43 + s * .07, r0, r0, w.w, .4, 1); }
      // miolo bem fechado
      for (let j = 1; j < 8; j++) for (let i = 0; i < w.N; i++) { const r = (4 + j * 3.6) * esc * 1.1, q = r + 3.6 * esc / w.N * i; fio(P(q, ang(i)), P(q, ang(i + 1)), t0 + .5 + j * .12, t0 + .5 + j * .12, q, q, w.w * .7, .1 + j * .05, 1); }
      // espiral: várias pontas ao mesmo tempo, da beira para o meio; cada volta fica mais perto da outra
      const raio = j => esc * (44 + 9 * j + (341 - 9 * w.v) / (w.v * w.v) * j * j), K = Math.floor(w.N * (w.v - 1) / w.a), hora = k => w.t + w.dur * (k / K) ** .92;
      for (let m = 0; m < w.a; m++) { const d0 = Math.round(m * w.N / w.a), jit = {}, jr = i => jit[i] ??= (R() - .5) * 2.2 * esc, rr = k => raio(Math.max(0, w.v - w.a * k / w.N)) + jr(k);
        for (let k = 0; k <= K; k++) { const a = ang(k + d0), r = rr(k), p = P(r, a); if (R() < (g0 ? .34 : .16)) gota(p, hora(k) + .05, r, g0 ? .5 + 2.6 * R() ** 5 : .4 + .7 * R() ** 4, r / w.R + a / TAU); if (k == K) break; const b = ang(k + 1 + d0), r1 = rr(k + 1), bar = .030 + .016 * R(); if (R() < .025) continue; // um ou outro fio partido
          const nq = g0 ? 5 : 3, c = u => [lerp(r, r1, u) * (1 - bar * 4 * u * (1 - u)), lerp(a, b, u)]; for (let s = 0; s < nq; s++) { const [ra, aa] = c(s / nq), [rb, ab] = c((s + 1) / nq); fio(P(ra, aa), P(rb, ab), hora(k + s / nq), hora(k + (s + 1) / nq), ra, rb, w.w * .72, r / w.R * .9 + aa / TAU, 1); } } }
      if (g0) { this.teiaC = O; for (let i = 0; i < 5; i++) for (let k = 0; k < 110; k++) { const f = q => { const u = q / 110, v = O.clone().sub(olho).multiplyScalar(u), s = Math.sin(u * PI) * (3 + i * 1.6), a = u * 19 + i / 5 * TAU; return v.addScaledVector(e1, Math.cos(a) * s).addScaledVector(e2, Math.sin(a) * s + Math.sin(u * PI) * -16); }, h = q => .1 * i + 1.15 * (q / 110) ** 1.4; fio(f(k), f(k + 1), h(k), h(k + 1), 1 - k / 110, 1 - (k + 1) / 110, .9, i * .2, 2); } } // da mão de Pads até o centro
    }
    R = rng(77); for (let i = 0; i < 16; i++) { const a = -PI / 2 + (R() - .5) * 1.7, y = 260 + R() * 330, d = 620, p = new V3(CENA.x + Math.cos(a) * d, y, CENA.z + Math.sin(a) * d), q = p.clone().add(new V3((R() < .7 ? -1 : 1) * (110 + R() * 130), -60 - R() * 90, 20)), t0 = i < 3 ? .4 + i * .5 : 9 + i * i * .28; fio(p, q, t0, t0, 0, 0, 1.1, R(), 3); } // estrelas cadentes
    const inst = (g, n, a, w) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), w)), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); inst(g, 'A', A, 3); inst(g, 'B', B, 3); inst(g, 'S', S, 4); inst(g, 'E', E, 4); g.instanceCount = A.length / 3;
    const mat = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: GLSL_TEIA + vertexShader, fragmentShader: GLSL_TEIA + fragmentShader }), poe = (o, n) => { o.name = n; o.frustumCulled = false; o.renderOrder = -1; G.add(o); };
    poe(new THREE.Mesh(g, mat(`attribute vec3 A,B;attribute vec4 S,E;uniform vec3 mao;uniform float alt;varying vec2 u;varying vec4 e;varying float b,r,al,ga;
      void main(){u=position.xy;e=E;b=mix(S.x,S.y,u.x);r=mix(S.z,S.w,u.x);vec3 p=A,q=B;if(E.w<1.5){p=balanca(p,S.z);q=balanca(q,S.w);}else if(E.w<2.5){p+=mao;q+=mao;}
      vec4 c=projectionMatrix*viewMatrix*vec4(p,1.),d=projectionMatrix*viewMatrix*vec4(q,1.);float as=projectionMatrix[1][1]/projectionMatrix[0][0];if(c.w<.2||d.w<.2||T<min(S.x,S.y)||(E.w>2.5&&T>S.x+1.5)){gl_Position=vec4(2.,2.,2.,1.);return;}
      float W=max(E.x*.0125,7.6/alt);vec2 n=(d.xy/d.w-c.xy/c.w)*vec2(as,1.);n=length(n)>1e-6?normalize(n):vec2(1.,0.);gl_Position=mix(c,d,u.x);gl_Position.xy+=vec2(-n.y/as,n.x)*u.y*W*gl_Position.w;ga=E.x*.0125/W;vec3 w=mix(p,q,u.x);al=E.w<1.5?smoothstep(-25.,45.,w.y)*smoothstep(590.,380.,r):1.;}`,
      `uniform float f;varying vec2 u;varying vec4 e;varying float b,r,al,ga;
      void main(){float v=abs(u.y),I=T-b;if(I<0.||al<=0.)discard;float nu=exp(-v*v*60.),ha=exp(-v*5.)*(1.-v),k;vec3 c;
      if(e.w>2.5){float h=(T-b)/1.1,x=h-u.x;k=x<0.?0.:exp(-x*5.)*smoothstep(1.4,.9,h);c=vec3(.75,.85,1.4)*k*2.2;}
      else{float novo=exp(-I*1.5),o=(r-onda)/24.;c=cor(e.y+t*.035+r*.0012);
      if(e.w>1.5){k=.25+.9*novo+.8*pow(.5001+.5*sin(r*26.+t*7.+e.y*9.),6.);k*=(1.-smoothstep(5.5,9.5,T)*.80);c=mix(c,vec3(1.2,.9,.7),.35);}
      else{float pu=e.w<.5?pow(.5001+.5*sin(r*.036-t*1.9+e.z*6.283),18.):pow(.5001+.5*sin(e.y*12.566-t*.9+e.z*.5),10.)*.7;k=(e.w<.5?.46:.30)*(.75+.25*sin(t*.8+e.z*6.283))+pu*1.3+novo*.9+1.1*exp(-o*o);if(e.w<.5)k*=.16+.84*smoothstep(4.,120.,r);else k*=.35+.65*smoothstep(10.,70.,r);c=mix(c,vec3(1.35,.98,.62),clamp(novo*.8+pu*.45+exp(-o*o)*.6,0.,.9));}
      c*=k;}
      gl_FragColor=vec4(c*(nu*1.5+ha*.42)*al*f*ga,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`)), 'fios');
    // gotas de luz presas nos fios; as grandes viram estrelas de quatro pontas
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(gP, 3)); pg.setAttribute('d', new THREE.Float32BufferAttribute(gD, 4));
    poe(new THREE.Points(pg, mat(`attribute vec4 d;uniform float alt;varying vec4 e;varying float k;void main(){e=d;vec3 p=balanca(position,d.y);float I=T-d.x,o=(d.y-onda)/24.;k=I<0.?0.:(.45+.55*sin(t*(1.2+fract(d.w*7.)*1.8)+d.w*40.))+1.6*exp(-I*1.6)+1.4*exp(-o*o);k*=smoothstep(-10.,40.,p.y);gl_Position=k<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=alt*.0085*d.z*(1.+.25*k);}`,
      `uniform float f;varying vec4 e;varying float k;void main(){vec2 p=gl_PointCoord*2.-1.;float l=length(p),g=exp(-l*l*16.)*1.3+exp(-l*5.)*.35,s=(exp(-abs(p.x)*26.-abs(p.y)*3.4)+exp(-abs(p.y)*26.-abs(p.x)*3.4))*smoothstep(1.1,1.9,e.z);vec3 c=mix(cor(e.w+t*.05),vec3(1.2,1.05,1.),.45)*(g+s)*smoothstep(1.,.55,l)*max(k,0.);gl_FragColor=vec4(c*f,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`)), 'gotas');
    // poeira de luz que cai da teia pronta
    const n = L ? 220 : 620, q = [], z = []; for (let i = 0; i < n; i++) { q.push(CENA.x + (R() - .5) * 90, R() * 34, CENA.z + 6 - R() * 95); z.push(R(), R(), R(), R()); } const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); dg.setAttribute('d', new THREE.Float32BufferAttribute(z, 4));
    poe(new THREE.Points(dg, mat(`attribute vec4 d;uniform float alt;varying vec4 e;varying float k;void main(){e=d;vec3 p=position;float s=t*(.5+d.x*.8);p.y=mod(p.y-s,34.);p.x+=sin(t*.4+d.y*20.)*1.6;p.z+=cos(t*.33+d.z*20.)*1.6;vec4 v=viewMatrix*vec4(p,1.);k=smoothstep(8.6+d.w*2.5,11.5+d.w*2.5,T)*smoothstep(0.,4.,p.y)*smoothstep(34.,26.,p.y)*(.55+.45*sin(t*2.+d.z*40.))*smoothstep(3.,8.,-v.z);gl_Position=k<=0.?vec4(2.,2.,2.,1.):projectionMatrix*v;gl_PointSize=min(alt*(.05+.09*d.y)/max(1.,-v.z)*1.6,alt*.03);}`,
      `uniform float f;varying vec4 e;varying float k;void main(){float l=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(cor(e.z)*(exp(-l*l*9.)*1.2+exp(-l*4.)*.2)*smoothstep(1.,.6,l)*k*f,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`)), 'poeira');
  }
});

// ===== Planeta algodão-doce (referência de Vitu) =====
// O desenho é feito uma vez só, ao abrir o jogo, em uma textura; no jogo é um quadro voltado para a câmera.
// az = graus a partir do norte (para a direita), el = altura em graus, r = raio (Saturno tem .078 e é o maior)
// Os outros doze planetas saíram a pedido de Vitu; o código deles está em jogo-guardado/0366-planetas-13.js.
const PLANETAS = [{ n: 'Algodão-doce', az: 113, el: 27, r: .065, g: '#ff5cae', gi: .26 }];
const PLA_E = 1.36; // meia largura do quadro, em raios do planeta
const PLA_BAKE = `varying vec2 u;
float hh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s/.97;}
float ri(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*(1.-abs(vn(p)*2.-1.));p=p*2.1+3.7;a*=.5;}return s/.94;}
const vec3 LZ=vec3(-.52,.42,.744);
float luz(vec3 n){return smoothstep(-.25,1.,dot(n,LZ));}
vec3 bola(vec2 p){return vec3(p,sqrt(max(0.,1.-dot(p,p))));}
vec4 algodao(vec2 p){float a=atan(p.y,p.x);vec3 q=vec3(cos(a),sin(a),.3);float re=1.+(fb(q*2.2)-.5)*.17,l=length(p)/re,fio=.45*fb(vec3(p*7.+fb(vec3(p*4.,3.))*2.,2.))+.55*ri(vec3(p*13.+fb(vec3(p*5.,8.))*3.,6.));vec3 n=bola(p/re*min(1.,.999/max(l,.001)));
  vec3 w=n*2.3+vec3(fb(n*2.6),fb(n*2.6+9.),fb(n*2.6+5.))*1.0;float m=fb(w*1.6),r=ri(w*vec3(1.4,2.6,1.4));float so=smoothstep(.20,.80,m*.45+r*.35+.2*fio);
  vec3 c=mix(vec3(.56,.10,.34),vec3(1.,.38,.66),so);c=mix(c,vec3(1.,.70,.86),smoothstep(.62,.95,r)*.38+smoothstep(.45,.8,fio)*.30);c*=.16+1.05*luz(normalize(n+(vec3(r,m,0.)-.5)*.7));c+=vec3(.9,.25,.55)*pow(1.-n.z,2.)*.22;
  float al=1.-smoothstep(.84,1.09,l+(fio-.5)*.26);return vec4(c,al*al*(3.-2.*al));}
void main(){vec4 o=clamp(algodao((u*2.-1.)*${(PLA_E * 1.04).toFixed(4)}),0.,1.);gl_FragColor=vec4(sqrt(clamp(o.rgb*o.a*.8,0.,1.)),o.a);}`;
Object.assign(World.prototype, {
  planetas() {
    const n = PLANETAS.length, b = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(), D = new Float32Array(n * 3), S = new Float32Array(n * 4), C = new Float32Array(n * 4), c = new THREE.Color(), gr = PI / 180;
    PLANETAS.forEach((p, i) => { const e = Math.cos(p.el * gr); D.set([Math.sin(p.az * gr) * e, Math.sin(p.el * gr), -Math.cos(p.az * gr) * e], i * 3); S.set([p.r, PLA_E, p.roll || 0, 0], i * 4); c.set(p.g); C.set([c.r, c.g, c.b, p.gi], i * 4); });
    g.setAttribute('position', b.attributes.position); g.setIndex(b.index); g.instanceCount = n; [['iD', D, 3], ['iS', S, 4], ['iC', C, 4]].forEach(([k, v, z]) => g.setAttribute(k, new THREE.InstancedBufferAttribute(v, z)));
    const U = this.plU = { t: windU, at: { value: null }, nT: { value: noiseTex }, ref: { value: 1 } };
    // transparent fica desligado de propósito: assim são desenhados logo depois do céu e antes das nuvens e do rastro da baleia
    const m = new THREE.ShaderMaterial({ uniforms: U, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: this.Q.rough ? {} : { VEU: 1 },
      vertexShader: `attribute vec3 iD;attribute vec4 iS,iC;varying vec2 p;varying vec3 vd;varying vec4 vS,vC;void main(){vS=iS;vC=iC;float q=iS.y+1.;p=position.xy*q;vec3 a=normalize(cross(iD,vec3(0.,1.,0.))),b=cross(a,iD);float c=cos(iS.z),s=sin(iS.z);vec2 m=mat2(c,s,-s,c)*p*iS.x;vd=iD+a*m.x+b*m.y;vec4 v=projectionMatrix*mat4(mat3(viewMatrix))*vec4(vd,1.);gl_Position=v.xyww;}`,
      fragmentShader: `uniform sampler2D at,nT;uniform float t,ref;varying vec2 p;varying vec3 vd;varying vec4 vS,vC;void main(){float E=vS.y,l=length(p),pu=.85+.15*sin(t*.6);vec2 e=p/(E*1.04);vec4 o=vec4(0.),s=texture2D(at,clamp(e,-.985,.985)*.5+.5);if(max(abs(e.x),abs(e.y))<.985)o=vec4(s.rgb*s.rgb*.70,s.a);
    float bq=max(abs(p.x),abs(p.y))/(E+1.);o.rgb+=vC.rgb*vC.a*pu*exp(-max(l-1.,0.)*2.6)*(1.-o.a)*(1.-smoothstep(.55,1.,bq))*.34;
    #ifdef VEU
    vec3 v=normalize(vd);vec2 u=v.xz/(v.y+.12);float n=texture2D(nT,u*.06+t*.0009).r*.6+texture2D(nT,u*.17-t*.0012).r*.4;o*=1.-.42*smoothstep(.49,.68,n);
    #endif
    gl_FragColor=vec4(o.rgb*ref,o.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
    const o = this.planetasO = new THREE.Mesh(g, m); o.name = 'Planetas'; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 9.5; o.onBeforeRender = (_, s, c) => { U.ref.value = c === cam ? 1 : 1.7; m.uniformsNeedUpdate = true; }; this.scene.add(o);
  },
  // desenha o planeta na textura, uma vez
  planetasPinta(r) {
    const H = this.Q.rough ? 256 : 512, rt = new THREE.WebGLRenderTarget(H, H, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 2 });
    const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: PLA_BAKE })); q.frustumCulled = false; s.add(q);
    const al = r.getRenderTarget(); r.setRenderTarget(rt); r.render(s, new THREE.Camera()); r.setRenderTarget(al); this.plU.at.value = rt.texture; q.material.dispose(); q.geometry.dispose();
  }
});

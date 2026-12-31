// Rastro de poeira mágica, feito por Vitu (rastro_poeira.js). Mudaram os nomes, para caber no arquivo único do jogo, "locais" e o envio depois de muito tempo sem desenhar ("tudo").
// Comandos: rastro.emitir(false) para de soltar poeira | rastro.explodir() impacto
//           rastro.noite(0..1) mais brilho a noite    | rastro.limpar() | rastro.descartar()

const PRESETS_RASTRO = {
  // poeira de estrelas: os pontos sao locais, na cauda de Baleia_espacial.glb (focinho em +Z)
  baleia: {
    maximo: 3000, porSegundo: 200, porMetro: 30, vida: [2.5, 5.5], tamanho: [0.10, 0.45],
    espalhar: 0.8, deriva: 0.45, gravidade: -0.05, brilho: 1.7, estrelas: 0.08, explosao: 6,
    cores: ['#ffffff', '#8ff4ff', '#7f9dff', '#c58cff'],
    pontos: [[0, 0, -8.4], [2.6, 0.2, -7.6], [-2.6, 0.2, -7.6]],
  },
  // magia lancada pela mao: rastro curto, denso e que sobe
  magia: {
    maximo: 1500, porSegundo: 140, porMetro: 110, vida: [0.35, 1.1], tamanho: [0.025, 0.13],
    espalhar: 0.09, deriva: 0.35, gravidade: 0.5, brilho: 2.2, estrelas: 0.07, explosao: 3,
    cores: ['#ffffff', '#ff6ad5', '#b04dff', '#5b6bff'],
    pontos: [[0, 0, 0]],
  },
};

const RASTRO_VS = `
attribute vec3 velocidade; attribute vec4 dados; attribute vec3 cor;
uniform float tempo, altura, gravidade, estrelas;
varying vec3 vCor; varying float vA, vEstrela;
void main(){
  float idade = tempo - dados.x, k = idade / dados.y, s = dados.w;
  if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
  vec3 p = position + velocidade * (1.0 - exp(-idade * 1.6)) / 1.6;
  p.y += 0.5 * gravidade * idade * idade;
  p += vec3(sin(idade*2.1 + s*40.0), sin(idade*1.7 + s*71.0), cos(idade*1.9 + s*53.0)) * length(velocidade) * 0.3 * k;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vCor = cor;
  vEstrela = step(s, estrelas);
  vA = smoothstep(0.0, 0.06, k) * (1.0 - smoothstep(0.4, 1.0, k)) * (0.72 + 0.28 * sin(tempo * (6.0 + s*9.0) + s*90.0));
  float tam = dados.z * (1.0 - 0.55 * k) * (1.0 + vEstrela * 1.4);
  gl_PointSize = tam * altura * 0.5 * projectionMatrix[1][1] / max(0.1, -mv.z);
}`;

const RASTRO_FS = `
uniform float brilho;
varying vec3 vCor; varying float vA, vEstrela;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = length(q), borda = max(0.0, 1.0 - d);
  float a = borda * borda * 0.8 + smoothstep(0.3, 0.0, d);
  if (vEstrela > 0.5) a = a * 0.6 + max(exp(-abs(q.x) * 16.0), exp(-abs(q.y) * 16.0)) * borda;
  gl_FragColor = vec4(vCor * brilho, min(a, 1.0) * vA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function criarRastro(alvo, opcoes = {}) {
  const o = { ...PRESETS_RASTRO.magia, ...opcoes };
  const N = o.maximo;
  const geo = new THREE.BufferGeometry();
  const atributo = (nome, itens) => {
    const a = new THREE.BufferAttribute(new Float32Array(N * itens), itens).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(nome, a);
    a.onUpload(() => { a.tudo = false; });
    return a;
  };
  const inicio = atributo('position', 3), vel = atributo('velocidade', 3), dados = atributo('dados', 4), cor = atributo('cor', 3);
  const semNascer = () => { for (let i = 0; i < N; i++) dados.setXYZW(i, -1e6, 1, 0, 0); };
  semNascer();

  const material = new THREE.ShaderMaterial({
    uniforms: {
      tempo: { value: 0 }, altura: { value: 800 }, gravidade: { value: o.gravidade },
      estrelas: { value: o.estrelas }, brilho: { value: o.brilho },
    },
    vertexShader: RASTRO_VS, fragmentShader: RASTRO_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const objeto = new THREE.Points(geo, material);
  objeto.name = 'RastroPoeira';
  objeto.frustumCulled = false;
  const tela = new THREE.Vector2();
  // ajusta o tamanho dos pontos a tela ou ao alvo de render (inclusive no reflexo do lago)
  objeto.onBeforeRender = (renderer) => {
    const rt = renderer.getRenderTarget();
    material.uniforms.altura.value = rt ? rt.height : renderer.getDrawingBufferSize(tela).y;
    material.uniformsNeedUpdate = true;
  };

  const cores = o.cores.map((c) => new THREE.Color(c));
  const locais = o.pontos.map((p) => new THREE.Vector3(...p));
  const antes = locais.map(() => null), resto = locais.map(() => 0);
  const agora = new THREE.Vector3(), pos = new THREE.Vector3(), dir = new THREE.Vector3();
  let proximo = 0, novos = 0, tempo = 0, emitindo = true;

  const entre = ([a, b], k) => a + (b - a) * k;
  const aoAcaso = (v) => {                       // ponto uniforme dentro de uma esfera de raio 1
    do v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1); while (v.lengthSq() > 1);
    return v;
  };

  function nascer(p, v, quando, escala) {
    const i = proximo;
    proximo = (proximo + 1) % N;
    novos = Math.min(N, novos + 1);
    const s = Math.random();
    inicio.setXYZ(i, p.x, p.y, p.z);
    vel.setXYZ(i, v.x, v.y, v.z);
    // a maioria pequena, poucas grandes
    dados.setXYZW(i, quando, entre(o.vida, Math.random()), entre(o.tamanho, Math.random() ** 2.5) * escala, s);
    const c = cores[(Math.random() * cores.length) | 0];
    cor.setXYZ(i, c.r, c.g, c.b);
  }

  function enviar() {                            // manda para a placa de video so o que mudou
    if (!novos) return;
    const primeiro = (proximo - novos + N) % N;
    for (const a of [inicio, vel, dados, cor]) {
      const n = Math.min(novos, N - primeiro);
      if (a.tudo || a.updateRanges.length > 32) { a.clearUpdateRanges(); a.tudo = true; }   // sem render ha muito tempo: envia tudo
      else {
        a.addUpdateRange(primeiro * a.itemSize, n * a.itemSize);
        if (novos > n) a.addUpdateRange(0, (novos - n) * a.itemSize);
      }
      a.needsUpdate = true;
    }
    novos = 0;
  }

  return {
    objeto, locais, // locais: pontos de onde sai a poeira; a baleia os move junto com a cauda
    atualizar(dt) {
      tempo += dt;
      material.uniforms.tempo.value = tempo;
      alvo.updateWorldMatrix(true, false);
      const escala = alvo.matrixWorld.getMaxScaleOnAxis();
      locais.forEach((local, j) => {
        agora.copy(local).applyMatrix4(alvo.matrixWorld);
        if (!antes[j]) antes[j] = agora.clone();
        let andou = agora.distanceTo(antes[j]) / escala;
        if (andou > 20) { antes[j].copy(agora); andou = 0; }      // o objeto foi teleportado
        if (emitindo) resto[j] += (o.porSegundo * dt + o.porMetro * andou) / locais.length;
        const n = Math.min(Math.floor(resto[j]), N);
        resto[j] -= Math.floor(resto[j]);
        for (let k = 0; k < n; k++) {
          const f = (k + Math.random()) / n;     // preenche o caminho desde o quadro anterior
          aoAcaso(dir).multiplyScalar(o.espalhar * escala);
          pos.lerpVectors(antes[j], agora, f).add(dir);
          aoAcaso(dir).multiplyScalar(o.deriva * escala);
          nascer(pos, dir, tempo - dt * (1 - f), escala);
        }
        antes[j].copy(agora);
      });
      enviar();
    },
    explodir(quantidade = 250, onde) {
      alvo.updateWorldMatrix(true, false);
      const escala = alvo.matrixWorld.getMaxScaleOnAxis();
      const centro = onde ? onde.clone() : alvo.getWorldPosition(new THREE.Vector3());
      for (let k = 0; k < quantidade; k++) {
        aoAcaso(dir).normalize().multiplyScalar(o.explosao * escala * (0.25 + Math.random() * 0.75));
        nascer(centro, dir, tempo, escala * 1.3);
      }
      enviar();
    },
    emitir(sim) {                                  // ao religar, comeca do ponto atual (sem risco ate o anterior)
      if (sim && !emitindo) antes.fill(null);
      emitindo = sim;
    },
    noite(k) { material.uniforms.brilho.value = o.brilho * (0.55 + 0.9 * THREE.MathUtils.clamp(k, 0, 1)); },
    limpar() {
      semNascer();
      dados.clearUpdateRanges(); dados.needsUpdate = true;
      antes.fill(null); resto.fill(0);
    },
    descartar() { objeto.removeFromParent(); geo.dispose(); material.dispose(); },
  };
}

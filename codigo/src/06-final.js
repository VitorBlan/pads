// ===== Final: a teia se acende, a baleia passa sobre Pads, os créditos sobem e aparece a mensagem de Vitu. Depois dela o jogo acaba =====
// FIM.x e z: onde a cena acontece, na margem sul do lago, olhando para Saturno; teia, onda, baleia e cred: segundo em que cada parte começa; frases: quando entra cada frase da mensagem; le: quando aparece o botão
const FIM = { ...CENA, teia: 1.3, onda: 9.1, baleia: 7.2, cred: 15, frases: [.6, 3.8, 8.4, 13.4], le: 18 };
const ROTA = new THREE.CatmullRomCurve3([[-34, 64, 110], [-6, 60, 25], [2, 77, -70], [14, 127, -165], [-2, 153, -240], [-70, 178, -290], [-164, 204, -275], [-280, 205, -150], [-330, 160, 10], [-260, 110, 160], [-120, 74, 200]].map(p => new V3(...p)), true); // volta da baleia, a partir de Pads: passa por cima, sobe entre as ilhas sem encostar em nenhuma (medido em jogo-testes/rota.py), atravessa o céu de lado, dá a volta por trás e passa de novo
const ILHA_FORA = 6, VOLTA = 35; // ilha bem em cima de Pads, fora da vista, que some só nesta cena para a baleia passar; e segundos em cada volta (uns 39 m/s; no jogo ela nada a uns 6)
let fim = null; const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
function limpaMagias() { fimVoo(); for (const s of shots) { scene.remove(s.m); POOL.put(s.m); } shots.length = 0; for (const e of fx) { scene.remove(e.mesh); POOL.put(e.mesh); } fx.length = 0; inFight = 0; shake = 0; hitstop = 0; P.q = null; P.dodge = 0; P.sh = false; P.run = false; P.vel.set(0, 0, 0); for (const k in keys) keys[k] = 0; }
function comecaFim() {
  P.stage = 4; alvo = null; mode = 'fim'; limpaMagias(); $('fade').classList.add('on'); $('hud').classList.add('cena'); Snd.play('santuario');
  setTimeout(() => {
    P.pos.set(FIM.x, groundH(FIM.x, FIM.z), FIM.z); P.yaw = PI; P.inv = 1e9; for (const f of foes) { f.m.root.visible = false; f.el.style.display = 'none'; }
    const m = Math.floor((P.tempo || 0) / 60); $('c-jornada').textContent = `${P.moons.length} de ${MOONS.length} luas encontradas, ${P.kills} ${P.kills == 1 ? 'inimigo vencido' : 'inimigos vencidos'}, ${m < 1 ? 'menos de 1 minuto' : m == 1 ? '1 minuto' : m + ' minutos'} de aventura`;
    fim = { t: 0, y: 0, msg: 0, feixe: 0, onda: 0, canto: 0, n: 0, alt: 0 }; world.teiaU.T.value = -1; world.teiaU.onda.value = -999; world.teiaU.f.value = 1; world.teiaO.visible = true;
    if (composer && pr < Math.min(devicePixelRatio, 1.5)) { FIM.pr = pr; pr = Math.min(devicePixelRatio, 1.5); resize(); } // imagem mais nítida só nesta cena; se faltar força, frame() baixa de novo
    // a baleia vem de trás e passa por cima de Pads
    world.whaleFim = (v, d) => { const u = ((Math.max(0, fim.t - FIM.baleia) / VOLTA) % 1); ROTA.getPointAt(u, v); v.x += FIM.x; v.z += FIM.z; ROTA.getTangentAt(u, d); };
    for (const o of things) if (o.k == 'herb' && Math.hypot(o.x - FIM.x, o.z - FIM.z - 4) < 9) o.m.visible = false; // nada na frente da câmera
    world.whaleR.limpar(); cenaFim(0); $('fade').classList.remove('on');
  }, 420);
}
function cenaFim(dt) {
  const F = fim, t = F.t += dt, C = $('cred'), at = (a, b) => smooth(a, b, t);
  const U = world.teiaU; U.T.value = t - FIM.teia; U.f.value = damp(U.f.value, F.msg ? .55 : t > FIM.cred ? .85 : 1, 1.2, dt); U.onda.value = t < FIM.onda ? -999 : (t - FIM.onda) * 230 - 40; U.alt.value = innerHeight * pr; pads.orb.getWorldPosition(U.mao.value);
  if (!F.onda && t > FIM.onda) { F.onda = 1; Snd.play('nivel'); } // teia pronta: uma onda de luz corre do meio até a beira
  if (!F.feixe && t > FIM.teia - .5) { // Pads lança o primeiro fio, da mão até o meio da teia
    F.feixe = 1; pads.lancar(.75); Snd.nova(); Snd.play('teiaCeu', { at: .4 }); ringFx(P.pos, 7, '#9a6bff', 1.1); ringFx(P.pos, 4, '#d9b8ff', .8, .8); burst(_a.copy(P.pos).setY(P.pos.y + 1), 90, VIO, 6, .16, 1.2, -2);
  }
  if (!F.canto && t > FIM.baleia + .6) { F.canto = 1; Snd.canto(); } if (F.canto == 1 && t > FIM.baleia + 17) { F.canto = 2; Snd.canto(.5); }
  if (t > FIM.teia && Math.random() < dt * 14) { const a = Math.random() * TAU, r = 1 + Math.random() * 7; emit(P.pos.x + Math.cos(a) * r, P.pos.y + .1, P.pos.z + Math.sin(a) * r, 0, .7 + Math.random(), 0, VIO[Math.floor(Math.random() * 3)], .13, 3.5); }
  for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t += dt; if (e.t >= e.d) { scene.remove(e.mesh); POOL.put(e.mesh); fx.splice(i, 1); } else e.fn(e.t / e.d, e.mesh); } updParts(dt);
  pads.pose = 'idle'; pads.cena = 1; pads.speed = 0; pads.escudo(false); pads.root.visible = true; pads.root.position.copy(P.pos); pads.root.rotation.y = P.yaw; pads.update(dt, lv.set(0, 0, 0));
  // câmera: atrás de Pads, sobe o olhar até a teia, acompanha a baleia e depois desce um pouco enquanto os créditos passam. Pads fica à esquerda, os créditos à direita
  const s = quieto ? 1 : at(.5, 7), c = quieto ? 0 : at(FIM.cred - 1, FIM.cred + 9), nar = innerWidth < innerHeight, tras = 3.3 + s * .1 + c * .9, lado = (nar ? .2 : 1.0) + c * (nar ? 0 : .7) + (quieto ? 0 : Math.sin(t * .13) * .25);
  cam.position.set(P.pos.x + lado, 0, P.pos.z + tras); cam.position.y = Math.max(P.pos.y + 1.5 - s * .1, groundH(cam.position.x, cam.position.z) + 1.15); const pi = .03 + s * .13 + (quieto ? 0 : .10 * at(FIM.baleia + 1.5, FIM.baleia + 5) * (1 - at(FIM.baleia + 13, FIM.baleia + 19))); curDist = tras; cam.lookAt(cam.position.x + Math.sin(.03 + c * .05), cam.position.y + Math.tan(pi), cam.position.z - 1); const fv = 58 + s * 9; if (cam.fov != fv) { cam.fov = fv; cam.updateProjectionMatrix(); }
  if (F.msg) { F.msg += dt; while (F.n < 4 && F.msg > FIM.frases[F.n]) { FRASES[F.n++].classList.add('vem'); Snd.play('frase', { v: 1 }); } if (mode == 'fim' && F.msg > FIM.le) fimBotao(); return; }
  if (!F.dica && t > 3) { F.dica = 1; $('pular').classList.add('on'); } if (t > FIM.cred) { const H = innerHeight, tot = H * .92 + (F.alt && F.H == H ? F.alt : (F.H = H, F.alt = $('rolo').offsetHeight)); if (!F.y) C.classList.add('on'); F.y += dt * H / 12.5; $('rolo').style.transform = `translate3d(0,${(H * .92 - F.y).toFixed(1)}px,0)`; if (F.y > tot) mensagem(); }
}
const FRASES = document.querySelectorAll('#end p, #end h2');
// luz e clima só da cena: menos névoa e menos claridade lilás na frente de Saturno, mais contraste, céu mais fundo, e a teia iluminando o vale
function luzFim() { const k = clamp(world.teiaU.T.value / 7) * world.teiaU.f.value, o = clamp((world.teiaU.onda.value + 40) / 200) * Math.exp(-Math.max(0, fim.t - FIM.onda - 1) * .8); world.shaft = .00035; world.scene.fog.density = world.wU.fogD.value = .0013; world.wU.top.value.setRGB(.006, .007, .040); world.wU.hor.value.setRGB(.030, .026, .105); world.scene.fog.color.copy(world.wU.hor.value); world.sun.color.setRGB(.72, .66, 1); world.sun.intensity = 1.5 + k * .9 + o * 1.6; world.hemi.color.setRGB(.10, .08, .24); world.hemi.intensity = 2.8 + k * 2.2 + o * 3; }
// a mensagem fica sozinha na tela; o botão só aparece depois do tempo de ler. Pular os créditos leva até ela
function mensagem() { if (!fim || fim.msg) return; fim.msg = .001; if (fim.t < FIM.onda + 3) fim.t = FIM.onda + 3; $('cred').classList.remove('on'); $('pular').classList.remove('on'); $('end').classList.add('on'); Snd.play('carinho'); }
function fimBotao() { mode = 'end'; $('b-end').classList.add('on'); document.exitPointerLock?.(); document.body.classList.remove('imersivo'); setTimeout(() => mode == 'end' && $('b-end').focus(), 700); }
addEventListener('keydown', e => { if (mode != 'fim') return; e.preventDefault(); if (!e.repeat && fim && fim.t > 3 && ['Space', 'Enter', 'NumpadEnter'].includes(e.code)) mensagem(); });
// Jogar de novo: tudo volta ao começo, sem recarregar a página
function recomeca() {
  limpaMagias(); fim = null; world.whaleFim = null; world.whaleR.limpar(); world.teiaO.visible = false; if (FIM.pr) { pr = Math.min(pr, FIM.pr); FIM.pr = 0; resize(); } $('end').classList.remove('on'); $('b-end').classList.remove('on'); FRASES.forEach(e => e.classList.remove('vem')); $('cred').classList.remove('on'); $('hud').classList.remove('cena'); $('toasts').replaceChildren(); $('boss').classList.remove('on');
  for (const k in P) if (!(k in P0)) delete P[k]; Object.assign(P, novoP()); alvo = null; escudoM.material.map = escudoTex[0]; pads.cast = null; pads.dead = 0; pads.hurt = 0; pads.orbK = 1; dist = curDist = 4.3;
  if (boss) { scene.remove(boss.m.root); boss.el.remove(); foes.splice(foes.indexOf(boss), 1); boss = null; }
  for (const f of foes) { Object.assign(f, { hp: f.d.hp, st: 'idle', tm: Math.random() * 3, root: 0, back: 0, goal: null, atkCd: 0, golpe: 1 + Math.random() * 2, spd: 0, fl: 0, dois: 0 }); f.kb.set(0, 0, 0); f.m.dead = 0; f.m.rear = 0; f.m.roar = 0; f.pos.copy(f.home); f.pos.y = groundH(f.pos.x, f.pos.z); f.m.root.position.copy(f.pos); f.m.root.visible = true; }
  for (const o of things) if (o.k == 'herb') { o.back = 0; o.m.visible = true; } part.l.fill(0); part.vivas = 1; uiT = 0; mode = 'menu'; start();
}
$('b-end').onclick = () => { if (mode == 'end') recomeca(); };
Object.assign(window.jogo, { mensagem, recomeca, comecaFim, FIM }); Object.defineProperty(window.jogo, 'fim', { get: () => fim });

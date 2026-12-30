/* Cara do Robô AVENTOR (Júlio 29/12: "mexe a boca como se estivesse falando, piscando o olho… naturalmente").
   O mesmo desenho aprovado do robô (img/robo): cabeça e corpo separados, e os olhos e a boca de luzinhas desenhados por cima.
   Bocas, olhos (abertos, piscando e sorrindo ^ ^), sobrancelhas e cabeça seguem o vídeo que o Júlio mandou ("deixa igual").
   A boca segue o som verdadeiro: no Android vem do RoboVoz.java (window.onRobo); sem isso, é imitada pelo texto. */
const RoboCara = (() => {
  const W = 960, H = 470, PV = [456, 356], INC = -10.8 * Math.PI / 180, OLHOS = [[359, 216.6], [499.6, 189.8]], SOBR = [[343, 150], [490, 119]], BOCA = [434.8, 255];
  const im = {}, st = { fala: null, pensa: false, pisca: 0, prox: 0, abre: 0, vida: 0, boca: 'riso', trocou: 0, pedida: '', quieta: 0, b: [40, -10, 5, 12, 2, 0, 5, 5, 5, 2], ri: false, vaiRir: false, olho: [0, 0], alvo: [0, 0], proxOlho: 0 };
  let raf = 0, espera = 0, led = null, ult = 0;
  const agora = () => performance.now();
  function carrega() { if (im.c) return; for (const [k, f] of [['c', 'robo-cabeca'], ['t', 'robo-tronco']]) { const i = new Image(); i.onload = () => { i.ok = true; acorda(); }; i.src = (window.__img || (n => 'img/' + n))(f + '.webp'); im[k] = i; } }
  const telas = () => [...document.querySelectorAll('canvas.robocara')].filter(c => c.offsetWidth > 0);
  const html = () => '<canvas class="robocara" width="' + W + '" height="' + H + '"></canvas>';
  const suave = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);

  /* boca imitada: uma abertura por sílaba, fechada na pontuação */
  function imita(t) {
    let b = '', l = ''; for (const c of (t || '').normalize('NFD').toLowerCase()) {
      if (/[aeiouyаеиоуыэюяіїєαεηιουω]/.test(c)) { b += /[aаяα]/.test(c) ? '78' : /[eoеоэ]/.test(c) ? '56' : '34'; l += /[ouоуω]/.test(c) ? '11' : /[ieиеі]/.test(c) ? '88' : '55'; }
      else if (/[.!?;:]/.test(c)) { b += '00000000'; l += '55555555'; } else if (/[,]/.test(c)) { b += '0000'; l += '5555'; } else if (/[mbpмбп]/.test(c)) { b += '0'; l += '5'; } else if (/\p{L}/u.test(c)) { b += '2'; l += '5'; } else if (c === ' ') { b += '1'; l += '5'; } }
    return { b, l };
  }
  function boca(n) {
    const f = st.fala; if (!f || f.parada) return [0, 5];
    const i = (n - f.t0) / 40; if (i < 0) return [0, 5]; if (i >= f.b.length) return [0, 5];
    const a = Math.floor(i), q = i - a, v = (s, d) => (+(s[a] || d)) * (1 - q) + (+(s[a + 1] || d)) * q; return [v(f.b, 0), v(f.l, 5)];
  }

  /* Bocas do vídeo do Júlio (29/12), uma por som. Fora: [meia largura, y dos cantos, y do meio em cima, y do meio em baixo, bico dos cantos]; depois o mesmo para o buraco escuro */
  const B = {
    riso: [41, -10, 4.5, 12.5, 2, 0, 5, 5, 5, 2], cheia: [40, -10, 1, 21, 1.7, 0, 8, 8, 8, 1.7], aberta: [40, -10, 1, 26, 1.5, 33, -5, 6, 19, 1.5], dentes: [38, -9, -3, 22, 1.6, 44, -4, 5, 11, 2],
    barras: [29, -2, -9, 21, .9, 46, 1, -2, 8, 2], anel: [19, 4, -15, 23, 1, 12, 4, -7, 15, 1], labios: [24, 4, -10, 18, 1.1, 14, 4, -1, 8, 1], junta: [23, 4, -8, 17, 1.1, 19, 3, 3, 5.5, 1], bola: [16, 4, -11, 19, 1, 0, 4, 4, 4, 1],
  };
  const parecida = { aberta: 'dentes', cheia: 'aberta', barras: 'dentes', anel: 'labios', labios: 'anel', dentes: 'barras' };
  function qualBoca(n, a, l) {                        // que boca combina com o som de agora
    if (!st.fala || st.fala.parada) return 'riso';
    if (a < .9) { if (!st.quieta) st.quieta = n; return n - st.quieta > 70 ? 'riso' : 'junta'; } st.quieta = 0;
    if (l < 1.6) return a > 3 ? 'anel' : 'bola';
    if (l < 2.6) return a > 4.5 ? 'aberta' : a > 1.8 ? 'labios' : 'junta';
    if (l < 6) return a > 4 ? 'aberta' : a > 1.6 ? 'cheia' : 'barras';
    return a > 3 ? 'dentes' : 'barras';
  }
  function anda(n) {
    const dt = Math.min(.1, (n - ult) / 1000 || .033); ult = n;
    const falando = !!(st.fala && !st.fala.parada), [a, l] = boca(n), ab = Math.min(1, Math.max(0, (a - 1) / 6.5));
    st.abre += (ab - st.abre) * (1 - Math.exp(-dt / (ab > st.abre ? .03 : .055)));
    st.vida += ((falando ? 1 : 0) - st.vida) * (1 - Math.exp(-dt / .35));
    /* a boca troca de desenho como no vídeo: rápido, mas cada uma fica pelo menos 75 ms; a mesma por muito tempo varia */
    let q = qualBoca(n, a, l); if (q === st.pedida && q !== 'riso' && q === st.boca && n - st.trocou > 190 && parecida[q]) q = parecida[q]; else st.pedida = q;
    if (q !== st.boca && n - st.trocou > 75) { st.boca = q; st.trocou = n; }
    const k = 1 - Math.exp(-dt / .026), alvo = B[st.boca]; for (let i = 0; i < 10; i++) st.b[i] += (alvo[i] - st.b[i]) * k;
    /* olhos: pisca, e de vez em quando fica um pouco a sorrir com os olhos (^ ^); a troca acontece com o olho fechado */
    if (n > st.prox) {
      st.pisca = n; const riu = st.ri; st.conta = riu ? 0 : (st.conta || 0) + 1; st.vaiRir = !riu && !st.pensa && (falando ? st.conta > 1 : Math.random() < .1);
      st.prox = n + (st.vaiRir ? 1300 + Math.random() * 1300 : Math.random() < .15 ? 330 : 1500 + Math.random() * 1900);
    }
    if (n - st.pisca > 80 && n - st.pisca < 400) st.ri = st.vaiRir;
    if (n > st.proxOlho) { st.alvo = st.pensa ? [5, -7] : Math.random() < .55 ? [0, 0] : [(Math.random() - .5) * 9, (Math.random() - .5) * 5]; st.proxOlho = n + 900 + Math.random() * 2200; }
    for (let i = 0; i < 2; i++) st.olho[i] += (st.alvo[i] - st.olho[i]) * (1 - Math.exp(-dt / .06));
    if (st.fala && !st.fala.parada && !st.fala.nativa && n - st.fala.t0 > st.fala.b.length * 40) st.fala = null;
  }
  const palpebra = n => { const x = (n - st.pisca) / 230; return x < 0 || x > 1 ? 1 : x < .35 ? 1 - suave(x / .35) : x < .45 ? 0 : suave((x - .45) / .55); };

  /* contorno de uma boca: cantos bicudos (sorriso) ou redondos (ô) */
  function contorno(g, w, c, t, b, p) { g.beginPath(); for (let i = 0; i <= 48; i++) { const f = i / 24 * Math.PI, x = -Math.cos(f) * w, s = Math.pow(Math.abs(Math.sin(f)), p); const y = c + ((i <= 24 ? t : b) - c) * s; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }
  function rosto(n) {                                   // luzinhas: desenha cheio e marca a grelha de pontos por cima
    if (!led) { led = document.createElement('canvas'); led.width = W; led.height = H; const p = document.createElement('canvas'); p.width = p.height = 4; const x = p.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.74)'; x.fillRect(0, 0, 4, 4); x.fillStyle = '#000'; x.beginPath(); x.arc(2, 2, 1.75, 0, 7); x.fill(); led.p = p; }
    const g = led.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(230, 80, 360, 240);
    const cor = '#7fe6ff', pal = palpebra(n); g.lineCap = 'round'; g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = cor;
    const em = ([x, y], f) => { g.save(); g.translate(x, y); g.rotate(INC); f(); g.restore(); };
    OLHOS.forEach(p => em(p, () => {
      g.translate(st.olho[0], st.olho[1]);
      if (st.ri || pal < .1) {                          // ^ ^ (ou só a linha do olho fechado)
        const u = st.ri ? pal : 0, alto = 7 + 20 * u, gr = 4.5 + 7 * u, y = 12 + 3 * u; g.beginPath(); for (let i = 0; i <= 24; i++) { const f = i / 24 * Math.PI, x = -Math.cos(f) * 37, yy = y - alto * Math.pow(Math.sin(f), .8 + .1 * u); i ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.lineWidth = gr; g.lineCap = 'butt'; g.stroke(); g.lineCap = 'round'; return;
      }
      const px = st.olho[0] * .35, py = st.olho[1] * .35, sy = pal < .45 ? .45 + .55 * pal / .45 : 1; g.translate(0, (1 - sy) * 14); g.scale(1, sy);
      g.beginPath(); g.arc(0, 0, 39, 0, 2 * Math.PI); g.moveTo(px + 19, py); g.arc(px, py, 19, 0, 2 * Math.PI); g.fill('evenodd');
      if (pal < .98) { const topo = -14 + 56 * pal; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, topo + 120, 120, 0, 2 * Math.PI); g.fill(); g.globalCompositeOperation = 'source-over'; }   // a pálpebra sobe de baixo, como no vídeo
    }));
    const sobe = -st.vida * st.abre * 5 - (st.pensa ? 4 : 0) + (st.ri ? -2 : (1 - pal) * 4);
    SOBR.forEach(p => em(p, () => { g.lineWidth = 5.6; g.beginPath(); g.moveTo(-31, 12 + sobe * .6); g.quadraticCurveTo(-3, -17 + sobe * 1.3, 31, 8 + sobe * .6); g.stroke(); }));
    em(BOCA, () => { const b = st.b; contorno(g, b[0], b[1], b[2], b[3], b[4]); g.fill(); if (b[5] > 2) { g.globalCompositeOperation = 'destination-out'; contorno(g, b[5], b[6], b[7], b[8], b[9]); g.fill(); g.globalCompositeOperation = 'source-over'; } });
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.fillStyle = g.createPattern(led.p, 'repeat'); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    return led;
  }
  function desenha(c, n) {
    if (!im.c || !im.c.ok || !im.t.ok) return;
    const x = c.getContext('2d'), v = st.vida, s = n / 1000;
    const gira = v * (.025 + Math.sin(s * 2.1) * .055 + Math.sin(s * 3.7 + 1) * .02), y = v * Math.sin(s * 2.6) * 2 + v * st.abre * 2;   // inclina a cabeça para os dois lados
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.drawImage(im.t, 405, 358, 95, 12, 405, 336, 95, 26);   // o pescoço continua por trás do queixo
    x.save(); x.translate(PV[0], PV[1] + y); x.rotate(gira); x.translate(-PV[0], -PV[1]); x.drawImage(im.c, 0, 0); x.shadowColor = '#0a7cff'; x.shadowBlur = 16; x.drawImage(rosto(n), 0, 0); x.shadowBlur = 0; x.restore();
    x.drawImage(im.t, 0, 0);
  }
  function passo() {
    raf = 0; const cs = telas(); if (!cs.length || document.hidden) { if (!cs.length && !st.fala) return; espera = setTimeout(acorda, 500); return; }
    const n = agora(); if (n - ult < 30) { raf = requestAnimationFrame(passo); return; }
    anda(n); cs.forEach(c => desenha(c, n));
    /* parado só acorda para piscar ou mexer os olhos (não gasta nem esquenta); a falar, 30 vezes por segundo */
    const mexe = st.fala || st.pensa || st.vida > .02 || st.abre > .02 || n - st.trocou < 300 || n - st.pisca < 300 || Math.hypot(st.alvo[0] - st.olho[0], st.alvo[1] - st.olho[1]) > .3;
    if (mexe) raf = requestAnimationFrame(passo); else espera = setTimeout(acorda, Math.max(40, Math.min(st.prox, st.proxOlho) - n));
  }
  function acorda() { clearTimeout(espera); if (!raf) raf = requestAnimationFrame(passo); }
  const fala = (b, l, ms, nativa) => { st.pensa = false; st.fala = { b, l: l || '', t0: agora() - (ms || 0), nativa: !!nativa }; acorda(); };
  return {
    html, monta() { carrega(); ult = 0; acorda(); }, fala, imita,
    finge(t) { const x = imita(t); fala(x.b, x.l, -250); return x.b.length * 40; },
    pensa(on) { st.pensa = !!on; st.proxOlho = 0; acorda(); },
    pausa() { if (st.fala && !st.fala.parada) { st.fala.parada = true; acorda(); } },
    segue(ms) { if (st.fala) { st.fala.parada = false; st.fala.t0 = agora() - ms; acorda(); } },
    cala() { st.fala = null; acorda(); }, estado: st, _quadro(c, n) { anda(n); desenha(c, n); }, _pronto: () => im.c && im.c.ok && im.t.ok,
  };
})();
export default RoboCara;

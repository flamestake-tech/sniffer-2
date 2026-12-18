// ===== Rolagens (Ordem 2) =====
// Teste: rola o dado do atributo + o dado da perícia e soma. DT padrão 7.
// Dados bônus: no máximo 4 dados rolados, somando no máximo 3 (os maiores).
// Crítico: 2+ dados com o mesmo valor, e esse valor ≥ 6. Falha crítica: todos os dados tiram 1.
const FALHA_CRITICA = [
  ['Vexame', 'Descreva a ação do personagem de um jeito vergonhoso. Sem efeito em regras além da falha.'],
  ['Machucado', 'Seu Físico desce um passo até o fim da cena.'],
  ['Desatenção', 'Sua Mente desce um passo até o fim da cena.'],
  ['Irritação', 'Sua Emoção desce um passo até o fim da cena.'],
  ['Acidente', 'Você perde 1d4 PV.'],
  ['Frustração', 'Você perde 1d4 PD.'],
  ['Perda', 'Um item que você carrega, ou um espaço de compra livre, se perde.'],
  ['Sem efeito extra', 'Nenhum efeito adicional.'],
];

const Dados = {
  d(f) { return 1 + Math.floor(Math.random() * f); },

  // Expressão livre: "2d8+3", "1d20+1d6-2", "4d6"
  expr(txt) {
    let s = String(txt || '').replace(/\s+/g, '').toLowerCase();
    const mm = s.match(/^(.+?)[*x](\d+)$/);
    if (mm) { const b = this.expr(mm[1]); return b && { total: b.total * num(mm[2]), det: '(' + b.det + ')×' + num(mm[2]) }; }
    if (!s || !/^[0-9d+\-]+$/.test(s)) return null;
    const termos = s.match(/[+\-]?[^+\-]+/g); if (!termos) return null;
    let total = 0; const det = [];
    for (let t of termos) {
      const sinal = t[0] === '-' ? -1 : 1; t = t.replace(/^[+\-]/, '');
      if (t.includes('d')) {
        let [n, f] = t.split('d'); n = n === '' ? 1 : num(n); f = num(f);
        if (!f || n > 200 || f > 1000) return null;
        const r = Array.from({ length: n }, () => this.d(f));
        total += sinal * r.reduce((a, b) => a + b, 0);
        det.push((sinal < 0 ? '-' : (det.length ? '+' : '')) + '[' + r.join(', ') + ']');
      } else { total += sinal * num(t); det.push((sinal < 0 ? '-' : '+') + num(t)); }
    }
    return { total, det: det.join('').replace(/^\+/, '') };
  },

  // Transforma "2d8", "1d6+1d8", "d10+d12+2" em uma lista de dados [{f}] e um fixo
  listaDeTexto(txt) {
    const s = String(txt || '').replace(/\s+/g, '').toLowerCase(); if (!s) return null;
    const termos = s.match(/[+\-]?[^+\-]+/g) || []; const dados = []; let fixo = 0;
    for (let t of termos) {
      const neg = t[0] === '-'; t = t.replace(/^[+\-]/, '');
      if (t.includes('d')) { let [n, f] = t.split('d'); n = n === '' ? 1 : num(n); f = num(f); if (!f || n > 8) return null; for (let i = 0; i < n; i++) dados.push({ f, rot: 'd' + f }); }
      else fixo += (neg ? -1 : 1) * num(t);
    }
    return dados.length ? { dados, fixo } : null;
  },

  // Teste do Ordem 2. dados: [{ f, rot }]; fixo: número somado; dt: dificuldade (opcional)
  // pavor: faces do dado de pavor (0 = sem pavor). Ele rola junto, não soma e anula os dados
  // com resultado MENOR que o dele (empate não anula). O anulado sai só da soma: continua valendo
  // para RA, RB e crítico. Tudo anulado = falha crítica com valor 0. Não conta no limite de 4 dados.
  teste({ dados, fixo = 0, dt = null, critMin = 6, pavor = 0 }) {
    let aviso = '';
    if (dados.length > 4) { aviso = 'Máximo de 4 dados por teste: os extras foram ignorados.'; dados = dados.slice(0, 4); }
    const vals = dados.map(x => ({ f: num(x.f), rot: x.rot || ('d' + x.f), v: this.d(num(x.f) || 4), tipo: x.tipo || '' }));
    const r = { valores: vals, fixo: num(fixo), dt, aviso };
    if (num(pavor)) r.pavor = { f: num(pavor), v: this.d(num(pavor)) };
    this._avaliar(r, critMin);
    if (r.falhaCritica) { const k = this.d(8); r.efeitoFalha = [k].concat(FALHA_CRITICA[k - 1]); }
    return r;
  },
  _avaliar(t, critMin = 6) {
    const vals = t.valores, pv = t.pavor ? t.pavor.v : 0;
    vals.forEach(x => x.anulado = !!pv && x.v < pv);
    // soma os 3 maiores entre os que não foram anulados
    const ord = vals.map((x, i) => [x.v, i]).filter(([, i]) => !vals[i].anulado).sort((a, b) => b[0] - a[0]);
    const usados = new Set(ord.slice(0, 3).map(x => x[1]));
    vals.forEach((x, i) => x.usado = usados.has(i));
    const todosAnulados = !!pv && vals.length > 0 && vals.every(x => x.anulado);
    t.total = todosAnulados ? 0 : vals.filter(x => x.usado).reduce((s, x) => s + x.v, 0) + num(t.fixo);
    const vs = vals.map(x => x.v);
    t.ra = Math.max(...vs); t.rb = Math.min(...vs);
    const cont = {}; vs.forEach(v => cont[v] = (cont[v] || 0) + 1);
    t.falhaCritica = vs.every(v => v === 1) || todosAnulados;
    t.critico = !t.falhaCritica && Object.entries(cont).some(([v, n]) => n >= 2 && +v >= critMin);
    t.todosAnulados = todosAnulados;
    t.pavorVencido = !!t.pavor && t.pavor.v === 1;
    t.sucesso = t.dt == null ? null : (t.falhaCritica ? false : t.critico ? true : t.total >= t.dt);
    return t;
  },

  // Recalcula total, RA, RB e críticos depois de mudar valores de dados (análise, prontidão etc.)
  recalcular(t, critMin = 6, dt) {
    if (dt !== undefined) t.dt = dt;
    this._avaliar(t, critMin);
    if (!t.falhaCritica) delete t.efeitoFalha;
    else if (!t.efeitoFalha) { const k = this.d(8); t.efeitoFalha = [k].concat(FALHA_CRITICA[k - 1]); }
    return t;
  },

  // Resolve um dano como "RA+2", "RB", "RA", "1d6", "RA+5"
  dano(txt, t) {
    const s = String(txt || '').replace(/\s+/g, '').toUpperCase();
    const m = s.match(/^(RA|RB)([+\-]\d+)?$/);
    if (m) return { total: Math.max(0, (m[1] === 'RA' ? t.ra : t.rb) + num(m[2] || 0)), det: `${m[1]} ${m[1] === 'RA' ? t.ra : t.rb}${m[2] ? ' ' + m[2].replace(/([+\-])/, '$1 ') : ''}` };
    const e = this.expr(s.toLowerCase()); return e ? { total: Math.max(0, e.total), det: e.det } : null;
  },
};

// Desenho de um dado com o número (d4 triângulo, d6 quadrado, d8 losango, d10 pipa, d12 pentágono, d20 hexágono)
function dadoSVG(f, txt, cor = 'currentColor', cls = '', cheio = false) {
  f = num(f) || 4; const t = txt == null ? f : txt;
  const forma = {
    4: ['<path d="M12 2.2 22.4 20.6H1.6z"/>', 16.6],
    6: ['<rect x="3" y="3" width="18" height="18" rx="1.6"/>', 15.6],
    8: ['<path d="M12 1.2 22.8 12 12 22.8 1.2 12z"/>', 15.6],
    10: ['<path d="M12 1.2 22.4 10.4 12 22.8 1.6 10.4z"/>', 14.2],
    12: ['<path d="M12 1.4 22.6 9.1 18.6 21.6H5.4L1.4 9.1z"/>', 15.8],
    20: ['<path d="M12 1.2 21.8 6.6v10.8L12 22.8 2.2 17.4V6.6z"/>', 15.6],
  }[f] || ['<circle cx="12" cy="12" r="10.5"/>', 15.6];
  const tam = String(t).length > 1 ? 8.6 : 10.5;
  if (cheio) return `<svg class="dado-svg cheio ${cls}" viewBox="0 0 24 24" aria-label="d${f}"><g fill="${cor}" stroke="${cor}" stroke-width="1" stroke-linejoin="round">${forma[0]}</g><text x="12" y="${forma[1] - .2}" text-anchor="middle" font-size="${tam - .6}" fill="#0a0e16" font-family="'Archivo Black',Roboto,system-ui,sans-serif">${esc(t)}</text></svg>`;
  return `<svg class="dado-svg ${cls}" viewBox="0 0 24 24" aria-label="d${f}"><g fill="${cor}" fill-opacity=".16" stroke="${cor}" stroke-width="1.6" stroke-linejoin="round">${forma[0]}</g><text x="12" y="${forma[1]}" text-anchor="middle" font-size="${tam}" font-weight="700" fill="${cor}" font-family="Roboto,system-ui,sans-serif">${esc(t)}</text></svg>`;
}

// Exibe e publica rolagens
const Rolagens = {
  skinPadrao: { nome: 'Lápis Lazuli', cor: '#0055cc' },
  // Selos de resultado
  selos(t) {
    const s = [];
    if (t.falhaCritica) s.push('<span class="selo-r s-fc">FALHA CRÍTICA</span>');
    else if (t.critico) s.push('<span class="selo-r s-cr">CRÍTICO</span>');
    if (t.sucesso === true && !t.critico) s.push('<span class="selo-r s-ok">SUCESSO</span>');
    if (t.sucesso === false && !t.falhaCritica) s.push('<span class="selo-r s-no">FALHA</span>');
    return s.join('');
  },
  chips(t) {
    const pav = t.pavor ? `<span class="chip-d pavor" title="Dado de pavor (d${t.pavor.f}): anula os dados menores que ele${t.pavor.v === 1 ? ' — saiu 1, o medo passou' : ''}">${dadoSVG(t.pavor.f, t.pavor.v, '#c0303a', '', true)}<small>PAVOR</small></span>` : '';
    return (t.valores || []).map(x => `<span class="chip-d ${x.usado ? '' : 'fora'} ${x.anulado ? 'anulado' : ''} ${x.tipo}" title="${esc(x.rot)} (d${x.f})${x.anulado ? ' — anulado pelo pavor' : ''}">${dadoSVG(x.f, x.v, x.tipo === 'sangue' ? '#d4333b' : x.tipo === 'bonus' ? '#a9c4f2' : '#5A8AE6', '', true)}<small>${esc(x.rot)}</small></span>`).join('') + pav + (t.fixo ? `<span class="chip-fixo">${t.fixo > 0 ? '+' : ''}${t.fixo}</span>` : '');
  },
  linhaTxt(t) { return (t.valores || []).map(x => `${x.rot} ${x.v}${x.anulado ? ' (anulado)' : ''}`).join(' + ') + (t.pavor ? ` · Pavor d${t.pavor.f}: ${t.pavor.v}` : '') + (t.fixo ? ` ${t.fixo > 0 ? '+' : '−'} ${Math.abs(t.fixo)}` : '') + ` · RA ${t.ra} · RB ${t.rb}${t.dt != null ? ' · DT ' + t.dt : ''}`; },
  mostrar(r) {
    if (typeof tocarDado === 'function') tocarDado();
    const c = UI.toastBox(); const t = document.createElement('div'); t.className = 'toast-roll o2';
    const sk = r.skin || this.skinPadrao; t.style.setProperty('--skin', sk.cor && sk.cor.startsWith('#') ? sk.cor : '#5a8ae6');
    if (r.tipo === 'o2' || r.tipo === 'ataque2') {
      const tt = r.teste;
      const fal = tt.efeitoFalha ? `<div class="tr-fc"><b>${tt.efeitoFalha[0]}. ${esc(tt.efeitoFalha[1])}:</b> ${esc(tt.efeitoFalha[2])}</div>` : '';
      const dano = r.tipo === 'ataque2' && r.dano ? `<div class="cel dano"><b>${r.dano.total}</b><small>DANO</small><div class="tip">${esc(r.dano.tip)}</div></div>` : '';
      t.innerHTML = `${hexSkin(sk)}<div class="tr-main"><div class="tr-tit">${esc(r.titulo)}${this.selos(tt)}</div><div class="tr-chips">${this.chips(tt)}</div><div class="tr-rarb">RA ${tt.ra} · RB ${tt.rb}${tt.dt != null ? ' · DT ' + tt.dt : ''}${r.nota ? ' · ' + esc(r.nota) : ''}</div>${tt.todosAnulados ? '<div class="tr-av">O pavor anulou todos os dados.</div>' : ''}${tt.pavorVencido ? '<div class="tr-pav">O dado de pavor saiu 1: o medo passou.</div>' : ''}${fal}${tt.aviso ? `<div class="tr-av">${esc(tt.aviso)}</div>` : ''}</div>
        <div class="tr-res2"><div class="cel ${tt.critico ? 'crit' : ''} ${tt.falhaCritica ? 'fcrit' : ''}"><b>${tt.total}</b><small>${r.tipo === 'ataque2' ? 'ATAQUE' : 'TOTAL'}</small></div>${dano}</div><button class="icon-btn x">${IC.x}</button>`;
    } else {
      t.innerHTML = `${hexSkin(sk)}<div><div class="tr-tit">${esc(r.titulo)}</div><div class="tr-det">${esc(r.det)}</div></div><div class="tr-eq">=</div><div class="tr-res">${r.total}</div><button class="icon-btn x">${IC.x}</button>`;
    }
    $('.x', t).onclick = () => t.remove();
    c.appendChild(t); setTimeout(() => t.classList.add('sai'), 6700); setTimeout(() => t.remove(), 7000);
    while (c.children.length > 4) c.firstChild.remove();
  },
  async publicar(campanhaId, r) {
    this.mostrar(r);
    if (!campanhaId) return;
    try { await DB.add('campaigns/' + campanhaId + '/rolls', Object.assign({ t: Date.now(), uid: DB.user.uid }, r)); } catch (e) { console.warn(e); }
  },
  // Card na lista de resultados (log da ficha e escudo do mestre)
  card(r) {
    const sk = r.skin || this.skinPadrao;
    let corpo;
    if (r.tipo === 'o2' || r.tipo === 'ataque2') {
      const tt = r.teste || {};
      corpo = `<div class="t"><b>${esc(r.titulo)} ${this.selos(tt)}</b><small>${esc(this.linhaTxt(tt))}</small>${tt.efeitoFalha ? `<small>Falha crítica: ${esc(tt.efeitoFalha[1])}</small>` : ''}${r.dano ? `<small>Dano: ${esc(r.dano.tip)}</small>` : ''}</div>`
        + (r.tipo === 'ataque2' && r.dano ? `<div class="ad"><div><b>${tt.total}</b><small>ATAQUE</small></div><div><b>${r.dano.total}</b><small>DANO</small></div></div>` : `<span class="eq">=</span><span class="r">${tt.total}</span>`);
    } else {
      corpo = `<div class="t"><b>${esc(r.titulo)}</b><small>${esc(r.det)}</small>${r.expr ? `<small>${esc(r.expr)}</small>` : ''}</div><span class="eq">=</span><span class="r">${r.total}</span>`;
    }
    return `<div class="res-item"><div class="autor">${esc(r.autor)}${r.privado ? '<span class="res-priv">privado</span>' : ''}</div><div class="res-card" style="${r.destaque ? 'border-color:#fff' : ''}">${hexSkin(sk)}${corpo}</div><div class="res-data">${horaBR(r.t)}</div></div>`;
  },
};

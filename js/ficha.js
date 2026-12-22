// ===== Ficha do agente (Ordem 2) =====

// ---------- Ataques ----------
// Ataques = armas equipadas + ataques criados + ataque desarmado
function bonusVocacaoArma(a, arma) {
  const ap = !!a.vocacaoAprimorada;
  if (a.vocacao === 'Militar' && ARMAS_FOGO.includes(arma.nome)) return ap ? 4 : 2;
  if (a.vocacao === 'Guerreiro' && arma.classe === 'Marcial' && !arma.distancia) return ap ? 4 : 2;
  return 0;
}
function ataquesDoAgente(a) {
  const doInv = (a.inventario || []).filter(i => i.tipoItem === 'arma' && i.equipado).map(i => {
    const esp = i.especiais || [];
    const bonus = num(i.bonus) + esp.filter(e => e === 'Afiada' || e === 'Cruel').length + bonusVocacaoArma(a, i);
    return { id: 'inv-' + i.id, invId: i.id, nome: i.nome, pericia: i.distancia ? 'pontaria' : 'luta', dano: bonus ? 'RA+' + bonus : 'RA',
      atk: num(i.atk) + esp.filter(e => e === 'Certeira' || e === 'Precisa').length, critMin: esp.includes('Ameaçadora') ? 5 : (num(i.critMin) || 6),
      tracos: (i.tracos || []).concat(esp), tracosHB: i.tracosHB || [], municao: i.municao || '', desc: i.desc || '', doInventario: true };
  });
  const voc = a.vocacao === 'Lutador' ? (a.vocacaoAprimorada ? 'RA+3' : 'RA+1') : 'RB';
  const desarmado = { id: 'desarmado', nome: 'Ataque desarmado', pericia: 'luta', dano: voc, atk: 0, critMin: 6, tracos: [], desc: 'Ataques desarmados somam a RB no dano (em vez da RA).', fixo: true };
  return [...doInv, ...(a.ataques || []), ...(a.esconderDesarmado ? [] : [desarmado])];
}
// Pacote de munição de uma arma: pelo nome escrito na arma, pelo campo "Para a arma" do pacote, ou o primeiro pacote sem dono
function pacoteDe(a, at) {
  const pacs = (a.inventario || []).filter(i => i.tipoItem === 'municao'); if (!pacs.length) return null;
  const n = normal(at.municao || ''), arma = normal(at.nome);
  return (n && pacs.find(i => normal(i.nome) === n || normal(i.arma) === n)) || pacs.find(i => normal(i.arma) === arma) || pacs.find(i => !normal(i.arma)) || null;
}

// PA efetiva de um ritual, conforme versão, afinidade e predileto
function paRitual(a, r, versao) {
  let pa = num(r.pa) + (versao === 1 ? num(r.paDiscente || 5) : versao === 2 ? num(r.paVerdadeiro || 10) : 0);
  if (a.afinidade && a.afinidade === r.elemento && num(a.nex) >= 50) pa -= num(a.nex) >= 99 ? 10 : 5;
  if (r.predileto) pa -= 5;
  return Math.max(1, pa - num(r.paOutros));
}
const limiteRituais = a => Math.floor(valorAttr(a, 'men') / 2);

const Ficha = {
  a: null, id: null, aba: 'COMBATE', editAttr: false, podeEditar: true, souMestre: false, _t: null, _unsub: null, _sujo: false, logLocal: [], secao: 'info',
  mods: { bonus: [], dt: '', sangue: false }, ultimo: null,

  async abrir(id, root) {
    try { this.logLocal = JSON.parse(localStorage.getItem('sniff3r2-log-' + id)) || []; } catch (e) { this.logLocal = []; }
    this.id = id; this.secao = document.documentElement.classList.contains('modo-pip') ? 'attr' : 'info'; this.aba = 'COMBATE'; this.editAttr = false; this.mods = { bonus: [], dt: '', sangue: false }; this.ultimo = null;
    root.innerHTML = '<div class="vazio" style="text-align:center">Carregando ficha…</div>';
    let a = null;
    try { a = await DB.get('agents/' + id); }
    catch (e) {
      if (e && (e.code === 'sem-resposta' || e.code === 'unavailable')) {
        root.innerHTML = '<div class="vazio" style="text-align:center;line-height:1.6">O servidor não respondeu. Confira a internet e tente de novo.<br><br><button class="btn tentar">Tentar de novo</button></div>';
        $('.tentar', root).onclick = () => this.abrir(id, root); return;
      }
      root.innerHTML = '<div class="vazio" style="text-align:center">Esta ficha é privada ou não existe mais.</div>'; return;
    }
    if (!a) {
      const local = DB.modo === 'local';
      root.innerHTML = `<div class="wrap"><div class="vazio" style="text-align:center;max-width:520px;margin:40px auto;line-height:1.6"><b style="font-size:16px;color:#fff">Ficha não encontrada</b><br>${local ? 'Por enquanto as fichas ficam salvas só no aparelho (e no navegador) onde foram criadas. Se você criou essa ficha em outro aparelho, ela não aparece aqui. Para levar fichas de um aparelho para outro, use “Exportar backup” em Ver Perfil (menu do seu avatar) e depois “Importar backup” no outro aparelho.' : 'Essa ficha foi apagada ou o link está errado.'}<br><br><button class="btn ir-ag">Ir para meus Agentes</button></div></div>`;
      $('.ir-ag', root).onclick = () => location.hash = '#/agentes';
      return;
    }
    if (!a.skinEscolhida && (!a.skin || a.skin.nome === 'Ametista')) { a.skin = { nome: 'Lápis Lazuli', cor: '#0055cc' }; DB.update('agents/' + id, { skin: a.skin }).catch(() => {}); }
    let camp = null; if (a.campanhaId) { try { camp = await DB.get('campaigns/' + a.campanhaId); } catch (e) {} }
    this.souMestre = !!(camp && camp.owner === DB.user.uid);
    this.mapaUrl = camp ? linkSeguro(camp.mapa) : '';
    const dono = a.owner === DB.user.uid;
    if (a.config && a.config.privada && !dono && !this.souMestre) { root.innerHTML = '<div class="vazio" style="text-align:center">Esta ficha é privada.</div>'; return; }
    if (!Designar.podeVer(a, camp && camp.owner)) { root.innerHTML = '<div class="vazio" style="text-align:center">Esta é uma ficha de agente da campanha. Só o mestre e o jogador que está com ela podem abrir.</div>'; return; }
    this.podeEditar = !!(dono || (a.config.mestreEdita && this.souMestre) || a.config.todosEditam);
    this.a = Object.assign(novoAgente(), a); delete this.a.id;
    this._posse = this._pegarPosse(a);
    this.root = root; this.render();
    this._unsub && this._unsub();
    this._unsub = DB.watchDoc('agents/' + id, d => {
      if (!d || App.rotaAtual !== 'ficha' || this.id !== id) return;
      const donoAntes = (this._posse || {}).owner; this._posse = this._pegarPosse(d);
      if (d.owner !== donoAntes) {   // a ficha mudou de dono (designada, devolvida, recolhida)
        const cfg = d.config || {};
        this.podeEditar = !!(d.owner === DB.user.uid || (cfg.mestreEdita && this.souMestre) || cfg.todosEditam);
        this._sujo = false; clearTimeout(this._t);
        this.a = Object.assign(novoAgente(), d); delete this.a.id; this.render(); return;
      }
      // Permissão muda na hora se o dono ligar/desligar "mestre pode editar" ou "qualquer pessoa edita"
      const cfgN = d.config || {}, pode = !!(d.owner === DB.user.uid || (cfgN.mestreEdita && this.souMestre) || cfgN.todosEditam);
      if (pode !== this.podeEditar) { this.podeEditar = pode; this._sujo = false; clearTimeout(this._t); this.a = Object.assign(novoAgente(), d); delete this.a.id; this.render(); return; }
      if (this._sujo) return;
      const ae = document.activeElement; if (ae && this.root.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return;
      const novo = Object.assign(novoAgente(), d); delete novo.id;
      // O Firestore devolve os campos em outra ordem: compara sem ligar para a ordem, senão a ficha
      // inteira era redesenhada depois de cada salvamento (dava uma "piscada" no celular)
      if (!mesmosDados(novo, this.a)) { const y = window.scrollY; this.a = novo; this.render(); window.scrollTo(0, y); }
    });
    App.aoSair = () => { this._unsub && this._unsub(); this._unsub = null; this.salvarJa(); };
  },

  salvar() { if (!this.podeEditar) return; this._sujo = true; clearTimeout(this._t); this._t = setTimeout(() => this.salvarJa(), 450); },
  // Campos de posse/campanha: a ficha nunca grava por cima do que está no banco (podem mudar por fora, ex.: designar agente)
  CAMPOS_POSSE: ['owner', 'mestre', 'daCampanha', 'designadoPara', 'designadoNome', 'pedidoPor', 'pedidoNome', 'campanhaId', 'campanhaNome'],
  _pegarPosse(d) { const o = {}; this.CAMPOS_POSSE.forEach(k => { if (d[k] !== undefined) o[k] = d[k]; }); return o; },
  salvarJa() { if (!this._sujo) return; clearTimeout(this._t); this._sujo = false; if (!this.podeEditar) return; return DB.set('agents/' + this.id, Object.assign({}, this.a, this._posse || {})).catch(e => UI.toast('Erro ao salvar: ' + e.message)); },

  // ---------- Rolagens ----------
  rolar(r) { r.autor = this.a.nome || 'Agente'; r.agenteId = this.id; r.skin = this.a.skin; r.t = Date.now(); this.logLocal.push(r); this.logLocal = this.logLocal.slice(-60); try { localStorage.setItem('sniff3r2-log-' + this.id, JSON.stringify(this.logLocal)); } catch (e) {} if (!this.a.campanhaId && this._pintarLog) this._pintarLog(this.logLocal); Rolagens.publicar(this.a.campanhaId, r); },
  // Monta e rola um teste: dado do atributo + dado da perícia + bônus da próxima rolagem
  testar({ titulo, attr, pericia, dados, fixo = 0, dt, critMin = 6, tipo = 'o2', dano, nota, semMods, semPavor, passoExtra = 0, extras = [] }) {
    const a = this.a; const lista = [];
    if (dados) lista.push(...dados);
    else {
      const p = pericia ? periciaDe(a, pericia) : null;
      const at = attr || (p ? p.attr : 'fis');
      lista.push({ f: valorAttr(a, at), rot: ATTR_NOME[at].slice(0, 3).toUpperCase(), tipo: 'attr' });
      if (p) { const f = passoDado(p.d, num(p.passo) + num(passoExtra), num(p.d) >= 20); lista.push({ f, rot: p.nome, tipo: 'per' }); }
      else lista.push({ f: valorAttr(a, at), rot: ATTR_NOME[at].slice(0, 3).toUpperCase(), tipo: 'attr' });
    }
    (extras || []).forEach(x => lista.push(x));
    if (!semMods) {
      this.mods.bonus.forEach(f => lista.push({ f, rot: '+d' + f, tipo: 'bonus' }));
      const af = afinidadeInfo(a); if (this.mods.sangue && af && af.el === 'Sangue') lista.push({ f: af.dado, rot: 'Sangue', tipo: 'sangue' });
    }
    const t = Dados.teste({ dados: lista, fixo, dt: dt === undefined ? (this.mods.dt === '' ? null : num(this.mods.dt) || null) : dt, critMin, pavor: semPavor ? 0 : num(a.pavor) });
    const r = { tipo, titulo, teste: t, nota: nota || '' };
    if (dano) r.dano = dano(t);
    const sangue = t.valores.find(x => x.tipo === 'sangue');
    if (sangue && sangue.v === t.ra) r.nota = (r.nota ? r.nota + ' · ' : '') + 'O dado de sangue foi a RA: catástrofe sangrenta!';
    this.rolar(r);
    this.ultimo = { r, critMin, dt: t.dt, danoFn: dano };
    if (!semMods && (this.mods.bonus.length || this.mods.sangue)) { this.mods.bonus = []; this.mods.sangue = false; this.renderMods(); }
    this.aposTeste(t);
    if (t.pavorVencido && num(a.pavor) && this.podeEditar) { a.pavor = 0; this.salvar(); this.renderStats(); UI.toast('O dado de pavor saiu 1: o medo passou.'); }
    return t;
  },
  // ---------- Ficha destacada (janela flutuante) ----------
  // Chrome, Edge e Firefox 151+: Document Picture-in-Picture (fica sempre por cima, como vídeo).
  // Outros navegadores: pop-up comum. A janela carrega a própria ficha (?pip=1) num iframe; esta aba
  // mostra um aviso para não haver duas cópias editando a mesma ficha ao mesmo tempo.
  async destacar() {
    const id = this.id, nome = this.a.nome || 'Ficha';
    const url = location.origin + location.pathname + '?pip=1&t=' + Date.now() + '#/ficha/' + id;
    this.salvarJa();
    const voltar = () => { if (location.hash.replace(/^#\//, '') === 'ficha/' + id) App.rota(); };
    if (window.documentPictureInPicture) {
      try {
        const w = await documentPictureInPicture.requestWindow({ width: 440, height: 800 });
        w.document.title = nome + ' — Sniff3r 2';
        w.document.body.style.cssText = 'margin:0;background:#07090d;overflow:hidden';
        const f = w.document.createElement('iframe');
        f.src = url; f.title = nome; f.allow = 'clipboard-write';
        f.style.cssText = 'border:0;width:100vw;height:100vh;display:block';
        w.document.body.append(f);
        w.addEventListener('pagehide', voltar);
        return this.avisoDestacada(() => w.close());
      } catch (e) { console.warn('Picture-in-Picture falhou, usando pop-up', e); }
    }
    const w = window.open(url, 'sniff3r2-ficha-' + id, 'popup,width=440,height=800');
    if (!w) return UI.toast('O navegador bloqueou a janela. Libere os pop-ups deste site e tente de novo.');
    const t = setInterval(() => { if (w.closed) { clearInterval(t); voltar(); } }, 700);
    this.avisoDestacada(() => w.close(), true);
  },
  avisoDestacada(fechar, popup) {
    this._unsub && this._unsub(); this._unsub = null;
    const root = this.root; if (!root) return;
    root.innerHTML = `<div class="destacada"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7h-8v6h8V7zm2-4H3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H3V5h18v14z"/></svg>
      <h2>${esc(this.a.nome || 'Ficha')} está na janela ${popup ? 'separada' : 'flutuante'}</h2>
      <p>${popup ? 'Este navegador não tem janela flutuante, então a ficha abriu numa janela separada. Deixe ela ao lado do mapa (ou em outro monitor).' : 'Ela fica por cima das outras janelas: abra o mapa e continue jogando. Arraste a janelinha e mude o tamanho como quiser.'}</p>
      <button class="fcm-btn trazer">Trazer a ficha de volta</button></div>`;
    $('.trazer', root).onclick = () => { try { fechar(); } catch (e) {} App.rota(); };
  },

  // ---------- Dado de pavor (playtest beta) ----------
  pavorAjustar(d) {
    const a = this.a, PAS = [0, 4, 6, 8, 10, 12]; let i = PAS.indexOf(num(a.pavor)); if (i < 0) i = 0;
    if (d > 0) a.pavor = num(a.pavor) ? PAS[Math.min(PAS.length - 1, i + 1)] : 6;   // receber: começa em d6; de novo, +1 passo
    else a.pavor = PAS[Math.max(0, i - 1)];
    this.salvar(); this.renderStats();
  },
  pavorGastar(tipo) {
    const a = this.a, f = num(a.pavor); if (!f) return;
    const custo = tipo === 'controlar' ? 1 : 5;
    if (tipo === 'controlar' && f <= 4) return UI.toast('O pavor já está no menor dado (d4).');
    if (num(a.pd.a) < custo) return UI.toast(`PD insuficiente: precisa de ${custo} PD.`);
    a.pd.a = num(a.pd.a) - custo;
    if (tipo === 'controlar') { a.pavor = passoDado(f, -1); UI.toast(`Pavor controlado (−1 PD): agora é d${a.pavor}.`); }
    else { this.mods.bonus.push(f); a.pavor = 0; this.renderMods(); UI.toast(`Pavor abraçado (−5 PD): +d${f} na próxima rolagem.`); }
    this.salvar(); this.renderStats();
  },
  pavorAjuda() {
    UI.modal({ titulo: 'Dado de pavor', classe: 'pequeno', corpo: `<div class="pav-ajuda">
      <p>Efeitos de medo dão um <b>dado de pavor</b>. Ele começa em <b>d6</b>; se receber o efeito de novo, aumenta um passo (até d12).</p>
      <p>Ele rola junto em <b>todo teste</b>, mas não soma: <b>anula os dados com resultado menor que o dele</b> (empate não anula). O dado anulado sai só da soma, mas continua valendo para RA, RB e crítico. Se todos forem anulados, o teste é uma <b>falha crítica</b> com valor 0. O pavor não conta no limite de 4 dados.</p>
      <p><b>Vencendo o pavor.</b> Se o dado de pavor tirar 1, o efeito termina (a ficha tira sozinha).</p>
      <p><b>Controlando o pavor.</b> Antes de um teste, gaste 1 PD para diminuir o dado de pavor em um passo.</p>
      <p><b>Abraçando o pavor.</b> Antes de um teste, gaste 5 PD para transformar o dado de pavor em um dado bônus nesse teste. O medo acaba.</p>
      <p class="fonte-hb">Regra do playtest beta do Ordem 2.</p></div>` });
  },
  // O ímpeto (e a análise) agora são marcados à mão: o mestre pode mudar a DT, então a ficha não decide sozinha se foi falha.
  aposTeste() {},
  rolarPericia(id) { const p = periciaDe(this.a, id); this.testar({ titulo: p.nome, pericia: id }); },
  rolarAtributo(k) { const f = valorAttr(this.a, k); this.testar({ titulo: ATTR_NOME[k] + ' (atributo puro)', dados: [{ f, rot: ATTR_NOME[k].slice(0, 3).toUpperCase(), tipo: 'attr' }, { f, rot: ATTR_NOME[k].slice(0, 3).toUpperCase(), tipo: 'attr' }] }); },
  rolarLivre(expr) {
    const lst = Dados.listaDeTexto(expr);
    if (lst && lst.dados.length <= 4 && /^[\sd0-9+\-]+$/i.test(expr)) return this.testar({ titulo: 'Rolagem livre', dados: lst.dados, fixo: lst.fixo, semMods: true, semPavor: true, dt: null });
    const r = Dados.expr(expr); if (!r) return UI.toast('Expressão inválida. Use algo como 2d6+3.');
    this.rolar({ tipo: 'teste', titulo: 'Resultado', det: r.det, expr, total: r.total });
  },
  // Ataque: passos fixos do ataque + passos do botão na hora + efeitos dos traços homebrew.
  // Efeitos "perguntar na hora" abrem uma janelinha antes de rolar.
  _passoAtk: {},
  rolarAtaque(at, rajada) {
    const ctx = { a: this.a, id: this.id, root: this.root, pe: this.podeEditar, log: this.logLocal };
    const ef = TracosHB.efeitos(at), manual = num(this._passoAtk[at.id]);
    const ir = marcados => {
      const antes = { a: this.a, id: this.id, root: this.root, pe: this.podeEditar, log: this.logLocal };
      Object.assign(this, { a: ctx.a, id: ctx.id, root: ctx.root, podeEditar: ctx.pe, logLocal: ctx.log });
      try { this._rolarAtaque(at, rajada, [...ef.sempre, ...marcados], manual); }
      finally { Object.assign(this, { a: antes.a, id: antes.id, root: antes.root, podeEditar: antes.pe, logLocal: antes.log }); }
      if (manual) { delete this._passoAtk[at.id]; $$(`[data-atkp="${at.id}"] b`).forEach(b => { b.textContent = 'passo'; b.parentElement.classList.remove('on'); }); }
    };
    if (!ef.perguntar.length) return ir([]);
    const corpo = document.createElement('div');
    corpo.innerHTML = `<p style="margin:0 0 10px;font-size:13px;color:#bbb">Marque o que vale neste ataque:</p>${ef.perguntar.map((t, i) => `<label class="cond-atk"><input type="checkbox" data-c="${i}"><span><b>${esc(t.efeito.condicao || t.nome)}</b><small>${esc(TracosHB.textoEfeito(t).split(' · ')[0])} · ${esc(t.nome)}</small></span></label>`).join('')}`;
    const m = UI.modal({ titulo: at.nome, corpo, classe: 'pequeno', rodape: '<button class="btn-txt cancel">Cancelar</button><button class="btn ok">Rolar</button>' });
    $('.cancel', m.el).onclick = () => m.fechar();
    $('.ok', m.el).onclick = () => { const mk = ef.perguntar.filter((t, i) => $(`[data-c="${i}"]`, corpo).checked); m.fechar(); ir(mk); };
  },
  _rolarAtaque(at, rajada, efeitos, manual) {
    const a = this.a, p = periciaDe(a, at.pericia || 'luta');
    const tr = at.tracos || [];
    let passo = num(at.passo) + num(manual), fixo = num(at.atk), danoB = 0; const extras = [], notas = [];
    if (num(at.passo)) notas.push(`${num(at.passo) > 0 ? '+' : ''}${num(at.passo)} passo do ataque`);
    if (num(manual)) notas.push(`${num(manual) > 0 ? '+' : ''}${num(manual)} passo na hora`);
    efeitos.forEach(t => {
      const e = t.efeito, v = num(e.valor), rot = e.quando === 'perguntar' ? (e.condicao || t.nome) : t.nome;
      if (e.tipo === 'passo') { passo += v; notas.push(`${rot}: ${v > 0 ? '+' : ''}${v} passo`); }
      if (e.tipo === 'dado') { extras.push({ f: num(e.dado) || 4, rot, tipo: 'bonus' }); notas.push(`${rot}: +1d${num(e.dado) || 4}`); }
      if (e.tipo === 'bonus') { fixo += v; notas.push(`${rot}: ${v > 0 ? '+' : ''}${v} no teste`); }
      if (e.tipo === 'dano') { danoB += v; notas.push(`${rot}: ${v > 0 ? '+' : ''}${v} no dano`); }
    });
    const dBase = passoDado(p.d, num(p.passo), num(p.d) >= 20), dNovo = passoDado(p.d, num(p.passo) + passo, num(p.d) >= 20);
    if (passo) notas.unshift(`${p.nome} d${dBase} → d${dNovo}${passo > 0 && dNovo === dBase ? ' (já no máximo)' : ''}`);
    const danoFn = t => {
      let d = Dados.dano(rajada ? String(at.dano).replace(/^RA/i, 'RB') : at.dano, t) || { total: 0, det: '' };
      let tip = `${rajada ? String(at.dano).replace(/^RA/i, 'RB') : at.dano} → ${d.det}`, total = d.total;
      if (tr.includes('Explosiva')) { const max = t.valores.find(x => x.v === x.f); if (max) { const e = Dados.d(max.f); total += e; tip += ` + explosão d${max.f}=${e}`; } }
      if (danoB) { total += danoB; tip += ` ${danoB > 0 ? '+' : ''}${danoB} (traço)`; }
      return { total, tip };
    };
    const vezes = rajada ? 2 : 1;
    for (let i = 0; i < vezes; i++) this.testar({ titulo: at.nome + (rajada ? ` (rajada ${i + 1}/2)` : ''), pericia: at.pericia || 'luta', fixo, critMin: at.critMin || 6, tipo: 'ataque2', dano: danoFn, dt: null, nota: notas.length ? notas.join(' · ') : p.nome, passoExtra: passo, extras });
  },

  // ---------- Render ----------
  render() {
    const a = this.a, r = this.root;
    const perfil = PERFIS[a.perfil];
    r.innerHTML = `<div class="estado-slot"></div><div class="ficha o2" data-sec="${this.secao}"${a.corFicha ? ` style="--roxo:${esc(a.corFicha)}"` : ''}${corClara(a.corFicha) ? ' data-clara' : ''}>
      <div class="ficha-topo">
        <button class="ficha-foto" data-act="foto">${a.foto ? `<img src="${esc(a.foto)}">` : `<div class="avatar-vazio" style="width:100%;height:100%">+</div>`}</button>
        <div class="info-cols">
          <div class="info-line"><h3>PERSONAGEM</h3><input class="sheet-input" data-k="nome" value="${esc(a.nome)}"></div>
          <div class="info-line"><h3>JOGADOR</h3><input class="sheet-input" data-k="jogador" value="${esc(a.jogador)}"></div>
          <div class="info-line"><h3>PERFIL</h3><input class="sheet-input sel-perfil" data-sel="perfil" list="lista-perfis" value="${esc(a.perfil || '')}" placeholder="Executor, Analista, Vigilante…" autocomplete="off" style="${perfil ? `color:${perfil.cor};font-weight:700` : ''}"><datalist id="lista-perfis">${Object.keys(PERFIS).map(k => `<option value="${k}">`).join('')}</datalist></div>
          <div class="info-line"><h3>VOCAÇÃO</h3><input class="sheet-input" data-sel="vocacao" list="lista-vocacoes" value="${esc(a.vocacao || '')}" placeholder="Escolha ou digite" autocomplete="off"><datalist id="lista-vocacoes">${VOCACOES.map(v => `<option value="${esc(v.nome)}">${v.hb ? 'homebrew' : ''}</option>`).join('')}</datalist></div>
        </div>
      </div>
      <div class="ficha-tools">
        <button class="log-btn" data-act="log" title="Rolagens">${IC.log}</button>
        ${a.campanhaId ? `<a class="camp-link" href="#/campanha/${a.campanhaId}">Campanha: <b>${esc(a.campanhaNome || 'Ver')}</b></a>` : '<span class="camp-link">Sem campanha</span>'}
        <span class="esp"></span>
        <button class="btn-person so-edicao" data-act="cena" title="Esvazia ímpeto e análise e zera os testes de lesão e trauma">Fim de cena</button>
        <button class="btn-person" data-act="skins">Personalização</button>
        <button class="icon-btn" data-act="mapa" title="Mapa da campanha">${IC.mapa}</button><button class="icon-btn" data-act="calc" title="Calculadora">${IC.calc}</button><button class="icon-btn" data-act="mecanicas" title="Mecânicas úteis">${IC.livro}</button>
        <button class="icon-btn destacar" data-act="pip" title="Destacar ficha: abre numa janela flutuante, por cima do mapa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7h-8v6h8V7zm2-4H3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H3V5h18v14z"/></svg></button>
        <button class="icon-btn" data-act="share" title="Compartilhar">${IC.share}</button>
        <button class="icon-btn" data-act="config" title="Configurações">${IC.gear}</button>
      </div>
      <div class="col-stats"></div>
      <div class="col-pericias"></div>
      <div class="col-tabs"></div>
    </div>
    <div class="mob-fabs"><button class="fab fab-log" data-act="log" aria-label="Resultados">${IC.log}</button><button class="fab fab-sec" data-act="secoes" aria-label="Seções da ficha">${IC.grade}</button></div>`;
    this.renderStats(); this.renderPericias(); this.renderAba();
    $$('input[data-k], textarea[data-k]', r).forEach(i => i.oninput = () => { a[i.dataset.k] = i.value; this.salvar(); });
    $$('[data-sel]', r).forEach(s => s.onchange = () => {
      const k = s.dataset.sel; let val = s.value.trim();
      // Digitou o nome de um perfil ou vocação conhecido (sem ligar pra maiúsculas e acentos)? Usa o nome certinho.
      const conhecidos = k === 'perfil' ? Object.keys(PERFIS) : k === 'vocacao' ? VOCACOES.map(v => v.nome) : [];
      const achou = conhecidos.find(n => normal(n) === normal(val)); if (achou) val = achou;
      if (s.value !== val) s.value = val;
      a[k] = val;
      if (k === 'perfil') { a.impeto = 0; a.analise = 0; s.style.color = PERFIS[s.value] ? PERFIS[s.value].cor : ''; s.style.fontWeight = PERFIS[s.value] ? 700 : ''; }
      aplicarMaximos(a); this.salvar(); this.renderStats(); if (this.aba === 'HABILIDADES' || this.aba === 'INVENTÁRIO' || this.aba === 'COMBATE') this.renderAba();
    });
    $$('[data-act]', r).forEach(b => b.onclick = () => this.acao(b.dataset.act));
    this.aplicarPermissao(r);
  },
  aplicarPermissao(el) {
    if (this.podeEditar) return;
    $$('input, textarea, select', el).forEach(i => { if (!i.classList.contains('livre')) i.readOnly = i.disabled = true; });
    $$('.so-edicao', el).forEach(b => b.classList.add('hide'));
  },

  abrirMapa() {
    const a = this.a;
    const modal = html => UI.modal({ titulo: 'Mapa da campanha', corpo: `<div style="font-size:14px;line-height:1.6">${html}</div>`, classe: 'pequeno' });
    if (!a.campanhaId) return modal('Este agente não está em uma campanha. Entre numa campanha (ou peça para o mestre adicionar você) para acessar o mapa da mesa.');
    if (this.mapaUrl) { const w = window.open(this.mapaUrl, '_blank', 'noopener'); if (!w) modal(`<a class="btn btn-mapa" href="${esc(this.mapaUrl)}" target="_blank" rel="noopener">${IC.mapa}Abrir o mapa</a>`); return; }
    DB.get('campaigns/' + a.campanhaId).then(c => {
      this.mapaUrl = c ? linkSeguro(c.mapa) : '';
      if (this.mapaUrl) modal(`<a class="btn btn-mapa" href="${esc(this.mapaUrl)}" target="_blank" rel="noopener">${IC.mapa}Abrir o mapa</a>`);
      else modal('O mestre ainda não colocou o link do mapa nesta campanha.');
    }).catch(() => UI.toast('Não consegui abrir a campanha.'));
  },
  async acao(act) {
    const a = this.a;
    if (act === 'foto') { if (!this.podeEditar) return; const img = await UI.escolherImagem(300); if (img) { a.foto = img; this.salvar(); this.render(); } }
    if (act === 'pip') return this.destacar();
    if (act === 'share') { const url = location.href.split('#')[0] + '#/ficha/' + this.id; navigator.clipboard && navigator.clipboard.writeText(url); UI.toast('Link da ficha copiado.'); }
    if (act === 'skins') this.modalSkins();
    if (act === 'mecanicas') Mecanicas.modal();
    if (act === 'calc') Calculadora.modal();
    if (act === 'mapa') this.abrirMapa();
    if (act === 'config') this.modalConfig();
    if (act === 'cena') this.fimDeCena();
    if (act === 'log') return this.gavetaLog();
    if (act === 'secoes') this.navSecoes();
  },
  fimDeCena() {
    const a = this.a; if (!this.podeEditar) return;
    a.impeto = 0; a.analise = 0; a.lesoes = 0; a.traumas = 0; a.pdTemp = 0;
    const habs = (a.habilidades || []).map(h => normal(h.nome));
    if (a.perfil === 'Executor' && habs.includes('impeto fervilhante')) { const h = a.habilidades.find(x => normal(x.nome) === 'impeto fervilhante'); a.impeto = Math.min(impetoMax(a), h && h.aprimorada ? 2 : 1); }
    if (a.perfil === 'Analista' && habs.includes('analise instintiva')) a.analise = Math.min(analiseMax(a), 2);
    const af = afinidadeInfo(a);
    if (af && af.el === 'Energia' && af.caos) { const k = Dados.d(6); a.afin.caos = k + ' — ' + CAOS_ENERGIA[k - 1][num(a.nex) >= 99 ? 2 : num(a.nex) >= 80 ? 1 : 0]; UI.toast('Condição caótica (d6 = ' + k + '): ' + CAOS_ENERGIA[k - 1][0]); }
    this.salvar(); this.renderStats(); UI.toast('Nova cena: ímpeto, análise e testes de lesão e trauma zerados.');
  },

  // Moribundo (0 PV): ficha em tons de cinza. Morto: ficha toda em preto e branco.
  atualizarEstado() {
    const a = this.a, f = $('.ficha.o2', this.root), slot = $('.estado-slot', this.root); if (!f || !slot) return;
    const est = estadoAgente(a);
    f.classList.toggle('est-moribundo', est === 'moribundo'); f.classList.toggle('est-morto', est === 'morto');
    if (slot.dataset.est === est) return;
    slot.dataset.est = est;
    const ed = this.podeEditar;
    slot.innerHTML = !est ? '' : est === 'moribundo'
      ? `<div class="estado-banner mori"><div><b>MORIBUNDO</b><span>0 PV: teste de lesão (Físico + Vigor, DT 7, +3 por teste na cena). Sucesso: inconsciente e moribundo, com teste de morte no fim de cada rodada. Falha: tabela de lesão. Falha crítica: morte.</span></div>${ed ? `<div class="eb-acoes"><button class="eb-b" data-est="lesao">Rolar tabela de lesão</button><button class="eb-b escuro" data-est="morrer">Morreu</button></div>` : ''}</div>`
      : `<div class="estado-banner morto"><div><b>MORTO</b><span>${esc(a.nome || 'Este agente')} não resistiu.</span></div>${ed ? `<div class="eb-acoes"><button class="eb-b" data-est="reviver">Desfazer</button></div>` : ''}</div>`;
    $$('[data-est]', slot).forEach(b => b.onclick = () => {
      const k = b.dataset.est;
      if (k === 'lesao') return this.rolarTabelaLesao();
      if (k === 'morrer') return this.marcarMorto(true);
      if (k === 'reviver') return this.marcarMorto(false);
    });
  },
  marcarMorto(v) {
    if (!this.podeEditar) return;
    const fazer = () => { this.a.morto = v; this.salvar(); this.atualizarEstado(); UI.toast(v ? `${this.a.nome || 'O agente'} morreu.` : 'Morte desfeita.'); };
    if (!v) return fazer();
    const m = UI.modal({ titulo: 'Marcar como morto?', classe: 'pequeno', corpo: `<p style="font-size:14px;line-height:1.6;margin:0">A ficha fica toda em preto e branco, aqui, na lista de agentes e no escudo do mestre. Dá para desfazer depois.</p>`, rodape: `<button class="btn-txt cancel">Cancelar</button><button class="btn btn-red ok">Morreu</button>` });
    $('.cancel', m.el).onclick = () => m.fechar();
    $('.ok', m.el).onclick = () => { m.fechar(); fazer(); };
  },
  rolarTabelaLesao() {
    const a = this.a, d = Dados.d(20), bonus = patamarIdx(a.nivel), tot = d + bonus, [, nome, efeito] = lesaoDe(tot);
    this.rolar({ tipo: 'teste', titulo: 'Tabela de lesão: ' + nome, det: `1d20 (${d})${bonus ? ' + ' + bonus + ' do patamar' : ''} = ${tot}. ${efeito}`, total: tot });
    if (tot <= 4) {
      const m = UI.modal({ titulo: 'Morte súbita', classe: 'pequeno', corpo: `<p style="font-size:14px;line-height:1.6;margin:0">A tabela deu <b>${tot}</b>: morte súbita. Marcar ${esc(a.nome || 'o agente')} como morto? (O mestre tem a palavra final.)</p>`, rodape: `<button class="btn-txt cancel">Agora não</button><button class="btn btn-red ok">Morreu</button>` });
      $('.cancel', m.el).onclick = () => m.fechar();
      $('.ok', m.el).onclick = () => { m.fechar(); a.morto = true; this.salvar(); this.atualizarEstado(); };
    }
  },
  atualizarBarra(k) {
    const v = this.a[k]; if (!v) return;
    if (k === 'pv') setTimeout(() => this.atualizarEstado());
    $$(`.pt[data-pt="${k}"]`, this.root).forEach(b => b.classList.toggle('on', +b.dataset.i < v.a));
    const inp = $(`input[data-bv="${k}"][data-c="a"]`, this.root); if (inp && document.activeElement !== inp) inp.value = v.a;
  },
  // Atributos no estilo da ficha oficial: nome em serifa condensada + dado preenchido com o valor
  htmlAtributos(edit) {
    const a = this.a;
    const linhas = ATRIBUTOS.map((x, i) => {
      const f = valorAttr(a, x.id);
      const dado = edit
        ? `<select class="attr-sel" data-ai="${x.id}" aria-label="${x.nome}">${DADOS.map(d => `<option value="${d}" ${d === f ? 'selected' : ''}>d${d}</option>`).join('')}</select>`
        : dadoSVG(f, f, 'var(--roxo)', 'attr-dado', true);
      return edit
        ? `<div class="attr-l a${i}"><span class="an">${x.nome.toUpperCase()}</span>${dado}</div>`
        : `<button class="attr-l a${i}" data-attr="${x.id}" title="${x.nome}: d${f}, ${ESCALA_ATRIBUTO[f] || ''}. Clique para rolar."><span class="an">${x.nome.toUpperCase()}</span>${dado}</button>`;
    }).join('');
    return `<div class="attr-bloco"><div class="attr-fita">ATRIBUTOS</div><div class="attr-lista ${edit ? 'edit' : ''}">${linhas}</div><button class="icon-btn attr-edit-btn so-edicao" data-act2="editattr" title="Editar atributos">${IC.lapis}</button></div>`;
  },
  htmlPavor() {
    const f = num(this.a.pavor);
    return `<div class="pavor-bloco ${f ? 'ativo' : ''}">
      <div class="pav-esq"><span class="pav-tit">PAVOR</span><button class="pav-help" data-pav="ajuda" title="Como funciona o dado de pavor" aria-label="Ajuda do dado de pavor">?</button></div>
      <div class="pav-ctl"><button class="pav-b so-edicao" data-pav="-" title="Diminuir / tirar o pavor (mestre ou cura)" aria-label="Diminuir pavor">−</button>
        <span class="pav-dado" title="${f ? 'Dado de pavor: d' + f : 'Sem pavor'}">${f ? dadoSVG(f, 'd' + f, '#c0303a', '', true) : dadoSVG(8, '–', '#6a3a40')}</span>
        <button class="pav-b so-edicao" data-pav="+" title="Receber pavor (começa em d6; de novo, +1 passo)" aria-label="Receber pavor">+</button></div>
      ${f ? `<div class="pav-acoes so-edicao"><button class="pav-g" data-pav="controlar" title="Antes de um teste: −1 passo no dado de pavor" ${f <= 4 ? 'disabled' : ''}>Controlar <small>1 PD</small></button><button class="pav-g" data-pav="abracar" title="Antes de um teste: vira um dado bônus d${f} e o medo acaba">Abraçar <small>5 PD</small></button></div>` : '<div class="pav-vazio">Sem pavor</div>'}
    </div>`;
  },
  renderStats() {
    const a = this.a, el = $('.col-stats', this.root); if (!el) return;
    aplicarMaximos(a);
    // PV e PD como na ficha oficial: etiqueta, valor e quadradinhos (cheio = ponto que ainda resta)
    const barra = (k, rot, titulo) => { const v = a[k], n = Math.max(0, Math.min(150, num(v.m)));
      return `<div class="pts-row" data-pk="${k}" title="${titulo}"><span class="pts-tag">${rot}</span>
        <div class="pts-num"><input class="pa-i" type="number" data-bv="${k}" data-c="a" value="${v.a}" aria-label="${titulo} atual"><span class="pts-bar">/</span><input class="pm-i" type="number" data-bv="${k}" data-c="m" value="${v.m}" title="Máximo calculado; use Configurações para somar bônus" aria-label="${titulo} máximo"></div>
        <div class="pts-pm"><button data-bar="${k}" data-d="1" title="+1 ${rot}" aria-label="Mais 1 ${rot}">+</button><button data-bar="${k}" data-d="-1" title="−1 ${rot}" aria-label="Menos 1 ${rot}">−</button></div>
        <span class="pts-div"></span>
        <div class="pts-grid" style="--cols:${Math.max(1, Math.min(Math.ceil(n / 2), 10))}">${Array.from({ length: n }, (_, i) => `<button class="pt ${i < v.a ? 'on' : ''}" data-pt="${k}" data-i="${i}" aria-label="${i + 1}"></button>`).join('')}</div></div>`; };
    const pat = patamarDe(a.nivel);
    const dtL = 7 + 3 * num(a.lesoes), dtT = 7 + 3 * num(a.traumas);
    const pa = a.armadura || { a: 0, m: 0 };
    el.innerHTML = `
      ${this.htmlAtributos(this.editAttr)}
      <div class="info-row1 o2">
        <div class="box-lbl"><div class="dd"><button class="box" data-act2="nivel" style="min-width:38px">${num(a.nivel) || 1}</button></div><h4>NÍVEL</h4></div>
        <div class="box-lbl"><div class="box larga-p">${pat.nome}</div><h4>PATAMAR</h4></div>
        <div class="box-lbl"><div class="dd"><button class="box nex-btn" data-act2="nex">${num(a.nex)}%</button></div><h4>NEX</h4></div>
        <div class="box-lbl"><div class="dd"><button class="box" data-act2="dist" style="min-width:84px">${esc(a.distribuicao || 'Equilibrado')}</button></div><h4>PV / PD</h4></div>
      </div>
      <div class="pts-bloco">${barra('pv', 'PV', 'Pontos de vida')}${barra('pd', 'PD', 'Pontos de determinação')}</div>
      <div class="pd-temp">PD temporários <input type="number" class="sheet-input" data-n="pdTemp" value="${num(a.pdTemp)}"></div>
      ${this.htmlPavor()}
      <div class="recurso-slot"></div>
      <div class="o2-row">
        <div class="pa-box" title="${esc(REGRAS_ARMADURA)}"><div class="escudo">${IC.escudo}<span>${pa.a}</span></div><div><h3>ARMADURA</h3><div class="pa-pts">${Array.from({ length: pa.m }, (_, i) => `<button class="pa-pt ${i < pa.a ? 'on' : ''}" data-pa="${i}" title="Gastar 1 ponto: reduz um dano em 10"></button>`).join('') || '<small>Equipe uma armadura no inventário</small>'}</div></div></div>
        <div class="lt-box"><button class="lt" data-lt="lesoes" title="Ao chegar a 0 PV ou sofrer dano com 0 PV: teste de Vigor"><b>LESÃO</b><small>Vigor · DT ${dtL}</small></button><button class="lt" data-lt="traumas" title="Ao chegar a 0 PD ou sofrer dano emocional com 0 PD: teste de Disciplina"><b>TRAUMA</b><small>Disciplina · DT ${dtT}</small></button></div>
      </div>
      <div class="fim-cena-mob so-edicao"><button class="fcm-btn" data-act="cena"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>Fim de cena</button><small>Zera ímpeto, análise, PD temporários e testes de lesão e trauma</small></div>
      <div class="afin-slot"></div>
      <div class="info-line caixa-line"><h3>RESISTÊNCIAS</h3><div class="caixa-wrap"><textarea class="sheet-input caixa-info" rows="1" data-t="resistencias">${esc(a.resistencias)}</textarea><button class="caixa-grip" title="Aumentar / diminuir" aria-label="Aumentar ou diminuir a caixa"></button></div></div>
      <div class="info-line caixa-line"><h3>PROFICIÊNCIAS</h3><div class="caixa-wrap"><textarea class="sheet-input caixa-info" rows="1" data-t="proficiencias">${esc(a.proficiencias)}</textarea><button class="caixa-grip" title="Aumentar / diminuir" aria-label="Aumentar ou diminuir a caixa"></button></div></div>`;

    $$('[data-attr]', el).forEach(b => b.onclick = () => this.rolarAtributo(b.dataset.attr));
    $$('[data-ai]', el).forEach(s => s.onchange = () => { a.attrs[s.dataset.ai] = num(s.value); aplicarMaximos(a); this.salvar(); this.renderStats(); this.renderPericias(); if (this.aba === 'INVENTÁRIO' || this.aba === 'VÍNCULOS' || this.aba === 'RITUAIS') this.renderAba(); });
    $$('[data-act2]', el).forEach(b => b.onclick = e => { e.stopPropagation();
      const k = b.dataset.act2;
      if (k === 'editattr') { this.editAttr = !this.editAttr; this.renderStats(); }
      if (!this.podeEditar) return;
      if (k === 'nivel') UI.dropdown(b, Array.from({ length: 10 }, (_, i) => String(i + 1)), v => { a.nivel = +v; aplicarMaximos(a); this.salvar(); this.renderStats(); this.renderPericias(); if (this.aba === 'INVENTÁRIO' || this.aba === 'HABILIDADES') this.renderAba(); });
      if (k === 'nex') UI.dropdown(b, NEX_VALORES.map(v => v + '%'), v => { a.nex = num(v); aplicarMaximos(a); if (a.nex >= 50 && !a.afinidade) UI.toast('NEX 50%: escolha uma afinidade na caixa de Afinidade.'); this.salvar(); this.renderStats(); if (this.aba === 'RITUAIS') this.renderAba(); }, false, 'lista-nex');
      if (k === 'dist') { const [pp, pd] = distribuicaoDe(Object.assign({}, a, { distribuicao: 'Personalizado' }));
        UI.dropdown(b, [...Object.keys(DISTRIBUICOES).map(x => `${x} (${DISTRIBUICOES[x][0]} PV / ${DISTRIBUICOES[x][1]} PD)`), `Personalizado (${pp} PV / ${pd} PD)`], v => {
          a.distribuicao = v.split(' ')[0];
          if (a.distribuicao === 'Personalizado') return this.modalDistribuicao();
          aplicarMaximos(a); this.salvar(); this.renderStats();
        }); }
    });
    $$('.pt[data-pt]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; const v = a[b.dataset.pt], i = +b.dataset.i; v.a = i < v.a ? i : i + 1; this.salvar(); this.atualizarBarra(b.dataset.pt); });
    $$('[data-bar]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; const v = a[b.dataset.bar]; v.a = Math.max(-99, v.a + +b.dataset.d); /* pode passar do máximo */ this.salvar(); this.atualizarBarra(b.dataset.bar); });
    $$('[data-bv]', el).forEach(i => i.onchange = () => {
      const k = i.dataset.bv, v = a[k];
      if (i.dataset.c === 'm') { const calc = calcMaximos(a)[k]; const campo = k === 'pv' ? 'pvOutros' : 'pdOutros'; a[campo] = num(a[campo]) + num(i.value) - calc; aplicarMaximos(a); this.salvar(); this.renderStats(); return; }
      v.a = num(i.value); this.salvar(); this.atualizarBarra(k);
    });
    $$('[data-n]', el).forEach(i => i.onchange = () => { a[i.dataset.n] = num(i.value); this.salvar(); });
    $$('[data-pa]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; const i = +b.dataset.pa; a.armadura.a = i < a.armadura.a ? i : i + 1; this.salvar(); this.renderStats(); });
    $$('[data-lt]', el).forEach(b => b.onclick = () => {
      const k = b.dataset.lt, per = k === 'lesoes' ? 'vigor' : 'disciplina', dt = 7 + 3 * num(a[k]);
      const habs = (a.habilidades || []);
      let extra = [];
      if (a.vocacao === 'Inquebrável') extra.push({ f: a.vocacaoAprimorada ? 12 : 8, rot: 'Inquebrável', tipo: 'bonus' });
      const est = habs.find(h => normal(h.nome) === 'estoico'); if (k === 'traumas' && est) extra.push({ f: est.aprimorada ? 6 : 4, rot: 'Estoico', tipo: 'bonus' });
      const ten = habs.find(h => normal(h.nome) === 'tenacidade'); if (k === 'lesoes' && ten) extra.push({ f: ten.aprimorada ? 6 : 4, rot: 'Tenacidade', tipo: 'bonus' });
      const p = periciaDe(a, per);
      const dados = [{ f: valorAttr(a, p.attr), rot: ATTR_NOME[p.attr].slice(0, 3).toUpperCase(), tipo: 'attr' }, { f: passoDado(p.d, num(p.passo)), rot: p.nome, tipo: 'per' }, ...extra];
      const t = this.testar({ titulo: k === 'lesoes' ? 'Teste de lesão' : 'Teste de trauma', dados, dt, nota: 'Teste nº ' + (num(a[k]) + 1) + ' na cena' });
      if (this.podeEditar) { a[k] = num(a[k]) + 1; this.salvar(); this.renderStats(); }
    });
    $$('[data-t]', el).forEach(i => i.oninput = () => { a[i.dataset.t] = i.value; this.salvar(); });
    $$('[data-act="cena"]', el).forEach(b => b.onclick = () => this.acao('cena'));
    this.atualizarEstado();
    $$('[data-pav]', el).forEach(b => b.onclick = () => { const k = b.dataset.pav; if (k === 'ajuda') return this.pavorAjuda(); if (!this.podeEditar) return;
      if (k === '+' || k === '-') this.pavorAjustar(k === '+' ? 1 : -1); else this.pavorGastar(k); });
    this.ligarCaixas(el);
    this.renderRecurso(); this.renderAfinidade();
    this.aplicarPermissao(el);
  },
  // Caixas de texto que crescem com o texto e podem ser aumentadas
  ligarCaixas(el) {
    const a = this.a;
    $$('.caixa-info', el).forEach(t => {
      const k = t.dataset.t, g = t.nextElementSibling;
      const minH = () => parseFloat(getComputedStyle(t).minHeight) || 28;
      const caber = () => { t.style.height = 'auto'; return t.scrollHeight + 2; };
      const ajustar = () => {
        if (!t.offsetParent) return;
        const man = (a.caixas || {})[k], cabe = caber();
        if (man) { const h = Math.max(minH(), man); t.style.height = h + 'px'; t.style.overflowY = cabe > h + 1 ? 'auto' : 'hidden'; }
        else { t.style.height = Math.max(minH(), cabe) + 'px'; t.style.overflowY = 'hidden'; }
        t.classList.toggle('aberta', !!man);
      };
      const guardar = h => { a.caixas = Object.assign({}, a.caixas); if (h) a.caixas[k] = Math.round(h); else delete a.caixas[k]; this.salvar(); ajustar(); };
      t.addEventListener('input', ajustar); requestAnimationFrame(ajustar);
      g.onclick = e => e.preventDefault();
      g.onpointerdown = e => {
        e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch (_) {}
        const y0 = e.clientY, h0 = t.offsetHeight, esc0 = (t.getBoundingClientRect().height / h0) || 1; let moveu = false, h = h0;
        const mv = ev => { ev.preventDefault(); const d = (ev.clientY - y0) / esc0; if (Math.abs(d) > 4) moveu = true; if (moveu) { h = Math.max(minH(), h0 + d); t.style.height = h + 'px'; t.style.overflowY = 'auto'; } };
        const up = () => {
          g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
          if (moveu) guardar(h); else if (t.offsetHeight > minH() + 4) guardar(minH()); else { const c = caber(); guardar(Math.max(c, 110)); }
        };
        g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
      };
    });
  },

  // Recurso do perfil (ímpeto, análise, prontidão)
  renderRecurso() {
    const a = this.a, el = $('.recurso-slot', this.root); if (!el) return;
    const P = PERFIS[a.perfil];
    if (!P) { el.innerHTML = `<div class="recurso vazio-r">Escolha um <b>perfil</b> no topo da ficha.</div>`; return; }
    const nv = ['', ' · APRIMORADO', ' · MÁXIMO'][num(a.perfilNivel)] || '';
    let corpo = '';
    if (a.perfil === 'Executor') {
      const max = impetoMax(a), v = num(a.impeto);
      corpo = `<div class="imp-bar">${Array.from({ length: max }, (_, i) => `<button class="imp ${i < v ? 'on' : ''}" data-imp="${i}"></button>`).join('')}</div>
        <div class="rec-acoes"><button class="mini-b" data-gasta="1" ${v < 1 ? 'disabled' : ''}>−1: +1d4</button>${num(a.perfilNivel) >= 1 ? `<button class="mini-b" data-gasta="2" ${v < 2 ? 'disabled' : ''}>−2: +1d8</button>` : ''}<button class="mini-b" data-gasta="3" ${v < 3 ? 'disabled' : ''}>−3: atributo +1 passo / ação extra</button></div>`;
    } else if (a.perfil === 'Analista') {
      const max = analiseMax(a), v = num(a.analise), g = analiseGanho(a);
      corpo = `<div class="anl-bar">${Array.from({ length: max }, (_, i) => `<span class="anl ${i < v ? 'on' : ''}"></span>`).join('')}<b>${v}/${max}</b></div>
        <div class="rec-acoes"><button class="mini-b" data-anl="${g}">Analisar (ação): +${g}</button><button class="mini-b" data-ajuste="1" ${v < 1 ? 'disabled' : ''}>Usar no último teste</button></div>`;
    } else {
      corpo = `<div class="rec-txt">1×/rodada: gaste 2 PD para rolar de novo ${num(a.perfilNivel) >= 1 ? 'um ou mais dados' : 'um dado'}${num(a.perfilNivel) >= 2 ? ' (inclusive 1)' : ' que não tirou 1'} de um teste seu ou de alguém em alcance curto.</div>
        <div class="rec-acoes"><button class="mini-b" data-ajuste="1">Usar no último teste (−2 PD)</button></div>`;
    }
    el.innerHTML = `<div class="recurso" style="--pc:${P.cor}"><div class="rec-head"><b>${P.habilidade.toUpperCase()}</b><small>${a.perfil.toUpperCase()}${nv}</small><button class="icon-btn info-rec" title="Como funciona">?</button></div>${corpo}</div>`;
    $('.info-rec', el).onclick = () => UI.modal({ titulo: P.habilidade + ' (' + a.perfil + ')', classe: 'medio', corpo: `<p class="mec-p">${esc(P.texto)}</p><p class="mec-p"><span class="roxo">Aprimorado:</span> ${esc(P.aprimorado)}</p><p class="mec-p"><span class="roxo">Máximo:</span> ${esc(P.maximo)}</p>` });
    $$('[data-imp]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; const i = +b.dataset.imp; a.impeto = i < num(a.impeto) ? i : i + 1; this.salvar(); this.renderRecurso(); });
    $$('[data-gasta]', el).forEach(b => b.onclick = () => {
      if (!this.podeEditar) return; const n = +b.dataset.gasta; if (num(a.impeto) < n) return;
      a.impeto -= n; this.salvar(); this.renderRecurso();
      if (n === 1) { this.mods.bonus.push(4); this.renderMods(); UI.toast('+1d4 na próxima rolagem.'); }
      else if (n === 2) { this.mods.bonus.push(8); this.renderMods(); UI.toast('+1d8 na próxima rolagem.'); }
      else UI.toast('3 de ímpeto gastos: um atributo sobe um passo até o fim da cena, ou uma ação extra no conflito.');
    });
    $$('[data-anl]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; a.analise = Math.min(analiseMax(a), num(a.analise) + +b.dataset.anl); this.salvar(); this.renderRecurso(); });
    $$('[data-ajuste]', el).forEach(b => b.onclick = () => this.ajustarUltimo());
  },
  // Caixa da afinidade (NEX 50%+)
  renderAfinidade() {
    const a = this.a, el = $('.afin-slot', this.root); if (!el) return;
    if (num(a.nex) < 50) { el.innerHTML = ''; return; }
    const af = afinidadeInfo(a);
    if (!af) {
      el.innerHTML = `<div class="afin"><div class="rec-head"><b>AFINIDADE</b><small>NEX 50%</small></div><div class="rec-txt">Escolha o elemento da sua afinidade:</div><div class="rec-acoes">${ELEM_AFINIDADE.map(e => `<button class="mini-b" data-afin="${e}" style="border-color:${ELEM_COR[e]}">${e}</button>`).join('')}</div></div>`;
      $$('[data-afin]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; a.afinidade = b.dataset.afin; this.salvar(); this.renderAfinidade(); UI.toast('Afinidade com ' + a.afinidade + '. Lembre de ajustar os atributos: ' + AFINIDADE_ATTR[a.afinidade]); });
      return;
    }
    a.afin = Object.assign({ guardadas: 0, acorrentados: [], caos: '' }, a.afin);
    let corpo = '';
    if (af.el === 'Sangue') corpo = `<div class="rec-txt">Dado de sangue: <b>d${af.dado}</b>. Ative para somar na próxima rolagem — se ele for a RA, catástrofe!</div><div class="rec-acoes"><button class="mini-b ${this.mods.sangue ? 'on' : ''}" data-sangue="1">${this.mods.sangue ? 'Dado de sangue ativo' : 'Somar dado de sangue'}</button></div>`;
    if (af.el === 'Morte') corpo = `<div class="anl-bar">${Array.from({ length: af.max }, (_, i) => `<span class="anl ${i < num(a.afin.guardadas) ? 'on' : ''}"></span>`).join('')}<b>${num(a.afin.guardadas)}/${af.max}</b></div><div class="rec-acoes"><button class="mini-b" data-guarda="1">Guardar ação</button><button class="mini-b" data-guarda="-1">Usar ação guardada</button></div>`;
    if (af.el === 'Conhecimento') {
      const ac = a.afin.acorrentados || [];
      corpo = `<div class="rec-txt">${af.qtd} dado(s) acorrentado(s) d${af.dado}. Role no começo da sessão; gaste um para trocar o valor de um dado de qualquer teste que você vir.</div><div class="acorr">${ac.map((v, i) => `<button class="mini-b" data-acor="${i}" title="Gastar no último teste">${dadoSVG(af.dado, v)}</button>`).join('') || '<small>Nenhum dado guardado.</small>'}</div><div class="rec-acoes"><button class="mini-b" data-rolacor="1">Rolar dados da sessão</button></div>`;
    }
    if (af.el === 'Energia') corpo = `<div class="rec-txt">Sorte maldita: 1×/rodada, ${af.custo ? af.custo + ' PD' : 'sem custo'} para virar um dado de ponta-cabeça.${af.caos ? `<br><b>Condição caótica:</b> ${esc(a.afin.caos || 'role no começo da cena (Fim de cena rola sozinho).')}` : ''}</div><div class="rec-acoes"><button class="mini-b" data-ajuste="1">Virar dado do último teste</button>${af.caos ? '<button class="mini-b" data-caos="1">Rolar condição (d6)</button>' : ''}</div>`;
    el.innerHTML = `<div class="afin" style="--pc:${ELEM_COR[af.el]}"><div class="rec-head"><b>${esc(af.nome.toUpperCase())}</b><small>AFINIDADE · ${af.el.toUpperCase()}</small><button class="icon-btn info-rec" title="Trocar afinidade">${IC.lapis}</button></div>${corpo}</div>`;
    $('.info-rec', el).onclick = async () => { if (!this.podeEditar) return; if (await UI.confirmar('Remover a afinidade com ' + af.el + ' para escolher outra?', 'Remover')) { a.afinidade = ''; this.salvar(); this.renderAfinidade(); } };
    $$('[data-sangue]', el).forEach(b => b.onclick = () => { this.mods.sangue = !this.mods.sangue; this.renderAfinidade(); this.renderMods(); });
    $$('[data-guarda]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; a.afin.guardadas = Math.max(0, Math.min(af.max, num(a.afin.guardadas) + +b.dataset.guarda)); this.salvar(); this.renderAfinidade(); });
    $$('[data-rolacor]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; a.afin.acorrentados = Array.from({ length: af.qtd }, () => Dados.d(af.dado)); this.salvar(); this.renderAfinidade(); this.rolar({ tipo: 'teste', titulo: 'Dados acorrentados', det: a.afin.acorrentados.map(v => 'd' + af.dado + ' ' + v).join(', '), total: a.afin.acorrentados.length }); });
    $$('[data-acor]', el).forEach(b => b.onclick = () => this.ajustarUltimo({ acorrentado: +b.dataset.acor }));
    $$('[data-caos]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; const k = Dados.d(6); a.afin.caos = k + ' — ' + CAOS_ENERGIA[k - 1][num(a.nex) >= 99 ? 2 : num(a.nex) >= 80 ? 1 : 0]; this.salvar(); this.renderAfinidade(); });
    $$('[data-ajuste]', el).forEach(b => b.onclick = () => this.ajustarUltimo({ energia: true }));
  },

  // Ajustar o último teste: marcadores de análise, prontidão, sorte maldita, dado acorrentado
  ajustarUltimo(op = {}) {
    const a = this.a, u = this.ultimo;
    if (!u) return UI.toast('Role um teste primeiro.');
    const t = clone(u.r.teste); const orig = clone(t);
    const af = afinidadeInfo(a);
    const modo = op.acorrentado != null ? 'acor' : op.energia ? 'energia' : a.perfil === 'Analista' ? 'analise' : a.perfil === 'Vigilante' ? 'prontidao' : '';
    if (!modo) return UI.toast('Seu perfil não ajusta testes.');
    let gastoAnl = 0, escolhidos = new Set(), virado = -1, trocado = -1;
    const corpo = document.createElement('div');
    const desenhar = () => {
      Dados.recalcular(t, u.critMin, u.dt);
      const info = { analise: `Marcadores: ${num(a.analise) - gastoAnl} restantes. Cada um muda um dado em ±1.`, prontidao: `Escolha ${num(a.perfilNivel) >= 1 ? 'os dados' : 'um dado'} para rolar de novo (custa 2 PD).`, energia: `Escolha um dado para virar de ponta-cabeça (${af ? af.custo : 3} PD).`, acor: `Escolha o dado que vai virar ${a.afin.acorrentados[op.acorrentado]}.` }[modo];
      corpo.innerHTML = `<p class="mec-p">${esc(u.r.titulo)} — ${info}</p><div class="aj-lista">${t.valores.map((x, i) => `<div class="aj-d">${dadoSVG(x.f, x.v)}<small>${esc(x.rot)}</small><div class="aj-bts">${
        modo === 'analise' ? `<button class="mini-b" data-m="${i}" data-s="-1">−1</button><button class="mini-b" data-m="${i}" data-s="1">+1</button>`
        : modo === 'prontidao' ? `<button class="mini-b ${escolhidos.has(i) ? 'on' : ''}" data-e="${i}" ${orig.valores[i].v === 1 && num(a.perfilNivel) < 2 ? 'disabled title="Só no Máximo"' : ''}>${escolhidos.has(i) ? 'Escolhido' : 'Escolher'}</button>`
        : `<button class="mini-b ${(modo === 'energia' ? virado : trocado) === i ? 'on' : ''}" data-e="${i}">${modo === 'energia' ? 'Virar' : 'Trocar'}</button>`}</div></div>`).join('')}</div>
        <div class="aj-res">Total <b>${t.total}</b> · RA ${t.ra} · RB ${t.rb} ${Rolagens.selos(t)}</div>`;
      $$('[data-m]', corpo).forEach(b => b.onclick = () => { const i = +b.dataset.m, s = +b.dataset.s, x = t.valores[i]; const nv = x.v + s; if (nv < 1 || nv > x.f) return; if (s * (x.v - orig.valores[i].v) >= 0 && num(a.analise) - gastoAnl <= 0) return UI.toast('Sem marcadores.'); gastoAnl += (s * (x.v - orig.valores[i].v) >= 0) ? 1 : -1; x.v = nv; desenhar(); });
      $$('[data-e]', corpo).forEach(b => b.onclick = () => {
        const i = +b.dataset.e;
        if (modo === 'prontidao') { if (escolhidos.has(i)) escolhidos.delete(i); else { if (num(a.perfilNivel) < 1) escolhidos.clear(); escolhidos.add(i); } }
        if (modo === 'energia') { t.valores.forEach((x, k) => x.v = orig.valores[k].v); virado = i; t.valores[i].v = t.valores[i].f + 1 - orig.valores[i].v; }
        if (modo === 'acor') { t.valores.forEach((x, k) => x.v = orig.valores[k].v); trocado = i; t.valores[i].v = Math.min(t.valores[i].f, a.afin.acorrentados[op.acorrentado]); }
        desenhar();
      });
    };
    desenhar();
    const m = UI.modal({ titulo: 'Ajustar último teste', corpo, classe: 'medio', rodape: `<button class="btn-txt cancel">Cancelar</button><button class="btn ok">Confirmar</button>` });
    $('.cancel', m.el).onclick = () => m.fechar();
    $('.ok', m.el).onclick = () => {
      if (!this.podeEditar) return UI.toast('Você não pode editar esta ficha.');
      let nota = '';
      if (modo === 'analise') { if (!gastoAnl) return m.fechar(); a.analise = num(a.analise) - gastoAnl; nota = `${gastoAnl} marcador(es) de análise`; }
      if (modo === 'prontidao') { if (!escolhidos.size) return UI.toast('Escolha um dado.'); if (a.pd.a < 2) return UI.toast('PD insuficiente.'); a.pd.a -= 2; escolhidos.forEach(i => t.valores[i].v = Dados.d(t.valores[i].f)); nota = 'Prontidão (−2 PD)'; }
      if (modo === 'energia') { if (virado < 0) return UI.toast('Escolha um dado.'); const c = af ? af.custo : 3; if (a.pd.a < c) return UI.toast('PD insuficiente.'); a.pd.a -= c; nota = `Sorte maldita${c ? ' (−' + c + ' PD)' : ''}`; }
      if (modo === 'acor') { if (trocado < 0) return UI.toast('Escolha um dado.'); a.afin.acorrentados.splice(op.acorrentado, 1); nota = 'Dado acorrentado'; }
      Dados.recalcular(t, u.critMin, u.dt);
      const r = Object.assign(clone(u.r), { teste: t, titulo: u.r.titulo + ' (ajustado)', nota });
      if (u.danoFn) r.dano = u.danoFn(t);
      this.rolar(r); this.ultimo = Object.assign({}, u, { r });
      this.salvar(); m.fechar(); this.renderStats();
    };
  },

  // ---------- Perícias ----------
  renderMods() {
    const el = $('.mods-row', this.root); if (!el) return;
    const m = this.mods;
    el.innerHTML = `<div class="mods-bonus">${[4, 6, 8, 10, 12].map(f => `<button class="mb" data-mb="${f}" title="Somar +d${f} na próxima rolagem">+d${f}</button>`).join('')}</div>
      <div class="mods-sel">${m.bonus.map((f, i) => `<button class="chip-b" data-rmb="${i}" title="Remover">+d${f} ×</button>`).join('')}${m.sangue ? '<span class="chip-b sangue">sangue</span>' : ''}${!m.bonus.length && !m.sangue ? '<small>Bônus da próxima rolagem</small>' : ''}</div>`;
    $$('[data-mb]', el).forEach(b => b.onclick = () => { if (m.bonus.length >= 2) return UI.toast('No máximo 4 dados por teste: atributo, perícia e 2 bônus.'); m.bonus.push(+b.dataset.mb); this.renderMods(); });
    $$('[data-rmb]', el).forEach(b => b.onclick = () => { m.bonus.splice(+b.dataset.rmb, 1); this.renderMods(); });
  },
  renderPericias() {
    const a = this.a, el = $('.col-pericias', this.root); if (!el) return;
    const maxP = maxPericia(a);
    const opsDado = (atual) => DADOS.map(d => 'd' + d);
    const linha = (id, nome, st, extra = '') => {
      const f = num(st.d) || 4, fEf = passoDado(f, num(st.passo), f >= 20), acima = f > maxP && f < 20;
      return `<tr class="${f > 4 ? 'treinada' : ''}" style="--cor:${f >= 12 ? '#e0a030' : f >= 10 ? '#3a8ee6' : f >= 8 ? '#b07cff' : f >= 6 ? '#4caf50' : '#ddd'}">
        <td><button class="pr-roll" data-roll="${id}" title="Rolar">${dadoSVG(fEf, '', 'var(--cor)')}</button></td>
        <td class="l"><button class="pr-nome" data-desc="${id}">${esc(nome)}</button>${extra}</td>
        <td class="nw"><div class="dd">( <button class="dd-btn" data-pa="${id}" title="Rola d${valorAttr(a, st.attr)} + d${fEf}">${ATTR_NOME[st.attr].slice(0, 3).toUpperCase()}</button> )</div></td>
        <td><div class="dd"><button class="dd-btn ul ${acima ? 'acima' : ''}" data-pd="${id}" title="${acima ? 'Acima do máximo do seu patamar (d' + maxP + ')' : ESCALA_PERICIA[f] || ''}">d${f}</button></div></td>
        <td><input class="pr-outros" type="number" data-pp="${id}" value="${num(st.passo)}" title="Passos extras (itens, efeitos): +1 sobe o dado um passo"></td></tr>`;
    };
    let linhas = '';
    listaPericias(a).forEach(p => {
      if (p.id === 'aptidao') {
        (a.aptidoes && a.aptidoes.length ? a.aptidoes : (a.aptidoes = [{ area: '', d: 4, attr: 'men', passo: 0 }])).forEach((ap, i) => {
          const nome = 'Aptidão (' + (ap.area || 'escolha') + ')';
          const extra = `<span class="apt-bts so-edicao">${i === 0 ? `<button class="apt-add" data-aptadd="1" title="Outra área de Aptidão">+</button>` : `<button class="apt-add" data-aptrm="${i}" title="Remover área">×</button>`}</span>`;
          linhas += linha('aptidao:' + i, nome, ap, extra);
        });
      } else linhas += linha(p.id, p.nome, periciaDe(a, p.id));
    });
    const gastos = listaPericias(a).filter(p => p.id !== 'aptidao').reduce((s, p) => s + custoPericia(periciaDe(a, p.id).d), 0) + (a.aptidoes || []).reduce((s, ap) => s + custoPericia(ap.d), 0) - (a.vocacao === 'Dedicado' && a.dedicada ? (a.vocacaoAprimorada ? 4 : 3) : 0);
    el.innerHTML = `<div class="pericias-tit">PERÍCIAS</div><div class="mods-row"></div><table class="pericias o2"><thead><tr><th></th><th class="l">PERÍCIA</th><th>ATRIB.</th><th>DADO</th><th>Passo</th></tr></thead><tbody>${linhas}</tbody></table>
      <div class="pericias-nota">Pontos de perícia: <b>${gastos}</b> de ${pontosPericiaTotal(a)} (Mente + 2 por nível; cada passo acima de d4 custa 1). Máximo do patamar ${patamarDe(a.nivel).nome}: d${maxP}.</div>
      <label class="chave-med ${this.podeEditar ? '' : 'off'}" title="Troca a lista pelas perícias da mini-campanha medieval do playtest"><input type="checkbox" class="med-chk" ${a.medieval ? 'checked' : ''} ${this.podeEditar ? '' : 'disabled'}><span class="chave"></span>Perícias medievais</label>`;
    this.renderMods();
    const mc = $('.med-chk', el); if (mc) mc.onchange = () => { if (!this.podeEditar) return; a.medieval = mc.checked; this.salvar(); this.renderPericias(); UI.toast(a.medieval ? 'Perícias medievais ligadas.' : 'Perícias normais de volta.'); };
    $$('[data-roll]', el).forEach(b => b.onclick = () => this.rolarPericia(b.dataset.roll));
    $$('[data-desc]', el).forEach(b => b.onclick = () => this.modalPericia(b.dataset.desc));
    const alvo = id => id.startsWith('aptidao') ? a.aptidoes[num(id.split(':')[1])] : (a.pericias[id] = a.pericias[id] || { d: 4, attr: acharPericia(id).attr, passo: 0 });
    $$('[data-pa]', el).forEach(b => b.onclick = e => { e.stopPropagation(); if (!this.podeEditar) return; UI.dropdown(b, ['FÍS', 'MEN', 'EMO'], v => { alvo(b.dataset.pa).attr = { 'FÍS': 'fis', MEN: 'men', EMO: 'emo' }[v]; this.salvar(); this.renderPericias(); }); });
    $$('[data-pd]', el).forEach(b => b.onclick = e => { e.stopPropagation(); if (!this.podeEditar) return; UI.dropdown(b, opsDado(), v => { alvo(b.dataset.pd).d = num(v.slice(1)); this.salvar(); this.renderPericias(); if (this.aba === 'COMBATE' || this.aba === 'INVENTÁRIO') this.renderAba(); }); });
    $$('[data-pp]', el).forEach(i => i.onchange = () => { alvo(i.dataset.pp).passo = Math.max(-4, Math.min(4, num(i.value))); this.salvar(); this.renderPericias(); });
    $$('[data-aptadd]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; a.aptidoes.push({ area: '', d: 4, attr: 'men', passo: 0 }); this.salvar(); this.renderPericias(); });
    $$('[data-aptrm]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; a.aptidoes.splice(+b.dataset.aptrm, 1); this.salvar(); this.renderPericias(); });
    this.aplicarPermissao(el);
  },
  modalPericia(id) {
    const a = this.a, apt = id.startsWith('aptidao');
    const base = listaPericias(a).find(x => x.id === (apt ? 'aptidao' : id)) || acharPericia(apt ? 'aptidao' : id); if (!base) return;
    const p = periciaDe(a, id);
    const corpo = document.createElement('div'); corpo.className = 'peric-desc';
    let html = `<p>${esc(base.desc)}</p><p><b>Atributo-base:</b> ${ATTR_NOME[base.attr]}. <b>Seu dado:</b> d${p.d} (${esc(ESCALA_PERICIA[p.d] || '')}).</p>`;
    if (apt) {
      const i = num(id.split(':')[1]), ap = a.aptidoes[i];
      html += `<div class="fld" style="margin-top:10px"><label>Área desta Aptidão</label><div class="chips">${areasAptidao(a).map(x => `<button class="${ap.area === x ? 'on' : ''}" data-area="${esc(x)}">${esc(x)}</button>`).join('')}</div><input class="wfull area-livre" placeholder="Outra área (ex.: Religião)" value="${areasAptidao(a).includes(ap.area) ? '' : esc(ap.area)}" style="margin-top:8px"></div>
        ${ap.area && APTIDAO_DESC[ap.area] ? `<p style="margin-top:8px">${esc(APTIDAO_DESC[ap.area])}</p>` : ''}`;
    }
    corpo.innerHTML = html;
    const m = UI.modal({ titulo: p.nome, corpo, rodape: `<button class="btn rolar-per">Rolar perícia</button>` });
    if (apt) {
      const i = num(id.split(':')[1]);
      $$('[data-area]', corpo).forEach(b => b.onclick = () => { if (!this.podeEditar) return; a.aptidoes[i].area = b.dataset.area; this.salvar(); this.renderPericias(); m.fechar(); this.modalPericia(id); });
      const il = $('.area-livre', corpo); il.onchange = () => { if (!this.podeEditar || !il.value.trim()) return; a.aptidoes[i].area = il.value.trim(); this.salvar(); this.renderPericias(); };
    }
    $('.rolar-per', m.el).onclick = () => { m.fechar(); this.rolarPericia(id); };
  },

  // ---------- Abas ----------
  ABAS: ['COMBATE', 'HABILIDADES', 'RITUAIS', 'INVENTÁRIO', 'VÍNCULOS', 'DESCRIÇÃO'],
  renderAba() {
    const el = $('.col-tabs', this.root); if (!el) return;
    el.innerHTML = `<div class="tabs maius">${this.ABAS.map(x => `<button class="${x === this.aba ? 'on' : ''}">${x}</button>`).join('')}</div><div class="aba-corpo"></div>`;
    $$('.tabs button', el).forEach(b => b.onclick = () => { this.aba = b.textContent; this.renderAba(); });
    const c = $('.aba-corpo', el);
    ({ 'COMBATE': () => this.abaCombate(c), 'HABILIDADES': () => this.abaHabilidades(c), 'RITUAIS': () => this.abaRituais(c), 'INVENTÁRIO': () => this.abaInventario(c), 'VÍNCULOS': () => this.abaVinculos(c), 'DESCRIÇÃO': () => this.abaDescricao(c) })[this.aba]();
    this.aplicarPermissao(c);
  },
  filtro(c, ph, cb, botao) {
    const d = document.createElement('div'); d.className = 'filtro-row';
    d.innerHTML = `<input class="sheet-input livre" placeholder="${ph}">${botao ? `<button class="btn so-edicao">${botao}</button>` : ''}`;
    $('input', d).oninput = e => cb(normal(e.target.value)); c.appendChild(d); return d;
  },

  abaCombate(c) {
    const a = this.a; let f = '';
    this.filtro(c, 'Filtrar ataques', v => { f = v; lista(); });
    const rr = document.createElement('div'); rr.className = 'rolar-row';
    rr.innerHTML = `<input class="sheet-input livre" placeholder="Rolar dados (ex.: 1d8+1d6, 2d6+3)"><button class="roll-d20">${d20()}</button>`;
    const ir = $('input', rr); const go = () => { if (ir.value.trim()) this.rolarLivre(ir.value); else { UI.toast('Digite os dados no campo, ex.: 1d8+1d6'); ir.focus(); } };
    ir.onkeydown = e => { if (e.key === 'Enter') go(); }; $('button', rr).onclick = go; c.appendChild(rr);
    const dir = document.createElement('div'); dir.className = 'dir'; dir.innerHTML = '<button class="btn-sec so-edicao">Novo Ataque</button>'; c.appendChild(dir);
    $('button', dir).onclick = () => this.modalAtaque();
    const box = document.createElement('div'); c.appendChild(box);
    const lista = () => {
      box.innerHTML = '';
      const ats = ataquesDoAgente(a).filter(x => !f || normal(x.nome).includes(f));
      ats.forEach(at => {
        const p = periciaDe(a, at.pericia || 'luta');
        const rb = document.createElement('div'); rb.className = 'atk-bts';
        const pv = num(this._passoAtk[at.id]);
        rb.innerHTML = `<span class="atk-passo ${pv ? 'on' : ''}" data-atkp="${esc(at.id)}" title="Passos no dado da perícia só neste próximo ataque"><button data-pd="-1" aria-label="Menos um passo">−</button><b>${pv ? (pv > 0 ? '+' : '') + pv + ' passo' : 'passo'}</b><button data-pd="1" aria-label="Mais um passo">+</button></span>${(at.tracos || []).includes('Automática') ? '<button class="mini-b rajada" title="Rajada: dois ataques com RB no dano">Rajada</button>' : ''}<button class="roll-d20" title="Atacar">${d20()}</button>`;
        $$('[data-pd]', rb).forEach(b => b.onclick = e => { e.stopPropagation(); const v = Math.max(-3, Math.min(3, num(this._passoAtk[at.id]) + num(b.dataset.pd))); this._passoAtk[at.id] = v; const sp = $('.atk-passo', rb); sp.classList.toggle('on', !!v); $('b', sp).textContent = v ? (v > 0 ? '+' : '') + v + ' passo' : 'passo'; });
        $('.roll-d20', rb).onclick = e => { e.stopPropagation(); this.rolarAtaque(at); };
        const rj = $('.rajada', rb); if (rj) rj.onclick = e => { e.stopPropagation(); this.rolarAtaque(at, true); };
        const pac = (at.tracos || []).includes('Requer munição') ? pacoteDe(a, at) : null;
        const mun = (at.tracos || []).includes('Requer munição') ? `<span class="mun-linha">${pac ? `Munição ${num(pac.dado) ? dadoSVG(pac.dado, 'd' + pac.dado) : '<b style="color:#e55">acabou</b>'}` : '<span style="color:#e99">sem pacote de munição</span>'}</span>` : '';
        const corpo = `<div class="linha"><b>Teste:</b> ${esc(p.nome)} (${ATTR_NOME[p.attr].slice(0, 3).toUpperCase()} d${valorAttr(a, p.attr)} + d${passoDado(p.d, num(p.passo) + num(at.passo))})${at.atk ? ` +${at.atk}` : ''}${num(at.passo) ? ` <small style="color:#a9c4f2">(${num(at.passo) > 0 ? '+' : ''}${num(at.passo)} passo do ataque)</small>` : ''}</div>
          ${(at.tracosHB || []).length ? `<div class="linha"><b>Traços homebrew:</b> ${at.tracosHB.map(t => TracosHB.tag(t)).join(' ')}</div>${at.tracosHB.map(t => TracosHB.textoEfeito(t) ? `<div class="linha" style="font-size:11px;color:#a9c4f2">${esc(t.nome)}: ${esc(TracosHB.textoEfeito(t))}</div>` : '').join('')}` : ''}
          <div class="linha"><b>Dano:</b> ${esc(at.dano)}</div>${(at.tracos || []).length ? `<div class="linha"><b>Traços:</b> ${at.tracos.map(t => `<span class="traco" title="${esc(TRACOS[t] || (TRACOS_ESPECIAIS.find(x => x.nome === t) || {}).desc || '')}">${esc(t)}</span>`).join(' ')}</div>` : ''}
          ${at.critMin && at.critMin < 6 ? `<div class="linha"><b>Crítico:</b> dados iguais ≥ ${at.critMin}</div>` : ''}
          ${at.desc ? `<div style="margin-top:6px">${at.desc}</div>` : ''}${at.doInventario ? '<div class="linha" style="color:#888;font-size:11px;margin-top:6px">Arma equipada no inventário.</div>' : ''}`;
        box.appendChild(UI.acc({ titulo: at.nome, meta: `<span><b>Teste:</b> ${esc(p.nome)}</span><span><b>Dano:</b> ${esc(at.dano)}</span>${mun}`, corpo, direita: rb,
          aoRemover: this.podeEditar && !at.fixo ? () => { if (at.doInventario) { const it = a.inventario.find(i => i.id === at.invId); if (it) it.equipado = false; } else a.ataques = a.ataques.filter(x => x.id !== at.id); this.salvar(); this.renderAba(); } : null,
          aoEditar: this.podeEditar && !at.fixo ? () => at.doInventario ? this.modalItem(a.inventario.find(i => i.id === at.invId)) : this.modalAtaque(at) : null }));
      });
      if (!ats.length) box.innerHTML = '<div class="vazio">Nenhum ataque encontrado.</div>';
      const ref = document.createElement('details'); ref.className = 'ref-regra';
      ref.innerHTML = `<summary>Como funciona o ataque</summary><p>Corpo a corpo: teste oposto de Luta. Quem vence causa dano igual à RA (armado) ou RB (desarmado), mais o bônus da arma. Quem só quer se defender rola Acrobacia com +1d6 e, se vencer, não sofre dano. À distância: teste de Pontaria (DT 7 contra alvo vulnerável).</p>`;
      box.appendChild(ref);
    };
    lista();
  },
  modalAtaque(at) {
    const novo = !at; at = clone(at || { id: DB.id(), nome: 'Novo ataque', pericia: 'luta', dano: 'RA', atk: 0, critMin: 6, passo: 0, tracos: [], tracosHB: [], desc: '' });
    const corpo = document.createElement('div');
    corpo.innerHTML = `<div class="form-grid"><div class="fld"><label>Nome*</label><input class="w240" data-f="nome" value="${esc(at.nome)}"></div></div>
      <div class="form-grid"><div class="fld"><label>Perícia do teste</label><select class="w110" data-f="pericia">${['luta', 'pontaria', 'ocultismo', 'atletismo', 'acrobacia', 'sobrevivencia'].map(p => `<option value="${p}" ${at.pericia === p ? 'selected' : ''}>${acharPericia(p).nome}</option>`).join('')}</select></div>
        <div class="fld"><label>Dano* (RA, RB, RA+2, 1d6…)</label><input class="w110" data-f="dano" value="${esc(at.dano)}"></div>
        <div class="fld"><label>Bônus no teste</label><input class="w60" type="number" data-f="atk" value="${num(at.atk)}"></div>
        <div class="fld"><label>Crítico com dados iguais ≥</label><input class="w60" type="number" data-f="critMin" value="${num(at.critMin) || 6}"></div>
        <div class="fld"><label>Passos no teste</label><input class="w60" type="number" data-f="passo" value="${num(at.passo)}" title="Sobe (ou desce) o dado da perícia em todo ataque"></div></div>
      <div class="hb-tr-slot"></div>
      <div class="fld" style="margin-top:8px"><label>Descrição</label><div class="rte-slot"></div></div>`;
    $$('[data-f]', corpo).forEach(i => i.oninput = i.onchange = () => { at[i.dataset.f] = i.type === 'number' ? num(i.value) : i.value; });
    $('.rte-slot', corpo).appendChild(UI.rte(at.desc, v => at.desc = v));
    TracosHB.secao($('.hb-tr-slot', corpo), 'ataque', at);
    const m = UI.modal({ titulo: novo ? 'Novo ataque' : 'Editar', corpo, rodape: `<button class="btn-txt cancel">Cancelar</button><button class="btn ok">${novo ? 'Adicionar' : 'Salvar'}</button>` });
    $('.cancel', m.el).onclick = () => m.fechar();
    $('.ok', m.el).onclick = () => {
      if (!at.nome || !at.dano) return UI.toast('Preencha nome e dano.');
      if (!Dados.dano(at.dano, { ra: 1, rb: 1 })) return UI.toast('Dano inválido. Use RA, RB, RA+2 ou uma expressão como 1d6+2.');
      const i = this.a.ataques.findIndex(x => x.id === at.id); if (i >= 0) this.a.ataques[i] = at; else this.a.ataques.push(at);
      this.salvar(); m.fechar(); this.renderAba();
    };
  },

  abaHabilidades(c) {
    const a = this.a; let f = '';
    const fr = this.filtro(c, 'Filtrar habilidades', v => { f = v; lista(); }, 'Adicionar');
    $('.btn', fr).onclick = () => Catalogo.habilidades(h => { a.habilidades.push(Object.assign({ id: DB.id(), aprimorada: false }, h)); this.salvar(); this.renderAba(); });
    const nv = num(a.nivel) || 1, tr = treinosAte(nv), nexPod = TABELA_NEX.filter(([n, t]) => n <= num(a.nex) && /Poder/.test(t)).length;
    const usados = num(a.perfilNivel) + (a.vocacaoAprimorada ? 1 : 0) + a.habilidades.filter(h => h.grupo !== 'Paranormal' && h.grupo !== 'Afinidade' && h.grupo !== 'Alteração' && !h.inicial).length + a.habilidades.filter(h => h.aprimorada && h.grupo !== 'Paranormal').length;
    const info = document.createElement('div'); info.className = 'hab-info';
    info.innerHTML = `<span>Treinamentos pelo nível: <b>${usados}</b> de ${tr}</span><span>Poderes paranormais pelo NEX: <b>${a.habilidades.filter(h => h.grupo === 'Paranormal').length}</b> de ${nexPod}</span>`;
    c.appendChild(info);
    const dir = document.createElement('div'); dir.className = 'dir'; dir.innerHTML = '<button class="btn-sec so-edicao">Nova Habilidade</button>'; c.appendChild(dir);
    $('button', dir).onclick = () => this.modalTexto('Nova habilidade', null, h => { a.habilidades.push(h); this.salvar(); this.renderAba(); });
    const box = document.createElement('div'); c.appendChild(box);
    const pilula = (on, txt, attr) => `<button class="pilula ${on ? 'on' : ''} so-edicao-livre" ${attr}>${txt}</button>`;
    const lista = () => {
      box.innerHTML = '';
      // Habilidade do perfil
      const P = PERFIS[a.perfil];
      if (P && (!f || normal(P.habilidade).includes(f))) {
        const niv = num(a.perfilNivel);
        const sel = document.createElement('div'); sel.className = 'pil-row';
        sel.innerHTML = ['Base', 'Aprimorado', 'Máximo'].map((x, i) => pilula(niv === i, x, `data-pn="${i}"`)).join('');
        $$('[data-pn]', sel).forEach(b => b.onclick = e => { e.stopPropagation(); if (!this.podeEditar) return; a.perfilNivel = +b.dataset.pn; aplicarMaximos(a); this.salvar(); this.renderAba(); this.renderStats(); });
        box.appendChild(UI.acc({ titulo: P.habilidade, sub: `<span class="tag-perfil" style="background:${P.cor}">${esc(a.perfil.toUpperCase())}</span>`, corpo: `<p>${esc(P.texto)}</p><p class="${niv >= 1 ? '' : 'apagado'}"><span class="roxo">Aprimorado:</span> ${esc(P.aprimorado)}</p><p class="${niv >= 2 ? '' : 'apagado'}"><span class="roxo">Máximo:</span> ${esc(P.maximo)}</p>`, direita: sel }));
      }
      // Habilidade da vocação
      const V = VOCACOES.find(v => v.nome === a.vocacao) || VOCACOES.find(v => v.nome === VOC_ALIAS[a.vocacao]);
      if (V && (!f || normal(V.hab).includes(f))) {
        const sel = document.createElement('div'); sel.className = 'pil-row';
        sel.innerHTML = pilula(!!a.vocacaoAprimorada, a.vocacaoAprimorada ? 'Aprimorada' : 'Aprimorar', 'data-va="1"');
        $('[data-va]', sel).onclick = e => { e.stopPropagation(); if (!this.podeEditar) return; a.vocacaoAprimorada = !a.vocacaoAprimorada; aplicarMaximos(a); this.salvar(); this.renderAba(); this.renderStats(); };
        let extra = '';
        if (V.nome === 'Dedicado') extra = `<div class="fld" style="margin-top:8px"><label>Perícia da dedicação</label><select class="w160 sel-ded">${['', ...listaPericias(a).filter(p => p.id !== 'aptidao').map(p => p.id)].map(id => `<option value="${id}" ${a.dedicada === id ? 'selected' : ''}>${id ? acharPericia(id).nome : '—'}</option>`).join('')}</select></div>`;
        const el = UI.acc({ titulo: V.hab, sub: `<span class="tag-perfil voc">${esc(V.nome.toUpperCase())}${V.hb ? ' · HB' : ''}</span>`, corpo: `<p>${esc(V.desc)}</p><p class="${a.vocacaoAprimorada ? '' : 'apagado'}"><span class="roxo">Aprimorado:</span> ${esc(V.aprimorado)}</p>${extra}`, direita: sel });
        const sd = $('.sel-ded', el); if (sd) sd.onchange = () => { if (!this.podeEditar) return; a.dedicada = sd.value; if (sd.value) { a.pericias[sd.value].d = a.vocacaoAprimorada ? 12 : 10; } this.salvar(); this.renderPericias(); };
        box.appendChild(el);
      }
      const hs = a.habilidades.filter(h => !f || normal(h.nome).includes(f));
      hs.forEach(h => {
        const sel = document.createElement('div'); sel.className = 'pil-row';
        const ehPar = h.grupo === 'Paranormal';
        if (h.aprimorado) {
          sel.innerHTML = pilula(!!h.aprimorada, h.aprimorada ? (ehPar ? 'Afinidade' : 'Aprimorada') : (ehPar ? 'Afinidade' : 'Aprimorar'), 'data-ha="1"');
          $('[data-ha]', sel).onclick = e => { e.stopPropagation(); if (!this.podeEditar) return; h.aprimorada = !h.aprimorada; this.salvar(); this.renderAba(); };
        }
        const sub = (ehPar ? Catalogo.tagElem(h.sub === 'Geral' ? 'Qualquer' : h.sub) : h.grupo === 'Afinidade' ? Catalogo.tagElem(h.sub) : '') + (h.hb ? '<span class="tag-hb">HB</span>' : '');
        box.appendChild(UI.acc({ titulo: h.nome, sub, corpo: `<div>${h.desc || ''}</div>${h.aprimorado ? `<p class="${h.aprimorada ? '' : 'apagado'}" style="margin-top:6px"><span class="roxo">${ehPar ? 'Afinidade' : 'Aprimorado'}:</span> ${esc(h.aprimorado)}</p>` : ''}`, direita: h.aprimorado ? sel : null,
          aoRemover: this.podeEditar ? () => { a.habilidades = a.habilidades.filter(x => x.id !== h.id); this.salvar(); this.renderAba(); } : null,
          aoEditar: this.podeEditar ? () => this.modalTexto('Editar', h, n => { Object.assign(h, n); this.salvar(); this.renderAba(); }) : null }));
      });
      if (!box.children.length) box.innerHTML = '<div class="vazio">Nenhuma habilidade. Escolha perfil e vocação no topo da ficha.</div>';
    };
    lista();
  },
  modalTexto(titulo, h, ok) {
    h = clone(h || { id: DB.id(), nome: '', desc: '', aprimorado: '' });
    const corpo = document.createElement('div');
    corpo.innerHTML = `<div class="fld"><label>Nome*</label><input class="wfull" value="${esc(h.nome)}"></div><div class="fld" style="margin-top:10px"><label>Descrição</label><div class="rte-slot"></div></div><div class="fld" style="margin-top:10px"><label>Versão aprimorada (opcional)</label><textarea class="apr">${esc(h.aprimorado || '')}</textarea></div>`;
    $('input', corpo).oninput = e => h.nome = e.target.value;
    $('.apr', corpo).oninput = e => h.aprimorado = e.target.value;
    $('.rte-slot', corpo).appendChild(UI.rte(h.desc, v => h.desc = v));
    const m = UI.modal({ titulo, corpo, classe: 'medio', rodape: `<button class="btn-txt cancel">Cancelar</button><button class="btn ok">Salvar</button>` });
    $('.cancel', m.el).onclick = () => m.fechar();
    $('.ok', m.el).onclick = () => { if (!h.nome) return UI.toast('Dê um nome.'); ok(h); m.fechar(); };
  },

  abaRituais(c) {
    const a = this.a; let f = '';
    const fr = this.filtro(c, 'Filtrar rituais', v => { f = v; lista(); }, 'Adicionar');
    $('.btn', fr).onclick = () => Catalogo.rituais(r => { a.rituais.push(Object.assign({ id: DB.id(), versao: 0, pts: 0 }, r)); this.salvar(); this.renderAba(); });
    const p = periciaDe(a, 'ocultismo');
    const d = document.createElement('div');
    d.innerHTML = `<div class="dt-row">CONJURAÇÃO <small>Ocultismo (${ATTR_NOME[p.attr].slice(0, 3).toUpperCase()} d${valorAttr(a, p.attr)} + d${passoDado(p.d, num(p.passo))}) contra DT 10 · 1 PD por fase</small></div><div class="hab-info"><span>Rituais conhecidos: <b>${a.rituais.length}</b> de ${limiteRituais(a)} (metade da Mente)</span>${a.afinidade && num(a.nex) >= 50 ? `<span>Afinidade: ${esc(a.afinidade)} (−${num(a.nex) >= 99 ? 10 : 5} na PA)</span>` : ''}</div><div class="dir"><button class="btn-sec so-edicao">Novo Ritual</button></div>`;
    c.appendChild(d);
    $('.btn-sec', d).onclick = () => Catalogo.editarRitual(null, r => { a.rituais.push(Object.assign({ versao: 0, pts: 0 }, r)); this.salvar(); this.renderAba(); });
    const box = document.createElement('div'); c.appendChild(box);
    const lista = () => {
      box.innerHTML = '';
      const rs = a.rituais.filter(r => !f || normal(r.nome).includes(f));
      if (!rs.length) box.innerHTML = '<div class="vazio">Nenhum ritual.</div>';
      rs.forEach(r => {
        const v = num(r.versao), pa = paRitual(a, r, v), pts = num(r.pts), pct = Math.min(100, pts / pa * 100);
        const conj = document.createElement('div'); conj.className = 'conj';
        conj.innerHTML = `<div class="conj-ver">${['Normal', 'Discente', 'Verdadeiro'].map((x, i) => `<button class="pilula ${v === i ? 'on' : ''}" data-v="${i}" ${i && !(i === 1 ? r.discente : r.verdadeiro) ? 'disabled' : ''}>${x}</button>`).join('')}</div>
          <div class="conj-bar"><div class="fill" style="width:${pct}%"></div><span>${pts} / ${pa} PA</span></div>
          <div class="conj-bts"><button class="btn conj-go so-edicao-livre">${pts ? 'Continuar conjuração' : 'Conjurar'}</button>${pts ? '<button class="btn-txt conj-x">Cancelar</button>' : ''}${(v === 0 ? r.dano : v === 1 ? (r.danoDiscente || r.dano) : r.danoVerdadeiro) ? `<button class="mini-b conj-ef" title="Rolar o efeito">Efeito: ${esc(v === 0 ? r.dano : v === 1 ? (r.danoDiscente || r.dano) : r.danoVerdadeiro)}</button>` : ''}</div>`;
        $$('[data-v]', conj).forEach(b => b.onclick = e => { e.stopPropagation(); if (!this.podeEditar) return; r.versao = +b.dataset.v; this.salvar(); lista(); });
        $('.conj-go', conj).onclick = e => { e.stopPropagation(); this.conjurar(r); lista(); };
        const cx = $('.conj-x', conj); if (cx) cx.onclick = e => { e.stopPropagation(); r.pts = 0; this.salvar(); lista(); };
        const ef = $('.conj-ef', conj); if (ef) ef.onclick = e => { e.stopPropagation(); const txt = v === 0 ? r.dano : v === 1 ? (r.danoDiscente || r.dano) : r.danoVerdadeiro; const x = Dados.expr(txt); if (x) this.rolar({ tipo: 'teste', titulo: r.nome, det: x.det, total: x.total }); };
        const el = UI.acc({ titulo: r.nome, sub: Catalogo.tagElem(r.elemento), meta: `<span><b>PA:</b> ${pa}${pa !== num(r.pa) + (v === 1 ? num(r.paDiscente || 5) : v === 2 ? num(r.paVerdadeiro || 10) : 0) ? ' (com reduções)' : ''}</span>${pts ? `<span><b>Progresso:</b> ${pts}/${pa}</span>` : ''}`, corpo: `${Catalogo.corpoRitual(r)}<label class="chk-pred"><input type="checkbox" class="pred" ${r.predileto ? 'checked' : ''}> Ritual predileto (−5 PA, habilidade Aprender ritual com afinidade)</label>`, direita: conj,
          aoRemover: this.podeEditar ? () => { a.rituais = a.rituais.filter(x => x.id !== r.id); this.salvar(); this.renderAba(); } : null,
          aoEditar: this.podeEditar ? () => Catalogo.editarRitual(r, n => { Object.assign(r, n); this.salvar(); this.renderAba(); }) : null });
        const pr = $('.pred', el); pr.onchange = () => { if (!this.podeEditar) return; r.predileto = pr.checked; this.salvar(); lista(); };
        box.appendChild(el);
      });
    };
    lista();
  },
  // Uma fase de conjuração: 1 PD e um teste de Ocultismo (DT 10, mas o mestre pode mudar).
  // Depois da rolagem a pessoa diz se passou (soma a RA) ou falhou (soma a RB e perde mais 2 PD).
  conjurar(r) {
    const a = this.a; if (!this.podeEditar) return UI.toast('Você não pode editar esta ficha.');
    if (a.pd.a < 1) return UI.toast('Sem PD para conjurar.');
    const pa = paRitual(a, r, num(r.versao));
    a.pd.a -= 1; this.salvar(); this.renderStats();
    const t = this.testar({ titulo: 'Conjuração: ' + r.nome, pericia: 'ocultismo', dt: 10, nota: '' });
    const corpo = document.createElement('div');
    corpo.innerHTML = `<p style="font-size:14px;line-height:1.6;margin:0 0 6px">Rolou <b>${t.total}</b> (RA ${t.ra}, RB ${t.rb}). A DT padrão é 10, mas vale a que o mestre disser.</p>
      <p style="font-size:13px;color:#aab8d2;margin:0">Pontuação do ritual: ${num(r.pts)} de ${pa}.</p>`;
    const m = UI.modal({ titulo: 'Conjuração: ' + r.nome, corpo, classe: 'pequeno', rodape: `<button class="btn-sec cj-falhou">Falhou (+RB ${t.rb}, −2 PD)</button><button class="btn cj-passou">Passou (+RA ${t.ra})</button>` });
    const fim = passou => {
      m.fechar();
      const ganho = passou ? t.ra : t.rb; let txt = '';
      if (!passou) { a.pd.a -= 2; txt = ' −2 PD extras.'; }
      r.pts = num(r.pts) + ganho;
      if (r.pts >= pa) { UI.toast(`${r.nome} conjurado! (${r.pts}/${pa})${txt}`); this.rolar({ tipo: 'teste', titulo: r.nome + ' — ritual conjurado', det: `Pontuação ${r.pts} de ${pa}`, total: r.pts }); r.pts = 0; }
      else UI.toast(`+${ganho} na pontuação (${r.pts}/${pa}).${txt} Gaste 1 PD na próxima fase geral.`);
      this.salvar(); this.renderStats(); if (this.aba === 'RITUAIS') this.renderAba();
    };
    $('.cj-passou', m.el).onclick = () => fim(true);
    $('.cj-falhou', m.el).onclick = () => fim(false);
  },

  abaInventario(c) {
    const a = this.a; let f = '';
    const fr = this.filtro(c, 'Filtrar itens', v => { f = v; lista(); }, 'Adicionar');
    $('.btn', fr).onclick = () => Catalogo.itens(it => { a.inventario.push(Object.assign({ id: DB.id(), equipado: false, especiais: [] }, it)); this.recalc(); this.salvar(); this.renderAba(); });
    const gasto = a.inventario.reduce((s, i) => s + (i.semCusto ? 0 : custoItem(i)), 0), total = espacosCompra(a);
    const peso = a.inventario.reduce((s, i) => s + pesoItem(i), 0), lim = limiteItens(a);
    const d = document.createElement('div');
    d.innerHTML = `<div class="inv-grid o2">
        <span>RIQUEZA</span><div class="vals"><div class="box">${riquezaDe(a)}</div><span class="mini-l">outros</span><div class="box"><input type="number" data-i="riquezaOutros" value="${num(a.riquezaOutros)}"></div><small class="nota-i">1 + patamar${vocacaoBonus(a).riqueza ? ' + Herança' : ''}</small></div>
        <span>ESPAÇOS DE COMPRA</span><div class="vals"><div class="box ${gasto > total ? 'over' : ''}">${gasto}</div><span class="mini-l">de</span><div class="box">${total}</div><small class="nota-i">2 × riqueza</small></div>
        <span>ITENS CARREGADOS</span><div class="vals"><div class="box ${peso > lim ? 'over' : ''}">${fmtNum(peso)}</div><span class="mini-l">de</span><div class="box">${lim}</div><small class="nota-i ${peso > lim ? 'over-t' : ''}">${peso > 2 * lim ? 'Acima do máximo absoluto!' : peso > lim ? 'Sobrecarregado: −1 passo em Físico' : 'Valor do Físico (máx. ' + 2 * lim + ')'}</small></div>
      </div>
      <div class="novo-row so-edicao"><label>NOVO</label>${[['arma', 'Arma'], ['armadura', 'Armadura'], ['municao', 'Munição'], ['geral', 'Geral']].map(([k, n]) => `<button class="btn-sec" data-novo="${k}">${n}</button>`).join('')}</div>`;
    c.appendChild(d);
    $$('[data-i]', d).forEach(i => i.onchange = () => { a[i.dataset.i] = num(i.value); this.salvar(); this.renderAba(); });
    $$('[data-novo]', d).forEach(b => b.onclick = () => this.modalItem(null, b.dataset.novo));
    const box = document.createElement('div'); c.appendChild(box);
    const lista = () => {
      box.innerHTML = '';
      const its = a.inventario.filter(i => !f || normal(i.nome).includes(f)).sort((x, y) => x.nome.localeCompare(y.nome));
      if (!its.length) box.innerHTML = '<div class="vazio">Inventário vazio.</div>';
      its.forEach(it => {
        let dir = document.createElement('div'); dir.className = 'inv-dir';
        if (it.tipoItem === 'arma' || it.tipoItem === 'armadura') {
          const b = document.createElement('button'); b.className = 'check-equip so-edicao-livre'; b.title = 'Equipar'; b.innerHTML = it.equipado ? IC.check : '';
          b.onclick = e => { e.stopPropagation(); if (!this.podeEditar) return; it.equipado = !it.equipado; this.recalc(); this.salvar(); this.renderAba(); this.renderStats(); };
          dir.appendChild(b);
        }
        if (it.tipoItem === 'municao') {
          dir.innerHTML = `<span class="mun-d">${num(it.dado) ? dadoSVG(it.dado, 'd' + it.dado) : '<b style="color:#e55">vazio</b>'}</span><button class="mini-b so-edicao-livre" data-mfim="1" title="Fim da cena: role o dado de munição; se sair 1, ele desce um passo">Fim de cena</button>`;
          $('[data-mfim]', dir).onclick = e => { e.stopPropagation(); if (!this.podeEditar || !num(it.dado)) return; const v = Dados.d(num(it.dado)); let msg = `Dado de munição d${it.dado}: ${v}.`; if (v === 1) { it.dado = num(it.dado) <= 4 ? 0 : passoDado(it.dado, -1); msg += it.dado ? ` Desceu para d${it.dado}.` : ' A munição acabou!'; } this.rolar({ tipo: 'teste', titulo: 'Munição: ' + it.nome, det: msg, total: v }); this.salvar(); lista(); };
        }
        if (num(it.usos) || it.usosMedicina) {
          const max = it.usosMedicina ? idxDado(periciaDe(a, 'medicina').d) + 1 : num(it.usos);
          if (it.restantes == null) it.restantes = max;
          const u = document.createElement('span'); u.className = 'usos'; u.innerHTML = `<button class="mini-b so-edicao-livre" data-u="-1">−</button><b>${num(it.restantes)}/${max}</b><button class="mini-b so-edicao-livre" data-u="1">+</button>${it.cura ? `<button class="mini-b" data-cura="1" title="Usar e rolar a cura">Usar ${esc(it.cura)}</button>` : ''}`;
          $$('[data-u]', u).forEach(b => b.onclick = e => { e.stopPropagation(); if (!this.podeEditar) return; it.restantes = Math.max(0, Math.min(max, num(it.restantes) + +b.dataset.u)); this.salvar(); lista(); });
          const cu = $('[data-cura]', u); if (cu) cu.onclick = e => { e.stopPropagation(); if (num(it.restantes) <= 0) return UI.toast('Sem usos.'); let dado = it.cura; const apr = (it.especiais || []).filter(x => x === 'Kit médico aprimorado').length; if (apr) dado = '2d' + passoDado(4, apr); const x = Dados.expr(dado); const bonus = a.vocacao === 'Médico' ? 3 : 0; if (this.podeEditar) { it.restantes = num(it.restantes) - 1; this.salvar(); } this.rolar({ tipo: 'teste', titulo: it.nome + ' (cura)', det: x.det + (bonus ? ' +3 Médico' : ''), total: x.total + bonus }); lista(); };
          dir.appendChild(u);
        }
        const meta = this.metaItem(it);
        box.appendChild(UI.acc({ titulo: it.nome, meta, corpo: Catalogo.corpoItem(it), direita: dir.children.length ? dir : null,
          aoRemover: this.podeEditar ? () => { a.inventario = a.inventario.filter(x => x.id !== it.id); this.recalc(); this.salvar(); this.renderAba(); this.renderStats(); } : null,
          aoEditar: this.podeEditar ? () => this.modalItem(it) : null }));
      });
    };
    lista();
  },
  metaItem(it) {
    const c = `<span><b>Custo:</b> ${custoItem(it)}</span>`;
    if (it.tipoItem === 'arma') return `<span><b>Dano:</b> RA${num(it.bonus) + (it.especiais || []).filter(e => e === 'Afiada' || e === 'Cruel').length ? '+' + (num(it.bonus) + (it.especiais || []).filter(e => e === 'Afiada' || e === 'Cruel').length) : ''}</span><span>${esc(it.classe || '')} · ${it.distancia ? 'Distância' : 'Corpo a corpo'}</span>${c}`;
    if (it.tipoItem === 'armadura') return `<span><b>PA:</b> ${num(it.pa) + (it.especiais || []).filter(e => e === 'Resistente').length}</span>${c}`;
    if (it.tipoItem === 'municao') return `<span><b>Para:</b> ${esc(it.arma || '—')}</span>${c}`;
    return `${it.pericia ? `<span><b>Perícia:</b> ${esc(it.pericia)}</span>` : ''}${c}`;
  },
  recalc() { aplicarMaximos(this.a); },
  modalItem(it, tipoNovo) {
    Catalogo.editarItem(it, tipoNovo, n => {
      const a = this.a, i = a.inventario.findIndex(x => x.id === n.id);
      if (i >= 0) a.inventario[i] = n; else a.inventario.push(n);
      this.recalc(); this.salvar(); this.renderAba(); this.renderStats();
    });
  },

  // Escolher um personagem da mesma campanha para virar vínculo: copia só a foto e o nome
  async vinculoDaMesa() {
    if (!this.podeEditar) return;
    const a = this.a, corpo = document.createElement('div');
    corpo.innerHTML = '<div class="vazio">Carregando os agentes da mesa…</div>';
    const m = UI.modal({ titulo: 'Vínculo com agente da mesa', corpo, classe: 'medio' });
    let l = [];
    try { l = (await DB.query('agents', [['campanhaId', '==', a.campanhaId]])).filter(x => x.id !== this.id && !Designar.comCampanha(x)); }
    catch (e) { corpo.innerHTML = '<div class="vazio">Não consegui carregar os agentes da campanha.</div>'; return; }
    const ja = n => a.vinculos.some(v => v.agenteId ? v.agenteId === n.id : normal(v.nome) === normal(n.nome || ''));
    corpo.innerHTML = `<p style="margin:0 0 12px;font-size:13px;color:#9fb0c8">Vem só a foto e o nome. O valor e a descrição você preenche depois.</p>${l.length ? '' : '<div class="vazio">Nenhum outro agente nesta campanha.</div>'}`;
    l.sort((x, y) => (x.nome || '').localeCompare(y.nome || '')).forEach(x => {
      const r = document.createElement('div'); r.className = 'jog-card'; r.style.marginBottom = '8px';
      const tem = ja(x);
      r.innerHTML = `${UI.avatar(x.foto)}<b style="flex:1;min-width:0">${esc(x.nome || '[Sem nome]')}</b><button class="btn" ${tem ? 'disabled' : ''}>${tem ? 'Já é vínculo' : 'Adicionar'}</button>`;
      $('.btn', r).onclick = () => {
        a.vinculos.push({ id: DB.id(), agenteId: x.id, nome: x.nome || '', foto: x.foto || '', desc: '', valor: 0 });
        this.salvar(); this.renderAba(); m.fechar(); UI.toast((x.nome || 'Agente') + ' agora é um vínculo.');
      };
      corpo.appendChild(r);
    });
  },
  abaVinculos(c) {
    const a = this.a; a.vinculos = a.vinculos || [];
    const soma = a.vinculos.reduce((s, v) => s + num(v.valor), 0), lim = valorAttr(a, 'emo');
    const d = document.createElement('div');
    d.innerHTML = `<div class="hab-info"><span>Pontos de vínculo: <b class="${soma > lim ? 'over-t' : ''}">${soma}</b> de ${lim} (valor da Emoção)</span><label class="chk-pred" style="margin:0"><input type="checkbox" class="inv-v" ${a.vinculoInvocado ? 'checked' : ''}> Vínculo invocado nesta sessão</label></div>
      <div class="dir vin-bts">${a.campanhaId ? '<button class="btn-sec so-edicao mesa-v" title="Criar um vínculo com um personagem desta campanha (vem só a foto e o nome)">Agente da mesa</button>' : ''}<button class="btn-sec so-edicao novo-v">Novo Vínculo</button></div><div class="vin-lista"></div>
      <details class="ref-regra"><summary>Como funcionam os vínculos</summary>
        <p>Vínculos são as pessoas e laços que prendem o agente à vida fora da Ordem: família, amigos, colegas, outros agentes. Pelo que o sistema mostrou até agora, dá para fortalecer um vínculo a cada cena, o total de pontos de vínculo é limitado pela sua Emoção e, uma vez por sessão, você pode invocar um vínculo para receber um benefício poderoso.</p>
        <p><b>No playtest beta</b> (relações): descreva o que sente pela pessoa e como isso te ajuda, uma vez por missão por relação. As bolinhas são o grau: <b>1 · Afinidade</b> — +1d6 num teste ligado à pessoa ou ao ajudá-la. <b>2 · Vínculo</b> — +1d8, ou uma ação motivando: ela recupera 2d4 PD. <b>3 · Devoção</b> — +1d12, ou motivar: 2d6 PD, ou uma ação extra para ajudá-la se ela estiver em perigo.</p>
        <p><span class="roxo">Regras da comunidade (opcional):</span> <b>Motivação</b> — 3 PD para somar o valor de um vínculo em um teste, uma vez por sessão. <b>Projetar</b> — reduza um vínculo em 1 para anular uma perda de PD, uma vez por cena. No interlúdio: <b>Fortalecer</b> (teste DT 7 para voltar um vínculo a 3), <b>Novo vínculo</b> (teste DT 7, começa em 2), <b>Treinamento especial</b> e <b>Estudar ocultismo</b> (custam 1 ponto de vínculo).</p></details>`;
    c.appendChild(d);
    $('.inv-v', d).onchange = e => { if (!this.podeEditar) return; a.vinculoInvocado = e.target.checked; this.salvar(); };
    $('.novo-v', d).onclick = () => { a.vinculos.push({ id: DB.id(), nome: '', desc: '', valor: 0, foto: '' }); this.salvar(); this.renderAba(); };
    const mv = $('.mesa-v', d); if (mv) mv.onclick = () => this.vinculoDaMesa();
    const box = $('.vin-lista', d);
    if (!a.vinculos.length) box.innerHTML = '<div class="vazio">Nenhum vínculo. Quem espera o seu agente voltar para casa?</div>';
    a.vinculos.forEach((v, i) => {
      const val = Math.max(0, Math.min(3, num(v.valor)));
      const el = document.createElement('div'); el.className = 'vin2';
      el.innerHTML = `<button class="vin-foto" title="${v.foto ? 'Trocar foto' : 'Colocar foto'}">${v.foto ? `<img src="${esc(v.foto)}" alt="">` : `<span class="vin-foto-ph">${IC.img || '+'}<small>foto</small></span>`}</button>
        <div class="vin-cab"><input class="vin-nome vn" value="${esc(v.nome)}" placeholder="Nome do vínculo">
          <div class="vin-linha"><div class="vin-bolas" title="Valor do vínculo (0 a 3)">${[0, 1, 2].map(k => `<button class="vb ${k < val ? 'on' : ''}" data-b="${k}" aria-label="${k + 1}"></button>`).join('')}</div>
          <div class="vin-acoes"><button class="mini-b" data-mot="1" title="Motivação (regra da comunidade): soma o valor do vínculo em um teste">Motivação</button><button class="icon-btn so-edicao rm" title="Remover vínculo">${IC.lixo}</button></div></div></div>
        <textarea class="vin-desc vd" rows="3" placeholder="Quem é, o que vocês têm em comum, o que a Ordem pode tirar dessa relação…">${esc(v.desc)}</textarea>`;
      $('.vn', el).oninput = e => { v.nome = e.target.value; this.salvar(); };
      $('.vd', el).oninput = e => { v.desc = e.target.value; this.salvar(); };
      $$('[data-b]', el).forEach(b => b.onclick = () => { if (!this.podeEditar) return; const k = +b.dataset.b; v.valor = k < val ? k : k + 1; this.salvar(); this.renderAba(); });
      $('.vin-foto', el).onclick = async () => {
        if (!this.podeEditar) return;
        if (v.foto && await UI.confirmar('Remover a foto de <b>' + esc(v.nome || 'vínculo') + '</b>? (Cancelar para escolher outra)', 'Remover')) { v.foto = ''; this.salvar(); return this.renderAba(); }
        const img = await UI.escolherImagem(240); if (img) { v.foto = img; this.salvar(); this.renderAba(); }
      };
      $('[data-mot]', el).onclick = () => { this.rolar({ tipo: 'teste', titulo: 'Motivação: ' + (v.nome || 'vínculo'), det: 'Some o valor do vínculo no teste (3 PD)', total: val }); };
      $('.rm', el).onclick = async () => { if (await UI.confirmar('Remover o vínculo <b>' + esc(v.nome) + '</b>?', 'Remover')) { a.vinculos.splice(i, 1); this.salvar(); this.renderAba(); } };
      box.appendChild(el);
    });
  },

  abaDescricao(c) {
    const a = this.a;
    const campos = [['anotacoes', 'Anotações', ''], ['aparencia', 'Aparência', 'Nome, gênero, idade, descrição física...'], ['personalidade', 'Personalidade', 'Traços marcantes, opiniões, ideais...'], ['historico', 'Histórico', 'Infância, família, contato com o Paranormal, eventos bons e ruins...'], ['objetivo', 'Objetivo', 'Por que ele enfrenta o Outro Lado?']];
    const d = document.createElement('div'); d.className = 'desc-tab';
    d.innerHTML = `<div class="fld"><label>Conceito</label><input class="sheet-input" data-conc="1" value="${esc(a.conceito || '')}" placeholder="O esqueleto do personagem em uma frase"></div>` + campos.map(([k, n, ph]) => `<div class="fld"><label>${n}</label><textarea data-d="${k}" placeholder="${ph}">${esc(a.desc[k])}</textarea></div>`).join('');
    $('[data-conc]', d).oninput = e => { a.conceito = e.target.value; this.salvar(); };
    $$('[data-d]', d).forEach(t => t.oninput = () => { a.desc[t.dataset.d] = t.value; this.salvar(); });
    c.appendChild(d);
  },

  // Distribuição personalizada: quanto PV e PD o agente ganha por nível
  modalDistribuicao() {
    const a = this.a, [pp, pd] = distribuicaoDe(Object.assign({}, a, { distribuicao: 'Personalizado' }));
    const corpo = document.createElement('div');
    corpo.innerHTML = `<p style="margin:0 0 12px;font-size:13px;color:#bbb;line-height:1.5">PV começa no valor do Físico e PD no da Emoção. Escolha quanto o agente ganha a cada nível.</p>
      <div class="form-grid"><div class="fld"><label>PV por nível</label><input class="w80" type="number" min="0" data-dp="pv" value="${pp}"></div><div class="fld"><label>PD por nível</label><input class="w80" type="number" min="0" data-dp="pd" value="${pd}"></div></div>
      <p style="margin:10px 0 0;font-size:11.5px;color:#8aa0c0">Também dá para digitar o máximo direto no número de PV/PD da ficha.</p>`;
    const m = UI.modal({ titulo: 'Distribuição personalizada', corpo, classe: 'pequeno', rodape: '<button class="btn ok">Salvar</button>' });
    const ok = () => { a.distribuicao = 'Personalizado'; a.distPv = Math.max(0, num($('[data-dp="pv"]', corpo).value)); a.distPd = Math.max(0, num($('[data-dp="pd"]', corpo).value)); aplicarMaximos(a); this.salvar(); this.renderStats(); m.fechar(); };
    $('.ok', m.el).onclick = ok;
    $$('input', corpo).forEach(i => i.onkeydown = e => { if (e.key === 'Enter') ok(); });
  },

  modalSkins() {
    const a = this.a, corpo = document.createElement('div'); corpo.className = 'skins-sec';
    const cores = [['Azul', ''], ['Vermelho', '#ef4444'], ['Laranja', '#f97316'], ['Amarelo', '#facc15'], ['Verde', '#22c55e'], ['Roxo', '#B24DED'], ['Rosa', '#ec4899'], ['Rosa pastel', '#f9a8d4'], ['Branco', '#e5e7eb']];
    const corAtual = a.corFicha || '';
    const corCss = v => v || '#5A8AE6';
    corpo.innerHTML = `<h3>Cor da ficha</h3><div class="cores-ficha">${cores.map(([nome, hex]) =>
      `<button class="cor-fic ${corAtual === hex ? 'on' : ''}" data-cor="${hex}" title="${nome}"><span class="cor-bola" style="background:${corCss(hex)}"></span><span>${nome}</span></button>`).join('')}</div>`
      + Object.entries(SKINS).map(([grp, lista]) => `<h3>${grp}</h3><div class="skins">${lista.map(s => {
      const sk = { nome: s[0], cor: s[1], cor2: grp === 'Relíquias' ? s[2] : undefined, elemento: grp === 'Elementos' ? s[0] : undefined };
      return `<button class="skin ${a.skin && a.skin.nome === s[0] ? 'on' : ''}" data-s='${esc(JSON.stringify(sk))}'>${hexSkin(sk)}<span>| ${esc(s[0])}</span></button>`; }).join('')}</div>`).join('');
    UI.modal({ titulo: 'Personalização', corpo });
    $$('.cor-fic', corpo).forEach(b => b.onclick = () => {
      a.corFicha = b.dataset.cor; this.salvar();
      $$('.cor-fic', corpo).forEach(x => x.classList.remove('on')); b.classList.add('on');
      const f = $('.ficha', this.root); if (f) { if (a.corFicha) f.style.setProperty('--roxo', a.corFicha); else f.style.removeProperty('--roxo'); f.toggleAttribute('data-clara', corClara(a.corFicha)); }
    });
    $$('.skin', corpo).forEach(b => b.onclick = () => { a.skin = JSON.parse(b.dataset.s); a.skinEscolhida = true; this.salvar(); $$('.skin', corpo).forEach(x => x.classList.remove('on')); b.classList.add('on'); Rolagens.mostrar({ tipo: 'teste', titulo: 'Prévia', det: '[8] + [6]', total: 14, skin: a.skin }); });
  },

  modalConfig() {
    const a = this.a, cfg = a.config, corpo = document.createElement('div');
    let aba = 'Ficha';
    const desenhar = () => {
      corpo.innerHTML = `<div class="tabs" style="margin-bottom:18px"><button class="${aba === 'Ficha' ? 'on' : ''}">Ficha</button><button class="${aba === 'Stream' ? 'on' : ''}">Stream</button></div><div class="cc"></div>`;
      $$('.tabs button', corpo).forEach(b => b.onclick = () => { aba = b.textContent; desenhar(); });
      const cc = $('.cc', corpo);
      if (aba === 'Ficha') {
        cc.innerHTML = `<div class="form-grid"><div class="fld"><label style="font-size:14px">Bônus de PV máximo</label><small style="font-size:10px;color:#bbb">Habilidades e itens (ex.: Sangue de ferro, Guardião)</small><input class="w60" type="number" data-b="pvOutros" value="${num(a.pvOutros)}"></div><div class="fld"><label style="font-size:14px">Bônus de PD máximo</label><small style="font-size:10px;color:#bbb">Habilidades e itens (ex.: Potencial aprimorado)</small><input class="w60" type="number" data-b="pdOutros" value="${num(a.pdOutros)}"></div></div>
          <div class="fld" style="margin-top:12px"><label style="font-size:15px">Mostrar ataque desarmado</label><div class="t0"></div></div>
          <div class="fld" style="margin-top:16px"><label style="font-size:15px">Ficha privada</label><small style="font-size:10px;color:#bbb">Apenas você e o mestre da campanha poderão visualizar a ficha. A ficha ainda aparece no Escudo do Mestre para outros jogadores</small><div class="t1"></div></div>
          <div class="fld" style="margin-top:16px"><label style="font-size:15px">Permitir que o Mestre da campanha edite minha ficha</label><div class="t2"></div></div>
          <div class="fld" style="margin-top:16px"><label style="font-size:15px">Permitir que qualquer pessoa edite minha ficha</label><small style="font-size:10px;color:#bbb">Atenção: com essa opção ligada qualquer pessoa pode editar sua ficha. É recomendado deixar ligada só por pouco tempo</small><div class="t3"></div></div>
          <div style="margin-top:18px"><button class="btn-sec recalc">Recalcular e encher PV e PD</button></div>`;
        $$('[data-b]', cc).forEach(i => i.onchange = () => { a[i.dataset.b] = num(i.value); aplicarMaximos(a); this.salvar(); this.renderStats(); });
        $('.t0', cc).appendChild(UI.toggle(!a.esconderDesarmado, v => { a.esconderDesarmado = !v; this.salvar(); if (this.aba === 'COMBATE') this.renderAba(); }));
        $('.t1', cc).appendChild(UI.toggle(cfg.privada, v => { cfg.privada = v; this.salvar(); }));
        $('.t2', cc).appendChild(UI.toggle(cfg.mestreEdita, v => { cfg.mestreEdita = v; this.salvar(); }));
        $('.t3', cc).appendChild(UI.toggle(cfg.todosEditam, v => { cfg.todosEditam = v; this.salvar(); }));
        $('.recalc', cc).onclick = () => { aplicarMaximos(a, true); this.salvar(); this.renderStats(); UI.toast('PV e PD recalculados.'); };
        if (a.owner !== DB.user.uid) $$('button, select, input', cc).forEach(b => { if (!b.closest('.tabs')) b.disabled = true; });
      } else {
        const url = location.href.split('#')[0] + '#/portrait/' + this.id;
        cc.innerHTML = `<p style="font-size:13px;line-height:1.6">Use este link como <b>fonte de navegador</b> no OBS para mostrar o retrato do agente com as barras de vida e determinação atualizando em tempo real.</p>
          <div class="fld"><input class="wfull" readonly value="${esc(url)}"></div><div style="margin-top:10px;display:flex;gap:10px"><button class="btn cp">Copiar</button><a class="btn-sec" href="${esc(url)}" target="_blank" style="text-decoration:none">Abrir</a></div>`;
        $('.cp', cc).onclick = () => { navigator.clipboard && navigator.clipboard.writeText(url); UI.toast('Link copiado.'); };
      }
    };
    desenhar();
    UI.modal({ titulo: 'Configurações', corpo, classe: 'grande' });
  },

  mobile() { return window.matchMedia('(max-width: 760px)').matches; },
  SECOES: [['info', 'INFORMAÇÕES'], ['desc', 'DESCRIÇÃO'], ['attr', 'ATRIBUTOS'], ['per', 'PERÍCIAS'], ['comb', 'COMBATE'], ['inv', 'INVENTÁRIO'], ['hab', 'HABILIDADES'], ['rit', 'RITUAIS'], ['vin', 'VÍNCULOS']],
  irSecao(id) {
    this.secao = id;
    const aba = { desc: 'DESCRIÇÃO', comb: 'COMBATE', inv: 'INVENTÁRIO', hab: 'HABILIDADES', rit: 'RITUAIS', vin: 'VÍNCULOS' }[id];
    const f = $('.ficha', this.root); if (f) f.dataset.sec = id;
    if (aba && aba !== this.aba) { this.aba = aba; this.renderAba(); }
    window.scrollTo(0, 0);
  },
  navSecoes() {
    $$('.sec-nav').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'sec-nav';
    d.innerHTML = `<div class="sec-grid">${this.SECOES.map(([k, n]) => `<button data-s="${k}" class="${k === this.secao ? 'on' : ''}">${n}</button>`).join('')}</div><button class="fab fab-fechar" aria-label="Fechar">${IC.x}</button>`;
    const fechar = () => d.remove();
    d.onclick = e => { if (e.target === d) fechar(); };
    $('.fab-fechar', d).onclick = fechar;
    $$('[data-s]', d).forEach(b => b.onclick = () => { fechar(); this.irSecao(b.dataset.s); });
    document.body.appendChild(d);
  },
  gavetaLog() {
    const aberto = $('.res-gaveta'); const fab = $('.fab-log');
    if (aberto) { aberto._fechar(); return; }
    const g = document.createElement('div'); g.className = 'res-gaveta';
    g.innerHTML = `<div class="rg-painel"><div class="rg-topo"><h3>Resultados</h3><button class="icon-btn rg-x" aria-label="Fechar resultados" title="Fechar">${IC.x}</button></div><div class="res-lista"></div></div>`;
    const corpo = $('.res-lista', g); let unsub = null;
    g._fechar = () => { unsub && unsub(); this._pintarLog = null; g.remove(); if (fab) fab.innerHTML = IC.log; document.removeEventListener('keydown', esc); if (App.aoSair === sair) App.aoSair = sairAntes; };
    const esc = e => { if (e.key === 'Escape') g._fechar(); }; document.addEventListener('keydown', esc);
    $('.rg-x', g).onclick = () => g._fechar();
    // Fecha sozinha se sair da ficha
    const sairAntes = App.aoSair, sair = () => { g._fechar(); sairAntes && sairAntes(); }; App.aoSair = sair;
    g.onclick = e => { if (e.target === g) g._fechar(); };
    if (fab) fab.innerHTML = IC.x;
    document.body.appendChild(g);
    const pintar = rs => { corpo.innerHTML = rs.length ? rs.map(r => Rolagens.card(r)).join('') : '<div class="vazio">Nenhuma rolagem ainda.</div>'; corpo.scrollTop = 1e6; };
    if (this.a.campanhaId) unsub = DB.watchQuery('campaigns/' + this.a.campanhaId + '/rolls', [], rs => pintar(rs.filter(r => !r.privado || r.uid === DB.user.uid || this.souMestre).sort((x, y) => x.t - y.t).slice(-60)));
    else { this._pintarLog = pintar; pintar(this.logLocal); }
  },
  modalLog() {
    const corpo = document.createElement('div'); corpo.className = 'res-lista';
    let unsub = null;
    UI.modal({ titulo: 'Rolagens', corpo, classe: 'medio', aoFechar: () => unsub && unsub() });
    if (this.a.campanhaId) {
      unsub = DB.watchQuery('campaigns/' + this.a.campanhaId + '/rolls', [], rs => {
        rs = rs.filter(r => !r.privado || r.uid === DB.user.uid || this.souMestre).sort((x, y) => x.t - y.t).slice(-40);
        corpo.innerHTML = rs.length ? rs.map(r => Rolagens.card(r)).join('') : '<div class="vazio">Nenhuma rolagem na campanha ainda.</div>';
        corpo.scrollTop = 1e6;
      });
    } else corpo.innerHTML = this.logLocal.length ? this.logLocal.map(r => Rolagens.card(r)).join('') : '<div class="vazio">Nenhuma rolagem nesta sessão. Adicione o agente a uma campanha para compartilhar as rolagens.</div>';
  },
};

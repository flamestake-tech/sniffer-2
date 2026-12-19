// ===== Ameaças e Homebrew (Ordem 2) =====
const ELEM_BG = { Conhecimento: ['#3d2b00', '#c99a06'], Energia: ['#120a1e', '#4b2a8c'], Morte: ['#111', '#2c2c2c'], Sangue: ['#2a0505', '#6a0d12'], Medo: ['#1a1a22', '#4a4a5a'], Realidade: ['#121315', '#24272b'] };
const attrDaPericia = nome => { const p = PERICIAS.find(x => normal(x.nome) === normal(String(nome).replace(/\s*\(.*\)$/, ''))); return p ? p.attr : 'fis'; };

const Ameacas = {
  async todas() {
    let hb = [];
    try { hb = (await DB.query('homebrew', [['owner', '==', DB.user.uid], ['tipo', '==', 'ameaca']])).map(h => Object.assign(novaAmeaca(), h.dados, { id: 'hb-' + h.id, _hb: h.id, base: false })); } catch (e) {}
    return [...AMEACAS_BASE.map(a => Object.assign({}, a, { imagem: a.imagem || IMG_AMEACA[a.img] || '' })), ...hb];
  },
  resumoAttrs(a) { return ATRIBUTOS.map(x => `${x.sigla} d${num((a.attrs || {})[x.id]) || 4}`).join(' · '); },

  card(a, botoes, gear, onShare) {
    const d = document.createElement('div'); d.className = 'ame-card';
    const [c1, c2] = ELEM_BG[a.elemento] || ELEM_BG.Sangue, cor = ELEM_COR[a.elemento] || '#b3161f';
    const bn = bannerElem(a.elemento);
    d.innerHTML = `<div class="bg" style="background:${bn ? `linear-gradient(90deg,rgba(0,0,0,.6),rgba(0,0,0,.2)),url('${bn}') center/cover` : `radial-gradient(circle at 75% 40%, ${c2} 0%, transparent 45%), ${c1}`}"></div>
      ${a.imagem ? `<img src="${esc(a.imagem)}">` : a.elemento === 'Realidade' ? '' : `<div class="ame-ph" style="width:88px;height:88px;background:#0008">${simboloElemento(a.elemento)}</div>`}
      <div class="info"><h3>${esc(a.nome)}${a.hb ? ' <span class="tag-hb">HB</span>' : ''}</h3><small>PV: ${num(a.pv)}</small><small>${esc(this.resumoAttrs(a))}</small></div><div class="acs"></div>`;
    const acs = $('.acs', d);
    (botoes || []).forEach(([txt, cls, fn]) => { const b = document.createElement('button'); b.className = cls; b.textContent = txt; if ((cls.includes('btn-red') || txt === 'Ficha') && !cls.includes('ghost')) { b.style.background = a.elemento === 'Medo' ? '#10069f' : a.elemento === 'Morte' ? '#050505' : a.elemento === 'Realidade' ? '#666' : cor; b.style.borderColor = b.style.background; if (a.elemento === 'Conhecimento') b.style.color = '#000'; } b.onclick = fn; acs.appendChild(b); });
    if (gear) { const g = document.createElement('button'); g.className = 'gear'; g.innerHTML = IC.gear; g.onclick = e => { e.stopPropagation(); UI.menu(g, gear); }; d.appendChild(g); }
    if (onShare) { const s = document.createElement('button'); s.className = 'gear share-esq'; s.title = 'Compartilhar'; s.innerHTML = IC.share; s.onclick = e => { e.stopPropagation(); onShare(); }; d.appendChild(s); }
    return d;
  },

  // Rolagens de criatura: perícia = atributo + perícia; atributo puro = o dado duas vezes
  rolarPericia(a, nome, f) {
    const at = attrDaPericia(nome), fa = num(a.attrs[at]) || 4;
    return { tipo: 'o2', titulo: a.nome + ' — ' + nome, teste: Dados.teste({ dados: [{ f: fa, rot: ATTR_NOME[at].slice(0, 3).toUpperCase() }, { f: num(f), rot: nome }] }) };
  },
  rolarAtributo(a, k) { const f = num(a.attrs[k]) || 4; return { tipo: 'o2', titulo: a.nome + ' — ' + ATTR_NOME[k], teste: Dados.teste({ dados: [{ f, rot: ATTR_NOME[k].slice(0, 3).toUpperCase() }, { f, rot: ATTR_NOME[k].slice(0, 3).toUpperCase() }] }) }; },
  rolarAtaque(a, x) {
    const l = Dados.listaDeTexto(x.teste); if (!l) return null;
    const t = Dados.teste({ dados: l.dados, fixo: l.fixo });
    const d = x.dano ? Dados.dano(x.dano, t) : null;
    return { tipo: d ? 'ataque2' : 'o2', titulo: a.nome + ' — ' + x.nome, teste: t, dano: d ? { total: d.total, tip: `${x.dano} → ${d.det}` } : null };
  },

  // Cartão da ficha da ameaça (consulta e combate). op: { pv: {a,m}, aoMudarPv(), publicar(r), editar(), mostrarPv, editavelPv, aba, aoMudarAba }
  cartao(a, op = {}) {
    const cor = ELEM_COR[a.elemento] || '#b3161f', [c1, c2] = ELEM_BG[a.elemento] || ELEM_BG.Sangue;
    const pv = op.pv || { a: num(a.pv), m: num(a.pv) }; let aba = op.aba || 'STATUS';
    const mostrar = r => op.publicar ? op.publicar(r) : Rolagens.mostrar(r);
    const card = document.createElement('div'); card.className = 'fa-card';
    const pres = a.presenca || {};
    const status = () => `<div class="fa-attrs o2">${ATRIBUTOS.map(x => `<button class="fa-at" data-at="${x.id}" title="Rolar ${x.nome}"><small>${x.nome.toUpperCase()}</small>${dadoSVG(num(a.attrs[x.id]) || 4)}</button>`).join('')}</div>
      <h4 class="fa-h">Perícias</h4><div class="fa-pers">${(a.pericias || []).map(([n, f], i) => `<div class="fa-per"><span>${esc(String(n).toUpperCase())}</span><b>d${num(a.attrs[attrDaPericia(n)]) || 4} + d${num(f)}</b><button class="roll-d20 mini" data-pr="${i}">${d20()}</button></div>`).join('') || '<div class="vazio">Sem perícias.</div>'}</div>
      ${pres.dano ? `<h4 class="fa-h">Presença Perturbadora</h4><div class="fa-per"><span>${esc(pres.dano)} de dano emocional no início da cena · Disciplina DT ${num(pres.dt) || 7} reduz à metade${num(pres.nex) ? ` · NEX ${num(pres.nex)}%+ evita` : ''}</span><button class="roll-d20 mini" data-pres="1">${d20()}</button></div>` : ''}
      ${a.resistencias ? `<h4 class="fa-h">Resistências</h4><p class="fa-p">${esc(a.resistencias)}</p>` : ''}
      ${a.vulnerabilidades ? `<h4 class="fa-h">Vulnerabilidades</h4><p class="fa-p">${esc(a.vulnerabilidades)}</p>` : ''}`;
    const combate = () => `${(a.ataques || []).length ? `<h4 class="fa-h">Ataques</h4>${a.ataques.map((x, i) => `<div class="fa-acao"><div class="top"><b>${esc(x.nome)}</b>${x.teste ? `<button class="roll-d20 mini" data-ac="${i}" title="Rolar">${d20()}</button>` : ''}</div>
        <div class="td">${x.teste ? `<span>TESTE <b>${esc(x.teste)}</b></span>` : ''}${x.dano ? `<span>DANO <b>${esc(x.dano)}</b></span>` : ''}</div>${x.desc ? `<p>${esc(x.desc)}</p>` : ''}</div>`).join('')}` : ''}
      ${(a.habilidades || []).length ? `<h4 class="fa-h">Habilidades</h4>${a.habilidades.map(h => `<div class="fa-hab"><b>${esc(h.nome)}</b><p>${esc(h.desc)}</p></div>`).join('')}` : ''}
      ${!(a.habilidades || []).length && !(a.ataques || []).length ? '<div class="vazio">Sem ataques nem habilidades.</div>' : ''}`;
    const descricao = () => `${a.desc ? `<p class="fa-txt">${esc(a.desc)}</p>` : '<div class="vazio">Sem descrição.</div>'}${a.fonte ? `<p class="fa-fonte">Fonte: ${esc(a.fonte)}</p>` : ''}`;
    const corPv = a.elemento === 'Morte' ? '#333' : a.elemento === 'Medo' ? '#10069f' : a.elemento === 'Realidade' ? '#555' : cor;
    // A barra de vida esvazia conforme o PV cai: parte cheia na cor do elemento, o resto escuro
    const fundoPv = () => { const pct = pv.m > 0 ? Math.max(0, Math.min(100, pv.a / pv.m * 100)) : 0; return `linear-gradient(90deg, ${corPv} ${pct}%, #1d1f26 ${pct}%)`; };
    const desenhar = () => {
      card.style.borderColor = cor;
      const bnf = bannerElem(a.elemento);
      card.innerHTML = `<div class="fa-top" style="background:${bnf ? `linear-gradient(180deg,rgba(10,8,14,.2),rgba(10,8,14,.6)),url('${bnf}') center/cover` : `radial-gradient(circle at 80% 30%, ${c2} 0%, transparent 60%), ${c1}`}">${a.imagem ? `<img src="${esc(a.imagem)}">` : `<div class="ame-ph">${simboloElemento(a.elemento)}</div>`}
          <div class="fa-id"><h3>${esc(a.nome)}</h3><small>PV ${num(a.pv)} (pontuação alvo)</small><small>${esc(a.elemento)} · ${esc(a.tipo || 'Criatura')}</small></div>${op.editar ? `<button class="fa-edit" title="Editar">${IC.lapis}</button>` : ''}</div>
        ${op.mostrarPv === false ? '' : `<div class="fa-pv" style="background:${fundoPv()}">${op.editavelPv === false ? '' : '<button data-d="-10">«</button><button data-d="-1">‹</button>'}<span>${op.editavelPv === false ? pv.a : `<input class="fa-pva" type="number" value="${pv.a}">`} / ${pv.m}</span>${op.editavelPv === false ? '' : '<button data-d="1">›</button><button data-d="10">»</button>'}</div>`}
        <div class="fa-tabs">${['STATUS', 'COMBATE', 'DESCRIÇÃO'].map(t => `<button class="${t === aba ? 'on' : ''}">${t}</button>`).join('')}</div>
        <div class="fa-body">${aba === 'STATUS' ? status() : aba === 'COMBATE' ? combate() : descricao()}</div>`;
      $$('.fa-tabs button', card).forEach(b => b.onclick = () => { aba = b.textContent; op.aoMudarAba && op.aoMudarAba(aba); desenhar(); });
      const salvarPv = v => { pv.a = Math.max(0, Math.min(pv.m, v)); const i = $('.fa-pva', card); if (i) i.value = pv.a; const b = $('.fa-pv', card); if (b) b.style.background = fundoPv(); op.aoMudarPv && op.aoMudarPv(pv); };
      $$('.fa-pv [data-d]', card).forEach(b => b.onclick = () => salvarPv(pv.a + +b.dataset.d));
      const pi = $('.fa-pva', card); if (pi) pi.onchange = () => salvarPv(num(pi.value));
      const ed = $('.fa-edit', card); if (ed) ed.onclick = () => op.editar();
      $$('[data-at]', card).forEach(b => b.onclick = () => mostrar(this.rolarAtributo(a, b.dataset.at)));
      $$('[data-pr]', card).forEach(b => b.onclick = () => { const [n, f] = a.pericias[+b.dataset.pr]; mostrar(this.rolarPericia(a, n, f)); });
      $$('[data-ac]', card).forEach(b => b.onclick = () => { const r = this.rolarAtaque(a, a.ataques[+b.dataset.ac]); if (r) mostrar(r); else UI.toast('Confira o teste do ataque (ex.: 2d8).'); });
      $$('[data-pres]', card).forEach(b => b.onclick = () => { const e = Dados.expr(pres.dano); if (e) mostrar({ tipo: 'teste', titulo: a.nome + ' — Presença perturbadora', det: `${e.det} · Disciplina DT ${num(pres.dt) || 7} reduz à metade${num(pres.nex) ? ` · NEX ${num(pres.nex)}%+ evita` : ''}`, total: e.total }); });
    };
    desenhar();
    return card;
  },

  ficha(a) {
    const corpo = document.createElement('div'); corpo.className = 'fa-wrap';
    corpo.innerHTML = `<div class="fa-aviso">Essa ficha está em modo de visualização, só para consulta.<br>Para usar em jogo, vá na página da campanha, crie um combate e adicione a ficha nele.</div>`;
    corpo.appendChild(this.cartao(a));
    const m = UI.modal({ titulo: '', corpo, classe: 'fa-modal', rodape: `<button class="btn-sec dup">${a.base ? 'Duplicar para Homebrew' : 'Duplicar'}</button>` });
    $('.dup', m.el).onclick = async () => { const c = clone(a); delete c.id; delete c._hb; delete c.base; if (!a.base) c.nome += ' (cópia)'; if (!(await Homebrew.podeCriar())) return; await DB.add('homebrew', { owner: DB.user.uid, tipo: 'ameaca', criado: Date.now(), dados: c }); UI.toast('Copiada para a sua Homebrew.'); };
  },

  pagina(root) {
    let el = 'Todos', f = '', livro = Livros.atualComHb();
    root.innerHTML = `<div class="ameacas-wrap"><div class="fs" style="margin-bottom:14px"></div><div class="banner-roxo">Essa página é para consulta das fichas.<br>Para usar uma ficha em jogo, vá na página da campanha, crie um combate e adicione a ficha nele.</div><div class="nota-regra" style="margin:14px 0">No Ordem 2, os PV das criaturas também medem a dificuldade do combate (como o antigo VD). Criaturas usam Físico, Mente e Emoção e perícias como os agentes; a presença perturbadora causa dano emocional no início da cena.</div><div class="tabs grandes els" style="margin:6px 0 22px;gap:22px"></div><div class="bs"></div><div class="lst" style="margin-top:36px"></div></div>`;
    $('.bs', root).appendChild(UI.busca('Buscar', v => { f = normal(v); lista(); }));
    let todas = [];
    const tabs = () => { const t = $('.els', root); t.innerHTML = ['Todos', ...ELEMENTOS].map(x => `<button class="${x === el ? 'on' : ''}">${x}</button>`).join(''); $$('button', t).forEach(b => b.onclick = () => { el = b.textContent; tabs(); lista(); }); };
    const lista = () => { const l = $('.lst', root); l.innerHTML = ''; todas.filter(a => (livro === 'homebrew' ? !a.base : (a.base && doLivro(a, livro))) && (el === 'Todos' || a.elemento === el) && (!f || normal(a.nome).includes(f))).forEach(a => l.appendChild(this.card(a, [['Ficha', 'btn btn-red', () => this.ficha(a)]]))); if (!l.children.length) l.innerHTML = `<div class="vazio" style="text-align:center">${livro === 'homebrew' ? 'Nenhuma ameaça homebrew. Crie na página <a href="#/homebrew" style="color:var(--roxo)">Homebrew</a>.' : 'Nenhuma ameaça.'}</div>`; };
    const fontes = () => { const fs = $('.fs', root); fs.innerHTML = ''; fs.appendChild(UI.fontes(livro, n => { livro = n; fontes(); tabs(); lista(); }, true)); };
    fontes(); tabs(); this.todas().then(t => { todas = t; lista(); });
  },

  editar(a, ok) {
    a = Object.assign(novaAmeaca(), clone(a || {}));
    a.presenca = Object.assign({ dano: '', dt: 7, nex: 0 }, a.presenca);
    const corpo = document.createElement('div');
    const campo = (k, n, cls = 'w80', tipo = 'text') => `<div class="fld"><label>${n}</label><input class="${cls}" type="${tipo}" data-f="${k}" value="${esc(a[k])}"></div>`;
    const dsel = (val, attr) => `<select class="w60" ${attr}>${DADOS.map(d => `<option value="${d}" ${num(val) === d ? 'selected' : ''}>d${d}</option>`).join('')}</select>`;
    const desenhar = () => {
      corpo.innerHTML = `<div class="form-grid"><button class="img-pick">${a.imagem ? `<img src="${a.imagem}">` : IC.img}</button>${campo('nome', 'Nome*', 'w240')}<div class="fld"><label>Elemento</label><select class="w110" data-f="elemento">${[...ELEMENTOS, 'Realidade'].map(e => `<option ${a.elemento === e ? 'selected' : ''}>${e}</option>`).join('')}</select></div><div class="fld"><label>Tipo</label><select class="w110" data-f="tipo">${['Criatura', 'Pessoa', 'Animal', 'Relíquia'].map(e => `<option ${a.tipo === e ? 'selected' : ''}>${e}</option>`).join('')}</select></div>${campo('pv', 'PV (pontuação alvo)', 'w80', 'number')}</div>
        <div class="form-grid">${ATRIBUTOS.map(x => `<div class="fld"><label>${x.nome}</label>${dsel(a.attrs[x.id], `data-at="${x.id}"`)}</div>`).join('')}</div>
        <div class="sub-titulo">Presença perturbadora</div><div class="form-grid"><div class="fld"><label>Dano emocional (ex.: 1d8)</label><input class="w80" data-pr="dano" value="${esc(a.presenca.dano)}"></div><div class="fld"><label>DT de Disciplina (metade)</label><input class="w60" type="number" data-pr="dt" value="${num(a.presenca.dt)}"></div><div class="fld"><label>NEX que evita (%)</label><input class="w60" type="number" data-pr="nex" value="${num(a.presenca.nex)}"></div></div>
        <div class="sub-titulo">Perícias <button class="btn ap">Adicionar</button></div>${a.pericias.map(([n, f], i) => `<div class="row-extra"><select class="inp w160" data-pn="${i}">${PERICIAS.map(p => `<option ${normal(p.nome) === normal(n) ? 'selected' : ''}>${p.nome}</option>`).join('')}</select>${dsel(f, `data-pf="${i}"`)}<button class="icon-btn" data-rp="${i}">${IC.x}</button></div>`).join('')}
        <div class="sub-titulo">Ataques <button class="btn aa">Adicionar</button></div>${a.ataques.map((h, i) => `<div class="row-extra" style="flex-wrap:wrap"><input class="inp w160" data-ac="${i}" data-c="nome" value="${esc(h.nome)}" placeholder="Nome (ex.: Garras)"><input class="inp w80" data-ac="${i}" data-c="teste" value="${esc(h.teste || '')}" placeholder="2d8"><input class="inp w80" data-ac="${i}" data-c="dano" value="${esc(h.dano || '')}" placeholder="RA+2"><input class="inp" style="flex:1;min-width:140px" data-ac="${i}" data-c="desc" value="${esc(h.desc || '')}" placeholder="Descrição"><button class="icon-btn" data-ra="${i}">${IC.x}</button></div>`).join('')}
        <div class="sub-titulo">Habilidades <button class="btn ah">Adicionar</button></div>${a.habilidades.map((h, i) => `<div class="row-extra"><input class="inp w160" data-h="${i}" data-c="nome" value="${esc(h.nome)}" placeholder="Nome"><input class="inp" style="flex:1" data-h="${i}" data-c="desc" value="${esc(h.desc)}" placeholder="Descrição"><button class="icon-btn" data-rh="${i}">${IC.x}</button></div>`).join('')}
        <div class="form-grid" style="margin-top:10px">${campo('resistencias', 'Resistências', 'w240')}${campo('vulnerabilidades', 'Vulnerabilidades', 'w240')}</div>
        <div class="fld" style="margin-top:10px"><label>Descrição</label><textarea data-f="desc">${esc(a.desc)}</textarea></div>`;
      $$('[data-f]', corpo).forEach(i => i.oninput = i.onchange = () => a[i.dataset.f] = i.type === 'number' ? num(i.value) : i.value);
      $$('[data-at]', corpo).forEach(i => i.onchange = () => a.attrs[i.dataset.at] = num(i.value));
      $$('[data-pr]', corpo).forEach(i => i.oninput = () => a.presenca[i.dataset.pr] = i.type === 'number' ? num(i.value) : i.value);
      $$('[data-pn]', corpo).forEach(i => i.onchange = () => a.pericias[+i.dataset.pn][0] = i.value);
      $$('[data-pf]', corpo).forEach(i => i.onchange = () => a.pericias[+i.dataset.pf][1] = num(i.value));
      $$('[data-h]', corpo).forEach(i => i.oninput = () => a.habilidades[i.dataset.h][i.dataset.c] = i.value);
      $$('[data-ac]', corpo).forEach(i => i.oninput = () => a.ataques[i.dataset.ac][i.dataset.c] = i.value);
      $$('[data-rp]', corpo).forEach(b => b.onclick = () => { a.pericias.splice(+b.dataset.rp, 1); desenhar(); });
      $$('[data-rh]', corpo).forEach(b => b.onclick = () => { a.habilidades.splice(+b.dataset.rh, 1); desenhar(); });
      $$('[data-ra]', corpo).forEach(b => b.onclick = () => { a.ataques.splice(+b.dataset.ra, 1); desenhar(); });
      $('.ap', corpo).onclick = () => { a.pericias.push(['Luta', 6]); desenhar(); };
      $('.ah', corpo).onclick = () => { a.habilidades.push({ nome: '', desc: '' }); desenhar(); };
      $('.aa', corpo).onclick = () => { a.ataques.push({ nome: '', teste: '2d6', dano: 'RA', desc: '' }); desenhar(); };
      $('.img-pick', corpo).onclick = async () => { const im = await UI.escolherImagem(300); if (im) { a.imagem = im; desenhar(); } };
    };
    desenhar();
    const m = UI.modal({ titulo: 'Ameaça', corpo, classe: 'grande', rodape: '<button class="btn-txt cancel">Cancelar</button><button class="btn ok">Salvar</button>' });
    $('.cancel', m.el).onclick = () => m.fechar();
    $('.ok', m.el).onclick = () => {
      if (!a.nome) return UI.toast('Dê um nome.');
      const ruim = a.ataques.find(x => x.teste && !Dados.listaDeTexto(x.teste)); if (ruim) return UI.toast('Teste inválido em "' + (ruim.nome || 'ataque') + '". Use algo como 2d8.');
      delete a.id; delete a._hb; delete a.base; delete a.img; ok(a); m.fechar();
    };
  },
};

const LIMITE_HOMEBREW = 100;
const Homebrew = {
  async contar() { return (await DB.query('homebrew', [['owner', '==', DB.user.uid]])).length; },
  async podeCriar() {
    let n = 0; try { n = await this.contar(); } catch (e) {}
    if (n >= LIMITE_HOMEBREW) { UI.toast(`Você chegou ao limite de ${LIMITE_HOMEBREW} homebrews. Delete alguma para criar outra.`); return false; }
    return true;
  },
  pagina(root) {
    let aba = 'AMEAÇAS', f = '', itens = [];
    const tipos = { 'AMEAÇAS': 'ameaca', 'HABILIDADES': 'habilidade', 'RITUAIS': 'ritual', 'ITENS': 'item', 'TRAÇOS': 'traco' };
    root.innerHTML = `<div class="hb-wrap"><div class="tabs grandes"></div><div class="hb-top"><h3></h3><button class="btn add" style="padding:8px 7px">Adicionar</button></div><div class="bs"></div><div class="lst" style="margin-top:14px"></div></div>`;
    $('.bs', root).appendChild(UI.busca('Buscar', v => { f = normal(v); lista(); }));
    const tabs = () => { const t = $('.tabs', root); t.innerHTML = Object.keys(tipos).map(x => `<button class="${x === aba ? 'on' : ''}">${x}</button>`).join(''); $$('button', t).forEach(b => b.onclick = () => { aba = b.textContent; f = ''; $('.bs input', root).value = ''; tabs(); lista(); }); };
    const salvarNovo = async dados => { if (!(await Homebrew.podeCriar())) return; await DB.add('homebrew', { owner: DB.user.uid, tipo: tipos[aba], criado: Date.now(), dados }); };
    const editar = (h, ok) => {
      const t = tipos[aba];
      if (t === 'ameaca') Ameacas.editar(h, ok);
      if (t === 'habilidade') Ficha.modalTexto(h ? 'Editar habilidade' : 'Nova habilidade', h, ok);
      if (t === 'ritual') Catalogo.editarRitual(h, ok);
      if (t === 'traco') TracosHB.editar(h, ok);
      if (t === 'item') { if (h) Catalogo.editarItem(h, null, ok); else { const corpo = document.createElement('div'); corpo.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap'; [['arma', 'Arma'], ['armadura', 'Armadura'], ['municao', 'Munição'], ['geral', 'Geral']].forEach(([k, n]) => { const b = document.createElement('button'); b.className = 'btn-sec'; b.textContent = n; b.onclick = () => { m.fechar(); Catalogo.editarItem(null, k, ok); }; corpo.appendChild(b); }); const m = UI.modal({ titulo: 'Tipo de item', corpo, classe: 'medio' }); } }
    };
    const lista = () => {
      $('.hb-top h3', root).textContent = `Homebrew (${itens.length}/${LIMITE_HOMEBREW})`;
      $('.add', root).disabled = itens.length >= LIMITE_HOMEBREW;
      const l = $('.lst', root); l.innerHTML = '';
      const doTipo = itens.filter(h => h.tipo === tipos[aba] && (!f || normal(h.dados.nome).includes(f))).sort((x, y) => (x.dados.nome || '').localeCompare(y.dados.nome || ''));
      if (!doTipo.length) l.innerHTML = '<div class="vazio" style="text-align:center">Nada criado ainda.</div>';
      const compartilhar = h => { const link = location.href.split('#')[0] + '#/hb/' + h.id; if (navigator.clipboard) navigator.clipboard.writeText(link).catch(() => {}); UI.toast('Link de compartilhamento copiado!'); };
      doTipo.forEach(h => {
        const menu = [
          { ic: IC.share, txt: 'Compartilhar', fn: () => compartilhar(h) },
          { ic: IC.lapis, txt: 'Editar', fn: () => editar(clone(h.dados), d => DB.update('homebrew/' + h.id, { dados: d })) },
          { ic: IC.copia, txt: 'Duplicar', fn: () => { const d = clone(h.dados); d.nome += ' (cópia)'; salvarNovo(d); } },
          { ic: IC.lixo, txt: 'Deletar', cls: 'del', fn: async () => { if (await UI.confirmar('Deletar "' + esc(h.dados.nome) + '"?', 'Deletar', true)) DB.del('homebrew/' + h.id); } },
        ];
        if (h.tipo === 'ameaca') { const a = Object.assign(novaAmeaca(), h.dados); l.appendChild(Ameacas.card(a, [['Ficha', 'btn btn-red', () => Ameacas.ficha(Object.assign({}, a, { _hb: h.id }))]], menu, () => compartilhar(h))); return; }
        const dir = document.createElement('div'); dir.className = 'hb-acoes';
        const sh = document.createElement('button'); sh.className = 'icon-btn'; sh.title = 'Compartilhar'; sh.innerHTML = IC.share; sh.onclick = e => { e.stopPropagation(); compartilhar(h); }; dir.appendChild(sh);
        const g = document.createElement('button'); g.className = 'icon-btn'; g.innerHTML = IC.gear; g.onclick = e => { e.stopPropagation(); UI.menu(g, menu); }; dir.appendChild(g);
        const corpo = h.tipo === 'ritual' ? Catalogo.corpoRitual(h.dados) : h.tipo === 'item' ? Catalogo.corpoItem(h.dados) : h.tipo === 'traco' ? TracosHB.corpo(h.dados) : Catalogo.corpoHab(h.dados);
        const meta = h.tipo === 'ritual' ? `<span><b>${esc(h.dados.elemento)}</b></span><span>PA ${num(h.dados.pa)}</span>` : h.tipo === 'item' ? `<span><b>Custo:</b> ${custoItem(h.dados)}</span>` : h.tipo === 'traco' ? `<span>${esc(TracosHB.textoEfeito(h.dados) || 'sem efeito automático')}</span>` : '';
        l.appendChild(UI.acc({ titulo: h.dados.nome, meta, corpo, direita: dir }));
      });
    };
    $('.add', root).onclick = () => { if (itens.length >= LIMITE_HOMEBREW) return UI.toast(`Você chegou ao limite de ${LIMITE_HOMEBREW} homebrews. Delete alguma para criar outra.`); editar(null, d => { delete d.id; salvarNovo(d); }); };
    tabs();
    const un = DB.watchQuery('homebrew', [['owner', '==', DB.user.uid]], l => { itens = l; lista(); });
    App.aoSair = un;
  },
  async verCompartilhado(main, id) {
    main.innerHTML = '<div class="vazio" style="text-align:center">Carregando…</div>';
    let h; try { h = await DB.get('homebrew/' + id); } catch (e) {}
    if (!h || !h.tipo) { main.innerHTML = '<div class="vazio" style="text-align:center">Conteúdo não encontrado ou não compartilhado.<br><a href="#/homebrew" style="color:var(--roxo)">Ir para Homebrew</a></div>'; return; }
    const dados = h.dados || {};
    let nome = 'Autor', foto = '';
    if (DB.user && DB.user.uid === h.owner) { nome = DB.user.nome || nome; foto = DB.user.foto || foto; }
    else { try { const u = await DB.get('users/' + h.owner); if (u) { nome = u.nome || nome; foto = u.foto || ''; } } catch (e) {} }
    const rotulo = { ameaca: 'Ameaça Homebrew', habilidade: 'Habilidade Homebrew', ritual: 'Ritual Homebrew', item: 'Item Homebrew', traco: 'Traço Homebrew' }[h.tipo] || 'Homebrew';
    const wrap = document.createElement('div'); wrap.className = 'wrap hb-share'; wrap.style.maxWidth = '720px';
    wrap.innerHTML = `<h3 class="hbs-tit">Autor</h3><div class="hbs-autor">${foto ? `<img src="${esc(foto)}">` : `<span class="avatar-vazio">${esc((nome || '?')[0])}</span>`}<b>${esc(nome)}</b></div><h3 class="hbs-tit">${rotulo}</h3><div class="hbs-corpo"></div>`;
    const box = $('.hbs-corpo', wrap);
    if (h.tipo === 'ameaca') { const a = Object.assign(novaAmeaca(), dados); box.appendChild(Ameacas.card(a, [['Ficha', 'btn btn-red', () => Ameacas.ficha(a)]])); }
    else if (h.tipo === 'ritual') box.appendChild(UI.acc({ titulo: dados.nome, meta: `<span><b>${esc(dados.elemento)}</b></span><span>PA ${num(dados.pa)}</span>`, corpo: Catalogo.corpoRitual(dados), aberto: true }));
    else if (h.tipo === 'item') box.appendChild(UI.acc({ titulo: dados.nome, corpo: Catalogo.corpoItem(dados), aberto: true }));
    else if (h.tipo === 'traco') {
      box.appendChild(UI.acc({ titulo: dados.nome, corpo: TracosHB.corpo(dados), aberto: true }));
      if (DB.user && DB.user.uid !== h.owner) { const b = document.createElement('button'); b.className = 'btn'; b.style.marginTop = '12px'; b.textContent = 'Copiar para a minha Homebrew'; b.onclick = async () => { if (!(await Homebrew.podeCriar())) return; await DB.add('homebrew', { owner: DB.user.uid, tipo: 'traco', criado: Date.now(), dados: clone(dados) }); UI.toast('Traço copiado para a sua Homebrew.'); b.disabled = true; }; box.appendChild(b); }
    }
    else box.appendChild(UI.acc({ titulo: dados.nome, corpo: Catalogo.corpoHab(dados), aberto: true }));
    main.innerHTML = ''; main.appendChild(wrap);
  },
};

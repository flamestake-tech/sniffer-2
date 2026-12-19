// ===== Combates (como no C.R.I.S., sem iniciativa): lista, turnos e rodadas =====
const pvTotal = l => (l || []).reduce((s, a) => s + num(a.pv), 0);
const Combate = {
  sel: null,

  cardCombate(c, cb) {
    const d = document.createElement('div'); d.className = 'combate-card';
    d.innerHTML = `<h3>${esc(cb.nome)}</h3><small>PV total: ${cb.vd || pvTotal(cb.ameacas)}</small><div class="acs">${c.combateAtivo === cb.id ? '<button class="btn ir">Abrir</button>' : `<button class="icon-btn ed" title="Editar">${IC.lapis}</button><button class="icon-btn del" title="Excluir">${IC.lixo}</button><button class="btn ini">Iniciar</button>`}</div>`;
    const q = s => $(s, d);
    if (q('.ir')) q('.ir').onclick = () => location.hash = '#/campanha/' + c.id + '/escudo';
    if (q('.ini')) q('.ini').onclick = () => this.iniciar(c, cb);
    if (q('.ed')) q('.ed').onclick = () => location.hash = '#/campanha/' + c.id + '/combate/' + cb.id;
    if (q('.del')) q('.del').onclick = async () => { if (await UI.confirmar('Excluir o combate "' + esc(cb.nome) + '"?', 'Excluir', true)) DB.del('campaigns/' + c.id + '/combats/' + cb.id); };
    return d;
  },

  // ---------- Montador ----------
  async montador(root, campId, combId) {
    const camp = await DB.get('campaigns/' + campId);
    if (!camp || camp.owner !== DB.user.uid) { root.innerHTML = '<div class="vazio" style="text-align:center">Só o mestre pode montar combates.</div>'; return; }
    const cb = combId && combId !== 'novo' ? await DB.get('campaigns/' + campId + '/combats/' + combId) : { nome: 'Novo combate', ameacas: [] };
    const todas = await Ameacas.todas();
    let el = 'Todos', f = '', livro = Livros.atualComHb();
    root.innerHTML = `<div class="montador"><div class="mont-top"><div class="fld"><label style="font-size:13px">Nome*</label><input class="nm" style="width:356px;background:#1a1a1a;border:1px solid #333;padding:9px" value="${esc(cb.nome)}"></div><div class="vd"><label style="font-size:13px">PV total (dificuldade)</label><b></b></div><div class="acs"><button class="btn-sec sair">Sair sem salvar</button><button class="btn salvar">Salvar</button></div></div>
      <div class="mont-grid"><div><div class="painel"><h4>Lista de Ameaças</h4><div class="fs" style="margin-bottom:10px"></div><div class="bs"></div><div class="tabs els" style="margin-top:12px;gap:14px"></div></div><div class="painel lst"></div></div>
      <div class="painel" style="min-height:600px"><div class="sel-tit">Ameaças Selecionadas</div><div class="sels"></div></div></div></div>`;
    $('.bs', root).appendChild(UI.busca('Buscar', v => { f = normal(v); lista(); }));
    $('.nm', root).oninput = e => cb.nome = e.target.value;
    const tabs = () => { const t = $('.els', root); t.innerHTML = ['Todos', ...ELEMENTOS].map(x => `<button class="${x === el ? 'on' : ''}" style="font-size:12px">${x}</button>`).join(''); $$('button', t).forEach(b => b.onclick = () => { el = b.textContent; tabs(); lista(); }); };
    const sels = () => {
      $('.vd b', root).textContent = pvTotal(cb.ameacas);
      const s = $('.sels', root); s.innerHTML = cb.ameacas.length ? '' : '<div class="vazio" style="text-align:center">Adicione ameaças da lista.</div>';
      cb.ameacas.forEach((a, i) => s.appendChild(Ameacas.card(a, [['Remover', 'btn btn-red', () => { cb.ameacas.splice(i, 1); sels(); }]])));
    };
    const lista = () => {
      const l = $('.lst', root); l.innerHTML = '';
      todas.filter(a => (livro === 'homebrew' ? !a.base : (a.base && doLivro(a, livro))) && (el === 'Todos' || a.elemento === el) && (!f || normal(a.nome).includes(f)))
        .forEach(a => l.appendChild(Ameacas.card(a, [['Ficha', 'btn-ghost', () => Ameacas.ficha(a)], ['Adicionar', 'btn btn-red', () => { cb.ameacas.push(clone(a)); sels(); }]])));
      if (!l.children.length) l.innerHTML = `<div class="vazio">${livro === 'homebrew' ? 'Nenhuma ameaça homebrew. Crie na página Homebrew.' : 'Nenhuma ameaça encontrada.'}</div>`;
    };
    const fontes = () => { const fs = $('.fs', root); fs.innerHTML = ''; fs.appendChild(UI.fontes(livro, n => { livro = n; fontes(); tabs(); lista(); }, true)); };
    fontes(); tabs(); lista(); sels();
    $('.sair', root).onclick = () => location.hash = '#/campanha/' + campId + '/escudo';
    $('.salvar', root).onclick = async () => {
      if (!cb.nome.trim()) return UI.toast('Dê um nome ao combate.');
      const dados = { nome: cb.nome, ameacas: cb.ameacas, vd: pvTotal(cb.ameacas), criado: cb.criado || Date.now(), ativo: false };
      const bt = $('.salvar', root); bt.disabled = true;
      try { if (cb.id) await DB.update('campaigns/' + campId + '/combats/' + cb.id, dados); else await DB.add('campaigns/' + campId + '/combats', dados); }
      catch (e) { bt.disabled = false; return UI.toast('Não consegui salvar o combate: ' + ((e && (e.code || e.message)) || e)); }
      Campanhas._abaEscudo = 'COMBATES'; location.hash = '#/campanha/' + campId + '/escudo';
    };
  },

  participanteAgente(a) { return { key: 'ag-' + a.id, tipo: 'agente', ref: a.id, nome: a.nome || '' }; },   // a foto vem da ficha (não copia para não pesar o combate)
  participanteAmeaca(a) { return { key: 'am-' + DB.id(), tipo: 'ameaca', ref: a.id || '', nome: a.nome, foto: a.imagem || '', pv: { a: num(a.pv), m: num(a.pv) }, dados: a }; },

  async iniciar(c, cb) {
    try { const atual = await DB.get('campaigns/' + c.id); if (atual) c = Object.assign(c, atual, { id: c.id }); } catch (e) {}
    if (c.combateAtivo && c.combateAtivo !== cb.id) {
      if (!(await UI.confirmar('Já existe um combate em andamento. Encerrar e iniciar este?', 'Iniciar'))) return;
      await DB.update('campaigns/' + c.id + '/combats/' + c.combateAtivo, { ativo: false }).catch(() => {});
    }
    const ags = await DB.query('agents', [['campanhaId', '==', c.id]]);
    const ps = [...ags.map(a => this.participanteAgente(Object.assign(novoAgente(), a, { id: a.id }))), ...(cb.ameacas || []).map(a => this.participanteAmeaca(a))];
    await DB.update('campaigns/' + c.id + '/combats/' + cb.id, { ativo: true, rodada: 0, turno: 0, participantes: ps, mostrarPv: false });
    await DB.update('campaigns/' + c.id, { combateAtivo: cb.id });
    this.sel = null; UI.toast('Combate iniciado: ' + cb.nome);
    Campanhas._abaEscudo = 'COMBATES'; location.hash = '#/campanha/' + c.id + '/escudo';
  },

  // Foto no combate: a do agente, a da ameaça ou, sem foto, o símbolo do elemento / a inicial do nome
  retrato(p, ag) {
    if (ag) return ag.foto ? `<img src="${esc(ag.foto)}" alt="">` : `<div class="avatar-vazio ini-ph">${esc(((ag.nome || '?').trim()[0] || '?').toUpperCase())}</div>`;
    const d = p.dados || {}, img = p.foto || d.imagem;
    if (img) return `<img src="${esc(img)}" alt="">`;
    return `<div class="avatar-vazio ini-ph ini-el" style="background:${(ELEM_BG[d.elemento] || ELEM_BG.Sangue)[0]}">${simboloElemento(d.elemento)}</div>`;
  },

  abaEscudo(el, c, agentes, combates, dm) {
    const cb = combates.find(x => x.id === c.combateAtivo && x.ativo);
    if (!cb) {
      const g = document.createElement('div'); g.style.cssText = 'display:flex;gap:20px;flex-wrap:wrap'; el.appendChild(g);
      if (!combates.length) g.innerHTML = `<div class="vazio">Nenhum combate criado.${dm ? ' Use "Criar Combate" na página da campanha.' : ''}</div>`;
      combates.forEach(x => { const d = this.cardCombate(c, x); if (!dm) $$('.acs', d).forEach(a => a.remove()); g.appendChild(d); });
      if (dm) { const b = document.createElement('button'); b.className = 'btn-sec'; b.textContent = 'Criar Combate'; b.style.marginTop = '20px'; b.onclick = () => location.hash = '#/campanha/' + c.id + '/combate/novo'; el.appendChild(b); }
      return;
    }
    const caminho = 'campaigns/' + c.id + '/combats/' + cb.id;
    const ps = cb.participantes || [];
    const agMap = {}; agentes.forEach(a => agMap[a.id] = Object.assign(novoAgente(), a, { id: a.id }));
    const g = document.createElement('div'); g.className = 'combate-grid'; el.appendChild(g);
    // Vida: número e barrinha (ameaça: só o mestre vê, a não ser que ele libere nas Configurações)
    const vida = p => {
      const ag = p.tipo === 'agente' ? agMap[p.ref] : null;
      if (p.tipo === 'agente' && !ag) return '';
      const v = ag ? ag.pv : p.pv, ver = ag || dm || cb.mostrarPv;
      const pct = ver && num(v.m) ? Math.max(0, Math.min(100, num(v.a) / num(v.m) * 100)) : 0;
      return `<small>${ver ? `<span style="color:#e55">${num(v.a)} / ${num(v.m)}</span>${ag ? `<span style="color:#2cb3d4">${num(ag.pd.a)} / ${num(ag.pd.m)}</span>` : ''}` : '<span style="color:#e55">? / ?</span>'}</small>${ver ? `<div class="ini-vida"><i style="width:${pct}%"></i></div>` : ''}`;
    };
    const turno = Math.min(num(cb.turno), Math.max(0, ps.length - 1));
    g.innerHTML = `<div><div class="cb-titulo"><h2>${esc(cb.nome)}</h2></div><div class="ini-painel"><div class="ini-head"><div><b>Turnos</b><small>Rodada Atual: ${num(cb.rodada)}</small></div>${dm ? '<div class="bts"><button class="btn-sec vt">Voltar Turno</button><button class="btn prox-turno">Próximo turno</button></div>' : ''}</div><div class="ini-lista"></div></div></div>
      <div><div class="cb-acoes">${dm ? '<button class="btn-ghost cfg" style="border-color:#888">Configurações</button><button class="btn-sec enc">Encerrar</button><button class="btn add">Adicionar</button>' : ''}</div><div class="cb-det-slot"></div></div>`;
    const lst = $('.ini-lista', g);
    ps.forEach((p, i) => {
      const ag = p.tipo === 'agente' ? agMap[p.ref] : null;
      const d = document.createElement('div'); d.className = 'ini-item' + (i === turno ? ' atual' : '') + (this.sel === p.key ? ' sel' : '') + (ag && estadoAgente(ag) ? ' est-' + estadoAgente(ag) : '');
      d.innerHTML = `${this.retrato(p, ag)}<div class="nm"><b>${esc((ag ? ag.nome : p.nome) || '[Sem nome]')}${ag && PERFIS[ag.perfil] ? ` <span class="ini-perfil" style="color:${PERFIS[ag.perfil].cor}">${esc(ag.perfil)}</span>` : ''}</b>${vida(p)}</div><div class="iv">${dm ? `<button class="icon-btn rm" title="Tirar do combate">${IC.sair}</button>` : ''}</div>`;
      d.onclick = e => { if (e.target.closest('.rm')) return; this.sel = p.key; el.innerHTML = ''; this.abaEscudo(el, c, agentes, combates, dm); };
      const rm = $('.rm', d); if (rm) rm.onclick = async () => { if (!(await UI.confirmar('Tirar ' + esc((ag ? ag.nome : p.nome) || 'este participante') + ' do combate?', 'Tirar'))) return; ps.splice(i, 1); if (this.sel === p.key) this.sel = null; DB.update(caminho, { participantes: ps, turno: Math.min(turno, Math.max(0, ps.length - 1)) }); };
      lst.appendChild(d);
    });
    if (!ps.length) lst.innerHTML = '<div class="vazio">Ninguém no combate. Use "Adicionar".</div>';
    if (dm) {
      $('.prox-turno', g).onclick = () => { let t = turno + 1, r = num(cb.rodada); if (t >= ps.length) { t = 0; r++; } DB.update(caminho, { turno: t, rodada: r }); };
      $('.vt', g).onclick = () => { let t = turno - 1, r = num(cb.rodada); if (t < 0) { if (r > 0) { r--; t = ps.length - 1; } else t = 0; } DB.update(caminho, { turno: t, rodada: r }); };
      $('.enc', g).onclick = async () => {
        if (!(await UI.confirmar('Encerrar o combate?', 'Encerrar'))) return;
        this.sel = null;
        try { await DB.update(caminho, { ativo: false }); await DB.update('campaigns/' + c.id, { combateAtivo: '' }); UI.toast('Combate encerrado.'); }
        catch (e) { UI.toast('Não consegui encerrar: ' + ((e && (e.code || e.message)) || e)); }
      };
      $('.cfg', g).onclick = () => { const corpo = document.createElement('div'); corpo.innerHTML = '<div class="fld"><label style="font-size:14px">Mostrar a vida das ameaças para os jogadores</label><div class="tg"></div></div>'; $('.tg', corpo).appendChild(UI.toggle(cb.mostrarPv, v => DB.update(caminho, { mostrarPv: v }))); UI.modal({ titulo: 'Configurações', corpo, classe: 'medio' }); };
      $('.add', g).onclick = () => this.modalAdicionar(c, cb, ps, agentes, caminho);
    }
    const slot = $('.cb-det-slot', g), p = ps.find(x => x.key === this.sel);
    if (!p) { slot.innerHTML = '<div class="cb-vazio">Selecione uma ficha na lista<br>do combate</div>'; return; }
    if (p.tipo === 'agente') {
      const a = agMap[p.ref]; if (!a) { slot.innerHTML = '<div class="cb-vazio">Agente não encontrado.</div>'; return; }
      const box = document.createElement('div'); box.className = 'cb-det'; box.style.display = 'flex'; box.style.gap = '20px'; box.style.flexWrap = 'wrap';
      box.appendChild(Campanhas.miniAgente(a, dm || a.owner === DB.user.uid, !Designar.podeVer(a, c.owner)));
      const ats = document.createElement('div'); ats.style.flex = '1';
      ats.innerHTML = '<b style="font-size:13px">Ataques</b>' + (ataquesDoAgente(a).map((at, k) => `<div class="cb-acao"><div><b>${esc(at.nome)}</b><br><span style="color:#aaa">${esc(periciaDe(a, at.pericia).nome)} · dano ${esc(at.dano)}</span></div>${(dm || a.owner === DB.user.uid) ? `<button class="roll-d20" data-k="${k}">${d20()}</button>` : ''}</div>`).join('') || '<div class="vazio">Sem ataques.</div>');
      $$('[data-k]', ats).forEach(b => b.onclick = () => { const at = ataquesDoAgente(a)[+b.dataset.k]; const prev = { a: Ficha.a, id: Ficha.id, root: Ficha.root }; Ficha.a = a; Ficha.id = a.id; Ficha.root = document.createElement('div'); Ficha.logLocal = []; const pe = Ficha.podeEditar; Ficha.podeEditar = false; Ficha.rolarAtaque(at); Ficha.podeEditar = pe; Ficha.a = prev.a; Ficha.id = prev.id; Ficha.root = prev.root; });
      box.appendChild(ats); slot.appendChild(box);
    } else {
      const am = p.dados || {}, skin = { nome: 'Quartzo', cor: '#fff' };
      const mostrarPv = dm || !!cb.mostrarPv;
      const card = Ameacas.cartao(Object.assign({}, am, { nome: p.nome }), {
        pv: p.pv, mostrarPv, editavelPv: dm, aba: Combate._abaAm || 'STATUS', aoMudarAba: t => { Combate._abaAm = t; },
        aoMudarPv: () => DB.update(caminho, { participantes: ps }),
        publicar: r => dm ? Rolagens.publicar(c.id, Object.assign(r, { autor: 'DM', skin })) : Rolagens.mostrar(r),
        editar: dm ? () => Ameacas.editar(Object.assign({}, am, { nome: p.nome }), novo => {
          const dif = num(novo.pv) - p.pv.m; p.dados = novo; p.nome = novo.nome; p.foto = novo.imagem || ''; p.pv.m = num(novo.pv); p.pv.a = Math.max(0, Math.min(p.pv.m, p.pv.a + dif));
          DB.update(caminho, { participantes: ps }); UI.toast('Ficha atualizada neste combate.');
        }) : null,
      });
      card.classList.add('cb-fa');
      slot.appendChild(card);
    }
  },

  // Entra no fim da lista
  _entrar(cb, ps, p, caminho) {
    ps.push(p);
    return DB.update(caminho, { participantes: ps });
  },
  async modalAdicionar(c, cb, ps, agentes, caminho) {
    const corpo = document.createElement('div'); const todas = await Ameacas.todas();
    const fora = agentes.filter(a => !ps.some(p => p.ref === a.id));
    corpo.innerHTML = `<div class="sub-titulo" style="margin-top:0">Agentes</div><div class="ag"></div><div class="sub-titulo">Ameaças</div><div class="bs"></div><div class="am" style="margin-top:8px"></div>`;
    const ag = $('.ag', corpo); if (!fora.length) ag.innerHTML = '<div class="vazio">Todos os agentes da campanha já estão no combate.</div>';
    fora.forEach(a => { const d = document.createElement('div'); d.className = 'jog-card'; d.style.marginBottom = '6px'; d.innerHTML = `${UI.avatar(a.foto)}<b style="flex:1">${esc(a.nome)}</b><button class="btn">Adicionar</button>`; $('.btn', d).onclick = () => { this._entrar(cb, ps, this.participanteAgente(Object.assign(novoAgente(), a, { id: a.id })), caminho); d.remove(); }; ag.appendChild(d); });
    let f = '', livro = Livros.atualComHb(); const am = $('.am', corpo);
    const fs = document.createElement('div'); fs.style.marginBottom = '10px'; $('.bs', corpo).before(fs);
    const fontes = () => { fs.innerHTML = ''; fs.appendChild(UI.fontes(livro, n => { livro = n; fontes(); lista(); }, true)); };
    const lista = () => { am.innerHTML = ''; const l = todas.filter(a => (f ? true : (livro === 'homebrew' ? !a.base : (a.base && doLivro(a, livro)))) && (!f || normal(a.nome).includes(f))); if (!l.length) am.innerHTML = `<div class="vazio">${livro === 'homebrew' && !f ? 'Nenhuma ameaça homebrew. Crie na página Homebrew.' : 'Nenhuma ameaça encontrada.'}</div>`; l.forEach(a => am.appendChild(Ameacas.card(a, [['Adicionar', 'btn btn-red', () => { this._entrar(cb, ps, this.participanteAmeaca(a), caminho); UI.toast(a.nome + ' entrou no combate.'); }]]))); };
    $('.bs', corpo).appendChild(UI.busca('Buscar ameaça (em todas)', v => { f = normal(v); lista(); })); fontes(); lista();
    UI.modal({ titulo: 'Adicionar ao combate', corpo });
  },

  // Visão do jogador na página da campanha
  async resumoJogador(el, c, agentes) {
    const cb = await DB.get('campaigns/' + c.id + '/combats/' + c.combateAtivo); if (!cb || !cb.ativo) return;
    const agMap = {}; agentes.forEach(a => agMap[a.id] = a);
    el.innerHTML = `<div class="painel" style="margin-bottom:30px;max-width:420px"><h4 style="display:flex;justify-content:space-between">⚔ Combate em andamento: ${esc(cb.nome)} <small style="color:#aaa">Rodada ${num(cb.rodada)}</small></h4>${(cb.participantes || []).map((p, i) => { const a = agMap[p.ref]; return `<div class="ini-item ${i === num(cb.turno) ? 'atual' : ''}" style="height:44px">${UI.avatar(a ? a.foto : p.foto)}<div class="nm"><b>${esc(a ? a.nome : p.nome)}</b><small>${a ? `<span style="color:#e55">${a.pv.a}/${a.pv.m}</span>` : (cb.mostrarPv ? `<span style="color:#e55">${p.pv.a}/${p.pv.m}</span>` : '')}</small></div></div>`; }).join('')}</div>`;
    $$('.ini-item img, .ini-item .avatar-vazio', el).forEach(i => { i.style.width = i.style.height = '44px'; });
  },
};

// ===== Catálogos (Adicionar habilidades / rituais / itens) e editores =====
const SKINS = {
  Cores: [['Ametista', '#8a2be2'], ['Esmeralda', '#90ee90'], ['Lápis Lazuli', '#0055cc'], ['Obsidiana', '#111'], ['Quartzo', '#fff'], ['Rubi', '#ff0a54']],
  Tons: [['Coral', '#ff6f61'], ['Âmbar', '#ff8a00'], ['Citrino', '#f5c400'], ['Ouro', '#d4a017'], ['Jade', '#10b26c'], ['Turquesa', '#14c8d4'], ['Safira', '#2f6bff'], ['Lavanda', '#b79cf5'], ['Rosa Quartzo', '#f6a5c8'], ['Prata', '#b8c0cc']],
  Relíquias: [['Anfitrião', '#7d3cff', '#2ad2a0'], ['O Deus da Morte', '#3a0a0a', '#e02020'], ['O Diabo', '#8b0000', '#ff4040'], ['Máscara do Desespero', '#555', '#e0a030']],
  Elementos: [['Conhecimento', '#e6a800'], ['Energia', '#9b30ff'], ['Morte', '#111'], ['Sangue', '#8b0000'], ['Medo', '#0b0b3a']],
  Orgulho: [['Arco-íris', 'linear'], ['Trans', 'trans'], ['Bi', 'bi']],
};

const Catalogo = {
  async meus(tipo) { try { return (await DB.query('homebrew', [['owner', '==', DB.user.uid], ['tipo', '==', tipo]])).map(h => Object.assign({}, h.dados, { _hb: h.id })); } catch (e) { return []; } },

  tagElem(el) {
    const c = { Conhecimento: ['#ff8c00', '#fff'], Energia: ['#9b30ff', '#fff'], Morte: ['#050505', '#fff'], Sangue: ['#c0161f', '#fff'], Medo: ['#f2f2f2', '#000'] }[el] || ['#6f6f6f', '#fff'];
    return `<span class="tag-elem" style="background:${c[0]};color:${c[1]}">${esc(String(el || 'Qualquer').toUpperCase())}</span>`;
  },
  corpoRitual(r) {
    const L = (k, v) => v ? `<div class="rl"><span>${k}:</span> ${esc(v)}</div>` : '';
    return `<div class="rit-top"><div class="rit-info">${this.tagElem(r.elemento)}${L('Pontuação alvo', r.pa)}${r.dano ? L('Rolagem', r.dano) : ''}</div></div>
      <div class="rit-txt">${r.desc || ''}</div>
      ${r.discente ? `<div class="rit-txt"><span class="rlab">Discente (+${num(r.paDiscente) || 5} PA):</span> ${r.discente}</div>` : ''}
      ${r.verdadeiro ? `<div class="rit-txt"><span class="rlab">Verdadeiro (+${num(r.paVerdadeiro) || 10} PA${r.afinidadeVerdadeiro ? ', exige afinidade' : ''}):</span> ${r.verdadeiro}</div>` : ''}
      ${r.hb ? '<div class="fonte-hb">Ritual do documento da comunidade (especulativo).</div>' : ''}`;
  },
  tracoTag(t) { const d = TRACOS[t] || (TRACOS_ESPECIAIS.find(x => x.nome === t) || {}).desc || ''; return `<span class="traco" title="${esc(d)}">${esc(t)}</span>`; },
  corpoItem(it) {
    const L = (k, v) => v !== undefined && v !== '' && v !== null ? `<div class="linha"><b>${k}:</b> ${v}</div>` : '';
    let h = '';
    if (it.tipoItem === 'arma') h += `<div style="font-size:10px;font-weight:700;font-style:italic;margin-bottom:4px">Arma ${esc((it.classe || '').toLowerCase())} · ${it.distancia ? 'à distância' : 'corpo a corpo'}</div>` + L('Bônus de dano', '+' + num(it.bonus)) + L('Munição', esc(it.municao || ''));
    if (it.tipoItem === 'armadura') h += L('Pontos de armadura', num(it.pa));
    if (it.tipoItem === 'municao') h += L('Dado de munição', num(it.dado) ? 'd' + it.dado : 'acabou') + L('Arma', esc(it.arma || ''));
    if (it.pericia) h += L('Perícia', esc(it.pericia));
    h += L('Custo', custoItem(it)) + L('Ocupa', fmtNum(pesoItem(it)) + ' item(ns)');
    if ((it.tracos || []).length) h += `<div class="linha"><b>Traços:</b> ${it.tracos.map(t => this.tracoTag(t)).join(' ')}</div>`;
    if ((it.especiais || []).length) h += `<div class="linha"><b>Traços especiais:</b> ${it.especiais.map(t => this.tracoTag(t)).join(' ')}</div>`;
    if ((it.tracosHB || []).length) h += `<div class="linha"><b>Traços homebrew:</b> ${it.tracosHB.map(t => TracosHB.tag(t)).join(' ')}</div>`;
    const tdesc = [...(it.tracos || []), ...(it.especiais || [])].map(t => [t, TRACOS[t] || (TRACOS_ESPECIAIS.find(x => x.nome === t) || {}).desc]).filter(x => x[1]);
    (it.tracosHB || []).forEach(t => { const tx = TracosHB.textoEfeito(t); if (t.desc || tx) tdesc.push([t.nome + ' (HB)', (t.desc || '') + (tx ? ` [${tx}]` : '')]); });
    return h + (it.desc ? `<div style="margin-top:6px">${it.desc}</div>` : '') + (tdesc.length ? `<div class="tracos-desc">${tdesc.map(([t, d]) => `<p><b>${esc(t)}.</b> ${esc(d)}</p>`).join('')}</div>` : '');
  },
  corpoHab(h) {
    const tag = h.grupo === 'Paranormal' ? (h.sub === 'Geral' ? this.tagElem('Qualquer') : this.tagElem(h.sub)) : '';
    const rot = h.grupo === 'Paranormal' ? 'Afinidade' : 'Aprimorado';
    return `${tag}<p>${h.desc || ''}</p>${h.aprimorado ? `<p><span class="roxo">${rot}:</span> ${esc(h.aprimorado)}</p>` : ''}${h.hb ? '<div class="fonte-hb">Homebrew do documento da comunidade (especulativo).</div>' : ''}`;
  },

  // ---------- Habilidades ----------
  async habilidades(aoAdd) {
    const meus = await this.meus('habilidade');
    let modo = 'base', grupo = 'Executor', sub = '', f = '', livro = Livros.atual;
    const corpo = document.createElement('div');
    const doL = () => HABILIDADES.filter(h => doLivro(h, livro));
    const grupos = () => GRUPOS_HAB.filter(g => doL().some(h => h.grupo === g));
    const subs = g => [...new Set(doL().filter(h => h.grupo === g).map(h => h.sub))];
    const desenhar = () => {
      if (!grupos().includes(grupo)) grupo = grupos()[0];
      if (!subs(grupo).includes(sub)) sub = subs(grupo)[0];
      corpo.innerHTML = '';
      const t = document.createElement('div'); t.className = 'tabs cheias'; t.style.margin = '0 0 10px';
      t.innerHTML = `<button class="${modo === 'base' ? 'on' : ''}">Habilidades</button><button class="${modo === 'meus' ? 'on' : ''}">Minhas Habilidades</button>`;
      $$('button', t).forEach((b, i) => b.onclick = () => { modo = i ? 'meus' : 'base'; desenhar(); }); corpo.appendChild(t);
      if (modo === 'base') {
        corpo.appendChild(UI.fontes(livro, l => { livro = l; sub = ''; desenhar(); }));
        const g = document.createElement('div'); g.className = 'tabs';
        g.innerHTML = grupos().map(x => `<button class="${x === grupo ? 'on' : ''}" style="font-size:13px">${x}</button>`).join('');
        $$('button', g).forEach(b => b.onclick = () => { grupo = b.textContent; sub = ''; desenhar(); }); corpo.appendChild(g);
        const ch = document.createElement('div'); ch.className = 'chips';
        ch.innerHTML = subs(grupo).map(s => `<button class="${s === sub ? 'on' : ''}">${s}</button>`).join('');
        $$('button', ch).forEach(b => b.onclick = () => { sub = b.textContent; desenhar(); }); corpo.appendChild(ch);
      }
      corpo.appendChild(UI.busca('Buscar', v => { f = normal(v); lista(); }, f));
      const box = document.createElement('div'); box.style.marginTop = '10px'; corpo.appendChild(box);
      const lista = () => {
        box.innerHTML = '';
        let L = modo === 'base' ? doL().filter(h => f ? true : (h.grupo === grupo && h.sub === sub)) : meus;
        if (f) L = L.filter(h => normal(h.nome + ' ' + (h.grupo || '')).includes(f));
        if (!L.length) box.innerHTML = `<div class="vazio">${modo === 'meus' ? 'Crie habilidades na página Homebrew.' : 'Nada encontrado.'}</div>`;
        L.forEach(h => {
          const b = document.createElement('button'); b.className = 'add-plus'; b.innerHTML = IC.mais;
          b.onclick = e => { e.stopPropagation(); const c = clone(h); delete c._hb; aoAdd(c); UI.toast(h.nome + ' adicionada.'); };
          box.appendChild(UI.acc({ titulo: h.nome, sub: (h.hb ? '<span class="tag-hb">HB</span>' : '') + (f && h.grupo ? `<span class="nivel-tag">${esc(h.grupo)}</span>` : ''), corpo: this.corpoHab(h), direita: b }));
        });
      };
      lista();
    };
    desenhar();
    UI.modal({ titulo: 'Adicionar Habilidades', corpo });
  },

  // ---------- Rituais ----------
  async rituais(aoAdd) {
    const meus = await this.meus('ritual');
    let modo = 'base', el = 'Todos', f = '';
    const corpo = document.createElement('div');
    const desenhar = () => {
      corpo.innerHTML = `<div class="nota-regra">Rituais não têm círculo: a dificuldade é a Pontuação Alvo (PA). A cada fase geral, gaste 1 PD e faça Ocultismo (DT 10): passou soma a RA, falhou soma a RB e perde mais 2 PD. Afinidade com o elemento reduz a PA em 5.</div>`;
      const t = document.createElement('div'); t.className = 'tabs cheias'; t.style.margin = '10px 0';
      t.innerHTML = `<button class="${modo === 'base' ? 'on' : ''}">Rituais</button><button class="${modo === 'meus' ? 'on' : ''}">Meus Rituais</button>`;
      $$('button', t).forEach((b, i) => b.onclick = () => { modo = i ? 'meus' : 'base'; desenhar(); }); corpo.appendChild(t);
      const g = document.createElement('div'); g.className = 'tabs';
      g.innerHTML = ['Todos', ...ELEMENTOS, 'Qualquer'].map(x => `<button class="${x === el ? 'on' : ''}" style="font-size:13px">${x}</button>`).join('');
      $$('button', g).forEach(b => b.onclick = () => { el = b.textContent; desenhar(); }); corpo.appendChild(g);
      corpo.appendChild(UI.busca('Buscar', v => { f = normal(v); lista(); }, f));
      const box = document.createElement('div'); box.style.marginTop = '10px'; corpo.appendChild(box);
      const lista = () => {
        box.innerHTML = '';
        const L = (modo === 'base' ? RITUAIS : meus).filter(r => (el === 'Todos' || r.elemento === el) && (!f || normal(r.nome).includes(f))).slice().sort((a, b) => a.nome.localeCompare(b.nome));
        if (!L.length) box.innerHTML = `<div class="vazio">${modo === 'meus' ? 'Crie rituais na página Homebrew.' : 'Nada encontrado.'}</div>`;
        L.forEach(r => { const b = document.createElement('button'); b.className = 'add-plus'; b.innerHTML = IC.mais; b.onclick = e => { e.stopPropagation(); const c = clone(r); delete c._hb; aoAdd(c); UI.toast(r.nome + ' adicionado.'); }; box.appendChild(UI.acc({ titulo: r.nome, meta: `<span><b>PA:</b> ${r.pa}</span>`, sub: this.tagElem(r.elemento), corpo: this.corpoRitual(r), direita: b })); });
      };
      lista();
    };
    desenhar();
    UI.modal({ titulo: 'Adicionar Rituais', corpo });
  },
  editarRitual(r, ok) {
    r = clone(r || { id: DB.id(), nome: 'Novo ritual', elemento: 'Conhecimento', pa: 15, desc: '', discente: '', paDiscente: 5, verdadeiro: '', paVerdadeiro: 10, dano: '', danoDiscente: '', danoVerdadeiro: '' });
    if (!r.id) r.id = DB.id();
    const corpo = document.createElement('div');
    const campo = (k, n, cls = 'w110', tp = 'text') => `<div class="fld"><label>${n}</label><input class="${cls}" type="${tp}" data-f="${k}" value="${esc(r[k] == null ? '' : r[k])}"></div>`;
    corpo.innerHTML = `<div class="form-grid">${campo('nome', 'Nome*', 'w240')}<div class="fld"><label>Elemento</label><select class="w110" data-f="elemento">${[...ELEMENTOS, 'Qualquer'].map(e => `<option ${r.elemento === e ? 'selected' : ''}>${e}</option>`).join('')}</select></div>${campo('pa', 'Pontuação alvo', 'w60', 'number')}</div>
      <div class="form-grid">${campo('paDiscente', '+PA discente', 'w60', 'number')}${campo('paVerdadeiro', '+PA verdadeiro', 'w60', 'number')}${campo('dano', 'Rolagem normal (ex.: 20, 3d6)', 'w110')}${campo('danoDiscente', 'Rolagem discente', 'w110')}${campo('danoVerdadeiro', 'Rolagem verdadeiro', 'w110')}</div>
      <div class="fld"><label>Efeito</label><div class="s1"></div></div><div class="fld" style="margin-top:8px"><label>Discente</label><div class="s2"></div></div><div class="fld" style="margin-top:8px"><label>Verdadeiro</label><div class="s3"></div></div>`;
    $$('[data-f]', corpo).forEach(i => i.oninput = i.onchange = () => { r[i.dataset.f] = i.type === 'number' ? num(i.value) : i.value; });
    $('.s1', corpo).appendChild(UI.rte(r.desc, v => r.desc = v));
    $('.s2', corpo).appendChild(UI.rte(r.discente, v => r.discente = v));
    $('.s3', corpo).appendChild(UI.rte(r.verdadeiro, v => r.verdadeiro = v));
    const m = UI.modal({ titulo: 'Ritual', corpo, rodape: `<button class="btn-txt cancel">Cancelar</button><button class="btn ok">Salvar</button>` });
    $('.cancel', m.el).onclick = () => m.fechar();
    $('.ok', m.el).onclick = () => { if (!r.nome) return UI.toast('Dê um nome.'); if (num(r.pa) < 1) return UI.toast('A pontuação alvo precisa ser maior que 0.'); delete r.hb; ok(r); m.fechar(); };
  },

  // ---------- Itens ----------
  async itens(aoAdd) {
    const meus = await this.meus('item');
    let modo = 'base', aba = 'Armas', f = '', livro = Livros.atual, abas;
    const porLivro = () => {
      const todos = [...ARMAS, ...ARMADURAS, ...GERAIS, ...MEDIEVAIS].filter(i => doLivro(i, livro));
      const ab = { Armas: todos.filter(i => i.tipoItem === 'arma'), Armaduras: todos.filter(i => i.tipoItem === 'armadura'), Geral: todos.filter(i => i.tipoItem !== 'arma' && i.tipoItem !== 'armadura') };
      Object.keys(ab).forEach(k => { if (!ab[k].length) delete ab[k]; });
      return ab;
    };
    const corpo = document.createElement('div');
    const desenhar = () => {
      abas = porLivro(); if (!abas[aba]) aba = Object.keys(abas)[0];
      corpo.innerHTML = '';
      const t = document.createElement('div'); t.className = 'tabs cheias'; t.style.margin = '0 0 10px';
      t.innerHTML = `<button class="${modo === 'base' ? 'on' : ''}">Itens</button><button class="${modo === 'meus' ? 'on' : ''}">Meus Itens</button>`;
      $$('button', t).forEach((b, i) => b.onclick = () => { modo = i ? 'meus' : 'base'; desenhar(); }); corpo.appendChild(t);
      if (modo === 'base') {
        corpo.appendChild(UI.fontes(livro, l => { livro = l; desenhar(); }));
        const g = document.createElement('div'); g.className = 'tabs'; g.style.marginBottom = '10px';
        g.innerHTML = Object.keys(abas).map(x => `<button class="${x === aba ? 'on' : ''}" style="font-size:12px">${x}</button>`).join('');
        $$('button', g).forEach(b => b.onclick = () => { aba = b.textContent; desenhar(); }); corpo.appendChild(g);
      }
      corpo.appendChild(UI.busca('Buscar', v => { f = normal(v); lista(); }, f));
      if (modo === 'base') { const n = document.createElement('div'); n.className = 'nota-regra'; n.textContent = aba === 'Armaduras' ? REGRAS_ARMADURA : REGRAS_ITENS; corpo.appendChild(n); }
      const box = document.createElement('div'); box.style.marginTop = '10px'; corpo.appendChild(box);
      const lista = () => {
        box.innerHTML = '';
        const L = (modo === 'base' ? (f ? [].concat(...Object.values(abas)) : abas[aba]) : meus).filter(i => !f || normal(i.nome).includes(f));
        if (!L.length) box.innerHTML = `<div class="vazio">${modo === 'meus' ? 'Crie itens na página Homebrew.' : 'Nada encontrado.'}</div>`;
        L.forEach(it => {
          const b = document.createElement('button'); b.className = 'add-plus'; b.innerHTML = IC.mais;
          b.onclick = e => { e.stopPropagation(); const c = clone(it); delete c._hb; c.especiais = c.especiais || []; aoAdd(c); UI.toast(it.nome + ' adicionado.'); };
          const meta = it.tipoItem === 'arma' ? `<span><b>Custo:</b> ${it.custo}</span><span><b>Dano:</b> RA${it.bonus ? '+' + it.bonus : ''}</span>${(it.tracos || []).length ? `<span>${it.tracos.map(esc).join(', ')}</span>` : ''}`
            : it.tipoItem === 'armadura' ? `<span><b>Custo:</b> ${it.custo}</span><span><b>PA:</b> ${it.pa}</span>${(it.tracos || []).length ? `<span>${it.tracos.map(esc).join(', ')}</span>` : ''}` : `<span><b>Custo:</b> ${it.custo}</span>`;
          box.appendChild(UI.acc({ titulo: it.nome, sub: it.tipoItem === 'arma' ? `<i style="font-size:11px">${esc(it.classe)} · ${it.distancia ? 'distância' : 'corpo a corpo'}</i>` : '', meta, corpo: this.corpoItem(it), direita: b }));
        });
      };
      lista();
    };
    desenhar();
    UI.modal({ titulo: 'Adicionar Itens', corpo });
  },
  editarItem(it, tipoNovo, ok) {
    const base = {
      arma: { tipoItem: 'arma', nome: 'Nova arma', classe: 'Simples', distancia: false, custo: 1, bonus: 1, tracos: [], municao: '' },
      armadura: { tipoItem: 'armadura', nome: 'Nova armadura', custo: 1, pa: 1, tracos: [] },
      municao: { tipoItem: 'municao', nome: 'Pacote de munição', custo: 1, dado: 8, arma: '' },
      geral: { tipoItem: 'geral', nome: 'Novo item', custo: 0, pericia: '' },
    };
    const novo = !it;
    it = clone(it || Object.assign({ id: DB.id(), equipado: false, especiais: [], desc: '' }, base[tipoNovo || 'geral']));
    it.especiais = it.especiais || []; it.tracos = it.tracos || [];
    const corpo = document.createElement('div');
    const campo = (k, n, cls = 'w80', tp = 'text') => `<div class="fld"><label>${n}</label><input class="${cls}" type="${tp}" data-f="${k}" value="${esc(it[k] == null ? '' : it[k])}"></div>`;
    const desenhar = () => {
      const alvo = it.tipoItem;
      let h = `<div class="form-grid">${campo('nome', 'Nome*', 'w240')}${campo('custo', 'Custo', 'w60', 'number')}<div class="fld"><label>Ocupa (itens)</label><input class="w60" type="text" inputmode="decimal" data-peso="1" value="${esc(it.peso == null ? '' : fmtNum(it.peso))}" placeholder="${pesoItem(Object.assign({}, it, { peso: null }))}"></div></div>`;
      if (alvo === 'arma') h += `<div class="form-grid"><div class="fld"><label>Classe</label><select class="w110" data-f="classe">${['Simples', 'Marcial'].map(x => `<option ${it.classe === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div class="fld"><label>Tipo</label><select class="w110" data-dist="1"><option value="0" ${!it.distancia ? 'selected' : ''}>Corpo a corpo</option><option value="1" ${it.distancia ? 'selected' : ''}>À distância</option></select></div>${campo('bonus', 'Bônus de dano', 'w60', 'number')}${campo('municao', 'Munição (nome do pacote)', 'w160')}</div>`;
      if (alvo === 'armadura') h += `<div class="form-grid">${campo('pa', 'Pontos de armadura', 'w60', 'number')}</div>`;
      if (alvo === 'municao') h += `<div class="form-grid"><div class="fld"><label>Dado de munição</label><select class="w80" data-dado="1">${[0, 4, 6, 8, 10, 12].map(d => `<option value="${d}" ${num(it.dado) === d ? 'selected' : ''}>${d ? 'd' + d : 'acabou'}</option>`).join('')}</select></div>${campo('arma', 'Para a arma', 'w160')}</div>`;
      if (alvo === 'geral') h += `<div class="form-grid">${campo('pericia', 'Perícia ajudada (utensílio/vestimenta)', 'w160')}${campo('usos', 'Usos', 'w60', 'number')}${campo('cura', 'Cura (ex.: 2d4)', 'w80')}</div>`;
      if (alvo === 'arma' || alvo === 'armadura') {
        const ts = Object.keys(TRACOS).filter(t => alvo === 'arma' ? !['Barulhenta', 'Bloqueia a visão', 'Pesada', 'Seguro'].includes(t) : ['Barulhenta', 'Bloqueia a visão', 'Pesada', 'Seguro'].includes(t));
        h += `<div class="sub-titulo">Traços</div><div class="chips">${ts.map(t => `<button class="${it.tracos.includes(t) ? 'on' : ''}" data-tr="${esc(t)}" title="${esc(TRACOS[t])}">${esc(t)}</button>`).join('')}</div>`;
      }
      const esps = TRACOS_ESPECIAIS.filter(x => x.alvo === alvo);
      if (esps.length) h += `<div class="sub-titulo">Traços especiais <small style="font-weight:400;color:#aaa">(+1 de custo cada, até 3)</small></div><div class="chips">${esps.map(x => `<button class="${it.especiais.includes(x.nome) ? 'on' : ''}" data-es="${esc(x.nome)}" title="${esc(x.desc)}">${esc(x.nome)}${x.repete ? ` ×${it.especiais.filter(e => e === x.nome).length}` : ''}</button>`).join('')}</div>`;
      if (alvo === 'arma' || alvo === 'armadura') h += '<div class="hb-tr-slot"></div>';
      h += `<div class="fld" style="margin-top:10px"><label>Descrição</label><div class="rs"></div></div><div class="nota-regra custo-tot" style="margin-top:8px">Custo total: <b>${custoItem(it)}</b> espaço(s) de compra.</div>`;
      corpo.innerHTML = h;
      $$('[data-f]', corpo).forEach(i => i.oninput = i.onchange = () => { it[i.dataset.f] = i.type === 'number' ? num(i.value) : i.value; });
      const ps = $('[data-peso]', corpo); ps.onchange = () => { it.peso = ps.value.trim() === '' ? null : numDec(ps.value); };
      const ds = $('[data-dist]', corpo); if (ds) ds.onchange = () => { it.distancia = ds.value === '1'; };
      const dd = $('[data-dado]', corpo); if (dd) dd.onchange = () => { it.dado = num(dd.value); };
      $$('[data-tr]', corpo).forEach(b => b.onclick = () => { const t = b.dataset.tr; it.tracos = it.tracos.includes(t) ? it.tracos.filter(x => x !== t) : [...it.tracos, t]; desenhar(); });
      $$('[data-es]', corpo).forEach(b => b.onclick = e => {
        const n = b.dataset.es, x = TRACOS_ESPECIAIS.find(y => y.nome === n);
        if (x.repete) { if (e.shiftKey || it.especiais.filter(y => y === n).length >= 3) it.especiais = it.especiais.filter(y => y !== n); else if (it.especiais.length + (it.tracosHB || []).filter(t => t.especial).length < 3) it.especiais.push(n); else return UI.toast('Máximo de 3 traços especiais.'); return desenhar(); }
        if (it.especiais.includes(n)) { it.especiais = it.especiais.filter(y => y !== n && y !== TRACOS_ESPECIAIS.find(z => z.requer === n)?.nome); return desenhar(); }
        if (it.especiais.length + (it.tracosHB || []).filter(t => t.especial).length >= 3) return UI.toast('Máximo de 3 traços especiais.');
        if (x.requer && !it.especiais.includes(x.requer)) return UI.toast(n + ' exige ' + x.requer + '.');
        if (n === 'Leve' && !it.tracos.includes('Grande')) return UI.toast('Leve só vale para armas Grandes.');
        it.especiais.push(n); desenhar();
      });
      $('.rs', corpo).appendChild(UI.rte(it.desc, v => it.desc = v));
      const hs = $('.hb-tr-slot', corpo); if (hs) TracosHB.secao(hs, alvo, it, () => { const c = $('.custo-tot b', corpo); if (c) c.textContent = custoItem(it); });
    };
    desenhar();
    const m = UI.modal({ titulo: novo ? 'Novo item' : 'Editar', corpo, rodape: `<button class="btn-txt cancel">Cancelar</button><button class="btn ok">${novo ? 'Adicionar' : 'Salvar'}</button>` });
    $('.cancel', m.el).onclick = () => m.fechar();
    $('.ok', m.el).onclick = () => { if (!it.nome) return UI.toast('Dê um nome.'); ok(it); m.fechar(); };
  },
};

// ===== Campanhas =====
const CAPA_PADRAO = 'img/embed/campanhas-capa-padrao.webp?v=azul';

const Campanhas = {
  async minhas() {
    const [a, b] = await Promise.all([DB.query('campaigns', [['owner', '==', DB.user.uid]]), DB.query('campaigns', [['players', 'array-contains', DB.user.uid]])]);
    const m = {}; [...a, ...b].forEach(c => m[c.id] = c); return Object.values(m);
  },

  async lista(root) {
    root.innerHTML = `<div class="wrap"><div class="lista-topo"><button class="btn nova">Nova Campanha</button></div><div class="contador"></div><div class="camp-cards"></div></div>`;
    const desenhar = async () => {
      const cs = (await this.minhas()).sort((x, y) => y.criado - x.criado);
      const minhasDM = cs.filter(c => c.owner === DB.user.uid).length;
      $('.contador', root).textContent = `Campanhas: ${cs.length}/${LIMITE_CAMPANHAS}`;
      $('.nova', root).disabled = minhasDM >= LIMITE_CAMPANHAS;
      const box = $('.camp-cards', root); box.innerHTML = cs.length ? '' : '<div class="vazio">Nenhuma campanha. Crie uma ou entre por um link de convite.</div>';
      cs.forEach(c => {
        const dm = c.owner === DB.user.uid, d = document.createElement('div'); d.className = 'camp-card';
        d.style.backgroundImage = `url("${c.capa || CAPA_PADRAO}")`;
        d.innerHTML = `<div class="cc-membros">${IC.grupo} ${(c.players || []).length}</div>${dm ? `<button class="icon-btn cc-del">${IC.lixo}</button>` : ''}<div class="cc-info"><div><h3>${esc(c.nome)}</h3><small>Iniciada em: ${dataBR(c.criado)} | ${dm ? 'DM' : 'Jogador'}</small></div><button class="btn">Acessar</button></div>`;
        $('.btn', d).onclick = () => location.hash = '#/campanha/' + c.id;
        if (dm) $('.cc-del', d).onclick = async () => {
          if (!(await UI.confirmar(`Excluir a campanha <b>${esc(c.nome)}</b>? Os agentes dos jogadores continuam com eles, mas saem da campanha. Os agentes da campanha que ninguém assumiu são apagados.`, 'Excluir', true))) return;
          const ags = await DB.query('agents', [['campanhaId', '==', c.id]]);
          await Promise.all(ags.map(a => (Designar.comCampanha(a) && a.owner === DB.user.uid ? DB.del('agents/' + a.id) : DB.update('agents/' + a.id, { campanhaId: '', campanhaNome: '' })).catch(() => {})));
          await DB.del('campaigns/' + c.id); desenhar();
        };
        box.appendChild(d);
      });
    };
    $('.nova', root).onclick = () => location.hash = '#/campanhas/nova';
    desenhar();
  },

  criar(root, existente) {
    const c = existente ? clone(existente) : { nome: 'Nova campanha', escudoPrivado: false, desc: '' };
    root.innerHTML = `<div class="wrap" style="max-width:960px"><h1 style="font-weight:400;font-size:26px;margin:10px 0 20px">${existente ? 'Editar Campanha' : 'Criar Campanha'}</h1><div style="background:#1f1f1f;padding:14px 18px;border-radius:3px">
      <div class="fld"><label>Nome*</label><input class="w240" style="width:256px" value="${esc(c.nome)}"></div>
      <div class="fld" style="margin-top:8px"><label>Escudo do Mestre Privado</label><small style="font-size:9px;color:#bbb">Obs: essa opção pode ser editada após a criação da campanha</small><div class="tg"></div></div>
      <div class="fld" style="margin-top:8px"><label>Descrição</label><div class="rs"></div></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:14px"><button class="btn-txt cancel">Cancelar</button><button class="btn ok" style="width:78px;padding:8px">${existente ? 'Salvar' : 'Criar'}</button></div></div></div>`;
    $('input', root).oninput = e => c.nome = e.target.value;
    $('.tg', root).appendChild(UI.toggle(c.escudoPrivado, v => c.escudoPrivado = v));
    $('.rs', root).appendChild(UI.rte(c.desc, v => c.desc = v));
    $('.cancel', root).onclick = () => history.back();
    $('.ok', root).onclick = async () => {
      if (!c.nome.trim()) return UI.toast('Dê um nome à campanha.');
      if (existente) { await DB.update('campaigns/' + existente.id, { nome: c.nome, escudoPrivado: c.escudoPrivado, desc: c.desc }); const ags = await DB.query('agents', [['campanhaId', '==', existente.id]]); ags.forEach(a => DB.update('agents/' + a.id, { campanhaNome: c.nome }).catch(() => {})); location.hash = '#/campanha/' + existente.id; return; }
      const id = await DB.add('campaigns', { owner: DB.user.uid, ownerNome: DB.user.nome, nome: c.nome, desc: c.desc, escudoPrivado: c.escudoPrivado, capa: '', criado: Date.now(), players: [], playersInfo: {}, inviteCode: DB.id(), hideAgents: false, notas: { geral: '', futuras: '', anteriores: '' }, investigacoes: [], relatorios: [], macros: [], combateAtivo: '' });
      location.hash = '#/campanha/' + id;
    };
  },

  async entrar(root, id, code) {
    root.innerHTML = '<div class="vazio" style="text-align:center">Entrando na campanha…</div>';
    const erro = (etapa, e) => { console.error('Entrar na campanha:', etapa, e); root.innerHTML = `<div class="vazio" style="text-align:center;line-height:1.6">Não consegui entrar na campanha (${esc(etapa)}).<br><small style="color:#e99">${esc((e && (e.code || e.message)) || String(e))}</small><br><br><button class="btn tentar">Tentar de novo</button></div>`; const b = $('.tentar', root); if (b) b.onclick = () => this.entrar(root, id, code); };
    // Se o servidor não responder, avisa em vez de ficar carregando para sempre
    const comPrazo = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'sem resposta do servidor em ' + Math.round(ms / 1000) + 's. Feche outras abas do Sniff3r 2, recarregue e tente de novo' }), ms))]);
    let c;
    try { c = await comPrazo(DB.get('campaigns/' + id), 12000); } catch (e) { return erro('ler a campanha', e); }
    if (!c || c.inviteCode !== code) { root.innerHTML = '<div class="vazio" style="text-align:center">Link de convite inválido ou expirado. Peça um link novo para o mestre.</div>'; return; }
    if (c.owner !== DB.user.uid && !(c.players || []).includes(DB.user.uid)) {
      const pi = Object.assign({}, c.playersInfo || {}); pi[DB.user.uid] = { nome: DB.user.nome || 'Jogador', foto: DB.user.foto || '' };
      try { await comPrazo(DB.update('campaigns/' + id, { players: [...(c.players || []), DB.user.uid], playersInfo: pi }), 12000); }
      catch (e) { return erro('entrar na lista de jogadores', e); }
      try { Notif.enviar({ para: c.owner, tipo: 'entrou', texto: `${DB.user.nome || 'Alguém'} entrou na sua campanha ${c.nome}.`, link: '#/campanha/' + id, campanhaId: id }); } catch (e) {}
      UI.toast('Você entrou em ' + c.nome + '.');
    }
    location.hash = '#/campanha/' + id;
  },

  // ---------- Página da campanha ----------
  pagina(root, id) {
    let c = null, agentes = [], aba = 'Agentes', combates = [];
    // Nomes e fotos vêm do perfil atual de cada um (users/{uid}), não do nome salvo quando entrou
    let perfis = {}, uidsPerfis = '';
    const carregarPerfis = () => {
      const uids = [c.owner, ...(c.players || [])], chave = uids.join();
      if (chave === uidsPerfis) return; uidsPerfis = chave;
      Promise.all(uids.map(u => DB.get('users/' + u).then(p => [u, p]).catch(() => [u, null]))).then(l => {
        l.forEach(([u, p]) => { if (p) perfis[u] = p; }); if (aba === 'Jogadores') desenhar();
      });
    };
    const unC = DB.watchDoc('campaigns/' + id, d => { c = d; if (c) { carregarPerfis(); this.sincronizarNome(c); } desenhar(); });
    const unA = DB.watchQuery('agents', [['campanhaId', '==', id]], l => { agentes = l; desenhar(); });
    const unB = DB.watchQuery('campaigns/' + id + '/combats', [], l => { combates = l; if (aba === 'Combates') desenhar(); });
    App.aoSair = () => { unC(); unA(); unB(); };
    const desenhar = () => {
      if (!c) { root.innerHTML = '<div class="vazio" style="text-align:center">Campanha não encontrada.</div>'; return; }
      const dm = c.owner === DB.user.uid;
      if (!dm && !(c.players || []).includes(DB.user.uid)) { root.innerHTML = '<div class="vazio" style="text-align:center">Você não faz parte desta campanha.</div>'; return; }
      const abas = dm ? ['Agentes', 'Jogadores'] : ['Agentes', 'Jogadores'].concat((c.investigacoes || []).some(i => i.visivel) ? ['Investigação'] : []);
      if (!abas.includes(aba)) aba = 'Agentes';
      const botoes = dm
        ? [['capa', 'Foto de Capa'], ['criarag', 'Criar Agente da Campanha'], ['addag', 'Adicionar Agentes'], ['convite', 'Convidar Jogadores'], ['editar', 'Editar Campanha'], ['combate', 'Criar Combate'], ['escudo', 'Escudo do Mestre']]
        : [['sair', 'Sair da Campanha'], ['addag', 'Adicionar Agentes'], ['convite', 'Convidar Jogadores']].concat(c.escudoPrivado ? [] : [['escudo', 'Escudo do Mestre']]);
      root.innerHTML = `<div class="wrap" style="max-width:1000px"><div class="camp-botoes">${botoes.map(([k, n]) => `<button class="btn-sec" data-b="${k}">${n}</button>`).join('')}</div>
        <div class="camp-tit">${esc(c.nome)}</div>
        <div class="camp-desc-row"><img class="camp-capa" src="${esc(c.capa || CAPA_PADRAO)}"><div class="camp-desc">${c.desc || ''}</div></div>
        <div class="camp-mapa">${linkSeguro(c.mapa) ? `<a class="btn btn-mapa" href="${esc(linkSeguro(c.mapa))}" target="_blank" rel="noopener">${IC.mapa}Link do Mapa</a>${dm ? '<button class="btn-txt mapa-edit">Alterar link</button>' : ''}` : (dm ? `<button class="btn-sec btn-mapa mapa-edit">${IC.mapa}Adicionar link do mapa</button>` : '')}</div>
        <div class="tabs grandes">${abas.map(x => `<button class="${x === aba ? 'on' : ''}">${x}</button>`).join('')}</div><div class="aba"></div></div>`;
      $$('[data-b]', root).forEach(b => b.onclick = () => this.botao(b.dataset.b, c, agentes));
      const me = $('.mapa-edit', root); if (me) me.onclick = () => this.editarMapa(c);
      $$('.tabs button', root).forEach(b => b.onclick = () => { aba = b.textContent; desenhar(); });
      const box = $('.aba', root);
      if (aba === 'Agentes') {
        const g = document.createElement('div'); g.className = 'camp-cards-ag'; box.appendChild(g);
        if (!agentes.length) g.innerHTML = `<div class="vazio">Nenhum agente na campanha. Use ${dm ? '"Criar Agente da Campanha" ou ' : ''}"Adicionar Agentes".</div>`;
        const ord = agentes.slice().sort((x, y) => (Designar.comCampanha(x) ? 1 : 0) - (Designar.comCampanha(y) ? 1 : 0));
        ord.forEach(a => g.appendChild(Designar.decorar(cardAgente(a, { semFicha: !Designar.podeVer(a, c.owner), menu: (dm || a.owner === DB.user.uid) ? ag => this.menuCamp(ag, c, dm) : null }), a, c, agentes)));
      }
      if (aba === 'Jogadores') {
        const g = document.createElement('div'); g.className = 'camp-cards-ag'; box.appendChild(g);
        const info = (u, salvo) => { const p = perfis[u] || {}; return { nome: p.nome || salvo.nome || 'Jogador', foto: p.foto || salvo.foto || '' }; };
        const mi = info(c.owner, { nome: c.ownerNome || 'Mestre' });
        const jog = [[c.owner, { nome: mi.nome + ' (Mestre)', foto: mi.foto }], ...(c.players || []).map(u => [u, info(u, (c.playersInfo || {})[u] || {})])];
        jog.forEach(([u, p]) => { const d = document.createElement('div'); d.className = 'jog-card';
          const seus = agentes.filter(a => a.owner === u && !Designar.comCampanha(a)).map(a => esc(a.nome || '[Sem nome]'));
          const aguard = agentes.filter(a => Designar.comCampanha(a) && a.designadoPara === u).map(a => esc(a.nome || '[Sem nome]'));
          d.innerHTML = `${UI.avatar(p.foto)}<div style="flex:1;min-width:0"><b>${esc(p.nome)}</b><div style="font-size:11px;color:#aaa">${seus.join(', ') || 'sem agente'}${aguard.length ? `<span class="jog-aguarda"> · designado, aguardando: ${aguard.join(', ')}</span>` : ''}</div></div>${dm && u !== c.owner ? `${Designar.ocupado(agentes, u, c.id) ? '' : '<button class="btn-sec dsg">Designar agente</button>'}<button class="icon-btn rm" title="Remover">${IC.lixo}</button>` : ''}`;
          const ds = $('.dsg', d); if (ds) ds.onclick = () => Designar.escolher(c, agentes, u, p.nome);
          const rb = $('.rm', d); if (rb) rb.onclick = async () => {
            if (!(await UI.confirmar('Remover ' + esc(p.nome) + ' da campanha? Os agentes da campanha que estão com ele voltam para a campanha.', 'Remover', true))) return;
            for (const a of agentes) {
              if (a.owner === u) await (Designar.comJogador(a) ? Designar.recolher(a, true) : DB.update('agents/' + a.id, { campanhaId: '', campanhaNome: '' })).catch(() => {});
              else if (Designar.comCampanha(a) && (a.designadoPara === u || a.pedidoPor === u)) await DB.update('agents/' + a.id, Designar.LIMPO).catch(() => {});
            }
            const pi = Object.assign({}, c.playersInfo); delete pi[u]; await DB.update('campaigns/' + id, { players: c.players.filter(x => x !== u), playersInfo: pi });
          };
          g.appendChild(d); });
      }
      if (aba === 'Combates') {
        const g = document.createElement('div'); g.style.cssText = 'display:flex;gap:20px;flex-wrap:wrap;margin-top:16px'; box.appendChild(g);
        if (!combates.length) g.innerHTML = '<div class="vazio">Nenhum combate criado. Use "Criar Combate".</div>';
        combates.forEach(cb => g.appendChild(Combate.cardCombate(c, cb)));
      }
      if (aba === 'Investigação') {
        // Fichas de investigação liberadas pelo mestre, em cartões lado a lado
        const gi = document.createElement('div'); gi.className = 'invest-grid'; box.appendChild(gi);
        (c.investigacoes || []).filter(i => i.visivel).forEach(i => {
          const d = document.createElement('div'); d.className = 'inv-card';
          d.innerHTML = `<div class="inv-topo"><h3>${esc(i.titulo || 'Sem título')}</h3><small>${dataBR(i.criado)}${(i.anexos || []).length ? ` · ${i.anexos.length} anexo${i.anexos.length > 1 ? 's' : ''}` : ''}</small></div>${i.imagem ? `<img class="inv-img" src="${esc(i.imagem)}" alt="">` : ''}${i.texto ? `<p>${esc(i.texto)}</p>` : ''}<div class="anexos-box"></div>`;
          Anexos.desenhar($('.anexos-box', d), c.id, i, null); gi.appendChild(d);
        });
      }
    };
  },

  // Atualiza o nome/foto salvos na campanha quando a pessoa mudou o próprio perfil no site
  sincronizarNome(c) {
    const u = DB.user; if (!u || !c) return Promise.resolve();
    if (c.owner === u.uid) {
      if (c.ownerNome !== u.nome) return DB.update('campaigns/' + c.id, { ownerNome: u.nome }).catch(() => {});
    } else if ((c.players || []).includes(u.uid)) {
      const atual = (c.playersInfo || {})[u.uid] || {};
      if (atual.nome !== u.nome || (atual.foto || '') !== (u.foto || '')) {
        const pi = Object.assign({}, c.playersInfo || {}); pi[u.uid] = { nome: u.nome, foto: u.foto || '' };
        return DB.update('campaigns/' + c.id, { playersInfo: pi }).catch(() => {});
      }
    }
    return Promise.resolve();
  },
  async sincronizarTodas() { try { const cs = await this.minhas(); await Promise.all(cs.map(c => this.sincronizarNome(c))); } catch (e) {} },

  // Menu (engrenagem) dos cards na aba Agentes da campanha
  menuCamp(ag, c, dm) {
    const compartilhar = { ic: IC.share, txt: 'Compartilhar', fn: () => { navigator.clipboard && navigator.clipboard.writeText(location.href.split('#')[0] + '#/ficha/' + ag.id); UI.toast('Link copiado.'); } };
    if (Designar.comCampanha(ag)) return dm ? [compartilhar, { ic: IC.lixo, txt: 'Apagar agente', cls: 'del', fn: async () => { if (await UI.confirmar(`Apagar <b>${esc(ag.nome || 'este agente')}</b>? Isso não pode ser desfeito.`, 'Apagar', true)) await DB.del('agents/' + ag.id); } }] : [compartilhar];
    if (Designar.comJogador(ag)) {
      if (ag.owner === DB.user.uid) return [compartilhar, { ic: IC.sair, txt: 'Devolver à campanha', cls: 'del', fn: () => Designar.devolver(ag) }];
      if (dm) return [compartilhar, { ic: IC.sair, txt: 'Recolher agente', cls: 'del', fn: () => Designar.recolher(ag) }];
    }
    return [compartilhar, { ic: IC.sair, txt: 'Remover da campanha', cls: 'del', fn: async () => { await DB.update('agents/' + ag.id, { campanhaId: '', campanhaNome: '' }); } }];
  },

  // Link do mapa (Owlbear Rodeo ou outro): o mestre define, todos da mesa veem
  editarMapa(c) {
    const corpo = document.createElement('div');
    corpo.innerHTML = `<p style="font-size:13px;color:#bbb;margin:0 0 10px">Cole o link do mapa da mesa (Owlbear Rodeo, por exemplo). Ele aparece para todos os jogadores na campanha e no ícone de mapa das fichas.</p>
      <input class="mapa-url" type="url" inputmode="url" placeholder="https://www.owlbear.rodeo/room/..." value="${esc(c.mapa || '')}" style="width:100%">`;
    const m = UI.modal({ titulo: 'Link do Mapa', corpo, classe: 'medio', rodape: `${c.mapa ? '<button class="btn-txt rem" style="color:#e55">Remover link</button>' : ''}<button class="btn-txt cancel">Cancelar</button><button class="btn ok">Salvar</button>` });
    const inp = $('.mapa-url', m.el); setTimeout(() => inp.focus(), 50);
    $('.cancel', m.el).onclick = () => m.fechar();
    const rem = $('.rem', m.el); if (rem) rem.onclick = async () => { await DB.update('campaigns/' + c.id, { mapa: '' }); UI.toast('Link do mapa removido.'); m.fechar(); };
    $('.ok', m.el).onclick = async () => {
      const u = linkSeguro(inp.value);
      if (!u) return UI.toast('Cole um link válido (começando com https://).');
      try { await DB.update('campaigns/' + c.id, { mapa: u }); UI.toast('Link do mapa salvo.'); m.fechar(); } catch (e) { UI.toast('Não consegui salvar o link.'); }
    };
  },

  async botao(k, c, agentes) {
    const id = c.id;
    if (k === 'capa') { const im = await UI.escolherImagem(900, 16 / 9); if (im) await DB.update('campaigns/' + id, { capa: im }); }
    if (k === 'editar') location.hash = '#/campanha/' + id + '/editar';
    if (k === 'combate') location.hash = '#/campanha/' + id + '/combate/novo';
    if (k === 'escudo') location.hash = '#/campanha/' + id + '/escudo';
    if (k === 'sair') { if (!(await UI.confirmar('Sair da campanha? Seus agentes saem dela, e os agentes da campanha que estão com você voltam para o mestre.', 'Sair', true))) return;
      const eu = DB.user.uid;
      for (const a of agentes) {
        if (a.owner === eu) await (Designar.comJogador(a) ? Designar.devolver(a, true) : DB.update('agents/' + a.id, { campanhaId: '', campanhaNome: '' })).catch(() => {});
        else if (Designar.comCampanha(a) && a.pedidoPor === eu) await DB.update('agents/' + a.id, { pedidoPor: '', pedidoNome: '' }).catch(() => {});
        else if (Designar.comCampanha(a) && a.designadoPara === eu) await DB.update('agents/' + a.id, { designadoPara: '', designadoNome: '' }).catch(() => {});
      }
      const pi = Object.assign({}, c.playersInfo); delete pi[DB.user.uid];
      await DB.update('campaigns/' + id, { players: (c.players || []).filter(u => u !== DB.user.uid), playersInfo: pi }); location.hash = '#/campanhas'; }
    if (k === 'convite') {
      const link = () => location.href.split('#')[0] + '#/entrar/' + id + '/' + c.inviteCode;
      const corpo = document.createElement('div');
      const des = () => { corpo.innerHTML = `<p style="text-align:center;font-size:11px;word-break:break-all"><a href="${esc(link())}" style="color:#ddd">${esc(link())}</a></p>${DB.modo === 'local' ? '<p style="font-size:11px;color:#c9a4ff">Modo local: o convite só funciona neste navegador. Com o Firebase configurado, qualquer pessoa com o link entra.</p>' : ''}`; };
      des();
      const m = UI.modal({ titulo: 'Link para entrar na Campanha', corpo, classe: 'pequeno', rodape: `${c.owner === DB.user.uid ? '<button class="btn-txt res" style="margin-right:auto">Resetar</button>' : ''}<button class="btn cp" style="width:78px">Copiar</button>` });
      $('.cp', m.el).onclick = () => { navigator.clipboard && navigator.clipboard.writeText(link()); UI.toast('Link copiado.'); };
      const r = $('.res', m.el); if (r) r.onclick = async () => { c.inviteCode = DB.id(); await DB.update('campaigns/' + id, { inviteCode: c.inviteCode }); des(); UI.toast('Novo link gerado; o anterior deixou de funcionar.'); };
    }
    if (k === 'criarag') { try { sessionStorage.setItem('o2-campNova', JSON.stringify({ id, nome: c.nome, daCampanha: true })); } catch (e) {} location.hash = '#/agentes/novo'; }
    if (k === 'addag') {
      const meus = Designar.proprios(await DB.query('agents', [['owner', '==', DB.user.uid]])).filter(a => a.campanhaId !== id && !Designar.comJogador(a));
      const corpo = document.createElement('div');
      corpo.innerHTML = `<div class="criar-nesta"><button class="btn criar-ag">+ Criar ficha nova nesta campanha</button></div>${meus.length ? '' : '<div class="vazio">Todos os seus agentes já estão nesta campanha (ou você ainda não criou nenhum).</div>'}`;
      $('.criar-ag', corpo).onclick = () => { try { sessionStorage.setItem('o2-campNova', JSON.stringify({ id, nome: c.nome })); } catch (e) {} $$('.overlay').forEach(o => o.remove()); location.hash = '#/agentes/novo'; };
      meus.forEach(a => { const d = document.createElement('div'); d.className = 'jog-card'; d.style.marginBottom = '8px';
        d.innerHTML = `${UI.avatar(a.foto)}<div style="flex:1"><b>${esc(a.nome || '[Sem nome]')}</b><div style="font-size:11px;color:#aaa">${esc([a.perfil, a.vocacao].filter(Boolean).join(' · '))}${a.campanhaId ? ' · em ' + esc(a.campanhaNome) : ''}</div></div><button class="btn">Adicionar</button>`;
        $('.btn', d).onclick = async () => { await DB.update('agents/' + a.id, Object.assign({ campanhaId: id, campanhaNome: c.nome }, a.daCampanha ? { daCampanha: false } : {})); d.remove(); UI.toast(a.nome + ' adicionado.'); };
        corpo.appendChild(d); });
      UI.modal({ titulo: 'Adicionar Agentes', corpo, classe: 'medio' });
    }
  },

  // ---------- Escudo do Mestre ----------
  escudo(root, id) {
    let c = null, agentes = [], rolls = [], combates = [], aba = Campanhas._abaEscudo || (Ficha.mobile() ? 'LOG' : 'AGENTES'), mostrarRes = true, publico = true; Campanhas._abaEscudo = null;
    const unC = DB.watchDoc('campaigns/' + id, d => { const antes = c; c = d; if (!antes || !document.activeElement || !root.contains(document.activeElement) || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) desenhar(); });
    const unA = DB.watchQuery('agents', [['campanhaId', '==', id]], l => { agentes = l; if (aba === 'AGENTES' || aba === 'COMBATES') desenharAba(); });
    const unR = DB.watchQuery('campaigns/' + id + '/rolls', [], l => { rolls = l; desenharRes(); });
    const unB = DB.watchQuery('campaigns/' + id + '/combats', [], l => { combates = l; if (aba === 'COMBATES') desenharAba(); });
    App.aoSair = () => { unC(); unA(); unR(); unB(); Combate.sel = null; };
    const dm = () => c && c.owner === DB.user.uid;
    const desenhar = () => {
      if (!c) { root.innerHTML = '<div class="vazio" style="text-align:center">Campanha não encontrada.</div>'; return; }
      if (!dm() && (c.escudoPrivado || !(c.players || []).includes(DB.user.uid))) { root.innerHTML = '<div class="vazio" style="text-align:center">O Escudo do Mestre desta campanha é privado.</div>'; return; }
      const abas = dm() ? ['AGENTES', 'COMBATES', 'INVESTIGAÇÃO', 'RELATÓRIOS', 'DADOS', 'ANOTAÇÕES'] : ['AGENTES', 'COMBATES', 'DADOS'];
      const mob = Ficha.mobile(); if (mob) abas.unshift('LOG'); else if (aba === 'LOG') aba = 'AGENTES';
      const res = mostrarRes && !mob;
      root.innerHTML = `<div class="escudo-wrap"><h2><a href="#/campanha/${id}" style="text-decoration:none">${esc(c.nome)}</a></h2><div class="escudo-grid ${res ? '' : 'sem-res'}">
        ${res ? `<div class="resultados"><div class="rh">Resultados <button class="icon-btn xr">${IC.x}</button></div><div class="res-lista"></div></div>` : ''}
        <div class="escudo-main"><div class="tabs maius">${abas.map(x => `<button class="${x === aba ? 'on' : ''}">${x}</button>`).join('')}${res || mob ? '' : '<button class="mres" style="margin-left:auto">RESULTADOS</button>'}</div><div class="ec"></div></div></div></div>`;
      $$('.tabs button', root).forEach(b => b.onclick = () => { if (b.classList.contains('mres')) { mostrarRes = true; return desenhar(); } aba = b.textContent; desenhar(); });
      const xr = $('.xr', root); if (xr) xr.onclick = () => { mostrarRes = false; desenhar(); };
      desenharRes(); desenharAba();
    };
    const desenharRes = () => {
      const el = $('.res-lista', root); if (!el || !c) return;
      const vis = rolls.filter(r => !r.privado || r.uid === DB.user.uid || dm()).sort((x, y) => x.t - y.t).slice(-60);
      if (vis.length) vis[vis.length - 1].destaque = true;
      el.innerHTML = vis.map(r => Rolagens.card(r)).join(''); el.scrollTop = 1e6;
    };
    const desenharAba = () => {
      const el = $('.ec', root); if (!el || !c) return; el.innerHTML = '';
      if (aba === 'LOG') { el.innerHTML = '<div class="resultados log-mob"><div class="rh">Resultados</div><div class="res-lista"></div></div>'; desenharRes(); return; }
      if (aba === 'AGENTES') {
        if (dm()) { const t = document.createElement('div'); t.style.cssText = 'display:flex;justify-content:flex-end;margin-bottom:12px'; t.innerHTML = '<div class="fld"><label style="font-weight:700">Ocultar agentes para jogadores</label><div class="tg"></div></div>'; $('.tg', t).appendChild(UI.toggle(c.hideAgents, v => DB.update('campaigns/' + id, { hideAgents: v }))); el.appendChild(t); }
        if (!dm() && c.hideAgents) { el.innerHTML = '<div class="vazio">O mestre ocultou os agentes.</div>'; return; }
        const g = document.createElement('div'); g.style.cssText = 'display:flex;flex-wrap:wrap;gap:22px'; el.appendChild(g);
        if (!agentes.length) g.innerHTML = '<div class="vazio">Nenhum agente na campanha.</div>';
        agentes.filter(a => dm() || !Designar.comCampanha(a)).forEach(a => g.appendChild(this.miniAgente(a, dm() || a.owner === DB.user.uid, !Designar.podeVer(a, c.owner))));
      }
      if (aba === 'COMBATES') Combate.abaEscudo(el, c, agentes, combates, dm());
      if (aba === 'INVESTIGAÇÃO') this.notas(el, c, 'investigacoes', 'Fichas de Investigação', true);
      if (aba === 'RELATÓRIOS') this.notas(el, c, 'relatorios', 'Relatórios de missão', false);
      if (aba === 'DADOS') {
        el.innerHTML = `<div style="display:flex;justify-content:flex-end;margin-bottom:24px">${dm() ? '<button class="btn add" style="padding:9px 8px">Adicionar Dados</button>' : ''}</div>
          <div style="display:flex;gap:44px;align-items:flex-end;flex-wrap:wrap"><div class="rolar-row" style="width:376px;margin:0"><input class="sheet-input" placeholder="Rolar dados"><button class="roll-d20">${d20()}</button></div><div class="tg"></div></div><div class="macros" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:24px"></div>`;
        $('.tg', el).appendChild(UI.toggle(!publico, v => publico = !v, ['PUBLICO', 'PRIVADO']));
        const rolar = (expr, nome) => { const r = Dados.expr(expr); if (!r) return UI.toast('Expressão inválida. Use algo como 1d8+1d6.'); Rolagens.publicar(id, { tipo: 'teste', titulo: nome || 'Resultado', det: r.det, expr, total: r.total, autor: dm() ? 'DM' : DB.user.nome, skin: dm() ? { nome: 'Quartzo', cor: '#fff' } : undefined, privado: !publico }); };
        const i = $('input', el); i.onkeydown = e => { if (e.key === 'Enter' && i.value.trim()) rolar(i.value); }; $('.roll-d20', el).onclick = () => { if (i.value.trim()) rolar(i.value); else { UI.toast('Digite os dados no campo, ex.: 2d6+1'); i.focus(); } };
        const mc = $('.macros', el);
        (c.macros || []).forEach((m, k) => { const b = document.createElement('div'); b.style.cssText = 'display:flex;align-items:center;gap:4px;background:#1f1f1f;border:1px solid #333;padding:6px 8px;border-radius:3px';
          b.innerHTML = `<button class="roll-d20">${d20('#5a8ae6')}</button><span style="font-size:13px"><b>${esc(m.nome)}</b> <small style="color:#aaa">${esc(m.expr)}</small></span>${dm() ? `<button class="icon-btn">${IC.x}</button>` : ''}`;
          $('.roll-d20', b).onclick = () => rolar(m.expr, m.nome);
          const x = $('.icon-btn', b); if (x) x.onclick = () => DB.update('campaigns/' + id, { macros: c.macros.filter((_, j) => j !== k) });
          mc.appendChild(b); });
        const ad = $('.add', el); if (ad) ad.onclick = () => {
          const corpo = `<div class="form-grid"><div class="fld"><label>Nome</label><input class="w160 n" placeholder="Ex.: Ataque do cultista"></div><div class="fld"><label>Dados</label><input class="w110 e" placeholder="1d8+1d6"></div></div>`;
          const m = UI.modal({ titulo: 'Adicionar Dados', corpo, classe: 'medio', rodape: '<button class="btn-txt cancel">Cancelar</button><button class="btn ok">Adicionar</button>' });
          $('.cancel', m.el).onclick = () => m.fechar();
          $('.ok', m.el).onclick = () => { const n = $('.n', m.el).value.trim(), e = $('.e', m.el).value.trim(); if (!Dados.expr(e)) return UI.toast('Expressão inválida.'); DB.update('campaigns/' + id, { macros: [...(c.macros || []), { nome: n || e, expr: e }] }); m.fechar(); };
        };
      }
      if (aba === 'ANOTAÇÕES') {
        el.innerHTML = `<div class="anot">${[['geral', 'Geral', 'Informações gerais ao longo da sessão...'], ['futuras', 'Sessões futuras', 'Notas de possíveis eventos futuros...'], ['anteriores', 'Sessões anteriores', 'Eventos importantes que ocorreram...']].map(([k, n, ph]) => `<div class="fld"><label>${n}</label><textarea data-n="${k}" placeholder="${ph}">${esc((c.notas || {})[k])}</textarea></div>`).join('')}</div>`;
        let t; $$('textarea', el).forEach(x => x.oninput = () => { c.notas = c.notas || {}; c.notas[x.dataset.n] = x.value; clearTimeout(t); t = setTimeout(() => DB.update('campaigns/' + id, { notas: c.notas }), 500); });
      }
    };
  },

  miniAgente(a, podeMexer, semFicha) {
    a = Object.assign(novoAgente(), a, { id: a.id });
    const d = document.createElement('div'); d.className = 'mini-ag' + (estadoAgente(a) ? ' est-' + estadoAgente(a) : '');
    const bar = (k, rot, cor) => { const v = a[k] || { a: 0, m: 0 }; return `<div class="mini-bar-lbl">${rot}</div><div class="mini-bar" data-b="${k}" title="${podeMexer ? 'Clique para alterar' : ''}"><div class="fill" style="width:${v.m ? Math.max(0, Math.min(100, v.a / v.m * 100)) : 0}%;background:${cor}"></div><span>${v.a} / ${v.m}</span></div>`; };
    const P = PERFIS[a.perfil] || {}, pa = a.armadura || { a: 0, m: 0 };
    const rec = a.perfil === 'Executor' ? `ÍMPETO <b>${num(a.impeto)}/${impetoMax(a)}</b>` : a.perfil === 'Analista' ? `ANÁLISE <b>${num(a.analise)}/${analiseMax(a)}</b>` : a.perfil === 'Vigilante' ? 'PRONTIDÃO' : '';
    d.innerHTML = `<div class="top">${UI.avatar(a.foto)}<div><b>${esc(a.nome || '[Sem nome]')}</b><small style="color:${P.cor || '#aaa'};font-weight:700">${esc(a.perfil || '')}</small><small>${esc(a.vocacao || '')}</small><small>NÍVEL <b style="display:inline;color:#fff">${num(a.nivel) || 1}</b> · NEX <b style="display:inline;color:#fff">${num(a.nex)}%</b></small></div></div>
      <div class="mini-attrs">${ATRIBUTOS.map(x => `<div>${x.sigla}<b>d${valorAttr(a, x.id)}</b></div>`).join('')}</div>
      ${bar('pv', 'VIDA', 'var(--vida)')}${bar('pd', 'DETERMINAÇÃO', 'var(--det)')}
      <div class="mini-linha"><span>${rec}</span><span>PATAMAR: <b>${patamarDe(a.nivel).nome}</b></span></div>
      <div class="mini-def"><div>ARMADURA<b>${pa.a}/${pa.m}</b></div><div>LESÕES<b>${num(a.lesoes)}</b></div><div>TRAUMAS<b>${num(a.traumas)}</b></div><div class="mini-pav ${num(a.pavor) ? 'on' : ''}" ${podeMexer ? 'data-pav="1" title="Clique para dar ou tirar pavor"' : ''}>PAVOR<b>${num(a.pavor) ? 'd' + num(a.pavor) : '—'}</b></div></div>
      ${semFicha ? '' : '<button class="lnk">Ficha</button>'}`;
    const lk = $('.lnk', d); if (lk) lk.onclick = () => location.hash = '#/ficha/' + a.id;
    const pv = $('[data-pav]', d); if (pv) pv.onclick = e => { e.stopPropagation(); UI.dropdown(pv, ['Sem pavor', 'd4', 'd6', 'd8', 'd10', 'd12'], async v => { try { await DB.update('agents/' + a.id, { pavor: num(String(v).replace('d', '')) }); } catch (er) { UI.toast('Sem permissão para editar esta ficha.'); } }); };
    if (podeMexer) $$('[data-b]', d).forEach(b => b.onclick = async () => {
      const k = b.dataset.b, v = await UI.prompt('Alterar ' + ({ pv: 'Vida', pd: 'Determinação' })[k], a[k].a, `Valor atual (máx. ${a[k].m}). Use -5 ou +3 para somar.`);
      if (v == null || v === '') return; const s = String(v).trim(); const nv = /^[+\-]/.test(s) ? a[k].a + num(s) : num(s);
      try { await DB.update('agents/' + a.id, { [k + '.a']: Math.min(a[k].m, nv) }); } catch (e) { UI.toast('Sem permissão para editar esta ficha.'); }
    });
    return d;
  },

  notas(el, c, campo, titulo, investigacao) {
    const lista = clone(c[campo] || []);
    el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><b style="font-size:13px">${titulo}</b><button class="btn add" style="width:114px;padding:8px">Adicionar</button></div><div class="painel-preto"></div>`;
    const salvar = () => { clearTimeout(this._nt); this._nt = setTimeout(() => DB.update('campaigns/' + c.id, { [campo]: lista }), 500); };
    const p = $('.painel-preto', el);
    const desenhar = () => {
      p.innerHTML = lista.length ? '' : '<div class="vazio" style="text-align:center">Nada por aqui ainda.</div>';
      lista.forEach((n, i) => {
        const d = document.createElement('div'); d.className = 'nota-card';
        d.innerHTML = `<input class="tit" value="${esc(n.titulo)}" placeholder="Título">${n.imagem ? `<img src="${esc(n.imagem)}" style="max-width:100%;max-height:220px;margin-top:8px;display:block">` : ''}<textarea placeholder="${investigacao ? 'Pistas, descrições, documentos encontrados...' : 'O que aconteceu na missão...'}">${esc(n.texto)}</textarea>
          ${investigacao ? '<div class="anexos-box"></div>' : ''}<div class="nl"><span>${dataBR(n.criado)}</span><span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end">${investigacao ? `<span>Visível para jogadores</span><span class="tg"></span><button class="btn-sec im" title="Imagens ou PDFs: até ${Anexos.MAX_POR_FICHA} por ficha, ${Anexos.mb(Anexos.MAX_ARQUIVO)} cada">Anexar (${(n.anexos || []).length}/${Anexos.MAX_POR_FICHA})</button>` : ''}<button class="icon-btn del" title="Excluir">${IC.lixo}</button></span></div>`;
        $('.tit', d).oninput = e => { n.titulo = e.target.value; salvar(); };
        $('textarea', d).oninput = e => { n.texto = e.target.value; salvar(); };
        $('.del', d).onclick = async () => { if (await UI.confirmar('Excluir este registro?' + ((n.anexos || []).length ? ' Os anexos dele também serão apagados.' : ''), 'Excluir', true)) { lista.splice(i, 1); DB.update('campaigns/' + c.id, { [campo]: lista }); desenhar(); for (const a of (n.anexos || [])) await Anexos.apagar(c.id, a); } };
        if (investigacao) {
          $('.tg', d).appendChild(UI.toggle(n.visivel, v => { n.visivel = v; salvar(); Anexos.visibilidade(c.id, n); }, ['NÃO', 'SIM'], 'peq'));
          const gravar = () => { clearTimeout(this._nt); return DB.update('campaigns/' + c.id, { [campo]: lista }); };
          Anexos.desenhar($('.anexos-box', d), c.id, n, async a => { n.anexos = (n.anexos || []).filter(x => x.id !== a.id); await gravar(); desenhar(); Anexos.apagar(c.id, a); });
          $('.im', d).onclick = async () => {
            if ((n.anexos || []).length >= Anexos.MAX_POR_FICHA) return UI.toast(`Cada ficha aceita até ${Anexos.MAX_POR_FICHA} anexos.`);
            const fs = await Anexos.escolher(); if (!fs.length) return;
            const b = $('.im', d); b.disabled = true; b.textContent = 'Enviando…';
            const ok = await Anexos.enviar(c, n, fs); if (ok) { await gravar(); UI.toast(ok + ' anexo(s) adicionados.'); }
            desenhar();
          };
          if (n.imagem) { const im = $('img', d); if (im) { im.title = 'Imagem antiga (clique duas vezes para remover)'; im.ondblclick = async () => { if (await UI.confirmar('Remover esta imagem?', 'Remover', true)) { n.imagem = ''; gravar(); desenhar(); } }; } }
        }
        p.appendChild(d);
      });
    };
    $('.add', el).onclick = () => { lista.unshift({ id: DB.id(), titulo: '', texto: '', criado: Date.now(), visivel: false, imagem: '' }); DB.update('campaigns/' + c.id, { [campo]: lista }); desenhar(); setTimeout(() => { const t = $('.tit', p); t && t.focus(); }, 0); };
    desenhar();
  },
};

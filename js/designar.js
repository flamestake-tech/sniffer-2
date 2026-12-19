// ===== Agentes da campanha: o mestre cria, designa para um jogador ou o jogador pede para assumir =====
// Campos no agente:
//   daCampanha: true      -> foi criado pelo mestre dentro da campanha
//   mestre: uid           -> mestre que criou (enquanto owner == mestre, o agente está "com a campanha")
//   designadoPara/Nome    -> o mestre designou para um jogador, que precisa aceitar
//   pedidoPor/Nome        -> um jogador pediu para assumir, e o mestre precisa aprovar
const Designar = {
  LIMPO: { designadoPara: '', designadoNome: '', pedidoPor: '', pedidoNome: '' },

  // Ainda é da campanha (ninguém assumiu): não aparece nos Agentes pessoais do mestre
  comCampanha: a => !!(a && a.daCampanha && a.owner === a.mestre),
  // Agente da campanha que está com um jogador (pode ser devolvido ou recolhido)
  comJogador: a => !!(a && a.daCampanha && a.campanhaId && a.owner !== a.mestre),
  proprios: l => l.filter(a => !Designar.comCampanha(a)),
  // Um agente da campanha por jogador: já está com um, tem pedido em aberto ou designação aguardando
  ocupado(agentes, uid, campId) {
    return (agentes || []).some(a => a.daCampanha && (!campId || a.campanhaId === campId) && (
      (this.comJogador(a) && a.owner === uid) || (this.comCampanha(a) && (a.pedidoPor === uid || a.designadoPara === uid))));
  },
  // Ficha de agente da campanha: só o mestre, quem está com ela e quem foi designado para ela podem abrir
  podeVer(a, donoCamp) {
    if (!a || !a.daCampanha) return true;
    const eu = DB.user && DB.user.uid; if (!eu) return false;
    return a.owner === eu || a.mestre === eu || donoCamp === eu || a.designadoPara === eu;
  },

  async cabe(uid) {
    const l = await DB.query('agents', [['owner', '==', uid]]);
    return Designar.proprios(l).length < LIMITE_AGENTES;
  },
  _entregar(a, uid, nome) {
    // A chave "mestre pode editar" vai do jeito que o mestre deixou na ficha antes de entregar
    return DB.update('agents/' + a.id, Object.assign({ owner: uid, jogador: nome || '' }, this.LIMPO));
  },
  async _tentar(fn, ok) {
    try { await fn(); if (ok) UI.toast(ok); return true; }
    catch (e) { UI.toast('Não deu certo: ' + (e.message || e)); return false; }
  },

  // ----- jogador -----
  async aceitar(a) {
    if (!(await this.cabe(DB.user.uid))) return UI.toast('Você atingiu o limite de agentes. Apague um para aceitar este.');
    const ok = await this._tentar(() => this._entregar(a, DB.user.uid, DB.user.nome), (a.nome || 'Agente') + ' agora é seu. Ele está na sua aba Agentes.');
    if (ok) { Notif.marcarPor('designado', a.id); this._avisar(a, a.mestre, 'aceitou', `${DB.user.nome || 'O jogador'} aceitou o agente ${a.nome || ''} na campanha ${a.campanhaNome || ''}.`); }
    return ok;
  },
  _avisar(a, para, tipo, texto, link) { Notif.enviar({ para, tipo, texto, link: link || (a.campanhaId ? '#/campanha/' + a.campanhaId : ''), campanhaId: a.campanhaId || '', agenteId: a.id }); },
  async recusar(a) {
    const ok = await this._tentar(() => DB.update('agents/' + a.id, { designadoPara: '', designadoNome: '' }), 'Designação recusada.');
    if (ok) { Notif.marcarPor('designado', a.id); this._avisar(a, a.mestre, 'recusou', `${DB.user.nome || 'O jogador'} recusou o agente ${a.nome || ''} na campanha ${a.campanhaNome || ''}.`); }
    return ok;
  },
  async pedir(a) {
    if (!(await this.cabe(DB.user.uid))) return UI.toast('Você atingiu o limite de agentes. Apague um para assumir este.');
    const ok = await this._tentar(() => DB.update('agents/' + a.id, { pedidoPor: DB.user.uid, pedidoNome: DB.user.nome || 'Jogador' }), 'Pedido enviado. O mestre precisa aprovar.');
    if (ok) this._avisar(a, a.mestre, 'pedido', `${DB.user.nome || 'Um jogador'} quer assumir o agente ${a.nome || ''} na campanha ${a.campanhaNome || ''}. Aprove ou recuse na aba Agentes da campanha.`);
    return ok;
  },
  cancelarPedido(a) { return this._tentar(() => DB.update('agents/' + a.id, { pedidoPor: '', pedidoNome: '' }), 'Pedido cancelado.'); },
  async devolver(a, semPerguntar) {
    if (!semPerguntar && !(await UI.confirmar(`Devolver <b>${esc(a.nome || 'este agente')}</b> para a campanha? Ele sai da sua aba Agentes e volta para o mestre.`, 'Devolver', true))) return;
    return this._tentar(() => DB.update('agents/' + a.id, Object.assign({ owner: a.mestre, jogador: '' }, this.LIMPO)), semPerguntar ? '' : 'Agente devolvido para a campanha.');
  },

  // ----- mestre -----
  async designar(a, uid, nome) {
    const ok = await this._tentar(() => DB.update('agents/' + a.id, { designadoPara: uid, designadoNome: nome || 'Jogador', pedidoPor: '', pedidoNome: '' }), `${a.nome || 'Agente'} designado. ${nome || 'O jogador'} precisa aceitar.`);
    if (ok) this._avisar(a, uid, 'designado', `O mestre da campanha ${a.campanhaNome || ''} designou o agente ${a.nome || ''} para você. Aceite ou recuse na sua aba Agentes.`, '#/agentes');
    return ok;
  },
  cancelarDesignacao(a) { return this._tentar(() => DB.update('agents/' + a.id, { designadoPara: '', designadoNome: '' }), 'Designação cancelada.'); },
  async aprovar(a) {
    if (!(await this.cabe(a.pedidoPor))) return UI.toast((a.pedidoNome || 'O jogador') + ' está no limite de agentes.');
    const para = a.pedidoPor;
    const ok = await this._tentar(() => this._entregar(a, a.pedidoPor, a.pedidoNome), `${a.nome || 'Agente'} agora é de ${a.pedidoNome || 'o jogador'}.`);
    if (ok) { Notif.marcarPor('pedido', a.id); this._avisar(a, para, 'aprovado', `O mestre aprovou: o agente ${a.nome || ''} agora é seu (campanha ${a.campanhaNome || ''}).`, '#/agentes'); }
    return ok;
  },
  async negar(a) {
    const para = a.pedidoPor;
    const ok = await this._tentar(() => DB.update('agents/' + a.id, { pedidoPor: '', pedidoNome: '' }), 'Pedido recusado.');
    if (ok) { Notif.marcarPor('pedido', a.id); this._avisar(a, para, 'negado', `O mestre recusou seu pedido para assumir o agente ${a.nome || ''} (campanha ${a.campanhaNome || ''}).`); }
    return ok;
  },
  async recolher(a, semPerguntar) {
    if (!semPerguntar && !(await UI.confirmar(`Recolher <b>${esc(a.nome || 'este agente')}</b>? Ele sai da aba Agentes de ${esc(a.jogador || 'quem está com ele')} e volta para a campanha.`, 'Recolher', true))) return;
    return this._tentar(() => DB.update('agents/' + a.id, Object.assign({ owner: DB.user.uid, jogador: '' }, this.LIMPO)), semPerguntar ? '' : 'Agente recolhido para a campanha.');
  },

  // Faixa de situação dentro do card do agente, na página da campanha
  decorar(card, a, c, agentes) {
    if (!a.daCampanha) return card;
    const eu = DB.user.uid, dm = c.owner === eu, info = $('.ca-info', card), acoes = $('.ca-acoes', card);
    const d = document.createElement('div'); d.className = 'ca-posse';
    let txt = '', bts = [];
    if (this.comCampanha(a)) {
      if (dm) {
        if (a.pedidoPor) { txt = `<b>${esc(a.pedidoNome || 'Jogador')}</b> quer assumir`; bts = [['Aprovar', 'btn', () => this.aprovar(a)], ['Recusar', 'btn-sec', () => this.negar(a)]]; }
        else if (a.designadoPara) { txt = `Designado para <b>${esc(a.designadoNome || 'jogador')}</b> · aguardando`; bts = [['Cancelar', 'btn-sec', () => this.cancelarDesignacao(a)]]; }
        else txt = 'Disponível · sem jogador';
      } else {
        if (a.designadoPara === eu) { txt = 'O mestre designou este agente para você'; bts = [['Aceitar', 'btn', () => this.aceitar(a)], ['Recusar', 'btn-sec', () => this.recusar(a)]]; }
        else if (a.pedidoPor === eu) { txt = 'Pedido enviado · aguardando o mestre'; bts = [['Cancelar', 'btn-sec', () => this.cancelarPedido(a)]]; }
        else if (a.pedidoPor || a.designadoPara) txt = 'Reservado';
        else if (agentes && this.ocupado(agentes, eu, c.id)) txt = 'Disponível · você já tem um agente nesta campanha';
        else { txt = 'Disponível'; bts = [['Assumir agente', 'btn', () => this.pedir(a)]]; }
      }
    } else txt = `Agente da campanha · com <b>${esc(a.jogador || 'jogador')}</b>`;
    d.innerHTML = `<span>${txt}</span>`;
    if (bts.length) { const b = document.createElement('div'); b.className = 'ca-posse-bts'; bts.forEach(([n, cl, fn]) => { const x = document.createElement('button'); x.className = cl; x.textContent = n; x.onclick = async e => { e.stopPropagation(); x.disabled = true; await fn(); x.disabled = false; }; b.appendChild(x); }); d.appendChild(b); }
    card.classList.add('ca-dacamp');
    info.insertBefore(d, acoes);
    return card;
  },

  // Modal do mestre: escolher qual agente da campanha designar para o jogador
  escolher(c, agentes, uid, nome) {
    const livres = agentes.filter(a => this.comCampanha(a) && !a.designadoPara && !a.pedidoPor);
    const corpo = document.createElement('div');
    corpo.innerHTML = `<p style="font-size:13px;color:#bbb;margin:0 0 12px;line-height:1.5">Escolha o agente para <b>${esc(nome)}</b>. Ele recebe um aviso e precisa aceitar; aí a ficha passa para a aba Agentes dele.</p>${livres.length ? '' : '<div class="vazio">Nenhum agente da campanha disponível. Use “Criar Agente da Campanha” para fazer um.</div>'}`;
    const m = UI.modal({ titulo: 'Designar agente', corpo, classe: 'medio' });
    livres.forEach(a => {
      const d = document.createElement('div'); d.className = 'jog-card'; d.style.marginBottom = '8px';
      d.innerHTML = `${UI.avatar(a.foto)}<div style="flex:1"><b>${esc(a.nome || '[Sem nome]')}</b><div style="font-size:11px;color:#aaa">${esc([a.perfil, a.vocacao].filter(Boolean).join(' · ') || 'ficha em branco')}</div></div><button class="btn">Designar</button>`;
      $('.btn', d).onclick = async () => { if (await this.designar(a, uid, nome)) m.fechar(); };
      corpo.appendChild(d);
    });
  },
};

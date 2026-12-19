// ===== Notificações =====
// Documento em o2_notificacoes: { para, de, deNome, tipo, texto, link, campanhaId, agenteId, lida, criado }
// Mostradas no menu do avatar, com bolinha vermelha quando há não lidas.
const Notif = {
  lista: [], _un: null, _uid: '',

  // Começa a escutar as notificações de quem está logado (chamado a cada rota; só liga uma vez por usuário)
  iniciar() {
    const u = DB.user; if (!u) { this.parar(); return; }
    if (this._uid === u.uid && this._un) return;
    this.parar(); this._uid = u.uid;
    try {
      this._un = DB.watchQuery('notificacoes', [['para', '==', u.uid]], l => {
        if (!Array.isArray(l)) return;
        this.lista = l.sort((x, y) => (y.criado || 0) - (x.criado || 0));
        this.pintarBadge();
        if (this._painel && this._painel.isConnected) this._desenharPainel();
      });
    } catch (e) { this._un = null; }
  },
  parar() { try { this._un && this._un(); } catch (e) {} this._un = null; this._uid = ''; this.lista = []; this.pintarBadge(); },
  naoLidas() { return this.lista.filter(n => !n.lida).length; },

  pintarBadge() {
    const n = this.naoLidas(), txt = n > 9 ? '9+' : String(n);
    $$('.user-btn, .hamb, .gv-user').forEach(b => {
      let d = $('.notif-dot', b);
      if (!n) { if (d) d.remove(); return; }
      if (!d) { d = document.createElement('span'); d.className = 'notif-dot'; b.appendChild(d); }
      d.textContent = txt;
    });
    $$('.um-notif-n').forEach(s => { s.textContent = n ? txt : ''; s.hidden = !n; });
  },

  // Envia uma notificação (falha em silêncio: nunca atrapalha a ação principal)
  async enviar({ para, tipo, texto, link = '', campanhaId = '', agenteId = '' }) {
    const u = DB.user; if (!u || !para || para === u.uid) return;
    try { await DB.add('notificacoes', { para, de: u.uid, deNome: u.nome || 'Alguém', deFoto: u.foto || '', tipo, texto, link, campanhaId, agenteId, lida: false, criado: Date.now() }); }
    catch (e) { console.warn('Notificação não enviada', e); }
  },
  async marcarLida(n) { if (n.lida) return; n.lida = true; try { await DB.update('notificacoes/' + n.id, { lida: true }); } catch (e) {} },
  // Ao resolver uma pendência por outro caminho, marca como lida a notificação ligada a ela
  marcarPor(tipo, agenteId) { this.lista.filter(n => !n.lida && n.tipo === tipo && n.agenteId === agenteId).forEach(n => this.marcarLida(n)); },

  ICONE: { entrou: '👋', designado: '🎯', pedido: '✋', aceitou: '✅', recusou: '↩️', aprovado: '✅', negado: '↩️', devolvido: '↩️', recolhido: '↩️' },
  quando(t) {
    const s = Math.max(0, (Date.now() - (t || 0)) / 1000);
    if (s < 60) return 'agora'; if (s < 3600) return Math.floor(s / 60) + ' min'; if (s < 86400) return Math.floor(s / 3600) + ' h';
    const d = Math.floor(s / 86400); return d === 1 ? 'ontem' : d + ' dias';
  },

  // Painel lateral (direita): notificações empilhadas e, embaixo, Ver Perfil e Desconectar
  abrir() {
    if (this._painel && this._painel.isConnected) return this.fechar();
    const p = document.createElement('aside'); p.className = 'notif-lateral'; p.setAttribute('aria-label', 'Notificações');
    const u = DB.user || {};
    p.innerHTML = `<div class="nl-topo"><div class="nl-user">${u.foto ? `<img src="${esc(u.foto)}">` : `<span class="avatar-vazio">${esc((u.nome || '?')[0])}</span>`}<b>${esc(u.nome || '')}</b></div><button class="icon-btn nl-x" aria-label="Fechar">${IC.x}</button></div>
      <div class="nl-cab"><h3>Notificações</h3><button class="btn-txt todas">Marcar todas como lidas</button></div>
      <div class="notif-lista"></div>
      <div class="nl-rodape"><button class="btn-txt limpar">Apagar as lidas</button>
        <div class="nl-menu"><button data-m="perfil"><span class="um-ic">${IC.perfil}</span>Ver Perfil</button><button data-m="sair"><span class="um-ic">${IC.sairp}</span>Desconectar</button></div></div>`;
    document.body.appendChild(p); this._painel = p;
    requestAnimationFrame(() => p.classList.add('on'));
    $('.nl-x', p).onclick = () => this.fechar();
    $('[data-m="perfil"]', p).onclick = () => { this.fechar(); location.hash = '#/perfil'; };
    $('[data-m="sair"]', p).onclick = () => { this.fechar(); DB.logout().then(() => location.hash = '#/home'); };
    $('.todas', p).onclick = () => { this.lista.filter(n => !n.lida).forEach(n => this.marcarLida(n)); this.pintarBadge(); this._desenharPainel(); };
    $('.limpar', p).onclick = async () => { const lidas = this.lista.filter(n => n.lida); this.lista = this.lista.filter(n => !n.lida); this._desenharPainel(); await Promise.all(lidas.map(n => DB.del('notificacoes/' + n.id).catch(() => {}))); };
    this._esc = e => { if (e.key === 'Escape') this.fechar(); };
    this._fora = e => { if (!p.contains(e.target) && !e.target.closest('.user-btn, .gv-user')) this.fechar(); };
    document.addEventListener('keydown', this._esc);
    setTimeout(() => document.addEventListener('mousedown', this._fora), 0);
    this._desenharPainel();
  },
  fechar() {
    const p = this._painel; this._painel = null;
    document.removeEventListener('keydown', this._esc); document.removeEventListener('mousedown', this._fora);
    if (p) { p.classList.remove('on'); setTimeout(() => p.remove(), 180); }
  },
  _desenharPainel() {
    const c = this._painel; if (!c) return;
    const l = this.lista.slice(0, 60), box = $('.notif-lista', c);
    $('.todas', c).disabled = !this.naoLidas();
    $('.limpar', c).disabled = !l.some(n => n.lida);
    box.innerHTML = l.length ? '' : '<div class="nl-vazio">Você não tem notificações.</div>';
    l.forEach(n => {
      const d = document.createElement('div'); d.className = 'notif-item' + (n.lida ? '' : ' nova'); d.tabIndex = 0;
      d.innerHTML = `<span class="ni-ic">${this.ICONE[n.tipo] || '🔔'}</span><span class="ni-txt"><span>${esc(n.texto || '')}</span><small>${this.quando(n.criado)}${n.link ? ' · clique para abrir' : ''}</small></span>${n.lida ? '' : '<button class="ni-ler" title="Marcar como lida" aria-label="Marcar como lida">✓</button>'}`;
      const ir = () => { this.marcarLida(n); this.pintarBadge(); if (n.link) { this.fechar(); location.hash = n.link; } else this._desenharPainel(); };
      d.onclick = ir; d.onkeydown = e => { if (e.key === 'Enter') ir(); };
      const lr = $('.ni-ler', d); if (lr) lr.onclick = e => { e.stopPropagation(); this.marcarLida(n); this.pintarBadge(); this._desenharPainel(); };
      box.appendChild(d);
    });
  },
};

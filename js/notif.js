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

  abrir() {
    const corpo = document.createElement('div'); corpo.className = 'notif-painel'; this._painel = corpo;
    this._modal = UI.modal({ titulo: 'Notificações', corpo, classe: 'medio', aoFechar: () => { this._painel = null; } });
    this._desenharPainel();
  },
  _desenharPainel() {
    const c = this._painel; if (!c) return;
    const l = this.lista.slice(0, 60);
    c.innerHTML = `${l.length ? `<div class="notif-acoes"><button class="btn-txt todas" ${this.naoLidas() ? '' : 'disabled'}>Marcar todas como lidas</button><button class="btn-txt limpar" ${l.some(n => n.lida) ? '' : 'disabled'}>Apagar as lidas</button></div>` : ''}<div class="notif-lista">${l.length ? '' : '<div class="vazio" style="text-align:center">Você não tem notificações.</div>'}</div>`;
    const box = $('.notif-lista', c);
    l.forEach(n => {
      const d = document.createElement('button'); d.className = 'notif-item' + (n.lida ? '' : ' nova');
      d.innerHTML = `<span class="ni-ic">${this.ICONE[n.tipo] || '🔔'}</span><span class="ni-txt"><span>${esc(n.texto || '')}</span><small>${this.quando(n.criado)}${n.link ? ' · toque para abrir' : ''}</small></span>${n.lida ? '' : '<span class="ni-dot"></span>'}`;
      d.onclick = () => { this.marcarLida(n); if (n.link) { this._modal && this._modal.fechar(); location.hash = n.link; } else this._desenharPainel(); };
      box.appendChild(d);
    });
    const t = $('.todas', c); if (t) t.onclick = () => { this.lista.filter(n => !n.lida).forEach(n => this.marcarLida(n)); this.pintarBadge(); this._desenharPainel(); };
    const lp = $('.limpar', c); if (lp) lp.onclick = async () => { const lidas = this.lista.filter(n => n.lida); this.lista = this.lista.filter(n => !n.lida); this._desenharPainel(); await Promise.all(lidas.map(n => DB.del('notificacoes/' + n.id).catch(() => {}))); };
  },
};

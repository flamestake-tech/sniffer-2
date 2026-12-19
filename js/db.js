// ===== Camada de dados: Firebase (Auth Google + Firestore) ou modo local (navegador) =====
// Coleções do Sniff3r 2 ficam separadas das do Sniff3r (Ordem 1) no mesmo projeto Firebase.
// O perfil (users) é compartilhado: mesmo login, mesmo nome e foto.
const COLECOES_O2 = ['agents', 'campaigns', 'homebrew', 'textos', 'notificacoes'];
const caminhoO2 = p => { const s = String(p || ''); const i = s.indexOf('/'), c = i < 0 ? s : s.slice(0, i); return COLECOES_O2.includes(c) ? 'o2_' + s : s; };
// O Firestore não aceita lista dentro de lista (ex.: perícias das ameaças [['Luta', 8], ...]).
// Na gravação, cada lista interna vira { __arr: [...] }; na leitura, volta a ser lista.
const _codArr = v => Array.isArray(v) ? v.map(x => Array.isArray(x) ? { __arr: _codArr(x) } : _codArr(x))
  : (v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, _codArr(x)])) : v);
const _decArr = v => Array.isArray(v) ? v.map(_decArr)
  : (v && typeof v === 'object' && v.constructor === Object ? (Array.isArray(v.__arr) && Object.keys(v).length === 1 ? _decArr(v.__arr) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, _decArr(x)]))) : v);
const DB = {
  modo: 'local', user: null, fs: null, _watchers: new Set(), _ready: null,

  async init() {
    const cfg = window.FIREBASE_CONFIG;
    // O site publicado carrega o Firebase pelo index.html; a prévia de arquivo único não.
    // No site publicado, nunca entra sem o login do Google (sem modo local).
    const exigeGoogle = !!document.querySelector('script[src*="firebase-app"]');
    const configOk = !!(cfg && cfg.apiKey && !String(cfg.apiKey).startsWith('COLE'));
    const temFirebase = typeof firebase !== 'undefined' && configOk;
    if (temFirebase) {
      try {
        firebase.initializeApp(cfg);
        this.fs = firebase.firestore();
        // App instalado no iPhone (tela de início): a conexão em tempo real do Firestore às vezes trava lá;
        // o modo "long polling" é mais lento de abrir, mas funciona sempre.
        const appIos = window.navigator.standalone === true || (/iP(hone|ad|od)/.test(navigator.userAgent) && matchMedia('(display-mode: standalone)').matches);
        if (appIos) { try { this.fs.settings({ experimentalForceLongPolling: true, merge: true }); } catch (e) { console.warn('settings', e); } }
        // Guarda os dados no aparelho: as listas abrem na hora com o que já foi baixado e depois sincronizam
        // Sem "synchronizeTabs": com várias abas abertas, uma aba parada em segundo plano podia segurar
        // as gravações das outras (ex.: entrar na campanha pelo link ficava carregando para sempre).
        // Agora só a primeira aba usa o cache do aparelho; as outras falam direto com o servidor.
        try { this.fs.enablePersistence().catch(() => {}); } catch (e) {}
        this.modo = 'firebase';
        await new Promise(res => firebase.auth().onAuthStateChanged(async u => {
          this.user = u ? { uid: u.uid, nome: u.displayName || 'Agente', foto: u.photoURL || '' } : null;
          if (this.user) {
            let d = null; try { d = await this.get('users/' + u.uid); if (d) { if (d.nome) this.user.nome = d.nome; if (d.foto) this.user.foto = d.foto; if (d.patente) this.user.patente = d.patente; } } catch (e) {}
            // Só grava o perfil se mudou (antes regravava a cada login)
            if (!d || d.nome !== this.user.nome || (d.foto || '') !== this.user.foto) this.set('users/' + u.uid, { nome: this.user.nome, foto: this.user.foto }, true).catch(() => {});
          }
          res(); if (typeof App !== 'undefined' && App.iniciado) App.rota();
        }));
        return;
      } catch (e) { console.warn('Firebase falhou', e); this.erroLogin = 'falhou'; }
    }
    if (exigeGoogle) {
      this.modo = 'indisponivel'; this.user = null;
      if (!this.erroLogin) this.erroLogin = !configOk ? 'config' : 'sdk';
      return;
    }
    this.modo = 'local';
    // Começa deslogado: só entra depois de clicar em "Entrar com Google".
    // A sessão fica lembrada enquanto não clicar em Deslogar.
    let logado = false; try { logado = localStorage.getItem('sniff3r2-sessao') === '1'; } catch (e) {}
    if (logado) {
      let u = null; try { u = JSON.parse(localStorage.getItem('sniff3r2-user')); } catch (e) {}
      if (!u) { u = { uid: 'local-' + Math.random().toString(36).slice(2, 10), nome: 'Mestre', foto: '' }; this._salvarUser(u); }
      this.user = u;
    }
    window.addEventListener('storage', e => { if (e.key === 'sniff3r2-db') { this._cache = null; this._notify(); } });
  },
  _salvarUser(u) { try { localStorage.setItem('sniff3r2-user', JSON.stringify(u)); } catch (e) {} },
  trocarUsuarioLocal(nome) {
    const u = { uid: 'local-' + Math.random().toString(36).slice(2, 10), nome, foto: '' };
    this.user = u; this._salvarUser(u); return u;
  },

  _erroLogin(code) {
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
    const msgs = {
      'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere os pop-ups deste site e tente de novo.',
      'auth/unauthorized-domain': 'Este domínio não está autorizado no Firebase. Adicione ' + location.hostname + ' em Authentication > Configurações > Domínios autorizados.',
      'auth/operation-not-allowed': 'O login com Google não está ativado no Firebase (Authentication > Método de login > Google).',
      'auth/configuration-not-found': 'O Authentication ainda não foi ativado neste projeto do Firebase.',
      'auth/invalid-api-key': 'A apiKey do firebase-config.js está inválida.',
      'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'A apiKey do firebase-config.js está inválida.',
      'auth/network-request-failed': 'Falha de rede ao falar com o Google. Verifique a conexão.',
    };
    const msg = (msgs[code] || 'Não foi possível entrar.') + ' (' + code + ')';
    try {
      const b = document.querySelector('.g-btn');
      if (b) { let el = document.querySelector('.login-erro'); if (!el) { el = document.createElement('p'); el.className = 'login-erro'; el.style.cssText = 'color:#ff7a90;font-size:13px;margin-top:14px;max-width:340px;word-break:break-word'; b.insertAdjacentElement('afterend', el); } el.textContent = msg; }
    } catch (_) {}
    if (typeof UI !== 'undefined' && UI.toast) UI.toast(msg);
  },
  async login() {
    if (this.modo === 'indisponivel') return;
    if (this.modo === 'firebase') {
      // Login direto com o Google (Google Identity Services) e depois entra no Firebase com a credencial.
      // Evita a página firebaseapp.com/__/auth/handler, que quebra no iPhone ("missing initial state").
      const gis = window.GOOGLE_CLIENT_ID && window.google && google.accounts && google.accounts.oauth2;
      if (gis) {
        return new Promise(res => {
          const tc = google.accounts.oauth2.initTokenClient({
            client_id: window.GOOGLE_CLIENT_ID, scope: 'openid email profile', prompt: 'select_account',
            callback: async r => {
              if (!r || r.error) { if (r && r.error !== 'access_denied') this._erroLogin('gis/' + r.error); return res(); }
              try { await firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(null, r.access_token)); }
              catch (e) { console.warn('Login falhou', e); this._erroLogin((e && e.code) || 'desconhecido'); }
              res();
            },
            error_callback: e => { const t = e && e.type; if (t !== 'popup_closed') this._erroLogin(t === 'popup_failed_to_open' ? 'auth/popup-blocked' : 'gis/' + (t || 'erro')); res(); },
          });
          tc.requestAccessToken();
        });
      }
      const p = new firebase.auth.GoogleAuthProvider();
      p.setCustomParameters({ prompt: 'select_account' });
      try { await firebase.auth().signInWithPopup(p); }
      catch (e) {
        console.warn('Login falhou', e); this._erroLogin((e && e.code) || 'desconhecido');
      }
      return;
    }
    // Modo local (prévia): restaura ou cria o usuário deste navegador
    let u = null; try { u = JSON.parse(localStorage.getItem('sniff3r2-user')); } catch (e) {}
    if (!u) u = { uid: 'local-' + Math.random().toString(36).slice(2, 10), nome: 'Mestre', foto: '' };
    this.user = u; this._salvarUser(u);
    try { localStorage.setItem('sniff3r2-sessao', '1'); } catch (e) {}
    if (typeof App !== 'undefined') App.rota();
  },
  async logout() {
    if (this.modo === 'firebase') { await firebase.auth().signOut(); return; }
    this.user = null;
    try { localStorage.removeItem('sniff3r2-sessao'); } catch (e) {}
    if (typeof App !== 'undefined') App.rota();
  },
  async atualizarPerfil(dados) {
    if (!this.user) return;
    Object.assign(this.user, dados);
    if (this.modo === 'local') this._salvarUser(this.user);
    try { await this.set('users/' + this.user.uid, dados, true); } catch (e) {}
  },

  id() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); },

  // ---------- modo local ----------
  _cache: null,
  _all() {
    if (!this._cache) { try { this._cache = JSON.parse(localStorage.getItem('sniff3r2-db')) || {}; } catch (e) { this._cache = {}; } }
    return this._cache;
  },
  _persist() { try { localStorage.setItem('sniff3r2-db', JSON.stringify(this._cache)); } catch (e) { UI && UI.toast('Sem espaço no navegador para salvar. Use imagens menores.'); } this._notify(); },
  _notify() { clearTimeout(this._nt); this._nt = setTimeout(() => this._watchers.forEach(w => w()), 0); },
  _match(doc, where) {
    return (where || []).every(([f, op, v]) => {
      const x = f.split('.').reduce((o, k) => (o == null ? o : o[k]), doc);
      if (op === '==') return x === v;
      if (op === '!=') return x !== v;
      if (op === 'array-contains') return Array.isArray(x) && x.includes(v);
      if (op === 'in') return v.includes(x);
      return true;
    });
  },
  _localQuery(col, where) {
    const all = this._all(), pre = col + '/', n = col.split('/').length + 1, out = [];
    for (const k in all) if (k.startsWith(pre) && k.split('/').length === n && this._match(all[k], where)) out.push(Object.assign({ id: k.split('/').pop() }, all[k]));
    return out;
  },

  // ---------- API ----------
  async get(path) {
    path = caminhoO2(path);
    if (this.modo === 'local') { const d = this._all()[path]; return d ? Object.assign({ id: path.split('/').pop() }, JSON.parse(JSON.stringify(d))) : null; }
    // Se o servidor demorar, usa o que já está salvo no aparelho e, por fim, uma leitura em tempo real
    const ref = this.fs.doc(path), prazo = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r({ code: 'sem-resposta' }), ms))]);
    let s;
    try { s = await prazo(ref.get(), 8000); }
    catch (e) {
      if (!e || (e.code !== 'sem-resposta' && e.code !== 'unavailable')) throw e;
      try { s = await ref.get({ source: 'cache' }); }
      catch (e2) { s = await prazo(new Promise((res, rej) => { const un = ref.onSnapshot(x => { un(); res(x); }, rej); }), 12000); }
    }
    return s.exists ? Object.assign({ id: s.id }, _decArr(s.data())) : null;
  },
  async set(path, data, merge) {
    path = caminhoO2(path);
    data = JSON.parse(JSON.stringify(data)); delete data.id;
    if (this.modo === 'local') { const all = this._all(); all[path] = merge ? Object.assign({}, all[path] || {}, data) : data; this._persist(); return; }
    await this.fs.doc(path).set(_codArr(data), merge ? { merge: true } : {});
  },
  async update(path, patch) {
    path = caminhoO2(path);
    patch = JSON.parse(JSON.stringify(patch)); delete patch.id;
    if (this.modo === 'local') {
      const all = this._all(), d = all[path]; if (!d) return;
      for (const k in patch) { const ks = k.split('.'); let o = d; ks.slice(0, -1).forEach(p => { o[p] = o[p] || {}; o = o[p]; }); o[ks[ks.length - 1]] = patch[k]; }
      this._persist(); return;
    }
    await this.fs.doc(path).update(_codArr(patch));
  },
  async add(col, data) { const id = this.id(); await this.set(col + '/' + id, data); return id; },  // set() já aplica o prefixo
  async del(path) {
    path = caminhoO2(path);
    if (this.modo === 'local') { const all = this._all(); Object.keys(all).forEach(k => { if (k === path || k.startsWith(path + '/')) delete all[k]; }); this._persist(); return; }
    await this.fs.doc(path).delete();
  },
  async query(col, where) {
    col = caminhoO2(col);
    if (this.modo === 'local') return this._localQuery(col, where);
    let q = this.fs.collection(col); (where || []).forEach(w => { q = q.where(w[0], w[1], w[2]); });
    const s = await q.get(); return s.docs.map(d => Object.assign({ id: d.id }, _decArr(d.data())));
  },
  // comPendentes: também entrega a versão com escritas ainda não confirmadas pelo servidor.
  // Sem isso, um documento que acabou de receber uma escrita (ex.: o perfil, gravado a cada login)
  // podia nunca chegar, porque o Firestore não avisa de novo quando a escrita é só confirmada.
  watchDoc(path, cb, comPendentes) {
    path = caminhoO2(path);
    if (this.modo === 'local') { let vivo = true; const f = () => this.get(path).then(d => vivo && cb(d)); this._watchers.add(f); f(); return () => { vivo = false; this._watchers.delete(f); }; }
    // includeMetadataChanges: sem isso, a confirmação do servidor de uma gravação feita aqui não avisava de novo
    // e a tela ficava com o dado velho (ex.: iniciar/encerrar combate no Escudo).
    return this.fs.doc(path).onSnapshot({ includeMetadataChanges: !comPendentes }, s => { if (comPendentes || !s.metadata.hasPendingWrites) cb(s.exists ? Object.assign({ id: s.id }, _decArr(s.data())) : null); }, e => console.warn('Leitura bloqueada:', path, e && e.code));
  },
  watchQuery(col, where, cb) {
    col = caminhoO2(col);
    if (this.modo === 'local') { let vivo = true; const f = () => vivo && cb(this._localQuery(col, where)); this._watchers.add(f); Promise.resolve().then(f); return () => { vivo = false; this._watchers.delete(f); }; }
    let q = this.fs.collection(col); (where || []).forEach(w => { q = q.where(w[0], w[1], w[2]); });
    return q.onSnapshot(s => cb(s.docs.map(d => Object.assign({ id: d.id }, _decArr(d.data())))), e => console.warn('Leitura bloqueada:', col, e && e.code));
  },

  // Fichas que ficaram no modo local deste navegador (antes de ligar o Firebase)
  _locaisBrutos() { let d = {}; try { d = JSON.parse(localStorage.getItem('sniff3r2-db')) || {}; } catch (e) {} return d; },
  _migrados() { try { return JSON.parse(localStorage.getItem('sniff3r2-migrados')) || []; } catch (e) { return []; } },
  locaisPendentes() {
    const d = this._locaisBrutos(), feitos = this._migrados();
    return Object.keys(d).filter(k => /^o2_(agents|homebrew)\/[^/]+$/.test(k) && !feitos.includes(k));
  },
  async enviarLocais() {
    const d = this._locaisBrutos(), feitos = this._migrados(); let n = 0;
    for (const k of this.locaisPendentes()) {
      const [col, id] = k.split('/'), doc = JSON.parse(JSON.stringify(d[k]));
      doc.owner = this.user.uid;
      if (col === 'o2_agents') { doc.campanhaId = ''; doc.campanhaNome = ''; }
      await this.fs.doc(k).set(doc);
      feitos.push(k); if (col === 'o2_agents') n++;
      try { localStorage.setItem('sniff3r2-migrados', JSON.stringify(feitos)); } catch (e) {}
    }
    return n;
  },

  // Exportar / importar (modo local)
  exportar() { return JSON.stringify({ user: this.user, db: this._all() }); },
  importar(txt) { const o = JSON.parse(txt); this._cache = o.db || {}; this._persist(); },
};

// Comprime imagem para data URL (guardada direto no documento)
function comprimirImagem(file, max = 320, q = 0.82) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', q));
      };
      img.onerror = rej; img.src = r.result;
    };
    r.onerror = rej; r.readAsDataURL(file);
  });
}

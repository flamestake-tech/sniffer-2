// ===== Aplicativo: cabeçalho e rotas =====
const SITE_NOME = window.SITE_NOME_O2 || 'Sniff3r 2';
const App = {
  iniciado: false, rotaAtual: '', aoSair: null,
  async init() {
    // Ficha destacada (janela flutuante / pop-up): sem cabeçalho, só a ficha
    if (/[?&]pip=1/.test(location.search)) document.documentElement.classList.add('modo-pip');
    await DB.init();
    window.addEventListener('hashchange', () => this.rota());
    document.addEventListener('click', () => $$('.dd-menu').forEach(m => m.remove()));
    this.iniciado = true; this.rota();
  },
  header(ativo) {
    const nav = [['home', 'Início'], ['agentes', 'Agentes'], ['campanhas', 'Campanhas'], ['ameacas', 'Ameaças'], ['homebrew', 'Homebrew'], ['mecanicas', 'Mecânicas']];
    const u = DB.user;
    return `<button class="hamb" aria-label="Menu">${IC.menu}</button>${u ? '' : '<button class="entrar-btn entrar-mob">Fazer login</button>'}<div class="header"><a class="logo" href="#/home"><img class="logo-img" src="${IMG_HOME.logo}" alt=""><span class="glitch-sm">${esc(SITE_NOME)}</span></a>
      <nav class="nav">${nav.map(([k, n]) => `<a href="#/${k}" class="${k === ativo ? 'ativo' : ''}">${n}</a>`).join('')}<a href="https://flamestake-tech.github.io/sniff3r/" class="nav-ext" target="_blank" rel="noopener" title="Abrir o Sniff3r (Ordem Paranormal 1) numa nova aba">Sniff3r</a></nav>
      ${u ? `<button class="user-btn">${u.foto ? `<img src="${esc(u.foto)}">` : `<span class="avatar-vazio" style="width:34px;height:34px;border-radius:50%">${esc((u.nome || '?')[0])}</span>`}</button>` : `<button class="entrar-btn entrar-desk">Fazer login</button>`}</div>
      <div class="header-line"></div>${u && DB.modo === 'local' ? `<div class="aviso-local">Modo local: suas fichas ficam salvas só neste navegador. Use “Exportar backup” no menu do seu avatar para não perder nada.</div>` : ''}`;
  },
  gaveta(ativo) {
    const nav = [['home', 'Início'], ['agentes', 'Agentes'], ['campanhas', 'Campanhas'], ['ameacas', 'Ameaças'], ['homebrew', 'Homebrew'], ['mecanicas', 'Mecânicas']];
    const u = DB.user, bg = document.createElement('div'); bg.className = 'gaveta-bg';
    bg.innerHTML = `<div class="gaveta"><div class="gv-top"><button class="gv-x" aria-label="Fechar">${IC.x}</button>
        ${u ? `<button class="gv-user">${u.foto ? `<img src="${esc(u.foto)}">` : `<span class="avatar-vazio">${esc((u.nome || '?')[0])}</span>`}</button>` : '<button class="entrar-btn gv-entrar">Fazer login</button>'}</div>
      <div class="gv-logo"><img class="logo-img" src="${IMG_HOME.logo}" alt=""><span class="glitch-sm">${esc(SITE_NOME)}</span></div>
      <nav>${nav.map(([k, n]) => `<a href="#/${k}" class="${k === ativo ? 'ativo' : ''}">${n}</a>`).join('')}<a href="https://flamestake-tech.github.io/sniff3r/" class="nav-ext" target="_blank" rel="noopener" title="Abrir o Sniff3r (Ordem Paranormal 1) numa nova aba">Sniff3r</a></nav></div>`;
    const fechar = () => { bg.classList.remove('on'); setTimeout(() => bg.remove(), 200); };
    bg.onclick = e => { if (e.target === bg) fechar(); };
    $('.gv-x', bg).onclick = fechar;
    $$('nav a', bg).forEach(a => a.onclick = fechar);
    const gu = $('.gv-user', bg); if (gu) gu.onclick = e => { e.stopPropagation(); fechar(); Notif.abrir(); };
    const ge = $('.gv-entrar', bg); if (ge) ge.onclick = () => { fechar(); DB.login(); };
    document.body.appendChild(bg); Notif.pintarBadge(); requestAnimationFrame(() => bg.classList.add('on'));
  },
  userMenu(btn) {
    const m = document.createElement('div'); m.className = 'user-menu';
    const itens = [
      ['perfil', 'Ver Perfil', () => location.hash = '#/perfil'],
      ['sino', 'Notificações<span class="um-notif-n"></span>', () => Notif.abrir()],
      ['sairp', 'Desconectar', () => DB.logout().then(() => location.hash = '#/home')],
    ];
    itens.forEach(([ic, t, fn]) => { const b = document.createElement('button'); b.innerHTML = `<span class="um-ic">${IC[ic]}</span>${t}`; b.onclick = () => { m.remove(); fn(); }; m.appendChild(b); });
    document.body.appendChild(m); Notif.pintarBadge();
    setTimeout(() => document.addEventListener('click', function f(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', f); } }), 0);
  },

  telaLogin(pagina) {
    return `<div class="login"><div class="login-card">
      <div class="login-logo"><img class="logo-img" src="${IMG_HOME.logo}" alt=""></div>
      <h1>${pagina ? 'Faça login para acessar' : esc(SITE_NOME)}</h1>
      ${pagina ? `<p class="login-pag">${esc(pagina)} só aparecem para quem está conectado.</p>` : ''}
      ${DB.modo === 'indisponivel' ? `<p class="login-erro">${({
        config: 'O login com Google ainda não foi configurado neste site. Falta o arquivo <b>firebase-config.js</b> com a configuração do Firebase.',
        sdk: 'Não foi possível carregar o login do Google. Confira a conexão e recarregue a página.',
        falhou: 'A configuração do Firebase deste site tem algum erro. Confira o arquivo <b>firebase-config.js</b>.',
      })[DB.erroLogin] || 'O login não está disponível agora.'}</p>` : `<p>${DB.modo === 'local' ? 'Entre para criar e jogar seus agentes, campanhas e ameaças do Ordem 2. Por enquanto tudo fica salvo neste navegador.' : 'Entre com a sua conta Google para acessar seus agentes, campanhas e ameaças do Ordem 2.'}</p>
      <button class="g-btn"><span class="g-ic"><svg viewBox="0 0 48 48"><path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2 5-4.4 6.6v5.5h7.1c4.1-3.8 6.6-9.4 6.6-16.1z"/><path fill="#34A853" d="M24 46c6 0 11-2 14.6-5.4l-7.1-5.5c-2 1.3-4.5 2.1-7.5 2.1-5.8 0-10.7-3.9-12.5-9.1H4.2v5.7C7.8 41.1 15.3 46 24 46z"/><path fill="#FBBC05" d="M11.5 28.1c-.5-1.3-.7-2.7-.7-4.1s.3-2.8.7-4.1v-5.7H4.2A22 22 0 0 0 2 24c0 3.5.8 6.9 2.2 9.8l7.3-5.7z"/><path fill="#EA4335" d="M24 10.8c3.2 0 6.2 1.1 8.5 3.3l6.3-6.3C35 4.1 30 2 24 2 15.3 2 7.8 6.9 4.2 14.2l7.3 5.7c1.8-5.2 6.7-9.1 12.5-9.1z"/></svg></span>${DB.modo === 'local' ? 'Entrar' : 'Entrar com Google'}</button>`}
    </div></div>`;
  },

  perfil(main) {
    const u = DB.user;
    main.innerHTML = `<div class="perfil-wrap">
      <button class="btn deslogar">Deslogar</button>
      <div class="perfil-card">
        <button class="perfil-foto">${u.foto ? `<img src="${esc(u.foto)}">` : `<span class="avatar-vazio" style="width:100%;height:100%">${esc((u.nome || '?')[0])}</span>`}</button>
        <div class="perfil-info">
          <div class="pf-linha"><h3>Nome</h3><input class="pf-nome" value="${esc(u.nome || '')}" ${DB.modo === 'firebase' ? '' : ''}></div>
        </div>
      </div>
      ${DB.modo === 'firebase' && DB.locaisPendentes().length ? `<div class="perfil-extra migrar"><p>Este navegador tem <b>${DB.locaisPendentes().length}</b> ficha(s) do modo local que ainda não estão na sua conta.</p><button class="btn env-locais">Enviar fichas deste navegador pra minha conta</button></div>` : ''}
      ${DB.modo === 'local' ? `<div class="perfil-extra"><button class="btn-sec exp">Exportar backup</button><button class="btn-sec imp">Importar backup</button></div>` : ''}
    </div>`;
    $('.deslogar', main).onclick = () => DB.logout().then(() => location.hash = '#/agentes');
    const nome = $('.pf-nome', main);
    nome.onchange = () => { const v = nome.value.trim() || 'Agente'; nome.value = v; DB.atualizarPerfil({ nome: v }).then(() => Campanhas.sincronizarTodas()); UI.toast('Nome salvo.'); };
    $('.perfil-foto', main).onclick = async () => { const img = await UI.escolherImagem(300); if (img) { DB.atualizarPerfil({ foto: img }).then(() => Campanhas.sincronizarTodas()); this.perfil(main); } };
    const el = $('.env-locais', main); if (el) el.onclick = async () => { el.disabled = true; el.textContent = 'Enviando…'; try { const n = await DB.enviarLocais(); UI.toast(n + ' ficha(s) enviada(s) pra sua conta.'); } catch (e) { console.warn(e); UI.toast('Não consegui enviar. Tente de novo.'); } this.perfil(main); };
    const ex = $('.exp', main); if (ex) ex.onclick = () => { const b = new Blob([DB.exportar()], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'sniff3r-2-backup.json'; a.click(); };
    const im = $('.imp', main); if (im) im.onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json'; i.onchange = () => { const r = new FileReader(); r.onload = () => { try { DB.importar(r.result); UI.toast('Backup importado.'); } catch (e) { UI.toast('Arquivo inválido.'); } }; r.readAsText(i.files[0]); }; i.click(); };
  },
  home(main) {
    const nome = esc(SITE_NOME);
    main.innerHTML = `
    <div class="home">
      <section class="hero" style="background-image:linear-gradient(180deg,rgba(10,6,20,.15),rgba(10,6,18,.92)),url('${IMG_HOME.banner}')">
        <div class="hero-in">
          <span class="hero-tag">Comunidade • Ordem Paranormal 2 (playtest)</span>
          <h1 class="glitch" data-text="${nome}">${nome}</h1>
          <p>A versão do Sniff3r para o novo sistema: atributos em dados, perfis, vocações, PV e PD, rituais por pontuação alvo — e a mesma mesa de sempre, em tempo real.</p>
          <div class="hero-btns">
            ${DB.user ? `<a class="btn" href="#/agentes/novo">Criar agente</a>
            <a class="btn-sec" href="#/agentes">Ver meus agentes</a>` : `<button class="btn hero-entrar">Fazer login para começar</button>`}
          </div>
        </div>
      </section>

      <section class="home-sec">
        <h2>O que é este site</h2>
        <p class="home-lead">Uma plataforma para criar, salvar e <b>jogar</b> fichas do <b>Ordem Paranormal 2</b>. A ficha rola atributo + perícia, mostra RA e RB, marca críticos e falhas críticas, controla ímpeto, marcadores de análise e prontidão, conjura rituais fase a fase e cuida da armadura, da munição e dos vínculos.</p>
        <div class="home-cards">
          <div class="hc"><h3>Agentes</h3><p>Crie em 5 passos (perfil, vocação, atributos, perícias e toques finais) e jogue com PV, PD e o recurso do seu perfil.</p></div>
          <div class="hc"><h3>Campanhas</h3><p>Convide a mesa, acompanhe as rolagens no escudo do mestre e rode combates por rodadas e fases.</p></div>
          <div class="hc"><h3>Ameaças</h3><p>O bestiário do novo sistema — zumbi de Sangue, Succ, Espreitador, Ciborgue e o próprio Sniff3r — pronto para o combate.</p></div>
          <div class="hc"><h3>Homebrew</h3><p>Crie suas próprias ameaças e conteúdos e use nas suas campanhas do seu jeito.</p></div>
        </div>
        <div class="home-import">
          <div><h3>Um sistema ainda em playtest</h3><p>As regras vêm dos playtests oficiais do Ordem 2 e, onde eles ainda não chegaram, do documento "Engenharia reversa do Ordem 2" da comunidade. Tudo o que é especulativo aparece com a etiqueta <span class="tag-hb">HB</span>. Quando o livro sair, a ficha muda junto.</p></div>
          <a class="btn-sec" href="#/mecanicas">Ver as regras</a>
        </div>
      </section>

      <section class="home-nome">
        <img class="nome-art" src="${typeof IMG_AMEACA !== 'undefined' ? (IMG_AMEACA['sniff3r'] || '') : ''}" alt="Sniff3r">
        <div class="nome-txt">
          <h2>De onde vem o nome "Sniff3r"</h2>
          <p>O Sniff3r, ou Desfragmentador, é uma <b>criatura de Energia homebrew</b>, criada pela desenvolvedora do site. Ela nasceu de um medo bem atual: o de ter os próprios dados expostos — senhas vazadas, conversas privadas lidas por estranhos, rostos reconhecidos sem permissão. Cada vez que alguém sente esse arrepio, um pouco da angústia escorre pro Outro Lado; somada, ganhou forma.</p>
          <p>Ela se manifesta como um vulto instável de metal e fibra ótica, com uma tela no lugar do rosto onde pisca um quadrado de luz azul. Não quer matar: quer <b>coletar</b>. Invade memórias, arranca segredos e fica mais forte a cada dado roubado. O nome do site é uma homenagem a ela — e um lembrete de cuidar dos seus dados. No Sniff3r 2 ela ganhou uma ficha adaptada ao novo sistema, na aba <b>Ameaças</b>, no elemento Energia.</p>
        </div>
      </section>

      <section class="home-sobre">
        <img class="selo" src="${IMG_HOME.selo}" alt="Selo não-oficial">
        <div class="sobre-txt">
          <h2>Sobre o projeto</h2>
          <p>O <b>Sniff3r 2</b> é o irmão do Sniff3r, feito para testar o <b>Ordem Paranormal 2</b> com os amigos enquanto o sistema está em playtest. O layout é o mesmo; as regras, os textos e os cálculos foram reescritos para o novo sistema, com palavras próprias.</p>
          <p>Obrigado à comunidade pelo documento de engenharia reversa do Ordem 2 e aos desenvolvedores do C.R.I.S., que inspiraram a interface original.</p>
          <p class="sobre-aviso"><b>Uso restrito:</b> Não é permitido usar este site sem autorização da desenvolvedora.</p>
          <p>Projeto <b>não oficial</b>, sem vínculo com a Jambô Editora, o Cellbit, a equipe de Ordem Paranormal ou o criador do C.R.I.S. <b>Sem fins lucrativos</b>: não há venda, anúncio ou qualquer forma de monetização. Uso destinado apenas aos participantes das mesas.</p>
        </div>
      </section>
    </div>`;
    const he = $('.hero-entrar', main); if (he) he.onclick = () => DB.login();
  },
  rota() {
    if (this.aoSair) { try { this.aoSair(); } catch (e) {} this.aoSair = null; }
    $$('.overlay, .menu-pop, .user-menu, .gaveta-bg, .sec-nav, .res-gaveta').forEach(x => x.remove()); try { Notif.fechar(); } catch (e) {}
    const h = (location.hash || '#/home').replace(/^#\//, '').split('/');
    const app = $('#app');
    if (h[0] === 'portrait') { this.rotaAtual = 'portrait'; app.innerHTML = '<div class="pr"></div>'; return Agentes.portrait($('.pr', app), h[1]); }
    const ativo = { home: 'home', agentes: 'agentes', ficha: 'agentes', campanhas: 'campanhas', campanha: 'campanhas', entrar: 'campanhas', ameacas: 'ameacas', homebrew: 'homebrew', hb: 'homebrew', mecanicas: 'mecanicas', patente: 'mecanicas', perfil: '' }[h[0]] ?? 'home';
    // data-pag: usado no CSS para o tamanho da interface de cada página (computador)
    const pag = h[0] === 'agentes' && h[1] === 'novo' ? 'novo' : h[0] === 'campanha' && h[2] ? 'mesa' : (h[0] || 'home').replace(/[^a-z]/g, '');
    app.innerHTML = this.header(ativo) + `<div class="main" data-pag="${pag}"></div>`;
    const ub = $('.user-btn', app); if (ub) ub.onclick = e => { e.stopPropagation(); Notif.abrir(); };
    const hb = $('.hamb', app); if (hb) hb.onclick = () => this.gaveta(ativo);
    try { Notif.iniciar(); Notif.pintarBadge(); } catch (e) { console.warn('Notificações', e); }
    const main = $('.main', app);
    $$('.entrar-btn:not(.gv-entrar)', app).forEach(b => b.onclick = () => DB.login());
    // Sem login: o Início é aberto a todos; o resto pede login
    if (!DB.user && (h[0] || 'home') !== 'home') {
      this.rotaAtual = 'login';
      const nomes = { agentes: 'Seus agentes', ficha: 'As fichas', campanhas: 'As campanhas', campanha: 'As campanhas', entrar: 'Os convites de campanha', ameacas: 'As ameaças', homebrew: 'Os conteúdos homebrew', hb: 'Os conteúdos homebrew', mecanicas: 'As regras e mecânicas', patente: 'As regras e mecânicas', perfil: 'O seu perfil' };
      main.innerHTML = this.telaLogin(nomes[h[0]] || 'Estas páginas');
      const gb = $('.g-btn', main); if (gb) gb.onclick = () => DB.login(); return;
    }
    this.rotaAtual = h[0];
    window.scrollTo(0, 0);
    switch (h[0] || 'home') {
      case 'home': return this.home(main);
      case 'agentes': return h[1] === 'novo' ? Agentes.criar(main) : Agentes.lista(main);
      case 'ficha': return Ficha.abrir(h[1], main);
      case 'campanhas': return h[1] === 'nova' ? Campanhas.criar(main) : Campanhas.lista(main);
      case 'entrar': return Campanhas.entrar(main, h[1], h[2]);
      case 'campanha':
        if (h[2] === 'escudo') return Campanhas.escudo(main, h[1]);
        if (h[2] === 'combate') return Combate.montador(main, h[1], h[3]);
        if (h[2] === 'editar') return DB.get('campaigns/' + h[1]).then(c => c && c.owner === DB.user.uid ? Campanhas.criar(main, c) : (main.innerHTML = '<div class="vazio">Sem permissão.</div>'));
        return Campanhas.pagina(main, h[1]);
      case 'perfil': return this.perfil(main);
      case 'ameacas': return Ameacas.pagina(main);
      case 'homebrew': return Homebrew.pagina(main);
      case 'hb': return Homebrew.verCompartilhado(main, h[1]);
      case 'mecanicas':
      case 'patente':
        return Mecanicas.pagina(main);
      default: location.hash = '#/home';
    }
  },
};
window.addEventListener('DOMContentLoaded', () => App.init());

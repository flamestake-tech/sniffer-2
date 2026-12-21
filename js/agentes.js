// ===== Lista de agentes, criação e portrait =====
const LIMITE_AGENTES = 50, LIMITE_CAMPANHAS = 20;

function cardAgente(a, opts = {}) {
  const d = document.createElement('div'); d.className = 'card-agente' + (estadoAgente(a) ? ' est-' + estadoAgente(a) : '');
  d.innerHTML = `${a.foto ? `<img class="ca-img" src="${esc(a.foto)}">` : ''}<div class="ca-info">
    <button class="gear">${IC.gear}</button>
    <div class="ca-nome" title="${esc(a.nome || '')}">${esc(a.nome || '[Sem nome]')}</div><div class="ca-classe">${a.perfil ? `<span style="color:${(PERFIS[a.perfil] || {}).cor || '#fff'};font-weight:700">${esc(a.perfil)}</span>` : ''}${a.perfil && a.vocacao ? ' · ' : ''}${esc(a.vocacao || '')}${a.nivel ? ' · Nível ' + a.nivel : ''}</div>
    <div class="ca-data">Registrado em ${dataBR(a.criado)}</div>
    <div class="ca-acoes">${opts.semFicha ? '' : '<button class="btn">Acessar Ficha</button>'}</div></div>`;
  const bf = $('.ca-acoes .btn', d); if (bf) bf.onclick = () => location.hash = '#/ficha/' + a.id;
  const g = $('.gear', d);
  if (opts.menu) g.onclick = e => { e.stopPropagation(); UI.menu(g, opts.menu(a)); }; else g.remove();
  return d;
}

const Agentes = {
  async lista(root) {
    root.innerHTML = `<div class="wrap"><div class="designados" hidden></div><div class="lista-topo"><button class="btn-sec organizar">Organizar</button><button class="btn novo">Novo Agente</button></div><div class="contador"></div><div class="org-aviso" hidden>Arraste os cards pela alça <b>⠿</b> ou use as setas para mudar a ordem. A ordem é salva na hora e vale em todos os seus aparelhos.</div><div class="bslot"></div><div class="cards"></div></div>`;
    let todos = null, f = '', organizando = false, ordem = [], ordemPronta = false;
    // Ordem salva no perfil do usuário (users/{uid}.ordemAgentesO2). Agentes novos aparecem primeiro.
    // Nada aqui espera a rede antes de montar a tela: lista e ordem chegam por "watch" e redesenham quando chegam.
    const ordenados = () => {
      const pos = new Map(ordem.map((id, i) => [id, i]));
      const novos = todos.filter(a => !pos.has(a.id)).sort((x, y) => (y.criado || 0) - (x.criado || 0));
      const conhecidos = todos.filter(a => pos.has(a.id)).sort((x, y) => pos.get(x.id) - pos.get(y.id));
      return novos.concat(conhecidos);
    };
    $('.bslot', root).appendChild(UI.busca('Buscar', v => { f = normal(v); desenhar(); }));
    const c = $('.cards', root);
    const idsNaTela = () => $$('.card-agente', c).map(el => el.dataset.id);
    // Salva a ordem automaticamente a cada mudança (não depende de clicar em Concluir)
    let tSalvar = null;
    const salvarOrdem = (avisar) => {
      clearTimeout(tSalvar);
      tSalvar = setTimeout(async () => {
        ordem = idsNaTela();
        try { await DB.set('users/' + DB.user.uid, { ordemAgentesO2: ordem }, true); if (avisar) UI.toast('Ordem salva.'); }
        catch (e) { UI.toast('Não consegui salvar a ordem. Verifique a conexão.'); }
      }, 350);
    };
    const mover = (el, dir) => {
      const alvo = dir < 0 ? el.previousElementSibling : el.nextElementSibling;
      if (!alvo) return;
      if (dir < 0) c.insertBefore(el, alvo); else c.insertBefore(alvo, el);
      salvarOrdem();
    };
    const desenhar = () => {
      if (!root.isConnected) return;
      if (todos === null || !ordemPronta) { $('.cards', root).innerHTML = '<div class="vazio">Carregando agentes…</div>'; return; }
      $('.contador', root).textContent = `Agentes: ${todos.length}/${LIMITE_AGENTES}`;
      $('.novo', root).disabled = todos.length >= LIMITE_AGENTES;
      $('.organizar', root).textContent = organizando ? 'Concluir' : 'Organizar';
      $('.organizar', root).classList.toggle('on', organizando);
      $('.org-aviso', root).hidden = !organizando;
      $('.bslot', root).style.display = organizando ? 'none' : '';
      c.classList.toggle('organizando', organizando);
      c.innerHTML = '';
      const lista = organizando ? ordenados() : ordenados().filter(a => !f || normal(a.nome + ' ' + (a.perfil || '') + ' ' + (a.vocacao || '')).includes(f));
      lista.forEach(a => {
        const card = cardAgente(a, { menu: organizando ? null : this.menuAgente.bind(this) });
        card.dataset.id = a.id;
        if (organizando) {
          const h = document.createElement('div'); h.className = 'org-ctrl';
          h.innerHTML = `<button class="org-seta" data-d="-1" title="Mover para antes">‹</button><span class="org-alca" title="Arrastar">⠿</span><button class="org-seta" data-d="1" title="Mover para depois">›</button>`;
          $$('.org-seta', h).forEach(b => b.onclick = e => { e.stopPropagation(); mover(card, +b.dataset.d); });
          card.appendChild(h);
          const btn = $('.ca-acoes', card); if (btn) btn.style.visibility = 'hidden';
        }
        c.appendChild(card);
      });
      if (!todos.length) c.innerHTML = '<div class="vazio">Nenhum agente ainda. Clique em "Novo Agente" para criar o primeiro.</div>';
    };
    // Arrastar (mouse e toque) pela alça
    let arr = null;
    c.addEventListener('pointerdown', e => {
      const alca = e.target.closest('.org-alca'); if (!alca || !organizando) return;
      const card = alca.closest('.card-agente'); e.preventDefault();
      arr = { card, id: e.pointerId }; card.classList.add('arrastando'); alca.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', e => {
      if (!arr) return;
      const sob = document.elementFromPoint(e.clientX, e.clientY);
      const alvo = sob && sob.closest('.card-agente');
      if (!alvo || alvo === arr.card || alvo.parentElement !== c) return;
      const r = alvo.getBoundingClientRect();
      const depois = (e.clientY > r.top + r.height / 2 && Math.abs(e.clientY - (r.top + r.height / 2)) > r.height / 4) || (e.clientX > r.left + r.width / 2 && Math.abs(e.clientY - (r.top + r.height / 2)) <= r.height / 4);
      c.insertBefore(arr.card, depois ? alvo.nextElementSibling : alvo);
    });
    const soltar = () => { if (!arr) return; arr.card.classList.remove('arrastando'); arr = null; salvarOrdem(); };
    c.addEventListener('pointerup', soltar); c.addEventListener('pointercancel', soltar);

    $('.organizar', root).onclick = async () => {
      if (!organizando) { organizando = true; desenhar(); return; }
      ordem = idsNaTela(); organizando = false; desenhar(); salvarOrdem(true);
    };
    $('.novo', root).onclick = () => location.hash = '#/agentes/novo';
    const un = DB.watchQuery('agents', [['owner', '==', DB.user.uid]], l => {
      todos = Designar.proprios(l); if (!arr) desenhar();
    });
    // Agentes que o mestre de alguma campanha designou para mim (preciso aceitar)
    const unD = DB.watchQuery('agents', [['designadoPara', '==', DB.user.uid]], l => {
      const box = $('.designados', root); if (!box) return;
      l = l.filter(a => Designar.comCampanha(a));
      box.hidden = !l.length; box.innerHTML = l.length ? `<h3>Agentes designados para você</h3><p>O mestre da campanha preparou ${l.length > 1 ? 'estes agentes' : 'este agente'} para você. Ao aceitar, a ficha vem para cá.</p><div class="dsg-lista"></div>` : '';
      l.forEach(a => {
        const d = document.createElement('div'); d.className = 'jog-card';
        d.innerHTML = `${UI.avatar(a.foto)}<div style="flex:1;min-width:0"><b>${esc(a.nome || '[Sem nome]')}</b><div style="font-size:11px;color:#aaa">${esc([a.perfil, a.vocacao].filter(Boolean).join(' · '))}${a.campanhaNome ? ' · campanha ' + esc(a.campanhaNome) : ''}</div></div><div class="dsg-bts"><button class="btn-sec ver">Ver ficha</button><button class="btn-sec rec">Recusar</button><button class="btn ace">Aceitar</button></div>`;
        $('.ver', d).onclick = () => location.hash = '#/ficha/' + a.id;
        $('.rec', d).onclick = () => Designar.recusar(a);
        $('.ace', d).onclick = () => Designar.aceitar(a);
        $('.dsg-lista', box).appendChild(d);
      });
    });
    // A ordem chega do perfil; se mudar em outro aparelho, a lista se atualiza sozinha
    let unU = () => {};
    const ordemOk = o => { ordemPronta = true; if (o && !organizando && !arr && o.join() !== ordem.join()) ordem = o; desenhar(); };
    try { unU = DB.watchDoc('users/' + DB.user.uid, u => ordemOk(u && Array.isArray(u.ordemAgentesO2) ? u.ordemAgentesO2 : null), true) || (() => {}); } catch (e) { ordemOk(null); }
    // Garantia extra: lê o perfil direto do banco também (se o "watch" demorar, a ordem chega por aqui)
    DB.get('users/' + DB.user.uid).then(u => { if (u && Array.isArray(u.ordemAgentesO2) && !ordemPronta) ordemOk(u.ordemAgentesO2); }).catch(() => {});
    setTimeout(() => { if (!ordemPronta) ordemOk(null); }, 4000);   // sem resposta do perfil: mostra mesmo assim
    App.aoSair = () => { un && un(); unU && unU(); unD && unD(); };
  },
  menuAgente(a) {
    return [
      { ic: IC.share, txt: 'Compartilhar', fn: () => { navigator.clipboard && navigator.clipboard.writeText(location.href.split('#')[0] + '#/ficha/' + a.id); UI.toast('Link da ficha copiado.'); } },
      { ic: IC.copia, txt: 'Duplicar', fn: async () => {
        if (!(await Designar.cabe(DB.user.uid))) return UI.toast('Limite de agentes atingido.');
        const c = clone(a); delete c.id; c.nome = (c.nome || 'Agente') + ' (cópia)'; c.criado = Date.now(); c.campanhaId = ''; c.campanhaNome = ''; Object.assign(c, Designar.LIMPO, { daCampanha: false, mestre: '' }); await DB.add('agents', c); } },
      { ic: IC.video, txt: 'Portrait', fn: () => window.open(location.href.split('#')[0] + '#/portrait/' + a.id, '_blank') },
      ...(Designar.comJogador(a) ? [{ ic: IC.sair, txt: 'Devolver à campanha', fn: () => Designar.devolver(a) }] : []),
      { ic: IC.lixo, txt: 'Deletar', cls: 'del', fn: async () => { if (await UI.confirmar(`Deletar <b>${esc(a.nome || 'este agente')}</b>? Isso não pode ser desfeito.`, 'Deletar', true)) await DB.del('agents/' + a.id); } },
    ];
  },

  // ---------- Criação em 5 etapas ----------
  async criar(root) {
    let cn = null; try { cn = JSON.parse(sessionStorage.getItem('o2-campNova') || 'null'); } catch (e) {}
    if (!(cn && cn.daCampanha) && !(await Designar.cabe(DB.user.uid))) { UI.toast('Limite de agentes atingido.'); location.hash = '#/agentes'; return; }
    const per = {}; [...PERICIAS, ...PERICIAS_MEDIEVAL].forEach(p => { if (p.id !== 'aptidao') per[p.id] = 4; });
    const st = { passo: 0, conceito: '', perfil: '', vocacao: '', attrs: { fis: 6, men: 6, emo: 6 }, distribuicao: 'Equilibrado', per, apt: { area: '', d: 4 }, medieval: false, dedicada: '', nome: '', jogador: '', desc: {} };
    const passos = ['Perfil', 'Vocação', 'Atributos', 'Perícias', 'Toques Finais'];
    const desenhar = () => {
      root.innerHTML = `${cn && cn.daCampanha ? `<div class="cria-camp">Criando um <b>agente da campanha ${esc(cn.nome || '')}</b>. Ele não entra nos seus Agentes: fica na campanha até você designar para um jogador ou um jogador pedir para assumir.</div>` : ''}<div class="passos">${passos.map((p, i) => `${i ? '<span class="linha"></span>' : ''}<button class="${i === st.passo ? 'on' : ''}" data-p="${i}">${p}</button>`).join('')}</div><div class="cp"></div>`;
      $$('[data-p]', root).forEach(b => b.onclick = () => { st.passo = +b.dataset.p; desenhar(); });
      const ps = $('.passos', root), on = $('.passos button.on', root); if (ps && on) ps.scrollLeft = on.offsetLeft - (ps.clientWidth - on.offsetWidth) / 2;
      [this.pPerfil, this.pVocacao, this.pAttr, this.pPericias, this.pToques][st.passo].call(this, $('.cp', root), st, desenhar);
    };
    desenhar();
  },
  // Aumentos de atributo usados (cada passo acima de d6)
  _aumentos(st) { return Object.values(st.attrs).reduce((s, f) => s + Math.max(0, idxDado(f) - 1), 0); },
  _pontos(st) { const ded = st.vocacao === 'Dedicado' && st.dedicada; const ids = listaPericias(st).map(p => p.id).filter(id => id !== 'aptidao'); return (st.attrs.men + 2) - ids.reduce((s, id) => s + (ded && id === st.dedicada ? 0 : custoPericia(st.per[id])), 0) - custoPericia(st.apt.d); },
  pPerfil(c, st, desenhar) {
    c.innerHTML = `<div class="cria-txt" style="max-width:860px"><p>Comece pelo <b>conceito</b>: o esqueleto do personagem em uma frase. Depois escolha o <b>perfil</b>, a forma natural de ele resolver problemas — agindo, pensando ou se adaptando. O perfil não limita o que você pode fazer, só define o que te beneficia. Nenhum é melhor que o outro: escolha o que parecer mais divertido.</p>
      <div class="fld" style="margin:12px 0 6px"><label>Conceito</label><input class="wfull conc" placeholder="Ex.: professora de química que perdeu o irmão para algo que ninguém explica" value="${esc(st.conceito)}"></div></div>
      <div class="perfis">${Object.entries(PERFIS).map(([k, P]) => `<div class="perfil-card" style="--pc:${P.cor}"><div class="pc-top"><h2>${k}</h2><span>${esc(P.lema)}</span></div><div class="txt"><p>${esc(P.desc)}</p>
        <div class="cb-black"><h3>${esc(P.habilidade.toUpperCase())}</h3><p>${esc(P.texto)}</p><p><span class="roxo">Aprimorado.</span> ${esc(P.aprimorado)}</p><p><span class="roxo">Máximo.</span> ${esc(P.maximo)}</p></div>
        <div class="cb-black"><h3>HABILIDADES DE ${k.toUpperCase()}</h3>${HABILIDADES.filter(h => h.grupo === k).map(h => `<div class="acc mini"><div class="acc-head"><button class="seta">${IC.seta}</button><div class="acc-tit"><h3>${esc(h.nome)}${h.hb ? '<span class="tag-hb">HB</span>' : ''}</h3></div></div><div class="acc-body"><p>${esc(h.desc)}</p><p><span class="roxo">Aprimorado:</span> ${esc(h.aprimorado)}</p></div></div>`).join('')}</div>
        </div><button class="btn" data-pf="${k}">${st.perfil === k ? 'Escolhido' : 'Escolher'}</button></div>`).join('')}</div>`;
    $('.conc', c).oninput = e => st.conceito = e.target.value;
    $$('.acc.mini .acc-head', c).forEach(h => h.onclick = () => h.parentElement.classList.toggle('aberto'));
    $$('[data-pf]', c).forEach(b => b.onclick = () => { st.perfil = b.dataset.pf; st.passo = 1; desenhar(); });
  },
  pVocacao(c, st, desenhar) {
    c.innerHTML = `<div class="cria-txt"><p>A <b>vocação</b> é o que o seu personagem faz de melhor — pode ser uma profissão (médico, policial) ou algo mais abstrato (dedicado, talentoso). Cada vocação dá uma habilidade, que pode ser aprimorada com Treinamento.</p><p style="font-size:11px;font-weight:700">Vocações marcadas como HB são homebrew do documento da comunidade, não oficiais.</p></div><div class="cria-lista"></div>`;
    const L = $('.cria-lista', c); let f = '', aba = 'Oficiais', livro = Livros.atual;
    const fx = document.createElement('div'); fx.style.marginBottom = '12px'; L.appendChild(fx);
    const t = document.createElement('div'); t.className = 'tabs cheias'; t.style.margin = '0 0 10px'; L.appendChild(t);
    const bb = UI.busca('Buscar', v => { f = normal(v); lista(); }); bb.style.margin = '8px 0 22px'; L.appendChild(bb);
    const box = document.createElement('div'); L.appendChild(box);
    const doL = () => VOCACOES.filter(v => doLivro(v, livro));
    const fontes = () => { fx.innerHTML = ''; fx.appendChild(UI.fontes(livro, l => { livro = l; aba = 'Oficiais'; fontes(); abas(); lista(); })); };
    const abas = () => { t.style.display = doL().some(v => v.hb) ? '' : 'none'; t.innerHTML = ['Oficiais', 'Homebrew'].map(x => `<button class="${x === aba ? 'on' : ''}">${x}</button>`).join(''); $$('button', t).forEach(b => b.onclick = () => { aba = b.textContent; abas(); lista(); }); };
    const lista = () => {
      box.innerHTML = '';
      doL().filter(v => (f ? true : (aba === 'Homebrew') === v.hb) && (!f || normal(v.nome + ' ' + v.hab).includes(f))).forEach((v, i) => {
        const b = document.createElement('button'); b.className = 'btn'; b.textContent = st.vocacao === v.nome ? 'Escolhida' : 'Escolher';
        b.onclick = e => { e.stopPropagation(); st.vocacao = v.nome; st.passo = 2; desenhar(); };
        box.appendChild(UI.acc({ titulo: v.nome, sub: v.hb ? '<span class="tag-hb">HB</span>' : '', aberto: i === 0 && !f, corpo: `<p><span class="roxo">${esc(v.hab)}.</span> ${esc(v.desc)}</p><p><span class="roxo">Aprimorado.</span> ${esc(v.aprimorado)}</p>`, direita: b }));
      });
    };
    fontes(); abas(); lista();
  },
  pAttr(c, st, desenhar) {
    const resto = () => 2 - this._aumentos(st);
    const pv = () => { const [a, b] = distribuicaoDe(st); return [st.attrs.fis + a + (st.vocacao === 'Desgarrado' ? 6 : 0), st.attrs.emo + b + (st.vocacao === 'Resoluto' ? 6 : 0)]; };
    c.innerHTML = `<div class="cria-attr"><div><p>Todo personagem tem três atributos — <b>Físico</b>, <b>Mente</b> e <b>Emoção</b> — que começam em <b>d6</b> (a média humana). No nível 1 você recebe <b>dois aumentos de passo</b> para distribuir (d6 → d8 → d10). Você recebe mais um aumento nos níveis 4 e 8.</p>
        <p style="font-size:13px;color:#bbb">Escolha também a distribuição de PV e PD por nível. PV começa no valor do Físico e PD no valor da Emoção.</p>
        <div class="dist-esc">${Object.entries(DISTRIBUICOES).map(([k, [a, b]]) => `<button class="pilula ${st.distribuicao === k ? 'on' : ''}" data-ds="${k}">${k}<small>${a} PV / ${b} PD por nível</small></button>`).join('')}<button class="pilula ${st.distribuicao === 'Personalizado' ? 'on' : ''}" data-ds="Personalizado">Personalizado<small>você ajusta depois na ficha</small></button></div>
        <div class="prev-pv"><span>PV no nível 1: <b class="pvv">${pv()[0]}</b></span><span>PD no nível 1: <b class="pdv">${pv()[1]}</b></span></div></div>
      <div><div class="attr-bloco cria"><div class="attr-fita">ATRIBUTOS</div><div class="attr-lista">${ATRIBUTOS.map((x, i) => `<div class="attr-l a${i}"><button class="ab" data-k="${x.id}" data-d="-1">−</button><span class="an">${x.nome.toUpperCase()}</span>${dadoSVG(st.attrs[x.id], st.attrs[x.id], 'var(--roxo)', 'attr-dado', true)}<button class="ab" data-k="${x.id}" data-d="1">+</button></div>`).join('')}</div></div>
        <div class="pontos-rest">Aumentos restantes: <b>${resto()}</b></div><div style="text-align:center;margin-top:10px"><button class="btn prox">Próximo</button></div></div></div>`;
    $$('[data-ds]', c).forEach(b => b.onclick = () => { st.distribuicao = b.dataset.ds; desenhar(); });
    $$('.ab', c).forEach(b => b.onclick = () => {
      const k = b.dataset.k, d = +b.dataset.d, nv = passoDado(st.attrs[k], d);
      if (d > 0 && resto() <= 0) return UI.toast('Você já usou os dois aumentos.');
      if (nv < 6) return UI.toast('Os atributos começam em d6.');
      st.attrs[k] = nv; desenhar();
    });
    $('.prox', c).onclick = () => { st.passo = 3; desenhar(); };
  },
  pPericias(c, st, desenhar) {
    const ded = st.vocacao === 'Dedicado';
    if (ded && st.dedicada) st.per[st.dedicada] = 10;
    c.innerHTML = `<div class="cria-txt" style="max-width:860px"><p>Toda perícia começa em <b>d4</b> (destreinado). Você tem <b>pontos de perícia</b> iguais ao valor da sua Mente (d${st.attrs.men} = ${st.attrs.men}) mais 2 do nível 1. Cada ponto sobe uma perícia um passo; no nível 1 (patamar Iniciante) o máximo é <b>d6</b>.</p>
      ${ded ? `<p><b>Dedicação:</b> escolha a perícia que começa em d10 <select class="w160 ded"><option value="">—</option>${listaPericias(st).filter(p => p.id !== 'aptidao').map(p => `<option value="${p.id}" ${st.dedicada === p.id ? 'selected' : ''}>${p.nome}</option>`).join('')}</select></p>` : ''}
      <div class="pontos-rest" style="text-align:left">Pontos restantes: <b>${this._pontos(st)}</b></div>
      <label class="chave-med" title="Troca a lista pelas perícias do cenário medieval (Contos da Vigília)"><input type="checkbox" class="med-chk" ${st.medieval ? 'checked' : ''}><span class="chave"></span>Perícias medievais</label></div>
      <datalist id="apt-areas-cria">${areasAptidao(st).map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist>
      <div class="cria-per">${listaPericias(st).map(p => {
        const apt = p.id === 'aptidao', f = apt ? st.apt.d : st.per[p.id], fixa = ded && st.dedicada === p.id;
        return `<div class="cper ${f > 4 ? 'on' : ''}"><span class="cp-d">${dadoSVG(f)}</span><div class="cp-n"><b>${p.nome}${apt ? ` <input class="apt-area" list="apt-areas-cria" value="${esc(st.apt.area)}" placeholder="escolha ou digite a área" autocomplete="off">` : ''}</b><small>${ATTR_NOME[p.attr]} · ${esc(p.desc)}</small></div>
          ${fixa ? '<small class="fixa">Dedicação</small>' : `<div class="cp-b"><button data-pid="${p.id}" data-d="-1">−</button><button data-pid="${p.id}" data-d="1">+</button></div>`}</div>`;
      }).join('')}</div><div style="text-align:center;margin:18px 0"><button class="btn prox">Próximo</button></div>`;
    const sd = $('.ded', c); if (sd) sd.onchange = () => { if (st.dedicada) st.per[st.dedicada] = 4; st.dedicada = sd.value; desenhar(); };
    const aa = $('.apt-area', c); if (aa) aa.oninput = aa.onchange = () => { st.apt.area = aa.value; };
    const mc = $('.med-chk', c); if (mc) mc.onchange = () => {
      st.medieval = mc.checked;
      if (st.dedicada && !listaPericias(st).some(p => p.id === st.dedicada)) { st.per[st.dedicada] = 4; st.dedicada = ''; }
      desenhar(); UI.toast(st.medieval ? 'Perícias medievais ligadas.' : 'Perícias normais de volta.');
    };
    $$('[data-pid]', c).forEach(b => b.onclick = () => {
      const id = b.dataset.pid, d = +b.dataset.d, apt = id === 'aptidao';
      const atual = apt ? st.apt.d : st.per[id], nv = passoDado(atual, d);
      if (d > 0 && nv > 6) return UI.toast('No nível 1 o máximo é d6.');
      if (d > 0 && this._pontos(st) <= 0) return UI.toast('Sem pontos de perícia.');
      if (apt) st.apt.d = nv; else st.per[id] = nv; desenhar();
    });
    $('.prox', c).onclick = () => { st.passo = 4; desenhar(); };
  },
  pToques(c, st, desenhar) {
    c.innerHTML = `<div class="toques"><p style="font-size:13px;line-height:1.5;text-align:justify">Até aqui você definiu as características mecânicas — mas um bom personagem é mais que números. Dê nome, aparência, personalidade e um motivo para ele encarar o Outro Lado. Você começa no <b>nível 1</b> e com <b>NEX 0%</b>; o NEX só sobe com o contato com o paranormal.</p>
      <div style="display:flex;justify-content:flex-end;margin-bottom:6px"><button class="btn fin" style="padding:8px 14px">Finalizar</button></div>
      <div class="form-grid"><div class="fld"><label>Personagem</label><input data-k="nome" placeholder="Nome do personagem" value="${esc(st.nome)}" style="width:160px"></div><div class="fld"><label>Jogador</label><input data-k="jogador" placeholder="Nome do jogador" value="${esc(st.jogador)}" style="width:160px"></div></div>
      ${[['aparencia', 'Aparência', 'Nome, gênero, idade, descrição física...'], ['personalidade', 'Personalidade', 'Traços marcantes, opiniões, ideais...'], ['historico', 'Histórico', 'Infância, família, contato com o Paranormal...'], ['objetivo', 'Objetivo', 'Por que ele enfrenta o Outro Lado?']].map(([k, n, ph]) => `<div class="fld"><label>${n}</label><textarea data-d="${k}" placeholder="${ph}">${esc(st.desc[k] || '')}</textarea></div>`).join('')}
      <p style="font-size:12px;color:#aaa">Resumo: ${esc(st.perfil || 'sem perfil')} · ${esc(st.vocacao || 'sem vocação')} · ${ATRIBUTOS.map(x => x.sigla + ' d' + st.attrs[x.id]).join(', ')} · ${esc(st.distribuicao)} · pontos de perícia restantes: ${this._pontos(st)}</p></div>`;
    $$('[data-k]', c).forEach(i => i.oninput = () => st[i.dataset.k] = i.value);
    $$('[data-d]', c).forEach(i => i.oninput = () => st.desc[i.dataset.d] = i.value);
    $('.fin', c).onclick = async () => {
      if (!st.perfil) { st.passo = 0; UI.toast('Escolha um perfil.'); return desenhar(); }
      if (!st.vocacao) { st.passo = 1; UI.toast('Escolha uma vocação.'); return desenhar(); }
      if (this._pontos(st) < 0) { st.passo = 3; UI.toast('Você gastou mais pontos de perícia do que tem.'); return desenhar(); }
      const a = novoAgente({ nome: st.nome, jogador: st.jogador || DB.user.nome, conceito: st.conceito, perfil: st.perfil, vocacao: st.vocacao, attrs: clone(st.attrs), distribuicao: st.distribuicao, nivel: 1, nex: 0, dedicada: st.dedicada });
      a.medieval = !!st.medieval;
      listaPericias(st).forEach(p => { if (p.id !== 'aptidao') a.pericias[p.id] = Object.assign({ d: 4, attr: p.attr, passo: 0 }, a.pericias[p.id], { d: st.per[p.id] }); });
      a.aptidoes = [{ area: st.apt.area, d: st.apt.d, attr: 'men', passo: 0 }];
      a.desc = Object.assign(a.desc, st.desc);
      try { const cn = JSON.parse(sessionStorage.getItem('o2-campNova') || 'null'); if (cn && cn.id) { a.campanhaId = cn.id; a.campanhaNome = cn.nome || ''; if (cn.daCampanha) Object.assign(a, Designar.LIMPO, { daCampanha: true, mestre: DB.user.uid, jogador: st.jogador || '' }); } sessionStorage.removeItem('o2-campNova'); } catch (e) {}
      aplicarMaximos(a, true);
      const id = await DB.add('agents', a);
      location.hash = '#/ficha/' + id;
      if (st.vocacao === 'Talentoso' || st.vocacao === 'Ocultista') setTimeout(() => UI.toast(st.vocacao === 'Talentoso' ? 'Talentoso: adicione uma habilidade do seu perfil na aba Habilidades.' : 'Ocultista: adicione uma habilidade paranormal ou um ritual.'), 800);
    };
  },

  // ---------- Portrait para stream ----------
  portrait(root, id) {
    document.body.classList.add('portrait-mode');
    const un = DB.watchDoc('agents/' + id, a => {
      if (!a) { root.innerHTML = ''; return; }
      const bar = (v, cor, rot) => `<div class="pb"><div class="fill" style="width:${v.m ? Math.max(0, Math.min(100, v.a / v.m * 100)) : 0}%;background:${cor}"></div><span>${rot} ${v.a}/${v.m}</span></div>`;
      root.innerHTML = `<div class="portrait">${UI.avatar(a.foto)}<div><h2>${esc(a.nome)}</h2>${bar(a.pv, 'var(--vida)', 'PV')}${bar(a.pd || { a: 0, m: 0 }, 'var(--det)', 'PD')}</div></div>`;
    });
    App.aoSair = () => { un(); document.body.classList.remove('portrait-mode'); };
  },
};

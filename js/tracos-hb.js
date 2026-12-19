// ===== Traços homebrew (com efeito automático opcional no ataque) =====
// O traço fica salvo na Homebrew (tipo "traco"). Quando é colocado numa arma ou ataque, uma CÓPIA vai junto
// (it.tracosHB / at.tracosHB): assim funciona para quem abrir a ficha e não quebra se o autor apagar o traço.
const TracosHB = {
  EFEITOS: [
    ['nenhum', 'Sem efeito automático'],
    ['passo', 'Passos no dado da perícia do ataque'],
    ['dado', 'Dado extra no teste de ataque'],
    ['bonus', 'Bônus fixo no teste de ataque'],
    ['dano', 'Bônus no dano'],
  ],
  ALVOS: [['arma', 'Armas'], ['armadura', 'Armaduras'], ['qualquer', 'Qualquer item']],
  _meus: [],

  novo() { return { nome: 'Novo traço', desc: '', alvo: 'arma', especial: false, efeito: { tipo: 'nenhum', valor: 1, dado: 4, quando: 'sempre', condicao: '' } }; },
  norm(t) { t = Object.assign(this.novo(), t || {}); t.efeito = Object.assign(this.novo().efeito, t.efeito || {}); return t; },

  async carregar() {
    try { this._meus = (await DB.query('homebrew', [['owner', '==', DB.user.uid]])).filter(h => h.tipo === 'traco').map(h => Object.assign(this.norm(h.dados), { hbId: h.id })); }
    catch (e) { this._meus = []; }
    return this._meus;
  },
  servePara(t, alvo) { return t.alvo === 'qualquer' || t.alvo === alvo; },

  // "+1 passo no teste · só quando: Contestado"
  textoEfeito(t) {
    const e = this.norm(t).efeito, v = num(e.valor), sv = (v >= 0 ? '+' : '') + v;
    const o = { passo: `${sv} passo${Math.abs(v) === 1 ? '' : 's'} no dado da perícia`, dado: `+1d${num(e.dado) || 4} no teste`, bonus: `${sv} no teste`, dano: `${sv} no dano` }[e.tipo];
    if (!o) return '';
    return o + (e.quando === 'perguntar' ? ` · só quando: ${e.condicao || 'condição'}` : ' · sempre');
  },
  tag(t) { const tx = this.textoEfeito(t); return `<span class="traco traco-hb" title="${esc((t.desc || '') + (tx ? ' (' + tx + ')' : ''))}">${esc(t.nome)}<small>HB</small></span>`; },
  corpo(t) {
    t = this.norm(t); const tx = this.textoEfeito(t);
    return `<div class="linha"><b>Serve para:</b> ${esc((this.ALVOS.find(x => x[0] === t.alvo) || [, ''])[1])}</div><div class="linha"><b>Tipo:</b> ${t.especial ? 'Especial (+1 de custo, conta no limite de 3)' : 'Comum (sem custo)'}</div>${tx ? `<div class="linha"><b>Efeito automático:</b> ${esc(tx)}</div>` : ''}${t.desc ? `<div style="margin-top:6px">${esc(t.desc)}</div>` : ''}`;
  },
  // Cópia que vai para dentro do item/ataque
  copia(t) { t = this.norm(t); return { hbId: t.hbId || '', nome: t.nome, desc: t.desc, alvo: t.alvo, especial: !!t.especial, efeito: clone(t.efeito) }; },

  editar(t, ok) {
    t = this.norm(t ? clone(t) : null); const novo = !t.nome || t.nome === 'Novo traço';
    const corpo = document.createElement('div');
    const desenhar = () => {
      const e = t.efeito, comV = e.tipo === 'passo' || e.tipo === 'bonus' || e.tipo === 'dano';
      corpo.innerHTML = `<div class="form-grid"><div class="fld"><label>Nome*</label><input class="w240" data-t="nome" value="${esc(t.nome)}"></div>
          <div class="fld"><label>Serve para</label><select class="w110" data-t="alvo">${this.ALVOS.map(([k, n]) => `<option value="${k}" ${t.alvo === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div class="fld"><label>Tipo</label><select class="w160" data-esp="1"><option value="0" ${!t.especial ? 'selected' : ''}>Comum (sem custo)</option><option value="1" ${t.especial ? 'selected' : ''}>Especial (+1 de custo)</option></select></div></div>
        <div class="fld" style="margin-top:6px"><label>Descrição</label><textarea data-t="desc" rows="3" placeholder="O que o traço faz, do jeito que está no seu material.">${esc(t.desc)}</textarea></div>
        <div class="sub-titulo" style="margin-top:12px">Efeito automático <small style="font-weight:400;color:#aaa">(opcional: a ficha aplica sozinha ao atacar)</small></div>
        <div class="form-grid"><div class="fld"><label>Efeito</label><select class="w240" data-e="tipo">${this.EFEITOS.map(([k, n]) => `<option value="${k}" ${e.tipo === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          ${comV ? `<div class="fld"><label>Quanto</label><input class="w60" type="number" data-e="valor" value="${num(e.valor)}"></div>` : ''}
          ${e.tipo === 'dado' ? `<div class="fld"><label>Dado</label><select class="w80" data-e="dado">${[4, 6, 8, 10, 12].map(d => `<option value="${d}" ${num(e.dado) === d ? 'selected' : ''}>d${d}</option>`).join('')}</select></div>` : ''}
          ${e.tipo !== 'nenhum' ? `<div class="fld"><label>Quando vale</label><select class="w160" data-e="quando"><option value="sempre" ${e.quando !== 'perguntar' ? 'selected' : ''}>Sempre</option><option value="perguntar" ${e.quando === 'perguntar' ? 'selected' : ''}>Perguntar na hora de rolar</option></select></div>` : ''}
          ${e.tipo !== 'nenhum' && e.quando === 'perguntar' ? `<div class="fld"><label>Nome da condição</label><input class="w160" data-e="condicao" value="${esc(e.condicao)}" placeholder="Ex.: Contestado"></div>` : ''}</div>
        ${e.tipo !== 'nenhum' ? `<div class="nota-regra" style="margin-top:8px">${e.quando === 'perguntar' ? `Ao clicar para atacar, a ficha pergunta <b>${esc(e.condicao || 'a condição')}?</b> e só aplica se você marcar.` : 'Vale em todo ataque com a arma que tiver este traço.'} ${e.tipo === 'passo' ? 'O passo sobe o dado da perícia (Luta, Pontaria…), até d12.' : ''}</div>` : ''}`;
      $$('[data-t]', corpo).forEach(i => i.oninput = i.onchange = () => { t[i.dataset.t] = i.value; if (i.tagName === 'SELECT') desenhar(); });
      $('[data-esp]', corpo).onchange = ev => { t.especial = ev.target.value === '1'; };
      $$('[data-e]', corpo).forEach(i => i.oninput = i.onchange = () => { const k = i.dataset.e; e[k] = (k === 'valor' || k === 'dado') ? num(i.value) : i.value; if (i.tagName === 'SELECT') desenhar(); });
    };
    desenhar();
    const m = UI.modal({ titulo: novo ? 'Novo traço homebrew' : 'Editar traço', corpo, rodape: `<button class="btn-txt cancel">Cancelar</button><button class="btn ok">${novo ? 'Criar' : 'Salvar'}</button>` });
    $('.cancel', m.el).onclick = () => m.fechar();
    $('.ok', m.el).onclick = () => {
      t.nome = String(t.nome || '').trim(); if (!t.nome) return UI.toast('Dê um nome ao traço.');
      if (t.efeito.quando === 'perguntar' && t.efeito.tipo !== 'nenhum' && !String(t.efeito.condicao || '').trim()) return UI.toast('Dê um nome para a condição (ex.: Contestado).');
      const d = clone(t); delete d.hbId; ok(d); m.fechar();
    };
  },

  // Cria na Homebrew e devolve com hbId (usado no botão "+ Criar traço" do item)
  criarNaHomebrew(alvo, aoCriar) {
    const t = this.novo(); t.alvo = alvo === 'armadura' ? 'armadura' : 'arma';
    this.editar(t, async d => {
      if (!(await Homebrew.podeCriar())) return;
      const id = await DB.add('homebrew', { owner: DB.user.uid, tipo: 'traco', criado: Date.now(), dados: d });
      const novo = Object.assign(this.norm(d), { hbId: id }); this._meus.push(novo); aoCriar(novo);
    });
  },

  // Seção de chips "Traços homebrew" num formulário (item ou ataque). lista = array de cópias no objeto.
  secao(host, alvo, obj, aoMudar) {
    obj.tracosHB = obj.tracosHB || [];
    const tem = t => obj.tracosHB.some(x => (t.hbId && x.hbId === t.hbId) || x.nome === t.nome);
    const alvoF = alvo === 'ataque' ? 'arma' : alvo;
    const desenhar = () => {
      const meus = this._meus.filter(t => this.servePara(t, alvoF));
      const fora = obj.tracosHB.filter(x => !meus.some(t => (t.hbId && x.hbId === t.hbId) || x.nome === t.nome));
      const todos = [...meus, ...fora];
      host.innerHTML = `<div class="sub-titulo">Traços homebrew <small style="font-weight:400;color:#aaa">(os seus, da página Homebrew)</small></div><div class="chips">${todos.map((t, i) => `<button class="${tem(t) ? 'on' : ''}" data-hb="${i}" title="${esc((t.desc || '') + (this.textoEfeito(t) ? ' (' + this.textoEfeito(t) + ')' : ''))}">${esc(t.nome)}${t.especial ? ' <small>+1</small>' : ''}</button>`).join('')}<button class="chip-novo" data-hbnovo="1">+ Criar traço</button></div>`;
      $$('[data-hb]', host).forEach(b => b.onclick = () => {
        const t = todos[+b.dataset.hb];
        if (tem(t)) obj.tracosHB = obj.tracosHB.filter(x => !((t.hbId && x.hbId === t.hbId) || x.nome === t.nome));
        else {
          if (t.especial && alvo !== 'ataque' && (obj.especiais || []).length + obj.tracosHB.filter(x => x.especial).length >= 3) return UI.toast('Máximo de 3 traços especiais.');
          obj.tracosHB.push(this.copia(t));
        }
        desenhar(); aoMudar && aoMudar();
      });
      $('[data-hbnovo]', host).onclick = () => this.criarNaHomebrew(alvoF, t => { if (this.servePara(t, alvoF)) obj.tracosHB.push(this.copia(t)); desenhar(); aoMudar && aoMudar(); });
    };
    desenhar();
    this.carregar().then(() => { if (host.isConnected) desenhar(); });
  },

  // Efeitos dos traços homebrew de um ataque, separados em "sempre" e "perguntar"
  efeitos(at) {
    const l = (at.tracosHB || []).map(t => this.norm(t)).filter(t => t.efeito.tipo !== 'nenhum');
    return { sempre: l.filter(t => t.efeito.quando !== 'perguntar'), perguntar: l.filter(t => t.efeito.quando === 'perguntar') };
  },
};

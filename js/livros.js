// ===== Livros (abas com capa, como no Sniff3r 1) =====
// Ídolo de Pedra = playtest alpha (conteúdo base). Contos da Vigília = playtest beta (cenário medieval).
const LIVROS = [
  { id: 'idolo', nome: 'A Maldição do Ídolo de Pedra', curto: 'Ídolo de Pedra', img: 'img/livros/idolo.jpg', nota: 'A Maldição do Ídolo de Pedra (playtest alpha): o conteúdo base do Ordem Paranormal 2, descrito com palavras próprias.' },
  { id: 'vigilia', nome: 'Contos da Vigília', curto: 'Contos da Vigília', img: 'img/livros/vigilia.jpg', nota: 'Contos da Vigília (playtest beta, cenário medieval): O Pântano dos Afogados e A Caverna de Cruachan, descrito com palavras próprias.' },
];
const livrosDe = x => (x && x.livros) || ['idolo'];
const doLivro = (x, l) => livrosDe(x).includes(l);

// Vocações usadas nas fichas prontas de Contos da Vigília (Viking e Aristocrata só existem lá)
VOCACOES.forEach(v => {
  if (['Aristocrata', 'Viking'].includes(v.nome)) v.livros = ['vigilia'];
  else if (['Ferreiro', 'Adestrador', 'Herborista', 'Professor', 'Explorador', 'Talentoso'].includes(v.nome)) v.livros = ['idolo', 'vigilia'];
});
// Habilidades das fichas prontas (Curandeiro só aparece lá)
HABILIDADES.forEach(h => {
  if (h.nome === 'Curandeiro') h.livros = ['vigilia'];
  else if (['Leitura de combate', 'Esquiva', 'Antecipação tática', 'Guardião', 'Ímpeto fervilhante'].includes(h.nome)) h.livros = ['idolo', 'vigilia'];
});
MEDIEVAIS.forEach(i => { i.livros = ['vigilia']; });
AMEACAS_BASE.forEach(a => { if (String(a.id || '').startsWith('beta-')) a.livros = ['vigilia']; });

// Livro escolhido (fica igual entre as telas até trocar de novo)
// Capa extra "Homebrew" (só nas telas de ameaças): mostra as ameaças homebrew da pessoa
const LIVRO_HB = { id: 'homebrew', nome: 'Homebrew', curto: 'Homebrew', img: 'img/livros/homebrew.jpg', nota: 'Homebrew: as ameaças que você criou na página Homebrew.' };
const Livros = {
  _atual: (() => { try { return localStorage.getItem('sniff3r2-livro') || 'idolo'; } catch (e) { return 'idolo'; } })(),
  // Telas sem a capa Homebrew (itens, habilidades, vocações, mecânicas) nunca começam nela
  get atual() { return this._atual === 'homebrew' ? 'idolo' : this._atual; },
  atualComHb() { return this._atual; },
  escolher(id) { this._atual = id; try { localStorage.setItem('sniff3r2-livro', id); } catch (e) {} },
  de(id) { return id === 'homebrew' ? LIVRO_HB : (LIVROS.find(l => l.id === id) || LIVROS[0]); },
};

// Abas com a capa de cada livro, como no Sniff3r 1
UI.fontes = function (sel, aoEscolher, comHomebrew) {
  const d = document.createElement('div'); d.className = 'fontes';
  const L = Livros.de(sel), lista = comHomebrew ? [...LIVROS, LIVRO_HB] : LIVROS;
  d.innerHTML = `<div class="fontes-trilho">${lista.map(l => `<button class="fonte capa ${l.id === sel ? 'on' : ''}" data-l="${l.id}" title="${esc(l.nome)}" aria-label="${esc(l.nome)}" style="background-image:url('${l.img}')"></button>`).join('')}</div><div class="fontes-nota">${esc(L.nota)}</div>`;
  $$('.fonte', d).forEach(b => b.onclick = () => { Livros.escolher(b.dataset.l); aoEscolher(b.dataset.l); });
  return d;
};

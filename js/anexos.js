// Anexos das fichas de investigação (imagens e PDFs).
// O plano gratuito do Firebase não tem Storage, então cada arquivo é guardado no próprio Firestore,
// dividido em partes: campaigns/{c}/anexos/{id} (dados do arquivo) e .../anexos/{id}/partes/{n} (pedaços em base64).
// Limites para não estourar o espaço gratuito (1 GB para o site todo):
const Anexos = {
  MAX_POR_FICHA: 10,
  MAX_ARQUIVO: 5 * 1024 * 1024,      // 5 MB por arquivo
  MAX_CAMPANHA: 50 * 1024 * 1024,    // 50 MB por campanha, somando tudo
  PARTE: 700000,                     // caracteres de base64 por documento (fica abaixo de 1 MB)
  _cache: new Map(),

  mb: b => (b / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB',
  ehImagem: a => /^image\//.test(a.tipo || ''),

  escolher() {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = 'image/*,application/pdf,.pdf';
      i.onchange = () => res([...i.files]); i.click();
    });
  },

  // Imagens são reduzidas (máx. 1600 px) para ocupar menos espaço; PDFs vão como estão
  async preparar(f) {
    const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
    if (!pdf && !/^image\//.test(f.type)) throw new Error('Só imagens e PDFs.');
    let url;
    if (pdf || f.type === 'image/gif') url = await new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = erro; r.readAsDataURL(f); });
    else url = await comprimirImagem(f, 1600);
    const b64 = url.slice(url.indexOf(',') + 1), tipo = pdf ? 'application/pdf' : (url.slice(5, url.indexOf(';')) || f.type);
    return { nome: f.name, tipo, b64, tamanho: Math.round(b64.length * 3 / 4) };
  },

  async usoCampanha(cid) {
    const l = await DB.query('campaigns/' + cid + '/anexos', []);
    return l.reduce((s, a) => s + (a.tamanho || 0), 0);
  },

  // Envia os arquivos escolhidos para a ficha de investigação "nota"
  async enviar(c, nota, files) {
    nota.anexos = nota.anexos || [];
    const vagas = this.MAX_POR_FICHA - nota.anexos.length;
    if (vagas <= 0) { UI.toast(`Cada ficha aceita até ${this.MAX_POR_FICHA} anexos.`); return 0; }
    if (files.length > vagas) { UI.toast(`Só cabem mais ${vagas} anexo(s) nesta ficha. Os outros foram ignorados.`); files = files.slice(0, vagas); }
    let uso = await this.usoCampanha(c.id), n = 0;
    for (const f of files) {
      let p; try { p = await this.preparar(f); } catch (e) { UI.toast(`${f.name}: ${e.message || 'não consegui ler o arquivo.'}`); continue; }
      if (p.tamanho > this.MAX_ARQUIVO) { UI.toast(`${f.name} tem ${this.mb(p.tamanho)}. O limite é ${this.mb(this.MAX_ARQUIVO)} por arquivo.`); continue; }
      if (uso + p.tamanho > this.MAX_CAMPANHA) { UI.toast(`Espaço da campanha cheio (${this.mb(uso)} de ${this.mb(this.MAX_CAMPANHA)}). Apague anexos antigos.`); break; }
      const id = DB.id(), partes = Math.ceil(p.b64.length / this.PARTE) || 1, base = 'campaigns/' + c.id + '/anexos/' + id;
      const meta = { nome: p.nome, tipo: p.tipo, tamanho: p.tamanho, partes, notaId: nota.id, visivel: !!nota.visivel, criado: Date.now() };
      try {
        UI.toast(`Enviando ${p.nome}…`);
        await DB.set(base, meta);
        for (let k = 0; k < partes; k++) await DB.set(base + '/partes/' + k, { d: p.b64.slice(k * this.PARTE, (k + 1) * this.PARTE) });
        nota.anexos.push({ id, nome: p.nome, tipo: p.tipo, tamanho: p.tamanho, partes });
        this._cache.set(id, 'data:' + p.tipo + ';base64,' + p.b64);
        uso += p.tamanho; n++;
      } catch (e) { UI.toast(`Não consegui enviar ${p.nome}: ${e.message || e}`); DB.del(base).catch(() => {}); }
    }
    return n;
  },

  // Monta o arquivo de volta a partir das partes (guarda em memória enquanto a página estiver aberta)
  async dataUrl(cid, a) {
    if (this._cache.has(a.id)) return this._cache.get(a.id);
    const base = 'campaigns/' + cid + '/anexos/' + a.id + '/partes/';
    const ps = await Promise.all(Array.from({ length: a.partes || 1 }, (_, k) => DB.get(base + k)));
    if (ps.some(x => !x)) throw new Error('arquivo incompleto');
    const url = 'data:' + a.tipo + ';base64,' + ps.map(x => x.d).join('');
    this._cache.set(a.id, url); return url;
  },
  blob(url) {
    const [cab, b64] = url.split(','), bin = atob(b64), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Blob([u8], { type: cab.slice(5, cab.indexOf(';')) });
  },
  async abrir(cid, a) {
    const w = window.open('', '_blank');   // abre já no clique para o navegador não bloquear
    try {
      const url = URL.createObjectURL(this.blob(await this.dataUrl(cid, a)));
      if (w) w.location.href = url;
      else { const l = document.createElement('a'); l.href = url; l.download = a.nome; l.click(); }
    } catch (e) { if (w) w.close(); UI.toast('Não consegui abrir o anexo: ' + (e.message || e)); }
  },

  async apagar(cid, a) {
    const base = 'campaigns/' + cid + '/anexos/' + a.id;
    for (let k = 0; k < (a.partes || 1); k++) await DB.del(base + '/partes/' + k).catch(() => {});
    await DB.del(base).catch(() => {}); this._cache.delete(a.id);
  },
  // Quando o mestre muda "Visível para jogadores", os anexos acompanham
  visibilidade(cid, nota) { (nota.anexos || []).forEach(a => DB.update('campaigns/' + cid + '/anexos/' + a.id, { visivel: !!nota.visivel }).catch(() => {})); },

  // Lista de anexos de uma ficha: miniaturas para imagens, cartõezinhos para PDFs
  desenhar(box, cid, nota, aoApagar) {
    const l = nota.anexos || []; box.innerHTML = '';
    if (!l.length) return;
    box.className = 'anexos';
    l.forEach(a => {
      const d = document.createElement('div'); d.className = 'anexo' + (this.ehImagem(a) ? ' img' : ' pdf'); d.title = a.nome + ' · ' + this.mb(a.tamanho || 0);
      d.innerHTML = this.ehImagem(a) ? `<div class="an-mini"><span>…</span></div><small>${esc(a.nome)}</small>` : `<div class="an-mini"><b>PDF</b></div><small>${esc(a.nome)}</small>`;
      if (aoApagar) { const x = document.createElement('button'); x.className = 'an-x'; x.title = 'Remover anexo'; x.innerHTML = IC.x; x.onclick = async e => { e.stopPropagation(); if (await UI.confirmar(`Remover o anexo <b>${esc(a.nome)}</b>?`, 'Remover', true)) aoApagar(a); }; d.appendChild(x); }
      d.onclick = () => this.abrir(cid, a);
      if (this.ehImagem(a)) this.dataUrl(cid, a).then(u => { const m = $('.an-mini', d); if (m) m.innerHTML = `<img src="${u}" alt="">`; }).catch(() => { const m = $('.an-mini', d); if (m) m.innerHTML = '<span>?</span>'; });
      box.appendChild(d);
    });
  },
};

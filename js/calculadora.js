// ===== Calculadora simples (pop-up da ficha) =====
// Conta digitada com + − × ÷ e parênteses. Não usa eval: tem um parser próprio.
const Calculadora = {
  _exp: '',        // expressão atual (interna, com . e * /)
  _feito: false,   // true logo depois de apertar "="

  // Avalia a expressão. Devolve número ou null se estiver incompleta/inválida.
  avaliar(txt) {
    const s = String(txt).replace(/,/g, '.').replace(/\s+/g, '');
    if (!s) return null;
    let i = 0;
    const abertos = (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length;
    const src = abertos > 0 ? s + ')'.repeat(abertos) : s; // fecha parênteses esquecidos
    const peek = () => src[i];
    const numero = () => {
      const m = src.slice(i).match(/^\d*\.?\d+|^\d+\.?/);
      if (!m) throw 0;
      i += m[0].length; return parseFloat(m[0]);
    };
    const fator = () => {
      const c = peek();
      if (c === '-') { i++; return -fator(); }
      if (c === '+') { i++; return fator(); }
      if (c === '(') { i++; const v = expr(); if (peek() !== ')') throw 0; i++; return v; }
      return numero();
    };
    const termo = () => {
      let v = fator();
      while (peek() === '*' || peek() === '/' || peek() === '(') {
        const op = peek() === '(' ? '*' : src[i++]; // "2(3)" vira 2×3
        const d = fator();
        v = op === '*' ? v * d : v / d;
      }
      return v;
    };
    const expr = () => {
      let v = termo();
      while (peek() === '+' || peek() === '-') { const op = src[i++]; const d = termo(); v = op === '+' ? v + d : v - d; }
      return v;
    };
    try {
      const v = expr();
      if (i !== src.length || !isFinite(v)) return null;
      return v;
    } catch (e) { return null; }
  },

  // Número -> texto bonito (vírgula decimal, sem lixo de ponto flutuante)
  formatar(v) {
    if (v === null || v === undefined) return '';
    const r = Math.round(v * 1e10) / 1e10;
    return String(r).replace('.', ',');
  },

  // Expressão interna -> como aparece na tela
  mostrar(exp) { return exp.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−').replace(/\./g, ','); },

  digitar(k) {
    let e = this._exp;
    const ultimo = e.slice(-1), ops = '+-*/';
    if (k === 'C') { this._exp = ''; this._feito = false; return; }
    if (k === '⌫') { this._exp = this._feito ? '' : e.slice(0, -1); this._feito = false; return; }
    if (k === '=') {
      const v = this.avaliar(e);
      if (v !== null) { this._exp = String(Math.round(v * 1e10) / 1e10); this._feito = true; }
      return;
    }
    if (this._feito) { // depois do "=": número começa conta nova, operador continua
      if (/[\d.(]/.test(k)) e = '';
      this._feito = false;
    }
    if (ops.includes(k)) {
      if (!e && k !== '-') return;                         // não começa com × ÷ +
      if (ultimo && ops.includes(ultimo)) e = e.slice(0, -1); // troca o operador
      if (e.slice(-1) === '(' && k !== '-') return;
    }
    if (k === '.') {
      const pedaco = e.split(/[+\-*/()]/).pop();
      if (pedaco.includes('.')) return;
      if (!pedaco) k = '0.';
    }
    if (k === ')') {
      const abertos = (e.match(/\(/g) || []).length - (e.match(/\)/g) || []).length;
      if (abertos <= 0 || (ultimo && ops.includes(ultimo)) || ultimo === '(') return;
    }
    this._exp = e + k;
  },

  modal() {
    const corpo = document.createElement('div');
    corpo.className = 'calc';
    const teclas = ['C', '(', ')', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '⌫', '0', '.', '='];
    const rot = { '/': '÷', '*': '×', '-': '−', '.': ',' };
    corpo.innerHTML = `<div class="calc-tela"><div class="calc-exp"></div><div class="calc-res"></div></div>
      <div class="calc-teclas">${teclas.map(t => `<button type="button" data-k="${t}" class="${'+-*/'.includes(t) ? 'op' : t === '=' ? 'igual' : t === 'C' || t === '⌫' || t === '(' || t === ')' ? 'fn' : ''}">${rot[t] || t}</button>`).join('')}</div>`;
    const m = UI.modal({ titulo: 'Calculadora', classe: 'pequeno calc-modal', corpo, aoFechar: () => document.removeEventListener('keydown', tecla) });
    const exp = $('.calc-exp', corpo), res = $('.calc-res', corpo);
    const desenhar = () => {
      exp.textContent = this.mostrar(this._exp) || '0';
      const v = this._feito ? null : this.avaliar(this._exp);
      res.textContent = v !== null && /[+\-*/(]/.test(this._exp.replace(/^-/, '')) ? '= ' + this.formatar(v) : '';
      exp.scrollLeft = exp.scrollWidth;
    };
    const apertar = k => { this.digitar(k); desenhar(); };
    $$('[data-k]', corpo).forEach(b => b.onclick = () => apertar(b.dataset.k));
    const mapa = { Enter: '=', '=': '=', Backspace: '⌫', Delete: 'C', ',': '.', x: '*', X: '*' };
    const tecla = e => {
      if (!document.body.contains(corpo)) return;
      const k = mapa[e.key] || e.key;
      if (/^[\d.+\-*/()=]$/.test(k) || k === '⌫' || k === 'C') {
        e.preventDefault(); apertar(k);
        const b = corpo.querySelector(`[data-k="${CSS.escape(k)}"]`);
        if (b) { b.classList.add('ativo'); setTimeout(() => b.classList.remove('ativo'), 120); }
      }
    };
    document.addEventListener('keydown', tecla);
    desenhar();
    return m;
  },
};

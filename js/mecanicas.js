// ===== Mecânicas Úteis do Ordem 2 (resumo com palavras próprias) =====
const Mecanicas = {
  _aba: 'Testes',
  pagina(root) {
    root.innerHTML = `<div class="wrap mec" style="max-width:900px">
      <h2 class="mec-h1">Mecânicas Úteis</h2>
      <p class="mec-sub">Resumo das regras do Ordem Paranormal 2 para consultar na mesa: o que já saiu nos playtests oficiais e, marcado como <span class="tag-hb">HB</span>, o que vem do documento de engenharia reversa da comunidade.</p>
      <div class="mec-host"></div></div>`;
    this.montar($('.mec-host', root));
    window.scrollTo(0, 0);
  },
  modal() {
    const corpo = document.createElement('div'); corpo.className = 'mec mec-modal';
    this.montar(corpo);
    UI.modal({ titulo: 'Mecânicas Úteis', corpo, classe: 'grande' });
  },
  montar(host) {
    const abas = ['Testes', 'Investigação', 'Combate', 'Personagem', 'Paranormal', 'Itens', 'Interlúdio'];
    host.innerHTML = `<div class="tabs grandes mec-tabs"></div><div class="mec-corpo"></div>`;
    const tabs = () => { const t = $('.mec-tabs', host); t.innerHTML = abas.map(a => `<button class="${a === this._aba ? 'on' : ''}">${a}</button>`).join(''); $$('button', t).forEach(b => b.onclick = () => { this._aba = b.textContent; tabs(); corpo(); }); };
    const corpo = () => { const c = $('.mec-corpo', host); c.innerHTML = this[{ Testes: 'testes', 'Investigação': 'investigacao', Combate: 'combate', Personagem: 'personagem', Paranormal: 'paranormal', Itens: 'itens', 'Interlúdio': 'interludio' }[this._aba]](); c.scrollTop = 0; };
    tabs(); corpo();
  },
  bloco(titulo, html) { return `<div class="mec-bloco"><h3>${titulo}</h3>${html}</div>`; },
  HB: '<span class="tag-hb">HB</span>',

  testes() {
    return `
    ${this.bloco('Como fazer um teste', `<p>O mestre diz qual <b>atributo</b> e qual <b>perícia</b> usar. Você rola o dado do atributo e o da perícia juntos e <b>soma</b>. Se o total for igual ou maior que a <b>DT</b>, você consegue. A DT padrão é <b>7</b>, salvo quando o texto diz outra.</p>
      <table class="mec-tab"><tr><th>Dado</th><th>Atributo</th><th>Perícia</th></tr>${[4, 6, 8, 10, 12].map(d => `<tr><td>d${d}</td><td>${ESCALA_ATRIBUTO[d]}</td><td>${ESCALA_PERICIA[d]}</td></tr>`).join('')}<tr><td>d20</td><td colspan="2">Só com o paranormal: capacidade sobre-humana.</td></tr></table>`)}
    ${this.bloco('Rolagem alta (RA) e rolagem baixa (RB)', `<p>Além da soma, importa o valor de cada dado. A <b>RA</b> é o maior valor que saiu e a <b>RB</b>, o menor — não importa o tamanho do dado. Se o d6 deu 6 e o d8 deu 3, a RA é 6 e a RB é 3. O dano de ataques, por exemplo, usa a RA (armado) ou a RB (desarmado).</p>`)}
    ${this.bloco('Críticos', `<p><b>Sucesso crítico:</b> dois ou mais dados com o mesmo valor, e esse valor é 6 ou mais. Você passa automaticamente e, numa investigação, ganha uma informação extra.</p>
      <p><b>Falha crítica:</b> todos os dados tiram 1. Você falha automaticamente e sofre um efeito extra (o mestre escolhe ou rola 1d8):</p>
      <table class="mec-tabela"><tr><th>1d8</th><th>Efeito</th></tr>${FALHA_CRITICA.map(([n, d], i) => `<tr><td>${i + 1}</td><td><b>${n}.</b> ${d}</td></tr>`).join('')}</table>`)}
    ${this.bloco('Modificando testes', `<ul class="mec-lista"><li><b>Dados bônus:</b> você pode rolar no máximo <b>4 dados</b> por teste e somar no máximo <b>3</b> (os maiores).</li>
      <li><b>Passos:</b> aumentar ou diminuir o passo troca o tamanho do dado: d4 &lt; d6 &lt; d8 &lt; d10 &lt; d12. Nada fica menor que d4; passar de d12 para d20 só com efeitos paranormais raros.</li>
      <li><b>Testes opostos:</b> cada lado rola o próprio teste e o maior vence.</li>
      <li><b>Ajuda:</b> gaste uma ação e escolha uma perícia coerente em que tenha pelo menos d6. O teste do aliado sobe um passo (sua perícia d6 ou d8) ou dois passos (d10 ou d12).</li>
      <li><b>Atributo puro:</b> quando o teste pede só um atributo, a ficha rola o dado dele duas vezes (regra das criaturas, usada aqui para agentes) ${this.HB}.</li></ul>`)}
    ${this.bloco('Cenas, rodadas e ações', `<p>Cada sessão é dividida em <b>cenas</b>, que começam e terminam quando o mestre diz. Por padrão o jogo flui livre; quando precisa de ordem, passa para <b>rodadas</b>, em que cada jogador tem sua vez (eles mesmos decidem a ordem; NPCs agem por último). Em cada rodada você faz <b>uma ação importante</b> e quantas ações menores fizerem sentido (falar algo curto, largar um objeto).</p>
      <p class="mec-obs">Na ficha, o botão "Fim de cena" esvazia o ímpeto, os marcadores de análise e zera os testes de lesão e trauma.</p>`)}`;
  },

  investigacao() {
    const acao = (n, t) => `<tr><td><b>${n}</b></td><td>${t}</td></tr>`;
    return `
    ${this.bloco('Cenas de investigação', `<p>O objetivo é desvendar um mistério. No começo, o mestre descreve o ambiente e cita os <b>pontos de interesse</b> (lugares, objetos, pessoas). Na sua vez, você usa uma ação de investigação; o ciclo se repete até o grupo parar — porque já tem pistas suficientes, porque não quer mais perder PD, ou porque algo interrompe…</p>
      <p>Cada ponto de interesse tem um quadro de informações por perícia: ao investigar, você diz qual perícia usa e o seu dado nela, e recebe as informações cuja DT seja igual ou menor que o valor do dado.</p>`)}
    ${this.bloco('Ações de investigação', `<table class="mec-tabela"><tr><th>Ação</th><th>O que faz</th></tr>
      ${acao('Investigar', 'Escolha um ponto de interesse: o mestre descreve e lista as perícias do quadro. Depois você pode <b>examinar</b> ou <b>interagir</b>.')}
      ${acao('· Examinar', 'Teste da perícia escolhida. Se o resultado alcançar a DT de uma informação nova, você a recebe. Se não receber nada novo, <b>perde 1 PD</b> pela frustração.')}
      ${acao('· Interagir', 'Descreva uma ação simples com o ponto (tirar o quadro da parede, abrir a gaveta). O mestre resolve pela descrição.')}
      ${acao('Recapitular', 'Interprete seu personagem repassando tudo o que o grupo já sabe. Se fizer sentido, teste de Intuição (DT 10): se passar, descobre uma pista nova. Uma vez por cena, depois de alguém conseguir.')}
      ${acao('Compartilhar', 'Explique uma pista para um aliado; ele faz Pesquisar (DT 10) como ação livre e, se passar, deduz uma pista nova. Uma vez por cena, depois de alguém conseguir.')}
      ${acao('Habilidades e itens', 'Alguns efeitos funcionam na investigação; o mestre decide quando outros também servem (normalmente um aumento de passo).')}</table>`)}
    ${this.bloco('Desafios de acesso', `<ul class="mec-lista">
      <li><b>Destrancar:</b> o mestre rola dados escondidos (a senha). Você posiciona a mesma quantidade de dados com os números que quiser e o mestre diz se cada um está alto, baixo ou exato. Tentativas por rodada conforme Crime: d4 = 1, d6 = 2, d8 = 3, d10 = 4, d12 = 5. Passou do limite da fechadura, ela emperra.</li>
      <li><b>Arrombar:</b> gaste 1 PV e teste Atletismo contra a DT do objeto. Se passar, some a RA; acumule até a pontuação alvo do objeto. Pode fazer barulho ou estragar o conteúdo.</li>
      <li><b>Hack técnico:</b> teste de Tecnologia e depois resolva uma conta em 10 segundos — quanto melhor o teste, mais fácil a conta.</li>
      <li><b>Hack social:</b> teste de Intuição e responda perguntas sobre o dono da senha. A cada 3 pontos acima da DT, uma chance extra.</li>
      <li><b>Alcançar:</b> do jeito seguro, duas ações seguidas com Acrobacia (falhou: dano igual à RB e recomeça); do jeito arriscado, uma ação com DT +3 (falhou: dano igual à RA).</li>
      <li><b>Sustentar:</b> gaste 1 PV e teste Atletismo; para continuar segurando, novo teste a cada rodada, um passo menor a cada vez.</li></ul>`)}`;
  },

  combate() {
    return `
    ${this.bloco('Combate', `<p><b>Corpo a corpo:</b> teste oposto de Luta. Quem vence causa dano igual à <b>RA</b> se estiver armado ou à <b>RB</b> se estiver desarmado, mais o bônus da arma.</p>
      <p><b>Esquiva:</b> quem só quer se defender rola Acrobacia contra a Luta do atacante com <b>+1d6</b>; se vencer, não sofre nem causa dano.</p>
      <p><b>Vários atacantes:</b> você só luta (ou se esquiva) contra um; os outros fazem Luta contra DT 7 para acertar.</p>
      <p><b>À distância / alvo vulnerável:</b> Pontaria contra DT 7; se passar, dano igual à RA mais o bônus da arma.</p>
      <p><b>Ordem das ações:</b> não há iniciativa rolada. Quem começou o conflito age primeiro e os lados se alternam; a rodada é dividida em fases (geral e de ataque). No escudo do mestre, o combate marca rodada, fase e quem já agiu.</p>`)}
    ${this.bloco('Pontos de armadura', `<p>${REGRAS_ARMADURA}</p>`)}
    ${this.bloco('Lesões (PV a 0)', `<p>Ao chegar a 0 PV, ou sofrer dano já com 0 PV, faça um teste de <b>Vigor</b> contra DT 7, +3 para cada teste desse tipo já feito na cena (7, 10, 13, 16…). Passou, continua agindo. No playtest simplificado, falhar é a morte; o jogo completo terá ferimentos permanentes e bônus por patamar.</p>`)}
    ${this.bloco('Traumas (PD a 0)', `<p>Ao chegar a 0 PD, ou sofrer dano emocional já com 0 PD, faça um teste de <b>Disciplina</b> contra DT 7, +3 por teste já feito na cena. No playtest simplificado, falhar é um colapso mental fatal; no jogo completo, morrer por PD fica mais difícil, mas existem traumas que acompanham o personagem para sempre.</p>`)}
    ${this.bloco('Presença perturbadora', `<p>No início da cena, quem vê a criatura sofre dano emocional (ex.: 1d8). Um teste de Disciplina contra a DT da criatura reduz o dano à metade, e personagens com NEX alto o bastante ficam imunes.</p>`)}`;
  },

  personagem() {
    return `
    ${this.bloco('Criação de personagem', `<ul class="mec-lista"><li><b>Conceito.</b> O esqueleto do personagem.</li><li><b>Perfil:</b> Executor, Analista ou Vigilante — como ele resolve problemas e a habilidade principal.</li><li><b>Vocação:</b> o que ele faz de melhor e uma habilidade especial.</li><li><b>Atributos:</b> Físico, Mente e Emoção começam em d6, com dois aumentos de passo no nível 1.</li><li><b>Perícias:</b> pontos iguais ao valor da Mente, mais 2 por nível; no nível 1, nada acima de d6.</li><li><b>PV e PD:</b> PV começa no valor do Físico e PD no da Emoção; a cada nível, conforme a distribuição: Forte 4 PV/2 PD, Equilibrado 3/3, Resoluto 2/4.</li></ul>`)}
    ${this.bloco('Perfis', Object.entries(PERFIS).map(([k, P]) => `<p><b style="color:${P.cor}">${k} — ${P.habilidade}.</b> ${esc(P.texto)}</p>`).join(''))}
    ${this.bloco('Nível e patamares ' + this.HB, `<table class="mec-tabela"><tr><th>Nível</th><th>Patamar</th><th>Ganha</th></tr>${TABELA_NIVEL.map(([n, t]) => `<tr><td>${n}</td><td>${patamarDe(n).nome}</td><td>${t}</td></tr>`).join('')}</table>
      <p class="mec-obs">Todo nível também dá PV e PD pela distribuição. Treinamento: aprender uma habilidade nova ou aprimorar uma conhecida (a do perfil pode ser aprimorada duas vezes, até o Máximo). O patamar limita o dado das perícias e dá bônus em testes de lesão e trauma.</p>`)}
    ${this.bloco('Vínculos', `<p>As pessoas que prendem o agente à vida fora da Ordem. Pelo que já foi mostrado, dá para fortalecer um vínculo por cena, o total de pontos de vínculo é limitado pela Emoção e, uma vez por sessão, você pode invocar um vínculo para um benefício poderoso. A aba Vínculos da ficha traz também as regras opcionais da comunidade.</p>`)}`;
  },

  paranormal() {
    return `
    ${this.bloco('NEX ' + this.HB, `<p>O NEX mede o poder paranormal, de 0% a 99%, como uma segunda barra de progressão. A cada 10% de NEX: <b>+2 PV e +2 PD</b>.</p><table class="mec-tabela"><tr><th>NEX</th><th>Benefício</th></tr>${TABELA_NEX.map(([n, t]) => `<tr><td>${n}%</td><td>${t}</td></tr>`).join('')}</table>
      <p class="mec-obs">Poder paranormal: aprender uma habilidade de elemento (ou, com afinidade, a versão de Afinidade de uma que já tem). Alterações de 20% e 40% são universais; depois dos 50% vêm do elemento da afinidade.</p>`)}
    ${this.bloco('Afinidade (NEX 50%) ' + this.HB, `<p>Escolha Sangue, Morte, Conhecimento ou Energia. Cada afinidade muda um atributo para cima e outro para baixo, dá uma habilidade própria e alterações em 60%, 80% e 99%, e reduz em 5 a PA dos rituais do elemento.</p><ul class="mec-lista">${ELEM_AFINIDADE.map(e => `<li><b>${e}:</b> ${AFINIDADE_ATTR[e]}</li>`).join('')}</ul>`)}
    ${this.bloco('Rituais ' + this.HB, `<p>Rituais não têm círculo: a complexidade está na <b>Pontuação Alvo (PA)</b>. A cada fase geral do combate, o conjurador gasta <b>1 PD</b> e faz <b>Ocultismo contra DT 10</b>. Passou: soma a RA na pontuação. Falhou: soma a RB e perde mais 2 PD. Ao alcançar a PA, o ritual acontece. Discente: +5 PA; verdadeiro: +10 PA.</p>
      <p>Mais conjuradores juntos chegam mais rápido. Você conhece rituais até a metade do valor da Mente. Afinidade elimina os componentes: −5 na PA dos rituais do elemento (−10 em NEX 99%).</p>`)}`;
  },

  itens() {
    return `
    ${this.bloco('Riqueza e espaços de compra ' + this.HB, `<p>Todo personagem tem uma <b>categoria de riqueza</b>: 1, +1 por patamar acima de Iniciante (Veterano +1, Elite +2, Lenda +3). Os <b>espaços de compra</b> são o dobro da riqueza: uma abstração do dinheiro para as despesas da missão. Itens do dia a dia custam 0; a maior parte do equipamento custa de 1 a 3.</p>
      <p><b>Limite de inventário:</b> você carrega itens até o valor do seu Físico (itens Grandes contam 2). Acima disso, fica sobrecarregado (−1 passo em Físico). O máximo absoluto é o dobro do Físico.</p>`)}
    ${this.bloco('Armas', `<table class="mec-tabela"><tr><th>Arma</th><th>Custo</th><th>Dano</th><th>Traços</th></tr>${ARMAS.map(a => `<tr><td><b>${a.nome}</b><br><small>${a.classe} · ${a.distancia ? 'distância' : 'corpo a corpo'}</small></td><td>${a.custo}</td><td>RA${a.bonus ? '+' + a.bonus : ''}</td><td>${a.tracos.join(', ') || '—'}</td></tr>`).join('')}</table>`)}
    ${this.bloco('Armaduras', `<table class="mec-tabela"><tr><th>Armadura</th><th>Custo</th><th>PA</th><th>Traços</th></tr>${ARMADURAS.map(a => `<tr><td><b>${a.nome}</b></td><td>${a.custo}</td><td>${a.pa}</td><td>${a.tracos.join(', ') || '—'}</td></tr>`).join('')}</table>`)}
    ${this.bloco('Traços', `<ul class="mec-lista">${Object.entries(TRACOS).map(([n, d]) => `<li><b>${n}:</b> ${d}</li>`).join('')}</ul><p style="margin-top:10px"><b>Traços especiais</b> (+1 de custo cada, máximo 3 por item):</p><ul class="mec-lista">${TRACOS_ESPECIAIS.map(t => `<li><b>${t.nome}:</b> ${t.desc}</li>`).join('')}</ul>`)}
    ${this.bloco('Munição', `<p>${esc(GERAIS.find(g => g.tipoItem === 'municao').desc)}</p>`)}`;
  },

  interludio() {
    return `
    <div class="mec-destaque">Em cada cena de interlúdio, cada personagem faz <b>duas</b> das ações abaixo ${this.HB}.</div>
    ${this.bloco('Ações de interlúdio', `<table class="mec-tabela"><tr><th>Ação</th><th>Efeito</th></tr>
      <tr><td><b>Descansar</b></td><td>Recupera PV igual ao seu nível (multiplicado pela qualidade do descanso, como no Ordem 1).</td></tr>
      <tr><td><b>Relaxar</b></td><td>Recupera PD igual ao seu nível (multiplicado pela qualidade do descanso). Se mais de um personagem relaxar na mesma cena, +1 por personagem extra.</td></tr>
      <tr><td><b>Consertar item</b></td><td>Conserta um item quebrado ou uma armadura, que volta ao máximo de pontos de armadura.</td></tr>
      <tr><td><b>Exercitar-se</b></td><td>Ganha 1d6 para somar em um teste de Físico até o fim da missão.</td></tr>
      <tr><td><b>Ler</b></td><td>Ganha 1d6 para somar em um teste de Mente até o fim da missão.</td></tr></table>`)}`;
  },
};

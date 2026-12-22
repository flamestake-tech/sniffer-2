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
    let livro = Livros.atual;
    host.innerHTML = `<div class="fs" style="margin-bottom:16px"></div><div class="tabs grandes mec-tabs"></div><div class="mec-corpo"></div>`;
    const fontes = () => { const fs = $('.fs', host); fs.innerHTML = ''; fs.appendChild(UI.fontes(livro, n => { livro = n; fontes(); tabs(); corpo(); })); };
    const tabs = () => { const t = $('.mec-tabs', host); t.style.display = livro === 'vigilia' ? 'none' : ''; t.innerHTML = abas.map(a => `<button class="${a === this._aba ? 'on' : ''}">${a}</button>`).join(''); $$('button', t).forEach(b => b.onclick = () => { this._aba = b.textContent; tabs(); corpo(); }); };
    const corpo = () => { const c = $('.mec-corpo', host); if (livro === 'vigilia') { c.innerHTML = this.beta(); c.scrollTop = 0; return; } if (!abas.includes(this._aba)) this._aba = 'Testes'; c.innerHTML = this[{ Testes: 'testes', 'Investigação': 'investigacao', Combate: 'combate', Personagem: 'personagem', Paranormal: 'paranormal', Itens: 'itens', 'Interlúdio': 'interludio', 'Beta (medieval)': 'beta' }[this._aba]](); c.scrollTop = 0; };
    fontes(); tabs(); corpo();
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
    ${this.bloco('Criação de personagem', `<ul class="mec-lista"><li><b>Conceito.</b> O esqueleto do personagem.</li><li><b>Perfil:</b> Executor, Analista ou Vigilante — como ele resolve problemas e a habilidade principal.</li><li><b>Vocação:</b> o que ele faz de melhor e uma habilidade especial.</li><li><b>Atributos:</b> Físico, Mente e Emoção começam em d6, com dois aumentos de passo no nível 1.</li><li><b>Perícias:</b> pontos iguais ao valor da Mente, mais 2 por nível; no nível 1, nada acima de d6.</li><li><b>PV e PD:</b> PV começa no valor do Físico e PD no da Emoção; a cada nível, conforme a distribuição: Forte 4 PV/2 PD, Equilibrado 3/3, Resoluto 2/4, ou Personalizado (você escolhe quanto ganha por nível, na ficha).</li></ul>`)}
    ${this.bloco('Perfis', Object.entries(PERFIS).map(([k, P]) => `<p><b style="color:${P.cor}">${k} — ${P.habilidade}.</b> ${esc(P.texto)}</p>`).join(''))}
    ${this.bloco('Nível e patamares ' + this.HB, `<table class="mec-tabela"><tr><th>Nível</th><th>Patamar</th><th>Ganha</th></tr>${TABELA_NIVEL.map(([n, t]) => `<tr><td>${n}</td><td>${patamarDe(n).nome}</td><td>${t}</td></tr>`).join('')}</table>
      <p class="mec-obs">Todo nível também dá PV e PD pela distribuição. Treinamento: aprender uma habilidade nova ou aprimorar uma conhecida (a do perfil pode ser aprimorada duas vezes, até o Máximo). O patamar limita o dado das perícias e dá bônus em testes de lesão e trauma.</p>`)}
    ${this.bloco('Vínculos', `<p>As pessoas que prendem o agente à vida fora da Ordem. Pelo que já foi mostrado, dá para fortalecer um vínculo por cena, o total de pontos de vínculo é limitado pela Emoção e, uma vez por sessão, você pode invocar um vínculo para um benefício poderoso. A aba Vínculos da ficha traz também as regras opcionais da comunidade.</p>`)}`;
  },

  paranormal() {
    return `
    ${this.bloco('NEX ' + this.HB, `<p>O NEX mede o poder paranormal, de 0% a 99%, como uma segunda barra de progressão, e sobe de 5 em 5%. A cada 10% de NEX: <b>+2 PV e +2 PD</b>.</p><table class="mec-tabela"><tr><th>NEX</th><th>Benefício</th></tr>${TABELA_NEX.map(([n, t]) => `<tr><td>${n}%</td><td>${t}</td></tr>`).join('')}</table>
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

  // Playtest beta (Contos da Vigília: O Pântano dos Afogados e A Caverna de Cruachan)
  beta() {
    const t = (cab, linhas) => `<table class="mec-tabela"><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr>${linhas.map(l => `<tr>${l.map((c, i) => `<td>${i ? c : '<b>' + c + '</b>'}</td>`).join('')}</tr>`).join('')}</table>`;
    return `<p class="mec-intro">Regras novas ou mudadas no <b>playtest beta</b> (livro <i>Contos da Vigília</i>, cenário medieval). Onde conflitar com as regras do Ídolo de Pedra, estas são as mais recentes.</p>
    ${this.bloco('Perícias do cenário medieval', `<p>Use a chave <b>Perícias medievais</b> embaixo das perícias da ficha. Entram <b>Animais</b> (Emoção: manejar e acalmar animais, cavalgar), <b>Inspecionar</b> (Mente: examinar documentos e evidências) e <b>Ofício</b> (Mente: fabricar e consertar itens; no livro também aparece como Metalurgia). Saem Máquinas, Pesquisar e Tecnologia. Ocultismo também aparece como Bruxaria.</p>
      <p>Áreas de <b>Aptidão</b>: Artes, <b>Erudição</b> (conhecimento formal; com d6 ou mais o personagem sabe ler, abaixo disso é analfabeto), <b>Folclore</b> (costumes e lendas), <b>Guerra</b> (estratégia militar), <b>Nobreza</b> (etiqueta, leis, heráldica) e <b>Religião</b> (deuses, mitos, cerimônias).</p>
      <p><b>Vocações das fichas prontas:</b> Ferreira (Segredo do aço), Adestrador (parceiro animal — o lobo Espectro dá +d6 nos ataques corpo a corpo), Herborista (Arsenal de herborista), Professor (Mentoria), Explorador, Viking (Sorrateiro), Talentosa e Aristocrata (Herança). Todas estão na lista de vocações da ficha; Viking e Aristocrata são os nomes medievais de Infiltrador e Magnata.</p>
      <p><b>Habilidades nas fichas prontas:</b> Leitura de combate e Curandeiro (Analista), Esquiva, Antecipação tática e Guardiã (Vigilante), Ímpeto fervilhante (Executor) e Plano estratégico. Na criação de personagem do beta, a barra de ímpeto aparece com 5 espaços.</p>`)}
    ${this.bloco('Ajuda', `<p>Gaste uma ação e escolha uma perícia coerente em que você tenha pelo menos d6. O aliado recebe <b>um aumento de passo</b> se a sua perícia for d6 ou d8, ou <b>dois</b> se for d10 ou d12.</p>`)}
    ${this.bloco('Combate: fases', `<p>Cada rodada tem três fases, nesta ordem: <b>geral</b> (qualquer ação que não seja ataque), <b>ataques à distância</b> e <b>ataques corpo a corpo</b> (inclui manobras). Quem age numa fase não age nas seguintes (salvo efeitos como Prontidão). Ações da mesma fase acontecem ao mesmo tempo: se dois se atacam à distância, os dois tiros acontecem, mesmo que um derrube o outro.</p>
      <p><b>DT de ataque:</b> 7 (+3 em alcance longo). Dano = RA + bônus da arma. Atirar em quem está em corpo a corpo: duas reduções de passo (ou role 1d6: ímpar acerta quem lutava com o alvo). Dois personagens que se atacam corpo a corpo fazem um teste oposto; empate, os dois acertam (se ambos tirarem 7+).</p>`)}
    ${this.bloco('Ações gerais de combate', t(['Ação', 'Efeito'], [
      ['Atrapalhar', 'Perícia coerente contra a Percepção do alvo em alcance curto. Se vencer, ele tem −1 passo em todos os testes até o fim da rodada.'],
      ['Defender-se', 'Acrobacia +1d6 (ou Luta, contra ataque corpo a corpo) oposto a um ataque escolhido antes da rolagem. Se vencer, não sofre dano (nem causa).'],
      ['Erguer-se', 'Levanta se estiver caído. Também pode ser ação livre, com −1 passo em todos os testes da rodada.'],
      ['Fintar', 'Enganação contra Intuição do alvo. Se vencer, dois aumentos de passo no próximo ataque contra ele (até o fim da próxima rodada).'],
      ['Jogar-se no chão', 'Ação livre. Fica caído a partir da próxima rodada.'],
      ['Mirar', 'Na próxima rodada, +1d6 em ataques à distância contra o alvo.'],
      ['Preparar', 'Declare uma ação e o gatilho. Se o gatilho acontecer na rodada, a ação ocorre antes dele; se não, perde a ação.'],
      ['Sacar ou guardar', 'Também pode ser ação livre, com −1 passo nos testes da rodada.'],
    ]))}
    ${this.bloco('Manobras (corpo a corpo)', `<p>Teste de ataque oposto a Acrobacia ou Luta do alvo. Vencendo por <b>5 ou mais</b>, o efeito melhora.</p>` + t(['Manobra', 'Efeito', 'Vencendo por 5+'], [
      ['Agarrar', 'Alvo imóvel, −1 passo em ataques e só ataca com armas pequenas. Você pode trocar ataques por apertar (dano RA).', '—'],
      ['Derrubar', 'Alvo fica caído.', 'Também sofre dano igual à sua RB.'],
      ['Desarmar', 'Alvo derruba um item empunhado.', 'Você pega o item ou o arremessa.'],
      ['Empurrar', 'Alvo vai alguns metros para trás.', 'Fica desequilibrado: −1 passo no próximo teste.'],
      ['Quebrar', 'Causa o dano do ataque num item do alvo.', '—'],
    ]))}
    ${this.bloco('Situações de combate', `<ul class="mec-lista"><li><b>Caído:</b> −1 passo em testes físicos (inclui Luta); ataques corpo a corpo contra ele têm +1 passo; à distância, DT +3. Levantar: uma ação, ou ação livre com −1 passo na rodada.</li>
      <li><b>Cobertura leve:</b> DT +3 para te acertar. <b>Total:</b> não pode ser atacado.</li>
      <li><b>Ocultação leve</b> (penumbra, neblina): inimigos −1 passo para te atacar. <b>Total</b> (escuridão): −2 passos.</li>
      <li><b>Vantagem tática</b> (alvo caído, posição elevada…): +1 passo no ataque.</li>
      <li><b>Pontos de armadura:</b> ao sofrer dano, gaste 1 PA (só 1) como ação livre para reduzir o dano em 10. Neste playtest, PA gastos não voltam.</li></ul>`)}
    ${this.bloco('Lesão (PV a 0)', `<p>Ao chegar a 0 PV (ou perder PV já com 0): <b>Físico + Vigor</b> contra DT 7, +3 por teste de lesão já feito na cena.</p>` + t(['Resultado', 'Consequência'], [
      ['Sucesso crítico', 'Recupera 1 PV e sai de inconsciente/moribundo.'], ['Sucesso', 'Fica <b>inconsciente e moribundo</b>.'], ['Falha', 'Role na tabela de lesão.'], ['Falha crítica', 'Morre.'],
    ]) + `<p style="margin-top:8px"><b>Moribundo:</b> no fim de cada rodada (menos a primeira), faça um <b>teste de morte</b> (mesmo teste, DT continuando a subir). Na ficha, o botão "Rolar tabela de lesão" aparece quando o agente está com 0 PV.</p>
      <p><b>Tabela de lesão:</b> 1d20, +1 por patamar acima de Iniciante. Os efeitos de 10 a 18 são permanentes (se repetir, role de novo, menos Laceração). Sobreviveu e estava moribundo: sai dessa condição. No fim da cena, com 0 PV, recupera 1 PV.</p>` + t(['1d20', 'Lesão'], TABELA_LESAO.map(([max, nome, ef], i) => [`${i ? TABELA_LESAO[i - 1][0] + 1 : 1}${max === 99 ? '+' : max === (i ? TABELA_LESAO[i - 1][0] + 1 : 1) ? '' : '–' + max}`, `<b>${nome}.</b> ${ef}`]))
      + `<p style="margin-top:8px"><b>Dano não letal</b> (socos, chutes): anote separado. Se chegar a 0 PV com dano não letal na soma, +1d6 no teste e, se rolar lesão, rola 2d20 e fica com o melhor. Trocar letal por não letal (ou o contrário) custa duas reduções de passo no ataque.</p>`)}
    ${this.bloco('Trauma (PD a 0)', `<p>Ao chegar a 0 PD por um efeito externo (ou sofrer dano emocional já com 0): <b>Emoção + Disciplina</b> contra DT 7, +3 por teste de trauma já feito na cena. Passou: nada acontece. Falhou: 1d20 na tabela (+1 por patamar acima de Iniciante). Os efeitos de 5 a 14 duram até serem curados; se repetir, role de novo.</p>` + t(['1d20', 'Trauma'], [
      ['1–4', '<b>Colapso total.</b> A mente sucumbe; o corpo vive, mas vira uma casca vazia. Hora de um personagem novo.'],
      ['5–6', '<b>Estresse pós-traumático.</b> Todo dano emocional que você sofre aumenta em +1.'],
      ['7–8', '<b>Degradação cognitiva.</b> −1 em Mente.'],
      ['9–10', '<b>Mácula psíquica.</b> −1 em Emoção.'],
      ['11–12', '<b>Chaga da alma.</b> Perde 2 PD (máximo).'],
      ['13–14', '<b>Retração defensiva.</b> −2 em Persuasão e Intuição.'],
      ['15–17', '<b>Pânico.</b> Recebe um dado de pavor.'],
      ['18–19', '<b>Estupor catatônico.</b> Perde a ação da próxima rodada.'],
      ['20+', '<b>Injeção de ânimo.</b> Sem sequelas e recupera 1 PD.'],
    ]))}
    ${this.bloco('Dado de pavor', `<p>Efeitos de medo dão um <b>d6 de pavor</b> (recebeu de novo, sobe um passo). Ele rola junto em todo teste, não soma e <b>anula os dados menores que ele</b>; se anular todos, é falha crítica. Tirou 1: o medo acaba. <b>Controlar:</b> 1 PD antes do teste para −1 passo. <b>Abraçar:</b> 5 PD antes do teste para virar um dado bônus. Na ficha, fica no bloco PAVOR, abaixo de PV e PD.</p>`)}
    ${this.bloco('Relações (vínculos)', `<p>Para <b>invocar</b> uma relação, descreva o que sente pela pessoa e como isso te ajuda a seguir em frente. Cada relação pode ser invocada <b>uma vez por missão</b>. Escolha um benefício do grau dela (na ficha, o grau é o número de bolinhas do vínculo):</p>` + t(['Grau', 'Benefícios'], [
      ['1 · Afinidade', '+1d6 num teste ligado à pessoa; ou, ao ajudá-la, +1d6 no teste dela (além do aumento de passo).'],
      ['2 · Vínculo', '+1d8 num teste ligado à pessoa; ou +1d8 ao ajudá-la; ou gastar uma ação motivando a pessoa: ela recupera 2d4 PD.'],
      ['3 · Devoção', '+1d12 num teste ligado à pessoa; ou +1d12 ao ajudá-la; ou motivá-la: recupera 2d6 PD; ou, se ela estiver em perigo, uma ação extra no turno, para ajudá-la.'],
    ]))}
    ${this.bloco('Perseguição', `<p>Dura um número fixo de rodadas; cada um acumula <b>pontos de avanço (PA)</b>. Quem não tiver os PA exigidos no fim de certas rodadas é alcançado.</p><ul class="mec-lista">
      <li><b>Fôlego:</b> no início, receba d6 iguais à metade do seu Vigor (Vigor d6 = 3d6). Use como dados bônus em testes de avançar.</li>
      <li><b>Avançar:</b> Atletismo DT 10. Passou: ganha PA igual à RA; falhou: igual à RB. Outras perícias justificadas valem uma vez cada.</li>
      <li><b>Esforço extra:</b> +1 passo no avanço, mas perde 1d4 PV (2d4 na segunda vez, 3d4 na terceira…).</li>
      <li><b>Carregar outro:</b> avança com −1 passo levando um aliado; ele fica com os mesmos PA que você.</li>
      <li><b>Recuperar fôlego:</b> recupera dois dados de fôlego. <b>Sacrifício:</b> não avança, mas dá +1d6 no avanço dos aliados.</li></ul>`)}
    ${this.bloco('Desafios de ação', `<ul class="mec-lista"><li><b>Equilíbrio:</b> role 2d10 e compare: iguais ou com 1 de diferença, você se equilibra; senão, começa a cair. Você tem dados de equilíbrio (d4) iguais à metade da Acrobacia, que pode somar a um dos d10. Dados usados não voltam até o fim da travessia.</li>
      <li><b>Alcançar com segurança:</b> duas ações seguidas, cada uma com Acrobacia; falhou em qualquer uma, sofre dano igual à RB e recomeça. <b>Arriscado:</b> uma ação, Acrobacia com DT +3; falhou, sofre dano igual à RA.</li>
      <li><b>Sustentar:</b> 1 PV e Atletismo para mover algo pesado; a cada rodada, novo teste com −1 passo acumulado.</li>
      <li><b>Arrombar:</b> 1 PV e Atletismo contra a DT do objeto; passou, acumula a RA até a pontuação alvo. Pode fazer barulho ou danificar o conteúdo.</li>
      <li><b>Destrancar:</b> o mestre rola a "senha" em segredo; você posiciona os dados e ele responde baixo/alto/exato. Tentativas por rodada pelo Crime (d4 = 1 … d12 = 5), até o limite da fechadura.</li></ul>`)}
    ${this.bloco('Investigação', `<ul class="mec-lista"><li><b>Recapitular:</b> interprete o personagem relembrando as pistas e faça Intuição DT 10 para uma pista nova (uma vez por cena, depois de alguém passar).</li>
      <li><b>Compartilhar:</b> explique uma pista a um aliado; ele faz Pesquisar (ou Inspecionar, no medieval) DT 10 como ação livre para deduzir outra (uma vez por cena).</li>
      <li><b>Examinar</b> sem informação nova: perde 1 PD.</li></ul>`)}
    ${this.bloco('Itens do cenário medieval', `<p>Estão no catálogo de itens da ficha, na capa de <b>Contos da Vigília</b>: martelo de forja, gládio, corselete de couro, elmo de legionário, cota de malha, tenaz, bálsamo de confrei, aljava, runa de proteção, tocha dourada e balista. As criaturas (afogado, aughisk, cria da floresta e Ellén Trechend) estão em Ameaças, também na capa de Contos da Vigília.</p>`)}`;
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

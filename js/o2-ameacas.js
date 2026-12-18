// ===== Bestiário do Ordem 2 =====
// Criaturas usam Físico, Mente e Emoção e perícias como os agentes. Os PV também funcionam como pontuação alvo:
// medem a resistência e a dificuldade do combate (parecido com o antigo VD).
// Ataques trazem o teste (ex.: "2d8") e o dano (ex.: "RA+2").
function novaAmeaca() {
  return {
    nome: 'Nova ameaça', elemento: 'Sangue', tipo: 'Criatura', imagem: '', pv: 20,
    attrs: { fis: 6, men: 6, emo: 6 }, pericias: [], ataques: [], habilidades: [],
    presenca: { dano: '', dt: 7, nex: 0 }, resistencias: '', vulnerabilidades: '', desc: '', fonte: '',
  };
}
const AMEACAS_BASE = [
  { id: 'base-zumbi-de-sangue', img: 'zumbi-de-sangue', nome: 'Zumbi de Sangue', elemento: 'Sangue', tipo: 'Criatura', pv: 20,
    attrs: { fis: 8, men: 4, emo: 6 }, pericias: [['Atletismo', 8], ['Luta', 8], ['Vigor', 8]],
    ataques: [{ nome: 'Garras', teste: '2d8', dano: 'RA+2', desc: '' }],
    presenca: { dano: '1d4', dt: 7, nex: 20 },
    habilidades: [{ nome: 'Garra de sangue', desc: 'Ao atacar com as garras, o zumbi pode fazer dois ataques. Se fizer, cada um soma a RB (em vez da RA) no dano.' }],
    desc: 'Um corpo tomado pelo Sangue, movido por fome e fúria. É a criatura mais comum — e mesmo assim, um único zumbi pode estraçalhar um grupo despreparado.' },
  { id: 'base-succ', img: 'succ', nome: 'Succ', elemento: 'Morte', tipo: 'Criatura', pv: 40,
    attrs: { fis: 8, men: 4, emo: 6 }, pericias: [['Atletismo', 8], ['Luta', 8]],
    ataques: [{ nome: 'Sugada mortal', teste: '2d8', dano: 'RA+5', desc: 'Gasta uma ação. Teste oposto: Vigor do alvo contra este teste. Quem falhar sofre RA+5 de dano e −1 passo em Físico até o fim da cena.' }],
    presenca: { dano: '1d8', dt: 7, nex: 35 },
    habilidades: [{ nome: 'Sugada mortal', desc: 'O Succ pode gastar uma ação para sugar o ar dos pulmões de um personagem (veja o ataque).' }],
    desc: 'Uma criatura que se alimenta do fôlego das vítimas, deixando-as fracas e sem ar.' },
  { id: 'base-espreitador', img: 'espreitador', nome: 'Espreitador', elemento: 'Conhecimento', tipo: 'Criatura', pv: 120,
    attrs: { fis: 6, men: 10, emo: 8 }, pericias: [['Luta', 6]],
    ataques: [{ nome: 'Garra', teste: '2d6', dano: 'RA', desc: '' }],
    presenca: { dano: '2d8', dt: 10, nex: 55 },
    habilidades: [
      { nome: 'Devorados', desc: 'No início do combate, o Espreitador invoca uma cópia devorada de cada personagem que observou. A cópia usa as estatísticas do alvo, mas com metade dos PV e PD.' },
      { nome: 'Devorar sono', desc: 'Um personagem faz um teste oposto de Disciplina contra a Emoção do Espreitador. Se falhar, sofre redução de passo em Físico até o fim da cena (acumula).' },
    ],
    desc: 'Observa por muito tempo antes de agir. Quando finalmente ataca, já sabe tudo sobre as vítimas — inclusive como imitá-las.' },
  { id: 'base-ciborgue', img: 'ciborgue', nome: 'Ciborgue', elemento: 'Energia', tipo: 'Criatura', pv: 80,
    attrs: { fis: 10, men: 6, emo: 6 }, pericias: [['Atletismo', 10], ['Luta', 10], ['Pontaria', 10], ['Vigor', 8]],
    ataques: [
      { nome: 'Braço laminado ALPHA', teste: '2d10', dano: 'RA+5', desc: 'Estado Alpha: pode fazer dois ataques; se fizer, soma a RB no dano.' },
      { nome: 'Punho energizado BETA', teste: '2d10', dano: 'RA+2', desc: 'Estado Beta: investida contra um personagem; se acertar, derruba o alvo.' },
      { nome: 'Canhão GAMA', teste: '2d10+1d6', dano: 'RA+5', desc: 'Estado Gama: mira na fase geral e dispara na fase de ataque à distância, com +1d6.' },
      { nome: 'Raio energético DELTA', teste: '2d10', dano: 'RA+2', desc: '' },
    ],
    presenca: { dano: '2d6', dt: 10, nex: 45 },
    habilidades: [{ nome: 'Estados', desc: 'No início da fase geral de cada turno, o ciborgue troca entre 4 estados (o mestre define como desativar cada um): Alpha (dois ataques de braço laminado com RB no dano), Beta (investida que derruba), Gama (mira e dispara o canhão com +1d6) e Delta (barreira protetiva com vida igual a RA+3 de uma rolagem de Vigor).' }],
    desc: 'Metade máquina, metade Outro Lado. Alterna entre modos de combate como um programa rodando rotinas de ataque.' },
  { id: 'base-sniff3r', img: 'sniff3r', nome: 'Sniff3r', elemento: 'Energia', tipo: 'Criatura', pv: 60, hb: true,
    attrs: { fis: 6, men: 10, emo: 8 }, pericias: [['Furtividade', 10], ['Tecnologia', 12], ['Percepção', 8], ['Luta', 8]],
    ataques: [
      { nome: 'Chicote de fibra ótica', teste: '1d6+1d8', dano: 'RA+2', desc: 'Dano de Energia. Se acertar, o alvo tem uma redução de passo em Tecnologia e Ocultismo até o fim da próxima rodada.' },
      { nome: 'Extrair dados', teste: '1d10+1d12', dano: '1d6', desc: 'Alcance curto. Teste oposto: Disciplina do alvo (ou Tecnologia, se for um aparelho) contra este teste. Se o alvo perder, o Sniff3r rouba um Fragmento de Dado e o alvo sofre 1d6 de dano emocional, esquecendo aquele dado até o fim da cena.' },
    ],
    presenca: { dano: '1d8', dt: 7, nex: 35 },
    habilidades: [
      { nome: 'Fragmentos de dado', desc: 'Cada fragmento roubado (senha, lembrança recente, função de um item ou ritual, pista da missão) dá +1d4 nos ataques de Energia do Sniff3r, até 3 fragmentos.' },
      { nome: 'Salto de rede', desc: 'Some em faíscas e reaparece saindo de qualquer aparelho, tomada, tela ou cabo em alcance médio.' },
      { nome: 'Interferência estática', desc: 'Uma vez por rodada, quando alguém em alcance curto faz um teste de Tecnologia ou Percepção, ou usa um aparelho eletrônico, o teste sofre uma redução de passo.' },
      { nome: 'Sobrecarregar', desc: 'Ao chegar a 0 PV, solta um pulso: todos em alcance curto fazem Acrobacia (DT 10) ou sofrem 2d6 de dano de Energia. Aparelhos próximos apagam por 1d4 rodadas e os fragmentos roubados voltam como flashes para as vítimas.' },
    ],
    desc: 'O Sniff3r, ou Desfragmentador, é a criatura de Energia homebrew que dá nome ao site, aqui adaptada ao Ordem 2. Nasceu do medo de ter os próprios dados expostos e se manifesta como um vulto de metal e fibra ótica com uma tela roxa no lugar do rosto. Não quer matar: quer coletar.',
    fonte: 'Homebrew do Sniff3r (adaptada para o Ordem 2)' },
].map(a => Object.assign(novaAmeaca(), a, { base: true, fonte: a.fonte || 'Engenharia reversa do Ordem 2' }));

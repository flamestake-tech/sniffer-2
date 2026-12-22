// ===== Regras do Ordem Paranormal 2 usadas pela ficha =====
// Base: playtest oficial (Ato 1 e 2) + documento "Engenharia reversa do Ordem 2" (v4, da comunidade).
// Textos resumidos com palavras próprias. Conteúdo marcado como homebrew (hb) é especulativo, não oficial.

const ATRIBUTOS = [
  { id: 'fis', sigla: 'FÍS', nome: 'Físico', desc: 'Força muscular, coordenação, velocidade e fôlego: a capacidade do corpo.' },
  { id: 'men', sigla: 'MEN', nome: 'Mente', desc: 'Raciocínio, estudo e percepção: a capacidade intelectual e sensorial.' },
  { id: 'emo', sigla: 'EMO', nome: 'Emoção', desc: 'Força de vontade, magnetismo e instinto: a capacidade psicossocial.' },
];
const ATTR_NOME = { fis: 'Físico', men: 'Mente', emo: 'Emoção' };

// Escala de dados: d4 < d6 < d8 < d10 < d12 (< d20 só com o paranormal)
const DADOS = [4, 6, 8, 10, 12, 20];
const ESCALA_ATRIBUTO = { 4: 'Abaixo da média', 6: 'Média humana', 8: 'Acima da média', 10: 'Muito acima da média', 12: 'Ápice humano', 20: 'Sobre-humano' };
const ESCALA_PERICIA = { 4: 'Destreinado', 6: 'Treinado', 8: 'Especialista', 10: 'Mestre', 12: 'Grão-mestre', 20: 'Sobre-humano' };
const dTxt = f => 'd' + (num(f) || 4);
// Sobe ou desce n passos (d4 é o mínimo; acima de d12 só com "permitirD20")
function passoDado(f, n, permitirD20) {
  const lista = permitirD20 ? DADOS : DADOS.slice(0, 5);
  let i = lista.indexOf(num(f)); if (i < 0) i = lista.findIndex(x => x >= num(f)); if (i < 0) i = lista.length - 1;
  return lista[Math.max(0, Math.min(lista.length - 1, i + (n || 0)))];
}
const idxDado = f => Math.max(0, DADOS.indexOf(num(f)));

// 20 perícias (playtest). Aptidão tem áreas de conhecimento.
const PERICIAS = [
  ['acrobacia', 'Acrobacia', 'fis', 'Ginástica, parkour, equilíbrio, andar de skate ou patins. Também usada para se esquivar de ataques.'],
  ['aptidao', 'Aptidão', 'men', 'Conhecimento em um campo específico. Escolha a área: Artes, Atualidades, Burocracia, Exatas, Humanas ou Tática.'],
  ['atletismo', 'Atletismo', 'fis', 'Correr, saltar, escalar, nadar, remar, arrombar e sustentar peso.'],
  ['crime', 'Crime', 'fis', 'Furtar, abrir fechaduras, falsificar documentos. O valor define quantas tentativas por rodada você tem num desafio de destrancar.'],
  ['disciplina', 'Disciplina', 'emo', 'Estudar, meditar, resistir a traumas e sustos. É o teste feito quando os PD chegam a 0.'],
  ['enganacao', 'Enganação', 'emo', 'Mentir, se disfarçar, seduzir.'],
  ['furtividade', 'Furtividade', 'fis', 'Se esconder e se mover sem ser visto ou ouvido.'],
  ['intimidar', 'Intimidar', 'emo', 'Assustar pessoas e coagi-las a fazer o que você quer.'],
  ['intuicao', 'Intuição', 'emo', 'Sexto sentido para ler pessoas e ambientes. Usada na ação Recapitular e no hack social.'],
  ['luta', 'Luta', 'fis', 'Atacar desarmado ou com armas corpo a corpo. Ataques corpo a corpo são testes opostos de Luta.'],
  ['maquinas', 'Máquinas', 'men', 'Operar e consertar máquinas, dirigir veículos motorizados.'],
  ['medicina', 'Medicina', 'men', 'Primeiros socorros, tratamentos, necropsias. Define os usos do kit médico.'],
  ['ocultismo', 'Ocultismo', 'men', 'Conhecimento sobre o paranormal. É o teste de conjuração de rituais (DT 10).'],
  ['percepcao', 'Percepção', 'men', 'Notar coisas pela visão, audição e olfato; revistar lugares.'],
  ['persuasao', 'Persuasão', 'emo', 'Convencer pessoas com argumentos e lábia.'],
  ['pesquisar', 'Pesquisar', 'men', 'Pesquisar documentos e bancos de dados, analisar evidências. Usada na ação Compartilhar.'],
  ['pontaria', 'Pontaria', 'fis', 'Atacar com armas de arremesso ou de disparo.'],
  ['sobrevivencia', 'Sobrevivência', 'men', 'Montar acampamento, rastrear, acalmar animais.'],
  ['tecnologia', 'Tecnologia', 'men', 'Operar dispositivos e hackear redes. Usada no hack técnico.'],
  ['vigor', 'Vigor', 'fis', 'Manter o fôlego, resistir a venenos e suportar ferimentos. É o teste feito quando os PV chegam a 0.'],
].map(([id, nome, attr, desc]) => ({ id, nome, attr, desc }));
const APTIDAO_AREAS = ['Artes', 'Atualidades', 'Burocracia', 'Exatas', 'Humanas', 'Tática'];
const APTIDAO_DESC = {
  Artes: 'Formas de arte: música, dança, escrita, pintura, atuação…',
  Atualidades: 'Assuntos gerais: esporte, entretenimento, cultura pop.',
  Burocracia: 'Direito, política, economia, contabilidade e estruturas de governo e empresas.',
  Exatas: 'Matemática, física, química, biologia, astronomia, geologia.',
  Humanas: 'História, geografia, filosofia, sociologia, teologia, linguística.',
  'Tática': 'Educação militar e estratégia.',
};

// ---------- Perícias medievais (playtest beta, mini-campanha medieval) ----------
const _per = id => PERICIAS.find(p => p.id === id);
const PERICIAS_MEDIEVAL = [
  _per('acrobacia'),
  { id: 'animais', nome: 'Animais', attr: 'emo', desc: 'Manejar animais, acalmar feras agressivas, cavalgar.' },
  { id: 'aptidao', nome: 'Aptidão', attr: 'men', desc: 'Conhecimento em um campo específico. Escolha a área: Artes, Erudição, Folclore, Guerra, Nobreza ou Religião.' },
  _per('atletismo'), _per('crime'), _per('disciplina'), _per('enganacao'), _per('furtividade'),
  { id: 'inspecionar', nome: 'Inspecionar', attr: 'men', desc: 'Pesquisar documentos, analisar evidências e examinar objetos e lugares com atenção.' },
  _per('intimidar'), _per('intuicao'), _per('luta'),
  { id: 'medicina', nome: 'Medicina', attr: 'men', desc: 'Primeiros socorros e tratamentos.' },
  _per('ocultismo'),
  { id: 'oficio', nome: 'Ofício', attr: 'men', desc: 'Fabricar e consertar itens: ferraria, carpintaria, carroças e afins.' },
  _per('percepcao'), _per('persuasao'), _per('pontaria'), _per('sobrevivencia'), _per('vigor'),
];
const APTIDAO_AREAS_MEDIEVAL = ['Artes', 'Erudição', 'Folclore', 'Guerra', 'Nobreza', 'Religião'];
Object.assign(APTIDAO_DESC, {
  'Erudição': 'Conhecimento formal, como aritmética, geometria e astronomia. Com d6 ou mais, o personagem é alfabetizado; abaixo disso, é analfabeto.',
  Folclore: 'Costumes, tradições e lendas populares, ciclos da vida.',
  Guerra: 'Educação militar e estratégica.',
  Nobreza: 'Etiqueta, leis, heráldica, linhagens.',
  'Religião': 'Deuses, mitos, profecias, cerimônias.',
});
// Lista de perícias da ficha: a normal ou a medieval (chave "Perícias medievais")
const listaPericias = a => a && a.medieval ? PERICIAS_MEDIEVAL : PERICIAS;
const areasAptidao = a => a && a.medieval ? APTIDAO_AREAS_MEDIEVAL : APTIDAO_AREAS;
const acharPericia = id => PERICIAS.find(x => x.id === id) || PERICIAS_MEDIEVAL.find(x => x.id === id);

// ---------- Perfis ----------
const PERFIS = {
  Executor: {
    cor: '#c62f2a', lema: 'Age primeiro, pensa depois',
    desc: 'Você resolve as coisas agindo. Se não der certo na primeira, tenta de novo até conseguir — e cada falha te deixa com mais gás.',
    habilidade: 'Ímpeto',
    texto: 'Você tem uma barra de ímpeto com 3 espaços. Sempre que falha em um teste, preenche um espaço. Pode apagar espaços preenchidos para: 1 espaço → +1d4 em um teste; 3 espaços → aumentar um atributo em um passo até o fim da cena; 3 espaços → uma ação extra em uma cena de conflito. A barra se esvazia no fim da cena.',
    aprimorado: 'A barra passa a ter 5 espaços. Você também pode apagar 2 espaços para somar +1d8 em um teste.',
    maximo: 'A barra passa a ter 7 espaços e você preenche 2 espaços (em vez de 1) quando falha em um teste.',
  },
  Analista: {
    cor: '#2f6fd6', lema: 'Pensa antes de agir',
    desc: 'Você observa, entende e se prepara antes de agir. Demora, mas quando age é com a maior precisão possível.',
    habilidade: 'Análise',
    texto: 'Você pode gastar uma ação para receber 2 marcadores de análise (máximo de 4). Depois de rolar um teste, pode gastar quantos marcadores quiser: cada um muda o resultado de um dado em +1 ou −1 (sem passar do máximo do dado). Marcadores não usados somem no fim da cena.',
    aprimorado: 'Você recebe 3 marcadores por ação e pode acumular até 6.',
    maximo: 'Você recebe 4 marcadores por ação e pode acumular até 8.',
  },
  Vigilante: {
    cor: '#3e9a3a', lema: 'Pronto pra agir, a qualquer momento',
    desc: 'Você está sempre atento, aproveitando brechas para agir primeiro. Se adapta a imprevistos e decide bem sob pressão.',
    habilidade: 'Prontidão',
    texto: 'Uma vez por rodada, quando você ou outro ser em alcance curto faz um teste, você pode gastar 2 PD para rolar de novo (ou fazer o outro rolar de novo) um dos dados que não tenha tirado 1. Em combate, você pode fazer sua ação na fase dela ou em fases seguintes, depois que outras ações daquela fase já foram roladas.',
    aprimorado: 'Você escolhe um ou mais dados para rolar de novo.',
    maximo: 'Você também pode rolar de novo dados que tiraram 1.',
  },
};
// Recursos de perfil: ímpeto (espaços) e análise (marcadores)
const IMPETO_MAX = [3, 5, 7];
const ANALISE_MAX = [4, 6, 8];
const ANALISE_GANHO = [2, 3, 4];

// ---------- Vocações ----------
// [nome, habilidade, texto, aprimorado, hb]
const VOCACOES = [
  ['Adestrador', 'Parceiro animal', 'Você tem um parceiro animal que soma +1d6 nos testes de uma perícia à sua escolha. Se o dado do parceiro tirar 1, ele se machuca e não ajuda mais até o fim da cena.', 'O dado do parceiro vira d10.'],
  ['Artista', 'Foco emocional', 'Ao fazer um teste de Emoção, você pode gastar 2 PD para somar +1d4.', 'Você também pode gastar 4 PD para somar +1d8.'],
  ['Cientista', 'Foco mental', 'Ao fazer um teste de Mente, você pode gastar 2 PD para somar +1d4.', 'Você também pode gastar 4 PD para somar +1d8.'],
  ['Dedicado', 'Dedicação', 'Escolha uma perícia: ela começa em d10 para você.', 'A perícia escolhida vira d12.'],
  ['Estrategista', 'Plano estratégico', 'Gaste uma ação e 3 PD e faça um teste de Aptidão (Tática) contra DT 7. Se passar, você e seus aliados recebem 1d6, mais 1d6 a cada 3 pontos acima da DT, para gastar em quaisquer testes até o fim da cena.', 'Os dados viram d8.'],
  ['Explorador', 'Instinto de sobrevivência', 'Enquanto estiver com menos da metade dos PV, todos os seus testes recebem um aumento de passo.', 'Passam a ser dois aumentos de passo.'],
  ['Ferreiro', 'O segredo do aço', 'Você sabe usar equipamentos marciais, e itens que fornecem pontos de armadura dão +1 ponto de armadura para você.', 'O bônus vira +2 pontos de armadura.'],
  ['Herborista', 'Arsenal de herborista', 'Você carrega preparados de uso único (gaste uma ação e escolha um alvo): Tônico de urtiga-feroz (aumento de passo em Físico por uma cena); Bálsamo de confrei (cura 2d4 PV; outro alvo precisa ficar parado na rodada); Pote de vespas (ataque à distância com Sobrevivência, dano RA+1; se o alvo sobreviver, perde a próxima ação).', 'O tônico e os dados de cura do bálsamo sobem um passo; o pote de vespas causa RA+3.'],
  ['Inquebrável', 'Eu sempre volto', 'Você recebe +1d8 em testes de lesão e de trauma.', 'O bônus vira +1d12.'],
  ['Magnata', 'Herança', 'Sua categoria de riqueza aumenta em 1.', 'Aumenta em 2.'],
  ['Médico', 'Técnica medicinal', 'Sempre que usa um efeito de cura, cura +3 PV.', 'Você pode gastar uma ação e 2 PD para tratar um aliado: teste de Medicina (DT 7); se passar, ele cura PV igual à RA. Uma vez por cena por alvo.'],
  ['Militar', 'Para bellum', 'Você sabe usar armas de fogo e causa +2 de dano com elas.', 'O bônus de dano vira +4.'],
  ['Policial', 'Linha de tiro', 'Você sabe usar armas de fogo e, ao atacar com uma, pode gastar 2 PD para somar +1d6 no teste.', 'Você também pode gastar 4 PD para somar +1d10.'],
  ['Professor', 'Mentoria', 'Quando ajuda alguém, faça um teste da perícia usada (DT 7). Se passar, a pessoa ajudada pode trocar o valor de um dos dados dela pela sua RA.', 'Não é preciso passar na DT para a troca.'],
  ['Resoluto', 'Resolução implacável', 'Você recebe +6 PD máximos.', 'O bônus vira +12 PD.'],
  ['Talentoso', 'Talento', 'Em vez de uma habilidade de vocação, você começa com uma habilidade do seu perfil.', 'Você recebe uma habilidade de um perfil que não é o seu.'],
  // Vocações homebrew do documento
  ['Atleta', 'Foco físico', 'Ao fazer um teste de Físico, você pode gastar 2 PD para somar +1d4.', 'Você também pode gastar 4 PD para somar +1d8.', 1],
  ['Criminoso', 'Mestre em invasões', 'Em um desafio de destrancar, você sabe na hora o valor de um dos dados da senha.', 'Você sabe dois dados.', 1],
  ['Desgarrado', 'Calejado', 'Você recebe +6 PV máximos.', 'O bônus vira +12 PV.', 1],
  ['Engenheiro', 'Obra-prima', 'Você recebe um item especial de custo até 3 sem gastar espaços de compra.', 'O item especial não tem limite de custo.', 1],
  ['Estudante', 'Empenho', 'Você pode gastar 1 PD para aumentar um atributo em um passo em um único teste.', 'Você também pode gastar 3 PD para aumentar o atributo e a perícia em um passo no mesmo teste.', 1],
  ['Hacker', 'Quebrar códigos', 'Você pode gastar 3 PD para somar +1d8 em testes de tecnologia e sistemas. No hack técnico, seu resultado conta como uma categoria de dificuldade mais fácil.', 'O bônus vira +1d12.', 1],
  ['Infiltrador', 'Sorrateiro', 'Em testes de Crime ou Furtividade, você pode gastar 3 PD para somar +1d8.', 'O bônus vira +1d12.', 1],
  ['Guerreiro', 'Golpe pesado', 'Você sabe usar armas corpo a corpo marciais e causa +2 de dano com elas.', 'O bônus de dano vira +4.', 1],
  ['Lutador', 'Mão pesada', 'Seus ataques desarmados causam RA+1 de dano (em vez de RB).', 'Passam a causar RA+3.', 1],
  ['Ocultista', 'Escolhido pelo outro lado', 'Você começa com uma habilidade paranormal ou um ritual à sua escolha.', 'Você recebe a versão de Afinidade da habilidade escolhida, mesmo sem afinidade com o elemento.', 1],
  ['Operário', 'Ferramentas do trabalho', 'Você sabe usar armas corpo a corpo marciais e, ao atacar com uma, pode gastar 2 PD para somar +1d6 no teste.', 'Você também pode gastar 4 PD para somar +1d10.', 1],
  ['Religioso', 'Palavras de fé', 'Gaste uma ação e 3 PD e faça um teste de Aptidão (Humanas) contra DT 7. Se passar, aliados em alcance curto que te ouvem recebem PD temporários iguais à RA até o fim da cena.', 'Efeitos seus que curam PD ou dão PD temporários rendem +3.', 1],
  ['Teórico da conspiração', 'Eu já sabia!', 'Dano emocional de efeitos paranormais contra você cai um passo de dado.', 'Seu NEX conta como 20% maior para resistir à presença perturbadora.', 1],
  ['Trambiqueiro', 'Impostor', 'Você pode gastar 2 PD para trocar a perícia de qualquer teste por Enganação (o atributo continua o mesmo).', 'Ao usar isso, você também pode trocar o atributo por Emoção.', 1],
  // Playtest beta (fichas prontas do cenário medieval): os mesmos poderes, com nomes de época
  ['Aristocrata', 'Herança', 'Sua categoria de riqueza aumenta em 1 (na prática, você começa com itens melhores). Versão medieval do Magnata (playtest beta).', 'Aumenta em 2.'],
  ['Viking', 'Sorrateiro', 'Em testes de Crime ou Furtividade, você pode gastar 3 PD para somar +1d8. Versão medieval do Infiltrador (playtest beta).', 'O bônus vira +1d12.'],
].map(([nome, hab, desc, aprimorado, hb]) => ({ nome, hab, desc, aprimorado, hb: !!hb }));
// Vocações confirmadas nas fichas prontas do playtest beta (deixam de ser marcadas como especulação)
VOCACOES.forEach(v => { if (['Infiltrador', 'Adestrador', 'Ferreiro', 'Herborista', 'Professor', 'Magnata', 'Talentoso', 'Explorador'].includes(v.nome)) v.hb = false; });
// Nomes no feminino usados nas fichas (Ferreira, Talentosa) apontam para a mesma vocação
const VOC_ALIAS = { Ferreira: 'Ferreiro', Talentosa: 'Talentoso', Aristocrata: 'Magnata', Viking: 'Infiltrador' };

// ---------- Níveis e patamares ----------
const PATAMARES = [
  { nome: 'Iniciante', niveis: [1], max: 6 },
  { nome: 'Veterano', niveis: [2, 3, 4], max: 8 },
  { nome: 'Elite', niveis: [5, 6, 7], max: 10 },
  { nome: 'Lenda', niveis: [8, 9, 10], max: 12 },
];
const patamarIdx = nivel => { const n = Math.max(1, Math.min(10, num(nivel) || 1)); return n >= 8 ? 3 : n >= 5 ? 2 : n >= 2 ? 1 : 0; };
const patamarDe = nivel => PATAMARES[patamarIdx(nivel)];
// [nível, benefícios]
const TABELA_NIVEL = [
  [1, 'Habilidade de perfil, habilidade de vocação, 2 aumentos de atributo, 2 pontos de perícia'],
  [2, 'Patamar Veterano (perícias até d8), 2 pontos de perícia'],
  [3, 'Treinamento, 2 pontos de perícia'],
  [4, 'Aumento de atributo, 2 pontos de perícia'],
  [5, 'Patamar Elite (perícias até d10), treinamento, 2 pontos de perícia'],
  [6, '2 pontos de perícia'],
  [7, 'Treinamento, 2 pontos de perícia'],
  [8, 'Patamar Lenda (perícias até d12), aumento de atributo, 2 pontos de perícia'],
  [9, 'Treinamento, 2 pontos de perícia'],
  [10, '2 pontos de perícia'],
];
// Distribuição de PV e PD por nível
const DISTRIBUICOES = { Forte: [4, 2], Equilibrado: [3, 3], Resoluto: [2, 4] };
// "Personalizado": a pessoa define quanto PV e PD ganha por nível (começa em 3/3 e ajusta depois na ficha)
function distribuicaoDe(a) {
  if (a && a.distribuicao === 'Personalizado') return [Math.max(0, num(a.distPv != null ? a.distPv : 3)), Math.max(0, num(a.distPd != null ? a.distPd : 3))];
  return DISTRIBUICOES[a && a.distribuicao] || DISTRIBUICOES.Equilibrado;
}
const treinosAte = nivel => [3, 5, 7, 9].filter(n => n <= num(nivel)).length;
const aumentosAtributoAte = nivel => 2 + [4, 8].filter(n => n <= num(nivel)).length;

// ---------- NEX ----------
// NEX sobe de 5 em 5% (confirmado no playtest); os benefícios continuam nas marcas de 10%
const NEX_VALORES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99];
const TABELA_NEX = [
  [10, 'Poder paranormal'], [20, 'Poder paranormal, alteração paranormal'], [30, 'Poder paranormal'], [40, 'Poder paranormal, alteração paranormal'],
  [50, 'Afinidade'], [60, 'Poder paranormal, alteração paranormal'], [70, 'Poder paranormal'], [80, 'Poder paranormal, alteração paranormal'],
  [90, 'Poder paranormal'], [99, 'Poder paranormal, alteração paranormal'],
];
const nexFaixas = nex => { const n = num(nex); return n >= 99 ? 10 : Math.max(0, Math.floor(n / 10)); };

const ELEMENTOS = ['Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'];
const ELEM_AFINIDADE = ['Sangue', 'Morte', 'Conhecimento', 'Energia'];
const ELEM_COR = { Conhecimento: '#e09a00', Energia: '#9b30ff', Morte: '#555', Sangue: '#b3161f', Medo: '#e8e8f0', Realidade: '#2fb8c9', Varia: '#777', Qualquer: '#777' };
const AFINIDADE_ATTR = {
  Sangue: 'Diminua Mente em um passo e aumente Emoção ou Físico em um passo.',
  Morte: 'Diminua Emoção em um passo e aumente Mente em um passo.',
  Conhecimento: 'Diminua Físico em um passo e aumente Mente em um passo.',
  Energia: 'Diminua Mente em um passo e aumente Físico em um passo.',
};

// ---------- Cálculos ----------
const valorAttr = (a, k) => num((a.attrs || {})[k]) || 4;
function vocacaoBonus(a) {
  const ap = !!a.vocacaoAprimorada, v = a.vocacao;
  return {
    pv: v === 'Desgarrado' ? (ap ? 12 : 6) : 0,
    pd: v === 'Resoluto' ? (ap ? 12 : 6) : 0,
    riqueza: (v === 'Magnata' || v === 'Aristocrata') ? (ap ? 2 : 1) : 0,
    pa: (v === 'Ferreiro' || v === 'Ferreira') ? (ap ? 2 : 1) : 0,
  };
}
function calcMaximos(a) {
  const nv = Math.max(1, Math.min(10, num(a.nivel) || 1));
  const [pvN, pdN] = distribuicaoDe(a);
  const nexB = nexFaixas(a.nex) * 2, vb = vocacaoBonus(a);
  return {
    pv: valorAttr(a, 'fis') + pvN * nv + nexB + vb.pv + num(a.pvOutros),
    pd: valorAttr(a, 'emo') + pdN * nv + nexB + vb.pd + num(a.pdOutros),
  };
}
const riquezaDe = a => 1 + patamarIdx(a.nivel) + vocacaoBonus(a).riqueza + num(a.riquezaOutros);
const espacosCompra = a => 2 * riquezaDe(a);
const limiteItens = a => valorAttr(a, 'fis');
const maxPericia = a => patamarDe(a.nivel).max;
const pontosPericiaTotal = a => valorAttr(a, 'men') + 2 * (Math.max(1, num(a.nivel) || 1));
// Custo em pontos de uma perícia: cada passo acima de d4 custa 1
const custoPericia = f => Math.max(0, idxDado(Math.min(12, num(f) || 4)));
const impetoMax = a => IMPETO_MAX[Math.max(0, Math.min(2, num(a.perfilNivel)))];
const analiseMax = a => ANALISE_MAX[Math.max(0, Math.min(2, num(a.perfilNivel)))];
const analiseGanho = a => ANALISE_GANHO[Math.max(0, Math.min(2, num(a.perfilNivel)))];

// Recursos da afinidade, conforme o NEX
function afinidadeInfo(a) {
  const n = num(a.nex), el = a.afinidade;
  if (!el || n < 50) return null;
  if (el === 'Sangue') return { el, nome: 'Dado de sangue', dado: n >= 99 ? 20 : n >= 80 ? 12 : n >= 60 ? 8 : 4 };
  if (el === 'Morte') return { el, nome: 'Ações guardadas', max: n >= 99 ? 4 : n >= 80 ? 3 : n >= 60 ? 2 : 1 };
  if (el === 'Conhecimento') return { el, nome: 'Dados acorrentados', qtd: n >= 99 ? 3 : n >= 60 ? 2 : 1, dado: n >= 80 ? 8 : 6 };
  if (el === 'Energia') return { el, nome: 'Sorte maldita', custo: n >= 99 ? 0 : n >= 80 ? 1 : n >= 60 ? 2 : 3, caos: n >= 60 };
  return null;
}

function novoAgente(base = {}) {
  const pericias = {}; PERICIAS.forEach(p => { if (p.id !== 'aptidao') pericias[p.id] = { d: 4, attr: p.attr, passo: 0 }; });
  return Object.assign({
    owner: DB.user.uid, ownerNome: DB.user.nome, criado: Date.now(), sistema: 'o2',
    nome: '', jogador: '', conceito: '', perfil: '', perfilNivel: 0, vocacao: '', vocacaoAprimorada: false, foto: '',
    campanhaId: '', campanhaNome: '', attrs: { fis: 6, men: 6, emo: 6 }, nivel: 1, nex: 0, distribuicao: 'Equilibrado',
    pv: { a: 0, m: 0 }, pd: { a: 0, m: 0 }, pvOutros: 0, pdOutros: 0, pdTemp: 0,
    impeto: 0, analise: 0, lesoes: 0, traumas: 0, armadura: { a: 0, m: 0 },
    afinidade: '', afin: { guardadas: 0, acorrentados: [], caos: '' },
    pericias, aptidoes: [{ area: '', d: 4, attr: 'men', passo: 0 }], dedicada: '',
    ataques: [], habilidades: [], rituais: [], inventario: [], vinculos: [], vinculoInvocado: false,
    riquezaOutros: 0, notasCombate: '', resistencias: '', proficiencias: '',
    desc: { anotacoes: '', aparencia: '', personalidade: '', historico: '', objetivo: '' },
    config: { privada: false, mestreEdita: true, todosEditam: false },
    skin: { nome: 'Lápis Lazuli', cor: '#0055cc' },
  }, base);
}
// Recalcula PV, PD e pontos de armadura. Barras cheias continuam cheias.
function aplicarMaximos(a, forcar) {
  const m = calcMaximos(a);
  ['pv', 'pd'].forEach(k => { a[k] = a[k] || { a: 0, m: 0 }; const extra = num(a[k].a) - num(a[k].m); a[k].m = m[k]; if (forcar) a[k].a = m[k]; else if (extra >= 0) a[k].a = m[k] + extra; });   // quem está acima do máximo mantém o extra
  const pa = paArmaduras(a);
  a.armadura = a.armadura || { a: 0, m: 0 };
  const cheioPa = a.armadura.a >= a.armadura.m; a.armadura.m = pa; if (cheioPa || forcar || a.armadura.a > pa) a.armadura.a = pa;
  a.impeto = Math.min(num(a.impeto), impetoMax(a)); a.analise = Math.min(num(a.analise), analiseMax(a));
}
// Pontos de armadura das armaduras equipadas (+ Ferreiro)
function paArmaduras(a) {
  const eq = (a.inventario || []).filter(i => i.tipoItem === 'armadura' && i.equipado);
  if (!eq.length) return 0;
  return eq.reduce((s, i) => s + num(i.pa) + (i.especiais || []).filter(t => t === 'Resistente').length, 0) + vocacaoBonus(a).pa;
}
// Valor de uma perícia (ou de uma área de Aptidão: "aptidao:0")
function periciaDe(a, id) {
  if (String(id).startsWith('aptidao')) { const i = num(String(id).split(':')[1]); const ap = (a.aptidoes || [])[i] || { d: 4, attr: 'men', passo: 0, area: '' }; return Object.assign({ nome: 'Aptidão' + (ap.area ? ' (' + ap.area + ')' : '') }, ap); }
  const p = acharPericia(id) || { nome: id, attr: 'fis' };
  return Object.assign({ nome: p.nome }, { d: 4, attr: p.attr, passo: 0 }, (a.pericias || {})[id]);
}

// Tabela de lesão (playtest beta): 1d20 + 1 por patamar acima de Iniciante
const TABELA_LESAO = [
  [4, 'Morte súbita', 'O personagem morre.'],
  [9, 'Morte lenta', '+1 PV, acorda, age na próxima rodada e morre ao fim dela.'],
  [10, 'Laceração profunda', '−2 PV máximos (acumula).'],
  [11, 'Sem olho', '−1 em Percepção e Pontaria.'],
  [12, 'Sem mão', 'Só um item empunhado; −1 passo ou falha em tarefas de duas mãos.'],
  [13, 'Sem pé', '−2 passos para se movimentar e em perseguições a pé.'],
  [14, 'Tendão', '−2 em Acrobacia.'],
  [15, 'Músculo', '−2 em Atletismo.'],
  [16, 'Órgão interno', '−2 em Vigor.'],
  [17, 'Órgão sensorial', '−2 em Percepção.'],
  [18, 'Cicatriz', '−2 em Persuasão, +1 em Intimidar.'],
  [19, 'Contusão', 'Físico −1 passo até o fim da cena.'],
  [99, 'Surto de adrenalina', '+1 PV, sem sequela.'],
];
const lesaoDe = total => TABELA_LESAO.find(([max]) => total <= max);
// Estado do agente: morto (marcado), moribundo (0 PV ou menos) ou normal
const estadoAgente = a => a && a.morto ? 'morto' : a && a.pv && num(a.pv.a) <= 0 ? 'moribundo' : '';

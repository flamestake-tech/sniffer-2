// ===== Itens do Ordem 2 (documento da comunidade, v4) =====
// Custo = espaços de compra. Espaços de compra = 2 × categoria de riqueza.
// Limite de inventário = valor do Físico (itens Grandes contam como 2). Acima disso: sobrecarregado (−1 passo em Físico).

// [nome, custo, bônus de dano, traços]
const _arma = (classe, dist) => ([nome, custo, bonus, tracos]) => ({ tipoItem: 'arma', nome, classe, distancia: dist, custo, bonus, tracos: tracos ? tracos.split(', ') : [] });
const ARMAS = [
  ...[['Faca', 0, 0, 'Discreta'], ['Porrete', 1, 1, ''], ['Machadinha', 1, 1, 'Arremessável'], ['Lança', 2, 2, 'Carregada, Grande'], ['Pé de cabra', 1, 1, 'Arrombador']].map(_arma('Simples', false)),
  ...[['Martelo', 2, 3, 'Grande'], ['Montante', 2, 3, 'Grande'], ['Machado de guerra', 3, 3, 'Grande, Trespassante'], ['Espada longa', 2, 2, '']].map(_arma('Marcial', false)),
  ...[['Besta', 0, 0, 'Alcance curto, Discreta, Requer munição'], ['Funda', 1, 1, 'Alcance curto, Discreta, Requer munição'], ['Arco curto', 1, 1, 'Alcance curto, Discreta, Requer munição'], ['Pistola', 1, 2, 'Alcance curto, Requer munição'], ['Rifle de caça', 2, 3, 'Alcance médio, Grande, Requer munição']].map(_arma('Simples', true)),
  ...[['Arco longo', 1, 1, 'Alcance curto, Discreta, Requer munição'], ['Espingarda', 2, 2, 'Alcance curto, Explosiva, Requer munição'], ['Metralhadora', 3, 3, 'Alcance médio, Automática, Requer munição'], ['Sniper', 3, 3, 'Alcance longo, Mira fatal, Requer munição']].map(_arma('Marcial', true)),
];
// Armas de fogo (para Militar e Policial)
const ARMAS_FOGO = ['Pistola', 'Rifle de caça', 'Espingarda', 'Metralhadora', 'Sniper'];

const ARMADURAS = [
  ['Armadura de couro batido', 1, 1, ''], ['Cota de malha', 2, 2, 'Barulhenta'], ['Armadura de placas', 3, 3, 'Barulhenta, Pesada'],
  ['Capacete', 1, 1, 'Bloqueia a visão'], ['Escudo', 1, 0, 'Seguro'],
].map(([nome, custo, pa, tracos]) => ({ tipoItem: 'armadura', nome, custo, pa, tracos: tracos ? tracos.split(', ') : [] }));

const GERAIS = [
  { tipoItem: 'geral', nome: 'Utensílio', custo: 1, pericia: '', desc: 'Ajuda em uma perícia escolhida na compra: enquanto empunha o utensílio, a perícia sobe um passo (máximo d12).' },
  { tipoItem: 'geral', nome: 'Vestimenta', custo: 1, pericia: '', desc: 'Como um utensílio, mas é vestida em vez de empunhada: a perícia escolhida sobe um passo enquanto estiver vestida (máximo d12).' },
  { tipoItem: 'geral', nome: 'Kit médico', custo: 1, cura: '2d4', usosMedicina: true, desc: 'Consumível. Gaste uma ação para aplicar em um aliado: ele recupera 2d4 PV. Número de usos conforme a Medicina de quem comprou: d4 = 1 uso, d6 = 2, d8 = 3, d10 = 4, d12 = 5.' },
  { tipoItem: 'geral', nome: 'Granada de fumaça', custo: 1, usos: 3, desc: 'Cada compra são 3 granadas. Cria ocultação total em uma área de 6 m de raio em alcance curto por 1d4 rodadas.' },
  { tipoItem: 'geral', nome: 'Granada de fragmentação', custo: 1, usos: 3, danoTxt: 'RA+5', desc: 'Cada compra são 3 granadas. Arremesse com um teste de Pontaria: causa RA+5 de dano em uma área de 6 m de raio em alcance curto.' },
  { tipoItem: 'municao', nome: 'Pacote de munição', custo: 1, dado: 8, desc: 'Abastece uma arma específica. Em vez de contar balas, você tem um Dado de Munição (começa em d8). No fim de cada cena em que usou o pacote, role o dado: se tirar 1, ele desce um passo. Abaixo de d4, a munição acaba. Uma falha crítica em ataque também pode descer um passo. Mais pacotes do mesmo tipo sobem o dado um passo (em vez de dar outro dado).' },
];

const TRACOS = {
  'Alcance curto': 'Ataca alvos na mesma zona.',
  'Alcance médio': 'Ataca alvos até uma zona de distância.',
  'Alcance longo': 'Ataca qualquer zona dentro da área de combate.',
  'Arremessável': 'Pode ser arremessada em alcance curto.',
  'Arrombador': 'Testes de arrombar com esta arma recebem dois aumentos de passo.',
  'Automática': 'Ao atirar, pode fazer uma rajada: dois testes de ataque, mas cada um soma a RB (em vez da RA) no dano.',
  'Carregada': 'Letal quando impulsionada: um aumento de passo no primeiro ataque da cena.',
  'Discreta': 'Um aumento de passo em testes para esconder a arma e para atacar de forma furtiva.',
  'Explosiva': 'Se algum dado do ataque tirar o valor máximo, role mais um dado do mesmo tamanho e some ao dano.',
  'Grande': 'Exige duas mãos e conta como dois itens no inventário. Dois passos a menos em testes para escondê-la.',
  'Mira fatal': 'Ao mirar com esta arma, o dado bônus de mira vira d12.',
  'Requer munição': 'Precisa de um pacote de munição para funcionar.',
  'Trespassante': 'Com um acerto crítico, ou ao reduzir um alvo a 0 PV, você recebe um ataque extra.',
  'Barulhenta': 'Reduz Furtividade em um passo enquanto estiver equipada.',
  'Bloqueia a visão': 'Reduz Percepção em um passo enquanto estiver equipado.',
  'Pesada': 'Reduz Atletismo e Acrobacia em um passo enquanto estiver equipada.',
  'Seguro': 'Se perder um teste oposto de ataque mas tirar pelo menos 7, o dano que você sofre é reduzido pela sua RB.',
};
// Traços especiais (aprimoramentos): +1 de custo cada, no máximo 3 por item, sem repetir.
const TRACOS_ESPECIAIS = [
  { nome: 'Afiada', alvo: 'arma', desc: 'Aumenta o bônus de dano em 1.', bonus: 1 },
  { nome: 'Cruel', alvo: 'arma', desc: 'O bônus de Afiada vira +2 (exige Afiada).', bonus: 1, requer: 'Afiada' },
  { nome: 'Certeira', alvo: 'arma', desc: 'Soma +1 na rolagem de ataque.', atk: 1 },
  { nome: 'Precisa', alvo: 'arma', desc: 'O bônus de Certeira vira +2 (exige Certeira).', atk: 1, requer: 'Certeira' },
  { nome: 'Ameaçadora', alvo: 'arma', desc: 'Ataques com esta arma são críticos com dados iguais de valor 5 ou mais.', critMin: 5 },
  { nome: 'Leve', alvo: 'arma', desc: 'Só para armas Grandes: passa a contar como um item só no inventário.' },
  { nome: 'Tática', alvo: 'arma', desc: 'Não perde passo de ataque ao sacar e atacar na mesma rodada.' },
  { nome: 'Mira telescópica', alvo: 'arma', desc: 'Só para armas de fogo: o alcance aumenta um passo.' },
  { nome: 'Ajustada', alvo: 'armadura', desc: 'Cancela o traço Barulhenta.' },
  { nome: 'Leve (armadura)', alvo: 'armadura', desc: 'Cancela o traço Pesada.' },
  { nome: 'Resistente', alvo: 'armadura', desc: 'Aumenta os pontos de armadura em 1.' },
  { nome: 'Kit médico aprimorado', alvo: 'geral', desc: 'O dado de cura do kit sobe um passo. Pode ser aplicado até 3 vezes.', repete: true },
  { nome: 'Munição extra', alvo: 'municao', desc: 'O dado de munição do pacote sobe um passo, até d12.', repete: true },
];
const REGRAS_ITENS = 'Itens do dia a dia custam 0. Cada traço especial adicionado aumenta o custo do item em 1 (máximo de 3 traços especiais por item). Armas somam o bônus de dano à RA do ataque (ataques desarmados usam a RB).';
const REGRAS_ARMADURA = 'Cada armadura dá pontos de armadura (PA). Quando sofrer dano, você pode gastar 1 PA como ação livre para reduzir esse dano em 10. Consertar um item no interlúdio devolve os PA ao máximo.';

function custoItem(it) { return num(it.custo) + (it.especiais || []).length + (it.tracosHB || []).filter(t => t.especial).length; }
// Quantos "itens" ocupa no limite de inventário (Grande = 2, a menos que tenha o traço especial Leve)
function pesoItem(it) {
  if (it.peso != null && it.peso !== '') return numDec(it.peso);
  const grande = (it.tracos || []).includes('Grande') && !(it.especiais || []).includes('Leve');
  return grande ? 2 : 1;
}

// ===== Itens do cenário medieval (playtest beta: Contos da Vigília) =====
// O livro não dá custo para estes itens (são achados nas missões); o custo aqui é só uma sugestão.
const MEDIEVAIS = [
  { tipoItem: 'arma', nome: 'Martelo de forja', classe: 'Simples', distancia: false, custo: 1, bonus: 3, tracos: [], desc: 'Arma corpo a corpo da ferreira Rhiona Mac Tuirenn. Dano RA+3.' },
  { tipoItem: 'arma', nome: 'Gládio', classe: 'Marcial', distancia: false, custo: 2, bonus: 4, atk: 1, tracos: [], desc: 'Espada curta romana da antiga Ordo Calamitas, séculos de idade e ainda nova. Só pode ser usada por quem sabe usar equipamentos marciais. Precisa e afiada: +1 nos testes de ataque e dano RA+4.' },
  { tipoItem: 'armadura', nome: 'Corselete de couro', custo: 1, pa: 1, tracos: [], desc: 'Qualquer personagem pode vestir. Vestir gasta uma ação. Fornece 1 ponto de armadura.' },
  { tipoItem: 'armadura', nome: 'Elmo de legionário', custo: 1, pa: 1, tracos: ['Bloqueia a visão'], desc: 'Elmo romano da antiga Ordo Calamitas. Fornece 1 ponto de armadura, mas diminui em um passo os testes de Percepção.' },
  { tipoItem: 'armadura', nome: 'Cota de malha (medieval)', custo: 2, pa: 2, tracos: [], desc: 'Só pode ser vestida por quem sabe usar equipamentos marciais. Vestir gasta uma ação. Fornece 2 pontos de armadura, mas diminui em um passo os testes de Atletismo e Furtividade.' },
  // Equipamento das fichas prontas do playtest beta
  { tipoItem: 'arma', nome: 'Lança de javali', classe: 'Simples', distancia: false, custo: 2, bonus: 2, tracos: ['Carregada'], desc: 'Arma corpo a corpo do caçador Rowan. Dano RA+2; um aumento de passo no primeiro ataque da cena.' },
  { tipoItem: 'arma', nome: 'Lança', classe: 'Simples', distancia: false, custo: 2, bonus: 2, tracos: [], desc: 'Dano RA+2. No primeiro ataque contra um inimigo que ainda não te atacou, você recebe um aumento de passo.' },
  { tipoItem: 'arma', nome: 'Arco curto de teixo', classe: 'Simples', distancia: true, custo: 1, bonus: 1, tracos: ['Alcance curto'], desc: 'Arma à distância. Dano RA+1.' },
  { tipoItem: 'arma', nome: 'Arco composto de Al-Andalus', classe: 'Simples', distancia: true, custo: 1, bonus: 1, tracos: [], desc: 'Arco do andarilho Malik ibn Qamar. Arma à distância, dano RA+1.' },
  { tipoItem: 'arma', nome: 'Faca ritualística', classe: 'Simples', distancia: false, custo: 0, bonus: 0, tracos: ['Discreta'], desc: 'Arma corpo a corpo da curandeira Muirenn. Dano RA.' },
  { tipoItem: 'arma', nome: 'Machado de batalha nórdico', classe: 'Marcial', distancia: false, custo: 2, bonus: 3, tracos: [], desc: 'Arma corpo a corpo da náufraga Sira Cissé. Dano RA+3.' },
  { tipoItem: 'arma', nome: 'Espada forjada em castelo', classe: 'Marcial', distancia: false, custo: 3, bonus: 3, critMin: 5, tracos: [], desc: 'Espada nobre de Cormac Coluim. Dano RA+3; ataques com ela são sucesso crítico com dois valores iguais de 5 ou mais.' },
  { tipoItem: 'armadura', nome: 'Elmo aberto', custo: 1, pa: 1, tracos: ['Bloqueia a visão'], desc: 'Fornece 1 ponto de armadura, mas reduz Percepção em um passo.' },
  { tipoItem: 'armadura', nome: 'Cota de malha (de Cormac)', custo: 2, pa: 2, tracos: ['Barulhenta'], desc: 'Versão da ficha de Cormac Coluim: 2 pontos de armadura, −1 passo em Furtividade.' },
  { tipoItem: 'geral', nome: 'Tônico de urtiga-feroz', custo: 1, usos: 1, desc: 'Mistura viscosa e amarga. Gaste uma ação e escolha um alvo: ele recebe um aumento de passo em Físico por uma cena. Uso único.' },
  { tipoItem: 'geral', nome: 'Pote de vespas', custo: 1, usos: 1, danoTxt: 'RA+1', desc: 'Pote quebradiço cheio de vespas furiosas. Gaste uma ação: ataque à distância com Sobrevivência, dano RA+1. Se o alvo sobreviver, perde a próxima ação espantando as vespas. Uso único.' },
  { tipoItem: 'geral', nome: 'Diário de viagem', custo: 1, desc: 'Onde Malik anota tudo o que descobre nas suas andanças.' },
  { tipoItem: 'geral', nome: 'Tenaz de ferreiro', custo: 1, desc: 'Ferramenta de ferreiro. Permite pegar objetos muito quentes ou gelados sem sofrer dano (como os itens do nicho da névoa).' },
  { tipoItem: 'geral', nome: 'Bálsamo de confrei', custo: 1, usos: 1, cura: '2d4', desc: 'Pasta verde e fedorenta num pote de argila. Gaste uma ação para aplicar em você ou num aliado (o aliado precisa ficar parado nessa rodada): cura 2d4 PV. Quem é treinado em Aptidão (erudição ou folclore), Medicina ou Sobrevivência reconhece o bálsamo.' },
  { tipoItem: 'geral', nome: 'Aljava com flechas', custo: 1, usos: 6, desc: 'Aljava com 6 flechas com pena de águia.' },
  { tipoItem: 'geral', nome: 'Runa de proteção', custo: 0, usos: 1, desc: 'Runa inscrita na testa pela druidisa Brenna. Uma vez, como ação livre, apague a runa passando a mão na testa: recupere 1d10 PV, recupere 1d10 PD ou ganhe um dado de esconderijo de 1d10.' },
  { tipoItem: 'geral', nome: 'Tocha dourada', custo: 0, desc: 'Tocha paranormal e indestrutível, de chamas douradas. Pode ser usada num ataque corpo a corpo (ou amarrada num virote de balista) contra uma criatura paranormal: dano RA+10, ignora 5 pontos de RD e deixa o alvo atordoado por 1 rodada. Usada assim, é destruída.' },
  { tipoItem: 'geral', nome: 'Balista', custo: 0, desc: 'Arma de cerco parecida com uma besta gigante. Consertar: corda de cânhamo, uma ação e teste de Aptidão (guerra) ou Ofício, DT 7. Municiar: virote de ferro, uma ação e teste de Atletismo, DT 7. Disparo: ataque à distância com dano RA+10, ignora 5 pontos de RD e atordoa o alvo por 1 rodada.' },
];

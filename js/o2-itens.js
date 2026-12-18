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

function custoItem(it) { return num(it.custo) + (it.especiais || []).length; }
// Quantos "itens" ocupa no limite de inventário (Grande = 2, a menos que tenha o traço especial Leve)
function pesoItem(it) {
  if (it.peso != null && it.peso !== '') return numDec(it.peso);
  const grande = (it.tracos || []).includes('Grande') && !(it.especiais || []).includes('Leve');
  return grande ? 2 : 1;
}

// ===== Rituais do Ordem 2 (documento da comunidade, v4) =====
// Rituais não têm círculo: a dificuldade é a Pontuação Alvo (PA).
// Conjuração: a cada fase geral do combate, gaste 1 PD e faça Ocultismo (DT 10).
// Passou: some a RA na pontuação. Falhou: some a RB e perca mais 2 PD. Ao alcançar a PA, o ritual acontece.
// Afinidade com o elemento: −5 na PA dos rituais dele.
const RITUAIS = [];
const RT = (nome, elemento, pa, desc, disc, verd, extra = {}) => RITUAIS.push(Object.assign({ nome, elemento, pa, desc, discente: disc[1], paDiscente: disc[0], verdadeiro: verd[1], paVerdadeiro: verd[0] }, extra));

RT('Amaldiçoar arma', 'Qualquer', 10, 'Você toca uma arma, que fica encantada por um dia: o dano dela passa a ser do elemento do ritual e aumenta em +2. Você pode atacar com ela usando Ocultismo.', [5, 'O dano extra vira +4.'], [10, 'O dano extra vira +6.']);

RT('Ódio incontrolável', 'Sangue', 15, 'O alvo é tomado por um ódio incontrolável: recebe +1d8 em todos os testes para atacar outro ser, mas não pode fazer ações que exijam calma ou concentração até o fim da cena.', [5, 'O bônus vira +1d12.'], [10, 'O bônus vira +1d12 e o alvo ganha uma ação adicional por turno, que deve ser usada para atacar.']);
RT('Armadura de sangue', 'Sangue', 15, 'Pelas próximas 24 horas, você tem os benefícios de uma armadura leve.', [5, 'A armadura passa a ser pesada.'], [10, 'Além de pesada, a armadura devolve ao atacante o dano que anular.']);
RT('Descarnar', 'Sangue', 20, 'Você arranca a pele de um alvo, que sofre 30 de dano.', [5, 'O dano vira 40.'], [10, 'Em vez disso, você soma +20 de dano em todos os seus ataques desarmados.'], { dano: '30', danoDiscente: '40' });
RT('Aprimorar físico', 'Sangue', 20, 'Um alvo recebe um aumento de passo em Físico por 1 dia.', [5, '+2 passos.'], [10, '+3 passos. Exige afinidade.'], { afinidadeVerdadeiro: true });

RT('Cicatrização', 'Morte', 20, 'Você toca uma ferida e a fecha na hora: o alvo recupera 15 PV, mas tem −1 passo em uma perícia física até o fim da missão.', [10, 'A cura vira 30.'], [10, 'O ritual afeta todos os seus aliados em alcance curto.'], { dano: '15', danoDiscente: '30' });
RT('Decadência', 'Morte', 20, 'Você toca um inimigo e apodrece a pele dele: o alvo sofre 20 de dano e tem o Físico reduzido em um passo até o fim da cena.', [5, 'O dano vira 30.'], [10, 'O ritual vira uma nuvem de fumaça que atinge todos os alvos em alcance curto.'], { dano: '20', danoDiscente: '30' });
RT('Eco espiral', 'Morte', 20, 'Ao começar a conjurar, escolha um ser e anote todo dano que ele sofrer até o fim da conjuração. Quando o ritual termina, você causa dano de Morte igual ao total anotado.', [5, 'Você pode estender a conjuração por mais uma rodada.'], [10, 'O ritual afeta quantas criaturas você quiser; todas sofrem o dano acumulado.']);
RT('Aprimorar emoção', 'Morte', 20, 'A Morte enche o alvo de apatia, facilitando o controle das emoções: ele recebe um aumento de passo em Emoção por 1 dia.', [5, '+2 passos.'], [10, '+3 passos. Exige afinidade.'], { afinidadeVerdadeiro: true });

RT('Perturbação', 'Conhecimento', 20, 'O alvo faz um teste oposto contra o seu Ocultismo. Se você vencer, ele obedece uma ordem de uma palavra: Pare (perde a ação), Solte (larga o que segura), Fuja ou Venha (gasta a ação correndo para longe ou para perto de você).', [5, 'Além de obedecer, o alvo sofre 5 de dano.'], [10, 'O ritual afeta quantas pessoas você quiser em alcance curto.']);
RT('Terceiro olho', 'Conhecimento', 10, 'Você enxerga auras paranormais por uma hora: Conhecimento amarelo, Sangue vermelho, Morte preto, Energia roxo. Elas podem ser fracas, moderadas ou fortes, conforme a manifestação.', [5, 'A duração vira 1 dia.'], [10, 'Dura 1 dia e você também enxerga criaturas invisíveis.']);
RT('Tecer ilusão', 'Conhecimento', 20, 'Você cria uma ilusão visual qualquer em um espaço de 1,5 m.', [5, 'A ilusão pode ter som e ocupar 3 m.'], [10, 'A ilusão pode causar dano igual à RA do seu Ocultismo.']);
RT('Aprimorar mente', 'Conhecimento', 20, 'Um alvo recebe um aumento de passo em Mente por 1 dia.', [5, '+2 passos.'], [10, '+3 passos. Exige afinidade.'], { afinidadeVerdadeiro: true });

RT('Coincidência forçada', 'Energia', 15, 'Até o fim da cena, o alvo pode trocar um dos dados de um teste de reação (esquiva ou contra-ataque) por um d12.', [5, 'A duração vira 1 dia.'], [10, 'O dado vira d20.']);
RT('Bênção maldita', 'Energia', 20, 'Ao conjurar, role 5d20 e anote os valores em ordem: eles serão o resultado dos seus próximos 5 testes.', [5, 'Você escolhe a ordem dos d20.'], [10, 'Você pode descartar quantos dados quiser.'], { dano: '5d20' });
RT('Eletrocussão', 'Energia', 20, 'Uma corrente elétrica atinge um alvo, que sofre 20 de dano de Energia e fica paralisado, perdendo a próxima ação.', [5, 'O dano vira 30.'], [10, 'Você pode atingir quantos alvos quiser em alcance curto.'], { dano: '20', danoDiscente: '30' });
RT('Polarização caótica', 'Energia', 10, 'Até o fim da cena, você pode usar sua ação para repelir ou atrair qualquer objeto metálico.', [5, 'Você pode levitar até 9 m por ação.'], [10, 'Os objetos não precisam ser metálicos.']);

RT('Cinerária', 'Medo', 30, 'Você cria uma névoa de Medo em uma área em alcance curto. Rituais conjurados dentro dela podem ser feitos na versão discente sem custo adicional.', [5, 'Também podem ser feitos na versão verdadeira sem custo.'], [10, 'Além disso, os rituais na área contam a RA como o maior valor possível de um dos dados.']);

RITUAIS.forEach(r => { r.hb = true; r.fonte = 'Engenharia reversa do Ordem 2'; });

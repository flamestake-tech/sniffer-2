// ===== Habilidades do Ordem 2 =====
// { nome, grupo, sub, desc, aprimorado, hb } — "aprimorado" é o efeito ao gastar um Treinamento (ou, nas paranormais, a versão de Afinidade).
// hb = homebrew/especulativo do documento da comunidade (não oficial).
const HABILIDADES = [];
const H = (grupo, sub, nome, desc, aprimorado, hb) => HABILIDADES.push({ grupo, sub, nome, desc, aprimorado: aprimorado || '', hb: !!hb });

// ---------- Executor ----------
H('Executor', 'Oficiais', 'Estoico', 'Você aprendeu a ignorar cenas brutais e manter o foco na crise. Recebe +1d4 em testes de trauma e, na primeira vez em cada cena que fizer um teste de trauma, recupera 6 PD.', 'O bônus vira +1d6 e a recuperação vira 9 PD.');
H('Executor', 'Oficiais', 'Ímpeto fervilhante', 'No início de cada cena, você preenche um espaço da barra de ímpeto.', 'Você preenche dois espaços no início da cena.');
H('Executor', 'Oficiais', 'Incansável', 'Você não desiste. Uma vez por cena de conflito, pode gastar 5 PV para receber uma ação extra.', 'Você pode usar uma vez por rodada.');
H('Executor', 'Homebrew', 'Carregar ímpeto', 'Você se prepara antes de uma ação imprudente: uma vez por rodada, pode gastar 2 PD para preencher um espaço de ímpeto.', 'Você também pode gastar 5 PD para preencher dois espaços de uma vez.', 1);
H('Executor', 'Homebrew', 'Força bruta', 'Em vez de entender o enigma, você tenta todas as possibilidades. Quando falha em examinar, não perde PD.', 'Em um desafio de acesso, você pode gastar 3 PD para tentar de novo na mesma ação.', 1);
H('Executor', 'Homebrew', 'Ímpeto controlado', 'Você pode apagar espaços de ímpeto para somar dados bônus depois de já ter rolado o teste.', 'Ao fazer isso, pode somar o bônus na RA do teste em vez do total.', 1);
H('Executor', 'Homebrew', 'Retaliação', 'A dor te empurra para frente. Uma vez por rodada, quando perde PV, você preenche um espaço de ímpeto.', 'Você também preenche um espaço quando perde PD.', 1);
H('Executor', 'Homebrew', 'Tenacidade', 'Você se recusa a cair. Recebe +1d4 em testes de lesão e não fica inconsciente enquanto estiver morrendo.', 'O bônus vira +1d6 e também vale quando você rola na tabela de lesões.', 1);

// ---------- Analista ----------
H('Analista', 'Oficiais', 'Amor pela descoberta', 'Quando examina um ponto de interesse e recebe uma informação nova, você recupera 1 PD.', 'Você recupera 2 PD.');
H('Analista', 'Oficiais', 'Olhar infalível', 'Em testes para examinar, você pode gastar 2 PD para rolar de novo um dos dados.', 'Você pode rolar de novo um dado sem custo, uma vez por teste.');
H('Analista', 'Oficiais', 'Curandeiro', 'Gaste uma ação e 2 PD para tratar um aliado: teste de Medicina (DT 7). Se passar, ele recupera PV iguais à RA do teste. Só uma vez por cena em cada alvo. (Ficha do Irmão Cavan, playtest beta.)', '');
H('Analista', 'Oficiais', 'Leitura de combate', 'Em combate, sempre que gasta uma ação para se defender, você recebe um marcador de análise.', 'Você recebe dois marcadores.');
H('Analista', 'Homebrew', 'Análise instintiva', 'Você analisa por hábito todo ambiente. No início de cada cena, recebe 2 marcadores de análise.', 'Na primeira vez em cada cena que gastar marcadores, cada marcador muda o dado em até 2 pontos.', 1);
H('Analista', 'Homebrew', 'Análise rápida', 'Uma vez por rodada, você pode gastar 1 PD para receber um marcador de análise como ação livre.', 'Você também pode gastar 3 PD para receber dois marcadores de uma vez.', 1);
H('Analista', 'Homebrew', 'Racionalidade inflexível', 'Você domina o medo pela razão: usa Mente em vez de Emoção para calcular seus PD e como atributo base de Disciplina.', 'Em qualquer teste, pode gastar 2 PD para trocar o atributo usado por Mente.', 1);
H('Analista', 'Homebrew', 'Ponto fraco', 'Quando faz um ataque, você recebe um marcador de análise.', 'Você recebe dois marcadores.', 1);
H('Analista', 'Homebrew', 'Prever ataque', 'Você lê os padrões de ataque dos inimigos. Ao sofrer um ataque, pode gastar marcadores de análise para reduzir os dados do atacante — isso pode diminuir a RA e até cancelar críticos.', 'Cada marcador gasto assim reduz o dado em até 2 pontos.', 1);

// ---------- Vigilante ----------
H('Vigilante', 'Oficiais', 'Antecipação tática', 'No início de um combate, você pode gastar 2 PD para ganhar uma rodada em que age antes de todos os outros personagens e NPCs.', 'Você recebe essa rodada extra automaticamente, sem gastar PD.');
H('Vigilante', 'Oficiais', 'Esquiva', 'Uma vez por rodada, quando sofre um ataque, pode fazer um teste de Acrobacia oposto ao ataque como ação livre. Se vencer, evita o ataque.', 'Você recebe +1d6 nesse teste, como se tivesse usado uma ação para se defender.');
H('Vigilante', 'Oficiais', 'Guardião', 'Você recebe +1 PV por patamar e, uma vez por rodada, quando um aliado em alcance curto sofre um ataque, pode gastar 2 PD para virar o alvo do ataque.', 'O bônus vira +3 PV por patamar.');
H('Vigilante', 'Oficiais', 'Varredura ampla', 'Quando investiga um ponto de interesse, você escolhe duas perícias e recebe as informações das duas.', 'Você escolhe três perícias.');
H('Vigilante', 'Homebrew', 'Aproveitar brecha', 'Quando um ser erra um ataque contra você, ou você vence um teste oposto de ataque, recebe +1d6 em qualquer teste contra ele na próxima rodada.', 'O dado vira d10.', 1);
H('Vigilante', 'Homebrew', 'Eclético', 'Ao fazer um teste de uma perícia, você pode gastar 1 PD para subir o dado um passo, sem passar do limite do patamar.', 'Você pode subir vários passos de uma vez.', 1);
H('Vigilante', 'Homebrew', 'Interrupção estratégica', 'Uma vez por cena, você pode gastar 2 PD para agir durante a ação de um inimigo, antes de ela acontecer. Se a interrupção tornar a ação inviável, o alvo perde a ação.', 'Você pode usar uma vez por rodada.', 1);
H('Vigilante', 'Homebrew', 'Planejamento defensivo', 'Você sempre calcula rotas de fuga. Você e seus aliados recebem +1d6 no primeiro teste de Vigor e no primeiro de Disciplina de cada cena de conflito.', 'Além disso, todos recebem +1d6 no primeiro teste de qualquer cena de conflito.', 1);

// ---------- Paranormais (habilidades de elemento) ----------
H('Paranormal', 'Geral', 'Aprender ritual', 'Escolha um ritual de qualquer elemento e aprenda-o. Pode ser escolhida várias vezes, mas você só conhece rituais até a metade do valor da sua Mente.', 'Um ritual aprendido assim vira seu ritual predileto: a PA dele cai 5 para você.');
H('Paranormal', 'Geral', 'Resistência elemental', 'Escolha um elemento: você recebe resistência 5 contra dano dele.', 'A resistência vira 10.');
H('Paranormal', 'Sangue', 'Arma de sangue', 'Você pode gastar 2 PV para fazer brotar uma arma de sangue do braço, que causa RA+2 de dano de Sangue.', 'A arma surge sem custo e o dano vira RA+4.');
H('Paranormal', 'Sangue', 'Sangue de ferro', 'Você é muito mais resistente: soma o valor de Físico aos PV duas vezes, em vez de uma.', 'Você recebe +1d6 em testes de Vigor.');
H('Paranormal', 'Sangue', 'Sangue fervente', 'Com menos da metade dos PV, seu Físico e todas as perícias de Físico sobem um passo.', 'Sobem dois passos.');
H('Paranormal', 'Sangue', 'Sangue vivo', 'Com metade dos PV ou menos, você recupera 2 PV no início de cada rodada (sem passar da metade).', 'A cura vira 5 PV por rodada.');
H('Paranormal', 'Morte', 'Escapar da morte', 'Na primeira vez em uma cena de conflito em que seus PV zerariam, você fica com 1 PV.', 'Além disso, na primeira vez em cada cena que rolar na tabela de lesões, conta como um 20 natural.');
H('Paranormal', 'Morte', 'Golpe entrópico', 'Uma vez por rodada, você pode somar 1d8 ao dano de um ataque, mas perde PV igual ao dano extra.', 'O dano extra vira 1d12.');
H('Paranormal', 'Morte', 'Potencial aprimorado', 'A Morte te deixa apático ao Medo: você soma o valor de Emoção aos PD duas vezes, em vez de uma.', 'Você recebe +1d6 em testes de Disciplina.');
H('Paranormal', 'Morte', 'Surto temporal', 'Uma vez por cena, você pode gastar 5 PD para receber uma ação adicional no seu turno.', 'Você pode usar uma vez por rodada.');
H('Paranormal', 'Conhecimento', 'Expansão de conhecimento', 'O Conhecimento expande sua personalidade: você recebe uma habilidade de um perfil que não é o seu.', 'Escolha entre uma segunda habilidade de outro perfil ou a versão aprimorada da que já aprendeu.');
H('Paranormal', 'Conhecimento', 'Precognição', 'Um sexto sentido acelera sua reação: se usar uma ação para se defender, você se defende de todos os ataques da rodada.', 'Você recebe os benefícios de se defender o tempo todo, sem gastar a ação.');
H('Paranormal', 'Conhecimento', 'Sensitivo', 'Você recebe +1d8 em testes de Intimidar, Enganação e Persuasão.', 'Quem usar uma dessas perícias contra você tem o dado dela reduzido um passo.');
H('Paranormal', 'Conhecimento', 'Visão do oculto', 'Você não enxerga pelos olhos: recebe +1d8 em Percepção e enxerga no escuro.', 'O bônus vira +1d12 e você sente pessoas até através de paredes.');
H('Paranormal', 'Energia', 'Afortunado', 'Uma vez por rodada, pode pagar 2 PD para rolar de novo um dado que tirou 1.', 'Você pode usar quantas vezes quiser por rodada.');
H('Paranormal', 'Energia', 'Golpe de sorte', 'Se dois dados tirarem o valor máximo em um teste, é um crítico para você, mesmo com valores diferentes.', 'Qualquer teste com dados iguais é crítico para você, mesmo abaixo de 6 (exceto falhas críticas).');
H('Paranormal', 'Energia', 'Manipular entropia', 'Quando um ser em alcance curto faz um teste, você pode gastar 2 PD para fazê-lo rolar de novo o dado mais alto.', 'Você também pode gastar 4 PD para ver todos os dados e escolher quantos serão rolados de novo.');
H('Paranormal', 'Energia', 'Número da sorte', 'Você tem um número da sorte, que começa em 7 em toda sessão. Pode trocar o valor de um dado de um teste pelo número da sorte; o número trocado vira o novo número da sorte.', 'Você pode trocar o número da sorte por valores rolados por qualquer ser na mesma cena.');

// ---------- Perfis de afinidade (NEX 50%) ----------
H('Afinidade', 'Sangue', 'Instinto sanguinário', 'Em qualquer rolagem, você pode somar um dado de sangue (começa em d4, funciona como dado bônus). Se ele for a RA do teste, o Sangue altera o resultado: uma catástrofe sangrenta definida pelo mestre, passando ou não. Alterações: 60% — dado d8, e ao sofrer dano você tem uma redução de passo em testes mentais por uma rodada; 80% — dado d12, dentes e garras (ataques sempre armados, cura 1 PV ao causar dano com eles; ao sofrer dano, teste de Disciplina DT 10 ou ataca com garras na próxima rodada); 99% — dado d20, garras curam metade do dano e a PA de rituais de Sangue cai mais 5.');
H('Afinidade', 'Morte', 'Guardar energia potencial', 'Ao usar uma ação, você pode armazená-la e passar a vez: guarda uma ação extra para usar a qualquer momento antes do próximo interlúdio (máximo 1). Alterações: 60% — guarda 2 ações, mas tem redução de passo para interagir com outros enquanto guarda; 80% — guarda 3, e itens no inventário viram cinzas ao fim da missão (salvo amaldiçoados por Morte); 99% — guarda 4, pode gastar uma ação guardada para desintegrar um item médio e a PA de rituais de Morte cai mais 5.');
H('Afinidade', 'Conhecimento', 'Previsão acorrentada', 'Você enxerga as correntes: recebe um dado acorrentado (d6). No começo de cada sessão, role e anote. Sempre que vir um ser fazer um teste, pode gastar um dado acorrentado para trocar o valor de um dos dados do teste por ele. Alterações: 60% — segundo dado acorrentado e efeito permanente de Terceiro olho; 80% — dados viram d8 e você sente todos os seres em alcance curto; 99% — terceiro dado, fica permanentemente cego e a PA de rituais de Conhecimento cai mais 5.');
H('Afinidade', 'Energia', 'Sorte maldita', 'Uma vez por rodada, ao rolar um dado, pode gastar 3 PD para virá-lo de ponta-cabeça e ficar com o novo resultado. Alterações: 60% — custo 2 PD e, no começo de cada cena, role 1d6 numa tabela de condições caóticas; 80% — custo 1 PD e condições piores; 99% — sem custo, condições extremas e a PA de rituais de Energia cai mais 5.');

// ---------- Alterações paranormais universais ----------
H('Alteração', 'NEX 20%', 'Alteração paranormal (20%)', 'Seu Ocultismo sobe um passo permanentemente. Em troca, o contato constante com o paranormal atrapalha seu convívio: escolha uma perícia para descer um passo permanentemente.');
H('Alteração', 'NEX 40%', 'Alteração paranormal (40%)', 'O paranormal faz uma pequena mudança no seu corpo ou mente (descreva-a). Escolha uma perícia para descer um passo e outra para subir um passo, permanentemente.');

// Condições caóticas da Sorte maldita (Energia 60%+): [60%, 80%, 99%]
const CAOS_ENERGIA = [
  ['Você tem uma redução de passo em testes com Mente até o fim da cena.', 'Também em Emoção.', 'Em todos os testes.'],
  ['Uma vez por cena, o mestre pode te desafiar no par ou ímpar; se perder, perde a ação.', 'Até 2 vezes por cena.', 'Até 3 vezes por cena.'],
  ['O mestre escolhe uma palavra: sempre que você a disser, perde 1 PD.', 'Perde 2 PD.', 'Perde 3 PD.'],
  ['Por uma rodada, sua ação é decidida aleatoriamente.', 'Por duas rodadas.', 'Pela cena toda.'],
  ['Role seu dado de Físico e anote. Na primeira vez que esse valor sair num dado nesta cena, todos os seres adjacentes sofrem 1d6 de dano.', 'O dano vira 1d8.', 'O dano vira 1d12.'],
  ['Nada acontece (por enquanto).', 'Nada acontece (por enquanto).', 'Nada acontece (por enquanto).'],
];

// Grupos e sub-abas usadas no catálogo
const GRUPOS_HAB = ['Executor', 'Analista', 'Vigilante', 'Vocações', 'Paranormal', 'Afinidade', 'Alteração'];
// Vocações também viram habilidades no catálogo
VOCACOES.forEach(v => HABILIDADES.push({ grupo: 'Vocações', sub: v.hb ? 'Homebrew' : 'Oficiais', nome: v.hab + ' (' + v.nome + ')', desc: v.desc, aprimorado: v.aprimorado, hb: v.hb }));

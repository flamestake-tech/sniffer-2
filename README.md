# Sniff3r 2 — fichas de Ordem Paranormal 2 (playtest)

> **Projeto de fã, não oficial.** Ordem Paranormal é uma criação de Rafael Lange (Cellbit), publicada pela Jambô Editora. Este site não tem ligação com eles nem com o C.R.I.S., e não tem fins lucrativos.

O Sniff3r 2 é o irmão do [Sniff3r](https://github.com/flamestake-tech/sniff3r), com o mesmo layout, mas com as regras do **Ordem Paranormal 2**. Como o sistema ainda está em playtest, as regras vêm de duas fontes:

- **Playtest oficial (Atos 1 e 2):** atributos e perícias em dados, teste de atributo + perícia contra DT 7, RA e RB, críticos e falhas críticas, perfis, investigação, combate e ferimentos simplificados.
- **"Engenharia reversa do Ordem 2" (v4, documento da comunidade):** vocações, habilidades, níveis e patamares, NEX e afinidade, rituais por pontuação alvo, itens, riqueza e bestiário. O conteúdo especulativo aparece com a etiqueta **HB**.

Os textos estão resumidos com palavras próprias.

## Situação atual

Por enquanto o site roda **sem Firebase (modo local)**: as fichas ficam salvas só no navegador de quem usa, sem login do Google e sem campanhas compartilhadas entre pessoas. Dá pra exportar e importar backup pelo menu do avatar. Para ligar o Firebase depois, devolva ao `index.html` os quatro scripts do Firebase (iguais aos do Sniff3r) e publique o `firestore.rules`.

## Como funciona

Site estático (HTML, CSS e JavaScript puro, sem build), igual ao Sniff3r. Roda no GitHub Pages.

- **Login e dados:** usa o **mesmo projeto Firebase do Sniff3r** (`sniff3r-a5266`). O login com Google e o perfil (nome e foto) são os mesmos, mas fichas, campanhas e homebrew ficam em coleções separadas, com o prefixo `o2_` (`o2_agents`, `o2_campaigns`, `o2_homebrew`). Nada do Sniff3r (Ordem 1) é misturado.
- **Modo local:** sem o Firebase, roda só no navegador (dados no `localStorage`).

## Publicar

1. Crie um repositório novo (ex.: `sniffer-2`) e suba todos os arquivos desta pasta na raiz.
2. **Settings → Pages → Deploy from a branch → main / (root).**
3. **Firestore → Regras:** cole o `firestore.rules` desta pasta e clique em **Publicar**. Ele já traz as regras do Sniff3r **e** as do Sniff3r 2 juntas, então serve para os dois sites.
4. O domínio `flamestake-tech.github.io` já está autorizado no Firebase (é o mesmo do Sniff3r). Se publicar em outro domínio, adicione-o em **Authentication → Configurações → Domínios autorizados**.

## O que tem

- **Criação de agente em 5 passos:** perfil (com conceito), vocação, atributos (d6 + 2 aumentos, distribuição de PV/PD), perícias (pontos = Mente + 2, máximo d6) e toques finais.
- **Ficha:** atributos em três círculos, nível, patamar, NEX, barras de Vida e Determinação, PD temporários, recurso do perfil (ímpeto, marcadores de análise, prontidão), afinidade (dado de sangue, ações guardadas, dados acorrentados, sorte maldita), pontos de armadura, testes de lesão e trauma com DT crescente e o botão **Fim de cena**.
- **Rolagens do Ordem 2:** atributo + perícia, dados bônus (máx. 4 dados, soma dos 3 maiores), passos, DT, RA/RB, crítico e falha crítica com a tabela de efeitos. **Ajustar último teste** para gastar marcadores de análise, usar a prontidão, virar um dado (Energia) ou trocar por um dado acorrentado (Conhecimento). O Executor enche o ímpeto sozinho quando falha.
- **Abas:** Combate (ataques com RA/RB + bônus, rajada, explosiva, munição), Habilidades (perfil Base/Aprimorado/Máximo, vocação, catálogo), Rituais (versões normal/discente/verdadeiro e conjuração fase a fase com PD), Inventário (riqueza, espaços de compra, limite de itens, traços e traços especiais, dado de munição, kit médico), Vínculos e Descrição.
- **Campanhas:** convite por link, escudo do mestre com PV/PD/recursos dos agentes e combate por **rodadas e fases** (sem iniciativa), marcando quem já agiu.
- **Ameaças:** zumbi de Sangue, Succ, Espreitador, Ciborgue e o Sniff3r adaptado, com rolagens de perícia, ataque e presença perturbadora.
- **Homebrew:** ameaças, habilidades, rituais e itens no formato do Ordem 2.
- **Mecânicas úteis:** testes, investigação, combate, personagem, paranormal, itens e interlúdio.

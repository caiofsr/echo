---
name: Echo
description: Interface pessoal de trabalho no modo Operate, herdada da variante B aprovada.
colors:
  primary: "#365b3e"
  primary-hover: "#27482f"
  background: "#f5f5f0"
  foreground: "#252c29"
  surface: "#fdfdf8"
  white: "#ffffff"
  muted: "#59665b"
  border: "#d6dcd3"
  input-border: "#9aa797"
  focus: "#426b48"
  error: "#9e3636"
  selected: "#e6eddf"
  selected-text: "#284b30"
  nav-hover: "#edf0e7"
  icon-fill: "#d6e4cc"
typography:
  headline:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "clamp(1.8rem, 4vw, 2.35rem)"
    fontWeight: 650
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  title:
    fontSize: "1.8rem"
    fontWeight: 650
    letterSpacing: "-0.035em"
  body:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "1rem"
  label:
    fontSize: "0.9rem"
    fontWeight: 550
  supporting:
    fontSize: "0.8rem"
  timer:
    fontFamily: "ui-monospace, monospace"
    fontSize: "1.5rem"
rounded:
  control: "8px"
  container: "12px"
spacing:
  compact: "0.5rem"
  regular: "1rem"
  section: "1.5rem"
  spacious: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0.65rem 1rem"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.control}"
    padding: "0.65rem 1rem"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "0.65rem 1rem"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.control}"
    padding: "0.8rem"
  navigation-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.selected-text}"
    rounded: "{rounded.control}"
    padding: "0.65rem 0.9rem"
---

# Brief de design · Echo

> Se este arquivo e o código discordarem, o código vale até a pessoa decidir. Registre o conflito em Open questions. O brief abaixo vem antes da especificação de tokens; a especificação continua a partir de "Design System: Echo".

## Product

Ferramenta web pessoal de um único freelancer para organizar tarefas, registrar o tempo trabalhado e faturar clientes, sem reconstruir períodos e valores em ferramentas separadas. É usada no computador e no celular, com os mesmos dados. O Quadro é a entrada padrão, e o cronômetro global aparece em todas as telas. Tarefa principal: começar a registrar o trabalho em um toque e confiar que horas e faturas estão certas. Detalhes de escopo e regras ficam em `PRODUCT.md` e `docs/planning/echo-v1-spec.md`.

## Audience and voice

Uma pessoa só, a própria dona do produto: técnica, conhece bem o domínio e usa o Echo todo dia. Voz amigável, mas breve. Rótulos são curtos e diretos ("Iniciar", "Fatura emitida"). Estados vazios e confirmações podem ter um toque de calor ("Nada por aqui ainda."). Explicações aparecem só quando há consequência: exclusões, bloqueios, cancelamentos, valores.

Português do Brasil, com o vocabulário de `GLOSSARY.md` (fatura não é recibo; registro de horas não é tarefa). Fuso configurável, America/Recife por padrão. Moedas BRL e USD; o PDF da fatura pode sair em português ou inglês.

## Mood

Palavras: **nítido, acolhedor, confiável**. Bonito, funcional e muito fácil de usar.

Nunca como: um **painel SaaS genérico** (cartões de KPI, gráficos por toda parte, gradientes azul e roxo) nem um **ERP corporativo** (tabelas cinza densas, texto miúdo, barras cheias de botões).

## Brand

- Sistema de design no código: shadcn/ui `base-nova` (`components.json`), 10 componentes em `src/components/ui`, 85 variáveis CSS em `src/styles.css`. Fonte do sistema de design: `src/styles.css` e `src/components/ui`; o guia do FigCraft (`Echo.figcraft`, página "Guide") espelha essa fonte. Os valores sincronizados ficam em `design-sync.json`.
- Tema: **só escuro**, com neutros quentes. Fundo `#121211`, barra lateral `#161615`, superfícies `#1c1b1a`, elevadas `#242321`, texto `#f1eee8`, verde primário `#a9d5a6` com texto `#132a18`, seleção `#3e5a44`, erro `#ff9f97`, aviso `#f0c27a`.
- Tipografia: pilha do sistema, sem fonte de exibição. Dígitos de horas e valores em numerais tabulares; cronômetro em monoespaçada.
- Formas: raio 10px nos controles (`--radius`), 14px nos cards (`radius-xl`) e 20px nos diálogos e folhas (`radius-2xl`); superfícies planas, separadas por fundo e borda. Proposta do redesign, ainda não no código: sombra só em elementos flutuantes (menus, diálogos, toasts, cronômetro flutuante do celular).
- Ícones: autorais, em SVG editável, feitos com a skill `soft-icons` (18 em `public/icons`, encapsulados por `EchoIcon`).
- Logo: marca textual "Echo" com ponto verde.

## References

- **Protótipo aprovado, variante B** (`docs/prototypes/echo-prototype.html`): levar a organização e as interações; evitar os dados fictícios e a paleta clara, que deixou de ser o tema.
- **Things 3**: levar a tipografia cuidada (hierarquia por tamanho e peso, sem caixas em volta), a facilidade de uso (criar e mover com um gesto, sem formulários longos) e os pequenos detalhes (animações curtas e discretas ao concluir ou mover algo); evitar gestos e visual que só funcionam em Mac ou iPhone.
- **Stripe, faturas e recibos**: levar o documento limpo (quem, o quê, quanto, quando), estados sem ambiguidade (rascunho, emitida, paga, cancelada) e números alinhados em numerais tabulares, à direita; evitar a cara de painel do dashboard, com gráficos e cartões de métricas.
- **Linear**: levar a nitidez (alinhamento preciso, ícones pequenos e consistentes, nada sobrando) e o quadro fluido (arrastar entre colunas de forma suave e previsível); o que evitar não foi definido (ver Open questions).

## Constraints

- Web, no computador e no celular, com largura mínima de 320px. Até 720px, a navegação desce para uma segunda linha em colunas iguais, e o quadro mostra uma coluna por vez.
- Só tema escuro. O contraste segue o WCAG AA sobre `#151515` e `#222222`.
- Foco visível de 2px em todo controle, nomes acessíveis em ações só com ícone e entrada que aceita gerenciadores de senha.
- Componentes de interface só pelo shadcn/ui, adaptados aos tokens do Echo (`AGENTS.md`).
- Movimento: pequeno e com propósito (concluir, mover, iniciar e parar), em até cerca de 200ms. `prefers-reduced-motion` remove animações.
- Nada de ações offline na primeira versão; estados de conexão e de sessão expirada precisam estar desenhados.

## Decisions log

- 2026-12-12: o brief do craft fica no topo do `DESIGN.md` e a especificação de tokens continua abaixo, porque mantém o frontmatter que outras ferramentas leem e evita um segundo arquivo.
- 2026-12-12: só tema escuro, por escolha da pessoa; o escuro já é o que o app mostra hoje (`className="dark"` em `src/routes/__root.tsx`).
- 2026-12-12: voz amigável, mas breve; mood nítido, acolhedor, confiável; nunca painel SaaS genérico nem ERP.
- 2026-12-12: referências escolhidas pela pessoa a partir de três sugestões (Things 3, Stripe e Linear), porque ela não tinha referências próprias.
- 2026-12-12: brief aprovado pela pessoa.
- 2026-12-12: sistema de design importado para o FigCraft (`/Users/caio/Documents/ArtCraft MCP/FigCraft/Echo.figcraft`, página "Guide"). Entraram 32 variáveis do tema escuro (27 cores e 5 raios), na coleção `echo`, modo `Dark`, com a regra de nomes `color/primary` ↔ `--primary`. Também entraram todos os componentes com matriz de estados, os 18 ícones e o índice de componentes. A pessoa pediu tudo. Valores lidos do código e conferidos contra o bloco `.dark` (0 divergências).
- 2026-12-12: lacunas da importação corrigidas no código e no guia, a pedido da pessoa. Os tamanhos do Button passam a declarar 44px (ícones quadrados de 44px via `.button-icon`). O Textarea agora usa a base `.input`. O toast de erro ganhou borda e título em `--error`. O Accordion ganhou padding horizontal de 16px no gatilho e no painel. No `.dark`, `card`, `popover`, `accent`, `destructive` e `ring` (com os foregrounds) viraram apelidos de `surface`, `secondary`, `error` e `focus`. O `theme-color` mudou para `#151515`.
- 2026-12-12: escalas de tipografia e espaçamento criadas no `:root` de `src/styles.css` e aplicadas a todo o CSS do app. Tipografia: tamanhos `caption`, `small`, `label`, `body`, `subheading`, `heading`, `timer`, `title` e `headline`; pesos de 400 a 750; alturas de linha; espaçamento entre letras; famílias. Espaçamento: de `--space-2xs` (4px) a `--space-6xl` (64px), mais os apelidos `compact`, `regular`, `section` e `spacious`. Os nomes evitam os namespaces do Tailwind (`--weight-*` em vez de `--font-weight-*`). Espelhadas no FigCraft como variáveis. Os botões e os itens do menu usam padding vertical de 8px e ficam na altura mínima de 44px.

- 2026-12-13: redesign completo das 8 áreas no FigCraft (página "Redesign · Telas", 22 pranchas; ícones em "Redesign · Ícones"; direção em "Redesign · Direção"). Direção "Calmo, quente e preciso": camadas escuras quentes (`#121211` fundo, `#161615` barra lateral, `#1C1B1A` superfície, `#242321` elevada), texto `#F1EEE8`/`#A9A59D`, sálvia `#A9D5A6` só para a ação principal e o tempo correndo. Porquê: o brief pede acolhedor e nítido, e os cinzas neutros liam como painel genérico.
- 2026-12-13: números em SF Pro com algarismos tabulares, em vez de monoespaçada. Porquê: mantém o alinhamento sem trocar de família no meio da linha.
- 2026-12-13: estrutura nova. Desktop: barra lateral com o cronômetro fixo embaixo. Celular: barra inferior (Quadro, Horas, Faturas, Clientes, Ajustes) e cronômetro flutuante acima dela. Porquê: o cronômetro é a ação mais frequente e precisa ficar a um toque em qualquer tela.
- 2026-12-13: o Quadro mantém arrastar e soltar, com "Mover tarefa" (coluna e posição) como alternativa pelo teclado. No celular, um seletor de coluna no topo troca as colunas. Porquê: arrastar não é acessível sozinho.
- 2026-12-13: ícones v2 com a skill soft-icons: 19 ícones, cada um em versão ilustrada (128) e simplificada (16–24px), validados e renderizados nos fundos do app. Materiais reais (papel, madeira, latão, argila, sálvia). Botões principais sálvia não levam ícone, porque o ícone sálvia some sobre o fundo sálvia.
- 2026-12-13: sombra passa a existir só em elementos flutuantes (diálogos, menus, toasts, cronômetro flutuante), em duas forças: `--shadow-floating` e `--shadow-overlay`. Aprovado pela pessoa e já no código.
- 2026-12-13: tokens do redesign exportados do FigCraft para `src/styles.css` via craft-sync: neutros quentes no `.dark`, raio base 10px, e oito tokens novos (`sidebar`, `raised`, `subtle`, `warning`, `running`, `running-border`, `divider`, `radius-2xl`) com classes no `@theme`. Lint, typecheck, 91 testes e build passaram. Porquê: aplicar a direção aprovada ao sistema antes de implementar as telas.
- 2026-12-13: telas do redesign implementadas no código, com os estados novos. A pessoa escolheu "visual + estados novos", trocar todos os ícones pelos v2 e as sombras já agora. Entraram: barra lateral e barra inferior com o cronômetro; Entrar com ilustração, contagem regressiva no limite de tentativas e aviso sem conexão; aviso "Sem conexão" no app inteiro; contagem acima de 24 h; Quadro com cartões novos, arrastando, erro ao mover no próprio cartão e arquivadas vazio; Horas agrupadas por dia com resumo do período; Faturas em formulário e prévia lado a lado; Clientes e Configurações em cartões. CSS novo em `src/styles/` (um arquivo por área), regras antigas removidas.
- 2026-12-13: no celular, a barra de cima mantém a marca e um botão "Sair", diferente das pranchas (que não mostram sair no celular). Porquê: sem ele não há como sair pelo celular.
- 2026-12-13: Clientes e Configurações ficam com as seções empilhadas no celular, sem as abas segmentadas das pranchas 6.2 e 7.2. Porquê: os testes e o fluxo atual esperam as duas seções visíveis; as abas ficam como pergunta aberta.
- 2026-12-13: as linhas da prévia de fatura continuam por projeto, não por registro com caixa de seleção como na prancha 5.1. Porquê: mudar isso é regra de negócio, não visual.
- 2026-12-13: dez tokens derivados entraram só no código (`card-border`, `skeleton`, `scrim`, `error-*`, `warning-*`, `shadow-*`), calculados com `color-mix` a partir dos existentes, para não espalhar hex soltos. Registrados em `design-sync.json` › notes, fora dos tokens acordados até virarem variáveis no FigCraft.
- 2026-12-13: o tamanho pequeno do botão só reduz texto e preenchimento; a altura continua 44px, inclusive nos botões só de ícone. Porquê: alvo de toque mínimo, cobrado pelos testes de Configurações.
- 2026-12-13: um botão principal por tela. Em Clientes, com o painel de edição aberto, "Novo cliente" vira secundário e "Salvar" é o principal.
- 2026-12-19: anotações do registro de horas com hierarquia visual: hora em legenda, texto em `--font-size-small` com entrelinha relaxada, ações alinhadas ao texto, e composer e editor no mesmo contêiner com borda `card-border` e fundo `surface`. Porquê: a anotação é o conteúdo; o campo deve parecer um só bloco. Só CSS em `src/styles/hours.css`.
- 2026-12-19: dropdown (Select) anima abertura (1000ms, com mola) e fechamento (300ms; eram 150ms e 110ms, ajustados porque pareciam rápidos demais) como sanfona: o menu se desdobra de cima para baixo, com mola ao assentar (`--duration-spring` 1000ms, `--ease-spring`), e as opções aparecem em sequência (60ms entre elas, até 240ms). Os atributos vêm do Base UI. Substitui a versão de deslizamento de 10px, que ficou feia. Porquê: pedido da pessoa; a mola é o caráter pedido, e fica bem acima do teto de ~200ms do brief só para a abertura do menu. Vale em todas as telas que usam o Select, porque o componente é compartilhado. Movimento reduzido remove as transições pela regra global.
- 2026-12-19: tokens de movimento criados (`--duration-enter` 200ms, `--duration-exit` 300ms, `--duration-spring` 1000ms, curvas `--ease-enter`, `--ease-exit` e `--ease-spring`), nas variáveis `duration/enter`, `duration/exit` e `duration/spring` da coleção `echo` no FigCraft. Prancha "Select · movimento" na página Guide, com a matriz de estados do Select. Aprovado pela pessoa. Porquê: o Select já anima no código; sem token, o tempo ficava solto nas regras.
- 2026-12-19: acordeão de cada registro em Horas ganha a mesma sanfona com mola (altura via `--accordion-panel-height` do Base UI, `--duration-spring` e `--ease-spring`), e a seta gira com a mesma curva. Porquê: a pessoa apontou que a animação deveria estar no acordeão de registros, não só no Select.
- 2026-12-19: a mola (`--ease-spring`) vale só na abertura do Select e do acordeão de registros; o fechamento é um `@keyframes` espelho da abertura, de 300 ms em `ease-in`, sem sobreposição; keyframe porque o Base UI espera as animações terminarem antes de remover o elemento, e a seta do acordeão gira sem mola. Porquê: a pessoa viu o fechamento oscilando, que vinha da mola aplicada também ao recolher.
- 2026-12-19: o Select deixa de ter animação (abertura, fechamento e opções). Pedido da pessoa. A prancha "Select · movimento" saiu do guia, porque descrevia o movimento removido. Os tokens de movimento continuam, usados pelo acordeão de registros em Horas.
- 2026-12-19: os controles segmentados (colunas do Quadro no celular e Ativas/Arquivadas) ganham um destaque único que desliza até a opção ativa, com `--duration-slide` (350ms) e `--ease-spring`. Implementado pelo hook `src/hooks/use-segmented-indicator.ts`, sem mudar a marcação. Porquê: pedido da pessoa; o destaque deve rolar até a seleção, não trocar de uma vez.
- 2026-12-19: no celular, "Nova coluna" sai do fim do Quadro e vai para o diálogo "Gerenciar colunas", junto de renomear, reordenar e remover. Porquê: pedido da pessoa; a criação de colunas pertence ao gerenciamento, não à lista de tarefas.
- 2026-12-19: botões e espaçamento só em Horas e anotações: `.hours-page .button` ganha espaço entre ícone e texto e um leve encolhimento ao pressionar; o `Button` do sistema não mudou. Porquê: escolha da pessoa, que limitou o alcance a Horas.
- 2026-12-25: movimento de lista no Quadro, em "Gerenciar colunas" e em Clientes: ao mover, os itens deslizam do lugar antigo para o novo (200ms, `--ease-enter`), e o que chega aparece com opacidade e 4px. Hook `src/hooks/use-list-motion.ts`, que respeita movimento reduzido. A Tarefa muda de lugar na hora e volta se o servidor recusar. Porquê: pedido de animações pela pessoa; mover é um dos momentos previstos no brief.
- 2026-12-25: diálogos entram em 200ms (8px de subida; no celular, 48px, como folha). O fundo escuro não anima, para não piscar ao ir de um diálogo a outro. Páginas, dias de Horas e a prévia da fatura entram só com opacidade, em 200ms. O ponto do cronômetro pulsa devagar (2s) enquanto conta. O Select continua sem animação.
- 2026-12-25: "Parar cronômetro" nos detalhes da Tarefa passa de vermelho a sálvia, como "Parar" no cronômetro global. Porquê: a mesma ação tinha duas cores, e parar não é destrutivo. As ações dos detalhes ficam em grade de duas colunas.
- 2026-12-25: "Adicionar anotação" passa a botão secundário. Porquê: um botão principal por tela; em Horas é "Registro manual".
- 2026-12-25: em Horas, o nome da Tarefa não se repete quando é igual ao título, e registro faturado sem anotação não mostra a linha "Nenhuma anotação". Datas em Faturas no formato dd/mm/aaaa. Porquê: menos ruído.
- 2026-12-25: todos os campos usam `FormField`, `Textarea` e `Select` do sistema; os `<select>` e `<textarea>` nativos saíram. Diálogos de cadastro usam `EntityDialog`, que confirma antes de descartar o que foi digitado, agora também no Quadro.

## Open questions

- Animação e Select: o Select é compartilhado e agora anima em todas as telas. Confirmar se todas aceitam a mesma duração.
- Anotações: "Concluído agora" (destacar a nova anotação) e "Excluir" (confirmação ou desfazer) ficaram sem resposta na lista de estados.
- Anotações: falha ao salvar ainda usa só toast; a lista de estados propôs texto de erro no próprio painel.
- Horas: a renderização visual (desktop e celular 320px) ainda não foi conferida em tela.
- FigCraft: os tokens da guia (coleção `echo`, modo `Dark`) batem com `src/styles.css` e `design-sync.json`. Os botões de Horas não estão no guia, porque são ajuste local da tela.

- A especificação abaixo ("Design System: Echo") e os tokens do frontmatter descrevem o **tema claro**, que saiu do escopo. Reescrevê-los para o escuro ou apagar o claro de `src/styles.css`? Até decidir, vale o código.
- As pranchas do redesign usam os valores hex dos tokens, não as variáveis ligadas. Ligar às variáveis, agora que os tokens estão no código?
- O tema claro (`:root`) não recebeu os tokens novos.
- Abas segmentadas no celular em Clientes (Clientes/Projetos) e Configurações (Empresa/Pagamento/Trabalho), como nas pranchas 6.2 e 7.2: implementar e ajustar os testes?
- Os dez tokens só do código (`card-border`, `error-*`, `warning-*`, `shadow-*` e outros) devem virar variáveis no FigCraft?
- A especificação abaixo diz que Quadro, Horas e Faturas estão indisponíveis; hoje já há quadro, exclusão de tarefas e PDF de fatura. Atualizar o texto.
- Do Linear, o que evitar? Sugestões: densidade pensada para equipes e menus por toda parte.
- Atalhos de teclado (iniciar e parar o cronômetro, criar tarefa) não foram escolhidos. Ficam fora? (assumido: fora por enquanto)
- Dois paddings de 0.1rem (pílula de etiqueta e estado vazio da coluna) ficaram fora da escala por serem ajustes ópticos. Arredondar para `--space-2xs`?
- O Select inválido segue desenhado como "proposto": herda de `.input[aria-invalid]`, mas nenhuma tela mostra esse estado hoje.

# Design System: Echo

## Overview

**Creative North Star: "Operate"**

Echo usa uma interface de trabalho pessoal em português. O sistema implementado herda a variante B aprovada: fundo claro levemente quente, verde nas ações e navegação no topo. O conteúdo usa uma coluna central larga no aplicativo e uma coluna curta no acesso.

Este documento registra `src/styles.css`, os componentes locais e a interface atual. Os espaços de Quadro, Horas, Faturas e Cadastros ainda apresentam estados de indisponibilidade. Sua aparência não comprova entrega dos fluxos planejados, teste remoto ou implantação.

**Key Characteristics:**

- Verde para ações, seleção e desenhos dos ícones.
- Tipografia de sistema, bordas finas e controles arredondados.
- Navegação superior que ocupa uma segunda linha no celular.

## Colors

O verde acompanha neutros quentes; os tokens do frontmatter são normativos.

### Primary

O verde primário identifica ações principais e traços dos ícones. O verde mais escuro aparece no hover do botão principal. A seleção usa fundo verde claro e texto verde escuro.

### Neutral

O fundo geral usa `background`. Cabeçalho usa `surface`; campos e o painel do cronômetro usam branco. `foreground` identifica títulos e texto principal. `muted` identifica descrições e ações secundárias. `border` separa o cabeçalho e contorna botões secundários; campos usam `input-border`.

O foco usa `focus`; mensagens e bordas de campos inválidos usam `error`.

**The Selection Rule.** Mostre a página atual com fundo de seleção, texto escuro e `aria-current="page"`.

## Typography

A interface usa a pilha de sistema registrada em `typography.body`. Não há fonte de exibição separada. Dígitos do cronômetro usam monoespaçada e numerais tabulares.

O título de acesso usa `headline`; títulos internos usam `title`. O subtítulo dos estados vazios tem tamanho de 1.1rem e peso 600. Rótulos e botões usam `label`; notas usam `supporting`. Descrições longas usam entrelinha 1.65, e a descrição do estado vazio ocupa até 40ch.

A marca textual tem tamanho de 1.8rem, peso 750, entrelinha 1 e espaçamento de letras de -0.04em. Seu ponto usa verde atenuado.

## Layout

No desktop, uma barra lateral de 14.5rem fica fixa à esquerda, com a marca, os quatro destinos, o cronômetro e, no pé, Configurações e Sair. O conteúdo usa preenchimento de 1.75rem 2rem, com 24px entre blocos; cada página abre com um cabeçalho (título de 1.8rem e ações à direita).

Até 767px, a barra lateral vira uma barra de cima (marca e Sair) e uma barra inferior fixa com cinco abas: Quadro, Horas, Faturas, Clientes e Ajustes. O cronômetro flutua logo acima da barra inferior; o conteúdo reserva 10rem embaixo para não ficar escondido.

Entrar divide a tela no desktop (ilustração à esquerda, cartão de acesso à direita) e empilha tudo no celular.

## Elevation & Depth

As áreas se separam por camadas de fundo quentes (`background`, `sidebar`, `surface`, `raised`) e bordas suaves (`card-border`). Sombra só em elementos que flutuam sobre o conteúdo: `--shadow-floating` para menus, toasts e o cronômetro flutuante do celular; `--shadow-overlay` para diálogos.

**The Floating Shadow Rule.** Nada que fica no fluxo da página leva sombra.

## Shapes

Controles e links de navegação usam o raio `control`; painéis e estados vazios usam `container`. Botões e campos têm bordas de 1px. Os ícones locais usam viewBox 24 por 24, contorno de 1.65 e terminações arredondadas.

## Components

### Buttons

Os botões têm altura mínima de 2.75rem, texto de 0.9rem, peso 550 e espaço interno de 0.65rem 1rem. A variante principal usa verde e texto branco. A variante outline usa branco e borda neutra. A variante ghost usa fundo transparente e texto secundário. Outline e ghost recebem fundo de seleção no hover. A transição de fundo dura 0.15s. O estado desabilitado usa opacidade 0.55 e cursor de espera.

### Inputs / Fields

Campos ocupam toda a largura, têm altura mínima de 3rem, texto de 1rem e preenchimento de 0.8rem. O rótulo fica acima com intervalo de 0.55rem. O controle de visibilidade da senha ocupa o lado direito do campo; o texto reserva 3.5rem desse lado. Campos inválidos recebem borda de erro.

Todos os controles interativos usam contorno de foco de 2px, afastado 4px. O link para pular ao conteúdo aparece ao receber foco.

### Navigation

Itens da barra lateral com 44px de altura, ícone de 22px e texto de 15px; o selecionado usa o fundo `secondary`, sem mudar o peso. No celular, as abas mostram ícone acima do texto; Configurações aparece como "Ajustes".

### Cards / Containers

Cartões usam `surface`, borda `card-border`, raio de 14px e preenchimento de 20px. Diálogos usam `raised`, raio de 20px e `--shadow-overlay`; no celular viram folhas presas embaixo. O estado vazio é um só componente (`EmptyState`): ícone ilustrado de 72px, título, descrição e ações.

### Icons

`public/icons` guarda os 19 ícones v2 em SVG editável, cada um em versão ilustrada e em versão simplificada (`-sm`). `EchoIcon` escolhe a simplificada até 28px. Ícones decorativos usam texto alternativo vazio; o controle fornece o nome acessível. Botões principais sálvia não levam ícone.

### Motion

O indicador de carregamento gira em um segundo, linearmente. A preferência por movimento reduzido remove animações e transições.

## Do's and Don'ts

### Do:

- **Do** reutilize os tokens e as variantes locais de botão e campo.
- **Do** preserve foco visível, rótulos em português e nomes acessíveis em ações com ícones.
- **Do** mantenha o cronômetro a um toque em qualquer tela: na barra lateral no desktop e flutuando no celular.
- **Do** use as versões SVG simplificadas locais nos tamanhos pequenos.

### Don't:

- **Don't** use sombra em cartões e outros elementos que ficam no fluxo da página.
- **Don't** escreva cores soltas nas telas; derive um token.

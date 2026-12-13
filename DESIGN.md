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
- 2026-12-13: sombra passa a existir só em elementos flutuantes (diálogos, menus, toasts, cronômetro flutuante). Proposto; a regra "sem sombras" continua valendo no código até o export.
- 2026-12-13: tokens do redesign exportados do FigCraft para `src/styles.css` via craft-sync: neutros quentes no `.dark`, raio base 10px, e oito tokens novos (`sidebar`, `raised`, `subtle`, `warning`, `running`, `running-border`, `divider`, `radius-2xl`) com classes no `@theme`. Lint, typecheck, 91 testes e build passaram. Porquê: aplicar a direção aprovada ao sistema antes de implementar as telas.
- 2026-12-13: um botão principal por tela. Em Clientes, com o painel de edição aberto, "Novo cliente" vira secundário e "Salvar" é o principal.

## Open questions

- A especificação abaixo ("Design System: Echo") e os tokens do frontmatter descrevem o **tema claro**, que saiu do escopo. Reescrevê-los para o escuro ou apagar o claro de `src/styles.css`? Até decidir, vale o código.
- As pranchas do redesign usam os valores hex dos tokens, não as variáveis ligadas. Ligar às variáveis, agora que os tokens estão no código?
- Os tokens novos ainda não são usados por nenhuma tela do código; entram na implementação do redesign. O tema claro (`:root`) não recebeu os tokens novos.
- Estados marcados "proposto" nas pranchas (sem conexão, contagem muito longa, arquivadas vazio, arrastando, entre outros) ainda não existem no código.
- A especificação abaixo diz que Quadro, Horas e Faturas estão indisponíveis; hoje já há quadro, exclusão de tarefas e PDF de fatura. Atualizar o texto.
- Do Linear, o que evitar? Sugestões: densidade pensada para equipes e menus por toda parte.
- Atalhos de teclado (iniciar e parar o cronômetro, criar tarefa) não foram escolhidos. Ficam fora? (assumido: fora por enquanto)
- Tokens de movimento (durações e curvas): o código ainda não tem.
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

O aplicativo usa cabeçalho horizontal com marca, quatro destinos e ações de sessão. O conteúdo tem largura máxima de 1440px, margem automática e preenchimento de 2rem 2.5rem 4rem. O painel do cronômetro precede o conteúdo da rota.

Até 720px, o cabeçalho quebra linha. A navegação ocupa quatro colunas iguais na segunda linha, com ícone acima do texto. O conteúdo usa preenchimento de 1.25rem 1rem 3rem. A interface tem largura mínima de 320px. O ícone do painel do cronômetro fica oculto nesse intervalo e seus dígitos passam a 1.15rem.

O acesso ocupa pelo menos a altura visível da janela. O formulário tem largura máxima de 25rem e margem automática. A página usa preenchimento lateral fluido entre 1.5rem e 5rem no desktop e 1.5rem no celular.

## Elevation & Depth

Os componentes atuais não usam sombras. Bordas e diferenças de fundo separam as áreas. O estado vazio usa uma camada verde clara translúcida, enquanto campos e cronômetro usam branco.

**The Flat Surface Rule.** Preserve a separação por fundo e borda nos componentes atuais.

## Shapes

Controles e links de navegação usam o raio `control`; painéis e estados vazios usam `container`. Botões e campos têm bordas de 1px. Os ícones locais usam viewBox 24 por 24, contorno de 1.65 e terminações arredondadas.

## Components

### Buttons

Os botões têm altura mínima de 2.75rem, texto de 0.9rem, peso 550 e espaço interno de 0.65rem 1rem. A variante principal usa verde e texto branco. A variante outline usa branco e borda neutra. A variante ghost usa fundo transparente e texto secundário. Outline e ghost recebem fundo de seleção no hover. A transição de fundo dura 0.15s. O estado desabilitado usa opacidade 0.55 e cursor de espera.

### Inputs / Fields

Campos ocupam toda a largura, têm altura mínima de 3rem, texto de 1rem e preenchimento de 0.8rem. O rótulo fica acima com intervalo de 0.55rem. O controle de visibilidade da senha ocupa o lado direito do campo; o texto reserva 3.5rem desse lado. Campos inválidos recebem borda de erro.

Todos os controles interativos usam contorno de foco de 2px, afastado 4px. O link para pular ao conteúdo aparece ao receber foco.

### Navigation

Links superiores combinam ícones de 17px e texto de 0.9rem. A página selecionada usa peso 600. No celular, o texto passa a 0.78rem. Configurações usa ícone de 19px, nome acessível e o mesmo tratamento de seleção. Sair combina texto e ícone.

### Cards / Containers

O painel do cronômetro usa borda verde clara, preenchimento de 1.1rem 1.4rem e alinhamento horizontal. O estado vazio centraliza ícone de 32px, título, descrição e indicação de disponibilidade. Sua altura mínima passa de 340px para 320px no celular.

### Icons

`public/icons` guarda os SVGs locais editáveis. `EchoIcon` encapsula a geometria em SVG nativo, sem IDs ou referências externas. As versões atuais são desenhos simplificados para tamanhos pequenos, com preenchimento verde claro e contornos verdes. Não representam materiais ou volume 3D. Ícones decorativos usam `aria-hidden`; o controle deve fornecer o nome acessível. No botão principal, o traço herda a cor do texto.

### Motion

O indicador de carregamento gira em um segundo, linearmente. A preferência por movimento reduzido remove animações e transições.

## Do's and Don'ts

### Do:

- **Do** reutilize os tokens e as variantes locais de botão e campo.
- **Do** preserve foco visível, rótulos em português e nomes acessíveis em ações com ícones.
- **Do** mantenha a navegação superior em quatro colunas no intervalo móvel implementado.
- **Do** use as versões SVG simplificadas locais nos tamanhos pequenos.

### Don't:

- **Don't** descreva os ícones pequenos atuais como ilustrações 3D.
- **Don't** apresente os estados de indisponibilidade como fluxos concluídos.
- **Don't** acrescente sombras aos componentes documentados como planos.

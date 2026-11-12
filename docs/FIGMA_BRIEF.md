# Brief / prompt para o Figma Make — identidade visual do Pharos RPG

> Base: cores declaradas nos decks do projeto (`build/sprint2.tex`, `build/sprint2_pptx.py`),
> screenshots do app embutidos nos PDFs do processo criativo e contrastes recalculados
> com a fórmula WCAG de luminância relativa.
> Cole o bloco abaixo no Figma Make. Depois de gerado, exporte cada artboard como PNG 2x
> e me mande: extraio os hex por região, confiro cada par de contraste e só então
> `constants/design-tokens.ts` é tocado.

---

## Prompt (cole inteiro)

```
Crie a identidade visual do Pharos RPG, um aplicativo de apoio para sistemas de RPG
autorais, construídos do zero por um mestre. Há dois perfis de uso: o mestre (preparação,
combate, bestiário, journal) e o jogador (ficha de personagem, inventário, magias, pet).
O app é usado no celular pelo jogador e no laptop pelo mestre, durante a mesa.

PERSONALIDADE DO PRODUTO
- É uma ferramenta de mesa, não um VTT. Tudo precisa ser legível no meio de um combate
  em andamento, de um glance, sob pressão de tempo.
- O dono do sistema escreve lore, mapas e regras à mão. A interface deve parecer um
  caderno de campanha bem organizado: denso o suficiente para ser útil, nunca ornamental.
- Números (dano, HP, rolagens, CA) são o conteúdo mais importante. Devem ser a coisa
  mais clara de qualquer tela.

ÂNCORAS DE COR — roxo e vinho, vindas dos próprios decks do projeto
Proveniência: `#5B2829`, `#532654`, `#8B3F3D`, `#C98C84`, `#FAF9F5`, `#F5F1EB`, `#EFE6DD`,
`#231A1A`, `#312624`, `#6E5D59`, `#292522`, `#342F2B`, `#3B342F`, `#9A9AF5` são literais
dos decks. `#5A2A6E`, `#A0344A` e `#E4675B` são derivados (interpolados entre o plum dos
decks e o roxo do app) — estão aqui porque passam nos mínimos de contraste, não porque
apareçam nos PDFs.
Use exatamente estes valores como ponto de partida, e só ajuste um par se ele falhar
no teste de contraste:
- Vinho / bordô #5B2829      -> estrutural: banda de cabeçalho, cabeçalhos de tabela, lado do mestre
- Plum / roxo profundo #532654 -> estrutural secundário
- Roxo de interação #5A2A6E  -> botões, links, aba ativa, card selecionado
- Periwinkle #9A9AF5         -> acento claro sobre surface escura, contorno de foco
- Terracota #8B3F3D          -> acento semântico: avisos, timers, condições ativas
- Terracota clara #C98C84    -> acento legível sobre fundo escuro
- Vermelho de HP #A0344A (modo claro) / #E4675B (modo escuro). #E4675B dá 4,62:1 sobre
  #292522 mas apenas 4,03:1 sobre #342F2B: use em barras e ícones na surface elevada,
  e como texto pequeno só sobre o background.
- Papel #FAF9F5, creme #F5F1EB, tinta de caixa #EFE6DD
- Tinta #231A1A, tinta do corpo #312624, muted #6E5D59
- Modo escuro: background #292522, surface #342F2B, surface elevada #3B342F

REGRAS DE CONTRASTE que você deve satisfazer
- Todo texto/foreground: mínimo 4,5:1.
- Toda borda, ícone e indicador não textual: mínimo 3:1.
- Escreva a razão calculada ao lado de cada swatch, para eu poder verificar.
- NÃO coloque essas cores lado a lado: bordô #5B2829 contra plum #532654 dá 1,00:1,
  bordô contra roxo #5A2A6E dá 1,12:1, e o filete escuro #4A443E sobre #292522 dá 1,58:1.
  Os três são invisíveis. Quando duas delas se encontrarem, interponha um neutro quente.

ENTREGABLES
1. "Palette board" — dois artboards, claro e escuro. Para cada token: swatch, hex rotulado,
   nome do papel e o contraste medido contra a surface onde ele aparece.
2. Ficha do personagem (mobile, 390x844) com: cabeçalho de identidade, barras de HP e
   recursos, badges de proficiência, badges de condição, lista de magias, inventário.
3. HUD de combate do mestre (desktop, 1280x800) com: ordem de iniciativa, turno ativo,
   barras de HP, botões de ação, log de combate.
4. Kit de componentes em um artboard: botão primário, botão secundário, campo de texto,
   card com borda, badge (sucesso/aviso/erro/desconhecido), barra de progresso, tab bar,
   modal, estado vazio.
5. O mesmo tela em dois estados, lado a lado: claro e escuro.

ESTRUTURA E TIPOGRAFIA
- Ritmo de espaçamento 4px e 8px. Raios 4 / 8 / 12; pill só para chips.
- Papéis tipográficos, não fontes de marca: uma serifada para lore e texto narrativo,
  uma sans simples para labels de UI, e uma monoespaçada ou tabular para dano, rolagens
  e stats. O aplicativo usa fontes do sistema, então o layout precisa sobreviver se a
  serifada for substituída por uma serif padrão. Escala: display 28, h1 22, h2 18,
  body 15, label 12, números 14.
- Alvo mínimo de toque 44px no iOS e 48px no Android. Mostre isso no kit de componentes.
- Todo estado deve ter texto ou ícone, nunca só cor. Inclua um estado "desconhecido"
  marcado com "?" e um estado "pronto" marcado com check.

O QUE EVITAR
- Nada de glassmorphism, blur, gradientes decorativos ou ilustração sobre superfícies de dados.
  Custo de renderização em Android intermediário é uma restrição real.
- Nenhum clichê de fantasia: textura de parchment, ornamento medieval, fontes pixel ou
  de jogo exageradas.
- Não sobrepor roxo e vinho, nem usar cor de acento como texto do corpo.
- Não inventar tipos de tela, fluxos ou regras de RPG. Use apenas as telas listadas.

FORMATO DE SAÍDA
- Um artboard por entregável, cada um nomeado pelo seu papel.
- Rotule cada cor com seu valor hex como texto visível.
- Use variáveis do Figma para os tokens, para que eu possa lê-los depois.
```

---

## Segundo passe, se o resultado vier genérico

```
Mantenha a estrutura. Mudem apenas a paleta. Reconstrua em torno de dois âncoras:
bordô #5B2829 e roxo #5A2A6E, com um neutro quente entre eles. Imprima a razão de
contraste de cada par de tokens no board e marque em vermelho qualquer par abaixo de
4,5:1 para texto ou 3:1 para bordas. Remova toda cor que apareça em menos de três
lugares.
```

---

## Contrastes já medidos para estes âncoras

| Par | Razão | Verdict |
|---|---|---|
| tinta `#231A1A` / papel `#FAF9F5` | 16,15 | AAA |
| creme `#F5F1EB` / bordô `#5B2829` | 10,48 | AAA |
| roxo `#5A2A6E` / branco | 10,55 | AAA |
| plum `#532654` / papel | 11,24 | AAA |
| terracota `#8B3F3D` / branco | 7,30 | AA |
| muted `#6E5D59` / papel | 5,91 | AA |
| periwinkle `#9A9AF5` / charcoal `#292522` | 6,02 | AA |
| terracota clara `#C98C84` / charcoal | 5,48 | AA |
| HP `#A0344A` / branco | 6,81 | AA |
| HP `#E4675B` / charcoal | 4,62 | AA |
| **bordô / plum** | 1,00 | invisível |
| **bordô / roxo** | 1,12 | invisível |
| **filete `#D9CFC9` / papel** | 1,45 | invisível |
| **muted / surface escura `#342F2B`** | 2,12 | FAIL |

Os quatro últimos são exatamente os pares que o Figma tende a usar juntos, porque
aparecem juntos nos decks. Eles precisam de um neutro entre si.

## Como exportar para validação

- Um PNG por artboard, a 2x (`File → Export → 2x`).
- Mínimo: a palette board e uma tela da ficha do jogador (fatia prioritária).
- Devolverei uma tabela `token → valor → contraste medido → verdict` antes de qualquer
  mudança em `constants/design-tokens.ts`.

## O que não muda por causa do Figma

- Expo 54 / React Native 0.81; os componentes existentes continuam sendo a base.
- Tipografia: system fonts primeiro, conforme a decisão do operador.
- Nenhuma paleta entra em `theme.ts` sem aprovação.

## Resultado (2026-11-12)

O brief foi aplicado. Segunda exportação em `C:\Users\Usuario\Downloads\Pharos Identidade\`
(7 artboards), validada pixel a pixel:

- **41/41 contrastes rotulados conferem** com a fórmula WCAG, delta 0,00. Nenhum
  número do design era inventado.
- As âncoras pedidas aparecem literais: banda `#5B2829`, plum `#532654`, ação
  `#5A2A6E` (claro) / `#9A9AF5` (escuro), terracota `#8B3F3D` / `#C98C84`, HP
  `#A0344A` / `#E4675B`, papel `#FAF9F5`, creme `#F5F1EB`, charcoal `#292522`,
  surface `#342F2B`, elevada `#3B342F`.
- O design **assumiu a extensão semântica** que havia sido derivada por nós:
  `success #566766` / `#7FB6A8`, `info #3A5A86` / `#9A9AF5`, `gold #7A5A24` /
  `#E8B45C`, `error #A0344A` / `#F0786C`.
- Regras normativas que viraram contrato de código:
  1. card se separa por borda sólida (1 px `#6E5D59` claro, `#C98C84` escuro),
     não por preenchimento — os fills diferem só 1,07–1,15:1;
  2. banda bordô no escuro precisa de filete interno de 1 px `#C98C84`;
  3. `#E4675B` é barra/ícone, nunca texto de erro; erro escuro textual é `#F0786C`;
  4. `onPrimary` fixo: `#FAF9F5` sobre `#5A2A6E`, `#231A1A` sobre `#9A9AF5`;
  5. chip selecionado sem alpha: claro `fill #E2DAE1 · texto #5A2A6E · borda #5A2A6E`,
     escuro `fill #433F49 · texto #FAF9F5 · borda #9A9AF5`.

Duas coisas o design ainda não resolve:

- **"Rótulo/valor de HP sobre surface: `#231A1A`"** só vale no modo claro; sobre
  `#342F2B` essa tinta é 1,29:1. Nas artboards escuras o valor de HP é `#FAF9F5`.
- **Serif para narrativa** (`ui-serif, Georgia, serif`) não é implementável em
  React Native 0.81 no Android sem `expo-font` e fonte versionada.

Aprovação: o operador validou A × D × E em `/theme-preview`, claro e escuro.
Direção **E — "Vinho de Mesa"** aprovada. Análise completa em
`docs/IDENTIDADE_VISUAL.md` §11 e §12.

# Identidade visual do Pharos RPG — proposta

> **Status:** proposta em análise. A **fatia 1** (camada de tokens + seletor A × D)
> está implementada; nenhuma tela de jogo existente foi redesenhada.
> Aprovação do operador continua sendo requisito antes de aplicar uma paleta às
> telas de `app/(player)/` e `app/(gm)/`.

Base de referência: commit `c6b122c` (`feat: add initial configuration files for Pharos RPG
design tooling`), Expo 54 / React Native 0.81 / React 19.

---

## 1. Diagnóstico medido

### Gates do checkout atual (executados em `chore/pharos-design-tooling`)

| Gate | Comando | Resultado |
|---|---|---|
| Runtime | `node --version` | v24.14.0 |
| Pacotes | `pnpm --version` | 10.20.0 |
| Testes | `node --test "tests/*.cjs"` | 117 pass, 0 fail (4,2 s) |
| Lint | `EXPO_NO_DOTENV=1 pnpm lint` | exit 0, sem findings |
| Type-check | `pnpm exec tsc --noEmit` | sem erros |
| Export web | `pnpm exec expo export --platform web` | OK, `dist/` gerado |

Export web (tamanho por rota, para dimensionar custo de assets fontes/imagens):
`grimoire 46.5 kB`, `biography 69.7 kB`, `combat 50.4 kB`, `inventory 51.1 kB`,
`my-campaigns 53.8 kB`, `gm-combat-screen 43.9 kB`, `session-combat 47.1 kB`.

### Debt visual

- **441** ocorrências de cor literal (`#hex`) em `app/`, `components/`, `constants/`,
  `context/` e `utils/` (407 fora de `constants/theme.ts`).
- **34** delas dentro do próprio `constants/theme.ts`.
- Concentração maior: `components/modals/SavingThrowPromptModal.tsx` (20),
  `components/campaign/CombatArea.tsx` (12), `components/session/ActiveTurnInterface.tsx` (9),
  `components/rpg/NpcCard.tsx` (7), `components/session/ReactionOverlay.tsx` (7),
  `components/rpg/ActionTracker.tsx` (6), `components/rpg/StanceSelector.tsx` (5),
  `components/campaign/CampaignWorkspace.tsx`, `PlayerCampaignWorkspace.tsx`,
  `CampaignAuthForm.tsx` (3 cada).
- `theme.ts` é o tema Material genérico (`#6200ea` / `#03dac6`) — não comunica RPG/mesa.
- Tipografia: nenhuma fonte é carregada; há `fontFamily: "monospace"` e
  `Platform.OS === "ios" ? "Menlo" : "monospace"` hardcoded em
  `CampaignWorkspace.tsx`, `CampaignAuthForm.tsx`, `PlayerCampaignWorkspace.tsx`
  e `CombatLog.tsx`. `expo-font` já está nas dependências, sem uso.
- Contraste de bordas: `border: #e0e0e0` sobre `#ffffff` = **1,32:1**;
  `#333333` sobre `#1e1e1e` = **1,32:1**. Divisores atuais são invisíveis para
  baixo vision e não atendem o mínimo de 3:1 para elementos não textuais.

### Contraste calculado (WCAG, fórmula de luminância relativa)

| Par | Valor | Razão | Verdict |
|---|---|---|---|
| texto `#333333` / fundo claro `#f0f2f5` | 11,27:1 | OK |
| texto `#e0e0e0` / fundo escuro `#121212` | 14,19:1 | OK |
| secundário `#666666` / `#ffffff` | 5,74:1 | OK |
| border `#e0e0e0` / `#ffffff` | 1,32:1 | FAIL |
| border `#333333` / `#1e1e1e` | 1,32:1 | FAIL |

Ou seja: o texto está bem; a estrutura (bordas, divisores, chips) é o problema real.

---

## 2. Direções candidatas

Todas as paletas abaixo vêm do dataset `ui-ux-pro-max` (`colors.csv`, `styles.csv`) e
foram recalculadas por contraste. **Nenhuma foi aplicada.**

### A — "Roxo de Mesa" (recomendada: evolução do identidade existente)

| Token | Claro | Escuro |
|---|---|---|
| background | `#F4F4FB` | `#0F0F23` |
| surface | `#FFFFFF` | `#1E1C35` |
| primary | `#6A3AB8` | `#7C3AED` |
| primary text | `#FFFFFF` | `#FFFFFF` |
| secondary | `#0E9E8F` | `#03DAC6` |
| accent (ação) | `#C22B45` | `#F43F5E` |
| border | `#B7BDC8` | `#6B7280` |
| muted | `#5A6172` | `#94A3B8` |
| HP | `#C62828` | `#EF5350` |
| Focus | `#1565C0` | `#42A5F5` |
| Gold / loot | `#B7861F` | `#FFCA28` |

Contraste verificado: `#FFFFFF` sobre `#7C3AED` = **5,70:1**; `#E2E8F0` sobre `#1E1C35` =
**13,38:1**; `#94A3B8` sobre `#1E1C35` = **6,44:1**; `#6B7280` sobre `#1E1C35` = **3,41:1**;
`#FFCA28` sobre `#1E1C35` = **10,79:1**.
Porque funciona: mantém o roxo como âncora (zero re-aprendizado, migração barata) e
corrige os divisores. Estilo compatível com "Dark Mode (OLED)" (custo baixo, sem blur/animação).

### B — "Spotlight Gold" (dramática, mesa de jogo)

`background #0F0F23`, `surface #1B1B30`, `primary #1E1B4B`, `accent #CA8A04`,
`foreground #F8FAFC`. Contraste de texto forte (18:1), mas `primary` sobre `surface`
= **1,05:1** — o primary precisa ser redefinido como texto/botão com `#CA8A04`
(**5,62:1**) ou deixar de ser usado como preenchimento. Alto risco de "tela toda igual".

### C — "Terminal de Dados" (mestre em desktop, densidade alta)

`background #020617`, `surface #0E1223`, `primary #0F172A`, `accent #22C55E`.
Bom para HUD de combate e grids, mas ler páginas longas de ficha em verde/preto
é menos confortável e o RPG tem muito texto narrativo.

### Anti-patterns que o dataset sinaliza para este produto

- 2D flat sem hierarquia de profundidade (para a direção "Immersive").
- Cor como único indicador de estado (condition badges, HP, turno).
- Glassmorphism/blur em listas longas no mobile: custo de render alto
  (`drivers: animation, blur`) em dispositivos Android de mesa.
- Fontes pixel/Orbitron para corpo de texto: ilegível em fichas longas.

---

## 3. Tipografia (restritiva em React Native)

React Native não aceita `@import` de Google Fonts como CSS. Para usar fontes externas
é preciso versionar os arquivos em `assets/fonts/` e carregálos com `expo-font`
(já instalado). Isso aumenta o bundle e exige verificar licença (OFL na maioria).

| Opção | Fonte | Custo | Nota |
|---|---|---|---|
| 1 | System (`-apple-system` / Roboto) + `monospace` nativo | zero | Identidade mais fraca; já é o estado atual |
| 2 | **Space Grotesk** (display) + **Inter** (corpo) + **JetBrains Mono** (números) | ~3 TTFs versionados | Licença OFL; legibilidade alta; mono para dano, rolagens e stats |
| 3 | Russo One + Chakra Petch | ~2 TTFs | "gaming bold"; display agressivo, corpo menos legível em fichas |

Recomendado: **opção 2**, com mono reservado a números de dano, rolagens e stats
— substitui os `Menlo`/`monospace` hardcoded.

---

## 4. Tokens propostos (estrutura, não valores finais)

Estrutura sugerida, mantendo as chaves existentes para não quebrar chamadas:

```
constants/design-tokens.ts
  space:    4, 8, 12, 16, 24, 32, 48          // ritmo 4/8dp
  radius:   4, 8, 12, 16
  type:     display 28, h1 22, h2 18, body 15, label 12, mono 14
  touch:    Platform.select({ ios: 44, android: 48 })
  motion:   press 120ms, modal 240ms, exit 180ms  // exit < enter
  states:   pressed, disabled, focus (outline 2px)
```

`theme.ts` continuaria exportando `lightTheme`/`darkTheme`, mas só como **valores**
da paleta aprovada. Componentes passariam a consumir tokens, não hex.

Regra de estado: todo badge de condição/HP/turno deve ter **texto ou ícone** além da
cor (guideline `color-only`, severidade alta).

---

## 5. Plano de migração (fatias aprováveis individualmente)

1. **Tokens + paleta** — criar `constants/design-tokens.ts`, atualizar valores de
   `theme.ts`. Gate: `tsc --noEmit`, lint, `node --test`. ✔ feito (§10)
2. **Regressão de hex** — teste que conta ocorrências de `#hex` fora de `theme.ts`/
   `design-tokens.ts` e falha se o número aumentar. Base inicial: 405 → alvo ≤120. ✔ feito junto com a fatia 1 (orçamento 407)
3. **Camada compartilhada** — `components/ui/ThemedModal.tsx`, `StatBar.tsx`,
   `AvatarPortrait.tsx`, `DateTimePickerField.tsx`.
4. **Cartas RPG** — `NpcCard`, `SkillCard`, `SpellCard`, `ConditionBadges`,
   `StanceSelector`, `ActionTracker`.
5. **Modais e combate** — `SavingThrowPromptModal`, `CombatArea`,
   `ActiveTurnInterface`, `DeathSaveMonitor`.
6. **Fontes** — só depois das fatias 1–5; adicionar `expo-font` com assets versionados
   e medir o aumento do bundle (baseline já medido na tabela do §1).

Cada fatia: commit próprio, testes, e confirmação visual em emulador/device — a
exportação web não valida a UI nativa.

---

## 6. Ferramentas e limites

- **Dembrandt** (MCP configurado, `0.39.2`, `DEMBRANDT_KEY` vazio): extrai DOM/CSS de
  páginas renderizadas. Não extrai estilos de uma interface que está dentro de uma
  imagem (ex.: mockup em Pinterest). Requer `install-browser` para Playwright.
- **ui-ux-pro-max** (skill instalada): duas buscas com `--stack react-native`
  (`"theme tokens dark mode React Native 0.81"` e `"dark mode theming"`) **não
  retornaram matches**. As orientações usadas vieram de `styles.csv`, `colors.csv`,
  `typography.csv` e `app-interface.csv`. Para detalhes específicos de RN 0.81,
  consultar a documentação oficial de Expo 54/RN 0.81 antes de implementar — sem
  atualizar a stack para acomodar sugestões.
- Evidência externa não autoriza dependências, assets remotos ou troca de tema.

---

## 7. Referências analisadas (evidência)

### 7.1 Pocket Bard — `https://www.pocketbard.app/`

Extraído com Dembrandt 0.39.2 (robots.txt permite a página). É o comparável mais próximo
do Pharos: companion app para mestres de RPG, web.

| Medido | Valor |
|---|---|
| Stack | Next.js 14.2.35, React 18, Tailwind 3.4.14, Headless UI |
| Sistema de ícones | Material Symbols (font) + Heroicons v2 (SVG) |
| Fundo dominante | `#FFF3E6` (cream) — areaFrac 0,87 da página |
| Surface | `#FFEDDC` (peach) |
| Ink/accent escuro | `#4E3116` (154 ocorrências), `#34241C`, `#684E3F` |
| Accent quente | `#FEB66B` (110), `#F6B581`, `#D09060` |
| Tipografia display | `efcoBrookshire` 72/60/48 px, peso 400, lineHeight 1.00 |
| Tipografia corpo/UI | `Caudex` 16–44 px (serif), pesos 400/600/700 |
| Tipografia utilitária | `Mulish` 12–20 px (sans); labels 20 px uppercase, tracking 4 px |
| Escala de espaçamento | 4 px base (4, 8, 10, 12, 14, 16, 20…) |
| Raios observados | 0, 4, 8, 10 e pill (9999 px) |
| Breakpoints | 480, 640, 768, 1024, 1280, 1536 |
| Variáveis de fonte | FILL 0–1, GRAD 0, opsz 24–48, wght 400–600 |

Licença: Caudex e Mulish constam como Google Fonts (tipicamente SIL OFL);
`efcoBrookshire` é self-hosted sem licença identificável — **não copiar** sem verificar.
Nota: o site opera em modo claro (`manifest.themeColor #ffffff`); o contraparte escuro do
Pharos é derivado, não medido nele.

### 7.2 Mock de referência (Pinterest)

`https://i.pinimg.com/736x/36/6d/6a/366d6a7a2c92e0a4c322e06cbcdb5726.jpg`
O DOM da página do Pinterest contém a UI do Pinterest, não a do mock — os valores abaixo
são **leitura visual aproximada**, não extração de CSS.

- Metáfora: caderno de mesa aberto (two-page spread) com separadores por tipo de conteúdo
  (`Journal`, `Map`, `Locations`, `Clues`, `Artifacts`, `Notes`, `Case Files`).
- Sidebar escura tipo couro com disco de progresso (62 %) e checklist de localidades
  (`3/5`, `4/6`, `2/5`).
- Páginas em papel parchment, ilustrações a traço de tinta, mapas com marcadores.
- Acentos verdigris/teal, terracota e ouro discreto; estados marcados com `?` e `✓`.

O que é transplantável (estrutura, não aparência literal): hierarquia por tipo de
material, progresso visível do preparo da sessão e estados explícitos `?`/`✓` — sempre
com texto ou ícone além da cor.

### 7.3 PDFs do processo criativo (Sprint 1)

Extraídos com `pypdf` (12 + 2 + 2 + 2 páginas). Síntese que condiciona a identidade:

- Persona: **Victor Kléber Mayrink, "O Arquiteto de Mundos"** — cria regras, mapas e lore
  próprios; métrica de sucesso é "diversão, surpresa e imersão contínua".
- Dores: sobrecarga no combate, retrabalho quando o grupo desvia da rota, dispersão de
  mídias (Obsidian + Docs + gavetas), improviso matemático sob pressão.
- Declaração formal do problema: falta uma **plataforma personalizável** para sistemas
  autorais que não trave a fluidez da sessão.
- Gap de mercado identificado: editores de notas (passivos), acervo físico (disperso) e
  VTTs tradicionais (configuração pesada).

Consequência visual: o app deve ler como **ferramenta de mesa pronta para uso imediato**,
não como VTT completo. Densidade média, tipografia serifada para lore e sans/mono para
números de combate.

Também existem na pasta: `Apresentação do Aplicativo - Pharos RPG.pdf` (12 p.),
`Orientacao_Sprint_2.pdf`, `Relatório Sprint 2 - Pharos RPG.pdf` (7 p.) e `sprint2.tex`.

### 7.4 Arquivo Figma Make — não acessível

`https://www.figma.com/make/5kLjIKaUW38b8LwXgflJOU/...`
- O MCP do Figma retornou: *"This tool is not supported for Make files. Supported file
  types: Design, Figjam, Slides, Figspec."*
- `robots.txt` de figma.com bloqueia `/make/*` — não vou contornar essa restrição.

Para analisar, preciso de uma destas: (a) o arquivo convertido/aberto como **Design**,
(b) screenshots das telas, ou (c) exportar como PDF/PNG. Sem isso, qualquer comentário
sobre ele seria invenção.

---

## 8. Direção derivada das referências: "Grimório de Mesa" (D)

Direção **D** nasce da interseção de 7.1 (paleta medida), 7.2 (metáfora de estrutura) e
7.3 (persona e dores). Contrastes recalculados para cada par.

### D-light — parchment (mesa clara)

| Token | Valor | Contraste medido |
|---|---|---|
| `background` | `#FFF3E6` | — |
| `surface` | `#FFEDDC` | texto `#2A1F18` = **14,07:1** |
| `text` | `#2A1F18` | 14,07:1 sobre surface |
| `textSecondary` | `#684E3F` | 6,69:1 (AA) |
| `primary` (fill de botão) | `#4E3116` | branco **11,83:1** (AAA) |
| `accent` (pill/destaque) | `#FEB66B` | ink `#34241C` **8,56:1** |
| `accent` decorativo (filete/ornamento) | `#C9A227` | 2,12:1 sobre surface / 2,21:1 sobre background → **não usar como texto** |
| `hp` | `#B14A3A` | 4,71:1 (AA) |
| `focus` | `#3A6A93` | 5,02:1 (AA) — `#4A7BA7` era 3,93:1, insuficiente para texto |
| `gold` (loot) | `#8A6414` como texto (4,70:1); `#E8B45C` como fill com `onAccentFill` `#2A1F18` (8,50:1) | `#E8B45C` como texto = 1,66:1 → só preenchimento |
| `border` | `#8A7365` | 3,90:1 (≥3:1) |
| `border` forte | `#6E5B4C` | 5,64:1 |

### D-dark — noite de mesa

| Token | Valor | Contraste medido |
|---|---|---|
| `background` | `#1C1410` | — |
| `surface` | `#2A1F18` | texto `#F5E7DC` = **13,27:1** |
| `text` | `#F5E7DC` | 14,99:1 sobre background |
| `textSecondary` | `#B9A79A` | 6,93:1 (AA) |
| `primary` (gold, fill) | `#E8B45C` | texto `#1C1410` **9,61:1** — **nunca branco** (1,89:1) |
| `hp` | `#C0493A` | 3,25:1 não-texto; 4,89:1 como texto grande |
| `success`/verdigris | `#7FB6A8` | 7,00:1 (AAA) |
| `focus` | `#8FB8D6` | 7,64:1 |
| `border` | `#8C7B6B` | 3,95:1 (≥3:1) |
| `border` forte | `#7A6A5C` | 3,09:1 |

Regras de estado e estrutura (de 7.2 e do catálogo UX):
- Raios 4 / 8 / 10 + pill; ritmo de espaçamento 4/8 px em tokens.
- Todo badge de condição, HP ou turno: cor + texto/ícone.
- Estados `?` (desconhecido) e `✓` (preparado) como linguagem de produto.
- Touch target `Platform.select({ ios: 44, android: 48 })`.

---

## 9. Decisão do operador (2026-11-12)

1. Direção: **prototipar D e A lado a lado** antes de escolher. Nenhuma das duas
   é ainda "a" identidade.
2. Tipografia: **system fonts primeiro**. Fontes versionadas (`expo-font` +
   `assets/fonts/`) ficam para uma fatia posterior, com medição de bundle.
3. Prioridade de fatias: **fichas do jogador (mobile)** antes do HUD do mestre.
4. Pendência: o arquivo Figma Make ainda não foi incorporado — precisa chegar como
   Design, screenshots ou PDF/PNG (§7.4).

**Registro da mesma data — validação visual concluída.** O operador conferiu
A × D × E em `/theme-preview`, claro e escuro. **E — "Vinho de Mesa" é a direção
aprovada.** Ela ainda não vira o `default` do código: `mesa` segue ativa até a fatia
dos chips, porque ligar E agora deixaria 28 blocos de texto branco literal sobre
`colors.primary` a 2,53:1 no modo escuro. Aprovação da identidade ≠ aprovação de
todas as telas.

---

## 10. Fatia 1 implementada: camada de tokens + seletor A × D

Criada na branch `feat/design-token-layer` (PR correspondente), sem tocar telas
existentes.

| Arquivo | Papel |
|---|---|
| `constants/design-tokens.ts` | Duas paletas completas (`mesa` = A, `grimorio` = D), função `contrastRatio` (fórmula WCAG), tokens de espaço/raio/tipo/toque/movimento |
| `constants/theme.ts` | Vira adaptador: zero hex literal, deriva de `PALETTES[ACTIVE_PALETTE]` |
| `context/ThemeContext.tsx` | Passa a expor `palette` e `setPalette` (seletor em memória, não persistido) |
| `components/ui/PaletteBoard.tsx` | Amostra de uma paleta com elementos reais: barra de HP (`StatBar`), badges, campo, botões, divisor, ícones e tabela de contrastes calculada |
| `app/theme-preview.tsx` | Tela `/theme-preview` que renderiza A e D lado a lado e alterna claro/escuro |
| `tests/design-tokens.cjs` | 7 testes: exactidão da fórmula, rejeição de hex inválido, paridade de chaves entre paletas, AA para texto, 3:1 para bordas/fills, `theme.ts` sem hex e **orçamento de hex hardcoded = 407** |

Estado do orçamento: `theme.ts` deixou de declarar cores (34 literais removidos).
Total fora de `design-tokens.ts`: **407** — exatamente o teto do teste. Maiores
devedores agora: `AreaAttackModal.tsx` (55), `SavingThrowPromptModal.tsx` (29),
`CampaignNpcList.tsx` (21), `AddNpcModal.tsx` (17), `CampaignEncounters.tsx` (17),
`AttackModal.tsx` (16).

Como ver as duas paletas:

```powershell
pnpm start          # device/emulador → navegar até /theme-preview
pnpm web            # browser → /theme-preview
# ou app inteiro em D:
$env:EXPO_PUBLIC_PHAROS_PALETTE = 'grimorio'; pnpm start
```

O seletor na tela muda a paleta do app inteiro durante a sessão; o padrão
continua sendo **A** até a aprovação.

**Validação executada:** `node --test "tests/*.cjs"` → 125 pass, 0 fail
(118 anteriores + 7 novos); `pnpm lint` → exit 0; `pnpm exec tsc --noEmit` → exit 0;
`expo export --platform web` → OK, `/theme-preview` prerenderizado.
**Não executado:** inspeção da UI em emulador/dispositivo — a exportação web não
valida a renderização nativa.

Gates de contraste embutidos no teste (falham se alguém editar um token):
texto ≥ 4,5:1 sobre surface e background, `onPrimary` ≥ 4,5:1 sobre `primary`,
`border` ≥ 3:1 sobre surface, `hp` ≥ 3:1.

### Ajustes que a medição obrigou

- `error` do modo escuro de A passou de `#F43F5E` (4,49:1) a **`#F2475E`** (4,59:1)
  para cumprir AA.
- `gold` de A claro (`#B7861F`) é 3,26:1: serve para ícone e filete, **não** para
  texto corrido. Em D, ouro como texto usa `#8A6414` (4,70:1) e `#E8B45C` só como
  preenchimento com `onAccentFill` escuro.
- `hp` de D escuro (`#C0493A`) é 3,25:1: barra e ícone; texto usa `error`
  (`#E4675B`, 4,89:1).

## 11. Direção E — "Vinho de Mesa" (Figma Make), validada por medida (2026-11-12)

O operador pediu que a identidade viesse do Figma Make, com roxo e vinho dos decks
como âncoras. O arquivo Make não é legível pelo MCP (`"This tool is not supported for
Make files"`) e `create_new_file` falhou por seat **View** na conta. Então o design
foi exportado como PNG e analisado pixel a pixel — nada foi inferido de rótulos.

### 11.1 Como foi medido

7 artboards exportados (`Palette board · Claro/Escuro`, `Kit de componentes`,
`Ficha de personagem · Claro/Escuro`, `HUD de combate · Claro/Escuro`), lidos com PIL:
contagem exata de cores por artboard, runs horizontais/verticais para descobrir
bordas reais, e transições de pixel para identificar o colorido de cada texto.

Distribuição da ficha clara: papel `#FAF9F5` 55,7 %, creme `#F5F1EB` 20,4 %,
banda bordô `#5B2829` 13,1 %, roxo de ação `#5A2A6E` 3,2 %, muted `#6E5D59` 2,5 %,
HP `#A0344A` 0,8 %, tinta `#231A1A` 0,6 %. A ficha escura é o espelho: charcoal
`#292522` 55,6 %, surface `#342F2B` 20,4 %, mesma banda bordô 13,1 %, periwinkle
`#9A9AF5` 3,2 %, terracota clara `#C98C84` 2,6 %, HP `#E4675B` 0,8 %.

Ou seja: **a proporção é idêntica nos dois modos** — só o papel troca. Isso confirma
que a hierarquia do design é estrutural, não decorativa.

### 11.2 Contrastes do design, recalculados de zero

Os 17 rótulos dos palette boards (15 pares distintos) conferem com a fórmula WCAG
(delta < 0,02). Nenhum número do Figma estava inventado:

| Par rotulado | Razão | Verdict |
|---|---|---|
| tinta `#231A1A` / papel `#FAF9F5` | 16,15 | AAA |
| bordô `#5B2829` / papel | 11,20 | AAA |
| plum `#532654` / papel | 11,24 | AAA |
| charcoal `#292522` / papel | 14,42 | AAA |
| surface `#342F2B` / papel | 12,56 | AAA |
| elevada `#3B342F` / papel | 11,60 | AAA |
| corpo `#312624` / creme | 13,02 | AAA |
| caixa `#EFE6DD` / tinta | 13,80 | AAA |
| roxo `#5A2A6E` / papel | 10,01 | AAA |
| terracota `#8B3F3D` / papel | 6,93 | AA |
| muted `#6E5D59` / caixa | 5,05 | AA |
| periwinkle `#9A9AF5` / surface | 5,24 | AA |
| terracota clara `#C98C84` / surface | 4,77 | AA |
| HP `#A0344A` / creme | 6,05 | AA |
| HP `#E4675B` / charcoal | 4,62 | AA |

### 11.3 O que a medição acrescentou (e o design não dizia)

1. **A separação de surfaces vem da borda, não do preenchimento.** Papel vs creme
   = 1,07:1; charcoal vs surface = 1,15:1; surface vs elevada = 1,08:1. O run
   de pixels mostra que os cards são delimitados por 1 px de `#6E5D59` (claro) e
   `#C98C84` (escuro) — 5,53:1 e 4,77:1. Sem essa borda, o card desaparece.
2. **A banda bordô no modo escuro é invisível contra o fundo** (1,29:1). O design
   só funciona porque a banda carrega texto papel (11,20:1) e a borda terracota
   separa. Regra embutida em `INVISIBLE_PAIRS`.
3. **`#E4675B` não serve como texto de erro no escuro**: 4,03:1 sobre `#342F2B`.
   Continua válido para barra de HP e ícone. O token `error` escuro foi definido
   como `#F0786C` (4,79:1), derivado e marcado como tal.
4. **`#4A443E` e `#D9CFC9`, filetes dos decks, não entraram**: 1,58:1 e 1,45:1.
   O design substituiu corretamente por `#6E5D59` / `#C98C84`.
5. **Sem `success`, `info` ou `gold` no design.** O kit de componentes usa
   terracota para aviso e neutro para "pronto"; não existe verde, azul ou ouro.
   Esses três tokens foram derivados (medidos, não chutados): `#566766` e `#A89B94`
   vêm dos decks; `#3A5A86`, `#7A5A24`, `#7FB6A8`, `#E8B45C` são derivados para
   cumprir AA sobre surface. **A segunda rodada do Figma (§12) passou a declarar
   esses mesmos valores** — deixaram de ser hipótese nossa.

### 11.4 Estado em código

`constants/design-tokens.ts` ganhou a paleta `vinho` (E) ao lado de `mesa` (A) e
`grimorio` (D). **A direção E está aprovada** (§9), mas o `default` do código
continua sendo A até a fatia dos chips; E é selecionável em `/theme-preview` ou por
`EXPO_PUBLIC_PHAROS_PALETTE=vinho`.

Travas novas em `tests/design-tokens.cjs` (14 testes no arquivo, todos passando):
- âncoras de E iguais aos valores medidos nos artboards;
- os 15 contrastes rotulados nos boards conferem;
- `INVISIBLE_PAIRS` continua abaixo de 1,6:1 (se alguém "corrigir" uma cor, a
  regra precisa ser revisada);
- a banda bordô escura só existe acompanhada de filete ≥ 3:1;
- `focus` e `inputBg` entram no gate de contraste;
- **tint de `primary`**: `colors.primary + "15"` aparece 13 vezes como fundo de
  chip. Em E escuro, texto da mesma cor sobre esse tint dá 4,06:1. O teste exige
  que `text` sobre o tint de 20 % seja ≥ 4,5:1 — a regra é usar `text`, não
  `primary`, dentro de tints;
- **baseline de dívida**: 28 blocos usam `colors.primary` como fundo com texto
  branco literal. Funciona com o roxo atual (7,22:1), mas E usa periwinkle `#9A9AF5`
  no escuro, onde branco é 2,53:1. Cada fatia tem que reduzir esse número.

**Validado:** 132 testes, lint 0, `tsc --noEmit` 0, `expo export --platform web` OK.
**Não validado:** renderização nativa — E ainda precisa ser vista em
emulador/dispositivo antes de aprovação.

---

## 12. Revalidação — segunda rodada do Figma (2026-11-12)

O operador exportou de novo o design em `C:\Users\Usuario\Downloads\Pharos Identidade\`
(mesmos 7 artboards). Medimos tudo outra vez, pixel a pixel, e cruzamos cada número
que o design rotula com a fórmula WCAG calculada por nós.

### 12.1 Nenhuma âncora mudou

A ficha clara é byte a byte a mesma distribuição da rodada anterior: papel 55,67 %,
creme 20,36 %, banda bordô 13,11 %, roxo 3,17 %, muted 2,51 %, HP 0,81 %. Na ficha
escura, a única diferença é contável e explica-se sozinha: `#5B2829` perde 390 px e
`#C98C84` ganha exatamente 390 px — o filete de 1 px da banda (390 px = largura do
artboard) substituiu pixels da banda. As âncoras de §11 continuam válidas, e o
palette board agora declara as cores que antes eram derivadas por nós.

### 12.2 Os 41 números do design conferem, sem exceção

Todos os rótulos das duas boards e do kit foram recalculados; delta 0,00 em todos:

| Rótulo do design | Par | Rotulado | Medido |
|---|---|---|---|
| Estrutura · cabeçalho | `#5B2829` / `#FAF9F5` | 11,20 | 11,20 |
| Estrutura secundária | `#532654` / `#FAF9F5` | 11,24 | 11,24 |
| Ação · modo claro | `#5A2A6E` / `#FAF9F5` | 10,01 | 10,01 |
| Ação e foco · escuro | `#9A9AF5` / `#342F2B` | 5,24 | 5,24 |
| Aviso · modo claro | `#8B3F3D` / `#FAF9F5` | 6,93 | 6,93 |
| Aviso e borda · escuro | `#C98C84` / `#342F2B` | 4,77 | 4,77 |
| HP · modo claro | `#A0344A` / `#F5F1EB` | 6,05 | 6,05 |
| HP · modo escuro | `#E4675B` / `#292522` | 4,62 | 4,62 |
| Papel · background | `#FAF9F5` / `#231A1A` | 16,15 | 16,15 |
| Creme · surface | `#F5F1EB` / `#312624` | 13,02 | 13,02 |
| Tinta de caixa · elevada | `#EFE6DD` / `#231A1A` | 13,80 | 13,80 |
| Tinta · títulos | `#231A1A` / `#FAF9F5` | 16,15 | 16,15 |
| Tinta · corpo | `#312624` / `#F5F1EB` | 13,02 | 13,02 |
| Muted · modo claro | `#6E5D59` / `#EFE6DD` | 5,05 | 5,05 |
| Background · escuro | `#292522` / `#FAF9F5` | 14,42 | 14,42 |
| Surface · escuro | `#342F2B` / `#FAF9F5` | 12,56 | 12,56 |
| Elevada · escuro | `#3B342F` / `#FAF9F5` | 11,60 | 11,60 |
| success claro | `#566766` / `#F5F1EB` | 5,29 | 5,29 |
| info claro | `#3A5A86` / `#F5F1EB` | 6,25 | 6,25 |
| gold claro | `#7A5A24` / `#F5F1EB` | 5,63 | 5,63 |
| error claro | `#A0344A` / `#F5F1EB` | 6,05 | 6,05 |
| success escuro | `#7FB6A8` / `#342F2B` | 5,77 | 5,77 |
| info escuro | `#9A9AF5` / `#342F2B` | 5,24 | 5,24 |
| gold escuro | `#E8B45C` / `#342F2B` | 7,00 | 7,00 |
| error escuro | `#F0786C` / `#342F2B` | 4,79 | 4,79 |
| chip claro texto/fill | `#5A2A6E` / `#E2DAE1` | 7,71 | 7,71 |
| chip claro borda/surface | `#5A2A6E` / `#F5F1EB` | 9,37 | 9,37 |
| chip escuro texto/fill | `#FAF9F5` / `#433F49` | 9,74 | 9,74 |
| chip escuro borda/fill | `#9A9AF5` / `#433F49` | 4,06 | 4,06 |
| chip escuro borda/surface | `#9A9AF5` / `#342F2B` | 5,24 | 5,24 |
| filete da banda / banda | `#C98C84` / `#5B2829` | 4,25 | 4,25 |
| filete da banda / bg escuro | `#C98C84` / `#292522` | 5,48 | 5,48 |
| filete da banda / surface | `#C98C84` / `#342F2B` | 4,77 | 4,77 |
| onPrimary claro | `#FAF9F5` / `#5A2A6E` | 10,01 | 10,01 |
| onPrimary escuro | `#231A1A` / `#9A9AF5` | 6,74 | 6,74 |
| papel/creme | `#FAF9F5` / `#F5F1EB` | 1,07 | 1,07 |
| charcoal/surface | `#292522` / `#342F2B` | 1,15 | 1,15 |
| surface/elevada | `#342F2B` / `#3B342F` | 1,08 | 1,08 |

Consequência: os tokens que havíamos derivado (`success`, `info`, `gold`, `error`
escuro) deixam de ser hipótese nossa. São agora declarados pelo design, com os
mesmos valores.

### 12.3 As três regras novas que o design trouxe

**a) Chip selecionado, sem alpha.** O kit especifica o preenchimento explícito:
claro `fill #E2DAE1 · texto #5A2A6E · borda 1 px #5A2A6E`; escuro
`fill #433F49 · texto #FAF9F5 · borda 1 px #9A9AF5`, e escreve "Não usar primary
com 15 % em runtime". Medimos os dois chips no artboard: 5.593 px cada, opacos,
com o texto exatamente nas cores declaradas. O `#433F49` escuro é, coincidência
útil, o blend de `primary` a 15 % sobre `surface` calculado por nós — o design só
pediu que fosse travado como hex fixo.

**b) O filete da banda é obrigatório só no escuro.** Na ficha clara, a banda
termina e começa o papel direto (sem borda). Na ficha escura, entre `#5B2829` e
`#292522` existe 1 px de `#C98C84` (y=115). No HUD escuro, o header interno da
tabela repete o padrão: banda até y=574, filete `#C98C84` em y=575, surface
`#342F2B` em y=576. Sem esse filete a banda é 1,29:1 e desaparece.

**c) Estrutura declarada coincide com os tokens que já existiam.** O kit escreve
"Ritmo 4/8 px · raios 4/8/12 px · modal raio 12 px", "primário alvo Android 48 px",
"secundário alvo iOS 44 px", "escala 28/22/18/15/12, números 14". `SPACE`,
`RADIUS`, `TYPE` e `TOUCH` em `constants/design-tokens.ts` já são esses valores,
exatos.

### 12.4 O que ainda está em conflito

1. **"Rótulo/valor de HP sobre surface: `#231A1A`"** só vale no modo claro. Sobre
   `#342F2B` essa tinta é 1,15:1. Nas artboards escuras, o valor de HP é de fato
   `#FAF9F5`. Falta ao design dizer "no claro". **Resolvido em §15.**
2. **Tipografia.** O kit pede serif para narrativa (`ui-serif, Georgia, serif`),
   sans do sistema para labels e monoespaçado para números tabulares. React Native
   0.81 não resolve `Georgia` em Android; `monospace` funciona no Android e exige
   escolha explícita no iOS. Sem `expo-font` + fonte versionada, a parte serif
   não é implementável — e isso depende da decisão do operador sobre fontes.
3. **41 sites violavam a regra "sem transparência".** Tints do tipo
   `colors.primary + "15"` (13), `colors.error + "20"` (9),
   `colors.border + "40/50"` (12) e afins. Nenhum deles vem do design; são herança
   do tema antigo. **Liquidados na fatia 3 (§14)**; restam 51 `rgba()` de camada e
   24 `opacity < 1`, travados por baseline.
4. **A generalização da regra do filete expôs um defeito em D.** Ao transformar o
   teste em "toda banda cujo fill não se separa do fundo precisa de filete ≥ 3:1",
   `grimorio/light` falhou: `#E8B45C` contra `#FFF3E6` é 1,73:1 e o filete
   `#8A7365` dá só 2,35:1. Entrou `accentStroke` na interface (filete explícito por
   paleta) e D passou a usar `#4E3116`, couro, 7,01:1. E escuro usa exatamente
   `#C98C84`, como o design declara.

**Validado nesta rodada:** 41/41 contrastes do design conferem; âncoras de E
continuam iguais às medidas; as cores novas (chips) foram localizadas e medidas.
**Pendente:** aprovação visual do operador e decisão sobre fontes.

---

## 13. Fatia 2 executada — `onPrimary` e estado desabilitado (2026-11-12)

**O que entrou.** 28 textos que declaravam branco literal sobre `colors.primary`
(19 arquivos) passaram a `colors.onPrimary`. Antes: `#FFFFFF` sobre periwinkle
`#9A9AF5` = 2,53:1. Depois: `#231A1A` sobre `#9A9AF5` = 6,74:1, o ink que o design
declara. Para A e D a troca é visualmente neutra, porque `onPrimary` dessas paletas
já é o papel/branco delas — o ganho aparece quando E virar o default.

**Estado desabilitado.** `border` é o filete do card, não um preenchimento. Um botão
inativo que usa `colors.border` como fill e mantém o texto calculado para primary
fica a 1,75:1 em E escuro (`#231A1A` sobre `#C98C84`). O padrão agora é: fill
`inputBg`, borda `border`, texto `text`.

Corrigidos:
- `components/rpg/SkillCard.tsx` — `useButtonDisabled` + `useButtonTextDisabled`;
- `components/rpg/SpellCard.tsx` — `castButton` era `#7e57c2`, agora `colors.primary`,
  e `castButtonDisabled`/`castButtonTextDisabled` seguem o mesmo padrão;
- `components/gm/CombatantCard.tsx` — o tracker P/B/R era fill `colors.border` com
  texto branco, e a Postura "Neutra" usava `#c62828`. Agora chip neutro com borda e
  texto semânticos (`primary`, `warning`, `info`), exatamente a regra do chip do
  design: fill neutro, ink e filete semânticos;
- `components/modals/AttackModal.tsx` — o banner "ATAQUE ENVIADO" pintava com
  `colors.border` um bloco de texto;
- `app/(player)/combat.tsx` — `useButton`, `useButtonDisabled` e `useButtonText`
  não eram referenciados por nada (o botão vem de `SkillCard`); removidos.

**Travas em `tests/design-tokens.cjs` (17 testes no arquivo):**
- `WHITE_ON_PRIMARY_BASELINE = 0`, asserted with `assert.equal` — não é ratchet,
  é proibição;
- `ALPHA_TINT_BASELINE = 41` — sites de `colors.x + "NN"` só podem diminuir;
- `WHITE_TEXT_BASELINE = 57` — textos brancos sobre fills que ainda não são tokens;
- nenhum `*Btn`/`*Button` pode ter `backgroundColor: colors.border`;
- `HEX_BUDGET` baixou de 407 para 371.

**Validado:** 135 testes, lint 0, `tsc --noEmit` 0, `expo export --platform web` OK.
**Não validado:** renderização nativa.

**Dívida que sobra, medida:** 57 textos com branco literal sobre fills legados
(`#c62828`, `#2e7d32`, `#fb8c00`, `#8e24aa`, `rgba(...)`), 41 tints com alpha e 32
`rgba()` de camada. Nenhum desses fills existe no design: são Material cores do
tema antigo. A fatia dos chips resolve isso declarando o ink por fill.

---

## 14. Fatia 3 executada — chips e fim do alpha (2026-11-12)

**A regra do chip.** O kit de componentes declara chips com preenchimento neutro,
texto e filete semânticos, e "opacidade de fill, texto, borda e camada: 100 %".
`chipFor(palette, semantic)` e `chipWith(palette, accent)` implementam isso:

- fill = `chipFill` da paleta, sempre opaco;
- ink = o acento semântico, **se** ≥ 4,5:1 sobre o fill; senão `text`;
- filete = o acento, **se** ≥ 3:1 sobre a `surface`; senão `chipBorder`;
- o objeto devolve `borderWidth: 1` porque React Native não desenha borda sem
  largura — isso evita uma style base duplicada em cada componente.

**Values.** E claro `#E2DAE1` / `#5A2A6E` / `#5A2A6E` e E escuro `#433F49` /
`#FAF9F5` / `#9A9AF5` são os hex medidos no kit (agora âncoras em
`FIGMA_ANCHORS`). A e D não têm chip declarado no design, então o fill é derivado
— primary 15 % sobre a surface — e um teste recalcula essa fórmula, para que
"derivado" não signifique "arbitrário".

**Inks que caíram para `text`** (medidos, não supostos): mesa/claro `error` e
`warning`; grimório/claro todos os semânticos; vinho/escuro `error`, `success` e
`warning`. Em todos esses casos o filete continuou semântico e ≥ 3:1.

**O que saiu de código.**
- 41 tints `colors.x + "NN"` → 0. A trava agora é `assert.equal(..., 0)`: voltar a
  usar alpha é falha, não ratchet.
- 7 bordas `colors.border + "40/50"` → filete sólido de 1 px.
- `StanceSelector` (`#c62828`, `#c6282810`, `#c6282830`), `SkillList` (`#2e7d32`,
  `#1565c0`, `#6a1b9a`) e `CombatantCard` (`#fb8c00`, `#8e24aa`) perderam os fills
  Material.
- `utils/conditionConfig.ts`: as 13 cores de condição viraram tokens semânticos.
  **Decisão que precisa de validação do operador:** as condições agora carregam
  severidade (`error` = impede ação, `warning` = desvantagem, `info` = posicional,
  `textSecondary` = sensorial) e não uma cor por condição. Ícone e label continuam
  distinguindo cada uma.
- `DeathSaveMonitor`: o botão "ROLAGEM DE SALVAGUARDA" era `error` com `#fff`.
  Nenhum ink está declarado para fills semânticos, e em A escuro branco sobre
  `#F2475E` é 3,60:1. Passou a `primary` + `onPrimary`, que é AA nas seis paletas.
- `CombatNotification`: a caixa do ícone era fill saturado com ícone branco (branco
  sobre gold = 1,89:1). Agora é chip.

**Travas em `tests/design-tokens.cjs` (20 testes no arquivo):**
- `HEX_BUDGET` 371 → 340, contado **sem comentários** (antes, um hex escrito num
  comentário inflava o número);
- `WHITE_ON_PRIMARY_BASELINE = 0`, `ALPHA_TINT_BASELINE = 0` como proibição;
- `WHITE_TEXT_BASELINE = 50`, `SCRIM_BASELINE = 21`, `RGBA_LAYER_BASELINE = 51`,
  `OPACITY_BASELINE = 24` — só podem descer;
- todo chip, em toda paleta e todo semântico, tem fill opaco, ink ≥ 4,5:1 e filete
  ≥ 3:1;
- `chipFill` de A e D confere com o blend de 15 %;
- `chipFor` do E escuro cai para `text` quando primary dá só 4,06:1.

**Validado:** 138 testes, lint 0, `tsc --noEmit` 0, `expo export --platform web` OK.
**Não validado:** renderização nativa (Expo 54 / RN 0.81) — a única evidência visual
ainda é a exportação web.

**Dívida medida que sobra:** 147 literais de cor fora dos tokens (52 `#fff`, 17
`#c62828`, 12 `#000` de sombra, e o resto do Material antigo), 51 `rgba()` de camada
além dos 21 scrims de modal e 24 `opacity < 1`.

---

## 15. Fatia 4 executada — rótulo de HP (2026-11-12)

O kit escreve "Rótulo/valor de HP sobre surface: `#231A1A`" sem qualifier. Sobre
`#342F2B` essa tinta é 1,15:1: invisível. Nas artboards escuras o valor de HP é
`#FAF9F5`, ou seja, a tinta do corpo.

**Contrato assumido:** `hp` é cor de **barra e ícone**; o número e o rótulo do HP
usam `text`. Isso é AA nas seis paletas (E claro 13,02:1, E escuro 12,56:1) e
evita o caso que falha: em `grimorio/dark`, `hp` = `#C0493A` é 3,25:1 sobre a
surface — válido para não-texto (3:1), insuficiente para texto (4,5:1).

**Corrigido:**
- `components/rpg/CombatHud.tsx` — o número de VIDA era `colors.hp || "#ef5350"`;
  agora `colors.text`. O ícone e a `StatBar` continuam `colors.hp`.
- `components/gm/GMCombatantCard.tsx` — `PV 12/20` usava `colors.hp || "#ef5350"`;
  agora `colors.text`.
- Os quatro `|| "#ef5350"` eram fallback mortos: `hp` existe em toda paleta desde
  a camada de tokens.

**Trava nova:** `hp é cor de barra e ícone, nunca tinta de texto` — qualquer
`colors.hp` que não esteja numa janela de `StatBar`/ícone/`backgroundColor` falha
no teste.

**Validado:** testes, lint 0, `tsc --noEmit` 0. **Não validado:** renderização
nativa.

---

## 16. Fatia 5 executada — ink declarado para cada fill semântico (2026-11-12)

Um fill saturado sem ink declarado volta ao `#fff`. Branco sobre `#F2475E` (error de
A escuro) é **3,60:1**: abaixo de AA. O kit declara `accentFill`/`onAccentFill` e
deixa `error`, `success`, `warning`, `info` e `secondary` sem par. Decisão do
operador: **tokens `onX` por paleta**, não um resolver em runtime — o ink continua
declarativo e auditável no Figma.

**Regra de derivação** (aplicada valor por valor, ordem `onPrimary` → `text` →
`textSecondary` → `chipText` → `background` → `inputBg` → `surface`, primeiro que
atinge 4,5:1):

| Paleta | modo | ink dos fills semânticos | por quê |
|---|---|---|---|
| A Roxo de Mesa | claro | `#FFFFFF` | `onPrimary` já é AA sobre todos |
| A Roxo de Mesa | escuro | `#0F0F23` | branco dá 3,60:1 sobre `#F2475E`, 1,74:1 sobre `#4ADE80` |
| D Grimório | claro | `#FFF3E6` | papel do deck |
| D Grimório | escuro | `#1C1410` | terracota e verdigris claros não admitem branco |
| E Vinho de Mesa | claro | `#FAF9F5` | papel do deck |
| E Vinho de Mesa | escuro | `#231A1A` | tinta declarada para texto sobre fill saturado |

**Ouro não é tinta.** `#B7861F` sobre a surface de A claro é 3,26:1; nenhum ink da
paleta passa 4,5:1 sobre ele. O kit usa ouro como ícone e filete. Então todo lugar
que usava `gold` como fundo de botão virou **chip**: `chipFill` opaco, filete `gold`,
ink resolvido por `chipFor(palette, "gold")`.

**Corrigido (12 arquivos):**
- `constants/design-tokens.ts` — `onError`, `onSuccess`, `onWarning`, `onInfo`,
  `onSecondary` declarados nas seis paletas, cada um com o contraste ao lado; `gold`
  documentado como "ícone e filete, nunca fill que carregue texto".
- `app/(player)/inventory.tsx` — `actionBtnText` e `actionBtnTextDestructive` usam
  `onSuccess`/`onError`; o ícone do lixo era `#fff`.
- `app/(player)/pet.tsx`, `app/(player)/session-combat.tsx` — `#fff` e `#2e7d32`
  (verde Material) dos botões de confirmação viraram `success`/`onSuccess`; o
  `#6B4EAA` hardcoded do botão de rolamento caiu, porque `rollBtn` já era `primary`.
- `components/campaign/CampaignEncounters.tsx` e `CampaignNpcList.tsx` — status de
  encontro e atitude de NPC não têm cor própria: `chipFor(palette, semantic)` resolve
  fill, ink e filete. Os hex Material `#4caf50`, `#9c27b0`, `#2196f3`, `#f44336`,
  `#ff9800`, `#e53935` morreram. As styles dos dois painéis eram `StyleSheet.create`
  de módulo, cegas ao tema ativo; viraram `getStyles(colors)`.
- `components/modals/AttackModal.tsx` — o crítico era `#FFbc00` com texto `#000` e
  `shadowOpacity: 0.5`; agora é chip com filete `gold`.
- `components/modals/SavingThrowPromptModal.tsx` — `#e65100`, `#9c27b0`, `#2e7d32`,
  `#c62828`, `#fff3e0`, `#f5f5f5`, `#242424`, `#e0e0e0`, `#333` removidos; o `isDark`
  da função de styles era desnecessário e saiu.
- `components/modals/HealModal.tsx`, `GoldModal.tsx` — botão e ícone de cura/ouro
  usam os tokens; `colors.gold || "#FFD700"` do GoldModal virou chip.
- `components/rpg/SkillCard.tsx` — custo indisponível era `(colors.error || "red") + "15"`,
  alpha. Agora chip opaco com filete `error`.
- `components/session/ActiveTurnInterface.tsx` — `borderColor: "#ff7043" + "60"`.
- `app/(player)/home.tsx` — botões de descanso eram `#fff3e0`/`#ede7f6` com `#333` e
  `#666`; `btnLocked` usava `opacity: 0.6`, e estado desabilitado precisa de
  fill/borda/tinta, não de alpha; `walletLabel` usava `gold` como tinta.

**Travas novas (`tests/design-tokens.cjs`):**
- todo fill semântico tem `onX` declarado e ≥ 4,5:1;
- `text` é legível sobre `chipFill` — no modo escuro o ink do fill saturado é
  escuro, então o chip neutro só funciona se a tinta do corpo também passa;
- nenhuma style usa `textSecondary` como tinta de chip (3,70:1 em E escuro);
- nenhum texto branco sobre fill semântico;
- `gold` nunca aparece como `color:` de texto;
- a regex de alpha foi ampliada: pegava só `colors.x + "NN"`, agora qualquer
  suffix hex de dois dígitos concatenado, como `getStatusColor(st) + "22"` e
  `"#ff7043" + "60"`.

**Ratchets baixados:** `HEX_BUDGET` 336 → **225** (222 medidos), `WHITE_TEXT_BASELINE`
50 → **35**, `RGBA_LAYER_BASELINE` 51 → **43**, `OPACITY_BASELINE` 24 → **23**, alpha
**0**.

**Validado:** 144 testes, lint 0, `tsc --noEmit` 0, `expo export --platform web` OK.
**Não validado:** renderização nativa (Expo 54 / RN 0.81) — a única evidência visual
ainda é a exportação web.

---

## 17. Pendências abertas na fatia 5 (histórico)

1. **Os 43 `rgba()` de camada** — tints de fundo do tema antigo viram chip ou token
   opaco, tela por tela.
2. **Os 23 `opacity < 1`** — estado desabilitado precisa de fill/borda/tinta.
3. **Scrims de modal** (21 `rgba(0,0,0,0.x)`): manter como exceção declarada no
   contrato, porque o modal precisa deixar ver a mesa atrás, com o número travado.
4. Só então: `ACTIVE_PALETTE` passa a ser `vinho`, e se discute manter A e D.
5. Depois disso, escolha de paleta por jogador/mestre com persistência.
6. **Fonte serif para narrativa** (`ui-serif, Georgia, serif`): RN 0.81 não resolve
   `Georgia` em Android e exige `expo-font` + fonte versionada.

---

## 18. Fatia 6 executada — camadas opacas (2026-11-12)

**Decisão do operador sobre a fonte:** *manter fonte do sistema*. Nada de
`expo-font` nem serif versionada; `ui-serif, Georgia, serif` sai do contrato.

Branch `feat/rgba-layers`. 43 arquivos, +755/−408.

### 18.1 O que desapareceu

| Métrica | Antes | Agora |
|---|---|---|
| `opacity < 1` em conteúdo | 35 | **0** |
| tint de camada `rgba()` | 43 | **0** |
| sufixo alpha em template literal (`` `${stColor}20` ``) | — | **0** |
| literais hex fora de `design-tokens.ts` | 225 | **160** |
| literais de texto branco | 35 | **17** |
| scrims de modal | 21 | **20** |
| sombras `rgba()` | 4 | **4** (trava nova) |

Os 35 de `opacity` não eram os 23 que a trava registrava: a regex antiga só
encontrava `opacity: 0.5`. Doze sites estavam escritos como
`opacity: canSubmit ? 1 : 0.5` e eram invisíveis para o teste. A regex agora pega
as duas formas, e a trava é **zero**.

### 18.2 Estado desabilitado: fill, filete e tinta declarados

Nenhum estado "indisponível" pode ser alpha. `buttonStyle(palette, semantic, variant)`
é o contrato:

| variante | fill | ink | filete |
|---|---|---|---|
| `solid` | `palette[semantic]` | `onX` declarado, AA | — |
| `ghost` | `chipFill` opaco | acento, se AA; senão `text` | acento, se ≥ 3:1 sobre surface |
| `disabled` | `inputBg` | **`text`** | `border`, 1 px |

`textSecondary` **não** serve como tinta de botão desabilitado: em E escuro dá
4,40:1 sobre `inputBg` (`#C98C84` sobre `#3B342F`) — abaixo de AA. O token
`textSecondary` continua `#C98C84`, medido no artboard e AA sobre `surface`
(4,77:1); apenas deixa de ser tinta de fill neutro. Por consequência, toda tinta
que senta sobre `inputBg` ou `chipFill` é a tinta do corpo:

- `components/rpg/DeathSaveMonitor.tsx` — o campo de dano manual tinha `color: colors.error`
  sobre `inputBg` (4,43:1 em E escuro). Agora `text`; o filete `error` continua
  carregando a semântica.
- `components/gm/CombatantCard.tsx` — `chipText`, `tinyLabel`, `miniActionText`,
  `sectionHeader` (todos sobre `inputBg`) → `text`.
- `components/modals/EditCharacterModal.tsx` — `classChipText`, `chipText`,
  `listItemDesc`, `modPreview` → `text`; `classChipTextDisabled` era `error` sobre
  `inputBg`, agora `text` com line-through.
- `components/rpg/EquipSlot.tsx`, `components/rpg/LearnSpellItem.tsx`,
  `components/rpg/StanceSelector.tsx`, `app/(player)/home.tsx`,
  `components/modals/FeatsModal.tsx` — rótulos sobre fill neutro seguem a mesma regra.
- Styles de módulo cegas ao tema (`CombatLog`, `Quests`, `Sessions`, `Workspace`,
  `MemberSheetModal`, `PlayerCampaignWorkspace`) viraram `getStyles(colors)`; as
  ramificações `isDark` de `CombatantCard`, `ActionTracker`, `EquipSlot` e
  `ActiveTurnInterface` foram removidas, porque a paleta já resolve claro/escuro.
- Botões duplicados de painel extraídos para `components/ui/ActionButton.tsx`,
  usado por `CampaignWorkspace` e `PlayerCampaignWorkspace`.

### 18.3 Exceções declaradas

**Scrims (20).** `rgba(0,0,0,0.x)` sobre o fundo do modal: sem scrim o usuário não
vê a mesa atrás do diálogo. Travado em 20 — subir é falha de teste.

**Sombras (14).** O kit diz "opacidade de fill, texto, borda e camada: 100 %", e
sombra não é camada de conteúdo: é projeção. Quatro `rgba()` dentro de `boxShadow`
web (`CampaignAuthForm`, `CampaignJournal`, `CampaignWorkspace`,
`PlayerCampaignWorkspace`) e dez `shadowOpacity` nativos (0,1–0,3). A trava
`SHADOW_BASELINE = 4` só conta as rgba de sombra; `shadowOpacity` é ignorado pela
trava de `opacity`, que é de elemento.

`opacity: fadeAnim` em `context/AlertContext.tsx` é animação (fade do toast), não
estado. Fora da regra.

### 18.4 Travas novas em `tests/design-tokens.cjs`

1. `layerCounts()` separa scrim, sombra e camada, e ignora `shadowOpacity`.
2. A trava de `opacity` pega ternários: `opacity: ready ? 1 : 0.5`.
3. Nenhum fill pode ser montado por sufixo alpha em template literal.
4. `buttonStyle` tem ink AA em `solid` e `ghost`, filete declarado em `disabled`,
   e `gold`/`hp`/`focus` não têm ink — caem no chip, nunca no fill saturado.
5. `text` é AA sobre `inputBg` e `chipFill` nas seis paletas.
6. Nenhum objeto de style usa um acento como tinta sobre fill neutro.
7. Toda style de estado desabilitado (`*Disabled`, `*Locked`, `*Spent`, `*Used`)
   declara fill **e** filete.

### 18.5 Segunda rodada: tiles de ação, chip sem raio e tinta do avatar

O operador olhou o app e apontou três defeitos. Todos são consequência da mesma
regra: **tinta e fill têm ser declarados juntos, e a tinta só vale sobre o fill
para o qual foi medida.**

**Ícones invisíveis (Padrão / Bônus / Reação).** Em `components/rpg/ActionTracker.tsx`
o ícone sentava em `iconCircle` com `backgroundColor: colors.surface`, enquanto o
ink (`onPrimary`) foi declarado para o fill saturado. Em E escuro isso dá
`#231A1A` sobre `#342F2B` = **1,29:1** — o ícone desaparece. O `iconCircle` deixou
de overridear o fundo: o ícone usa o ink do próprio tile.

**Bônus e Reação indistinguíveis.** As semânticas genéricas colidem: em E escuro
`secondary`, `warning`, `border` e `iconDefault` são todos `#C98C84`. Por isso cada
paleta declara três tokens próprios:

| paleta / modo | Padrão | Bônus | Reação |
|---|---|---|---|
| A claro | `#6A3AB8` (7,22:1) | `#8A6414` (5,37:1) | `#14655A` (6,91:1) |
| A escuro | `#7C3AED` (5,70:1) | `#FFCA28` (12,34:1) | `#4ADE80` (10,83:1) |
| D claro | `#4E3116` (10,83:1) | `#8A6414` (4,91:1) | `#34695C` (5,79:1) |
| D escuro | `#E8B45C` (9,61:1) | `#7FB6A8` (7,92:1) | `#8FB8D6` (8,64:1) |
| E claro | `#5A2A6E` (10,01:1) | `#8B3F3D` (6,93:1) | `#566766` (5,65:1) |
| E escuro | `#9A9AF5` (6,74:1) | `#C98C84` (6,13:1) | `#7FB6A8` (7,42:1) |

`actionStyle(palette, kind, available)` devolve o tile; `available === false` é o
estado neutro do kit (`inputBg` + filete + `text`), nunca opacity. A trava exige,
para cada paleta e modo, ink ≥ 4,5:1 sobre o próprio fill **e** que nenhum par de
tiles seja indistinguível: matiz afastado (≥ 30°) ou luminância ≥ 1,3:1. Em D claro
Padrão (`#4E3116`) e Bônus (`#8A6414`) são da mesma família brown — matiz próximo,
luminância 2,21:1, legíveis.

**"Sincronizar na nuvem" com borda quadrada.** O filete de 1 px do chip estava
aplicado a um container sem raio nem respiro (`iconBtn: { flexDirection, alignItems }`)
em `app/(gm)/npcs.tsx`: o resultado era um retângulo colado no ícone. O botão agora
tem `paddingVertical: 8`, `paddingHorizontal: 12` e `borderRadius: 10`.

**Avatar do espectador.** `components/session/SpectatorCard.tsx` ainda usava
`fallbackTextColor: "#fff"` sobre `colors.primary` — um dos 17 textos brancos
restantes. Passou a `colors.onPrimary` (activo) e `colors.text` (inactivo).

**Validado:** 150 testes (149 → 150), lint exit 0, `tsc --noEmit` exit 0,
`expo export --platform web` OK. Literais hex fora de `design-tokens.ts`: 157
(orcamento: 160).
**Não validado:** renderização nativa (Expo 54 / RN 0.81). A única evidência
visual continua sendo a exportação web; nada foi visto em emulador ou dispositivo.

### 18.6 Terceira rodada: o mestre tem tinta própria (`gmFill`)

O operador pediu o vinho **na parte do mestre**. O problema não era estética: nas
telas do GM o botão preenchido usava `colors.primary`, que é a cor de ação do
jogador — em E escuro, periwinkle `#9A9AF5`. O resultado é um botão do mestre que
lê como roxo. Pior: seis arquivos do GM ignoravam a paleta e escreviam
`#c62828` ("Vermelho Sangue (Tema GM)") fixo, que não muda entre claro e escuro.

Decisão: **token por paleta**, não uma cor global. Cada paleta declara três tokens:

| paleta / modo | `gmFill` | `onGmFill` (sobre o fill) | `gmAccent` (sobre surface) |
|---|---|---|---|
| A claro | `#8E2A44` | `#FFFFFF` (8,19:1) | `#8E2A44` (8,19:1) |
| A escuro | `#A0344A` | `#FFFFFF` (6,81:1) | `#EF7B8D` (6,20:1) |
| D claro | `#7A3B2E` | `#FFF3E6` (7,71:1) | `#7A3B2E` (7,38:1) |
| D escuro | `#7A3B2E` | `#F5E7DC` (6,96:1) | `#C9A08B` (6,79:1) |
| E claro | `#5B2829` | `#FAF9F5` (11,20:1) | `#5B2829` (10,48:1) |
| E escuro | `#5B2829` | `#FAF9F5` (11,20:1) | `#C98C84` (4,77:1) |

`gmButton(palette, variant)` devolve fill, ink e filete juntos, como `buttonStyle`.
A escolha do filete não é decorativa: o fill bordô **não** se separa da surface
escura (A escuro 2,42:1, D escuro 1,91:1, E escuro 1,12:1). Sem filete, o botão do
mestre é um bloco da mesma cor do fundo. Por isso `gmAccent` é obrigatório no
botão, e é a tinta de ícones e textos soltos sobre a surface — nunca o fill.

**Regra derivada (a mesma dos tiles de ação):** a tinta só vale sobre o fill para
o qual foi medida. `onPrimary` sobre `gmFill` não existe; `onGmFill` sobre
`inputBg` também não.

Onde foi aplicado: `app/(gm)/_layout.tsx` (aba), `dashboard.tsx` (dado do dado e
título), `combat.tsx` e `npcs.tsx` (FAB, confirmar, sincronizar),
`gm-combat-screen.tsx` (conectar, próximo turno, encerrar),
`components/gm/GMCombatantCard.tsx`, `CombatantCard.tsx` e `CombatLog.tsx`,
`components/modals/AddNpcModal.tsx`, `components/rpg/NpcCard.tsx` e
`app/index.tsx` — esta última era a única tela cega ao tema (`#121212`, `#fff`
fora de qualquer paleta) e virou `getStyles(colors)`.

**Travas novas em `tests/design-tokens.cjs`:**

1. `onGmFill` ≥ 4,5:1 sobre `gmFill` e `gmAccent` ≥ 4,5:1 sobre `surface`, nas
   seis paletas e ambos modos.
2. `gmFill` distinto de `primary`, `error`, `success` e `warning` — matiz afastado
   (≥ 30°) ou luminância ≥ 1,3:1. Sem isso, botão do mestre e botão de danger
   seriam indistinguíveis (em A escuro, `#A0344A` e `#F2475E` estão a 2 matiz de
   distância: a trava força luminância).
3. `gmButton` `ghost` e `disabled` têm ink AA sobre o próprio fill.
4. Ratchet: nenhum arquivo em `app/(gm)` ou `components/gm` pode usar
   `backgroundColor: colors.primary` ou `buttonStyle(..., "primary")` como
   preenchimento.

**Ratchets baixados:** hex fora de `design-tokens.ts` 160 → **107**; texto branco
literal 17 → **10**.

**Validado:** 152 testes (150 → 152), lint exit 0, `tsc --noEmit` exit 0,
`expo export --platform web` OK, `/theme-preview` mostra "Ação do mestre" no
painel de cada paleta.
**Não validado:** renderização nativa. Continua sendo a única limitação declarada
desta fatia.

---

## 19. Próxima fatia

1. **107 literais hex** e **10 textos brancos** restantes: `AreaAttackModal`
   (ramificações `isDark` e fills `#2e7d32`/`#c62828`), `utils/spellUtils.ts` (21
   hex de escola de magia), `DiceRoller`, `LearnSpellItem`, `ConnectionForm` e
   `DateTimePickerField`.
2. Só então: `ACTIVE_PALETTE` passa a ser `vinho`, e se discute manter A e D.
3. Escolha de paleta por jogador/mestre com persistência.

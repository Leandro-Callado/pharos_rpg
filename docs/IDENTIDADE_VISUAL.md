# Identidade visual do Pharos RPG — proposta

> **Status:** proposta em análise. Nenhuma tela, paleta ou fonte do aplicativo foi alterada.
> Este documento apresenta evidência medida e três direções para decisão do operador.
> Aprovação do operador é requisito antes de qualquer mudança em `constants/theme.ts`,
> `context/ThemeContext.tsx` ou componentes.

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

- **405** ocorrências de cor literal (`#hex`) em `app/`, `components/` e `constants/`.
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
   `theme.ts`. Gate: `tsc --noEmit`, lint, `node --test`.
2. **Regressão de hex** — teste que conta ocorrências de `#hex` fora de `theme.ts`/
   `design-tokens.ts` e falha se o número aumentar. Base inicial: 405 → alvo ≤120.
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
- **ui-ux-pro-max** (skill instalada): dois buscas com `--stack react-native`
  (`"theme tokens dark mode React Native 0.81"` e `"dark mode theming"`) **não
  retornaram matches**. As orientações usadas vieram de `styles.csv`, `colors.csv`,
  `typography.csv` e `app-interface.csv`. Para detalhes específicos de RN 0.81,
  consultar a documentação oficial de Expo 54/RN 0.81 antes de implementar — sem
  atualizar a stack para accommodar sugestões.
- Evidência externa não autoriza dependências, assets remotos ou troca de tema.

---

## 7. Decisão pendente do operador

1. Direção: **A** (Roxo de Mesa), **B** (Spotlight Gold) ou **C** (Terminal de Dados)?
2. Tipografia: system fonts (opção 1) ou fontes versionadas (opção 2)?
3. Prioridade de fatias: primeiro o HUD de combate (mestre) ou primeiro as fichas
   do jogador (mobile)?

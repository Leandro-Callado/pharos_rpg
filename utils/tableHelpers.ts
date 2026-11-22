export interface CampaignTableRowRef {
  id: string;
  min?: number | null;
  max?: number | null;
  cells: string[];
}

export interface CampaignTableRef {
  id: string;
  title: string;
  kind: "roll" | "reference";
  category?: string;
  diceFormula?: string | null;
  description?: string;
  columns: string[];
  rows: CampaignTableRowRef[];
}

export interface RolledTableResult<T extends CampaignTableRowRef = CampaignTableRowRef> {
  roll: number;
  rowIndex: number;
  row: T | null;
}

/** Extrai o número de lados de uma fórmula simples (ex.: "d100" -> 100, "1d20" -> 20). */
export function parseDiceSides(formula?: string | null): number {
  const match = (formula || "").trim().match(/^(?:\d*\s*)?[dD](\d+)$/);
  const sides = match ? Number(match[1]) : 100;
  return Number.isFinite(sides) && sides >= 2 ? sides : 100;
}

/** Sorteia um valor na tabela de rolagem (ou resolve um valor já rolado manualmente). */
export function rollCampaignTable<T extends CampaignTableRowRef>(
  table: { diceFormula?: string | null; rows: T[] },
  manualRoll?: number,
): RolledTableResult<T> {
  const sides = parseDiceSides(table.diceFormula);
  const roll =
    typeof manualRoll === "number" && Number.isFinite(manualRoll)
      ? Math.max(1, Math.min(sides, Math.round(manualRoll)))
      : Math.floor(Math.random() * sides) + 1;

  let rowIndex = table.rows.findIndex((r) => {
    if (typeof r.min !== "number" && typeof r.max !== "number") return false;
    const min = typeof r.min === "number" ? r.min : r.max!;
    const max = typeof r.max === "number" ? r.max : r.min!;
    return roll >= min && roll <= max;
  });

  if (rowIndex === -1 && table.rows.length > 0 && table.rows.every((r) => r.min == null && r.max == null)) {
    rowIndex = Math.min(table.rows.length - 1, Math.max(0, roll - 1));
  }

  return {
    roll,
    rowIndex,
    row: rowIndex >= 0 ? table.rows[rowIndex] : null,
  };
}

function parseRangeCell(cell: string): { min: number | null; max: number | null } {
  const match = cell.trim().match(/^(\d+)\s*(?:[-–—a]|até)\s*(\d+)$/i);
  if (match) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }
  const single = cell.trim().match(/^(\d+)$/);
  if (single) {
    const n = Number(single[1]);
    return { min: n, max: n };
  }
  return { min: null, max: null };
}

function splitRowCells(line: string, delimiter: "pipe" | "tab" | "semicolon"): string[] {
  if (delimiter === "pipe") {
    return line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((c) => c.trim());
  }
  if (delimiter === "tab") {
    return line.split("\t").map((c) => c.trim());
  }
  return line.split(";").map((c) => c.trim());
}

/** Converte texto colado (Markdown, TSV de Excel/Notion/Word ou `;`) em colunas e linhas. */
export function parseTablePaste(
  rawText: string,
  kind: "roll" | "reference",
): { columns: string[]; rows: CampaignTableRowRef[] } {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0);

  if (lines.length === 0) {
    return { columns: [], rows: [] };
  }

  const delimiter: "pipe" | "tab" | "semicolon" = lines[0].includes("|")
    ? "pipe"
    : lines[0].includes("\t")
      ? "tab"
      : "semicolon";

  const filteredLines = lines.filter((line) => {
    if (delimiter !== "pipe") return true;
    const stripped = line.replace(/[|\s:-]/g, "");
    return stripped.length > 0;
  });

  if (filteredLines.length === 0) {
    return { columns: [], rows: [] };
  }

  const columns = splitRowCells(filteredLines[0], delimiter);
  const rows: CampaignTableRowRef[] = filteredLines.slice(1).map((line, index) => {
    const rawCells = splitRowCells(line, delimiter);
    const cells = columns.map((_, colIdx) => rawCells[colIdx] ?? "");
    const range = kind === "roll" ? parseRangeCell(cells[0] ?? "") : { min: null, max: null };
    return {
      id: `row-${Date.now()}-${index}`,
      ...(kind === "roll" ? range : {}),
      cells,
    };
  });

  return { columns, rows };
}

/** Filtra tabelas por tipo, categoria e busca textual (título, descrição e células). */
export function filterCampaignTables<T extends CampaignTableRef>(
  tables: readonly T[],
  filters: {
    kind?: "all" | "roll" | "reference";
    category?: string;
    search?: string;
  },
): T[] {
  const query = (filters.search || "").trim().toLowerCase();
  return tables.filter((table) => {
    if (filters.kind && filters.kind !== "all" && table.kind !== filters.kind) {
      return false;
    }
    if (
      filters.category &&
      filters.category !== "all" &&
      (table.category || "Geral") !== filters.category
    ) {
      return false;
    }
    if (!query) return true;
    if (table.title.toLowerCase().includes(query)) return true;
    if ((table.description || "").toLowerCase().includes(query)) return true;
    if ((table.category || "").toLowerCase().includes(query)) return true;
    return table.rows.some((row) =>
      row.cells.some((cell) => cell.toLowerCase().includes(query)),
    );
  });
}

export const CAMPAIGN_TABLE_TEMPLATES = {
  chaos_d100: {
    title: "Tabela de Caos Arcano (d100)",
    kind: "roll" as const,
    category: "Caos Arcano",
    diceFormula: "d100",
    description: "Consulte ou sorteie o resultado após o 1d4 de Caos Mágico.",
    columns: ["Faixa", "Efeito"],
    rows: [
      { id: "c1", min: 1, max: 25, cells: ["01-25", "Eco Arcano: faíscas inofensivas ao redor."] },
      { id: "c2", min: 26, max: 60, cells: ["26-60", "Oscilação: recupera ou perde 1 Foco (1d2)."] },
      { id: "c3", min: 61, max: 90, cells: ["61-90", "Onda de Choque: 1d6 de dano de força em 3m."] },
      { id: "c4", min: 91, max: 100, cells: ["91-100", "Ruptura Maior: efeito caótico definido pelo Mestre."] },
    ],
  },
  expedition_routes: {
    title: "Rotas de Expedição",
    kind: "reference" as const,
    category: "Expedição",
    diceFormula: null,
    description: "Orçamento disponível e opções de rota com tempo, transporte e guia.",
    columns: ["Destino", "Tempo", "Transporte", "Guia (Pratas)", "Total"],
    rows: [
      {
        id: "r1",
        cells: ["Pedra Branca (Rota Curta)", "40 dias", "300", "Taktuq Aullaqti — 700", "1.000"],
      },
      {
        id: "r2",
        cells: ["Patova (Rota Longa)", "60 dias", "700", "Fiztero Xaves — 400", "1.100"],
      },
      {
        id: "r3",
        cells: ["Talras", "112 dias", "1.000 + 500", "Samira Al-Nasir — 600", "2.100"],
      },
    ],
  },
  items_prices: {
    title: "Tabela de Preços & Equipamentos",
    kind: "reference" as const,
    category: "Preços & Itens",
    diceFormula: null,
    description: "Equipamentos disponíveis para compra antes da partida.",
    columns: ["Equipamento", "Custo (Pratas)", "Função"],
    rows: [
      { id: "i1", cells: ["Aquam", "700", "Produz água potável; combustível para 1 mês"] },
      { id: "i2", cells: ["Vita Filum", "1.200", "20 usos; cura após combate (1d12+Sab)"] },
      { id: "i3", cells: ["Kit de Escalada", "250", "Cordas, ganchos e ferramentas para montanhas"] },
    ],
  },
};

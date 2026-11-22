import { chipFor, chipWith, RADIUS, SPACE, TYPE } from "@/constants/design-tokens";
import { ThemeColors } from "@/constants/theme";
import {
  CampaignLocation,
  CampaignMember,
  CampaignTable,
  CampaignTableInput,
  CampaignTableKind,
  CampaignTableRow,
  LocationVisibility,
} from "@/services/campaignApi";
import { campaignAccentColor, campaignButtonStyle } from "@/utils/campaignTheme";
import { resolveLocationLabel } from "@/utils/locationHelpers";
import {
  canSaveNpcVisibility,
  formatSelectedPlayersLabel,
  normalizeNpcVisibilityPayload,
  playerMembersFromCampaign,
  toggleMemberSelection,
} from "@/utils/npcVisibility";
import {
  CAMPAIGN_TABLE_TEMPLATES,
  filterCampaignTables,
  parseTablePaste,
  rollCampaignTable,
  type RolledTableResult,
} from "@/utils/tableHelpers";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { AutoGrowingTextInput } from "./AutoGrowingTextInput";
import { LocationPickerRow } from "./LocationPickerRow";

interface CampaignTablesProps {
  colors: ThemeColors;
  tables: CampaignTable[];
  locations?: CampaignLocation[];
  members?: CampaignMember[];
  isGm: boolean;
  busy?: boolean;
  onCreateTable?: (table: CampaignTableInput) => void;
  onUpdateTable?: (tableId: string, table: CampaignTableInput) => void;
  onDeleteTable?: (tableId: string) => void;
}

const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};
const DICE_OPTIONS = ["d4", "d6", "d8", "d10", "d12", "d20", "d100"] as const;

function makeEmptyRow(colCount: number, index: number): CampaignTableRow {
  return {
    id: `row-${Date.now()}-${index}`,
    min: null,
    max: null,
    cells: Array.from({ length: Math.max(1, colCount) }, () => ""),
  };
}

export function CampaignTables({
  colors,
  tables,
  locations = [],
  members,
  isGm,
  busy = false,
  onCreateTable,
  onUpdateTable,
  onDeleteTable,
}: CampaignTablesProps) {
  const styles = getStyles(colors);
  const accent = campaignAccentColor(colors, isGm);
  const activeChip = chipWith(colors, accent);
  const neutralChip = { backgroundColor: colors.surface, borderColor: colors.border };
  const primaryChip = chipFor(colors, "primary");
  const infoChip = chipFor(colors, "info");
  const warningChip = chipFor(colors, "warning");
  const secondaryChip = chipFor(colors, "secondary");
  const errorChip = chipFor(colors, "error");
  const primaryBtn = campaignButtonStyle(colors, isGm, "solid");

  const [kindFilter, setKindFilter] = useState<"all" | CampaignTableKind>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [rollResults, setRollResults] = useState<Record<string, RolledTableResult>>({});
  const [manualRollInputs, setManualRollInputs] = useState<Record<string, string>>({});

  // Editor state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<CampaignTableKind>("reference");
  const [category, setCategory] = useState("Geral");
  const [diceFormula, setDiceFormula] = useState("d100");
  const [description, setDescription] = useState("");
  const [gmNotes, setGmNotes] = useState("");
  const [columns, setColumns] = useState<string[]>(["Item", "Custo", "Observação"]);
  const [rows, setRows] = useState<CampaignTableRow[]>([makeEmptyRow(3, 0)]);
  const [locationId, setLocationId] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<LocationVisibility>("party");
  const [visibleToMemberIds, setVisibleToMemberIds] = useState<string[]>([]);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState("");

  const playerMembers = playerMembersFromCampaign(members);

  const categories = useMemo(() => {
    const set = new Set<string>();
    tables.forEach((t) => set.add(t.category || "Geral"));
    return Array.from(set).sort();
  }, [tables]);

  const filtered = useMemo(
    () => filterCampaignTables(tables, { kind: kindFilter, category: categoryFilter, search }),
    [tables, kindFilter, categoryFilter, search],
  );

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setKind("reference");
    setCategory("Geral");
    setDiceFormula("d100");
    setDescription("");
    setGmNotes("");
    setColumns(["Item", "Custo", "Observação"]);
    setRows([makeEmptyRow(3, 0)]);
    setLocationId(null);
    setVisibility("party");
    setVisibleToMemberIds([]);
    setShowPasteBox(false);
    setPasteText("");
    setShowForm(false);
  }

  function handleStartEdit(table: CampaignTable) {
    setEditingId(table.id);
    setTitle(table.title);
    setKind(table.kind);
    setCategory(table.category || "Geral");
    setDiceFormula(table.diceFormula || "d100");
    setDescription(table.description || "");
    setGmNotes(table.gmNotes || "");
    setColumns(table.columns.length > 0 ? [...table.columns] : ["Coluna 1"]);
    setRows(
      table.rows.length > 0
        ? table.rows.map((r) => ({ ...r, cells: [...r.cells] }))
        : [makeEmptyRow(Math.max(1, table.columns.length), 0)],
    );
    setLocationId(table.locationId ?? null);
    setVisibility(table.visibility);
    setVisibleToMemberIds(table.visibleToMemberIds || []);
    setShowPasteBox(false);
    setPasteText("");
    setShowForm(true);
  }

  function applyTemplate(key: keyof typeof CAMPAIGN_TABLE_TEMPLATES) {
    const tpl = CAMPAIGN_TABLE_TEMPLATES[key];
    setTitle(tpl.title);
    setKind(tpl.kind);
    setCategory(tpl.category);
    setDiceFormula(tpl.diceFormula || "d100");
    setDescription(tpl.description);
    setColumns([...tpl.columns]);
    setRows(tpl.rows.map((r) => ({ ...r, cells: [...r.cells] })));
  }

  function handleImportPaste() {
    const parsed = parseTablePaste(pasteText, kind);
    if (parsed.columns.length === 0) return;
    setColumns(parsed.columns);
    setRows(parsed.rows.length > 0 ? parsed.rows : [makeEmptyRow(parsed.columns.length, 0)]);
    setPasteText("");
    setShowPasteBox(false);
  }

  function handleAddColumn() {
    const nextIdx = columns.length + 1;
    setColumns((prev) => [...prev, `Coluna ${nextIdx}`]);
    setRows((prev) => prev.map((r) => ({ ...r, cells: [...r.cells, ""] })));
  }

  function handleRemoveColumn(colIdx: number) {
    if (columns.length <= 1) return;
    setColumns((prev) => prev.filter((_, i) => i !== colIdx));
    setRows((prev) =>
      prev.map((r) => ({ ...r, cells: r.cells.filter((_, i) => i !== colIdx) })),
    );
  }

  function handleUpdateColumnName(colIdx: number, value: string) {
    setColumns((prev) => prev.map((c, i) => (i === colIdx ? value : c)));
  }

  function handleAddRow() {
    setRows((prev) => [...prev, makeEmptyRow(columns.length, prev.length)]);
  }

  function handleRemoveRow(rowIdx: number) {
    setRows((prev) => prev.filter((_, i) => i !== rowIdx));
  }

  function handleUpdateCell(rowIdx: number, colIdx: number, value: string) {
    setRows((prev) =>
      prev.map((r, i) =>
        i === rowIdx
          ? {
              ...r,
              cells: columns.map((_, cIdx) => (cIdx === colIdx ? value : r.cells[cIdx] ?? "")),
            }
          : r,
      ),
    );
  }

  function handleUpdateRange(rowIdx: number, bound: "min" | "max", raw: string) {
    const num = raw.trim() === "" ? null : Number(raw.replace(/\D/g, ""));
    setRows((prev) =>
      prev.map((r, i) =>
        i === rowIdx ? { ...r, [bound]: Number.isFinite(num) ? num : null } : r,
      ),
    );
  }

  function handleSubmit() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !canSaveNpcVisibility(visibility, visibleToMemberIds)) return;

    const cleanColumns = columns.map((c, idx) => c.trim() || `Coluna ${idx + 1}`);
    const cleanRows = rows
      .filter((r) => r.cells.some((cell) => cell.trim().length > 0) || r.min != null || r.max != null)
      .map((r, idx) => ({
        id: r.id || `row-${idx + 1}`,
        min: kind === "roll" ? (r.min ?? null) : null,
        max: kind === "roll" ? (r.max ?? null) : null,
        cells: cleanColumns.map((_, colIdx) => (r.cells[colIdx] ?? "").trim()),
      }));

    const payload: CampaignTableInput = {
      title: trimmedTitle,
      kind,
      category: category.trim() || "Geral",
      diceFormula: kind === "roll" ? diceFormula.trim() || "d100" : null,
      description: description.trim(),
      gmNotes: gmNotes.trim(),
      columns: cleanColumns,
      rows: cleanRows,
      locationId: locationId || null,
      visibility,
      visibleToMemberIds: normalizeNpcVisibilityPayload(visibility, visibleToMemberIds),
    };

    if (editingId && onUpdateTable) {
      onUpdateTable(editingId, payload);
    } else if (onCreateTable) {
      onCreateTable(payload);
    }
    resetForm();
  }

  function handleRoll(table: CampaignTable, useManual = false) {
    const manualRaw = manualRollInputs[table.id] || "";
    const manualNum = useManual && manualRaw.trim() ? Number(manualRaw.trim()) : undefined;
    if (useManual && (manualNum == null || !Number.isFinite(manualNum))) return;
    const outcome = rollCampaignTable(table, manualNum);
    setRollResults((prev) => ({ ...prev, [table.id]: outcome }));
  }

  const canSave =
    Boolean(title.trim()) &&
    columns.length > 0 &&
    canSaveNpcVisibility(visibility, visibleToMemberIds) &&
    !busy;

  return (
    <View style={styles.container}>
      {/* Barra superior de filtros e criação */}
      <View style={styles.headerRow}>
        <View style={styles.filterRow}>
          {([
            { key: "all", label: `Todas (${tables.length})` },
            { key: "roll", label: `Rolagem (${tables.filter((t) => t.kind === "roll").length})` },
            { key: "reference", label: `Referência (${tables.filter((t) => t.kind === "reference").length})` },
          ] as const).map((opt) => {
            const active = kindFilter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                onPress={() => setKindFilter(opt.key)}
                style={[styles.chip, active ? activeChip : neutralChip, webPointer]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? activeChip.color : colors.textSecondary },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isGm && (
          <TouchableOpacity
            onPress={() => {
              if (showForm) resetForm();
              else setShowForm(true);
            }}
            style={[
              styles.addBtn,
              {
                backgroundColor: showForm ? colors.surface : primaryBtn.backgroundColor,
                borderColor: showForm ? colors.border : primaryBtn.borderColor,
              },
              webPointer,
            ]}
          >
            <Ionicons
              name={showForm ? "close" : "add"}
              size={16}
              color={showForm ? colors.text : primaryBtn.color}
            />
            <Text
              style={[
                styles.addBtnText,
                { color: showForm ? colors.text : primaryBtn.color },
              ]}
            >
              {showForm ? "Cancelar" : "Nova Tabela"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Busca & Categorias */}
      {tables.length > 0 && (
        <View style={styles.searchSection}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar item, rota, preço, efeito..."
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg },
            ]}
          />
          {categories.length > 1 && (
            <View style={styles.filterRow}>
              <TouchableOpacity
                onPress={() => setCategoryFilter("all")}
                style={[
                  styles.chip,
                  categoryFilter === "all" ? activeChip : neutralChip,
                  webPointer,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: categoryFilter === "all" ? activeChip.color : colors.textSecondary },
                  ]}
                >
                  Todas Categorias
                </Text>
              </TouchableOpacity>
              {categories.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setCategoryFilter(cat)}
                    style={[styles.chip, active ? activeChip : neutralChip, webPointer]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? activeChip.color : colors.text },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* Formulário do Mestre */}
      {isGm && showForm && (
        <View style={[styles.formCard, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
          <Text style={[styles.formTitle, { color: colors.text }]}>
            {editingId ? "Editar Tabela" : "Nova Tabela"}
          </Text>

          {/* Modelos Rápidos */}
          {!editingId && (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Modelos Rápidos (opcional)
              </Text>
              <View style={styles.filterRow}>
                <TouchableOpacity
                  onPress={() => applyTemplate("chaos_d100")}
                  style={[styles.chip, secondaryChip, webPointer]}
                >
                  <Text style={[styles.chipText, { color: secondaryChip.color }]}>
                    🎲 Caos d100
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => applyTemplate("expedition_routes")}
                  style={[styles.chip, infoChip, webPointer]}
                >
                  <Text style={[styles.chipText, { color: infoChip.color }]}>
                    🗺️ Rotas de Expedição
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => applyTemplate("items_prices")}
                  style={[styles.chip, primaryChip, webPointer]}
                >
                  <Text style={[styles.chipText, { color: primaryChip.color }]}>
                    💰 Preços & Itens
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Tipo de Tabela</Text>
            <View style={styles.filterRow}>
              <TouchableOpacity
                onPress={() => setKind("reference")}
                style={[styles.chip, kind === "reference" ? activeChip : neutralChip, webPointer]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: kind === "reference" ? activeChip.color : colors.text },
                  ]}
                >
                  📋 Referência (Preços, Rotas, Itens)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setKind("roll")}
                style={[styles.chip, kind === "roll" ? activeChip : neutralChip, webPointer]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: kind === "roll" ? activeChip.color : colors.text },
                  ]}
                >
                  🎲 Rolagem (d100, d20, etc.)
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.rowFields}>
            <View style={{ flex: 2 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Título</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Ex: Tabela de Caos Arcano, Rotas..."
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Categoria</Text>
              <TextInput
                value={category}
                onChangeText={setCategory}
                placeholder="Ex: Expedição"
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
              />
            </View>
          </View>

          {kind === "roll" && (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Dado da Tabela</Text>
              <View style={styles.filterRow}>
                {DICE_OPTIONS.map((die) => {
                  const active = diceFormula.toLowerCase() === die;
                  return (
                    <TouchableOpacity
                      key={die}
                      onPress={() => setDiceFormula(die)}
                      style={[styles.chip, active ? activeChip : neutralChip, webPointer]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? activeChip.color : colors.text },
                        ]}
                      >
                        {die}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Descrição / Orçamento / Notas Gerais
            </Text>
            <AutoGrowingTextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Orçamento disponível, regras de uso, observações sobre guias..."
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
            />
          </View>

          {/* Importar / Colar Texto */}
          <View style={styles.fieldGroup}>
            <TouchableOpacity
              onPress={() => setShowPasteBox((prev) => !prev)}
              style={[styles.chip, infoChip, { alignSelf: "flex-start" }, webPointer]}
            >
              <Ionicons name="clipboard-outline" size={14} color={infoChip.color} />
              <Text style={[styles.chipText, { color: infoChip.color }]}>
                {showPasteBox ? "Fechar Importador" : "Importar / Colar Tabela (Excel, Docs, Markdown)"}
              </Text>
            </TouchableOpacity>

            {showPasteBox && (
              <View style={[styles.pasteBox, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                <Text style={[styles.helperText, { color: colors.textSecondary, textAlign: "left" }]}>
                  Cole linhas separadas por TAB (Excel/Notion/Word), `|` (Markdown) ou `;`. A primeira linha vira o cabeçalho.
                </Text>
                <AutoGrowingTextInput
                  value={pasteText}
                  onChangeText={setPasteText}
                  placeholder={"Destino\tTempo\tTotal\nPedra Branca\t40 dias\t1.000"}
                  placeholderTextColor={colors.textSecondary}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
                />
                <TouchableOpacity
                  onPress={handleImportPaste}
                  style={[styles.chip, primaryChip, { alignSelf: "flex-start" }, webPointer]}
                >
                  <Text style={[styles.chipText, { color: primaryChip.color }]}>
                    Aplicar Texto na Tabela
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Colunas */}
          <View style={styles.fieldGroup}>
            <View style={styles.subHeaderRow}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Colunas</Text>
              <TouchableOpacity
                onPress={handleAddColumn}
                style={[styles.chip, secondaryChip, webPointer]}
              >
                <Ionicons name="add" size={13} color={secondaryChip.color} />
                <Text style={[styles.chipText, { color: secondaryChip.color }]}>Coluna</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.filterRow}>
              {columns.map((col, colIdx) => (
                <View key={colIdx} style={styles.colEditChip}>
                  <TextInput
                    value={col}
                    onChangeText={(val) => handleUpdateColumnName(colIdx, val)}
                    style={[
                      styles.input,
                      styles.colInput,
                      { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                    ]}
                  />
                  {columns.length > 1 && (
                    <TouchableOpacity
                      onPress={() => handleRemoveColumn(colIdx)}
                      style={[styles.miniIconBtn, webPointer]}
                    >
                      <Ionicons name="close-circle" size={18} color={colors.error} />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </View>

          {/* Linhas */}
          <View style={styles.fieldGroup}>
            <View style={styles.subHeaderRow}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Linhas ({rows.length})
              </Text>
              <TouchableOpacity
                onPress={handleAddRow}
                style={[styles.chip, secondaryChip, webPointer]}
              >
                <Ionicons name="add" size={13} color={secondaryChip.color} />
                <Text style={[styles.chipText, { color: secondaryChip.color }]}>Linha</Text>
              </TouchableOpacity>
            </View>

            <View style={{ gap: 8 }}>
              {rows.map((row, rowIdx) => (
                <View
                  key={row.id || rowIdx}
                  style={[styles.rowEditorCard, { borderColor: colors.border, backgroundColor: colors.surface }]}
                >
                  <View style={styles.rowEditorTop}>
                    <Text style={[styles.badgeText, { color: colors.textSecondary }]}>
                      Linha #{rowIdx + 1}
                    </Text>
                    <TouchableOpacity onPress={() => handleRemoveRow(rowIdx)} style={webPointer}>
                      <Ionicons name="trash-outline" size={15} color={colors.error} />
                    </TouchableOpacity>
                  </View>

                  {kind === "roll" && (
                    <View style={styles.rowFields}>
                      <TextInput
                        value={row.min != null ? String(row.min) : ""}
                        onChangeText={(val) => handleUpdateRange(rowIdx, "min", val)}
                        keyboardType="numeric"
                        placeholder="Mín (ex: 1)"
                        placeholderTextColor={colors.textSecondary}
                        style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border }]}
                      />
                      <TextInput
                        value={row.max != null ? String(row.max) : ""}
                        onChangeText={(val) => handleUpdateRange(rowIdx, "max", val)}
                        keyboardType="numeric"
                        placeholder="Máx (ex: 10)"
                        placeholderTextColor={colors.textSecondary}
                        style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border }]}
                      />
                    </View>
                  )}

                  {columns.map((col, colIdx) => (
                    <TextInput
                      key={colIdx}
                      value={row.cells[colIdx] ?? ""}
                      onChangeText={(val) => handleUpdateCell(rowIdx, colIdx, val)}
                      placeholder={col || `Coluna ${colIdx + 1}`}
                      placeholderTextColor={colors.textSecondary}
                      style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                    />
                  ))}
                </View>
              ))}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Notas Secretas do Mestre
            </Text>
            <AutoGrowingTextInput
              value={gmNotes}
              onChangeText={setGmNotes}
              placeholder="Ajustes ocultos, ganchos, preços reais..."
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
            />
          </View>

          <LocationPickerRow
            colors={colors}
            locations={locations}
            selectedLocationId={locationId}
            onSelect={setLocationId}
            label="Região / Localidade vinculada (opcional)"
          />

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Visibilidade</Text>
            <View style={styles.filterRow}>
              {([
                { key: "gm", label: "Apenas Mestre" },
                { key: "party", label: "Visível para Todos" },
                { key: "selected", label: "Jogadores Específicos" },
              ] as const).map((opt) => {
                const active = visibility === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setVisibility(opt.key)}
                    style={[styles.chip, active ? activeChip : neutralChip, webPointer]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? activeChip.color : colors.text },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {visibility === "selected" && (
              <View style={[styles.selectedBox, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                {playerMembers.length === 0 ? (
                  <Text style={[styles.helperText, { color: colors.textSecondary }]}>
                    Nenhum jogador entrou na campanha ainda.
                  </Text>
                ) : (
                  <View style={styles.filterRow}>
                    {playerMembers.map((member) => {
                      const active = visibleToMemberIds.includes(member.id);
                      return (
                        <TouchableOpacity
                          key={member.id}
                          onPress={() =>
                            setVisibleToMemberIds((prev) => toggleMemberSelection(prev, member.id))
                          }
                          style={[styles.chip, active ? primaryChip : neutralChip, webPointer]}
                        >
                          <Ionicons
                            name={active ? "checkbox-outline" : "square-outline"}
                            size={13}
                            color={active ? primaryChip.color : colors.textSecondary}
                          />
                          <Text
                            style={[
                              styles.chipText,
                              { color: active ? primaryChip.color : colors.text },
                            ]}
                          >
                            {member.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            )}
          </View>

          <TouchableOpacity
            disabled={!canSave}
            onPress={handleSubmit}
            style={[
              styles.saveBtn,
              {
                backgroundColor: canSave ? primaryBtn.backgroundColor : colors.border,
                borderColor: canSave ? primaryBtn.borderColor : colors.border,
              },
              webPointer,
            ]}
          >
            <Text
              style={[
                styles.saveBtnText,
                { color: canSave ? primaryBtn.color : colors.textSecondary },
              ]}
            >
              {editingId ? "Salvar Alterações" : "Criar Tabela"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Lista de Tabelas */}
      {filtered.length === 0 ? (
        <View style={[styles.emptyBox, { borderColor: colors.border, backgroundColor: colors.inputBg }]}>
          <Ionicons name="grid-outline" size={28} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Nenhuma tabela encontrada
          </Text>
          <Text style={[styles.helperText, { color: colors.textSecondary }]}>
            {isGm
              ? "Crie tabelas de rolagem (como d100 do Caos) ou tabelas de preços, rotas e equipamentos."
              : "Quando o mestre compartilhar tabelas de referência ou rolagem, elas aparecerão aqui."}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {filtered.map((table) => {
            const locLabel = resolveLocationLabel(table.locationId, locations);
            const rolled = rollResults[table.id];
            const visChip =
              table.visibility === "party"
                ? primaryChip
                : table.visibility === "selected"
                  ? infoChip
                  : warningChip;
            const visLabel = isGm
              ? table.visibility === "party"
                ? "Todos"
                : table.visibility === "selected"
                  ? formatSelectedPlayersLabel(table.visibleToMemberIds, members)
                  : "Só Mestre"
              : table.visibility === "selected"
                ? "🔒 Visível para você"
                : "Visível ao Grupo";

            return (
              <View
                key={table.id}
                style={[styles.card, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.cardTitleWrap}>
                    <View style={styles.badgesRow}>
                      <View style={[styles.badge, table.kind === "roll" ? secondaryChip : infoChip]}>
                        <Ionicons
                          name={table.kind === "roll" ? "dice-outline" : "list-outline"}
                          size={12}
                          color={table.kind === "roll" ? secondaryChip.color : infoChip.color}
                        />
                        <Text
                          style={[
                            styles.badgeText,
                            { color: table.kind === "roll" ? secondaryChip.color : infoChip.color },
                          ]}
                        >
                          {table.kind === "roll"
                            ? `Rolagem ${table.diceFormula || "d100"}`
                            : "Referência"}
                        </Text>
                      </View>
                      {!!table.category && (
                        <View style={[styles.badge, neutralChip]}>
                          <Text style={[styles.badgeText, { color: colors.textSecondary }]}>
                            {table.category}
                          </Text>
                        </View>
                      )}
                      {!!locLabel && (
                        <View style={[styles.badge, activeChip]}>
                          <Ionicons name="location-outline" size={12} color={activeChip.color} />
                          <Text style={[styles.badgeText, { color: activeChip.color }]}>
                            {locLabel}
                          </Text>
                        </View>
                      )}
                      {(isGm || table.visibility === "selected") && (
                        <View style={[styles.badge, visChip]}>
                          <Text style={[styles.badgeText, { color: visChip.color }]}>
                            {visLabel}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>{table.title}</Text>
                  </View>

                  {isGm && (
                    <View style={styles.cardActions}>
                      <TouchableOpacity
                        onPress={() => handleStartEdit(table)}
                        style={[styles.iconBtn, { borderColor: colors.border, backgroundColor: colors.surface }, webPointer]}
                      >
                        <Ionicons name="pencil-outline" size={16} color={colors.text} />
                      </TouchableOpacity>
                      {onDeleteTable && (
                        <TouchableOpacity
                          onPress={() => onDeleteTable(table.id)}
                          style={[styles.iconBtn, { borderColor: colors.border, backgroundColor: colors.surface }, webPointer]}
                        >
                          <Ionicons name="trash-outline" size={16} color={colors.error} />
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>

                {!!table.description && (
                  <Text style={[styles.bodyText, { color: colors.text }]}>{table.description}</Text>
                )}

                {/* Controles de Sorteio (Roll Table) */}
                {table.kind === "roll" && (
                  <View style={styles.rollControls}>
                    <TouchableOpacity
                      onPress={() => handleRoll(table, false)}
                      style={[
                        styles.rollBtn,
                        { backgroundColor: primaryBtn.backgroundColor, borderColor: primaryBtn.borderColor },
                        webPointer,
                      ]}
                    >
                      <Ionicons name="dice-outline" size={16} color={primaryBtn.color} />
                      <Text style={[styles.rollBtnText, { color: primaryBtn.color }]}>
                        Sortear ({table.diceFormula || "d100"})
                      </Text>
                    </TouchableOpacity>

                    <View style={styles.manualRollWrap}>
                      <TextInput
                        value={manualRollInputs[table.id] || ""}
                        onChangeText={(val) =>
                          setManualRollInputs((prev) => ({ ...prev, [table.id]: val }))
                        }
                        keyboardType="numeric"
                        placeholder="Valor"
                        placeholderTextColor={colors.textSecondary}
                        style={[
                          styles.input,
                          styles.manualRollInput,
                          { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                        ]}
                      />
                      <TouchableOpacity
                        onPress={() => handleRoll(table, true)}
                        style={[styles.chip, infoChip, webPointer]}
                      >
                        <Text style={[styles.chipText, { color: infoChip.color }]}>Consultar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {rolled && (
                  <View style={[styles.rollResultBox, { borderColor: primaryChip.borderColor, backgroundColor: colors.surface }]}>
                    <Text style={[styles.rollResultTitle, { color: primaryChip.color }]}>
                      Resultado sorteado: {rolled.roll}
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.text }]}>
                      {rolled.row
                        ? rolled.row.cells.filter(Boolean).join(" — ")
                        : "Nenhuma faixa cadastrada corresponde a esse número."}
                    </Text>
                  </View>
                )}

                {/* Grade Tabular */}
                {table.columns.length > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                    <View style={[styles.gridWrap, { borderColor: colors.border }]}>
                      <View style={[styles.gridRow, styles.gridHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                        {table.columns.map((col, colIdx) => (
                          <View
                            key={colIdx}
                            style={[
                              styles.gridCell,
                              colIdx < table.columns.length - 1 && { borderRightColor: colors.border, borderRightWidth: 1 },
                            ]}
                          >
                            <Text style={[styles.gridHeaderText, { color: colors.text }]}>{col}</Text>
                          </View>
                        ))}
                      </View>
                      {table.rows.map((row, rowIdx) => {
                        const isHit = rolled?.rowIndex === rowIdx;
                        return (
                          <View
                            key={row.id || rowIdx}
                            style={[
                              styles.gridRow,
                              {
                                backgroundColor: isHit
                                  ? primaryChip.backgroundColor
                                  : rowIdx % 2 === 0
                                    ? colors.inputBg
                                    : colors.surface,
                                borderBottomColor: colors.border,
                              },
                              rowIdx === table.rows.length - 1 && { borderBottomWidth: 0 },
                            ]}
                          >
                            {table.columns.map((_, colIdx) => (
                              <View
                                key={colIdx}
                                style={[
                                  styles.gridCell,
                                  colIdx < table.columns.length - 1 && { borderRightColor: colors.border, borderRightWidth: 1 },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.gridCellText,
                                    { color: isHit ? primaryChip.color : colors.text },
                                    isHit && { fontWeight: "700" },
                                  ]}
                                >
                                  {row.cells[colIdx] || "—"}
                                </Text>
                              </View>
                            ))}
                          </View>
                        );
                      })}
                    </View>
                  </ScrollView>
                )}

                {isGm && !!table.gmNotes && (
                  <View style={[styles.gmBox, { borderColor: errorChip.borderColor, backgroundColor: colors.surface }]}>
                    <Text style={[styles.gmLabel, { color: errorChip.color }]}>
                      Notas do Mestre
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.text }]}>{table.gmNotes}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const getStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { gap: SPACE.md },
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: SPACE.sm,
    },
    filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    searchSection: { gap: SPACE.sm },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    chipText: { fontSize: 12, fontWeight: "600" },
    addBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    addBtnText: { fontSize: 13, fontWeight: "700" },
    formCard: {
      padding: SPACE.md,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      gap: SPACE.md,
    },
    formTitle: { fontSize: TYPE.h2, fontWeight: "700" },
    fieldGroup: { gap: 6 },
    rowFields: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    subHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    label: { fontSize: 12, fontWeight: "600" },
    input: {
      borderWidth: 1,
      borderRadius: RADIUS.sm,
      paddingHorizontal: 10,
      paddingVertical: 8,
      fontSize: 14,
    },
    pasteBox: {
      padding: SPACE.sm,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
      gap: 8,
    },
    colEditChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    colInput: {
      minWidth: 110,
      paddingVertical: 6,
      fontSize: 13,
    },
    miniIconBtn: { padding: 2 },
    rowEditorCard: {
      padding: SPACE.sm,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
      gap: 6,
    },
    rowEditorTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    selectedBox: {
      padding: SPACE.sm,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    saveBtn: {
      alignItems: "center",
      paddingVertical: 10,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    saveBtnText: { fontSize: 14, fontWeight: "700" },
    emptyBox: {
      alignItems: "center",
      padding: SPACE.xl,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      gap: 6,
    },
    emptyTitle: { fontSize: 15, fontWeight: "700", textAlign: "center" },
    helperText: { fontSize: 13, textAlign: "center" },
    list: { gap: SPACE.md },
    card: {
      padding: SPACE.md,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      gap: SPACE.sm,
    },
    cardTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: SPACE.sm,
    },
    cardTitleWrap: { flex: 1, gap: 6 },
    badgesRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    badgeText: { fontSize: 11, fontWeight: "600" },
    cardTitle: { fontSize: 16, fontWeight: "700" },
    cardActions: { flexDirection: "row", gap: 6 },
    iconBtn: {
      padding: 6,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    bodyText: { fontSize: 14, lineHeight: 20 },
    rollControls: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8,
    },
    rollBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
    },
    rollBtnText: { fontSize: 13, fontWeight: "700" },
    manualRollWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    manualRollInput: {
      width: 74,
      paddingVertical: 6,
      textAlign: "center",
    },
    rollResultBox: {
      padding: SPACE.sm,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
      gap: 4,
    },
    rollResultTitle: { fontSize: 13, fontWeight: "700" },
    gridWrap: {
      borderWidth: 1,
      borderRadius: RADIUS.sm,
      overflow: "hidden",
    },
    gridRow: {
      flexDirection: "row",
      borderBottomWidth: 1,
    },
    gridHeader: {},
    gridCell: {
      minWidth: 120,
      maxWidth: 260,
      paddingHorizontal: 10,
      paddingVertical: 8,
      justifyContent: "center",
    },
    gridHeaderText: { fontSize: 12, fontWeight: "700" },
    gridCellText: { fontSize: 13, lineHeight: 18 },
    gmBox: {
      padding: SPACE.sm,
      borderRadius: RADIUS.sm,
      borderWidth: 1,
      gap: 4,
    },
    gmLabel: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  });

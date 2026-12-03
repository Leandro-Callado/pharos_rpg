import { Ionicons } from "@expo/vector-icons";
import { LOAD_CATEGORY_INFO } from "@/utils/encumbranceRules";
import { StandardItemPicker } from "@/components/rpg/StandardItemPicker";
import { RpgIcon } from "@/components/ui/RpgIcon";
import {
  AMMO_ICON,
  AMMO_LABEL,
  AMMO_TYPES,
  countSupply,
  defaultSupplyWeight,
  formatWeight,
  getItemSupply,
  getWeaponAmmo,
  SUPPLY_INFO,
  SUPPLY_KINDS,
} from "@/utils/supplyRules";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

// Imports de Contexto e Tipos
import { EquipSlot } from "@/components/rpg/EquipSlot";
import { AvatarPortrait } from "@/components/ui/AvatarPortrait";
import { StatBar } from "@/components/ui/StatBar";
import { ThemedModal } from "@/components/ui/ThemedModal";
import { useAlert } from "@/context/AlertContext";
import { useCharacter } from "@/context/CharacterContext";
import { useTheme } from "@/context/ThemeContext";
import { chipFor } from "@/constants/design-tokens";
import { EquipmentItem, Item, ItemType } from "@/types/rpg";
import * as ImagePicker from "expo-image-picker";

// Adicionado 'shield' ao tipo
type EquipSlotType = "meleeWeapon" | "rangedWeapon" | "armor" | "shield";

export default function InventoryScreen() {
  const {
    character,
    updateEquipment,
    addItem,
    removeItem,
    updateItemQuantity,
    updateItem,
    getLoadMetrics,
  } = useCharacter();

  // --- TEMA ---
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 700;
  const styles = useMemo(() => getStyles(colors), [colors]);
  const { showAlert } = useAlert();
  const { currentLoad, maxLoad, isOverloaded, category, hasBackpack } = getLoadMetrics();
  const loadColor = isOverloaded ? colors.error : category === "heavy" ? colors.warning : colors.primary;

  // --- ESTADOS ---
  const [equipModalVisible, setEquipModalVisible] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<EquipSlotType | null>(null);

  // Estados do formulário de equipamento
  const [editName, setEditName] = useState("");
  const [editStats, setEditStats] = useState("");
  const [editDefense, setEditDefense] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editImage, setEditImage] = useState("");

  // Estados de Item da Mochila
  const [addItemModalVisible, setAddItemModalVisible] = useState(false);
  const [itemActionModalVisible, setItemActionModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  const [editItemModalVisible, setEditItemModalVisible] = useState(false);
  const [targetItemName, setTargetItemName] = useState("");
  const [targetItemQty, setTargetItemQty] = useState("");
  const [targetItemType, setTargetItemType] = useState<ItemType>("consumable");

  const [targetItemSupply, setTargetItemSupply] = useState<Item["supply"]>();
  const [editAmmo, setEditAmmo] = useState<EquipmentItem["ammoType"]>();

  const [editWeight, setEditWeight] = useState("0");
  const [targetItemWeight, setTargetItemWeight] = useState("0");

  const handleEditItemPress = () => {
    if (!selectedItem) return;
    setTargetItemName(selectedItem.name);
    setTargetItemQty(String(selectedItem.quantity));
    setTargetItemType(selectedItem.type);
    setTargetItemSupply(selectedItem.supply);
    setTargetItemWeight(String(selectedItem.weight || 0));

    setItemActionModalVisible(false);
    setEditItemModalVisible(true);
  };

  // Salva a edição do item da mochila
  const handleSaveItemEdit = () => {
    if (!selectedItem || !targetItemName.trim()) return;

    updateItem(selectedItem.id, {
      name: targetItemName,
      quantity: parseInt(targetItemQty) || 1,
      type: targetItemType,
      weight: parseFloat(targetItemWeight) || 0,
      supply: targetItemSupply,
    });

    setEditItemModalVisible(false);
  };

  // --- HANDLERS EQUIPAMENTO ---
  const handleEditSlot = (slot: EquipSlotType, item: EquipmentItem) => {
    setSelectedSlot(slot);
    setEditName(item.name);
    setEditStats(item.stats || "");
    setEditDefense(item.defense ? String(item.defense) : "0");
    setEditWeight(item.weight ? String(item.weight) : "0");
    setEditDesc(item.description || "");
    setEquipModalVisible(true);
    setEditImage(item.image || "");
    setEditAmmo(item.ammoType);
  };

  const saveEquipment = () => {
    if (selectedSlot) {
      // Mantém os campos que o formulário não edita (dano, alcance, tipo de dano...).
      const newItem: EquipmentItem = {
        ...character.equipment[selectedSlot],
        name: editName,
        stats: editStats,
        defense: parseInt(editDefense) || 0,
        description: editDesc,
        weight: parseFloat(editWeight) || 0,
        image: editImage.trim() || undefined,
        ammoType: selectedSlot === "rangedWeapon" ? editAmmo : undefined,
      };
      updateEquipment(selectedSlot, newItem);
      setEquipModalVisible(false);
    }
  };

  // --- HANDLERS MOCHILA ---
  const handleAddItem = () => {
    // 1. Usar targetItemName (que é o que o Input atualiza)

    if (!targetItemName.trim()) return;

    const qty = parseInt(targetItemQty) || 1;
    // Sem peso informado, mantimentos e munições recebem o peso padrão.
    const weight =
      parseFloat(targetItemWeight) ||
      defaultSupplyWeight({ name: targetItemName, supply: targetItemSupply }) ||
      0;

    // 2. Passar as variáveis target para a função addItem
    addItem(targetItemName, targetItemType, qty, weight, targetItemSupply);

    // 3. Fechar o modal (O reset dos campos já é feito quando você clica no botão "+" via handleOpenAddItem)
    setAddItemModalVisible(false);
  };

  const handleItemPress = (item: Item) => {
    setSelectedItem(item);
    setItemActionModalVisible(true);
  };

  const handleConsumeItem = () => {
    if (selectedItem) {
      updateItemQuantity(selectedItem.id, -1);
      showAlert("Item Usado", `Você usou 1x ${selectedItem.name}.`);
      setItemActionModalVisible(false);
    }
  };

  const handleDiscardItem = () => {
    if (selectedItem) {
      showAlert("Descartar", `Jogar fora ${selectedItem.name}?`, [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Jogar Fora",
          style: "destructive",
          onPress: () => {
            removeItem(selectedItem.id);
            setItemActionModalVisible(false);
          },
        },
      ]);
    }
  };

  const handleOpenAddItem = () => {
    // 1. Limpa os campos do formulário compartilhado
    setTargetItemName("");
    setTargetItemQty("1");
    setTargetItemType("consumable"); // Valor padrão
    setTargetItemWeight("0");
    setTargetItemSupply(undefined);

    // 2. Abre o modal no modo "Adicionar"
    setAddItemModalVisible(true);
  };

  // Escolher um item padrão preenche o nome, sem apagar um nome personalizado.
  const handleSelectSupply = (supply: Item["supply"]) => {
    setTargetItemSupply(supply);
    if (!supply || supply === "none") return;

    const isDefaultName = SUPPLY_KINDS.some(
      (kind) => SUPPLY_INFO[kind].name === targetItemName,
    );
    if (!targetItemName.trim() || isDefaultName) {
      setTargetItemName(SUPPLY_INFO[supply].name);
      setTargetItemType(SUPPLY_INFO[supply].itemType ?? "consumable");
    }
    // Troca o peso só se ainda estiver vazio ou com o padrão de outro item.
    const weight = parseFloat(targetItemWeight) || 0;
    const isDefaultWeight = SUPPLY_KINDS.some(
      (kind) => SUPPLY_INFO[kind].weight === weight,
    );
    if (weight === 0 || isDefaultWeight) {
      setTargetItemWeight(String(SUPPLY_INFO[supply].weight));
    }
  };

  // Item personalizado: limpa o que veio de um item padrão, mantendo o que foi digitado.
  const handleSelectCustom = () => {
    const isDefaultName = SUPPLY_KINDS.some(
      (kind) => SUPPLY_INFO[kind].name === targetItemName,
    );
    const weight = parseFloat(targetItemWeight) || 0;
    const isDefaultWeight = SUPPLY_KINDS.some(
      (kind) => SUPPLY_INFO[kind].weight === weight,
    );
    setTargetItemSupply(undefined);
    if (isDefaultName) {
      setTargetItemName("");
      setTargetItemType("consumable");
    }
    if (isDefaultWeight) setTargetItemWeight("0");
  };

  const ownedSupplies = Object.fromEntries(
    SUPPLY_KINDS.map((kind) => [kind, countSupply(character.backpack, kind)]),
  );

  const renderChoices = <T extends string | undefined>(
    options: { value: T; label: string }[],
    selected: T,
    onSelect: (value: T) => void,
  ) => (
    <View style={styles.supplyRow}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.label}
          accessibilityRole="button"
          accessibilityState={{ selected: selected === option.value }}
          style={[styles.typeChip, selected === option.value && styles.typeChipActive]}
          onPress={() => onSelect(option.value)}
        >
          <Text style={[styles.typeText, selected === option.value && styles.typeTextActive]}>
            {option.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  // Helper de Tags da Mochila (Agora usa as cores do tema)
  const getBadgeInfo = (type: ItemType) => {
    switch (type) {
      case "consumable":
        return {
          label: "Consumível",
          ...chipFor(colors, "success"),
        };
      case "key":
        return {
          label: "Item Chave",
          ...chipFor(colors, "warning"),
        };
      case "equipment":
        return {
          label: "Equipamento",
          ...chipFor(colors),
        };
      default:
        return { label: "Item", backgroundColor: colors.inputBg, color: colors.text };
    }
  };

  const pickImage = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      showAlert(
        "Permissão necessária",
        "É necessário permitir o acesso à galeria para mudar a imagem do item.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true, // Permite recortar a espada/escudo
      aspect: [1, 1], // Quadrado (para caber bonitinho no slot)
      quality: 0.5, // Comprime para não pesar no AsyncStorage
      base64: true, // Fundamental!
    });

    if (!result.canceled && result.assets[0].base64) {
      const imageUri = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setEditImage(imageUri);
    }
  };

  const renderItem = ({ item }: { item: Item }) => {
    const badge = getBadgeInfo(item.type);
    const supply = getItemSupply(item);
    return (
      <TouchableOpacity
        style={styles.itemRow}
        onPress={() => handleItemPress(item)}
      >
        <View style={styles.itemIcon}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.itemImage} />
          ) : (
            <RpgIcon
              name={supply ? SUPPLY_INFO[supply].icon : "package-variant"}
              size={22}
              color={supply ? colors.primary : colors.textSecondary}
            />
          )}
        </View>
        <View style={styles.itemMain}>
          <Text style={styles.itemName}>{item.name}</Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <View style={[styles.badge, badge]}>
              <Text style={[styles.badgeText, { color: badge.color }]}>
                {badge.label}
              </Text>
            </View>
            {/* Badge de Peso */}
            {item.weight > 0 && (
              <View style={styles.weightBadge}>
                <Ionicons
                  name="scale-outline"
                  size={10}
                  color={colors.textSecondary}
                />
                <Text style={styles.weightText}>
                  {formatWeight(item.weight * item.quantity)}
                </Text>
              </View>
            )}
          </View>
        </View>
        <Text style={styles.itemQty}>x{item.quantity}</Text>
      </TouchableOpacity>
    );
  };

  const isDefenseSlot = selectedSlot === "armor" || selectedSlot === "shield";

  return (
    <View style={styles.container}>
      <View style={styles.loadContainer}>
        <View style={styles.loadHeader}>
          <Text style={styles.loadLabel}>
            {LOAD_CATEGORY_INFO[category].label}
          </Text>
          <Text
            style={[styles.loadValue, category !== "light" && { color: loadColor }]}
          >
            {formatWeight(currentLoad)} / {formatWeight(maxLoad)}
          </Text>
        </View>
        <StatBar
          current={currentLoad}
          max={maxLoad}
          color={loadColor}
          backgroundColor={colors.border}
        />
        {category !== "light" && (
          <Text style={styles.loadNote}>{LOAD_CATEGORY_INFO[category].effects}</Text>
        )}
        {!hasBackpack && (
          <Text style={styles.loadNote}>
            Sem Mochila de Couro, a Carga Máxima cai pela metade. Adicione o item padrão Mochila de Couro para carregar o total.
          </Text>
        )}
      </View>

      <FlatList
        data={character.backpack}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View>
            <View style={styles.equipSection}>
              <Text style={styles.sectionTitle}>Equipamento Atual</Text>
              <View style={isWide ? styles.equipRow : styles.equipStack}>
                <EquipSlot
                  label="Curto Alcance"
                  item={character.equipment.meleeWeapon}
                  icon="cut"
                  mciIcon="sword"
                  type="weapon"
                  onPress={() =>
                    handleEditSlot("meleeWeapon", character.equipment.meleeWeapon)
                  }
                />
                <EquipSlot
                  label="Longo Alcance"
                  item={character.equipment.rangedWeapon}
                  icon="locate"
                  mciIcon={AMMO_ICON[getWeaponAmmo(character.equipment.rangedWeapon) ?? "arrow"]}
                  type="weapon"
                  onPress={() =>
                    handleEditSlot("rangedWeapon", character.equipment.rangedWeapon)
                  }
                />
              </View>
              <View style={isWide ? styles.equipRow : styles.equipStack}>
                <EquipSlot
                  label="Armadura"
                  item={character.equipment.armor}
                  icon="shirt"
                  mciIcon="tshirt-crew-outline"
                  type="defense"
                  onPress={() => handleEditSlot("armor", character.equipment.armor)}
                />
                <EquipSlot
                  label="Escudo"
                  item={character.equipment.shield}
                  icon="shield"
                  mciIcon="shield-outline"
                  type="defense"
                  onPress={() => handleEditSlot("shield", character.equipment.shield)}
                />
              </View>
            </View>
            <View style={styles.backpackHeader}>
              <Text style={styles.sectionHeader}>Mochila</Text>
              <TouchableOpacity onPress={() => handleOpenAddItem()}>
                <Ionicons name="add-circle" size={28} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>Mochila vazia.</Text>
        }
      />

      {/* --- MODAL 1: EDITAR EQUIPAMENTO --- */}
      <ThemedModal
        visible={equipModalVisible}
        onClose={() => setEquipModalVisible(false)}
        title="Editar Slot"
      >
        <ScrollView
          contentContainerStyle={{ padding: 20 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome do Item</Text>
            <TextInput
              style={styles.input}
              value={editName}
              onChangeText={setEditName}
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          {isDefenseSlot ? (
            <>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Bônus de Defesa (CA)</Text>
                <View style={styles.rowCenter}>
                  <Text style={styles.prefix}>+</Text>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={editDefense}
                    onChangeText={setEditDefense}
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Descrição</Text>
                <TextInput
                  style={[styles.input, { height: 60 }]}
                  value={editDesc}
                  onChangeText={setEditDesc}
                  multiline
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
            </>
          ) : (
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Dano (ex: 1d6 + 2)</Text>
              <TextInput
                style={styles.input}
                value={editStats}
                onChangeText={setEditStats}
                placeholderTextColor={colors.textSecondary}
              />
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Peso (kg)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={editWeight}
              onChangeText={setEditWeight}
              placeholder="0.0"
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          {selectedSlot === "rangedWeapon" && (
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Munição gasta por disparo</Text>
              {renderChoices<EquipmentItem["ammoType"]>(
                [
                  { value: undefined, label: "Pelo nome" },
                  ...AMMO_TYPES.map((value) => ({ value, label: AMMO_LABEL[value] })),
                  { value: "none", label: "Nenhuma" },
                ],
                editAmmo,
                setEditAmmo,
              )}
            </View>
          )}

          {/* NOVO BLOCO DE IMAGEM */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Imagem do Equipamento</Text>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 16 }}
            >
              {/* Preview da Imagem ou Placeholder */}
              <View style={styles.itemImagePreview}>
                {editImage ? (
                  <AvatarPortrait imageUrl={editImage} size={60} /> // Usando o AvatarPortrait para exibir
                ) : (
                  <View
                    style={[
                      styles.iconPlaceholder,
                      { backgroundColor: colors.inputBg },
                    ]}
                  >
                    <Ionicons
                      name="image-outline"
                      size={24}
                      color={colors.textSecondary}
                    />
                  </View>
                )}
              </View>

              {/* Botões de Ação */}
              <View style={{ flex: 1, gap: 8 }}>
                <TouchableOpacity
                  style={styles.actionBtnPrimary}
                  onPress={pickImage}
                >
                  <Ionicons name="camera" size={18} color={colors.onSuccess} />
                  <Text style={styles.actionBtnText}>Escolher Imagem</Text>
                </TouchableOpacity>

                {editImage ? (
                  <TouchableOpacity
                    style={[
                      styles.actionBtnDestructive,
                      { padding: 8, marginBottom: 0 },
                    ]}
                    onPress={() => setEditImage("")}
                  >
                    <Text style={[styles.actionBtnTextDestructive, { fontSize: 12 }]}>
                      Remover Imagem
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.modalButtons}>
            <TouchableOpacity
              onPress={() => setEquipModalVisible(false)}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={saveEquipment} style={styles.saveBtn}>
              <Text style={styles.saveText}>Salvar</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </ThemedModal>

      {/* --- MODAL 2 e 4: ADICIONAR/EDITAR ITEM (Reutiliza lógica visual) --- */}
      <ThemedModal
        visible={addItemModalVisible || editItemModalVisible}
        onClose={() => {
          setAddItemModalVisible(false);
          setEditItemModalVisible(false);
        }}
        title={addItemModalVisible ? "Novo Item" : "Editar Item"}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Item padrão</Text>
            <StandardItemPicker
              selected={targetItemSupply && targetItemSupply !== "none" ? targetItemSupply : null}
              owned={ownedSupplies}
              onSelect={handleSelectSupply}
              onCustom={handleSelectCustom}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome</Text>
            <TextInput
              style={styles.input}
              value={targetItemName}
              onChangeText={setTargetItemName}
              placeholder="Ex: Poção"
              placeholderTextColor={colors.textSecondary}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Quantidade</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={targetItemQty}
              onChangeText={setTargetItemQty}
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          <Text style={styles.inputLabel}>Tipo</Text>
          <View style={styles.typeSelector}>
            {(["consumable", "equipment", "key"] as ItemType[]).map((t) => (
              <TouchableOpacity
                key={t}
                style={[
                  styles.typeChip,
                  targetItemType === t && styles.typeChipActive,
                ]}
                onPress={() => setTargetItemType(t)}
              >
                <Text
                  style={[
                    styles.typeText,
                    targetItemType === t && styles.typeTextActive,
                  ]}
                >
                  {t === "consumable"
                    ? "Consumível"
                    : t === "equipment"
                      ? "Equip"
                      : "Chave"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Peso Unitário (kg)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={targetItemWeight}
              onChangeText={setTargetItemWeight}
              placeholder="0.0"
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          {/* Opção avançada, só na edição: ex. "Água Benta" não é água de beber. */}
          {editItemModalVisible && (
            <TouchableOpacity
              accessibilityRole="checkbox"
              accessibilityState={{ checked: targetItemSupply === "none" }}
              style={styles.ignoreRow}
              onPress={() =>
                setTargetItemSupply(targetItemSupply === "none" ? undefined : "none")
              }
            >
              <Ionicons
                name={targetItemSupply === "none" ? "checkbox" : "square-outline"}
                size={20}
                color={targetItemSupply === "none" ? colors.primary : colors.textSecondary}
              />
              <Text style={styles.ignoreText}>
                Não contar como mantimento, munição ou mochila
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.modalButtons}>
            <TouchableOpacity
              onPress={() => {
                setAddItemModalVisible(false);
                setEditItemModalVisible(false);
              }}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={addItemModalVisible ? handleAddItem : handleSaveItemEdit}
              style={styles.saveBtn}
            >
              <Text style={styles.saveText}>
                {addItemModalVisible ? "Adicionar" : "Salvar"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </ThemedModal>

      {/* --- MODAL 3: AÇÕES DO ITEM --- */}
      <ThemedModal
        visible={itemActionModalVisible}
        onClose={() => setItemActionModalVisible(false)}
        title={selectedItem?.name || "Item"}
      >
        <View style={{ padding: 20 }}>
          <Text style={styles.itemDesc}>
            Quantidade atual: {selectedItem?.quantity}
          </Text>

          {selectedItem?.type === "consumable" && (
            <TouchableOpacity
              style={styles.actionBtnPrimary}
              onPress={handleConsumeItem}
            >
              <Ionicons name="beaker" size={20} color={colors.onSuccess} />
              <Text style={styles.actionBtnText}>Usar Item (-1)</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.actionBtnPrimary,
              { backgroundColor: colors.primary },
            ]}
            onPress={handleEditItemPress}
          >
            <Ionicons name="pencil" size={20} color={colors.onPrimary} />
            <Text style={[styles.actionBtnText, { color: colors.onPrimary }]}>Editar Detalhes</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtnDestructive}
            onPress={handleDiscardItem}
          >
            <Ionicons name="trash" size={20} color={colors.onError} />
            <Text style={styles.actionBtnTextDestructive}>Jogar Fora (Tudo)</Text>
          </TouchableOpacity>
        </View>
      </ThemedModal>
    </View>
  );
}

const getStyles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    equipSection: {
      backgroundColor: colors.surface,
      padding: 16,
      elevation: 2,
      marginBottom: 10,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "bold",
      marginBottom: 12,
      color: colors.text,
    },
    equipRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
    equipStack: { flexDirection: "column", gap: 8, marginBottom: 8 },
    backpackSection: { flex: 1, backgroundColor: colors.surface },
    backpackHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingRight: 16,
    },
    sectionHeader: {
      fontSize: 18,
      fontWeight: "bold",
      marginLeft: 16,
      marginBottom: 8,
      marginTop: 8,
      color: colors.text,
    },
    listContent: { padding: 16 },
    emptyText: {
      textAlign: "center",
      color: colors.textSecondary,
      marginTop: 20,
      fontStyle: "italic",
    },
    itemRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    itemMain: { flex: 1, flexDirection: "column", gap: 4, alignItems: "flex-start" },
    itemName: { fontSize: 16, fontWeight: "500", color: colors.text },
    badge: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 4,
      alignSelf: "flex-start",
    },
    badgeText: { fontSize: 10, fontWeight: "bold", textTransform: "uppercase" },
    itemQty: { fontSize: 16, fontWeight: "bold", color: colors.textSecondary },
    separator: { height: 1, backgroundColor: colors.border },
    inputGroup: { marginBottom: 16 },
    inputLabel: { fontSize: 14, color: colors.textSecondary, marginBottom: 6 },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      backgroundColor: colors.inputBg,
      color: colors.text,
    },
    rowCenter: { flexDirection: "row", alignItems: "center" },
    prefix: {
      fontSize: 18,
      fontWeight: "bold",
      marginRight: 8,
      color: colors.text,
    },
    modalButtons: { flexDirection: "row", gap: 10, marginTop: 10 },
    cancelBtn: {
      flex: 1,
      padding: 12,
      alignItems: "center",
      borderRadius: 8,
      backgroundColor: colors.inputBg,
    },
    saveBtn: {
      flex: 1,
      padding: 12,
      alignItems: "center",
      borderRadius: 8,
      backgroundColor: colors.primary,
    },
    cancelText: { color: colors.textSecondary, fontWeight: "bold" },
    saveText: { color: colors.onPrimary, fontWeight: "bold" },
    supplyRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    ignoreRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 20 },
    ignoreText: { flex: 1, fontSize: 13, color: colors.text },
    typeSelector: { flexDirection: "row", gap: 8, marginBottom: 20 },
    typeChip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    typeChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    typeText: { fontSize: 12, color: colors.textSecondary },
    typeTextActive: { color: colors.onPrimary, fontWeight: "bold" },
    itemDesc: {
      textAlign: "center",
      marginBottom: 20,
      color: colors.textSecondary,
    },
    actionBtnPrimary: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.success,
      padding: 12,
      borderRadius: 8,
      marginBottom: 10,
      gap: 8,
    },
    actionBtnDestructive: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.error,
      padding: 12,
      borderRadius: 8,
      marginBottom: 10,
      gap: 8,
    },
    // Ink declarado por paleta: branco sobre success/error só funciona no modo
    // claro; no escuro o fill saturado recebe a tinta escura da paleta.
    actionBtnText: { color: colors.onSuccess, fontWeight: "bold" },
    actionBtnTextDestructive: { color: colors.onError, fontWeight: "bold" },
    loadContainer: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 8,
      backgroundColor: colors.surface,
      marginBottom: 8,
    },
    loadHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 6,
    },
    loadLabel: {
      fontSize: 12,
      fontWeight: "bold",
      color: colors.textSecondary,
      textTransform: "uppercase",
    },
    loadValue: { fontSize: 12, fontWeight: "bold", color: colors.text },
    loadNote: { fontSize: 11, color: colors.textSecondary, marginTop: 6 },
    itemIcon: {
      width: 40,
      height: 40,
      borderRadius: 8,
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      marginRight: 12,
    },
    itemImage: { width: "100%", height: "100%" },
    weightBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.inputBg,
      paddingHorizontal: 6,
      borderRadius: 4,
      gap: 2,
    },
    weightText: { fontSize: 10, color: colors.textSecondary },
    itemImagePreview: {
      width: 60,
      height: 60,
      borderRadius: 12,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: "center",
      alignItems: "center",
    },
    iconPlaceholder: {
      width: "100%",
      height: "100%",
      justifyContent: "center",
      alignItems: "center",
    },
  });

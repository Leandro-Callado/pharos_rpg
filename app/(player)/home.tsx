import { EditCharacterModal } from "@/components/modals/EditCharacterModal";
import { countSupply, describeLongRest, exhaustionLevelOf } from "@/utils/supplyRules";
import { FeatsModal } from "@/components/modals/FeatsModal";
import { activeFeats } from "@/utils/featRules";
import { CustomFeatModal } from "@/components/modals/CustomFeatModal";
import { GoldModal } from "@/components/modals/GoldModal";
import { ShortRestResultModal } from "@/components/modals/ShortRestResultModal";
import { SpecializationModal } from "@/components/modals/SpecializationModal";
import type { ShortRestSummary } from "@/utils/restRules";
import { AttributeGrid } from "@/components/rpg/AttributeGrid";
import { DeathSaveMonitor } from "@/components/rpg/DeathSaveMonitor";
import { ResourceControl } from "@/components/rpg/ResourceControl";
import { AvatarPortrait } from "@/components/ui/AvatarPortrait";
import { ScalePressable } from "@/components/ui/ScalePressable";
import { ThemeColors } from "@/constants/theme";
import { chipFor, RADIUS, SPACE, TYPE } from "@/constants/design-tokens";
import { useAlert } from "@/context/AlertContext";
import { useCharacter } from "@/context/CharacterContext";
import { useTheme } from "@/context/ThemeContext";
import { getClassHitDie } from "@/data/classData";
import { isRemoteHttpUrl, toPickerDataUri, validateAvatarUrl } from "@/utils/avatarImage";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import React, { useMemo, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function HomeScreen() {
  const router = useRouter();
  const {
    character,
    updateStat,
    updateImage,
    updateSilver,
    performShortRest,
    performLongRest,
    setExhaustionLevel,
    updateDeathSave,
  } = useCharacter();

  const { colors } = useTheme();
  const { showAlert } = useAlert();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [showOriginDetails, setShowOriginDetails] = useState(false);
  const [specModalVisible, setSpecModalVisible] = useState(false);
  const [featsModalVisible, setFeatsModalVisible] = useState(false);
  const [isMoneyModalVisible, setMoneyModalVisible] = useState(false);
  const [factionFeatModalVisible, setFactionFeatModalVisible] = useState(false);
  const [specialFeatModalVisible, setSpecialFeatModalVisible] = useState(false);

  // Estados da Imagem (Galeria + URL)
  const [isImageModalVisible, setImageModalVisible] = useState(false);
  const [tempImageUrl, setTempImageUrl] = useState("");

  const canSpecialize =
    (character.level || 1) >= 5 && !character.specialization;

  const openMoneyModal = () => setMoneyModalVisible(true);
  const [shortRestSummary, setShortRestSummary] = useState<ShortRestSummary | null>(null);

  const handleShortRest = () => {
    const hitDie = getClassHitDie(character.class);
    const level = Math.max(1, character.level || 1);
    showAlert(
      "Descanso Curto",
      `Deseja descansar por 1 hora? Você rolará ${level}×d${hitDie} com Vantagem + CON para Vida e 2d4 + CON para Foco.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Confirmar",
          onPress: () => {
            const summary = performShortRest();
            setShortRestSummary(summary);
          },
        },
      ],
    );
  };

  const exhaustion = exhaustionLevelOf(character);

  const sleep = () => {
    const summary = performLongRest();
    showAlert(
      summary.rested ? "Descanso concluído" : "Descanso sem benefícios",
      describeLongRest(summary),
    );
  };

  const confirmLongRest = () => {
    const rations = countSupply(character.backpack, "ration");
    const water = countSupply(character.backpack, "water");
    showAlert(
      "Descanso Longo",
      `Dormir consome 1 ração e 1 carga de água (mais o definido para o pet). Com elas, recupera TODA a Vida e o Foco${exhaustion > 0 ? " e reduz 1 nível de Exaustão" : ""}. Sem elas, o descanso não traz benefícios.\n\nNa mochila: ${rations} de ração, ${water} de água.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Dormir", onPress: sleep },
      ],
    );
  };

  // Livro de Regras: só um Descanso Longo a cada 24 horas. O app não tem
  // relógio do jogo, então a mesa confirma que o tempo passou.
  const handleLongRest = () => {
    if (!character.lastLongRestAt) {
      confirmLongRest();
      return;
    }
    showAlert(
      "Já se passaram 24 horas?",
      "Só é possível se beneficiar de um Descanso Longo a cada 24 horas no jogo. Desde o último, já se passou esse tempo?",
      [
        { text: "Ainda não", style: "cancel" },
        { text: "Sim, passaram", onPress: confirmLongRest },
      ],
    );
  };

  const handlePickImageFromGallery = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      showAlert(
        "Permissão necessária",
        "É necessário permitir o acesso à galeria para escolher a foto do personagem.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const imageUri = toPickerDataUri(result.assets[0]);
      if (imageUri) {
        updateImage(imageUri);
        setImageModalVisible(false);
      }
    }
  };

  const handleSaveImage = () => {
    const validated = validateAvatarUrl(tempImageUrl);
    if (validated === null) {
      showAlert(
        "URL Inválida",
        "O link da imagem precisa começar com http ou https.",
      );
      return;
    }
    updateImage(validated);
    setImageModalVisible(false);
  };

  const handleRemoveImage = () => {
    updateImage("");
    setTempImageUrl("");
    setImageModalVisible(false);
  };

  const handleOfflineDeathSave = (manualRoll?: number) => {
    let d20: number;

    if (manualRoll !== undefined) {
      if (isNaN(manualRoll) || manualRoll < 1 || manualRoll > 20) {
        showAlert("Valor Inválido", "Insira um valor entre 1 e 20.");
        return;
      }
      d20 = manualRoll;
    } else {
      d20 = Math.floor(Math.random() * 20) + 1;
    }

    const currentSuccesses = character.deathSaves.successes;
    const currentFailures = character.deathSaves.failures;

    let newSuccesses = currentSuccesses;
    let newFailures = currentFailures;
    let hpUpdate = 0;
    let died = false;
    let resultText = "";

    if (d20 === 20) {
      hpUpdate = 1;
      newSuccesses = 0;
      newFailures = 0;
      resultText = "20 NATURAL! Você renasce com 1 PV!";
    } else if (d20 === 1) {
      newFailures += 2;
      resultText = "FALHA CRÍTICA! (2 Falhas)";
    } else if (d20 >= 10) {
      newSuccesses += 1;
      resultText = "SUCESSO.";
    } else {
      newFailures += 1;
      resultText = "FALHA.";
    }

    if (newSuccesses >= 3 && hpUpdate === 0) {
      newSuccesses = 0;
      newFailures = 0;
      hpUpdate = 1;
      resultText += "\n\nESTABILIZOU! (Você acorda com 1 PV)";
    } else if (newFailures >= 3) {
      died = true;
      resultText += "\n\nSEU PERSONAGEM MORREU.";
    }

    // Aplica no Contexto
    if (hpUpdate > 0) {
      updateStat("hp", hpUpdate - character.stats.hp.current); // Ajusta para ficar com 1
      updateDeathSave("success", 0);
      updateDeathSave("failure", 0);
    } else {
      updateDeathSave("success", Math.min(3, newSuccesses));
      updateDeathSave("failure", Math.min(3, newFailures));
    }

    // Se estiver usando o controle de turnActions local, marca a padrão como gasta (opcional)
    showAlert(
      hpUpdate > 0 ? "Salvo!" : died ? "Morte" : "Teste de Morte",
      `Rolagem: ${d20}\n${resultText}`,
    );

    // No offline você pode querer terminar o turno automaticamente, ou apenas deixar o jogador clicar no botão
    // endTurn();
  };

  return (
    <View style={styles.mainContainer}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {/* --- HEADER --- */}
        <View style={styles.topBar}>
          <View>
            <Text style={styles.screenTitle}>Ficha</Text>
            <Text style={styles.screenSubtitle}>{character.name}</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Editar ficha do personagem"
            onPress={() => setEditModalVisible(true)}
            style={styles.editHeaderBtn}
          >
            <Ionicons name="create-outline" size={18} color={colors.primary} />
            <Text style={styles.editHeaderText}>Editar</Text>
          </TouchableOpacity>
        </View>

        {/* --- AVATAR E INFO --- */}
        <View style={styles.headerContainer}>
          <ScalePressable
            haptic="light"
            onPress={() => {
              setTempImageUrl(isRemoteHttpUrl(character.image) ? character.image || "" : "");
              setImageModalVisible(true);
            }}
            style={styles.avatarContainer}
          >
            {character.image ? (
              <AvatarPortrait imageUrl={character.image} size={80} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="camera" size={32} color={colors.iconDefault} />
                <Text style={styles.avatarText}>Foto</Text>
              </View>
            )}
            <View style={styles.editBadge}>
              <Ionicons name="camera" size={12} color={colors.onPrimary} />
            </View>
          </ScalePressable>

          <View style={styles.headerText}>
            <Text style={styles.charName}>{character.name}</Text>
            <Text style={styles.subtext}>
              {character.class || "Sem Classe"} •{" "}
              {character.ancestry?.name || "Sem Origem"}
            </Text>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>Nível {character.level}</Text>
            </View>
            {exhaustion > 0 && (
              <View style={styles.exhaustedBadge}>
                <Text style={styles.exhaustedText}>Exaustão {exhaustion}</Text>
              </View>
            )}
          </View>
        </View>

        {/* --- ATALHOS RÁPIDOS DE FICHA --- */}
        <View style={styles.shortcutRow}>
          <ScalePressable
            haptic="light"
            style={styles.shortcutCard}
            onPress={() => router.push("/(player)/biography")}
          >
            <Ionicons name="school-outline" size={20} color={colors.primary} />
            <Text style={styles.shortcutLabel}>Perícias & Bio</Text>
          </ScalePressable>
          <ScalePressable
            haptic="light"
            style={styles.shortcutCard}
            onPress={() => router.push("/(player)/grimoire")}
          >
            <Ionicons name="book-outline" size={20} color={colors.primary} />
            <Text style={styles.shortcutLabel}>Grimório</Text>
          </ScalePressable>
          <ScalePressable
            haptic="light"
            style={styles.shortcutCard}
            onPress={() => router.push("/(player)/dices")}
          >
            <Ionicons name="dice-outline" size={20} color={colors.primary} />
            <Text style={styles.shortcutLabel}>Dados</Text>
          </ScalePressable>
        </View>

        {/* --- RECURSOS (HP/FOCO) --- */}
        <ResourceControl
          label="Vida"
          current={character.stats.hp.current}
          max={character.stats.hp.max}
          color={colors.hp}
          onIncrement={() => updateStat("hp", 1)}
          onDecrement={() => updateStat("hp", -1)}
        />

        <ResourceControl
          label="Foco"
          current={character.stats.focus.current}
          max={character.stats.focus.max}
          color={colors.focus}
          onIncrement={() => updateStat("focus", 1)}
          onDecrement={() => updateStat("focus", -1)}
        />

        {character.stats.hp.current <= 0 && (
          <DeathSaveMonitor
            successes={character.deathSaves.successes}
            failures={character.deathSaves.failures}
            onUpdateSave={(type, val) => {
              updateDeathSave(type, val);
            }}
            onRoll={handleOfflineDeathSave}
            onEndTurn={() => null}
          />
        )}

        <View style={styles.divider} />

        {/* --- ATRIBUTOS NA PRIMEIRA DOBRA --- */}
        <AttributeGrid attributes={character.attributes} />

        <View style={styles.divider} />

        {/* --- CARTEIRA E COMPANHEIRO --- */}
        <View style={styles.walletContainer}>
          <View style={styles.walletHeader}>
            <View style={styles.walletLabelBox}>
              <Ionicons name="cash-outline" size={20} color={colors.gold} />
              <Text style={styles.walletLabel}>Pratas</Text>
            </View>
            <ScalePressable haptic="light" onPress={openMoneyModal}>
              <Text style={styles.walletValue}>{character.silver || 0}</Text>
            </ScalePressable>
          </View>
        </View>

        <ScalePressable
          haptic="light"
          style={styles.petShortcutCard}
          onPress={() => router.push("/(player)/pet")}
        >
          <View style={styles.petShortcutLeft}>
            <Ionicons name="paw-outline" size={22} color={colors.primary} />
            <View>
              <Text style={styles.btnTitle}>
                {character.pet ? character.pet.name : "Companheiro"}
              </Text>
              <Text style={styles.btnSub}>
                {character.pet
                  ? `Companheiro • ${character.pet.species}`
                  : "Toque para adicionar um companheiro"}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </ScalePressable>

        <View style={styles.divider} />

        {/* SEÇÃO DE PROGRESSÃO */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Progressão</Text>

          <ScalePressable
            haptic="light"
            style={[
              styles.progressionBtn,
              !canSpecialize && character.specialization && styles.btnCompleted,
              !canSpecialize && !character.specialization && styles.btnLocked,
            ]}
            onPress={() => setSpecModalVisible(true)}
            disabled={!canSpecialize && !character.specialization}
          >
            <View>
              <Text style={styles.btnTitle}>Especialização</Text>
              <Text style={[styles.btnSub, !canSpecialize && { color: colors.text }]}>
                {character.specialization
                  ? character.specialization.name
                  : canSpecialize
                    ? "Toque para escolher"
                    : "Bloqueado (Nível 5)"}
              </Text>
            </View>
            <Ionicons
              name={
                character.specialization
                  ? "checkmark-circle"
                  : !canSpecialize
                    ? "lock-closed"
                    : "arrow-forward"
              }
              size={24}
              color={
                !canSpecialize && !character.specialization
                  ? colors.textSecondary
                  : colors.text
              }
            />
          </ScalePressable>

          <ScalePressable
            haptic="light"
            style={styles.progressionBtn}
            onPress={() => setFeatsModalVisible(true)}
          >
            <View>
              <Text style={styles.btnTitle}>Façanhas</Text>
              <Text style={styles.btnSub}>
                {activeFeats(character).length} ativas · {character.feats?.length || 0} escolhidas
              </Text>
            </View>
            <Ionicons name="trophy-outline" size={24} color={colors.text} />
          </ScalePressable>

          <ScalePressable
            haptic="light"
            style={styles.progressionBtn}
            onPress={() => setFactionFeatModalVisible(true)}
          >
            <View>
              <Text style={styles.btnTitle}>Façanha Faccional</Text>
              <Text style={styles.btnSub}>
                {character.factionFeat
                  ? character.factionFeat.name
                  : "Toque para definir"}
              </Text>
            </View>
            <Ionicons name="flag-outline" size={24} color={colors.text} />
          </ScalePressable>

          <ScalePressable
            haptic="light"
            style={styles.progressionBtn}
            onPress={() => setSpecialFeatModalVisible(true)}
          >
            <View>
              <Text style={styles.btnTitle}>Façanha Especial</Text>
              <Text style={styles.btnSub}>
                {character.specialFeat
                  ? character.specialFeat.name
                  : "Toque para definir"}
              </Text>
            </View>
            <Ionicons name="star-outline" size={24} color={colors.text} />
          </ScalePressable>
        </View>

        <View style={styles.divider} />

        {/* --- ANCESTRALIDADE & ORIGEM --- */}
        <ScalePressable
          haptic="light"
          pressScale={0.98}
          style={styles.originCard}
          onPress={() => {
            if (!character.ancestry || !character.culturalOrigin) {
              setEditModalVisible(true);
            } else {
              setShowOriginDetails(!showOriginDetails);
            }
          }}
          onLongPress={() => setEditModalVisible(true)}
        >
          <View style={styles.originHeader}>
            <View>
              <Text style={styles.originLabel}>Ancestralidade & Origem</Text>
              {character.ancestry && character.culturalOrigin ? (
                <Text style={styles.originValue}>
                  {character.ancestry.name} • {character.culturalOrigin.name}
                </Text>
              ) : (
                <Text
                  style={[
                    styles.originValue,
                    { color: colors.textSecondary, fontStyle: "italic" },
                  ]}
                >
                  Toque para definir sua origem
                </Text>
              )}
            </View>
            <Ionicons
              name={
                !character.ancestry
                  ? "create-outline"
                  : showOriginDetails
                    ? "chevron-up"
                    : "chevron-down"
              }
              size={20}
              color={
                !character.ancestry ? colors.primary : colors.textSecondary
              }
            />
          </View>

          {showOriginDetails &&
            character.ancestry &&
            character.culturalOrigin && (
              <View style={styles.originBody}>
                <View style={styles.traitRow}>
                  <Text style={styles.traitName}>
                    Trait: {character.ancestry.traitName}
                  </Text>
                  <Text style={styles.traitDesc}>
                    {character.ancestry.traitDescription}
                  </Text>
                </View>
                <View style={styles.traitRow}>
                  <Text style={styles.traitName}>
                    Cultura: {character.culturalOrigin.culturalTrait}
                  </Text>
                </View>
                <View style={styles.infoBlock}>
                  <Ionicons
                    name="gift-outline"
                    size={14}
                    color={colors.textSecondary}
                    style={{ marginTop: 2 }}
                  />
                  <Text style={styles.infoText}>
                    <Text style={{ fontWeight: "bold" }}>Herança: </Text>
                    {character.culturalOrigin.heritage}
                  </Text>
                </View>
                <View style={styles.infoBlock}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={14}
                    color={colors.textSecondary}
                    style={{ marginTop: 2 }}
                  />
                  <Text style={styles.infoText}>
                    <Text style={{ fontWeight: "bold" }}>Línguas: </Text>
                    {character.culturalOrigin.languages.join(", ")}
                  </Text>
                </View>
              </View>
            )}
        </ScalePressable>

        {/* --- DESCANSO --- */}
        <Text style={styles.sectionLabel}>Recuperação</Text>
        <View style={styles.restContainer}>
          <ScalePressable
            haptic="light"
            style={styles.restButtonShort}
            onPress={handleShortRest}
          >
            <View style={styles.iconCircleShort}>
              <Ionicons name="cafe" size={20} color={colors.warning} />
            </View>
            <View>
              <Text style={styles.restTitle}>Descanso Curto</Text>
              <Text style={styles.restDesc}>
                {Math.max(1, character.level || 1)}d{getClassHitDie(character.class)} PV + 2d4 Foco
              </Text>
            </View>
          </ScalePressable>

          <ScalePressable
            haptic="medium"
            style={styles.restButtonLong}
            onPress={handleLongRest}
          >
            <View style={styles.iconCircleLong}>
              <Ionicons name="moon" size={20} color={colors.secondary} />
            </View>
            <View>
              <Text style={styles.restTitle}>Descanso Longo</Text>
              <Text style={styles.restDesc}>1 ração + 1 água</Text>
            </View>
          </ScalePressable>
        </View>

        <View style={styles.exhaustionRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.restTitle}>Níveis de Exaustão</Text>
            <Text style={styles.restDesc}>
              Cada Descanso Longo com ração e água reduz 1 nível.
            </Text>
          </View>
          <ScalePressable
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel="Reduzir Exaustão"
            disabled={exhaustion === 0}
            style={styles.exhaustionStep}
            onPress={() => setExhaustionLevel("character", exhaustion - 1)}
          >
            <Ionicons name="remove" size={18} color={exhaustion === 0 ? colors.textSecondary : colors.text} />
          </ScalePressable>
          <Text style={styles.exhaustionValue} accessibilityLabel={`Exaustão nível ${exhaustion}`}>
            {exhaustion}
          </Text>
          <ScalePressable
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel="Aumentar Exaustão"
            style={styles.exhaustionStep}
            onPress={() => setExhaustionLevel("character", exhaustion + 1)}
          >
            <Ionicons name="add" size={18} color={colors.text} />
          </ScalePressable>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* --- MODAIS COMPARTILHADOS --- */}
      <GoldModal
        visible={isMoneyModalVisible}
        onClose={() => setMoneyModalVisible(false)}
        currentSilver={character.silver || 0}
        onSave={(newVal) => updateSilver(newVal)}
      />

      <EditCharacterModal
        visible={isEditModalVisible}
        onClose={() => setEditModalVisible(false)}
      />

      <SpecializationModal
        visible={specModalVisible}
        onClose={() => setSpecModalVisible(false)}
      />

      <ShortRestResultModal
        visible={!!shortRestSummary}
        summary={shortRestSummary}
        onClose={() => setShortRestSummary(null)}
      />

      <FeatsModal
        visible={featsModalVisible}
        onClose={() => setFeatsModalVisible(false)}
      />

      <CustomFeatModal
        visible={factionFeatModalVisible}
        onClose={() => setFactionFeatModalVisible(false)}
        type="faction"
      />

      <CustomFeatModal
        visible={specialFeatModalVisible}
        onClose={() => setSpecialFeatModalVisible(false)}
        type="special"
      />

      {/* --- MODAL DA IMAGEM (GALERIA + URL) --- */}
      <Modal
        visible={isImageModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setImageModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.smallModal}>
            <Text style={styles.smallModalTitle}>Foto do Personagem</Text>

            <TouchableOpacity
              style={styles.galleryBtn}
              onPress={handlePickImageFromGallery}
            >
              <Ionicons name="images" size={18} color={colors.onPrimary} />
              <Text style={styles.saveText}>Escolher da Galeria</Text>
            </TouchableOpacity>

            <Text
              style={[styles.label, { textAlign: "center", marginBottom: 8 }]}
            >
              Ou cole o link direto da imagem:
            </Text>

            <View style={styles.inputWrapper}>
              <Ionicons
                name="link"
                size={20}
                color={colors.textSecondary}
                style={{ marginRight: 8 }}
              />
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, borderWidth: 0, paddingHorizontal: 0 },
                ]}
                value={tempImageUrl}
                onChangeText={setTempImageUrl}
                placeholder="https://exemplo.com/foto.jpg"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setImageModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveImage}
              >
                <Text style={styles.saveText}>Salvar URL</Text>
              </TouchableOpacity>
            </View>

            {Boolean(character.image) && (
              <TouchableOpacity
                style={styles.removePhotoBtn}
                onPress={handleRemoveImage}
              >
                <Text style={styles.removePhotoText}>Remover foto</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

// --- GERADOR DE ESTILOS DINÂMICO (LIMPO E OTIMIZADO) ---
const getStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    mainContainer: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    content: { padding: 16 },

    // Top Bar
    topBar: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16,
    },
    screenTitle: { fontSize: 28, fontWeight: "bold", color: colors.text },
    screenSubtitle: { fontSize: TYPE.label, color: colors.textSecondary, marginTop: 2 },
    editHeaderBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.xs,
      backgroundColor: colors.chipFill,
      borderWidth: 1,
      borderColor: colors.chipBorder,
      borderRadius: RADIUS.pill,
      paddingHorizontal: SPACE.md,
      paddingVertical: 6,
    },
    editHeaderText: { fontSize: TYPE.label, fontWeight: "700", color: colors.chipText },
    iconBtn: { padding: 8 },
    shortcutRow: {
      flexDirection: "row",
      gap: SPACE.sm,
      marginBottom: SPACE.lg,
    },
    shortcutCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      paddingVertical: SPACE.md,
      paddingHorizontal: SPACE.sm,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    shortcutLabel: {
      fontSize: TYPE.label,
      fontWeight: "600",
      color: colors.text,
      textAlign: "center",
    },
    petShortcutCard: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      padding: SPACE.md,
      marginTop: SPACE.sm,
    },
    petShortcutLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.md,
      flex: 1,
    },

    // Header e Avatar
    headerContainer: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 20,
      gap: 16,
    },
    avatarContainer: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: colors.surface,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2,
      borderColor: colors.border,
    },
    avatarImage: { width: "100%", height: "100%", borderRadius: 40 },
    avatarPlaceholder: { alignItems: "center", justifyContent: "center" },
    avatarText: { fontSize: 10, color: colors.textSecondary, marginTop: 2 },
    editBadge: {
      position: "absolute",
      bottom: 0,
      right: 0,
      backgroundColor: colors.primary,
      width: 24,
      height: 24,
      borderRadius: 12,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2,
      borderColor: colors.surface,
    },
    headerText: { flex: 1 },
    charName: { fontSize: 24, fontWeight: "bold", color: colors.text },
    subtext: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
    levelBadge: {
      marginTop: 6,
      backgroundColor: colors.text,
      alignSelf: "flex-start",
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 4,
    },
    exhaustedBadge: {
      ...chipFor(colors, "warning"),
      marginTop: 6,
      alignSelf: "flex-start",
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 4,
    },
    exhaustedText: {
      color: chipFor(colors, "warning").color,
      fontSize: 10,
      fontWeight: "bold",
      textTransform: "uppercase",
    },
    levelText: {
      color: colors.background,
      fontSize: 10,
      fontWeight: "bold",
      textTransform: "uppercase",
    },

    // Globais
    divider: { height: 1, backgroundColor: colors.border, marginVertical: 16 },
    section: {},
    sectionTitle: {
      fontSize: 16,
      fontWeight: "bold",
      marginBottom: 12,
      color: colors.textSecondary,
      textTransform: "uppercase",
    },
    sectionLabel: {
      fontSize: 14,
      fontWeight: "bold",
      color: colors.textSecondary,
      marginBottom: 10,
      textTransform: "uppercase",
      letterSpacing: 1,
    },

    // Carteira
    walletContainer: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.gold,
    },
    walletHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    walletLabelBox: { flexDirection: "row", alignItems: "center", gap: 8 },
    walletLabel: {
      fontSize: 16,
      fontWeight: "bold",
      // gold é 3,26:1 sobre a surface em A claro: como texto só funciona
      // quando o chip resolve o ink. Aqui o filete continua sendo o ouro.
      color: chipFor(colors, "gold").color,
      textTransform: "uppercase",
    },
    walletValue: { fontSize: 28, fontWeight: "bold", color: colors.text },

    // Progressão
    progressionBtn: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      backgroundColor: colors.surface,
      padding: 16,
      borderRadius: 12,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    btnCompleted: {
      backgroundColor: colors.inputBg,
      borderColor: colors.success,
      borderWidth: 1,
      borderStyle: "solid",
    },
    btnLocked: {
      backgroundColor: colors.inputBg,
      borderColor: colors.border,
      borderWidth: 1,
      borderStyle: "solid",
    },
    btnTitle: { fontSize: 16, fontWeight: "bold", color: colors.text },
    btnSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },

    // Origin Card
    originCard: {
      backgroundColor: colors.surface,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      marginBottom: 16,
    },
    originHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    originLabel: {
      fontSize: 10,
      textTransform: "uppercase",
      color: colors.textSecondary,
      fontWeight: "bold",
    },
    originValue: { fontSize: 16, fontWeight: "bold", color: colors.text },
    originBody: {
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    traitRow: { marginBottom: 8 },
    traitName: { fontSize: 14, fontWeight: "bold", color: colors.text },
    traitDesc: { fontSize: 13, color: colors.textSecondary },
    infoBlock: { flexDirection: "row", gap: 6, marginBottom: 4 },
    infoText: { fontSize: 13, color: colors.textSecondary, flex: 1 },

    // Descanso
    restContainer: { flexDirection: "row", gap: 12 },
    exhaustionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginTop: 12,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    exhaustionStep: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    exhaustionValue: {
      minWidth: 20,
      textAlign: "center",
      fontSize: 18,
      fontWeight: "bold",
      color: colors.text,
    },
    restButtonShort: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.chipFill,
      borderStyle: "solid",
      borderWidth: 1,
      borderColor: colors.warning,
      padding: 12,
      borderRadius: 12,
    },
    restButtonLong: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.chipFill,
      borderStyle: "solid",
      borderWidth: 1,
      borderColor: colors.primary,
      padding: 12,
      borderRadius: 12,
    },
    iconCircleShort: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderStyle: "solid",
      borderWidth: 1,
      borderColor: colors.warning,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 10,
    },
    iconCircleLong: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderStyle: "solid",
      borderWidth: 1,
      borderColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 10,
    },
    restTitle: { fontSize: 14, fontWeight: "bold", color: colors.text },
    restDesc: { fontSize: 10, color: colors.textSecondary, marginTop: 2 },

    // Modais (Inputs URL, etc)
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    smallModal: {
      backgroundColor: colors.surface,
      width: "80%",
      borderRadius: 12,
      padding: 20,
      elevation: 5,
    },
    smallModalTitle: {
      fontSize: 18,
      fontWeight: "bold",
      marginBottom: 16,
      textAlign: "center",
      color: colors.text,
    },
    inputWrapper: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.inputBg,
      borderRadius: 8,
      paddingHorizontal: 12,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    label: { fontSize: 14, color: colors.textSecondary, marginBottom: 6 },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      backgroundColor: colors.inputBg,
      color: colors.text,
    },
    modalButtons: { flexDirection: "row", gap: 10 },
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
    galleryBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      padding: 12,
      borderRadius: 8,
      backgroundColor: colors.primary,
      marginBottom: 14,
    },
    removePhotoBtn: {
      marginTop: 12,
      alignItems: "center",
      paddingVertical: 6,
    },
    removePhotoText: { color: colors.error, fontSize: 13, fontWeight: "600" },
    cancelText: { color: colors.textSecondary, fontWeight: "bold" },
    saveText: { color: colors.onPrimary, fontWeight: "bold" },
  });

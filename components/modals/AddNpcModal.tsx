import { useTheme } from "@/context/ThemeContext";
import { chipWith } from "@/constants/design-tokens";
import { SPECIALIZATIONS } from "@/data/specializationsData";
import { CLASS_DATA } from "@/data/classData";
import { ANCESTRIES } from "@/data/origins";
import {
  ActionType,
  ALL_CLASSES,
  Attribute,
  AttributeName,
  CharacterClass,
  NpcTemplate,
  NpcPhase,
  Skill,
  Spell,
  Stance,
} from "@/types/rpg";
import { formatModString } from "@/utils/stringUtils";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useMemo, useState } from "react";
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SpellSelectorModal } from "./SpellSelectorModal";

const CUSTOM_CLASSES = ["Monstro", "Outros"];

interface AddNpcModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (data: Partial<NpcTemplate>) => void;
  initialData?: NpcTemplate | null;
  phaseMode?: boolean;
}

export const AddNpcModal = ({
  visible,
  onClose,
  onSave,
  initialData,
  phaseMode = false,
}: AddNpcModalProps) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const [image, setImage] = useState("");
  const [phases, setPhases] = useState<NpcPhase[]>([]);
  const [editingPhase, setEditingPhase] = useState<number | null>(null);
  const [phaseDraft, setPhaseDraft] = useState<NpcTemplate | null>(null);

  // --- ESTADOS DO FORMULÁRIO (Copiados do NpcScreen) ---
  const [formTab, setFormTab] = useState<"general" | "details">("general");
  const [name, setName] = useState("");
  const [specializationId, setSpecializationId] = useState<string>(initialData?.specialization?.id || "");
  const [npcClass, setNpcClass] = useState<CharacterClass | string>();
  const [level, setLevel] = useState("1");
  const [subline, setSubline] = useState("");
  const [hp, setHp] = useState("");
  const [hpFormula, setHpFormula] = useState("");
  const [ac, setAc] = useState("");
  const [acDetail, setAcDetail] = useState("");
  const [speed, setSpeed] = useState("");
  const [init, setInit] = useState("");
  const [focus, setFocus] = useState("");
  const [legendaryActionsMax, setLegendaryActionsMax] = useState("");
  const [attrs, setAttrs] = useState<Record<AttributeName, Attribute>>({
    Força: { name: "Força", value: 10, modifier: 0 },
    Destreza: { name: "Destreza", value: 10, modifier: 0 },
    Constituição: { name: "Constituição", value: 10, modifier: 0 },
    Inteligência: { name: "Inteligência", value: 10, modifier: 0 },
    Sabedoria: { name: "Sabedoria", value: 10, modifier: 0 },
    Carisma: { name: "Carisma", value: 10, modifier: 0 },
  });
  const [ancestry, setAncestry] = useState("");

  // Detalhes Texto
  const [equip, setEquip] = useState("");
  const [actions, setActions] = useState("");

  // --- LOGICA DE LISTAS DINÂMICAS (STANCES & SKILLS) ---
  const [npcStances, setNpcStances] = useState<Stance[]>([]);
  const [npcSkills, setNpcSkills] = useState<Skill[]>([]);
  const ATTRIBUTE_ORDER: AttributeName[] = [
    "Força",
    "Destreza",
    "Constituição",
    "Inteligência",
    "Sabedoria",
    "Carisma",
  ];

  const [npcSpells, setNpcSpells] = useState<Spell[]>([]);

  const [spellModalVisible, setSpellModalVisible] = useState(false);
  // --- ESTADOS: ARMAS DO NPC ---
  const [meleeName, setMeleeName] = useState("");
  const [meleeDamage, setMeleeDamage] = useState("");
  const [meleeAttr, setMeleeAttr] = useState("Força"); // Novo
  const [meleeBonus, setMeleeBonus] = useState("0"); // Novo
  const [meleeRange, setMeleeRange] = useState("1.5m"); // Novo

  const [rangedName, setRangedName] = useState("");
  const [rangedDamage, setRangedDamage] = useState("");
  const [rangedAttr, setRangedAttr] = useState("Destreza"); // Novo
  const [rangedBonus, setRangedBonus] = useState("0"); // Novo
  const [rangedRange, setRangedRange] = useState("9m"); // Novo

  useEffect(() => {
    // Só executa se o modal estiver visível
    if (visible) {
      setPhases(initialData?.phases ?? []);
      setEditingPhase(null);
      if (initialData) {
        // --- MODO EDIÇÃO ---
        setImage(initialData.image || "");

        setName(initialData.name || "");

        // CORREÇÃO DO NÍVEL: Garante que vira string e tem valor padrão
        setLevel(String(initialData.level || "1"));

        // CORREÇÃO DE CLASSE/ANCESTRALIDADE: Garante string vazia se for null
        setNpcClass((initialData.class as CharacterClass) || "");
        setSpecializationId(initialData.specialization?.id || "");
        setAncestry(initialData.ancestry || "");

        // Outros campos com proteção contra null/undefined
        setHp(String(initialData.maxHp || "10"));
        // setHpFormula(initialData.hpFormula || "");
        setAc(String(initialData.armorClass ?? 10));
        setAcDetail(initialData.acDetail || "");
        setSpeed(initialData.speed || "9m");
        setInit(String(initialData.initiativeBonus || "0"));
        setFocus(String(initialData.maxFocus || "0"));
        setLegendaryActionsMax(String(initialData.legendaryActionsMax || "0"));

        // Atributos: Se não existir, usa o padrão 10
        setAttrs(
          initialData.attributes || {
            Força: { name: "Força", value: 10, modifier: 0 },
            Destreza: { name: "Destreza", value: 10, modifier: 0 },
            Constituição: { name: "Constituição", value: 10, modifier: 0 },
            Inteligência: { name: "Inteligência", value: 10, modifier: 0 },
            Sabedoria: { name: "Sabedoria", value: 10, modifier: 0 },
            Carisma: { name: "Carisma", value: 10, modifier: 0 },
          },
        );

        setEquip(initialData.equipment || "");
        setActions(initialData.actions || "");

        // Mantém as listas existentes do NPC
        setNpcStances(initialData.stances || []);
        setNpcSkills(initialData.skills || []);

        setNpcSpells(initialData.spells || []);

        setMeleeName(initialData.weapons?.melee?.name || "");
        setMeleeDamage(initialData.weapons?.melee?.damage || "1d4");
        setMeleeAttr(initialData.weapons?.melee?.attribute || "Força");
        setMeleeBonus(String(initialData.weapons?.melee?.attackBonus || "0"));
        setMeleeRange(initialData.weapons?.melee?.range || "1.5m");

        setRangedName(initialData.weapons?.ranged?.name || "");
        setRangedDamage(initialData.weapons?.ranged?.damage || "1d4");
        setRangedAttr(initialData.weapons?.ranged?.attribute || "Destreza");
        setRangedBonus(String(initialData.weapons?.ranged?.attackBonus || "0"));
        setRangedRange(initialData.weapons?.ranged?.range || "9m");
      } else {
        // --- MODO CRIAÇÃO (RESET) ---
        setImage("");
        setName("");
        setLevel("1");
        setNpcClass(undefined);
        setSpecializationId("");
        setAncestry("");
        setSubline("");
        setHp("");
        setHpFormula("");
        setAc("");
        setAcDetail("");
        setSpeed("9m");
        setInit("");
        setFocus("");
        setLegendaryActionsMax("0");
        setAttrs({
          Força: { name: "Força", value: 10, modifier: 0 },
          Destreza: { name: "Destreza", value: 10, modifier: 0 },
          Constituição: { name: "Constituição", value: 10, modifier: 0 },
          Inteligência: { name: "Inteligência", value: 10, modifier: 0 },
          Sabedoria: { name: "Sabedoria", value: 10, modifier: 0 },
          Carisma: { name: "Carisma", value: 10, modifier: 0 },
        });
        setEquip("");
        setActions("");
        setNpcStances([]);
        setNpcSkills([]);
        setFormTab("general");
        setNpcSpells([]);
        setMeleeName("");
        setMeleeDamage("1d4");
        setMeleeAttr("Força");
        setMeleeBonus(String("0"));
        setMeleeRange("1.5m");

        setRangedName("");
        setRangedDamage("1d4");
        setRangedAttr("Destreza");
        setRangedBonus(String("0"));
        setRangedRange("9m");
      }
    }
  }, [visible, initialData]);

  // useEffect(() => {
  //   // Só roda se NÃO estiver editando (para não sobrescrever dados salvos)
  //   if (!initialData && npcClass) {
  //     // A. Se for Customizado (Monstro/Outros), LIMPA as listas automáticas
  //     if (CUSTOM_CLASSES.includes(npcClass)) {
  //       setNpcSkills([]);
  //       setNpcStances([]);
  //       return; // PARE AQUI! Não busque no CLASS_DATA
  //     }

  //     // B. Se for Classe Padrão, carrega do arquivo
  //     if (CLASS_DATA[npcClass as CharacterClass]) {
  //       const data = CLASS_DATA[npcClass as CharacterClass];
  //       const numericLevel = parseInt(level) || 1;

  //       const autoSkills = data.skills.filter(
  //         (s) => (s.level || 1) <= numericLevel,
  //       );
  //       const autoStances = data.stances;

  //       setNpcSkills(autoSkills);
  //       setNpcStances(autoStances);
  //     }
  //   }
  // }, [npcClass, level, initialData]);

  // NOVA FUNÇÃO: Lida com a troca de classe de forma manual e segura
  // NOVA FUNÇÃO: Lida com a troca de classe de forma manual e segura
  const handleClassChange = (cls: string) => {
    setNpcClass(cls);
    setSpecializationId((current) => {
      const currentSpec = current ? SPECIALIZATIONS[current] : undefined;
      return currentSpec?.classRequired === cls ? current : "";
    });

    // Só altera as listas automáticas se NÃO for uma edição
    // (Em edições, assumimos que o Mestre já customizou o que queria)
    if (!initialData || phaseMode) {
      if (CUSTOM_CLASSES.includes(cls)) {
        // Se mudou para Monstro/Outro, REMOVE as skills que vieram de
        // classes padrão (que não têm o prefixo "custom_"), mas MANTÉM as customizadas.
        setNpcSkills((prev) =>
          prev.filter((skill) => skill.id.startsWith("custom_")),
        );
        setNpcStances([]);
        return;
      }

      // Se escolheu uma classe padrão, carrega as habilidades dela
      if (CLASS_DATA[cls as CharacterClass]) {
        const data = CLASS_DATA[cls as CharacterClass];
        const numericLevel = parseInt(level) || 1;

        const autoSkills = data.skills.filter(
          (s) => (s.level || 1) <= numericLevel,
        );
        const autoStances = data.stances;

        // COMBINA as habilidades da nova classe com as customizadas (caso ele já tenha criado alguma)
        setNpcSkills((prev) => {
          const customSkills = prev.filter((skill) =>
            skill.id.startsWith("custom_"),
          );
          return [...autoSkills, ...customSkills];
        });

        setNpcStances(autoStances);
      }
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.3,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Img = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setImage(base64Img);
    }
  };

  const selectedSpecialization = () => {
    const spec = specializationId ? SPECIALIZATIONS[specializationId] : undefined;
    return spec?.classRequired === npcClass ? spec : null;
  };

  const buildTemplate = () => {
    return {
      id: initialData?.id,
      name,
      image,
      subline,
      maxHp: Math.max(1, parseInt(hp) || 10),
      level: parseInt(level) || 1,
      //   hpFormula,
      class: npcClass,
      specialization: selectedSpecialization(),
      ancestry: ancestry,
      armorClass: Number.isNaN(parseInt(ac)) ? 10 : Math.max(0, parseInt(ac)),
      acDetail,
      speed: speed || "9m",
      initiativeBonus: parseInt(init) || 0,
      maxFocus: parseInt(focus) || 0,
      legendaryActionsMax: Math.max(0, parseInt(legendaryActionsMax) || 0),
      entryKind: initialData?.entryKind,
      region: initialData?.region,
      subtype: initialData?.subtype,
      dangerLabel: initialData?.dangerLabel,
      materialLabel: initialData?.materialLabel,
      lore: initialData?.lore,
      compendiumSlug: initialData?.compendiumSlug,
      attributes: attrs,
      equipment: equip,
      actions,
      stances: npcStances,
      skills: npcSkills,
      spells: npcSpells,
      phases,
      // Dentro do seu objeto "data" na const handleSave
      weapons: {
        melee: {
          ...initialData?.weapons?.melee,
          name: meleeName || "Ataque Corpo-a-Corpo",
          damage: meleeDamage || "1d4",
          attribute: (meleeAttr || "Força") as AttributeName,
          attackBonus: parseInt(meleeBonus) || 0,
          range: meleeRange || "1.5m",
        },
        ranged: {
          ...initialData?.weapons?.ranged,
          name: rangedName || "Ataque à Distância",
          damage: rangedDamage || "1d4",
          attribute: (rangedAttr || "Destreza") as AttributeName,
          attackBonus: parseInt(rangedBonus) || 0,
          range: rangedRange || "9m",
        },
      },
    };
  };

  const handleSave = () => {
    const data = buildTemplate();
    onSave(data);
    onClose();
  };

  const openPhase = (index: number) => {
    const base = buildTemplate();
    // Cada fase começa com os valores herdados da anterior, inclusive armas e posturas.
    const inherited = phases.slice(0, index + 1).reduce<NpcTemplate>((prev, phase) => ({ ...prev, ...phase }), {
      ...base, id: `phase_${index}`, class: base.class ?? "Monstro",
    });
    setPhaseDraft({ ...inherited, phases: [] });
    setEditingPhase(index);
  };

  const addSpell = (spell: Spell) => {
    if (!npcSpells.find((s) => s.id === spell.id)) {
      setNpcSpells([...npcSpells, spell]);
    }
    setSpellModalVisible(false);
  };

  const removeSpell = (spellId: string) => {
    setNpcSpells(npcSpells.filter((s) => s.id !== spellId));
  };

  const removeSkill = (skillId: string) => {
    setNpcSkills(npcSkills.filter((s) => s.id !== skillId));
  };

  const handleAttributeChange = (key: AttributeName, text: string) => {
    const newValue = parseInt(text) || 0;
    // Recalcula o modificador: (Valor - 10) / 2 arredondado para baixo
    const newModifier = Math.floor((newValue - 10) / 2);

    setAttrs((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        value: newValue,
        modifier: newModifier,
      },
    }));
  };

  const [skillModalVisible, setSkillModalVisible] = useState(false);

  const [tempSkillName, setTempSkillName] = useState("");
  const [tempSkillDesc, setTempSkillDesc] = useState("");
  const [tempSkillCost, setTempSkillCost] = useState("0");
  const [tempSkillAction, setTempSkillAction] = useState<ActionType>("Padrão");

  // Combate
  const [tempUsesWeapon, setTempUsesWeapon] = useState(true);
  const [tempWeaponType, setTempWeaponType] = useState<
    "melee" | "ranged" | "any"
  >("melee");
  const [tempBonusDmg, setTempBonusDmg] = useState("");

  // Cura
  const [tempIsHealing, setTempIsHealing] = useState(false);
  const [tempHealFormula, setTempHealFormula] = useState("");
  const [tempIsBuff, setTempIsBuff] = useState(false);
  const [tempBuffEffect, setTempBuffEffect] = useState("");

  const handleAddNewSkill = () => {
    if (!tempSkillName.trim()) {
      // Se quiser, pode usar um showAlert aqui
      return;
    }

    const novaSkill: Skill = {
      id: `custom_${Date.now()}`,
      name: tempSkillName.trim(),
      level: 1, // Geralmente monstros não tem level de skill, deixamos 1
      cost: parseInt(tempSkillCost) || 0,
      actionType: tempSkillAction,
      description: tempSkillDesc.trim() || "Ataque customizado do NPC.",

      // Lógica de Dano
      usesWeaponDamage: tempUsesWeapon,
      weaponType: tempWeaponType,
      bonusDamage: tempBonusDmg.trim() || undefined,

      // Lógica de Cura
      isHealing: tempIsHealing,
      healFormula: tempHealFormula.trim() || undefined,
      isBuff: tempIsBuff,
      buffEffect: tempIsBuff ? tempBuffEffect.trim() || tempSkillDesc.trim() : undefined,
      legendaryCost: tempSkillAction === "Ação Lendária" ? 1 : undefined,
    };

    setNpcSkills((prev) => [...prev, novaSkill]);

    // Limpar e fechar
    setTempSkillName("");
    setTempSkillDesc("");
    setTempSkillCost("0");
    setTempBonusDmg("");
    setTempHealFormula("");
    setTempBuffEffect("");
    setTempUsesWeapon(true);
    setTempIsHealing(false);
    setTempIsBuff(false);

    setSkillModalVisible(false);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>
            {phaseMode ? "Editar Fase" : initialData ? "Editar NPC" : "Criar NPC"}
          </Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.closeText}>Cancelar</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabBar}>
          <TouchableOpacity
            onPress={() => setFormTab("general")}
            style={[styles.tabItem, formTab === "general" && styles.tabActive]}
          >
            <Text
              style={[
                styles.tabText,
                formTab === "general" && styles.tabTextActive,
              ]}
            >
              Geral
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setFormTab("details")}
            style={[styles.tabItem, formTab === "details" && styles.tabActive]}
          >
            <Text
              style={[
                styles.tabText,
                formTab === "details" && styles.tabTextActive,
              ]}
            >
              Detalhes
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.formContent}>
          {/* ABA GERAL */}
          {formTab === "general" && (
            <>
              <View style={styles.imageContainer}>
                <TouchableOpacity
                  onPress={pickImage}
                  activeOpacity={0.8}
                  style={styles.avatarContainer}
                >
                  {image ? (
                    <Image source={{ uri: image }} style={styles.avatarImage} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Ionicons
                        name="camera"
                        size={32}
                        color={colors.iconDefault}
                      />
                      <Text style={styles.avatarText}>Foto</Text>
                    </View>
                  )}
                  <View style={styles.editBadge}>
                    <Ionicons name="pencil" size={12} color={colors.onGmFill} />
                  </View>
                </TouchableOpacity>
              </View>
              <Text style={styles.label}>Nome</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Ex: Bandido"
                placeholderTextColor={colors.textSecondary}
              />

              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Nível</Text>
                  <TextInput
                    style={styles.input}
                    value={level}
                    onChangeText={setLevel}
                    keyboardType="numeric"
                    placeholder="1"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
              </View>

              <Text style={styles.label}>Classe / Tipo</Text>
              <View style={styles.chipContainer}>
                {/* Combina as classes padrão com as customizadas */}
                {[...ALL_CLASSES, ...CUSTOM_CLASSES].map((cls) => {
                  const isSelected = npcClass === cls;
                  // Estilo diferente para as customizadas (Opcional)
                  const isCustom = CUSTOM_CLASSES.includes(cls);

                  return (
                    <TouchableOpacity
                      key={cls}
                      style={[
                        styles.chip,
                        isSelected && styles.chipActive,
                        // monstro custom: o acento de aviso resolve ink e filete;
                        // `warning` como tinta direta sobre fill neutro não é AA
                        // em todas as paletas (E escuro: 4,40:1).
                        isCustom && !isSelected && chipWith(colors, colors.warning),
                      ]}
                      onPress={() => handleClassChange(cls)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          isSelected && styles.chipTextActive,
                          isCustom && !isSelected && { color: chipWith(colors, colors.warning).color },
                        ]}
                      >
                        {cls}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {!phaseMode && <>
              <Text style={styles.label}>Especialização</Text>
              <View style={styles.chipContainer}>
                <TouchableOpacity
                  style={[styles.chip, !specializationId && styles.chipActive]}
                  onPress={() => setSpecializationId("")}
                >
                  <Text style={[styles.chipText, !specializationId && styles.chipTextActive]}>Nenhuma</Text>
                </TouchableOpacity>
                {Object.values(SPECIALIZATIONS).filter(s => s.classRequired === npcClass).map((spec) => {
                  const isSelected = specializationId === spec.id;
                  return (
                    <TouchableOpacity
                      key={spec.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setSpecializationId(spec.id)}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>{spec.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Ancestralidade</Text>
              <View style={styles.chipContainer}>
                {ANCESTRIES.map((anc) => {
                  const isSelected = ancestry === anc.name; // ou anc.id dependendo do seu dado
                  return (
                    <TouchableOpacity
                      key={anc.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setAncestry(anc.name)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          isSelected && styles.chipTextActive,
                        ]}
                      >
                        {anc.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              </>}
              <View style={styles.row}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.label}>PV Máx</Text>
                  <TextInput
                    style={styles.input}
                    value={hp}
                    onChangeText={setHp}
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
                {!phaseMode && <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Fórmula PV</Text>
                  <TextInput
                    style={styles.input}
                    value={hpFormula}
                    onChangeText={setHpFormula}
                    placeholder="1d10+2"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>}
              </View>

              <View style={styles.row}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.label}>CA</Text>
                  <TextInput
                    style={styles.input}
                    value={ac}
                    onChangeText={setAc}
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
                {!phaseMode && <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Detalhe CA</Text>
                  <TextInput
                    style={styles.input}
                    value={acDetail}
                    onChangeText={setAcDetail}
                    placeholder="Couro"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>}
              </View>

              {!phaseMode && <View style={styles.row}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.label}>Init (Mod)</Text>
                  <TextInput
                    style={styles.input}
                    value={init}
                    onChangeText={setInit}
                    keyboardType="numeric"
                    placeholder="+0"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.label}>Desloc.</Text>
                  <TextInput
                    style={styles.input}
                    value={speed}
                    onChangeText={setSpeed}
                    placeholder="9m"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Foco</Text>
                  <TextInput
                    style={styles.input}
                    value={focus}
                    onChangeText={setFocus}
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.label}>Ações Lendárias</Text>
                  <TextInput
                    style={styles.input}
                    value={legendaryActionsMax}
                    onChangeText={setLegendaryActionsMax}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
              </View>}
            </>
          )}

          {!phaseMode && formTab === "general" && (
            <View>
              <Text style={styles.label}>Fases subsequentes</Text>
              <Text style={styles.miniItemDesc}>
                A ficha acima é a fase 1. Cadastre as próximas na ordem em que serão ativadas.
              </Text>
              {phases.map((phase, index) => (
                <View key={index} style={styles.miniItem}>
                  <TouchableOpacity style={{ flex: 1 }} onPress={() => openPhase(index)}>
                    <Text style={styles.miniItemTitle}>Fase {index + 2}: {phase.name || name}</Text>
                    <Text style={styles.miniItemDesc}>PV: {phase.maxHp ?? "herdado"} · CA: {phase.armorClass ?? "herdada"} · Toque para editar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setPhases((prev) => prev.filter((_, i) => i !== index))}>
                    <Ionicons name="trash-outline" size={22} color={colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity style={styles.addBtnSmall} onPress={() => openPhase(phases.length)}>
                <Text style={styles.addBtnText}>+ Próxima fase</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ABA DETALHES */}
          {formTab === "details" && (
            <>
              {/* --- NOVA SEÇÃO DE ARMAS --- */}
              <Text
                style={[styles.label, { color: colors.gmAccent, marginTop: 16 }]}
              >
                Armas Padrão (Usadas nas Habilidades)
              </Text>

              {/* --- CORPO A CORPO (MELEE) --- */}
              <View
                style={[
                  styles.miniItem,
                  {
                    flexDirection: "column",
                    alignItems: "stretch",
                    padding: 12,
                  },
                ]}
              >
                <Text
                  style={{
                    color: colors.text,
                    fontWeight: "bold",
                    marginBottom: 8,
                  }}
                >
                  Corpo-a-Corpo
                </Text>

                <View style={styles.row}>
                  <View style={{ flex: 2, marginRight: 8 }}>
                    <TextInput
                      style={styles.input}
                      value={meleeName}
                      onChangeText={setMeleeName}
                      placeholder="Nome (Ex: Garra)"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextInput
                      style={styles.input}
                      value={meleeDamage}
                      onChangeText={setMeleeDamage}
                      placeholder="Dano (1d6)"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                </View>

                <View style={[styles.row, { marginTop: 8 }]}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <TextInput
                      style={styles.input}
                      value={meleeBonus}
                      onChangeText={setMeleeBonus}
                      keyboardType="numeric"
                      placeholder="Bônus Atq (+2)"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextInput
                      style={styles.input}
                      value={meleeRange}
                      onChangeText={setMeleeRange}
                      placeholder="Alcance (1.5m)"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                </View>

                {/* --- NOVO SELETOR DE ATRIBUTO MELEE --- */}
                <Text style={[styles.label, { marginTop: 12 }]}>
                  Atributo Usado no Ataque
                </Text>
                <View
                  style={[
                    styles.input,
                    { padding: 0, overflow: "hidden", height: 45 },
                  ]}
                >
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{
                      alignItems: "center",
                      paddingHorizontal: 5,
                    }}
                  >
                    {ATTRIBUTE_ORDER.map((attr) => (
                      <TouchableOpacity
                        key={attr}
                        onPress={() => setMeleeAttr(attr)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 8,
                          marginRight: 5,
                          backgroundColor:
                            meleeAttr === attr ? colors.gmFill : "transparent",
                        }}
                      >
                        <Text
                          style={{
                            color:
                              meleeAttr === attr
                                ? colors.onGmFill
                                : colors.textSecondary,
                            fontWeight: meleeAttr === attr ? "bold" : "normal",
                            fontSize: 12,
                          }}
                        >
                          {attr.substring(0, 3).toUpperCase()}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>

              {/* --- À DISTÂNCIA (RANGED) --- */}
              <View
                style={[
                  styles.miniItem,
                  {
                    flexDirection: "column",
                    alignItems: "stretch",
                    padding: 12,
                  },
                ]}
              >
                <Text
                  style={{
                    color: colors.text,
                    fontWeight: "bold",
                    marginBottom: 8,
                  }}
                >
                  À Distância
                </Text>

                <View style={styles.row}>
                  <View style={{ flex: 2, marginRight: 8 }}>
                    <TextInput
                      style={styles.input}
                      value={rangedName}
                      onChangeText={setRangedName}
                      placeholder="Nome (Ex: Arco)"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextInput
                      style={styles.input}
                      value={rangedDamage}
                      onChangeText={setRangedDamage}
                      placeholder="Dano (1d8)"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                </View>

                <View style={[styles.row, { marginTop: 8 }]}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <TextInput
                      style={styles.input}
                      value={rangedBonus}
                      onChangeText={setRangedBonus}
                      keyboardType="numeric"
                      placeholder="Bônus Atq (+2)"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextInput
                      style={styles.input}
                      value={rangedRange}
                      onChangeText={setRangedRange}
                      placeholder="Alcance (9m)"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                </View>

                {/* --- NOVO SELETOR DE ATRIBUTO RANGED --- */}
                <Text style={[styles.label, { marginTop: 12 }]}>
                  Atributo Usado no Ataque
                </Text>
                <View
                  style={[
                    styles.input,
                    { padding: 0, overflow: "hidden", height: 45 },
                  ]}
                >
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{
                      alignItems: "center",
                      paddingHorizontal: 5,
                    }}
                  >
                    {ATTRIBUTE_ORDER.map((attr) => (
                      <TouchableOpacity
                        key={attr}
                        onPress={() => setRangedAttr(attr)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 8,
                          marginRight: 5,
                          backgroundColor:
                            rangedAttr === attr
                              ? colors.gmFill
                              : "transparent",
                        }}
                      >
                        <Text
                          style={{
                            color:
                              rangedAttr === attr
                                ? colors.onGmFill
                                : colors.textSecondary,
                            fontWeight: rangedAttr === attr ? "bold" : "normal",
                            fontSize: 12,
                          }}
                        >
                          {attr.substring(0, 3).toUpperCase()}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>

              <View style={styles.divider} />

              {!phaseMode && <>
              <Text style={styles.label}>Outros Equipamentos (Inventário)</Text>
              <TextInput
                style={styles.input}
                value={equip}
                onChangeText={setEquip}
                placeholder="Poções, armaduras, moedas..."
                placeholderTextColor={colors.textSecondary}
              />
              </>}

              <View style={styles.divider} />

              {/* --- NOVA SEÇÃO: HABILIDADES (SKILLS) --- */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <Text style={styles.label}>Habilidades Especiais</Text>

                {/* Botão de Adicionar (Para abrir seu futuro SkillSelectorModal) */}
                <TouchableOpacity
                  onPress={() => setSkillModalVisible(true)}
                  style={styles.addBtnSmall}
                >
                  <Text style={styles.addBtnText}>+ Habilidade</Text>
                </TouchableOpacity>
              </View>

              {/* Lista de Skills que o NPC tem */}
              {npcSkills.length === 0 ? (
                <Text
                  style={{
                    color: colors.textSecondary,
                    fontStyle: "italic",
                    marginBottom: 10,
                    fontSize: 12,
                  }}
                >
                  Nenhuma habilidade mecânica cadastrada.
                </Text>
              ) : (
                npcSkills.map((skill) => (
                  <View key={skill.id} style={styles.miniItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.miniItemTitle}>{skill.name}</Text>
                      <Text style={styles.miniItemDesc}>
                        Ação: {skill.actionType} • Custo: {skill.cost} Foco
                      </Text>
                    </View>

                    {/* Botão para remover a Skill */}
                    <TouchableOpacity onPress={() => removeSkill(skill.id)}>
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color={colors.error}
                      />
                    </TouchableOpacity>
                  </View>
                ))
              )}

              <View style={styles.divider} />

              {!phaseMode && <>
              {/* Lógica de Magias e Atributos mantida... */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <Text style={styles.label}>Grimório do NPC</Text>
                <TouchableOpacity
                  onPress={() => setSpellModalVisible(true)}
                  style={styles.addBtnSmall}
                >
                  <Text style={styles.addBtnText}>+ Magia</Text>
                </TouchableOpacity>
              </View>
              {npcSpells.map((spell) => (
                <View key={spell.id} style={styles.miniItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniItemTitle}>{spell.name}</Text>
                    <Text style={styles.miniItemDesc}>
                      {spell.circle}º Círculo • {spell.school}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => removeSpell(spell.id)}>
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color={colors.error}
                    />
                  </TouchableOpacity>
                </View>
              ))}

              <View style={styles.divider} />
              <View style={styles.attrFormGrid}>
                {ATTRIBUTE_ORDER.map((key) => (
                  <View key={key} style={styles.attrInputBox}>
                    <Text style={styles.labelCenter}>
                      {key.substring(0, 3).toUpperCase()}
                    </Text>
                    <TextInput
                      style={[styles.input, { textAlign: "center" }]}
                      keyboardType="numeric"
                      value={String(attrs[key].value)}
                      onChangeText={(t) => handleAttributeChange(key, t)}
                    />
                    <Text
                      style={{
                        textAlign: "center",
                        color: colors.textSecondary,
                        fontSize: 12,
                      }}
                    >
                      {formatModString(attrs[key].modifier)}
                    </Text>
                  </View>
                ))}
              </View>
              </>}
            </>
          )}
        </ScrollView>

        <View style={styles.footerBtn}>
          <TouchableOpacity onPress={handleSave} style={styles.saveBtnFull}>
            <Text style={styles.saveText}>
              {initialData ? "Atualizar" : "Salvar"}
            </Text>
          </TouchableOpacity>
        </View>
        <SpellSelectorModal
          visible={spellModalVisible}
          onClose={() => setSpellModalVisible(false)}
          onSelect={addSpell}
          learnedSpells={npcSpells}
          character={{ class: npcClass,
      specialization: selectedSpecialization(), level: parseInt(level) || 1 } as any}
        />
        {!phaseMode && editingPhase !== null && phaseDraft && (
          <AddNpcModal
            visible
            phaseMode
            initialData={phaseDraft}
            onClose={() => setEditingPhase(null)}
            onSave={(data) => {
              const phase: NpcPhase = {
                name: data.name, image: data.image, maxHp: data.maxHp,
                armorClass: data.armorClass,
                stances: data.specialization?.newStances?.length ? data.specialization.newStances : data.stances,
                skills: data.skills, weapons: data.weapons,
              };
              setPhases((prev) => editingPhase === prev.length ? [...prev, phase] :
                prev.map((item, index) => index === editingPhase ? phase : item));
            }}
          />
        )}
        {/* --- MODAL COMPLETO: ADICIONAR NOVA SKILL --- */}
        <Modal visible={skillModalVisible} transparent animationType="fade">
          <View style={styles.overlayModal}>
            <View style={[styles.cardModal, { maxHeight: "90%" }]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Nova Habilidade</Text>
                <TouchableOpacity onPress={() => setSkillModalVisible(false)}>
                  <Ionicons
                    name="close"
                    size={24}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ padding: 20 }}>
                {/* INFORMAÇÕES BÁSICAS */}
                <Text style={styles.label}>Nome da Habilidade</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Mordida Venenosa"
                  placeholderTextColor={colors.textSecondary}
                  value={tempSkillName}
                  onChangeText={setTempSkillName}
                />

                <View style={styles.row}>
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <Text style={styles.label}>Custo (Foco)</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={colors.textSecondary}
                      value={tempSkillCost}
                      onChangeText={setTempSkillCost}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>Tipo de Ação</Text>
                    <View
                      style={[styles.input, { padding: 0, overflow: "hidden" }]}
                    >
                      {/* Um seletor simples improvisado usando flex row */}
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{
                          alignItems: "center",
                          paddingHorizontal: 10,
                        }}
                      >
                        {(
                          ["Padrão", "Ação Bônus", "Reação", "Livre", "Ação Lendária"] as const
                        ).map((act) => (
                          <TouchableOpacity
                            key={act}
                            onPress={() => setTempSkillAction(act)}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 6,
                              borderRadius: 8,
                              marginRight: 5,
                              backgroundColor:
                                tempSkillAction === act
                                  ? colors.gmFill
                                  : "transparent",
                            }}
                          >
                            <Text
                              style={{
                                color:
                                  tempSkillAction === act
                                    ? colors.onGmFill
                                    : colors.textSecondary,
                                fontWeight:
                                  tempSkillAction === act ? "bold" : "normal",
                                fontSize: 12,
                              }}
                            >
                              {act}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  </View>
                </View>

                {/* DESCRIÇÃO */}
                <Text style={styles.label}>Descrição</Text>
                <TextInput
                  style={[styles.input, { height: 60 }]}
                  multiline
                  placeholder="O que essa habilidade faz..."
                  placeholderTextColor={colors.textSecondary}
                  value={tempSkillDesc}
                  onChangeText={setTempSkillDesc}
                />

                <View style={styles.divider} />

                {/* MECÂNICAS: DANO OU CURA */}
                <View
                  style={{ flexDirection: "row", gap: 8, marginBottom: 15 }}
                >
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      !tempIsHealing && !tempIsBuff && styles.chipActive,
                      { flex: 1, alignItems: "center" },
                    ]}
                    onPress={() => { setTempIsHealing(false); setTempIsBuff(false); }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        !tempIsHealing && !tempIsBuff && styles.chipTextActive,
                      ]}
                    >
                      Ataque
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      tempIsHealing && styles.chipActive,
                      {
                        flex: 1,
                        alignItems: "center",
                        backgroundColor: tempIsHealing
                          ? colors.success
                          : colors.inputBg,
                        borderColor: tempIsHealing
                          ? colors.success
                          : colors.border,
                      },
                    ]}
                    onPress={() => { setTempIsHealing(true); setTempIsBuff(false); }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        tempIsHealing && styles.chipTextActive,
                      ]}
                    >
                      Cura
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      tempIsBuff && styles.chipActive,
                      {
                        flex: 1,
                        alignItems: "center",
                        backgroundColor: tempIsBuff
                          ? colors.gmFill
                          : colors.inputBg,
                        borderColor: tempIsBuff
                          ? colors.gmFill
                          : colors.border,
                      },
                    ]}
                    onPress={() => { setTempIsHealing(false); setTempIsBuff(true); }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        tempIsBuff && styles.chipTextActive,
                      ]}
                    >
                      Buff
                    </Text>
                  </TouchableOpacity>
                </View>

                {tempIsBuff ? (
                  <View>
                    <Text style={styles.label}>
                      Efeito do Buff / Fortalecimento
                    </Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Ex: +3 CA e resistência a perfurante"
                      placeholderTextColor={colors.textSecondary}
                      value={tempBuffEffect}
                      onChangeText={setTempBuffEffect}
                    />
                  </View>
                ) : tempIsHealing ? (
                  // FORMULÁRIO DE CURA
                  <View>
                    <Text style={styles.label}>
                      Fórmula de Cura (Ex: 2d8+4)
                    </Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Ex: 2d8+4"
                      placeholderTextColor={colors.textSecondary}
                      value={tempHealFormula}
                      onChangeText={setTempHealFormula}
                    />
                  </View>
                ) : (
                  // FORMULÁRIO DE ATAQUE
                  <View>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        marginBottom: 10,
                      }}
                    >
                      <TouchableOpacity
                        onPress={() => setTempUsesWeapon(!tempUsesWeapon)}
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 4,
                          borderWidth: 2,
                          borderColor: tempUsesWeapon
                            ? colors.gmFill
                            : colors.textSecondary,
                          backgroundColor: tempUsesWeapon
                            ? colors.gmFill
                            : "transparent",
                          alignItems: "center",
                          justifyContent: "center",
                          marginRight: 10,
                        }}
                      >
                        {tempUsesWeapon && (
                          <Ionicons name="checkmark" size={14} color={colors.onGmFill} />
                        )}
                      </TouchableOpacity>
                      <Text style={{ color: colors.text, fontSize: 14 }}>
                        Soma Dano da Arma base (1d4 desarmado)
                      </Text>
                    </View>

                    {tempUsesWeapon && (
                      <View
                        style={{
                          flexDirection: "row",
                          gap: 10,
                          marginBottom: 15,
                        }}
                      >
                        {(["melee", "ranged", "any"] as const).map((wType) => (
                          <TouchableOpacity
                            key={wType}
                            onPress={() => setTempWeaponType(wType)}
                            style={[
                              styles.chip,
                              tempWeaponType === wType && styles.chipActive,
                              { paddingVertical: 4, paddingHorizontal: 10 },
                            ]}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                tempWeaponType === wType &&
                                  styles.chipTextActive,
                                { fontSize: 12 },
                              ]}
                            >
                              {wType === "melee"
                                ? "Corpo-a-Corpo"
                                : wType === "ranged"
                                  ? "Distância"
                                  : "Qualquer"}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}

                    <Text style={styles.label}>
                      Dados Extras de Dano (Opcional)
                    </Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Ex: 1d6 (Veneno)"
                      placeholderTextColor={colors.textSecondary}
                      value={tempBonusDmg}
                      onChangeText={setTempBonusDmg}
                    />
                  </View>
                )}

                <View style={{ height: 20 }} />
              </ScrollView>

              {/* BOTÕES DO MODAL */}
              <View
                style={{
                  flexDirection: "row",
                  gap: 10,
                  padding: 20,
                  borderTopWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setSkillModalVisible(false)}
                >
                  <Text style={styles.cancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={handleAddNewSkill}
                >
                  <Text style={styles.saveText}>Criar Habilidade</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
};

const getStyles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    empty: { textAlign: "center", marginTop: 50, color: colors.textSecondary },

    card: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
      elevation: 2,
    },
    cardHeader: {
      padding: 16,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      backgroundColor: colors.surface,
    },
    cardTitle: { fontSize: 18, fontWeight: "bold", color: colors.text },
    cardSub: {
      fontSize: 12,
      color: colors.textSecondary,
      fontStyle: "italic",
      marginTop: 2,
    },
    badgeRow: { flexDirection: "row", gap: 8 },
    badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    badgeText: { fontWeight: "bold", fontSize: 12 },

    cardBody: {
      padding: 16,
      paddingTop: 0,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    statsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingVertical: 12,
    },
    statText: { color: colors.text, fontSize: 14 },
    bold: { fontWeight: "bold" },

    attrGrid: {
      flexDirection: "row",
      justifyContent: "space-between",
      backgroundColor: colors.inputBg,
      borderRadius: 8,
      padding: 8,
    },
    attrBox: { alignItems: "center", width: 45 },
    attrLabel: {
      fontSize: 10,
      fontWeight: "bold",
      color: colors.textSecondary,
    },
    attrVal: { fontSize: 16, fontWeight: "bold", color: colors.text },
    attrMod: { fontSize: 12, color: colors.textSecondary },

    divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },

    sectionText: { color: colors.text, fontSize: 14, marginBottom: 8 },
    textSection: { marginBottom: 12 },
    sectionHeader: {
      color: colors.gmAccent,
      fontWeight: "bold",
      fontSize: 14,
      marginBottom: 4,
      marginTop: 8,
      textTransform: "uppercase",
    },
    bodyText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },

    cardActions: { flexDirection: "row", marginTop: 8, gap: 10 },
    combatBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.gmFill,
      borderWidth: 1,
      borderColor: colors.gmAccent,
      padding: 10,
      borderRadius: 8,
      gap: 8,
    },

    // Estilo do botão de ícone pequeno (Editar/Deletar)
    iconBtn: {
      width: 44,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 8,
    },
    btnText: { color: colors.onGmFill, fontWeight: "bold" },

    fab: {
      position: "absolute",
      bottom: 20,
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.gmFill,
      borderWidth: 1,
      borderColor: colors.gmAccent,
      alignItems: "center",
      justifyContent: "center",
      elevation: 5,
    },

    // MODAL CRIAR
    modalContainer: { flex: 1, backgroundColor: colors.background },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 16,
      borderBottomWidth: 1,
      borderColor: colors.border,
    },
    modalTitle: { fontSize: 18, fontWeight: "bold", color: colors.text },
    closeText: { color: colors.gmAccent, fontSize: 16 },

    tabBar: {
      flexDirection: "row",
      borderBottomWidth: 1,
      borderColor: colors.border,
    },
    tabItem: { flex: 1, paddingVertical: 14, alignItems: "center" },
    tabActive: { borderBottomWidth: 2, borderColor: colors.gmAccent },
    tabText: { color: colors.textSecondary, fontWeight: "600" },
    tabTextActive: { color: colors.gmAccent },

    formContent: { padding: 20 },
    label: {
      color: colors.textSecondary,
      fontSize: 12,
      marginBottom: 4,
      marginTop: 12,
      textTransform: "uppercase",
      fontWeight: "bold",
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 12,
      color: colors.text,
      fontSize: 16,
      minWidth: 0,
    },
    textArea: { minHeight: 150, textAlignVertical: "top" },
    row: { flexDirection: "row", gap: 0 },

    attrFormGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
    },
    attrInputBox: { width: "30%", marginBottom: 20 },
    labelCenter: {
      textAlign: "center",
      color: colors.textSecondary,
      fontWeight: "bold",
      marginBottom: 4,
    },

    footerBtn: {
      padding: 20,
      borderTopWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    saveBtnFull: {
      backgroundColor: colors.gmFill,
      borderWidth: 1,
      borderColor: colors.gmAccent,
      padding: 16,
      borderRadius: 12,
      alignItems: "center",
    },
    saveText: { color: colors.onGmFill, fontWeight: "bold", fontSize: 16 },

    // MODAL QTY
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "center",
      padding: 20,
      alignItems: "center",
    },
    qtyBox: {
      backgroundColor: colors.surface,
      padding: 20,
      borderRadius: 12,
      width: "80%",
    },
    qtyTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "bold",
      textAlign: "center",
      marginBottom: 12,
    },
    qtyInput: {
      backgroundColor: colors.inputBg,
      fontSize: 24,
      fontWeight: "bold",
      textAlign: "center",
      padding: 12,
      borderRadius: 8,
      color: colors.text,
      marginBottom: 16,
    },
    modalBtns: { flexDirection: "row", gap: 10 },
    cancelBtn: {
      flex: 1,
      padding: 12,
      backgroundColor: colors.inputBg,
      alignItems: "center",
      borderRadius: 8,
    },
    confirmBtn: {
      flex: 1,
      padding: 12,
      backgroundColor: colors.gmFill,
      borderWidth: 1,
      borderColor: colors.gmAccent,
      alignItems: "center",
      borderRadius: 8,
    },
    cancelText: { color: colors.textSecondary, fontWeight: "bold" },
    miniItem: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.inputBg,
      padding: 10,
      borderRadius: 8,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    miniItemTitle: { fontWeight: "bold", color: colors.text, fontSize: 14 },
    miniItemDesc: { color: colors.textSecondary, fontSize: 12 },

    addBox: {
      backgroundColor: colors.surface,
      padding: 10,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      borderStyle: "dashed",
      marginBottom: 20,
    },
    addBtnSmall: {
      backgroundColor: colors.inputBg,
      padding: 10,
      borderRadius: 6,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    addBtnText: {
      color: colors.text,
      fontWeight: "bold",
      fontSize: 12,
    },
    chipContainer: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 16,
    },
    chip: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 20,
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipActive: {
      backgroundColor: colors.gmFill,
      borderColor: colors.gmAccent,
    },
    chipText: {
      color: colors.textSecondary,
      fontWeight: "500",
      fontSize: 12,
    },
    chipTextActive: {
      color: colors.onGmFill,
      fontWeight: "bold",
    },
    imageContainer: {
      alignItems: "center",
      marginBottom: 20,
    },
    imagePicker: {
      width: 100,
      height: 100,
      borderRadius: 50,
      overflow: "hidden",
      backgroundColor: colors.inputBg,
      borderWidth: 2,
      borderColor: colors.border,
      justifyContent: "center",
      alignItems: "center",
      position: "relative",
    },
    npcImage: {
      width: "100%",
      height: "100%",
    },
    placeholderImage: {
      alignItems: "center",
      justifyContent: "center",
    },
    placeholderText: {
      fontSize: 10,
      color: colors.textSecondary,
      marginTop: 4,
    },
    editIconBadge: {
      position: "absolute",
      bottom: 4,
      right: 4,
      backgroundColor: colors.gmFill,
      width: 24,
      height: 24,
      borderRadius: 12,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2,
      borderColor: colors.background,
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
      backgroundColor: colors.gmFill,
      width: 24,
      height: 24,
      borderRadius: 12,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2,
      borderColor: colors.surface,
    },
    overlayModal: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.6)", // Fundo escuro transparente
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    cardModal: {
      backgroundColor: colors.surface,
      width: "100%",
      borderRadius: 16,
      // Remova o padding: 24 daqui, pois agora a ScrollView gerencia o padding interno
      borderWidth: 1,
      borderColor: colors.border,
      elevation: 5,
    },
    saveBtn: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 8,
      backgroundColor: colors.gmFill,
      borderWidth: 1,
      borderColor: colors.gmAccent,
      alignItems: "center",
    },
  });

import { Combatant } from "@/types/rpg";
import { resolveCombatantImage } from "@/utils/combatantImage";
import React, { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { BurdenBadges } from "../rpg/BurdenBadges";
import { ConditionBar } from "../rpg/ConditionBadges";
import { AvatarPortrait } from "../ui/AvatarPortrait";
import { ImageLightboxModal } from "../ui/ImageLightboxModal";

interface SpectatorCardProps {
  item: Combatant;
  activeTurnId: string | null;
  colors: any; // Ou use o tipo ThemeColors se tiver
  isGm?: boolean;
}

const SpectatorCardComponent = ({
  item,
  activeTurnId,
  colors,
  isGm,
}: SpectatorCardProps) => {
  // Geramos os estilos locais usando as cores passadas
  const styles = useMemo(() => getStyles(colors), [colors]);
  const [imageOpen, setImageOpen] = useState(false);
  const imageSource = resolveCombatantImage(item);

  const isActive = item.id === activeTurnId;
  const isDead = item.hp.current <= 0;

  // Cálculo da barra de vida
  const hpPercent = Math.max(
    0,
    Math.min(100, (item.hp.current / item.hp.max) * 100),
  );

  return (
    <View
      style={[
        styles.spectatorCard,
        isActive && { borderColor: colors.primary, borderWidth: 2 },
        // Morto: fill neutro e filete do error declarados, não alpha.
        isDead && styles.deadCard,
      ]}
    >
      {/* IMAGEM DO COMBATENTE */}
      <View style={styles.avatarWrapper}>
        {/* IMAGEM / FALLBACK */}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={imageSource ? `Ampliar imagem de ${item.name}` : undefined}
          disabled={!imageSource}
          onPress={() => setImageOpen(true)}
        >
          <AvatarPortrait
            imageUrl={item.image}
            imageSource={imageSource}
            size={48}
            name={item.name}
            fallbackBgColor={isActive ? colors.primary : colors.inputBg}
            fallbackTextColor={isActive ? colors.onPrimary : colors.text}
          />
        </TouchableOpacity>
        <ImageLightboxModal
          visible={imageOpen}
          source={imageSource}
          title={item.name}
          colors={colors}
          onClose={() => setImageOpen(false)}
        />

        {/* BADGE DE INICIATIVA (Sobreposta) */}
        <View style={[styles.initBadge, { backgroundColor: colors.surface }]}>
          <Text style={[styles.initLabel, { color: colors.textSecondary }]}>
            INIT
          </Text>
          <Text style={[styles.initValue, { color: colors.text }]}>
            {Math.floor(item.initiative || 0)}
          </Text>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={styles.spectatorName}>
            {item.name} {isDead && "💀"}
          </Text>

          {/* Mostra HP exato apenas se for GM ou o próprio dono (lógica simplificada aqui) */}
          <Text style={styles.spectatorStatus}>
            {isGm
              ? `${item.hp.current}/${item.hp.max} PV`
              : item.type === "npc"
                ? getHealthStatus(hpPercent)
                : `${hpPercent.toFixed(0)}%`}
          </Text>
        </View>

        {/* Barra de Vida Miniatura */}
        <View style={styles.miniBarBg}>
          <View
            style={[
              styles.miniBarFill,
              {
                width: `${hpPercent}%`,
                backgroundColor:
                  hpPercent < 30
                    ? colors.error
                    : hpPercent < 60
                      ? colors.warning
                      : colors.success,
              },
            ]}
          />
        </View>

        {/* Status de Postura (Opcional) */}
        {item.activeStanceId && (
          <Text
            style={{
              fontSize: 10,
              color: colors.primary,
              marginTop: 2,
              fontWeight: "bold",
            }}
          >
            {item.stances?.find((s) => s.id === item.activeStanceId)?.name ||
              "Ativa"}
          </Text>
        )}

        {/* Badges de Condições */}
        <ConditionBar conditions={item.conditions || []} size="small" />
        {/* Exaustão e carga: o Mestre vê sem precisar abrir a ficha. */}
        <BurdenBadges combatant={item} />
      </View>
    </View>
  );
};

export const SpectatorCard = React.memo(
  SpectatorCardComponent,
  (prev, next) => {
    return (
      prev.item.id === next.item.id &&
      prev.item.hp?.current === next.item.hp?.current &&
      prev.item.hp?.max === next.item.hp?.max &&
      prev.item.activeStanceId === next.item.activeStanceId &&
      prev.item.exhaustionLevel === next.item.exhaustionLevel &&
      prev.item.encumbrance === next.item.encumbrance &&
      (prev.item.conditions?.length ?? 0) ===
        (next.item.conditions?.length ?? 0) &&
      prev.activeTurnId === next.activeTurnId &&
      prev.isGm === next.isGm &&
      prev.colors === next.colors
    );
  },
);

export default SpectatorCard;

// Helper para descrição de vida (Névoa de Guerra)
const getHealthStatus = (percent: number) => {
  if (percent >= 100) return "Intacto";
  if (percent >= 75) return "Arranhado";
  if (percent >= 50) return "Ferido";
  if (percent >= 25) return "Grave";
  if (percent > 0) return "Crítico";
  return "Morto";
};

// ESTILOS LOCAIS DO CARD
const getStyles = (colors: any) =>
  StyleSheet.create({
    spectatorCard: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      marginBottom: 10,
      borderRadius: 8,
      padding: 10,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    // Combatante morto: fill neutro e filete do error, sem alpha.
    deadCard: { backgroundColor: colors.inputBg, borderColor: colors.error },
    initBadge: {
      position: "absolute",
      bottom: -6, // Sai um pouco para fora
      right: -6, // Sai um pouco para fora
      minWidth: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border, // Cria um "recorte" visual entre a badge e o avatar
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 4,
      elevation: 5,
      flexDirection: "row",
      gap: 2,
    },
    initText: {
      fontWeight: "bold",
      color: colors.text,
      fontSize: 12,
    },
    spectatorName: {
      fontWeight: "bold",
      fontSize: 14,
      color: colors.text,
    },
    spectatorStatus: {
      fontSize: 10,
      color: colors.textSecondary,
      fontStyle: "italic",
    },
    miniBarBg: {
      height: 6,
      backgroundColor: colors.inputBg,
      borderRadius: 3,
      marginTop: 6,
      overflow: "hidden",
    },
    miniBarFill: {
      height: "100%",
      borderRadius: 3,
    },
    avatarContainer: {
      width: 56,
      height: 56,
      borderRadius: 28, // Círculo perfeito
      overflow: "hidden",
      borderWidth: 2,
      borderColor: "transparent", // Borda invisível por padrão
      elevation: 4, // Sombra Android
      shadowColor: "#000", // Sombra iOS
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      backgroundColor: colors.background, // Fundo para png transparente
    },

    avatarWrapper: {
      position: "relative", // Necessário para a badge absoluta
      marginRight: 16,
      alignItems: "center",
      justifyContent: "center",
    },

    avatar: {
      width: "100%",
      height: "100%",
    },

    avatarFallback: {
      width: "100%",
      height: "100%",
      alignItems: "center",
      justifyContent: "center",
    },

    avatarInitial: {
      fontSize: 24,
      fontWeight: "bold",
    },

    // BADGE DE INICIATIVA ESTILIZADA

    initLabel: {
      fontSize: 6,
      fontWeight: "bold",
      marginTop: 1,
    },

    initValue: {
      fontSize: 10,
      fontWeight: "900",
    },
  });

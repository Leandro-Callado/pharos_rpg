import { chipWith } from "@/constants/design-tokens";
import { ThemeColors } from "@/constants/theme";
import { CampaignLocation } from "@/services/campaignApi";
import { campaignAccentColor } from "@/utils/campaignTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface LocationPickerRowProps {
  colors: ThemeColors;
  locations: CampaignLocation[];
  selectedLocationId: string | null | undefined;
  onSelect: (locationId: string | null) => void;
  label?: string;
}

const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};

/** Seletor de região ou localidade reutilizável nos formulários da campanha. */
export function LocationPickerRow({
  colors,
  locations,
  selectedLocationId,
  onSelect,
  label = "Região / Localidade",
}: LocationPickerRowProps) {
  if (locations.length === 0) return null;

  const accent = campaignAccentColor(colors, true);
  const activeChip = chipWith(colors, accent);
  const neutralChip = { backgroundColor: colors.surface, borderColor: colors.border };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View style={styles.row}>
        <TouchableOpacity
          onPress={() => onSelect(null)}
          style={[
            styles.chip,
            !selectedLocationId ? activeChip : neutralChip,
            webPointer,
          ]}
        >
          <Text
            style={[
              styles.chipText,
              { color: !selectedLocationId ? activeChip.color : colors.textSecondary },
            ]}
          >
            Sem local
          </Text>
        </TouchableOpacity>
        {locations.map((loc) => {
          const active = selectedLocationId === loc.id;
          return (
            <TouchableOpacity
              key={loc.id}
              onPress={() => onSelect(loc.id)}
              style={[styles.chip, active ? activeChip : neutralChip, webPointer]}
            >
              <Ionicons
                name={loc.kind === "region" ? "map-outline" : "location-outline"}
                size={12}
                color={active ? activeChip.color : colors.textSecondary}
              />
              <Text
                style={[
                  styles.chipText,
                  { color: active ? activeChip.color : colors.text },
                ]}
              >
                {loc.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
  },
});

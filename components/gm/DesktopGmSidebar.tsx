import {
  chipWith,
  gmButton,
  RADIUS,
  SPACE,
  TYPE,
  type Palette,
} from "@/constants/design-tokens";
import { useCampaignAuth } from "@/context/CampaignAuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useWebSocket } from "@/context/WebSocketContext";
import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface GmNavItem {
  route: string;
  href: "/(gm)/dashboard" | "/(gm)/campaigns" | "/(gm)/npcs" | "/(gm)/combat" | "/(gm)/gm-combat-screen";
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}

const GM_NAV_ITEMS: GmNavItem[] = [
  { route: "dashboard", href: "/(gm)/dashboard", label: "Painel", icon: "dice-outline", activeIcon: "dice" },
  { route: "campaigns", href: "/(gm)/campaigns", label: "Campanhas", icon: "globe-outline", activeIcon: "globe" },
  { route: "npcs", href: "/(gm)/npcs", label: "Bestiário", icon: "book-outline", activeIcon: "book" },
  { route: "combat", href: "/(gm)/combat", label: "Combate", icon: "flash-outline", activeIcon: "flash" },
  { route: "gm-combat-screen", href: "/(gm)/gm-combat-screen", label: "Turnos", icon: "shield-outline", activeIcon: "shield" },
];

const webPointer = Platform.OS === "web" ? ({ cursor: "pointer" } as const) : {};

/**
 * Barra lateral fixa do Mestre para viewports desktop (>= 920px).
 * Usa exclusivamente tokens de paleta do GM (`gmFill`, `gmAccent`) e `gmButton`.
 */
export function DesktopGmSidebar() {
  const { colors } = useTheme();
  const { isConnected } = useWebSocket();
  const [session] = useCampaignAuth();
  const pathname = usePathname();
  const router = useRouter();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const statusChip = isConnected
    ? chipWith(colors, colors.success)
    : chipWith(colors, colors.gmAccent);
  const statusLabel = isConnected
    ? "Mesa online"
    : session?.role === "gm"
      ? "Conta conectada"
      : "Modo local";

  const switchRoleChip = gmButton(colors, "ghost");

  return (
    <View style={styles.sidebar} aria-label="Navegação do Mestre">
      <View style={styles.brandBlock}>
        <View style={styles.brandTitleRow}>
          <Ionicons name="shield-half" size={20} color={colors.gmAccent} />
          <Text style={styles.brandTitle}>Pharos · Mestre</Text>
        </View>
        <View
          style={[
            styles.statusPill,
            { backgroundColor: statusChip.backgroundColor, borderColor: statusChip.borderColor },
          ]}
        >
          <Ionicons
            name={isConnected ? "radio-button-on" : "laptop-outline"}
            size={12}
            color={statusChip.color}
          />
          <Text style={[styles.statusText, { color: statusChip.color }]}>
            {statusLabel}
          </Text>
        </View>
      </View>

      <View style={styles.navList}>
        {GM_NAV_ITEMS.map((item) => {
          const active = pathname === `/${item.route}` || pathname.endsWith(`/${item.route}`);
          const activeChip = active ? gmButton(colors, "solid") : null;
          return (
            <Pressable
              key={item.route}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => router.replace(item.href)}
              style={[
                styles.navItem,
                activeChip && {
                  backgroundColor: activeChip.backgroundColor,
                  borderColor: activeChip.borderColor,
                },
                webPointer,
              ]}
            >
              <Ionicons
                name={active ? item.activeIcon : item.icon}
                size={18}
                color={activeChip ? activeChip.color : colors.textSecondary}
              />
              <Text
                style={[
                  styles.navLabel,
                  { color: activeChip ? activeChip.color : colors.textSecondary },
                  active && styles.navLabelActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace("/")}
          style={[
            styles.switchBtn,
            {
              backgroundColor: switchRoleChip.backgroundColor,
              borderColor: switchRoleChip.borderColor,
            },
            webPointer,
          ]}
        >
          <Ionicons name="swap-horizontal-outline" size={16} color={switchRoleChip.color} />
          <Text style={[styles.switchBtnText, { color: switchRoleChip.color }]}>
            Trocar de papel
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const getStyles = (colors: Palette) =>
  StyleSheet.create({
    sidebar: {
      width: 216,
      backgroundColor: colors.surface,
      borderRightWidth: 1,
      borderRightColor: colors.border,
      padding: SPACE.md,
      justifyContent: "space-between",
    },
    brandBlock: {
      gap: SPACE.sm,
      paddingBottom: SPACE.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    brandTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.xs,
    },
    brandTitle: {
      color: colors.text,
      fontSize: TYPE.h2,
      fontWeight: "800",
    },
    statusPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      alignSelf: "flex-start",
    },
    statusText: {
      fontSize: TYPE.label,
      fontWeight: "700",
    },
    navList: {
      flex: 1,
      paddingTop: SPACE.md,
      gap: SPACE.xs,
    },
    navItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACE.sm,
      paddingHorizontal: 12,
      paddingVertical: 11,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      borderColor: colors.surface,
    },
    navLabel: {
      fontSize: TYPE.body,
      fontWeight: "600",
    },
    navLabelActive: {
      fontWeight: "800",
    },
    footer: {
      paddingTop: SPACE.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    switchBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: SPACE.xs,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: RADIUS.md,
      borderWidth: 1,
    },
    switchBtnText: {
      fontSize: TYPE.label,
      fontWeight: "700",
    },
  });

import { RADIUS, SPACE, TYPE, type Palette } from "@/constants/design-tokens";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Image,
  type ImageSourcePropType,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface Props {
  visible: boolean;
  source?: ImageSourcePropType;
  title?: string;
  colors: Palette;
  onClose: () => void;
}

/** Exibe a imagem de referência inteira (contain) em resolução ampliada. */
export function ImageLightboxModal({ visible, source, title, colors, onClose }: Props) {
  if (!source) return null;

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {title || "Imagem de referência"}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Fechar imagem ampliada"
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="close" size={20} color={colors.text} />
            <Text style={[styles.closeText, { color: colors.text }]}>Fechar</Text>
          </TouchableOpacity>
        </View>
        <Pressable style={styles.imageWrap} onPress={onClose}>
          <Image source={source} style={styles.fullImage} resizeMode="contain" />
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    gap: SPACE.md,
  },
  title: { flex: 1, fontSize: TYPE.h2, fontWeight: "700" },
  closeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  closeText: { fontSize: TYPE.label, fontWeight: "700" },
  imageWrap: { flex: 1, padding: SPACE.lg, justifyContent: "center", alignItems: "center" },
  fullImage: { width: "100%", height: "100%" },
});

import { ScalePressable } from "@/components/ui/ScalePressable";
import { MOTION } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import { motionDuration, SPRING_MODAL, useIsReducedMotion } from "@/utils/motion";
import React, { useEffect } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

interface Props {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  animationType?: "slide" | "fade";
}

export const ThemedModal = ({
  visible,
  onClose,
  title,
  children,
  animationType = "slide",
}: Props) => {
  const { colors } = useTheme();
  const isReducedMotion = useIsReducedMotion();
  const translateY = useSharedValue(isReducedMotion ? 0 : 18);
  const scale = useSharedValue(isReducedMotion ? 1 : 0.96);

  useEffect(() => {
    if (!visible) return;
    const duration = motionDuration(MOTION.modal, isReducedMotion);
    if (duration === 0) {
      translateY.value = 0;
      scale.value = 1;
      return;
    }
    translateY.value = 18;
    scale.value = 0.96;
    translateY.value = withTiming(0, { ...SPRING_MODAL, duration });
    scale.value = withTiming(1, { ...SPRING_MODAL, duration });
  }, [visible, isReducedMotion, translateY, scale]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType={animationType}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
            cardAnimStyle,
          ]}
        >
          {/* Header Padrão */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <ScalePressable haptic="light" onPress={onClose}>
              <Text style={{ color: colors.primary, fontWeight: "bold" }}>
                Fechar
              </Text>
            </ScalePressable>
          </View>

          {/* Conteúdo: encolhe dentro do maxHeight do cartão, para uma
              ScrollView filha rolar em vez de ser cortada. */}
          <View style={styles.content}>{children}</View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    maxHeight: "85%",
    overflow: "hidden",
    width: "100%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: "bold" },
  content: { flexShrink: 1 },
});

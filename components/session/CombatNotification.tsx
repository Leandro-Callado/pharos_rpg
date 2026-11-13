import { chipWith, MOTION } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import {
  clampDismissTranslateY,
  motionDuration,
  shouldDismissSwipe,
  SPRING_MODAL,
  triggerHaptic,
  useIsReducedMotion,
} from "@/utils/motion";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const HIDDEN_Y = -140;
const REST_Y = 16;
const AUTO_HIDE_MS = 4000;

interface CombatNotificationProps {
  visible: boolean;
  type: "damage" | "heal" | "info";
  source: string;
  skill: string;
  value: number;
  onHide: () => void;
}

export const CombatNotification = ({
  visible,
  type,
  source,
  skill,
  value,
  onHide,
}: CombatNotificationProps) => {
  const { colors } = useTheme();
  const isReducedMotion = useIsReducedMotion();
  const translateY = useSharedValue(HIDDEN_Y);
  const dragStartY = useSharedValue(REST_Y);
  const onHideRef = useRef(onHide);
  onHideRef.current = onHide;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isClosingRef = useRef(false);
  const [shouldRender, setShouldRender] = useState(false);

  const config = useMemo(() => {
    switch (type) {
      case "heal":
        return {
          color: colors.success,
          icon: "heart" as const,
          title: "VOCÊ FOI CURADO!",
          prefix: "+",
        };
      case "info":
        return {
          color: colors.primary,
          icon: "information-circle" as const,
          title: "INFORMAÇÃO",
          prefix: "",
        };
      case "damage":
      default:
        return {
          color: colors.error,
          icon: "flash" as const,
          title: "VOCÊ SOFREU DANO!",
          prefix: "-",
        };
    }
  }, [type, colors]);

  // A caixa do ícone é um chip: fill neutro opaco, filete e ink semânticos. O
  // fill saturado + #fff era o caso que falha (branco sobre gold = 1,89:1).
  const iconChip = chipWith(colors, config.color);

  const clearHideTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const completeHide = useCallback(() => {
    isClosingRef.current = false;
    setShouldRender(false);
    onHideRef.current();
  }, []);

  const handleClose = useCallback(
    (fromUserGesture = false) => {
      if (isClosingRef.current) return;
      isClosingRef.current = true;
      clearHideTimer();

      if (fromUserGesture) {
        triggerHaptic("light");
      }

      const duration = motionDuration(MOTION.exit, isReducedMotion);
      if (duration === 0) {
        translateY.value = HIDDEN_Y;
        completeHide();
        return;
      }

      translateY.value = withTiming(
        HIDDEN_Y,
        {
          duration,
          easing: Easing.in(Easing.cubic),
        },
        (finished) => {
          if (finished) {
            runOnJS(completeHide)();
          }
        },
      );
    },
    [clearHideTimer, completeHide, isReducedMotion, translateY],
  );

  const scheduleHideTimer = useCallback(() => {
    clearHideTimer();
    timerRef.current = setTimeout(() => {
      handleClose(false);
    }, AUTO_HIDE_MS);
  }, [clearHideTimer, handleClose]);

  useEffect(() => {
    if (visible) {
      isClosingRef.current = false;
      setShouldRender(true);
      triggerHaptic(type === "damage" ? "warning" : "medium");

      const enterDuration = motionDuration(MOTION.modal, isReducedMotion);
      if (enterDuration === 0) {
        translateY.value = REST_Y;
      } else {
        translateY.value = HIDDEN_Y;
        translateY.value = withTiming(REST_Y, {
          ...SPRING_MODAL,
          duration: enterDuration,
        });
      }

      scheduleHideTimer();
      return () => clearHideTimer();
    }

    if (shouldRender) {
      handleClose(false);
    }
    return undefined;
  }, [
    visible,
    type,
    isReducedMotion,
    shouldRender,
    translateY,
    scheduleHideTimer,
    clearHideTimer,
    handleClose,
  ]);

  const dismissByGesture = useCallback(() => {
    handleClose(true);
  }, [handleClose]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-6, 6])
        .onBegin(() => {
          dragStartY.value = REST_Y;
          runOnJS(clearHideTimer)();
        })
        .onUpdate((event) => {
          translateY.value =
            dragStartY.value + clampDismissTranslateY(event.translationY);
        })
        .onEnd((event) => {
          if (shouldDismissSwipe(event.translationY, event.velocityY)) {
            runOnJS(dismissByGesture)();
            return;
          }
          const duration = motionDuration(MOTION.press, isReducedMotion);
          if (duration === 0) {
            translateY.value = REST_Y;
          } else {
            translateY.value = withTiming(REST_Y, { duration });
          }
          runOnJS(scheduleHideTimer)();
        }),
    [
      clearHideTimer,
      dismissByGesture,
      dragStartY,
      isReducedMotion,
      scheduleHideTimer,
      translateY,
    ],
  );

  const tapGesture = useMemo(
    () =>
      Gesture.Tap()
        .maxDuration(250)
        .onEnd((_event, success) => {
          if (success) {
            runOnJS(dismissByGesture)();
          }
        }),
    [dismissByGesture],
  );

  const combinedGesture = useMemo(
    () => Gesture.Exclusive(panGesture, tapGesture),
    [panGesture, tapGesture],
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!shouldRender) return null;

  return (
    <GestureDetector gesture={combinedGesture}>
      <Animated.View
        accessibilityRole="alert"
        accessibilityHint="Deslize para cima ou toque para dispensar"
        style={[
          styles.container,
          {
            backgroundColor: colors.surface,
            borderColor: config.color,
          },
          animatedStyle,
        ]}
      >
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: iconChip.backgroundColor,
              borderColor: iconChip.borderColor,
            },
          ]}
        >
          <Ionicons name={config.icon} size={24} color={iconChip.color} />
        </View>

        <View style={styles.content}>
          <Text style={[styles.title, { color: config.color }]}>
            {config.title}
          </Text>

          <Text style={[styles.message, { color: colors.text }]}>
            <Text style={{ fontWeight: "bold" }}>{source}</Text> usou{" "}
            <Text style={{ fontWeight: "bold", fontStyle: "italic" }}>
              {skill}
            </Text>
          </Text>

          {/* Só mostra valor se for maior que 0 (para evitar "+0 PV") */}
          {value > 0 && (
            <Text style={[styles.valueText, { color: config.color }]}>
              {config.prefix}
              {value} PV
            </Text>
          )}
        </View>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 20,
    right: 20,
    zIndex: 9999,
    borderRadius: 12,
    flexDirection: "row",
    overflow: "hidden",
    borderWidth: 2,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  iconBox: {
    width: 50,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
    padding: 12,
    justifyContent: "center",
  },
  title: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 4,
  },
  message: {
    fontSize: 14,
    marginBottom: 4,
  },
  valueText: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "right",
    position: "absolute",
    right: 12,
    top: 12,
  },
});

import { chipFor, chipWith, MOTION } from "@/constants/design-tokens";
import { useTheme } from "@/context/ThemeContext";
import { motionDuration, SPRING_TAB, triggerHaptic, useIsReducedMotion } from "@/utils/motion";
import {
  computeSlidingPillTarget,
  resolveVisibleTabIndices,
  type TabLayoutRect,
} from "@/utils/motionMath";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface AnimatedTabBarProps extends BottomTabBarProps {
  role: "player" | "gm";
  badgeRoutes?: readonly string[];
}

interface TabBarItemProps {
  label: string;
  isFocused: boolean;
  hasBadge: boolean;
  badgeColor: string;
  badgeBorderColor: string;
  activeColor: string;
  inactiveColor: string;
  accessibilityLabel?: string;
  testID?: string;
  isReducedMotion: boolean;
  renderIcon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
  onPress: () => void;
  onLongPress: () => void;
  onMeasure: (rect: TabLayoutRect) => void;
}

const COLOR_TRANSITION_MS = 220;
const PILL_WIDTH = 52;
const PILL_HEIGHT = 30;
const ICON_SIZE = 22;

function TabBarItem({
  label,
  isFocused,
  hasBadge,
  badgeColor,
  badgeBorderColor,
  activeColor,
  inactiveColor,
  accessibilityLabel,
  testID,
  isReducedMotion,
  renderIcon,
  onPress,
  onLongPress,
  onMeasure,
}: TabBarItemProps) {
  const focusProgress = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    const duration = motionDuration(COLOR_TRANSITION_MS, isReducedMotion);
    if (duration === 0) {
      focusProgress.value = isFocused ? 1 : 0;
      return;
    }
    focusProgress.value = withTiming(isFocused ? 1 : 0, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [isFocused, isReducedMotion, focusProgress]);

  const iconMotionStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(focusProgress.value, [0, 1], [0, -1]) },
      { scale: interpolate(focusProgress.value, [0, 0.55, 1], [1, 1.1, 1.04]) },
    ],
  }));

  const activeGlyphStyle = useAnimatedStyle(() => ({
    opacity: focusProgress.value,
  }));

  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(focusProgress.value, [0, 1], [inactiveColor, activeColor]),
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      onLayout={(event) => {
        const { x, width } = event.nativeEvent.layout;
        onMeasure({ x, width });
      }}
      style={[
        styles.tabButton,
        Platform.OS === "web" ? ({ cursor: "pointer" } as object) : undefined,
      ]}
    >
      <View style={styles.iconSlot}>
        <Animated.View style={[styles.glyphBox, iconMotionStyle]}>
          <View style={styles.glyphCenter}>
            {renderIcon?.({ focused: false, color: inactiveColor, size: ICON_SIZE })}
          </View>
          <Animated.View style={[styles.glyphOverlay, activeGlyphStyle]}>
            {renderIcon?.({ focused: true, color: activeColor, size: ICON_SIZE })}
          </Animated.View>
        </Animated.View>
        {hasBadge ? (
          <View
            style={[
              styles.badgeDot,
              { backgroundColor: badgeColor, borderColor: badgeBorderColor },
            ]}
          />
        ) : null}
      </View>
      <Animated.Text numberOfLines={1} style={[styles.label, labelStyle]}>
        {label}
      </Animated.Text>
    </Pressable>
  );
}

/**
 * Custom bottom tab bar with a sliding chipFill pill behind the active icon
 * and smooth icon/label color crossfade synchronized on Reanimated 4.
 */
export function AnimatedTabBar({
  state,
  descriptors,
  navigation,
  role,
  badgeRoutes,
}: AnimatedTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isReducedMotion = useIsReducedMotion();
  const [layouts, setLayouts] = useState<Record<number, TabLayoutRect>>({});

  const activeColor = role === "gm" ? colors.gmAccent : colors.primary;
  const activeChip =
    role === "gm" ? chipWith(colors, colors.gmAccent) : chipFor(colors, "primary");

  const { visibleRoutes, activeVisibleIndex } = resolveVisibleTabIndices(
    state.routes,
    descriptors as Record<string, { options?: Record<string, unknown> }>,
    state.index,
  );

  const layoutsRef = useRef<Record<number, TabLayoutRect>>({});
  const handleMeasure = useCallback((visibleIndex: number, rect: TabLayoutRect) => {
    const prev = layoutsRef.current[visibleIndex];
    if (prev && Math.abs(prev.x - rect.x) < 0.5 && Math.abs(prev.width - rect.width) < 0.5) {
      return;
    }
    layoutsRef.current = { ...layoutsRef.current, [visibleIndex]: rect };
    setLayouts(layoutsRef.current);
  }, []);

  const pillLeft = useSharedValue(0);
  const pillWidth = useSharedValue(0);
  const pillVisible = useSharedValue(0);
  const hasPositionedRef = useRef(false);

  useEffect(() => {
    const target = computeSlidingPillTarget(layouts, activeVisibleIndex, PILL_WIDTH);
    if (!target.ready) {
      pillVisible.value = 0;
      return;
    }

    if (!hasPositionedRef.current || isReducedMotion) {
      hasPositionedRef.current = true;
      pillLeft.value = target.left;
      pillWidth.value = target.width;
      pillVisible.value = 1;
      return;
    }

    pillVisible.value = 1;
    pillLeft.value = withSpring(target.left, SPRING_TAB);
    pillWidth.value = withTiming(target.width, {
      duration: MOTION.exit,
      easing: Easing.out(Easing.cubic),
    });
  }, [layouts, activeVisibleIndex, isReducedMotion, pillLeft, pillWidth, pillVisible]);

  const pillAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillLeft.value }, { scale: pillVisible.value }],
    width: pillWidth.value,
  }));

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 6),
        },
      ]}
    >
      <View style={styles.row}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activePill,
            {
              backgroundColor: activeChip.backgroundColor,
              borderColor: activeChip.borderColor,
            },
            pillAnimatedStyle,
          ]}
        />
        {visibleRoutes.map((route, visibleIndex) => {
          const descriptor = descriptors[route.key];
          const options = descriptor.options;
          const isFocused = state.routes[state.index]?.key === route.key;
          const label =
            typeof options.tabBarLabel === "string"
              ? options.tabBarLabel
              : typeof options.title === "string"
                ? options.title
                : route.name;

          const onPress = () => {
            triggerHaptic("selection");
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          return (
            <TabBarItem
              key={route.key}
              label={label}
              isFocused={isFocused}
              hasBadge={Boolean(badgeRoutes?.includes(route.name))}
              badgeColor={colors.success}
              badgeBorderColor={colors.surface}
              activeColor={activeColor}
              inactiveColor={colors.textSecondary}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={options.tabBarButtonTestID}
              isReducedMotion={isReducedMotion}
              renderIcon={options.tabBarIcon}
              onPress={onPress}
              onLongPress={onLongPress}
              onMeasure={(rect) => handleMeasure(visibleIndex, rect)}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingTop: 8,
  },
  row: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
  },
  activePill: {
    position: "absolute",
    top: 3,
    left: 0,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    borderWidth: 1,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 2,
    minHeight: 46,
  },
  iconSlot: {
    position: "relative",
    height: PILL_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeDot: {
    position: "absolute",
    top: 2,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  glyphBox: {
    width: ICON_SIZE + 4,
    height: ICON_SIZE + 4,
    alignItems: "center",
    justifyContent: "center",
  },
  glyphCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  glyphOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 2,
    textAlign: "center",
  },
});

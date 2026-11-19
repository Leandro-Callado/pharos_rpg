import { buttonStyle, gmButton, type Palette } from "@/constants/design-tokens";

export function campaignAccentColor(colors: Palette, isGm: boolean): string {
  return isGm ? colors.gmAccent : colors.primary;
}

export function campaignButtonStyle(
  colors: Palette,
  isGm: boolean,
  variant: "solid" | "ghost" | "disabled",
) {
  return isGm
    ? gmButton(colors, variant)
    : buttonStyle(colors, "primary", variant);
}

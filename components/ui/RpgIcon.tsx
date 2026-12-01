import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

/**
 * Ícones de época que as fontes de ícones não têm. Desenhados em 24×24, cheios,
 * no mesmo peso visual dos MaterialCommunityIcons usados ao lado deles.
 */
const CUSTOM_ICONS = {
  // Pistola de pederneira, de perfil: cano com boca reforçada, cão curvo,
  // cabo curvo terminado em pomo redondo.
  flintlock: (color: string) => (
    <>
      <Rect x={9.6} y={7.2} width={11.4} height={2.4} rx={0.8} fill={color} />
      <Rect x={20.2} y={6.5} width={2.2} height={3.8} rx={0.7} fill={color} />
      <Path d="M9.6 9.2H17.8L17.2 10.6H9.6Z" fill={color} />
      <Path
        d="M12.6 7H8.2C6.6 7 5.6 8 5.2 9.6L3.2 16.6L6.6 17.6L8.6 12.6H12.6Z"
        fill={color}
      />
      <Circle cx={4.2} cy={18.4} r={2.5} fill={color} />
      <Path
        d="M8.8 7.2C7.6 6.6 7 5.2 7.5 3.8L8.9 3.7C8.6 4.9 9.1 6 10.2 6.6Z"
        fill={color}
      />
      <Rect x={10.4} y={5.2} width={1.1} height={2.2} rx={0.4} fill={color} />
      <Path
        d="M9.4 12.4C9.2 15.2 12.4 15.4 12.6 12.4"
        stroke={color}
        strokeWidth={1.3}
        fill="none"
        strokeLinecap="round"
      />
      <Path d="M10.6 12.4V14" stroke={color} strokeWidth={1.2} strokeLinecap="round" />
    </>
  ),
  // Polvarinho: chifre de pólvora com tampa, bico e alça.
  "powder-horn": (color: string) => (
    <>
      <Path
        d="M3.2 15.6C3.6 9.6 9.4 5.1 17.6 4.2L18 6.2C11.6 7.6 8.1 11.4 8.4 16.6Z"
        fill={color}
      />
      <Rect
        x={2.2}
        y={15.4}
        width={7.2}
        height={2.6}
        rx={1}
        fill={color}
        transform="rotate(-6 5.8 16.7)"
      />
      <Rect x={17.4} y={3.6} width={3.6} height={2.4} rx={0.8} fill={color} transform="rotate(-14 19.2 4.8)" />
      <Path
        d="M5.4 18.6C7.8 22.4 17.8 20.4 20.6 6.6"
        stroke={color}
        strokeWidth={1.2}
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  // Balas de chumbo redondas, empilhadas.
  "lead-shot": (color: string) => (
    <>
      <Circle cx={7.5} cy={16} r={4.2} fill={color} />
      <Circle cx={16.5} cy={16} r={4.2} fill={color} />
      <Circle cx={12} cy={8.2} r={4.2} fill={color} />
    </>
  ),
  // Besta vista de cima: arco, corda e coronha.
  crossbow: (color: string) => (
    <>
      <Path
        d="M2.6 10.4C6 5.6 18 5.6 21.4 10.4"
        stroke={color}
        strokeWidth={2.2}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M2.8 10.4 12 13.6 21.2 10.4"
        stroke={color}
        strokeWidth={1}
        fill="none"
        strokeLinejoin="round"
      />
      <Rect x={10.8} y={3.2} width={2.4} height={18} rx={1.1} fill={color} />
      <Rect x={9.2} y={16.4} width={5.6} height={1.6} rx={0.8} fill={color} />
    </>
  ),
} satisfies Record<string, (color: string) => React.ReactNode>;

export type CustomIconName = keyof typeof CUSTOM_ICONS;
type MaterialIconName = keyof typeof MaterialCommunityIcons.glyphMap;

/** Ícone próprio (CUSTOM_ICONS) ou nome de um MaterialCommunityIcons; erro de digitação não compila. */
export type RpgIconName = CustomIconName | MaterialIconName;

const isCustomIcon = (name: RpgIconName): name is CustomIconName =>
  Object.prototype.hasOwnProperty.call(CUSTOM_ICONS, name);

interface RpgIconProps {
  name: RpgIconName;
  size: number;
  color: string;
}

export const RpgIcon = ({ name, size, color }: RpgIconProps) => {
  if (isCustomIcon(name)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
        {CUSTOM_ICONS[name](color)}
      </Svg>
    );
  }
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
};

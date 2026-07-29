export const colors = {
  background: "#F2FBFC",
  surface: "#FFFFFF",
  surfaceMuted: "#E3F6F7",
  surfaceStrong: "#CDECEF",
  primary: "#087E8B",
  primaryPressed: "#05606A",
  primarySoft: "#D9F3F5",
  accent: "#F5B942",
  accentSoft: "#FFF3D2",
  ink: "#0E343A",
  text: "#244C52",
  textMuted: "#59767B",
  border: "#D1E8EA",
  borderStrong: "#ABD3D7",
  success: "#167A5A",
  successSoft: "#DDF4E9",
  warning: "#9A570B",
  warningSoft: "#FFF3D2",
  danger: "#BD3F46",
  dangerSoft: "#FFE7E5",
  info: "#277AB6",
  infoSoft: "#E2F2FC",
  overlay: "rgba(4, 37, 42, 0.58)",
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const shadow = {
  card: {
    shadowColor: "#075966",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 2,
  },
  raised: {
    shadowColor: "#075966",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 7,
  },
} as const;

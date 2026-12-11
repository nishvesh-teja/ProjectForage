const palette = {
  primary: "#7C7AFD",
  "primary-container": "#7672F7",
  "on-primary": "#FFFFFF",
  "on-primary-container": "#F6F4FF",
  secondary: "#A78BFA",
  "secondary-container": "#34244F",
  tertiary: "#22D3EE",
  "tertiary-container": "#083344",
  surface: "#111827",
  "surface-container-lowest": "#05070B",
  "surface-container-low": "#0B1018",
  "surface-container": "#101620",
  "surface-container-high": "#252A36",
  "surface-container-highest": "#303542",
  "surface-bright": "#1F2937",
  "surface-dim": "#070B12",
  background: "#03060B",
  outline: "#7C8494",
  "outline-variant": "#303747",
  "border-subtle": "#151B27",
  "border-accent": "#6366F1",
  "border-prominent": "#7C7AFD",
  "electric-indigo-glow": "#4F46E5",
  "status-active": "#10B981",
  "status-suggested": "#38BDF8",
  "status-saved": "#A855F7",
  "status-completed": "#6366F1",
  "status-dismissed": "#64748B",
  slate: {
    50: "#F8FAFC",
    100: "#F1F5F9",
    200: "#E2E8F0",
    300: "#CBD5E1",
    400: "#94A3B8",
    500: "#64748B",
    600: "#475569",
    700: "#334155",
    800: "#1E293B",
    850: "#121824",
    900: "#0B111C",
    950: "#03060B"
  }
};

module.exports = {
  darkMode: "class",
  content: ["./public/**/*.{html,js}"],
  theme: {
    extend: {
      colors: palette,
      borderRadius: {
        DEFAULT: "0.125rem",
        lg: "0.25rem",
        xl: "0.5rem",
        full: "0.75rem"
      },
      spacing: Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`spacing-${i + 1}`, `${(i + 1) * 0.25}rem`]).concat([
        ["gutter-mobile", "1rem"],
        ["gutter-desktop", "1.5rem"],
        ["container-max", "1440px"]
      ])),
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"]
      },
      fontSize: {
        "headline-xl": ["40px", { lineHeight: "48px", letterSpacing: "0", fontWeight: "700" }],
        "headline-lg": ["28px", { lineHeight: "36px", letterSpacing: "0", fontWeight: "600" }],
        "headline-md": ["20px", { lineHeight: "28px", letterSpacing: "0", fontWeight: "600" }],
        "headline-sm": ["16px", { lineHeight: "24px", letterSpacing: "0", fontWeight: "600" }],
        "headline-lg-mobile": ["24px", { lineHeight: "32px", letterSpacing: "0", fontWeight: "600" }],
        "headline-xl-mobile": ["32px", { lineHeight: "40px", letterSpacing: "0", fontWeight: "700" }],
        "body-lg": ["16px", { lineHeight: "26px", letterSpacing: "0", fontWeight: "400" }],
        "body-md": ["14px", { lineHeight: "22px", letterSpacing: "0", fontWeight: "400" }],
        "body-sm": ["12px", { lineHeight: "18px", letterSpacing: "0", fontWeight: "400" }],
        "code-md": ["13px", { lineHeight: "20px", letterSpacing: "0", fontWeight: "500" }],
        "label-md": ["11px", { lineHeight: "16px", letterSpacing: "0.12em", fontWeight: "500" }],
        "label-sm": ["9px", { lineHeight: "12px", letterSpacing: "0.14em", fontWeight: "500" }]
      }
    }
  }
};

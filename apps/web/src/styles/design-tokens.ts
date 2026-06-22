/* ═══════════════════════════════════════════
   AI Panel Studio — 思辨空间 Design Tokens
   ═══════════════════════════════════════════ */

// ── Colors ──
export const colors = {
  // Backgrounds (light → dark for depth)
  page:       "#FBF9F5",
  surface:    "#F4F1EB",
  elevated:   "#EDEAE4",

  // Text
  ink:        "#1C2128",
  charcoal:   "#5A5F68",
  ash:        "#9499A2",

  // Accent
  crimson:    "#C44953",
  crimsonBg:  "#FDF2F3",
  gold:       "#B88A3B",
  goldBg:     "#FCF7EE",

  // Functional
  sage:       "#4F8A7B",
  rust:       "#C4704F",
  slate:      "#6B7B8D",

  // Dividers
  rule:       "#E6E2DA",
  ruleBold:   "#D5D0C7",

  // Expert identity colors (desaturated for harmony)
  expert: ["#3B6FD4","#D4454F","#3B9E7A","#D4932E","#7C3AED","#D45282"],
};

// ── Typography ──
const fontStack = (specific: string, fallback = "Inter, PingFang SC, system-ui, sans-serif") =>
  `${specific}, ${fallback}`;

export const typography = {
  display: { fontFamily: fontStack("Noto Serif SC, Georgia"), fontSize: 18, fontWeight: 700, lineHeight: 1.3, letterSpacing: "-0.3px" } as React.CSSProperties,
  h2:      { fontFamily: fontStack("Noto Serif SC, Georgia"), fontSize: 20, fontWeight: 700, lineHeight: 1.3 } as React.CSSProperties,
  heading: { fontFamily: fontStack("Inter"), fontSize: 13, fontWeight: 600, lineHeight: 1.3, letterSpacing: "0.5px", textTransform: "uppercase", color: colors.ash } as React.CSSProperties,
  body:    { fontFamily: fontStack("Inter"), fontSize: 14, fontWeight: 400, lineHeight: 1.65 } as React.CSSProperties,
  bodySm:  { fontFamily: fontStack("Inter"), fontSize: 13, fontWeight: 400, lineHeight: 1.5 } as React.CSSProperties,
  caption: { fontFamily: fontStack("Inter"), fontSize: 12, fontWeight: 400, lineHeight: 1.4 } as React.CSSProperties,
  mono:    { fontFamily: fontStack("JetBrains Mono, Fira Code, monospace"), fontSize: 12, fontWeight: 500, lineHeight: 1.4 } as React.CSSProperties,
};

export const font = {
  display: fontStack("Noto Serif SC, Georgia"),
  body:    fontStack("Inter"),
  mono:    fontStack("JetBrains Mono, Fira Code, monospace"),
};

// ── Spacing (8px grid) ──
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, "2xl": 36 };

// ── Shadows ──
export const shadow = {
  sm: "0 1px 2px rgba(28,33,40,0.05)",
  md: "0 1px 3px rgba(28,33,40,0.07)",
};

// ── Radius ──
export const radius = { sm: 4, md: 6, lg: 8, full: "50%" as const };

// ── Borders ──
export const border = { thin: `1px solid ${colors.rule}`, bold: `1px solid ${colors.ruleBold}` };

// ── Animation ──
export const ease = { out: "cubic-bezier(0.16, 1, 0.3, 1)", inOut: "cubic-bezier(0.65, 0, 0.35, 1)" };
export const duration = { fast: "150ms", normal: "250ms", slow: "400ms" };

// ── Layout ──
export const layout = { topBarH: 48, leftW: 220, rightW: 260, maxReadWidth: "72ch" };

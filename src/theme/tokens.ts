export const accents = {
  income: "#16A879", expense: "#E35D6A", transfer: "#5279E8", ai: "#9474E8",
};

// Glass tokens: translucent fills sit over the Backdrop gradient, so contrast is
// tuned against both the plain page colour and the tinted backdrop.
export const palettes = {
  light: {
    page: "#F6F5FA", surface: "#FFFFFF", ink: "#15171C", muted: "#717784",
    secondary: "#606672", line: "#E4E2EC", accent: "#15171C", tint: "#ECEAF4",
    incomeText: "#087454", expenseText: "#AC3547", aiText: "#6142AE", transferText: "#3256AF",
    incomeWash: "#DDF4EB", expenseWash: "#FCE8EC", aiWash: "#EEE9FD", accountWash: "#E8EEFD",
    glass: "rgba(255,255,255,0.64)", glassStrong: "rgba(255,255,255,0.9)", glassBorder: "rgba(255,255,255,0.95)",
    glassEdge: "rgba(76,63,191,0.12)", glassShadow: "#3B2F8F", field: "rgba(76,63,191,0.06)", hairline: "rgba(21,23,28,0.08)",
    navFill: "rgba(255,255,255,0.56)", navSolid: "rgba(255,255,255,0.94)", fabFill: "rgba(148,116,232,0.2)", fabSolid: "rgba(240,235,254,0.95)",
    ring: "rgba(255,255,255,0.7)",
    brand: "#6254E0", brandEnd: "#4F6BE8", brandText: "#4C3FBF", brandSoft: "rgba(98,84,224,0.12)", onBrand: "#FFFFFF",
    backdrop: { lavender: "#E5DEFB", blue: "#D6E5FC", champagne: "#F8EBD8", mint: "#D9F2E8", strength: 0.95 },
    hero: ["#E4DBFA", "#D5E5FC", "#F8EBD9"], heroVeil: "rgba(255,255,255,0.32)", heroGlow: 0.7,
  },
  dark: {
    page: "#0E0F13", surface: "#1C1E24", ink: "#F5F5F7", muted: "#9296A1",
    secondary: "#ADB1BD", line: "#2D2F39", accent: "#F5F5F7", tint: "#2A2C35",
    incomeText: "#69D8B3", expenseText: "#FF99A6", aiText: "#C3ABFF", transferText: "#A5BAFF",
    incomeWash: "#16362D", expenseWash: "#3C242C", aiWash: "#322944", accountWash: "#222D46",
    glass: "rgba(255,255,255,0.07)", glassStrong: "rgba(255,255,255,0.13)", glassBorder: "rgba(255,255,255,0.06)",
    glassEdge: "rgba(255,255,255,0.11)", glassShadow: "#000000", field: "rgba(255,255,255,0.07)", hairline: "rgba(255,255,255,0.09)",
    navFill: "rgba(26,27,34,0.58)", navSolid: "rgba(28,29,36,0.95)", fabFill: "rgba(148,116,232,0.26)", fabSolid: "rgba(48,40,76,0.96)",
    ring: "rgba(255,255,255,0.14)",
    brand: "#7766EE", brandEnd: "#5B76EE", brandText: "#B9AEFF", brandSoft: "rgba(139,124,247,0.22)", onBrand: "#FFFFFF",
    backdrop: { lavender: "#2B2255", blue: "#1B2C52", champagne: "#3A2E24", mint: "#15332E", strength: 0.9 },
    hero: ["#33286A", "#1E3562", "#3A2F28"], heroVeil: "rgba(255,255,255,0.04)", heroGlow: 0.1,
  },
};
export const layout = { small: 8, gap: 16, inset: 20, cardRadius: 22, controlRadius: 14, touch: 48, maxWidth: 640 };

// Stored as a hex colour in the database; the gradients are purely presentational.
export const accountColours = [
  { name:"Blue", colour:"#5279E8", light:"#E3EBFD", light2:"#ECE6FB", dark:"#202C4A", dark2:"#2A2748" },
  { name:"Mint", colour:"#16A879", light:"#DCF3EA", light2:"#E2EEFB", dark:"#173631", dark2:"#1D2C45" },
  { name:"Lavender", colour:"#9474E8", light:"#EAE4FC", light2:"#F7EBDD", dark:"#302850", dark2:"#3A2F2B" },
  { name:"Rose", colour:"#E35D6A", light:"#FCE6EB", light2:"#F8EBDD", dark:"#3B2430", dark2:"#3A2D2A" },
  { name:"Champagne", colour:"#C08945", light:"#F7EBDA", light2:"#EEE7F8", dark:"#38302A", dark2:"#2C2A45" },
];

// Soft pastel pairs for category icons: [wash, glyph colour] for each theme.
export const categoryTones = {
  light: [["#EAE5FB","#5B49C4"],["#E1EBFC","#2F58B3"],["#DDF3EA","#0A7556"],["#F6ECDB","#8A5F1D"],
    ["#FBE6EA","#AA3447"],["#FDE9DD","#A4502A"],["#DDF1F7","#1B6F85"],["#E6F0DD","#4B6B25"]],
  dark: [["#2D2650","#C1B5FF"],["#1F2E4D","#9DB8FF"],["#173630","#7FDDBB"],["#3A3125","#E6C38A"],
    ["#3D2430","#FF9FB0"],["#3E2A22","#FFB591"],["#183540","#7FD0E6"],["#2A3520","#B5D98A"]],
} as const;
export const font = { regular: "Inter_400Regular", strong: "Inter_600SemiBold", display: "Inter_700Bold" };

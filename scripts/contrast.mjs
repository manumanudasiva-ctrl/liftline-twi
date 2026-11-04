const tokens = {
  bg: "#0B0B0D",
  surface: "#141417",
  surface2: "#1C1C21",
  primary: "#F5F5F4",
  secondary: "#A1A1AA",
  muted: "#8B8B94",
  accent: "#C6F36B",
  warning: "#FBBF24",
  danger: "#8F3D46",
  dangerForeground: "#F5F5F4",
  lifting: "#C6F36B",
  calisthenics: "#7DD3FC",
  cardio: "#FB923C",
  mobility: "#C4B5FD",
};

const textTokens = ["primary", "secondary", "muted", "accent", "warning", "dangerForeground", "lifting", "calisthenics", "cardio", "mobility"];
const surfaces = ["bg", "surface", "surface2"];

function channel(value) {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const [red, green, blue] = hex.match(/[a-f\d]{2}/gi).map((part) => Number.parseInt(part, 16));
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

function contrast(foreground, background) {
  const light = Math.max(luminance(foreground), luminance(background));
  const dark = Math.min(luminance(foreground), luminance(background));
  return (light + 0.05) / (dark + 0.05);
}

const rows = textTokens.flatMap((foreground) =>
  surfaces.map((background) => {
    const ratio = contrast(tokens[foreground], tokens[background]);
    return {
      foreground,
      background,
      ratio: `${ratio.toFixed(2)}:1`,
      result: ratio >= 4.5 ? "PASS" : "FAIL",
    };
  }),
);

const accentButtonRatio = contrast(tokens.bg, tokens.accent);
rows.push({
  foreground: "bg (button text)",
  background: "accent",
  ratio: `${accentButtonRatio.toFixed(2)}:1`,
  result: accentButtonRatio >= 4.5 ? "PASS" : "FAIL",
});

const dangerButtonRatio = contrast(tokens.dangerForeground, tokens.danger);
rows.push({
  foreground: "dangerForeground (button text)",
  background: "danger",
  ratio: `${dangerButtonRatio.toFixed(2)}:1`,
  result: dangerButtonRatio >= 4.5 ? "PASS" : "FAIL",
});

console.table(rows);

if (rows.some((row) => row.result === "FAIL")) {
  process.exitCode = 1;
}

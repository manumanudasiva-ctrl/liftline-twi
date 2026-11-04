const tokens = {
  bg: [11, 11, 13],
  surface: [20, 20, 23],
  surface2: [28, 28, 33],
  primary: [245, 245, 244],
  secondary: [161, 161, 170],
  muted: [139, 139, 148],
  accent: [198, 243, 107],
  warning: [251, 191, 36],
  danger: [143, 61, 70],
  dangerForeground: [245, 245, 244],
  lifting: [198, 243, 107],
  calisthenics: [125, 211, 252],
  cardio: [251, 146, 60],
  mobility: [196, 181, 253],
};

const textTokens = ["primary", "secondary", "muted", "accent", "warning", "dangerForeground", "lifting", "calisthenics", "cardio", "mobility"];
const surfaces = ["bg", "surface", "surface2"];

function channel(value) {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance([red, green, blue]) {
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

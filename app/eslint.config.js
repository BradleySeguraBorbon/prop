// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*"],
  },
  {
    // Preparación para modo oscuro: los colores se leen del tema activo, no de los tokens
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/theme/**"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["@/theme/tokens", "**/theme/tokens"],
          message: "Usa useTheme() o useStyles() de '@/theme' para colores y sombras.",
        }],
      }],
    },
  },
]);

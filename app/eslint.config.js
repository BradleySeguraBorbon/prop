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
      // Los íconos se resuelven por el campo "exports" del paquete, que el plugin import no lee
      "import/no-unresolved": ["error", { ignore: ["^@tabler/icons-react-native/"] }],
      "no-restricted-imports": ["error", {
        // El paquete completo de íconos pesa varios MB: se importan uno por uno en components/ui/icons.ts
        paths: [{
          name: "@tabler/icons-react-native",
          message: "Importa el ícono desde '@/components/ui' (agrégalo en components/ui/icons.ts).",
        }],
        patterns: [{
          group: ["@/theme/tokens", "**/theme/tokens"],
          message: "Usa useTheme() o useStyles() de '@/theme' para colores y sombras.",
        }],
      }],
    },
  },
]);

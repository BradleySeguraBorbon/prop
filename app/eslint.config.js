// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

// El paquete completo de íconos pesa varios MB: se importan uno por uno en components/ui/icons.ts
const iconsRestriction = {
  name: "@tabler/icons-react-native",
  message: "Importa el ícono desde '@/components/ui' (agrégalo en components/ui/icons.ts).",
};

// Preparación para modo oscuro: los colores se leen del tema activo, no de los tokens
const tokensRestriction = {
  group: ["@/theme/tokens", "**/theme/tokens"],
  message: "Usa useTheme() o useStyles() de '@/theme' para colores y sombras.",
};

// El proveedor del mapa vive solo en components/ui/map, para poder cambiarlo sin tocar las pantallas
const mapRestriction = {
  group: ["@maplibre/*", "react-native-maps", "react-native-maps/*"],
  message: "Usa MapView y MapMarker de '@/components/ui'.",
};

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*"],
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/theme/**"],
    rules: {
      // Los íconos se resuelven por el campo "exports" del paquete, que el plugin import no lee
      "import/no-unresolved": ["error", { ignore: ["^@tabler/icons-react-native/"] }],
      "no-restricted-imports": ["error", {
        paths: [iconsRestriction],
        patterns: [tokensRestriction, mapRestriction],
      }],
    },
  },
  {
    files: ["src/components/ui/map/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: [iconsRestriction],
        patterns: [tokensRestriction],
      }],
    },
  },
]);

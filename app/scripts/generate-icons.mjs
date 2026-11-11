// Genera los íconos y el splash a partir del logo (assets/brand/logo.svg y logo-mono.svg).
// Uso: npm run icons. Después hay que recompilar la app: los íconos y el splash son nativos.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

import { colors } from '../src/theme/tokens.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const brandDir = `${root}assets/brand/`;
const outDir = `${root}assets/images/`;

const SIZE = 1024;
// El ícono adaptable de Android recorta con una máscara: el símbolo debe quedar dentro del 66% central
const ADAPTIVE_SCALE = 0.72;

const logo = await readFile(`${brandDir}logo.svg`);
const logoMono = await readFile(`${brandDir}logo-mono.svg`);

// Fondo de marca: degradado diagonal entre dos tonos de la escala del tema
const background = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${colors.brand[400]}"/>
      <stop offset="1" stop-color="${colors.brand[600]}"/>
    </linearGradient></defs>
    <rect width="${SIZE}" height="${SIZE}" fill="url(#g)"/>
  </svg>`,
);

// Símbolo a un tamaño dado, centrado en un lienzo transparente de SIZE x SIZE
async function symbol(svg, scale) {
  const side = Math.round(SIZE * scale);
  const glyph = await sharp(svg, { density: 384 }).resize(side, side).png().toBuffer();
  return sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: glyph, gravity: 'center' }])
    .png()
    .toBuffer();
}

// Splash: el logo en color de marca sobre un círculo blanco, como en la bienvenida. En blanco
// directo sobre el fondo de marca, el techo inferior (a media opacidad) casi no se veía (QA-20)
const logoOnWhite = Buffer.from(logo.toString().replaceAll('#fff', colors.brand[500]));
const SPLASH_LOGO_SCALE = 0.62;
async function splashIcon() {
  const circle = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2}" fill="#fff"/></svg>`,
  );
  return sharp(circle)
    .composite([{ input: await symbol(logoOnWhite, SPLASH_LOGO_SCALE) }])
    .png()
    .toBuffer();
}

const backgroundPng = await sharp(background).png().toBuffer();
const symbolFull = await symbol(logo, 1);
// Sin canal alfa: la App Store rechaza íconos con transparencia
const iconPng = await sharp(backgroundPng).composite([{ input: symbolFull }]).flatten().removeAlpha().png().toBuffer();

const files = {
  // iOS y tiendas: cuadrado completo y sin transparencia (el sistema aplica las esquinas)
  'icon.png': iconPng,
  'android-icon-background.png': backgroundPng,
  'android-icon-foreground.png': await symbol(logo, ADAPTIVE_SCALE),
  'android-icon-monochrome.png': await symbol(logoMono, ADAPTIVE_SCALE),
  // El fondo del splash lo pone app.json; aquí va el círculo blanco con el logo
  'splash-icon.png': await splashIcon(),
  'favicon.png': await sharp(iconPng).resize(196, 196).png().toBuffer(),
};

for (const [name, buffer] of Object.entries(files)) {
  await sharp(buffer).toFile(`${outDir}${name}`);
  console.log(`assets/images/${name}`);
}

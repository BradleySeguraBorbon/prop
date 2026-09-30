import { createApp } from './app.js';
import { env } from './env.js';

// 0.0.0.0: el teléfono con Expo Go la alcanza por la IP de la PC en la red local
createApp().listen(env.PORT, '0.0.0.0', () => {
  console.log(`Prop API listening on port ${env.PORT}`);
});

const { withMainActivity } = require('expo/config-plugins');

const MARKER = '// prop: keep the latest intent';

// Cuando Android reinicia el proceso de una app en segundo plano y le entrega un enlace, lo hace con
// onNewIntent antes de que JavaScript esté listo y React Native descarta el evento. Guardar el intent
// nuevo hace que getInitialURL devuelva el enlace y Expo Router abra la ruta.
module.exports = function withNewIntentFix(config) {
  return withMainActivity(config, (mod) => {
    const { language, contents } = mod.modResults;
    if (language !== 'kt') throw new Error('withNewIntentFix solo soporta MainActivity en Kotlin');
    if (contents.includes(MARKER)) return mod;

    const override = `
  ${MARKER}
  override fun onNewIntent(intent: Intent) {
    setIntent(intent)
    super.onNewIntent(intent)
  }
`;
    let next = contents.replace(/class MainActivity[^{]*\{/, (head) => `${head}${override}`);
    if (!next.includes('import android.content.Intent')) {
      next = next.replace('import android.os.Build', 'import android.content.Intent\nimport android.os.Build');
    }
    mod.modResults.contents = next;
    return mod;
  });
};

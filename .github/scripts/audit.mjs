// Fails on high or critical vulnerabilities in the production dependencies of the current folder,
// except the advisories accepted below. Run it from app/: node ../.github/scripts/audit.mjs
import { execSync } from 'node:child_process';

// Each one needs a major upgrade of Expo or react-native-svg. Remove it when that upgrade fixes it.
const ACCEPTED = {
  'GHSA-qr28-fpjm-wq7f': 'decode-uri-component, through expo-router: slow decoding of a crafted link in the app',
  'GHSA-42h4-gpjh-8xhf': 'domutils, through react-native-svg: the app only renders its own SVGs',
  'GHSA-67qx-9g9r-35qr': 'domutils, through react-native-svg: the app does not parse feeds',
};

let output;
try {
  output = execSync('npm audit --omit=dev --json', { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
} catch (error) {
  // npm exits with an error when it finds anything, and still prints the report
  output = error.stdout;
}

const { vulnerabilities } = JSON.parse(output);
// Without a report there is nothing to trust: fail instead of passing
if (!vulnerabilities) throw new Error(`npm audit gave no report: ${output}`);

const found = new Map();
for (const { via } of Object.values(vulnerabilities)) {
  // Strings in "via" point to another package of the report, which lists the advisory itself
  for (const advisory of via) {
    if (typeof advisory === 'object' && ['high', 'critical'].includes(advisory.severity)) {
      found.set(advisory.url.split('/').pop(), `${advisory.severity} ${advisory.name}: ${advisory.title} (${advisory.url})`);
    }
  }
}

for (const id of Object.keys(ACCEPTED)) {
  if (!found.has(id)) console.log(`NOTE  ${id} is no longer reported: remove it from the accepted list`);
}
for (const [id, description] of found) {
  console.log(`${id in ACCEPTED ? 'ACCEPTED' : 'FAIL    '}  ${description}`);
  if (!(id in ACCEPTED)) process.exitCode = 1;
}

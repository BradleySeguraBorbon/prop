// Looks for secrets, private files, conflict markers and very large files before a commit or push.
// Read-only. Prints where each problem is, never the secret. Exits with 1 if something must be solved.
//
// node check-files.mjs <path>...           changes in these files, staged or not
// node check-files.mjs --range <a>..<b>    every commit in the range
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { parseArgs, parseEnv } from 'node:util';

const LARGE_BYTES = 5 * 1024 * 1024;
const PRIVATE_FILE = /(^|\/)\.env(\.(?!example$)[^/]*)?$|\.(jks|keystore|p8|p12|pem|key|mobileprovision)$/i;
const SECRETS = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Supabase secret key', /\bsb_secret_[\w-]{10,}/],
  ['Google API key', /\bAIza[\w-]{30,}/],
  ['Google client secret', /\bGOCSPX-[\w-]{20,}/],
  ['GitHub token', /\b(gh[pousr]_\w{30,}|github_pat_\w{30,})/],
  ['API key', /\bsk-[\w-]{20,}/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['password in a connection string', /\b(postgres(ql)?|mysql|mongodb(\+srv)?|redis):\/\/[^\s:/@]+:[^\s@[<{$]+@/],
];

const { values: options, positionals } = parseArgs({ allowPositionals: true, options: { range: { type: 'string' } } });
const git = (...args) =>
  execFileSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
const list = (text) => text.split('\0').filter(Boolean);

function fail(message) {
  console.error(message);
  process.exit(2);
}

if (Boolean(options.range) === positionals.length > 0) fail('Give either paths or --range <a>..<b>.');
if (options.range?.startsWith('-')) fail('Invalid range.');
process.chdir(git('rev-parse', '--show-toplevel').trim());

// Values from local .env files that must never reach git. Public keys are left out
const localSecrets = list(git('ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--', ':(glob)**/.env*', ':(exclude,glob)**/node_modules/**'))
  .flatMap((file) => Object.entries(parseEnv(readFileSync(file, 'utf8'))))
  .filter(([key, value]) => /KEY|SECRET|PASSWORD|TOKEN/.test(key) && !/PUBLIC|PUBLISHABLE/.test(key) && value.length >= 8);

const blocks = new Set();
const warnings = new Set();

function checkLine(file, number, text) {
  const where = `${file}:${number}`;
  for (const [name, pattern] of SECRETS) if (pattern.test(text)) blocks.add(`${where} looks like a ${name}`);
  for (const [key, value] of localSecrets) if (text.includes(value)) blocks.add(`${where} contains the local value of ${key}`);
  for (const [token] of text.matchAll(/\beyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g)) {
    let role;
    try {
      role = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).role;
    } catch {
      // Not a real token
    }
    if (role === 'service_role') blocks.add(`${where} contains a Supabase service_role key`);
    else warnings.add(`${where} contains a token`);
  }
  if (/^(<{7}|>{7})( |$)/.test(text)) blocks.add(`${where} has a conflict marker`);
}

function checkDiff(diff) {
  let file = null;
  let number = 0;
  let inHeader = true;
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) {
      inHeader = true;
      file = null;
    } else if (inHeader && line.startsWith('+++ ')) {
      file = line === '+++ /dev/null' ? null : line.slice(6).replace(/\t$/, '');
    } else if (line.startsWith('@@')) {
      inHeader = false;
      number = Number(line.match(/\+(\d+)/)[1]);
    } else if (!inHeader && file && line.startsWith('+')) {
      checkLine(file, number++, line.slice(1).replace(/\r$/, ''));
    }
  }
}

const checkSize = (file, bytes) => {
  if (bytes > LARGE_BYTES) warnings.add(`${file} is ${(bytes / 1024 / 1024).toFixed(1)} MB`);
};

let files;
if (options.range) {
  try {
    files = [...new Set(list(git('log', '-z', '--format=', '--name-only', '--diff-filter=d', '--no-renames', '-m', options.range, '--')).map((f) => f.trim()))];
    checkDiff(git('log', '-p', '-U0', '--format=', '--no-renames', '--no-ext-diff', '--no-textconv', '-m', options.range, '--'));
  } catch (error) {
    fail(`Can't read ${options.range}: ${error.stderr || error.message}`);
  }
  const end = options.range.split('..').pop() || 'HEAD';
  for (const row of list(git('ls-tree', '-r', '-l', '-z', '--full-tree', end))) {
    const [, size, file] = row.match(/^\S+ \S+ \S+\s+(\S+)\t(.*)$/s) ?? [];
    if (files.includes(file)) checkSize(file, Number(size));
  }
} else {
  const paths = positionals.map((path) => `:(top,literal)${path.replaceAll('\\', '/').replace(/^\.\//, '')}`);
  const tracked = list(git('diff', 'HEAD', '-z', '--name-only', '--no-renames', '--', ...paths));
  const added = list(git('ls-files', '-z', '--others', '--exclude-standard', '--', ...paths));
  files = [...tracked, ...added];
  for (const path of positionals) {
    if (!existsSync(path) && !tracked.length) warnings.add(`${path} has no changes`);
    else if (PRIVATE_FILE.test(path.replaceAll('\\', '/')) && !files.includes(path)) blocks.add(`${path} is a private file and must not be committed`);
  }
  if (tracked.length) checkDiff(git('diff', 'HEAD', '-U0', '--no-renames', '--no-ext-diff', '--no-textconv', '--', ...paths));
  for (const file of added) {
    const content = readFileSync(file);
    if (!content.subarray(0, 8000).includes(0)) content.toString('utf8').split(/\r?\n/).forEach((text, i) => checkLine(file, i + 1, text));
  }
  for (const file of files) if (existsSync(file)) checkSize(file, statSync(file).size);
}
for (const file of files) if (PRIVATE_FILE.test(file) && (options.range || existsSync(file))) blocks.add(`${file} is a private file and must not be committed`);

console.log(`Checked ${files.length} changed files`);
for (const problem of blocks) console.log(`BLOCK  ${problem}`);
for (const warning of warnings) console.log(`WARN   ${warning}`);
if (!blocks.size && !warnings.size) console.log('OK     no problems found');
process.exitCode = blocks.size ? 1 : 0;

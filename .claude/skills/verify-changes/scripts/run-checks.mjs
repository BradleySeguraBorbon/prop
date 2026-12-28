// Runs the checks for the changed areas in parallel and prints a short summary.
// Full logs go to a temporary folder. Exits with 1 if a check fails.
//
// node run-checks.mjs [--all] [--base <ref>] [--config <checks.json>]
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';

const MAX_LINES = 15;
const TIMEOUT_MS = 280_000;

const { values: options } = parseArgs({
  options: { all: { type: 'boolean' }, base: { type: 'string' }, config: { type: 'string' } },
});
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const lines = (text) => text.split(/\r?\n/).filter(Boolean);
const slashes = (path) => path.replaceAll('\\', '/');

process.chdir(git('rev-parse', '--show-toplevel'));
const root = slashes(process.cwd());
const config = JSON.parse(readFileSync(options.config ?? new URL('../references/checks.json', import.meta.url), 'utf8'));
const base = options.base ?? config.base;

let changed;
try {
  const start = git('merge-base', base, 'HEAD');
  changed = new Set([
    ...lines(git('-c', 'core.quotePath=false', 'diff', '--name-only', '--no-renames', start)),
    ...lines(git('-c', 'core.quotePath=false', 'ls-files', '--others', '--exclude-standard')),
  ]);
} catch (error) {
  console.error(`Can't compare with "${base}": ${error.stderr || error.message}`);
  process.exit(2);
}

const relevant = [...changed].filter((file) => !config.ignore.some((pattern) => new RegExp(pattern).test(file)));
const touches = (pattern) => options.all || relevant.some((file) => new RegExp(pattern).test(file));
const logs = mkdtempSync(join(tmpdir(), 'verify-changes-'));

// Problems in tsc format (path(1,2): error …) or ESLint format (path, then indented lines)
function findProblems(output, cwd) {
  const found = [];
  let file = null;
  const toRepo = (path) => {
    const full = slashes(path);
    return full.toLowerCase().startsWith(`${root.toLowerCase()}/`) ? full.slice(root.length + 1) : `${cwd}/${full}`;
  };
  for (const line of lines(output)) {
    const tsc = line.match(/^(\S.*?)\((\d+),\d+\): (error .*)$/);
    if (tsc) {
      found.push({ file: toRepo(tsc[1]), line: tsc[2], text: tsc[3] });
    } else if (/^(\/|[A-Za-z]:[\\/]).*\.\w+$/.test(line)) {
      file = toRepo(line.trim());
    } else {
      const eslint = file && line.match(/^\s+(\d+):\d+\s+((?:error|warning)\s.*)$/);
      if (eslint) found.push({ file, line: eslint[1], text: eslint[2].replace(/\s+/g, ' ') });
    }
  }
  return found;
}

const describe = (p) =>
  `${p.file}${p.line ? `:${p.line}` : ''} ${p.text}${changed.has(p.file) ? '' : ' [unchanged file]'}`;

function stop(child) {
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else process.kill(-child.pid, 'SIGKILL');
}

function run(check) {
  if (check.needsScript) {
    const manifest = JSON.parse(readFileSync(join(check.cwd, 'package.json'), 'utf8'));
    if (!manifest.scripts?.[check.needsScript]) {
      return { ...check, status: 'NOT RUN', details: [`${check.cwd}/package.json has no "${check.needsScript}" script`] };
    }
  }
  return new Promise((resolve) => {
    const started = Date.now();
    let output = '';
    let timedOut = false;
    const child = spawn(check.command, {
      cwd: check.cwd,
      shell: true,
      detached: process.platform !== 'win32',
      env: { ...process.env, CI: '1', FORCE_COLOR: '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const timer = setTimeout(() => {
      timedOut = true;
      stop(child);
    }, TIMEOUT_MS);
    child.stdout.on('data', (data) => (output += data));
    child.stderr.on('data', (data) => (output += data));
    child.on('close', (code) => {
      clearTimeout(timer);
      const log = join(logs, `${check.name.toLowerCase().replaceAll(' ', '-')}.log`);
      writeFileSync(log, output);
      const passed = code === 0 && !timedOut;
      let details = findProblems(output, check.cwd)
        .sort((a, b) => changed.has(b.file) - changed.has(a.file))
        .map(describe);
      if (!passed && details.length === 0) details = lines(output).slice(-MAX_LINES);
      if (timedOut) details.unshift(`Stopped after ${TIMEOUT_MS / 1000} s`);
      resolve({ ...check, status: passed ? 'PASS' : 'FAIL', seconds: Math.round((Date.now() - started) / 1000), details, log });
    });
  });
}

function filesIn(folder) {
  return existsSync(folder)
    ? readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => slashes(relative('.', join(entry.parentPath, entry.name))))
    : [];
}

function flatten(value, prefix = '', result = new Map()) {
  for (const [key, child] of Object.entries(value)) {
    if (child && typeof child === 'object') flatten(child, `${prefix}${key}.`, result);
    else result.set(prefix + key, String(child));
  }
  return result;
}

function checkTranslations({ root: folder, languages, errors, errorSources }) {
  const problems = [];
  const [first, ...others] = languages;
  const name = new RegExp(`(^|[/.])(${languages.join('|')})\\.json$`);
  // Languages use different plural forms, so key_one and key_other count as one key
  const singular = (key) => key.replace(/_(zero|one|two|few|many|other)$/, '');
  const variables = (text) => [...new Set([...text.matchAll(/{{\s*([\w.]+)/g)].map((m) => m[1]))].sort().join(', ');

  const files = filesIn(folder).filter((file) => name.test(file));
  const groups = new Set(files.map((file) => file.replace(name, '$1*.json')));
  for (const group of groups) {
    const pathFor = (language) => group.replace('*', language);
    const missing = languages.map(pathFor).filter((file) => !existsSync(file));
    if (missing.length) {
      problems.push(...missing.map((file) => ({ file, text: 'file is missing' })));
      continue;
    }
    const read = (language) => flatten(JSON.parse(readFileSync(pathFor(language), 'utf8')));
    const reference = read(first);
    for (const language of others) {
      const other = read(language);
      const pairs = [[reference, other, language], [other, reference, first]];
      for (const [from, to, target] of pairs) {
        const known = new Set([...to.keys()].map(singular));
        for (const key of from.keys()) {
          if (!known.has(singular(key))) problems.push({ file: pathFor(target), text: `missing key "${key}"` });
        }
      }
      for (const [key, text] of reference) {
        if (other.has(key) && singular(key) === key && variables(text) !== variables(other.get(key))) {
          problems.push({ file: pathFor(language), text: `"${key}" uses different variables than ${first}` });
        }
      }
    }
    for (const language of languages) {
      for (const [key, text] of read(language)) {
        if (!text.trim()) problems.push({ file: pathFor(language), text: `"${key}" is empty` });
      }
    }
  }

  const translated = JSON.parse(readFileSync(errors.file, 'utf8'))[errors.key] ?? {};
  for (const source of errorSources) {
    for (const file of filesIn(source.root)) {
      const codes = new Set([...readFileSync(file, 'utf8').matchAll(new RegExp(source.pattern, 'gi'))].map((m) => m[1]));
      for (const code of codes) {
        if (!(code in translated)) problems.push({ file, text: `error code ${code} has no translation` });
      }
    }
  }
  return {
    name: 'Translations',
    status: problems.length ? 'FAIL' : 'PASS',
    details: problems.sort((a, b) => changed.has(b.file) - changed.has(a.file)).map(describe),
  };
}

const areas = config.areas.filter((area) => touches(area.paths));
const pending = areas.flatMap((area) => area.checks.map(run));
const results = await Promise.all(pending);
if (touches(config.translations.paths)) results.push(checkTranslations(config.translations));

console.log(`Compared with ${base}: ${changed.size} changed files, ${relevant.length} that need checks`);
if (results.length === 0) console.log('No checks apply to these changes.');
for (const { name, status, seconds, details = [], log } of results) {
  console.log(`${status}  ${name}${seconds === undefined ? '' : ` (${seconds} s)`}`);
  for (const detail of details.slice(0, MAX_LINES)) console.log(`      ${detail.slice(0, 300)}`);
  if (details.length > MAX_LINES) console.log(`      … ${details.length - MAX_LINES} more`);
  if (status === 'FAIL' && log) console.log(`      log: ${log}`);
}
const covered = [...config.areas.map((area) => area.paths), config.translations.paths].map((p) => new RegExp(p));
const uncovered = relevant.filter((file) => !covered.some((pattern) => pattern.test(file)));
if (uncovered.length) {
  console.log(`Changed files that no check covers: ${uncovered.slice(0, 10).join(', ')}${uncovered.length > 10 ? ` and ${uncovered.length - 10} more` : ''}`);
}
process.exitCode = results.some((result) => result.status === 'FAIL') ? 1 : 0;

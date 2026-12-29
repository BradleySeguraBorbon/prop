// Starts the local API on a free port, makes the given calls, prints short results and stops it.
// Never prints tokens or the values in the .env files. Exits with 1 if the API doesn't start.
//
// node call-api.mjs [--allow-write] "[as:test|as:<email>] METHOD /path [json body]" ...
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { parseArgs, parseEnv } from 'node:util';

const MAX_BODY = 600;
const START_TIMEOUT_MS = 40_000;
const CALL_TIMEOUT_MS = 60_000;

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { 'allow-write': { type: 'boolean' }, config: { type: 'string' } },
});

function fail(message) {
  console.error(message);
  process.exit(2);
}

process.chdir(execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim());
const { api } = JSON.parse(readFileSync(options.config ?? new URL('../references/checks.json', import.meta.url), 'utf8'));
const readEnv = (file) => (existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {});

const calls = positionals.map((text) => {
  const match = text.match(/^(?:as:(\S+)\s+)?([A-Z]+)\s+(\/\S*)(?:\s+(.+))?$/s);
  if (!match) fail(`Can't read "${text}". Use: "[as:test|as:<email>] METHOD /path [json body]"`);
  const [, account, method, path, body] = match;
  if (method !== 'GET' && !options['allow-write']) fail(`${method} ${path} can change data. Get the user's approval, then add --allow-write.`);
  return { account, method, path, body };
});
if (calls.length === 0) fail('Give at least one call, such as "GET /health".');
if (!existsSync(api.env)) fail(`${api.env} doesn't exist, so the API can't start.`);

const env = readEnv(api.env);
const test = readEnv(api.testEnv);
const secrets = new Set([...Object.entries({ ...env, ...test })]
  .filter(([key, value]) => /KEY|SECRET|PASSWORD|TOKEN/.test(key) && value.length > 5)
  .map(([, value]) => value));
const clean = (text) => [...secrets].reduce((result, secret) => result.replaceAll(secret, '[hidden]'), text);

const auth = (path, token, body) =>
  fetch(`${env.SUPABASE_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_PUBLISHABLE_KEY,
      'content-type': 'application/json',
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });

const sessions = new Map();
async function signIn(account) {
  if (sessions.has(account)) return sessions.get(account);
  const email = account === 'test' ? test.TEST_USER_EMAIL : account;
  let session = { problem: `no test account (${api.testEnv})` };
  if (email && test.TEST_USER_PASSWORD) {
    try {
      const response = await auth('token?grant_type=password', null, { email, password: test.TEST_USER_PASSWORD });
      const data = await response.json();
      session = data.access_token
        ? { token: data.access_token }
        : { problem: `the test account couldn't sign in (${data.error_code ?? response.status})` };
      if (session.token) secrets.add(session.token);
    } catch (error) {
      session = { problem: `the test account couldn't sign in (${error.message})` };
    }
  }
  sessions.set(account, session);
  return session;
}

const port = await new Promise((resolve, reject) => {
  const probe = createServer().once('error', reject);
  probe.listen(0, () => {
    const { port: free } = probe.address();
    probe.close(() => resolve(free));
  });
});

let log = '';
const child = spawn(process.execPath, api.args, {
  cwd: api.cwd,
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'pipe'],
});
child.stdout.on('data', (data) => (log += data));
child.stderr.on('data', (data) => (log += data));
let exited = false;
child.on('exit', () => (exited = true));
process.on('exit', () => child.kill());
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(130));

const url = `http://127.0.0.1:${port}`;
const lastLines = () => clean(log.trim().split(/\r?\n/).slice(-10).join('\n')).slice(0, 1500);

let ready = false;
const deadline = Date.now() + START_TIMEOUT_MS;
while (!ready && !exited && Date.now() < deadline) {
  ready = await fetch(url + api.health, { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false);
  if (!ready) await new Promise((resolve) => setTimeout(resolve, 250));
}

if (!ready) {
  console.log(`The API didn't start.\n${lastLines()}`);
  process.exitCode = 1;
} else {
  for (const { account, method, path, body } of calls) {
    const label = `${account ? `as:${account} ` : ''}${method} ${path}`;
    const session = account ? await signIn(account) : {};
    if (session.problem) {
      console.log(`${label}\n  NEEDS YOU: ${session.problem}. Call not made.`);
      continue;
    }
    const started = Date.now();
    const logStart = log.length;
    try {
      const response = await fetch(url + path, {
        method,
        body,
        redirect: 'manual',
        headers: {
          ...(body && { 'content-type': 'application/json' }),
          ...(session.token && { authorization: `Bearer ${session.token}` }),
        },
        signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
      });
      const text = clean(await response.text());
      console.log(`${label}\n  ${response.status} in ${Date.now() - started} ms: ${text.slice(0, MAX_BODY)}${text.length > MAX_BODY ? ` … (${text.length} characters)` : ''}`);
      if (response.status >= 500 && log.length > logStart) console.log(`  API log: ${lastLines()}`);
    } catch (error) {
      console.log(`${label}\n  FAILED: ${error.message}`);
    }
  }
  for (const { token } of sessions.values()) {
    if (token) await auth('logout?scope=local', token).catch(() => {});
  }
}
child.kill();

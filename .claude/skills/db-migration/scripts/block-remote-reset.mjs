// PreToolUse hook registered in .claude/settings.json: blocks "supabase db reset" against a remote database (--linked or --db-url).
// The local reset is allowed. Exit code 2 blocks the command and shows the message to Claude.
import { readFileSync } from 'node:fs';

const { tool_input: input } = JSON.parse(readFileSync(0, 'utf8'));

const segments = String(input?.command ?? '')
  .replace(/[\\`]\r?\n/g, ' ') // commands continued on the next line (Bash and PowerShell)
  .replace(/["'`]/g, '')
  .split(/[;&|\r\n]+/);

const resetsRemote = segments.some(
  (s) => /\bsupabase\b/i.test(s) && /\bdb\b/i.test(s) && /\breset\b/i.test(s) && /--(linked|db-url)\b/i.test(s),
);

if (resetsRemote) {
  console.error(
    'Blocked: "supabase db reset" with --linked or --db-url wipes a remote database. ' +
      'Use "npx supabase db reset --local". Do not look for another way to run it; tell the user instead.',
  );
  process.exit(2);
}

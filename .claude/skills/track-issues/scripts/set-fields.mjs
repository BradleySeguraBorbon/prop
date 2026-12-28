// Sets GitHub Project fields by name for a list of issues. Prints the differences;
// writes only with --apply. Needs Node 18+ and gh logged in with the "project" scope.
//
// node set-fields.mjs --owner <login> --project <number> --repo <owner/name> [--apply] <changes.json>
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const BATCH_SIZE = 20;
const VALUE_KEYS = { SINGLE_SELECT: 'singleSelectOptionId', DATE: 'date', NUMBER: 'number', TEXT: 'text' };

function fail(messages) {
  console.error([messages].flat().join('\n'));
  process.exit(1);
}

function gh(args, input) {
  try {
    return JSON.parse(execFileSync('gh', args, { input, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  } catch (error) {
    // gh prints its own message to stderr
    throw new Error(`gh ${args.slice(0, 2).join(' ')} failed: ${error.stdout || error.message}`);
  }
}

const graphql = (query, variables = {}) =>
  gh(['api', 'graphql', '--input', '-'], JSON.stringify({ query, variables })).data;

const FIELDS_QUERY = `query($id: ID!) { node(id: $id) { ... on ProjectV2 { fields(first: 100) { nodes {
  ... on ProjectV2FieldCommon { id name dataType }
  ... on ProjectV2SingleSelectField { options { id name } }
} } } } }`;

const ITEMS_QUERY = `query($id: ID!, $after: String) { node(id: $id) { ... on ProjectV2 {
  items(first: 100, after: $after) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id
      content { ... on Issue { number repository { nameWithOwner } } }
      fieldValues(first: 50) { nodes {
        ... on ProjectV2ItemFieldSingleSelectValue { name field { ... on ProjectV2FieldCommon { id } } }
        ... on ProjectV2ItemFieldDateValue { date field { ... on ProjectV2FieldCommon { id } } }
        ... on ProjectV2ItemFieldNumberValue { number field { ... on ProjectV2FieldCommon { id } } }
        ... on ProjectV2ItemFieldTextValue { text field { ... on ProjectV2FieldCommon { id } } }
      } }
    }
  } } } }`;

function readItems(projectId, repo) {
  const items = new Map();
  let after = null;
  do {
    const page = graphql(ITEMS_QUERY, { id: projectId, after }).node.items;
    for (const item of page.nodes) {
      if (item.content?.repository?.nameWithOwner.toLowerCase() !== repo.toLowerCase()) continue;
      const values = new Map();
      for (const v of item.fieldValues.nodes) {
        if (v.field) values.set(v.field.id, v.name ?? v.date ?? v.number ?? v.text ?? null);
      }
      items.set(item.content.number, { id: item.id, values });
    }
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return items;
}

const isDate = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

/** Returns the value GitHub expects, or an error message. */
function toInput(field, value) {
  switch (field.dataType) {
    case 'SINGLE_SELECT': {
      const option = field.options.find((o) => o.name === value);
      return option ? { input: option.id } : { error: `use one of: ${field.options.map((o) => o.name).join(', ')}` };
    }
    case 'DATE':
      return isDate(value) ? { input: value } : { error: 'use a valid YYYY-MM-DD date' };
    case 'NUMBER':
      return typeof value === 'number' ? { input: value } : { error: 'use a number' };
    default:
      return typeof value === 'string' ? { input: value } : { error: 'use text' };
  }
}

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    owner: { type: 'string' },
    project: { type: 'string' },
    repo: { type: 'string' },
    apply: { type: 'boolean', default: false },
  },
});
if (!options.owner || !options.project || !options.repo || positionals.length !== 1) {
  fail('Usage: set-fields.mjs --owner <login> --project <number> --repo <owner/name> [--apply] <changes.json>');
}

const requests = JSON.parse(readFileSync(positionals[0], 'utf8').replace(/^\uFEFF/, ''));
if (!Array.isArray(requests)) fail('The file must contain a list of changes.');

const projectId = gh(['project', 'view', options.project, '--owner', options.owner, '--format', 'json']).id;
const fields = new Map(
  graphql(FIELDS_QUERY, { id: projectId }).node.fields.nodes
    .filter((f) => VALUE_KEYS[f.dataType])
    .map((f) => [f.name, f]),
);
const items = readItems(projectId, options.repo);

// Validate everything before writing anything
const errors = [];
const changes = [];
const seen = new Set();
for (const { issue, ...wanted } of requests) {
  const item = items.get(issue);
  if (!item) {
    errors.push(`#${issue}: not on the board`);
    continue;
  }
  for (const [name, value] of Object.entries(wanted)) {
    const field = fields.get(name);
    if (!field) {
      errors.push(`#${issue}: "${name}" is not an editable board field (${[...fields.keys()].join(', ')})`);
      continue;
    }
    if (seen.has(`${issue}/${name}`)) {
      errors.push(`#${issue}: "${name}" appears more than once`);
      continue;
    }
    seen.add(`${issue}/${name}`);
    const { input, error } = value === null ? { input: null } : toInput(field, value);
    if (error) {
      errors.push(`#${issue}: ${name} = ${JSON.stringify(value)}: ${error}`);
      continue;
    }
    const current = item.values.get(field.id) ?? null;
    if (current !== value) changes.push({ issue, name, current, value, input, field, itemId: item.id });
  }
}
if (errors.length) fail(['Nothing was changed. Fix these first:', ...errors]);

for (const c of changes) console.log(`#${c.issue}  ${c.name}: ${c.current ?? '(empty)'} -> ${c.value ?? '(empty)'}`);
if (!changes.length) {
  console.log('Nothing to change.');
} else if (!options.apply) {
  console.log(`\n${changes.length} changes. Nothing written: add --apply to write them.`);
} else {
  for (let i = 0; i < changes.length; i += BATCH_SIZE) {
    const batch = changes.slice(i, i + BATCH_SIZE);
    const mutations = batch.map((c, n) => {
      const target = `projectId: ${JSON.stringify(projectId)}, itemId: ${JSON.stringify(c.itemId)}, fieldId: ${JSON.stringify(c.field.id)}`;
      return c.input === null
        ? `m${n}: clearProjectV2ItemFieldValue(input: { ${target} }) { clientMutationId }`
        : `m${n}: updateProjectV2ItemFieldValue(input: { ${target}, value: { ${VALUE_KEYS[c.field.dataType]}: ${JSON.stringify(c.input)} } }) { clientMutationId }`;
    });
    try {
      graphql(`mutation { ${mutations.join('\n')} }`);
    } catch (error) {
      fail([`Stopped: ${i} changes were written, and some of the next ${batch.length} may have been. Run it again to see what is left.`, error.message]);
    }
  }
  console.log(`\n${changes.length} changes written.`);
}

---
name: record-decision
description: Use when someone asks to register a new decision, or to edit, replace or delete part of an existing decision record.
argument-hint: "[title of the new decision, or number of the one to edit]"
disable-model-invocation: true
---

# Record a decision

Decisions are in `docs/decisions/`, and their rejected options in `docs/decisions/drafts/`, in a file with the same number and name. Git ignores the folder: never commit it.

**Request:** $ARGUMENTS

A number means edit that decision. A title means create a new one. If the request is empty, list the existing decisions and ask which of the two it is.

The content comes from the developer. Ask in plain chat and wait for the answers. You can correct the wording, but never invent a reason, an option or a consequence. If something is left unanswered, ask once more, and then write "To be defined".

## New decision

1. Ask for everything in one message:
   - **Title**
   - **Status:** Proposed or Accepted
   - **Context:** what problem or limit made it necessary?
   - **Decision:** what was chosen?
   - **Alternatives:** which options were rejected? For each one: the idea, why not now, when to take it up again, and what it would involve.
   - **Consequences:** what becomes easier, what becomes harder, and what would make us review it?
2. Use the next free number and today's date. Fill in [templates/decision.md](templates/decision.md) and, if there are rejected options, [templates/draft.md](templates/draft.md). Name both `NNNN-short-title.md`. If there are none, write "None" in Alternatives.
3. Show the text, and save it once the developer approves it.

## Edit a decision

1. Read the decision and its draft. Show the sections with a one-line summary of each, and ask which ones to modify or delete, and the new content.
2. Show the text before and after, and save it once the developer approves it. If a section is deleted, keep its heading with "None", so every record has the same sections.
3. If the title changes, rename both files and update the links to them.

If the decision itself was reversed, recommend a new record instead, and mark the old one as "Replaced by NNNN". Delete a whole record only if the developer asks for it explicitly.

## Finish

Check that the decision and its draft link to each other, then give the paths of the changed files. Remind the developer to share them, because git doesn't.

Write in simple English, without private data.

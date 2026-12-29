# Issue format

`define-issues` writes this format, `track-issues` stores it and `work-issue` reads it, so keep the headings exactly as they are.

## Title

Starts with a verb, in English, under about 80 characters: "Add webhook endpoint with signature verification".

## Description

```markdown
## Goal
What will be possible when this is done, and why it matters. One to three sentences.

## Acceptance criteria
- [ ] A result someone can check, not an activity
- [ ] Include what must be rejected or must not happen, when it matters

## Files
- `path/to/file.ts`

## Out of scope
- What a reader might expect here but belongs elsewhere, with its issue number

## Notes
Decisions, constraints or links that help to do the work.
```

- **Goal** and **Acceptance criteria** are required. Leave out the other sections when they would be empty.
- **Files** lists the main files expected to change, to spot overlaps between people. It isn't a limit.
- A good criterion can be answered with yes or no. "Two workers never process the same run" works; "concurrency is handled" doesn't.

## What doesn't go in the description

Owner, priority, size, dates, milestone and labels live in their own GitHub fields, and dependencies in "blocked by" links. Copying them into the text leaves two versions that end up disagreeing.

# Firestore security-rules tests

Proves `../firestore.rules` on a **local** Firestore emulator with fake
accounts (user A, user B, admin, logged-out). It never connects to the live
`code-blue-companion` project or any real data.

## Run
```bash
cd test
npm install
npm test
```
(First run downloads the Firestore emulator; Java is required.)

## What it checks
- Logged-out and cross-user reads/writes of `codelogs` are denied.
- A user cannot create a log stamped with someone else's `owner` uid.
- A user cannot self-approve, grant themselves a paid plan, or read another
  user's `access` record.
- A **pending / expired / revoked** user cannot delete their own `access`
  record to escape the block (the bug fixed here); an approved-free user still
  can, so in-app account deletion keeps working.
- The catch-all denies every other collection.

## IMPORTANT
These tests check the **file**. They do **not** prove what is actually
deployed to Firebase. After changing rules, deploy and verify in the Firebase
console (Firestore → Rules), or run `firebase deploy --only firestore:rules`.

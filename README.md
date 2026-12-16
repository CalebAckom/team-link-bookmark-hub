# Team Link & Bookmark Hub

A private bookmark dashboard built with Next.js App Router, TypeScript, Tailwind CSS v4 and AWS Amplify Gen 3's managed Better Auth + PostgreSQL Data API.

## Features

- Email/password sign-up, sign-in and sign-out using Amplify's Better Auth client.
- Add, list, search, tag-filter and delete bookmarks.
- PostgreSQL RLS policies for SELECT, INSERT, UPDATE and DELETE. The `owner_id` is set by `auth.uid()` in the database, not supplied by the browser.
- Responsive dashboard, empty states, status messages and link validation.

## Prerequisites

- Node.js 22+
- AWS CLI with the `amplifygen3` command group available
- Docker or Finch running
- Git

## Setup

```bash
npm install
```

Create the Next.js app first (this repository is already scaffolded), then initialize the Amplify full-stack backend from this directory:

```bash
aws amplifygen3 local init --type fullstack
```

If `amplify.jsonc` already exists, use:

```bash
aws amplifygen3 local backend add
```

The CLI writes `amplify.jsonc`, creates `.secrets/` and local state, and installs the backend client SDK when a `package.json` exists. Review the generated `amplify.jsonc`; keep it committed. The project intentionally does not check in local secrets or local runtime state.

Create the migration using the requested CLI command:

```bash
aws amplifygen3 local migration create --description "create bookmarks"
```

Copy the SQL from `migrations/00000000000000_create_bookmarks.sql` into the newly timestamped migration file. Remove the template file after copying so only the timestamped SQL migration is applied.

Apply the migration and start the local full stack:

```bash
aws amplifygen3 local migration apply
aws amplifygen3 local run
```

`local run` also applies pending migrations and starts the Next.js `dev` script. It injects `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY`; `next.config.ts` exposes these as `NEXT_PUBLIC_` build-time variables for the browser SDK. If you change environment config, restart the local stack.

Generate schema types from the running local PostgreSQL database:

```bash
aws amplifygen3 local gen-types --output-file types/database.ts
```

The app's row shape is also documented in `types/bookmark.ts`. Once generated, use `Database` from `types/database.ts` to type the SDK client according to the installed SDK's generic signature.

## Verify tenant isolation locally

Create two independent local test users (the CLI prompts for passwords; avoid putting passwords in shell history):

```bash
aws amplifygen3 local backend user create --email owner-a@example.test --email-verified
aws amplifygen3 local backend user create --email owner-b@example.test --email-verified
```

Open the local app URL printed by `aws amplifygen3 local run` and sign in as owner A. Create a bookmark. Sign out, sign in as owner B, and verify that A's row is absent. Create a second bookmark as B, sign back in as A, and verify only A's row is visible. Also try deleting the other user's UUID while signed in as either user: the delete should affect zero rows. The database policies, not client-side filtering, enforce these outcomes.

The local console URL printed by `aws amplifygen3 local status` can be used to inspect users, tables and SQL. Keep test passwords out of Git and logs.

## Preview deployment only

After the local checks pass and the generated `amplify.jsonc` plus timestamped migration are committed:

```bash
aws amplifygen3 deploy
```

With no `--env` argument, the CLI deploys to the `preview` environment. Do not run `aws amplifygen3 deploy --env production`. Do not run any `--allow-destroy` command. The CLI prints the preview URL after a successful deployment.

## Git hygiene

Commit:
- `amplify.jsonc`
- `migrations/*.sql`
- application source and lockfile

Never commit:
- `.secrets/`
- `amplify.local.json`
- `.env*` files containing real values

`.gitignore` already excludes these paths.

## Notes

- The backend URL and publishable key are public client configuration. Do not put AWS credentials, service-role keys or Better Auth secrets in browser code.
- Every user-facing table query goes through the authenticated client session and is constrained by PostgreSQL RLS.
- `owner_id` is intentionally omitted from the insert form; PostgreSQL derives it from the authenticated identity.

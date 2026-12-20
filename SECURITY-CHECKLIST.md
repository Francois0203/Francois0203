# Security checklist

These sites share one setup: Francois0203, Sunika-Portfolio, Sunika-Gallery, Lientjie-Portfolio and Lientjie-Petsitting.
When you fix one of these items in one repo, check the others too. Items a repo does not use (for example no Cloud Functions) do not apply to it.

## Deploys (GitHub Actions)

- [ ] **Keyless deploys.** Sign in with Workload Identity Federation (`google-github-actions/auth` with `workload_identity_provider` and `service_account`). No JSON key in a `SERVICE_ACCOUNT` secret. The provider only trusts this repo's `main` branch.
- [ ] **Scoped deploy account.** Each repo deploys with its own service account that has only the roles its deploy needs, not the default `firebase-adminsdk-fbsvc` account.
- [ ] **`permissions:` on every job.** `contents: read`, plus `id-token: write` only on jobs that sign in to Google Cloud.
- [ ] **Actions pinned to a full commit** (`uses: owner/action@<40-character sha> # v7`), not a tag that can be moved. The Firebase CLI is installed at a fixed version too.
- [ ] **No secrets on pull requests.** Workflows that use secrets run only on `main`, a schedule or by hand, never on `pull_request` or `pull_request_target`. Values from the event reach scripts through `env:`, not `${{ }}` inside `run:`.
- [ ] **`npm ci`, not `npm install`,** wherever a `package-lock.json` exists, so CI installs exactly what was tested.
- [ ] **Rules tests run before the deploy,** so broken rules never go live.

## Dependencies

- [ ] **Updates by hand, no automatic update PRs.** Packages and workflow actions are updated in one PR when needed. Dependabot alerts stay on in the repo settings, so known vulnerabilities still show up.
- [ ] **`npm audit` is clean** in every package folder.
- [ ] **Tokens with an end date are tracked.** The sync log prints when its GitHub token expires and warns two weeks ahead.

## Cloud Functions

- [ ] **App Check enforced and single-use** on every callable: `enforceAppCheck: true`, `consumeAppCheckToken: true`, refuse `request.app.alreadyConsumed`, and call it from the site with `{ limitedUseAppCheckTokens: true }`. The runtime account needs `roles/firebaseappcheck.tokenVerifier`.
- [ ] **One service account per function,** with only what that function needs (for example `roles/datastore.user`). Never the default compute account.
- [ ] **SMTP password in Secret Manager** (`defineSecret`), never in code, git or `.env`. Only the mail function's account can read it.
- [ ] **Limits on every function:** `maxInstances`, `timeoutSeconds`, a size check on input, and an anchored `cors` list.

## Database and storage rules

- [ ] **Deny by default.** Every path is closed unless a rule opens it. No `if true` and no time-limited test rules.
- [ ] **Check owner and data shape:** signed-in user (`request.auth.uid`), allowed fields, types and sizes.
- [ ] **Emulator tests** for every rule under `tests/rules`, including the cases that must be refused.

## Hosting headers (`firebase.json`)

- [ ] **Content-Security-Policy** with `default-src 'none'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors` and `require-trusted-types-for 'script'` (Trusted Types).
- [ ] **Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy, Permissions-Policy** and Cross-Origin-Opener-Policy on every response.
- [ ] **Preview and staging URLs** send `X-Robots-Tag: noindex`; production does not.

## Project and cost

- [ ] **Billing cap:** a budget whose alert triggers the `capBilling` function, which turns billing off when the limit is reached (not only an email).
- [ ] **API keys restricted** to the site's domains and the APIs it uses.
- [ ] **Old keys gone:** no user-managed service account keys left in Google Cloud and no unused secrets left in GitHub.

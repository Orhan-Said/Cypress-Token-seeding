# Cypress token seeding

A Cypress custom command, `cy.seedToken()`, that signs a test user in with one
API request, keeps the token in `localStorage`, and caches the result with
`cy.session`. Your specs start on the page they want, already signed in,
without typing into the login form.

It is a template. The login payload, the token shape and the storage keys are
for the bundled demo app. You change one file, `cypress/support/auth/config.ts`,
to match your own app.

## Run it

You need Node 22 or newer.

```
npm install
npm test
```

`npm test` starts the demo app on port 4300 with a throwaway test account that
is generated for that run, runs the Cypress suite, then stops the app. No
password is stored in the repository. To use your own account for the demo, set
`DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD` before you run it.

Other scripts:

| Script | What it does |
|---|---|
| `npm run typecheck` | Type-check the helper, specs and benchmark |
| `npm run demo` | Start only the demo app (needs `DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD`) |
| `npm run cy:open` | Open the Cypress app (set `CYPRESS_USER_EMAIL`, `CYPRESS_USER_PASSWORD` and start the demo yourself) |
| `npm run bench -- <label> <runs> <loginDelayMs>` | Time the three ways of signing in, see "Timing" |

`BASE_URL` sets the address the specs visit. The default is
`http://127.0.0.1:4300`.

## Use it in your project

1. Copy `cypress/support/auth/` and `cypress/support/commands.ts` into your
   Cypress support folder, and import `./commands` from your support file.
2. Edit `cypress/support/auth/config.ts`:
   - `loginPath` and `loginBody`: your login request
   - `LoginResponse`, `StoredToken` and `toStoredToken` in `token.ts`: how a
     login response becomes the text your app keeps in `localStorage`
   - `usernameKey` and `tokenKey`: the `localStorage` keys your app reads
   - `validatePath` and `authHeader`: a request that answers 200 for a good
     token and anything else for a bad one
3. Give the account to Cypress as env values `USER_EMAIL` and `USER_PASSWORD`,
   for example `CYPRESS_USER_EMAIL` and `CYPRESS_USER_PASSWORD` in your shell or
   CI secrets. Cypress 16 reads secrets through `cy.env`, which is what
   `getTestUser()` uses.

Then in a spec:

```ts
it("shows the account page", () => {
  cy.seedToken(undefined, { visit: "/account/settings" });
  cy.get("#who").should("contain", "Signed in as");
});
```

Pass a user to use a different account:
`cy.seedToken({ email, password }, { visit: "/account/settings" })`.

Options:

- `visit`: path to open once the session is ready. Leave it out to only seed.
- `cacheAcrossSpecs`: keep the session between spec files in one run. Default
  `false`, so each spec file logs in once on its own.

`seedToken(user, options)` is also exported as a plain function from
`cypress/support/auth/seedToken.ts`.

## What it does

1. `cy.session` is keyed by the user's email. The first call in a spec runs the
   setup: `POST /login`, then write the token and username to `localStorage`.
2. Later calls (in other tests of the same spec) restore the stored data
   instead of logging in.
3. Before it trusts the restored data it validates it. If the token's own
   expiry has passed, or `GET /api/me` with the token does not answer 200, the
   cache is thrown away and the setup runs again. That is the fallback to a
   fresh login.
4. The data is in place before `cy.visit` runs, so the app finds a session on
   its first read.
5. If the login fails, the command throws
   `Login failed for <email>: the API did not report a successful login.` The
   password is never in the message.

## What is tested

19 tests in `cypress/e2e`, run against the demo app:

| Spec | What it checks |
|---|---|
| `login-ui.cy.ts` | The form login works, and a wrong password shows an error and stays on `/login` |
| `seeded-token.cy.ts` | A seeded test opens the settings page signed in; the env user works; a wrong password fails with a clear message; one login request serves four tests |
| `token-fallback.cy.ts` | After the server stops accepting the token, the next call logs in again; while the token is good, it does not |
| `protected-page.cy.ts` | No token or a made-up token goes to `/login`; `/api/me` answers 401; a seeded user gets in |
| `token.cy.ts` | The plain token functions: valid JSON for a token with a quote, failed-login error, broken values, expiry |

## The demo app

`demo-app/server.js` has no dependencies. It serves a login form, `POST /login`,
a settings page that asks `/api/me` who you are, and `/api/me` itself, which
accepts only tokens it issued and that have not expired. It has no built-in
account: `DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD` are required.

Other settings: `PORT` (4300), `LOGIN_DELAY_MS` (0, a fixed delay on
`POST /login`), `TOKEN_TTL_MS` (one hour), and `DEMO_TEST_CONTROLS=1`, which
adds `/__test/stats` and `/__test/expire-tokens` for the specs. `npm test`
turns the controls on. Do not turn them on for anything else.

## Timing

`npm run bench` runs three 5-test specs, each in a fresh `cypress run`: sign in
through the form every time, the old helper from before this rewrite (kept
verbatim in `bench/legacy/`), and `cy.seedToken`. Five rounds each. Median per
test, with the range in brackets, 25 tests per cell:

| Login delay | UI login every test | Old helper | `cy.seedToken` |
|---|---|---|---|
| none | 381 ms [374, 502] | 58 ms [49, 115] | 69 ms [61, 160] |
| 300 ms (simulated slow backend) | 644 ms [626, 735] | 362 ms [348, 539] | 64 ms [60, 464] |

Read it this way:

- With a fast login, `cy.seedToken` is not faster than the old helper. Each
  test restores the cache and sends one validation request. A local login is
  about as cheap as that request, so nothing is saved.
- With a slow login it is much faster. Only the first test in a spec pays for
  the login (426 ms for the first test, against 400 ms for the old helper's
  first test). The other four tests cost about 63 ms each, where the old helper
  pays the login again every time (about 357 ms).
- It is also safer than the old helper: it checks the token before using it.

These figures are from one machine (Apple M3 Max, 64 GB, Node 24.18.0,
Cypress 16.5.1 with Electron 43.8.4), a local app with one form, and a machine
that was busy with other work (load average above 30). Whole-run wall clock
includes Cypress start-up and moved by several seconds between runs, so it is
left out here. Full tables, raw lines and the whole-run figures are in
`bench/results/`. The numbers show direction on this demo, not what a real
backend will do.

## CI

`.github/workflows/test.yml` runs `npm run typecheck` and `npm test` on every
pull request and on pushes to `main`, on Node 22 and 24. The actions are pinned
to commit SHAs.

## Limits

- `localStorage` is readable by any script on the page. This helper does not
  make that safer; it only puts the token where your app already looks for it.
- It seeds `localStorage`. For cookies, use Cypress's own `cy.setCookie` inside
  the same `cy.session` setup.
- The demo app and its token rules are made up. The real app's login, token
  and `validatePath` check decide whether the validation step is useful.

## Licence

MIT, as declared in `package.json`.

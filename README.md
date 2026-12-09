# Cypress token seeding

A Cypress custom command, `cy.seedToken()`, that signs a test user in with one
API request, keeps the token in `localStorage`, and caches the result with
`cy.session`. Your specs start on the page they want, already signed in,
without typing into the login form.

It is a template. The login payload, the token shape and the storage keys are
for the bundled demo app, a small project tracker. You change one file,
`cypress/support/auth/config.ts`, to match your own app.

## Run it

You need Node 22.22 or newer (React Router 8 needs it to build the demo app).

```
npm ci
npm test
```

`npm test` builds the demo app with Vite, starts it on port 4300 with a
throwaway test account that is generated for that run, runs the Cypress suite,
then stops the app. No password is stored in the repository. To use your own
account for the demo, set `DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD` before you
run it.

Other scripts:

| Script | What it does |
|---|---|
| `npm run typecheck` | Type-check the helper, specs, benchmark and the demo app's web code |
| `npm run build` | Build the demo app's web code into `demo-app/dist` |
| `npm run demo` | Build, then start the demo app (needs `DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD`) |
| `npm run serve` | Start the demo app without building |
| `npm run cy:open` | Open the Cypress app (set `CYPRESS_USER_EMAIL` and `CYPRESS_USER_PASSWORD`, and start the demo yourself with the same account and `DEMO_TEST_CONTROLS=1`) |
| `npm run bench -- <label> <runs> <loginDelayMs>` | Build, then time the three ways of signing in, see "Timing" |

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
it("opens a project signed in", () => {
  cy.seedToken(undefined, { visit: "/projects/p-103" });
  cy.get('[data-testid="project-name"]').should("have.text", "Billing migration");
});
```

Pass a user to use a different account:
`cy.seedToken({ email, password }, { visit: "/settings" })`.

Options:

- `visit`: path to open once the session is ready. Leave it out to only seed.
- `cacheAcrossSpecs`: keep the session between spec files in one run. Default
  `false`, so each spec file logs in once on its own.

`seedToken(user, options)` is also exported as a plain function from
`cypress/support/auth/seedToken.ts`.

## What it does

1. `cy.session` is keyed by the user's email. The first call in a spec runs the
   setup: `POST /api/login`, then write the token and username to
   `localStorage`.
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
   password is never in the message. The login request is sent with
   `failOnStatusCode: false` for that reason: when an API answers a wrong
   password with 401, Cypress's own error for a failed `cy.request` prints the
   request body, password included.

## What is tested

28 tests in `cypress/e2e`, run against the demo app:

| Spec | Tests | What it checks |
|---|---|---|
| `login-ui.cy.ts` | 4 | The form login lands on the dashboard with its numbers; a wrong password shows "Incorrect email or password." and stays on `/login`; the button shows a loading state; a deep link returns to its page after sign-in |
| `seeded-token.cy.ts` | 7 | A seeded test opens a project page signed in, and the page sends no login request; the env user works; a wrong password fails with a clear message that does not contain the password; one login request serves four tests |
| `token-fallback.cy.ts` | 2 | After the server stops accepting the token, the next call logs in again, once; while the token is good, it does not |
| `protected-routes.cy.ts` | 4 | No token or a forged token goes to `/login`; every API route answers 401 to no token, junk, a forged signature and an unsigned (`alg: none`) token; a seeded user gets in |
| `app-session.cy.ts` | 6 | The user menu shows the email; sign-out clears the session; a 401 in the middle of a session sends the user to `/login` and back after sign-in; settings shows the email and saves a display name; an unknown project shows "Project not found"; the navigation drawer works on a 375 px screen |
| `token.cy.ts` | 5 | The plain token functions: valid JSON for a token with a quote, failed-login error, a response that is not a login response, broken values, expiry |

Two deliberate breaks of `seedToken.ts` show the suite notices: with
`validate` accepting everything, 4 tests fail; with a new session id on every
call, 2 tests fail.

## The demo app

A small project tracker called Mosswork (an invented name), in `demo-app/`:

- `web/`: React 19, React Router 8 and Vite, plain CSS, no external fonts or
  scripts. Sign-in page, an app shell with a sidebar and a user menu, a
  dashboard with summary numbers and a project table, a project page with its
  tasks, and account settings. Signed-out visitors go to `/login?next=<page>`
  and come back after signing in. On a 401 from any API call the app clears
  its stored session and goes to `/login`. `npm run build` puts the built
  files in `demo-app/dist`.
- `server.js` and `server/`: plain `node:http`, no dependencies. It serves the
  built app and the API on one port:

| Route | What it does |
|---|---|
| `POST /api/login` | `{ UserName, Password }`; 200 with a token, 401 for a wrong password |
| `GET /api/me`, `PATCH /api/me` | The signed-in user; `PATCH` changes the display name |
| `GET /api/projects` | Projects and the dashboard numbers |
| `GET /api/projects/:id` | One project and its tasks, 404 if unknown |

The token is a JSON Web Token signed with HMAC-SHA256, with an expiry (`exp`).
The signing secret is random and made when the server starts, so a restart
signs everyone out. The app keeps the token in `localStorage` under `token`
(as JSON text with `Token` and `TokenExpiration`) and the email under
`username`, and sends it as `Authorization: Bearer <token>`. The login payload
keeps the shape of the app the helper was first written for, so the old helper
in `bench/legacy` can still sign in.

It has no built-in account: `DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD` are
required. Other settings: `PORT` (4300) and `TOKEN_TTL_MS` (one hour).

`DEMO_TEST_CONTROLS=1` turns on what the specs and the benchmark need:
`LOGIN_DELAY_MS` (a fixed delay on `POST /api/login`), `GET /__test/stats`
(login and 401 counts) and `POST /__test/expire-tokens` (a new signing secret,
so every token issued so far is refused). Without it they do nothing or answer
404. `npm test` turns them on. Do not turn them on for anything else.

To look at it yourself:

```
export DEMO_USER_EMAIL=you@example.test
read -rs DEMO_USER_PASSWORD && export DEMO_USER_PASSWORD   # type a password, then Enter
npm run demo
```

Then open `http://127.0.0.1:4300` and sign in with that email and password.

## Timing

`npm run bench` runs three 5-test specs, each in a fresh `cypress run`: sign in
through the form every time, the old helper from before this rewrite (kept in
`bench/legacy/` with one change, the login URL now `/api/login`), and
`cy.seedToken`. Every test ends on `/settings` showing the account email. The
form test starts at `/settings`, is sent to `/login`, signs in and is sent
back. Five rounds each. Median per test, with the range in brackets, 25 tests
per cell:

| Login delay | UI login every test | Old helper | `cy.seedToken` |
|---|---|---|---|
| none | 412 ms [399, 554] | 64 ms [52, 161] | 83 ms [69, 225] |
| 300 ms (simulated slow backend) | 683 ms [667, 853] | 364 ms [357, 492] | 78 ms [68, 510] |

Read it this way:

- With a fast login, `cy.seedToken` is not faster than the old helper; it is
  about 20 ms slower per test. Each test restores the cache and sends one
  validation request, and a local login is about as cheap as that request.
- With a slow login it is much faster. Only the first test in a spec pays for
  the login (485 ms for the first test, against 469 ms for the old helper's
  first test). The other four tests cost about 76 ms each, where the old helper
  pays the login again every time (about 362 ms). A 5-test spec takes 829 ms
  against 1929 ms.
- It is also safer than the old helper: it checks the token before using it.

These figures are from one machine (Apple M3 Max, 64 GB, Node 24.18.0,
Cypress 16.5.1 with Electron 43.8.4), a local demo app, and a machine that was
busy with other work (load average between 30 and 48 during the runs).
Whole-run wall clock includes Cypress start-up and moved by several seconds
between runs, so it is left out here. Full tables, raw lines and the whole-run
figures are in `bench/results/`. The numbers show direction on this demo, not
what a real backend will do.

## CI

`.github/workflows/test.yml` runs `npm run typecheck` and `npm test` on every
pull request and on pushes to `main`, on Node 22 and 24. `npm test` builds the
demo app first. The actions are pinned to commit SHAs.

## Limits

- `localStorage` is readable by any script on the page. This helper does not
  make that safer; it only puts the token where your app already looks for it.
- It seeds `localStorage`. For cookies, use Cypress's own `cy.setCookie` inside
  the same `cy.session` setup.
- The demo app and its token rules are made up. The real app's login, token
  and `validatePath` check decide whether the validation step is useful.
- In the demo, signing out only clears the browser's storage. The token itself
  stays valid until it expires or the server restarts, as with most
  stateless tokens.

## Licence

MIT, as declared in `package.json`.

import { authConfig, type LoginResponse, type TestUser } from "./config";
import { isExpired, readStoredToken, toStoredToken } from "./token";

export interface SeedTokenOptions {
  /** Path to open once the session is in place. Leave out to only seed. */
  visit?: string;
  /** Share the cached session between spec files in one run. Default false. */
  cacheAcrossSpecs?: boolean;
}

/**
 * Reads the test account from Cypress env: USER_EMAIL and USER_PASSWORD.
 * Cypress 16 keeps secrets behind cy.env, so this is a chain, not a plain value.
 * Set them as CYPRESS_USER_EMAIL and CYPRESS_USER_PASSWORD.
 */
export function getTestUser(): Cypress.Chainable<TestUser> {
  return cy.env<{ USER_EMAIL?: string; USER_PASSWORD?: string }>(["USER_EMAIL", "USER_PASSWORD"]).then(
    ({ USER_EMAIL, USER_PASSWORD }) => {
      if (!USER_EMAIL || !USER_PASSWORD) {
        throw new Error(
          "Set USER_EMAIL and USER_PASSWORD as Cypress env (CYPRESS_USER_EMAIL and CYPRESS_USER_PASSWORD)."
        );
      }
      return { email: USER_EMAIL, password: USER_PASSWORD };
    }
  );
}

/**
 * Logs in with one API request, keeps the token in localStorage and caches the
 * result with cy.session. Later calls in the same spec restore the cache
 * instead of logging in again. Before it reuses the cache it checks the token
 * against the app; if the app says no, it logs in again.
 *
 * Without a user it reads the account from Cypress env, see getTestUser.
 *
 * The storage is in place before cy.visit runs, so the app finds a session on
 * its first read.
 */
export function seedToken(user?: TestUser, options: SeedTokenOptions = {}): void {
  if (!user) {
    getTestUser().then((envUser) => seedToken(envUser, options));
    return;
  }
  cy.session(
    ["seedToken", user.email],
    () => {
      // failOnStatusCode: false, because a refused login (often a 401) would
      // otherwise fail with a Cypress error that prints the request body,
      // password included. toStoredToken throws a message without it.
      cy.request<LoginResponse>({
        method: "POST",
        url: authConfig.loginPath,
        body: authConfig.loginBody(user),
        failOnStatusCode: false,
      })
        .its("body")
        .then((body) => {
          const token = toStoredToken(user.email, body);
          window.localStorage.setItem(authConfig.usernameKey, user.email);
          window.localStorage.setItem(authConfig.tokenKey, token);
        });
    },
    {
      validate() {
        const token = readStoredToken(window.localStorage.getItem(authConfig.tokenKey));
        cy.wrap(token, { log: false }).then((stored) => {
          if (!stored || isExpired(stored, Date.now())) return false;
          return cy
            .request({
              url: authConfig.validatePath,
              headers: authConfig.authHeader(stored),
              failOnStatusCode: false,
            })
            .its("status")
            .then((status) => status === 200);
        });
      },
      cacheAcrossSpecs: options.cacheAcrossSpecs ?? false,
    }
  );

  if (options.visit) cy.visit(options.visit);
}

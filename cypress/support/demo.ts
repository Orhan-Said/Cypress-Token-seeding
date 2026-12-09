// Helpers for the bundled demo app. The /__test routes exist only when the app
// runs with DEMO_TEST_CONTROLS=1 (npm test sets it).

export interface DemoStats {
  /** Successful POST /api/login calls since the server started. */
  logins: number;
  /** API requests refused with 401 since the server started. */
  unauthorized: number;
}

export function demoStats(): Cypress.Chainable<DemoStats> {
  return cy.request<DemoStats>("/__test/stats").its("body");
}

/** Rotates the server's signing secret: every token issued so far is refused. */
export function expireServerTokens(): Cypress.Chainable<Cypress.Response<unknown>> {
  return cy.request("POST", "/__test/expire-tokens");
}

/** Finds elements by their data-testid attribute. */
export function byTestId(id: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get(`[data-testid="${id}"]`);
}

/** Types into the sign-in form and submits it. The password is not logged. */
export function signInThroughForm(email: string, password: string): void {
  byTestId("login-email").type(email);
  byTestId("login-password").type(password, { log: false });
  byTestId("login-submit").click();
}

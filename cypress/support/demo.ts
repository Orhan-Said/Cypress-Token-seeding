// Helpers for the bundled demo app's /__test routes. They exist only when the
// app runs with DEMO_TEST_CONTROLS=1 (npm test sets it).

export interface DemoStats {
  logins: number;
  activeTokens: number;
}

export function demoStats(): Cypress.Chainable<DemoStats> {
  return cy.request<DemoStats>("/__test/stats").its("body");
}

/** Makes the server reject every token it has issued so far. */
export function expireServerTokens(): Cypress.Chainable<Cypress.Response<unknown>> {
  return cy.request("POST", "/__test/expire-tokens");
}

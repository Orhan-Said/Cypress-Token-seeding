import { byTestId, demoStats, expireServerTokens } from "../support/demo";
import { getTestUser } from "../support/auth/seedToken";

describe("expired or rejected token", () => {
  beforeEach(() => {
    cy.wrap(Cypress.session.clearAllSavedSessions());
  });

  it("logs in again, once, when the server no longer accepts the cached token", () => {
    getTestUser().then((user) => {
      cy.seedToken(user); // first login, session cached
      expireServerTokens(); // the cached token is now refused by /api/me
      demoStats().then((before) => {
        cy.seedToken(user, { visit: "/settings" });
        cy.location("pathname").should("eq", "/settings");
        byTestId("account-email").should("have.value", user.email);
        demoStats().then((after) => {
          expect(after.logins - before.logins, "fresh logins").to.eq(1);
        });
      });
    });
  });

  it("does not log in again while the cached token is still accepted", () => {
    getTestUser().then((user) => {
      cy.seedToken(user);
      demoStats().then((before) => {
        cy.seedToken(user, { visit: "/settings" });
        byTestId("account-email").should("have.value", user.email);
        demoStats().then((after) => {
          expect(after.logins - before.logins, "fresh logins").to.eq(0);
        });
      });
    });
  });
});

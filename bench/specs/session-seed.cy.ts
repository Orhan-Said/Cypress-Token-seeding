import { getTestUser } from "../../cypress/support/auth/seedToken";

describe("bench: cy.seedToken (cy.session)", () => {
  for (let i = 1; i <= 5; i++) {
    it(`test ${i}`, () => {
      getTestUser().then((user) => {
        cy.seedToken(user, { visit: "/settings" });
        cy.location("pathname").should("eq", "/settings");
        cy.get('[data-testid="account-email"]').should("have.value", user.email);
      });
    });
  }
});

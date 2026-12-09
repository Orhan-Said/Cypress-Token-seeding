import { getTestUser } from "../../cypress/support/auth/seedToken";
import { signInThroughForm } from "../../cypress/support/demo";

describe("bench: UI login every test", () => {
  for (let i = 1; i <= 5; i++) {
    it(`test ${i}`, () => {
      getTestUser().then((user) => {
        // The app sends a signed-out visitor to /login and back after sign-in.
        cy.visit("/settings");
        cy.location("pathname").should("eq", "/login");
        signInThroughForm(user.email, user.password);
        cy.location("pathname").should("eq", "/settings");
        cy.get('[data-testid="account-email"]').should("have.value", user.email);
      });
    });
  }
});

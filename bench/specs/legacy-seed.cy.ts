import { getTestUser } from "../../cypress/support/auth/seedToken";
import { seedToken } from "../legacy/auth";

describe("bench: old seedToken helper", () => {
  for (let i = 1; i <= 5; i++) {
    it(`test ${i}`, () => {
      getTestUser().then((user) => {
        seedToken(user.email, user.password, "/settings");
        cy.location("pathname").should("eq", "/settings");
        cy.get('[data-testid="account-email"]').should("have.value", user.email);
      });
    });
  }
});

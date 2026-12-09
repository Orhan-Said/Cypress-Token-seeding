import { getTestUser } from "../../cypress/support/auth/seedToken";

describe("bench: cy.seedToken (cy.session)", () => {
  for (let i = 1; i <= 5; i++) {
    it(`test ${i}`, () => {
      getTestUser().then((user) => {
        cy.seedToken(user, { visit: "/account/settings" });
        cy.location("pathname").should("eq", "/account/settings");
        cy.get("#who").should("have.text", user.email);
      });
    });
  }
});

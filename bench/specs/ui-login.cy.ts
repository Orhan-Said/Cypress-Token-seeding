import { getTestUser } from "../../cypress/support/auth/seedToken";

describe("bench: UI login every test", () => {
  for (let i = 1; i <= 5; i++) {
    it(`test ${i}`, () => {
      getTestUser().then((user) => {
        cy.visit("/login");
        cy.get("#email").type(user.email);
        cy.get("#password").type(user.password, { log: false });
        cy.get("#go").click();
        cy.location("pathname").should("eq", "/account/settings");
        cy.get("#who").should("have.text", user.email);
      });
    });
  }
});

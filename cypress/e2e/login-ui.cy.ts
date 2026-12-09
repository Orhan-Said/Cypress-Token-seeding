import { getTestUser } from "../support/auth/seedToken";

describe("UI login", () => {
  it("signs in through the form and lands on the settings page", () => {
    getTestUser().then((user) => {
      cy.visit("/login");
      cy.get("#email").type(user.email);
      cy.get("#password").type(user.password, { log: false });
      cy.get("#go").click();
      cy.location("pathname").should("eq", "/account/settings");
      cy.get("#who").should("have.text", user.email);
    });
  });

  it("stays on the login page and shows an error for a wrong password", () => {
    getTestUser().then((user) => {
      cy.visit("/login");
      cy.get("#email").type(user.email);
      cy.get("#password").type("not-the-password", { log: false });
      cy.get("#go").click();
      cy.get("#error").should("be.visible").and("have.text", "Login failed");
      cy.location("pathname").should("eq", "/login");
    });
  });
});

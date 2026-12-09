import { getTestUser } from "../support/auth/seedToken";

describe("protected page", () => {
  it("sends a visitor with no token to the login page", () => {
    cy.visit("/account/settings");
    cy.location("pathname").should("eq", "/login");
  });

  it("sends a visitor with a made-up token to the login page", () => {
    cy.visit("/account/settings", {
      onBeforeLoad(win) {
        win.localStorage.setItem("username", "someone@example.test");
        win.localStorage.setItem(
          "token",
          JSON.stringify({ Token: "not-issued-by-the-server", TokenExpiration: "2999-01-01T00:00:00.000Z" })
        );
      },
    });
    cy.location("pathname").should("eq", "/login");
  });

  it("answers 401 on /api/me without a valid token", () => {
    cy.request({ url: "/api/me", failOnStatusCode: false }).its("status").should("eq", 401);
    cy.request({
      url: "/api/me",
      headers: { Authorization: "Bearer nope" },
      failOnStatusCode: false,
    })
      .its("status")
      .should("eq", 401);
  });

  it("lets a seeded user in", () => {
    getTestUser().then((user) => {
      cy.seedToken(user, { visit: "/account/settings" });
      cy.location("pathname").should("eq", "/account/settings");
      cy.get("#who").should("have.text", user.email);
    });
  });
});

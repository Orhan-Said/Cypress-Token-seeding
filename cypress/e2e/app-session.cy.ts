// Checks that only make sense with a real app around the session: the user
// menu, signing out, and what the app does when the server ends a session.
import { byTestId, expireServerTokens, signInThroughForm } from "../support/demo";
import { getTestUser } from "../support/auth/seedToken";

describe("session in the app", () => {
  it("shows the signed-in email in the user menu", () => {
    getTestUser().then((user) => {
      cy.seedToken(user, { visit: "/" });
      byTestId("user-menu-button").should("have.attr", "aria-expanded", "false").click();
      byTestId("user-menu-button").should("have.attr", "aria-expanded", "true");
      byTestId("user-menu-email").should("have.text", user.email);
      cy.get("body").type("{esc}");
      byTestId("user-menu-email").should("not.exist");
    });
  });

  it("signs out, clears the session and returns to /login", () => {
    cy.seedToken(undefined, { visit: "/settings" });
    byTestId("user-menu-button").click();
    byTestId("sign-out").click();
    cy.location("pathname").should("eq", "/login");
    cy.window().its("localStorage").invoke("getItem", "token").should("eq", null);
    cy.window().its("localStorage").invoke("getItem", "username").should("eq", null);
    cy.visit("/settings");
    cy.location("pathname").should("eq", "/login");
  });

  it("sends the user to /login when the server refuses the token mid-session", () => {
    getTestUser().then((user) => {
      cy.seedToken(user, { visit: "/" });
      byTestId("stat-active-projects").should("have.text", "4");
      expireServerTokens();
      cy.contains("a", "Billing migration").click();
      cy.location("pathname").should("eq", "/login");
      cy.location("search").should("eq", "?next=%2Fprojects%2Fp-103");
      byTestId("session-ended").should("be.visible");
      cy.window().its("localStorage").invoke("getItem", "token").should("eq", null);
      signInThroughForm(user.email, user.password);
      cy.location("pathname").should("eq", "/projects/p-103");
      byTestId("project-name").should("have.text", "Billing migration");
    });
  });

  it("shows the email on the settings page and saves a display name", () => {
    getTestUser().then((user) => {
      cy.seedToken(user, { visit: "/settings" });
      byTestId("account-email").should("have.value", user.email).and("have.attr", "readonly");
      byTestId("display-name").should("have.value", "Alex Morgan").clear().type("Alex M.");
      byTestId("save-profile").click();
      byTestId("profile-status").should("have.text", "Saved.");
      byTestId("user-menu-button").should("contain.text", "Alex M.");
      // Put the name back for the other tests.
      byTestId("display-name").clear().type("Alex Morgan");
      byTestId("save-profile").click();
      byTestId("user-menu-button").should("contain.text", "Alex Morgan");
    });
  });

  it("shows a not-found page for a project that does not exist", () => {
    cy.seedToken(undefined, { visit: "/projects/p-999" });
    byTestId("project-not-found").should("contain.text", "Project not found");
  });

  it("opens the navigation from the menu button on a narrow screen", () => {
    cy.viewport(375, 812);
    cy.seedToken(undefined, { visit: "/" });
    byTestId("main-nav").should("not.be.visible");
    byTestId("nav-toggle").click();
    byTestId("main-nav").should("be.visible");
    byTestId("main-nav").contains("a", "Settings").click();
    cy.location("pathname").should("eq", "/settings");
    byTestId("main-nav").should("not.be.visible");
  });
});

import { getTestUser } from "../support/auth/seedToken";
import { byTestId, signInThroughForm } from "../support/demo";

describe("UI login", () => {
  it("signs in through the form and lands on the dashboard", () => {
    getTestUser().then((user) => {
      cy.visit("/login");
      signInThroughForm(user.email, user.password);
      cy.location("pathname").should("eq", "/");
      byTestId("page-title").should("have.text", "Dashboard");
      byTestId("stat-active-projects").should("have.text", "4");
      byTestId("stat-open-tasks").should("have.text", "12");
      byTestId("stat-due-this-week").should("have.text", "6");
      byTestId("stat-completed-tasks").should("have.text", "10");
      byTestId("project-row").should("have.length", 5);
      cy.window().its("localStorage").invoke("getItem", "username").should("eq", user.email);
    });
  });

  it("shows an error and stays on /login for a wrong password", () => {
    getTestUser().then((user) => {
      cy.visit("/login");
      signInThroughForm(user.email, "not-the-password");
      byTestId("login-error").should("be.visible").and("have.text", "Incorrect email or password.");
      cy.location("pathname").should("eq", "/login");
      cy.window().its("localStorage").invoke("getItem", "token").should("eq", null);
    });
  });

  it("shows a loading state while the sign-in request is in flight", () => {
    cy.intercept("POST", "/api/login", (req) => {
      req.on("response", (res) => {
        res.setDelay(800);
      });
    }).as("login");
    getTestUser().then((user) => {
      cy.visit("/login");
      signInThroughForm(user.email, user.password);
      byTestId("login-submit").should("be.disabled").and("have.text", "Signing in");
      byTestId("login-email").should("be.disabled");
      cy.wait("@login");
      cy.location("pathname").should("eq", "/");
    });
  });

  it("returns to the page the visitor asked for after signing in", () => {
    getTestUser().then((user) => {
      cy.visit("/projects/p-103");
      cy.location("pathname").should("eq", "/login");
      cy.location("search").should("eq", "?next=%2Fprojects%2Fp-103");
      signInThroughForm(user.email, user.password);
      cy.location("pathname").should("eq", "/projects/p-103");
      byTestId("project-name").should("have.text", "Billing migration");
    });
  });
});

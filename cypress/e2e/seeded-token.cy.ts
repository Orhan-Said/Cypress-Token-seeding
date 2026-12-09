import { demoStats, byTestId } from "../support/demo";
import { getTestUser } from "../support/auth/seedToken";

describe("seeded token", () => {
  it("opens a project page signed in, without the login form", () => {
    // cy.request is not seen by cy.intercept, so this counts only logins
    // made by the page itself.
    cy.intercept("POST", "/api/login").as("formLogin");
    getTestUser().then((user) => {
      cy.seedToken(user, { visit: "/projects/p-103" });
      cy.location("pathname").should("eq", "/projects/p-103");
      byTestId("project-name").should("have.text", "Billing migration");
      byTestId("project-owner").should("have.text", "Jordan Blake");
      byTestId("task-row").should("have.length", 4);
      byTestId("login-form").should("not.exist");
      cy.get("@formLogin.all").should("have.length", 0);
    });
  });

  it("reads the account from env when no user is passed", () => {
    getTestUser().then((user) => {
      cy.seedToken(undefined, { visit: "/settings" });
      cy.location("pathname").should("eq", "/settings");
      byTestId("account-email").should("have.value", user.email);
    });
  });

  it("fails with a clear message for a wrong password, without the password", (done) => {
    const password = "wrong-password-4821";
    cy.on("fail", (error) => {
      expect(error.message).to.include("Login failed for nobody@example.test");
      expect(error.message).not.to.include(password);
      done();
    });
    cy.seedToken({ email: "nobody@example.test", password });
  });
});

// The tests below run in order: the session made for the first one is
// restored for the others, and the last test counts the logins.
describe("session reuse across tests", () => {
  let loginsAtStart = 0;

  before(() => {
    cy.wrap(Cypress.session.clearAllSavedSessions());
    demoStats().then((stats) => {
      loginsAtStart = stats.logins;
    });
  });

  beforeEach(() => {
    cy.seedToken(undefined, { visit: "/" });
  });

  for (const n of [1, 2, 3]) {
    it(`test ${n} starts signed in on the dashboard`, () => {
      byTestId("page-title").should("have.text", "Dashboard");
      byTestId("project-row").should("have.length", 5);
    });
  }

  it("made exactly one login request for all of the above", () => {
    demoStats().then((stats) => {
      expect(stats.logins - loginsAtStart).to.eq(1);
    });
  });
});

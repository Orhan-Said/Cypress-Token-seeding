import { demoStats } from "../support/demo";
import { getTestUser } from "../support/auth/seedToken";

describe("seeded token", () => {
  it("opens the settings page signed in, without the login form", () => {
    getTestUser().then((user) => {
      cy.seedToken(user, { visit: "/account/settings" });
      cy.location("pathname").should("eq", "/account/settings");
      cy.get("#who").should("have.text", user.email);
    });
  });

  it("reads the account from env when no user is passed", () => {
    getTestUser().then((user) => {
      cy.seedToken(undefined, { visit: "/account/settings" });
      cy.location("pathname").should("eq", "/account/settings");
      cy.get("#who").should("have.text", user.email);
    });
  });

  it("fails with a clear message for a wrong password", (done) => {
    cy.on("fail", (error) => {
      expect(error.message).to.include("Login failed for nobody@example.test");
      done();
    });
    cy.seedToken({ email: "nobody@example.test", password: "wrong" });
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
    cy.seedToken(undefined, { visit: "/account/settings" });
  });

  for (const n of [1, 2, 3]) {
    it(`test ${n} starts signed in`, () => {
      cy.get("#who").should("not.be.empty");
    });
  }

  it("made exactly one login request for all of the above", () => {
    demoStats().then((stats) => {
      expect(stats.logins - loginsAtStart).to.eq(1);
    });
  });
});

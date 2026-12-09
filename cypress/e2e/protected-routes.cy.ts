import { byTestId } from "../support/demo";
import { getTestUser } from "../support/auth/seedToken";

// base64url of a JSON value, for building tokens the server never signed.
const encode = (value: object) =>
  btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const claims = { sub: "u-1", email: "someone@example.test", iat: 1767225600, exp: 4102444800 };
// Right shape, right algorithm, made-up signature.
const forgedToken = `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}.${"A".repeat(43)}`;
// Unsigned token that claims it needs no signature.
const unsignedToken = `${encode({ alg: "none", typ: "JWT" })}.${encode(claims)}.`;

describe("protected routes", () => {
  it("sends a visitor with no token to /login and remembers where they were going", () => {
    cy.visit("/settings");
    cy.location("pathname").should("eq", "/login");
    cy.location("search").should("eq", "?next=%2Fsettings");
    byTestId("login-form").should("be.visible");
  });

  it("sends a visitor with a forged token to /login and clears it", () => {
    cy.visit("/projects/p-101", {
      onBeforeLoad(win) {
        win.localStorage.setItem("username", "someone@example.test");
        win.localStorage.setItem(
          "token",
          JSON.stringify({ Token: forgedToken, TokenExpiration: "2100-01-01T00:00:00.000Z" })
        );
      },
    });
    cy.location("pathname").should("eq", "/login");
    byTestId("session-ended").should("have.text", "Your session has ended. Sign in again to continue.");
    cy.window().its("localStorage").invoke("getItem", "token").should("eq", null);
  });

  it("answers 401 on every API route without a valid token", () => {
    const attempts: { url: string; method?: string; token?: string }[] = [
      { url: "/api/me" },
      { url: "/api/me", token: "nope" },
      { url: "/api/me", token: forgedToken },
      { url: "/api/me", token: unsignedToken },
      { url: "/api/me", method: "PATCH" },
      { url: "/api/projects" },
      { url: "/api/projects/p-101", token: forgedToken },
    ];
    for (const attempt of attempts) {
      cy.request({
        url: attempt.url,
        method: attempt.method ?? "GET",
        headers: attempt.token ? { Authorization: `Bearer ${attempt.token}` } : {},
        body: attempt.method === "PATCH" ? { name: "x" } : undefined,
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status, `${attempt.method ?? "GET"} ${attempt.url}`).to.eq(401);
        expect(response.headers["www-authenticate"]).to.eq('Bearer error="invalid_token"');
      });
    }
  });

  it("lets a seeded user in", () => {
    getTestUser().then((user) => {
      cy.seedToken(user, { visit: "/settings" });
      cy.location("pathname").should("eq", "/settings");
      byTestId("account-email").should("have.value", user.email);
    });
  });
});

// Plain-function checks. No browser page is involved.
import type { LoginResponse } from "../support/auth/config";
import { isExpired, readStoredToken, toStoredToken } from "../support/auth/token";

const ok: LoginResponse = {
  IsSuccessful: true,
  Data: { IsLoginSuccessful: true, Token: 'ab"c', TokenExpiration: "2030-01-01T00:00:00.000Z" },
};

describe("token helpers", () => {
  it("builds valid JSON even when the token contains a quote", () => {
    const text = toStoredToken("a@example.test", ok);
    expect(JSON.parse(text)).to.deep.eq({
      Token: 'ab"c',
      TokenExpiration: "2030-01-01T00:00:00.000Z",
      LoginErrors: [],
      IsLoginSuccessful: true,
    });
  });

  it("refuses a failed login and names the account, not the password", () => {
    const failed: LoginResponse = {
      IsSuccessful: false,
      Data: { IsLoginSuccessful: false, Token: null, TokenExpiration: null },
    };
    expect(() => toStoredToken("a@example.test", failed)).to.throw(
      "Login failed for a@example.test: the API did not report a successful login."
    );
  });

  it("refuses a response that is not a login response at all", () => {
    const message = "Login failed for a@example.test: the API did not report a successful login.";
    expect(() => toStoredToken("a@example.test", null)).to.throw(message);
    expect(() => toStoredToken("a@example.test", {} as LoginResponse)).to.throw(message);
    expect(() => toStoredToken("a@example.test", "<html>error</html>" as unknown as LoginResponse)).to.throw(message);
  });

  it("reads back what it wrote and rejects broken values", () => {
    const text = toStoredToken("a@example.test", ok);
    expect(readStoredToken(text)?.Token).to.eq('ab"c');
    expect(readStoredToken(null)).to.eq(null);
    expect(readStoredToken("not json")).to.eq(null);
    expect(readStoredToken('{"Token":""}')).to.eq(null);
  });

  it("treats a past or unparseable expiry as expired", () => {
    const token = JSON.parse(toStoredToken("a@example.test", ok));
    const now = Date.parse("2030-01-01T00:00:00.000Z");
    expect(isExpired(token, now - 1)).to.eq(false);
    expect(isExpired(token, now)).to.eq(true);
    expect(isExpired({ ...token, TokenExpiration: "garbage" }, now - 1)).to.eq(true);
  });
});

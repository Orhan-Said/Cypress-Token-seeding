// A small demo app for the test suite. No dependencies.
//
//   GET  /login             login form
//   POST /login             { UserName, Password } -> { IsSuccessful, Data: { IsLoginSuccessful, Token, TokenExpiration } }
//   GET  /account/settings  protected page, needs a token in localStorage
//   GET  /api/me            200 { email } for a valid bearer token, 401 otherwise
//
// Settings (environment):
//   DEMO_USER_EMAIL, DEMO_USER_PASSWORD  the one account that can log in (both required)
//   PORT                                 default 4300
//   LOGIN_DELAY_MS                       fixed delay added to POST /login, default 0
//   TOKEN_TTL_MS                         token lifetime, default one hour
//   DEMO_TEST_CONTROLS=1                 enables the /__test routes below
//
// Test routes, only when DEMO_TEST_CONTROLS=1:
//   GET  /__test/stats           { logins, activeTokens }
//   POST /__test/expire-tokens   makes every issued token invalid
const http = require("http");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

function readSettings(env) {
  const email = env.DEMO_USER_EMAIL;
  const password = env.DEMO_USER_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "Set DEMO_USER_EMAIL and DEMO_USER_PASSWORD. The demo app has no built-in account."
    );
  }
  return {
    email,
    password,
    port: Number(env.PORT || 4300),
    loginDelayMs: Number(env.LOGIN_DELAY_MS || 0),
    tokenTtlMs: Number(env.TOKEN_TTL_MS || 60 * 60 * 1000),
    testControls: env.DEMO_TEST_CONTROLS === "1",
  };
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function createDemoServer(settings) {
  const tokens = new Map(); // token -> expiry time in ms
  let logins = 0;
  const page = (name) => fs.readFileSync(path.join(__dirname, "pages", name), "utf8");

  const send = (res, status, type, body) => {
    res.writeHead(status, { "content-type": type });
    res.end(body);
  };
  const sendJson = (res, status, value) =>
    send(res, status, "application/json", JSON.stringify(value));

  const handleLogin = (req, res) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      setTimeout(() => {
        let body = {};
        try {
          body = JSON.parse(raw);
        } catch (error) {}
        const ok =
          safeEqual(body.UserName ?? "", settings.email) &&
          safeEqual(body.Password ?? "", settings.password);
        let token = null;
        let expiration = null;
        if (ok) {
          logins += 1;
          token = crypto.randomUUID();
          const expiresAt = Date.now() + settings.tokenTtlMs;
          tokens.set(token, expiresAt);
          expiration = new Date(expiresAt).toISOString();
        }
        sendJson(res, 200, {
          IsSuccessful: ok,
          Data: { IsLoginSuccessful: ok, Token: token, TokenExpiration: expiration },
        });
      }, settings.loginDelayMs);
    });
  };

  const handleMe = (req, res) => {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    const expiresAt = tokens.get(token);
    if (!expiresAt || expiresAt <= Date.now()) {
      return sendJson(res, 401, { error: "invalid or expired token" });
    }
    sendJson(res, 200, { email: settings.email });
  };

  return http.createServer((req, res) => {
    const url = req.url.split("?")[0];
    if (req.method === "POST" && url === "/login") return handleLogin(req, res);
    if (req.method === "GET" && url === "/login") return send(res, 200, "text/html", page("login.html"));
    if (req.method === "GET" && url === "/account/settings") return send(res, 200, "text/html", page("settings.html"));
    if (req.method === "GET" && url === "/api/me") return handleMe(req, res);
    if (settings.testControls && req.method === "GET" && url === "/__test/stats") {
      return sendJson(res, 200, { logins, activeTokens: tokens.size });
    }
    if (settings.testControls && req.method === "POST" && url === "/__test/expire-tokens") {
      tokens.clear();
      return sendJson(res, 200, { ok: true });
    }
    send(res, 404, "text/plain", "not found");
  });
}

module.exports = { createDemoServer, readSettings };

if (require.main === module) {
  const settings = readSettings(process.env);
  createDemoServer(settings).listen(settings.port, "127.0.0.1", () => {
    console.log(`demo app on http://127.0.0.1:${settings.port} (login delay ${settings.loginDelayMs} ms)`);
  });
}

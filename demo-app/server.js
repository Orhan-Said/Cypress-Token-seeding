// The demo app: a small project tracker ("Mosswork") with a JSON API, served
// from one port. The React app in demo-app/web is built into demo-app/dist by
// `npm run build`; this server serves it and the API side by side.
//
// Settings (environment):
//   DEMO_USER_EMAIL, DEMO_USER_PASSWORD  the one account that can sign in (both required)
//   PORT                                 default 4300
//   TOKEN_TTL_MS                         session token lifetime, default one hour
//   DEMO_TEST_CONTROLS=1                 turns on the test-only settings and routes below
//
// Test-only, ignored unless DEMO_TEST_CONTROLS=1:
//   LOGIN_DELAY_MS                       fixed delay added to POST /api/login, default 0
//   GET  /__test/stats                   { logins, unauthorized }
//   POST /__test/expire-tokens           new signing secret: every token issued so far is refused
//
// See demo-app/server/api.js for the API routes.
const http = require("http");
const path = require("path");
const jwt = require("./server/jwt");
const { createApi } = require("./server/api");
const { createStatic } = require("./server/static");

function readSettings(env) {
  const email = env.DEMO_USER_EMAIL;
  const password = env.DEMO_USER_PASSWORD;
  if (!email || !password) {
    throw new Error("Set DEMO_USER_EMAIL and DEMO_USER_PASSWORD. The demo app has no built-in account.");
  }
  const testControls = env.DEMO_TEST_CONTROLS === "1";
  return {
    email,
    password,
    port: Number(env.PORT || 4300),
    tokenTtlMs: Number(env.TOKEN_TTL_MS || 60 * 60 * 1000),
    testControls,
    loginDelayMs: testControls ? Number(env.LOGIN_DELAY_MS || 0) : 0,
    distDir: env.DEMO_DIST_DIR || path.join(__dirname, "dist"),
  };
}

const SECURITY_HEADERS = {
  "content-security-policy":
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; " +
    "object-src 'none'; base-uri 'none'; form-action 'self'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

function createDemoServer(settings) {
  // A random secret per process: restarting the server signs everyone out.
  const state = { secret: jwt.newSecret(), logins: 0, unauthorized: 0 };
  const api = createApi(settings, state);
  const serveApp = createStatic(settings.distDir);

  const sendJson = (res, status, value) => {
    res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
    res.end(JSON.stringify(value));
  };

  const testRoute = (req, res, pathname) => {
    if (req.method === "GET" && pathname === "/__test/stats") {
      return sendJson(res, 200, { logins: state.logins, unauthorized: state.unauthorized });
    }
    if (req.method === "POST" && pathname === "/__test/expire-tokens") {
      state.secret = jwt.newSecret();
      return sendJson(res, 200, { ok: true });
    }
    sendJson(res, 404, { error: "not found" });
  };

  return http.createServer(async (req, res) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
    const { pathname } = new URL(req.url, "http://localhost");
    if (await api(req, res, pathname)) return;
    if (pathname.startsWith("/__test/")) {
      if (settings.testControls) return testRoute(req, res, pathname);
      return sendJson(res, 404, { error: "not found" });
    }
    serveApp(req, res, pathname);
  });
}

module.exports = { createDemoServer, readSettings };

if (require.main === module) {
  const settings = readSettings(process.env);
  createDemoServer(settings).listen(settings.port, "127.0.0.1", () => {
    const extras = settings.testControls ? `, test controls on, login delay ${settings.loginDelayMs} ms` : "";
    console.log(`demo app on http://127.0.0.1:${settings.port}${extras}`);
  });
}

// The JSON API of the demo app.
//
//   POST  /api/login         { UserName, Password }
//                            200 { IsSuccessful: true, Data: { IsLoginSuccessful, Token, TokenExpiration } }
//                            401 the same shape with IsSuccessful false and a Message
//   GET   /api/me            200 { id, email, name }
//   PATCH /api/me            { name } -> 200 { id, email, name }
//   GET   /api/projects      200 { projects: [...], summary: {...} }
//   GET   /api/projects/:id  200 project with its tasks, 404 if unknown
//
// Every route but /api/login needs `Authorization: Bearer <token>` and answers
// 401 without a valid, unexpired token.
//
// The login payload keeps the shape of the app the helper was first written
// for, so the old helper in bench/legacy can still sign in.
const crypto = require("crypto");
const jwt = require("./jwt");
const { createWorkspace } = require("./data");

const MAX_BODY_BYTES = 16 * 1024;

function safeEqual(a, b) {
  const left = crypto.createHash("sha256").update(String(a)).digest();
  const right = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(left, right);
}

function sendJson(res, status, value, headers = {}) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers });
  res.end(JSON.stringify(value));
}

/** Reads a JSON body. Resolves to undefined for a missing or broken body. */
function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size <= MAX_BODY_BYTES) chunks.push(chunk);
    });
    req.on("end", () => {
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("body too large"), { status: 413 }));
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        resolve(undefined);
      }
    });
    req.on("error", reject);
  });
}

const failedLogin = (message) => ({
  IsSuccessful: false,
  Message: message,
  Data: { IsLoginSuccessful: false, Token: null, TokenExpiration: null },
});

/**
 * Creates the API. `state` holds what the test routes need to see or change:
 * the signing secret and the login count.
 */
function createApi(settings, state) {
  const user = { id: "u-1", email: settings.email, name: "Alex Morgan" };
  const workspace = createWorkspace();

  const unauthorized = (res) => {
    state.unauthorized += 1;
    sendJson(res, 401, { error: "unauthorized" }, { "www-authenticate": 'Bearer error="invalid_token"' });
  };

  const authenticate = (req) => {
    const match = /^Bearer (\S+)$/.exec(req.headers.authorization || "");
    if (!match) return null;
    const claims = jwt.verify(match[1], state.secret);
    return claims && claims.sub === user.id ? claims : null;
  };

  async function login(req, res) {
    const body = await readJson(req);
    if (settings.loginDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, settings.loginDelayMs));
    if (!body || typeof body.UserName !== "string" || typeof body.Password !== "string") {
      return sendJson(res, 400, failedLogin("Enter an email and a password."));
    }
    const ok = safeEqual(body.UserName.trim().toLowerCase(), user.email.toLowerCase()) && safeEqual(body.Password, settings.password);
    if (!ok) return sendJson(res, 401, failedLogin("Incorrect email or password."));
    state.logins += 1;
    const nowSeconds = Math.floor(Date.now() / 1000);
    const exp = nowSeconds + Math.max(1, Math.round(settings.tokenTtlMs / 1000));
    const token = jwt.sign({ sub: user.id, email: user.email, iat: nowSeconds, exp }, state.secret);
    sendJson(res, 200, {
      IsSuccessful: true,
      Data: { IsLoginSuccessful: true, Token: token, TokenExpiration: new Date(exp * 1000).toISOString() },
    });
  }

  async function updateMe(req, res) {
    const body = await readJson(req);
    const name = body && typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 1 || name.length > 60) {
      return sendJson(res, 400, { error: "The display name must be 1 to 60 characters." });
    }
    user.name = name;
    sendJson(res, 200, user);
  }

  function getProject(res, id) {
    const project = workspace.getProject(id);
    if (project) sendJson(res, 200, project);
    else sendJson(res, 404, { error: "project not found" });
  }

  async function route(req, res, pathname) {
    const { method } = req;
    if (pathname === "/api/login") {
      if (method === "POST") return login(req, res);
      return sendJson(res, 405, { error: "method not allowed" }, { allow: "POST" });
    }
    if (!authenticate(req)) return unauthorized(res);
    if (pathname === "/api/me" && method === "GET") return sendJson(res, 200, user);
    if (pathname === "/api/me" && method === "PATCH") return updateMe(req, res);
    if (pathname === "/api/projects" && method === "GET") return sendJson(res, 200, workspace.listProjects());
    const project = /^\/api\/projects\/([\w-]+)$/.exec(pathname);
    if (project && method === "GET") return getProject(res, project[1]);
    sendJson(res, 404, { error: "not found" });
  }

  /** Handles /api/* requests. Returns false for paths it does not own. */
  return async function handle(req, res, pathname) {
    if (!pathname.startsWith("/api/")) return false;
    try {
      await route(req, res, pathname);
    } catch (error) {
      const status = error.status === 413 ? 413 : 500;
      sendJson(res, status, { error: status === 413 ? "body too large" : "server error" });
    }
    return true;
  };
}

module.exports = { createApi };

// Signed session tokens: JSON Web Tokens with HMAC-SHA256 (HS256), built on
// node:crypto. Only HS256 is accepted, so a token with "alg": "none" or any
// other algorithm is refused.
const crypto = require("crypto");

const HEADER = { alg: "HS256", typ: "JWT" };

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

function sign(payload, secret) {
  const head = `${encode(HEADER)}.${encode(payload)}`;
  const signature = crypto.createHmac("sha256", secret).update(head).digest("base64url");
  return `${head}.${signature}`;
}

/**
 * Returns the payload of a token this secret signed and that has not expired,
 * or null for anything else.
 */
function verify(token, secret, nowMs = Date.now()) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [head, body, signature] = parts;
  let header;
  let payload;
  try {
    header = JSON.parse(Buffer.from(head, "base64url").toString("utf8"));
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!header || header.alg !== "HS256" || header.typ !== "JWT") return null;
  const expected = crypto.createHmac("sha256", secret).update(`${head}.${body}`).digest();
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  if (!payload || typeof payload.exp !== "number" || payload.exp * 1000 <= nowMs) return null;
  return payload;
}

function newSecret() {
  return crypto.randomBytes(32);
}

module.exports = { sign, verify, newSecret };

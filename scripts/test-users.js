// Gives the demo app and Cypress the same test account without keeping a
// password in the repository.
//
// If DEMO_USER_EMAIL and DEMO_USER_PASSWORD are already set they are used.
// Otherwise a throwaway account is generated for this process tree.
//
// Cypress reads values that start with CYPRESS_ as its env, so the same
// account is also exposed as CYPRESS_USER_EMAIL and CYPRESS_USER_PASSWORD.
//
// It also turns on the demo app's /__test routes (DEMO_TEST_CONTROLS=1) unless
// you set that variable yourself, because the specs use them.
const crypto = require("crypto");

function withTestUsers(env = process.env) {
  const email = env.DEMO_USER_EMAIL || `user-${crypto.randomBytes(4).toString("hex")}@example.test`;
  const password = env.DEMO_USER_PASSWORD || crypto.randomBytes(18).toString("base64url");
  return {
    ...env,
    DEMO_USER_EMAIL: email,
    DEMO_USER_PASSWORD: password,
    DEMO_TEST_CONTROLS: env.DEMO_TEST_CONTROLS || "1",
    CYPRESS_USER_EMAIL: email,
    CYPRESS_USER_PASSWORD: password,
  };
}

module.exports = { withTestUsers };

// Command-line use: node scripts/test-users.js <command> [args...]
if (require.main === module) {
  const { spawn } = require("child_process");
  const [command, ...args] = process.argv.slice(2);
  if (!command) {
    console.error("usage: node scripts/test-users.js <command> [args...]");
    process.exit(2);
  }
  const child = spawn(command, args, { stdio: "inherit", env: withTestUsers() });
  child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
}

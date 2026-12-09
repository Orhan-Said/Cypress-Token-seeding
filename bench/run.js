// Times three ways of starting a test on the settings page (/settings), signed in.
//
//   node bench/run.js <label> <runs> <loginDelayMs>
//   node bench/run.js delay0 5 0
//   node bench/run.js delay300 5 300
//
// For each run it executes the three specs in bench/specs, one fresh
// `cypress run` each, always in the same order. Each spec has 5 tests.
// It starts its own demo app with a generated account and the given login
// delay, and writes one JSON line per run to bench/results/<label>.jsonl.
const { spawn, execSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const cypress = require("cypress");
const { withTestUsers } = require("../scripts/test-users");

const SPECS = ["ui-login", "legacy-seed", "session-seed"];

async function waitFor(url) {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch (error) {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`demo app did not answer at ${url}`);
}

async function main() {
  const [label, runsArg, delayArg] = process.argv.slice(2);
  const runs = Number(runsArg);
  const delay = Number(delayArg);
  if (!label || !(runs > 0) || Number.isNaN(delay)) {
    console.error("usage: node bench/run.js <label> <runs> <loginDelayMs>");
    process.exit(2);
  }
  const port = Number(process.env.PORT || 4320);
  const env = { ...withTestUsers(), PORT: String(port), LOGIN_DELAY_MS: String(delay) };
  Object.assign(process.env, env);

  const server = spawn(process.execPath, [path.join(__dirname, "../demo-app/server.js")], { env, stdio: "inherit" });
  const outFile = path.join(__dirname, "results", `${label}.jsonl`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const lines = [];
  try {
    await waitFor(`http://127.0.0.1:${port}/login`);
    lines.push({
      meta: {
        label,
        runs,
        loginDelayMs: delay,
        machine: `${os.cpus()[0].model}, ${os.totalmem() / 2 ** 30} GB, ${os.type()} ${os.release()}`,
        node: process.version,
        cypress: execSync("npx cypress --version", { cwd: path.join(__dirname, "..") }).toString().trim().split("\n"),
        startedAt: new Date().toISOString(),
      },
    });
    for (let run = 1; run <= runs; run++) {
      for (const spec of SPECS) {
        const started = process.hrtime.bigint();
        const result = await cypress.run({
          spec: `bench/specs/${spec}.cy.ts`,
          quiet: true,
          config: {
            baseUrl: `http://127.0.0.1:${port}`,
            specPattern: "bench/specs/**/*.cy.ts",
            screenshotOnRunFailure: false,
          },
        });
        const wallMs = Math.round(Number(process.hrtime.bigint() - started) / 1e6);
        const r = result.runs[0];
        const line = {
          label,
          spec,
          run,
          wallMs,
          passed: r.stats.passes,
          failed: r.stats.failures,
          specDurationMs: r.stats.duration,
          testMs: r.tests.map((t) => t.duration),
        };
        lines.push(line);
        console.log(`run ${run} ${spec}: passed ${line.passed} failed ${line.failed} spec ${line.specDurationMs} ms wall ${wallMs} ms`);
      }
    }
  } finally {
    server.kill();
    fs.writeFileSync(outFile, lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

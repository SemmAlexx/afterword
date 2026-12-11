import "./setup.mjs";
import { dotnet, dotnetEnv } from "./dotnet.mjs";
import { spawn, execFileSync } from "node:child_process";
import { existsSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import net from "node:net";
import { randomUUID } from "node:crypto";
import pg from "pg";
if (existsSync(".env")) process.loadEnvFile(".env");
const test = process.argv.includes("--test"),
  directory = resolve(".artifacts/native"),
  external = process.env.CASELANE_EXTERNAL_DB === "1";
mkdirSync(directory, { recursive: true, mode: 0o700 });
const cluster = join(directory, "cluster");
let app,
  started = false,
  stopping = false;
for (const port of external ? [8821] : [8821, 8823])
  await new Promise((ok, no) => {
    const s = net.createServer();
    s.once("error", () =>
      no(
        Error(
          "A required local port is occupied; existing services are not modified.",
        ),
      ),
    );
    s.listen(port, "127.0.0.1", () => s.close(ok));
  });
const bin = process.env.CASELANE_PG_BIN;
function stop() {
  if (stopping) return;
  stopping = true;
  if (app?.exitCode === null) app.kill("SIGTERM");
  else finish();
}
function finish() {
  if (started) {
    started = false;
    execFileSync(
      join(bin, "pg_ctl"),
      ["-D", cluster, "-m", "fast", "-w", "stop"],
      { stdio: "ignore" },
    );
  }
  process.exit(app?.exitCode ?? 0);
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
try {
  if (!external) {
    if (!bin || !existsSync(join(bin, "pg_ctl")))
      throw Error(
        "Set CASELANE_PG_BIN to an installed PostgreSQL bin directory, or use the documented local Docker database.",
      );
    const pw = join(directory, "password");
    if (!existsSync(pw))
      writeFileSync(pw, process.env.CASELANE_DB_PASSWORD, {
        mode: 0o600,
        flag: "wx",
      });
    if (!existsSync(join(cluster, "PG_VERSION")))
      execFileSync(
        join(bin, "initdb"),
        [
          "-D",
          cluster,
          "-U",
          "caselane",
          "--pwfile",
          pw,
          "--auth-host=scram-sha-256",
          "--auth-local=scram-sha-256",
          "--encoding=UTF8",
          "--locale=C",
        ],
        { stdio: "ignore" },
      );
    execFileSync(
      join(bin, "pg_ctl"),
      [
        "-D",
        cluster,
        "-l",
        join(directory, "postgres.log"),
        "-o",
        "-h 127.0.0.1 -p 8823 -k ''",
        "-w",
        "start",
      ],
      { stdio: "ignore" },
    );
    started = true;
    const c = new pg.Client({
      host: "127.0.0.1",
      port: 8823,
      user: "caselane",
      password: process.env.CASELANE_DB_PASSWORD,
      database: "postgres",
    });
    await c.connect();
    if (
      !(await c.query("SELECT 1 FROM pg_database WHERE datname='caselane'"))
        .rowCount
    )
      await c.query("CREATE DATABASE caselane");
    await c.end();
  }
  if (process.argv.includes("--database-only")) {
    console.log("Owned local PostgreSQL ready; no application started.");
    setInterval(() => {}, 1000);
  } else {
    const env = {
      ...dotnetEnv,
      ...(test
        ? { CASELANE_SCHEMA: "cl_browser_" + randomUUID().replaceAll("-", "") }
        : {}),
    };
    app = spawn(dotnet, ["server/bin/Release/net10.0/CaseLane.dll"], {
      stdio: "inherit",
      env,
    });
    app.on("exit", finish);
  }
} catch (e) {
  if (started)
    execFileSync(
      join(bin, "pg_ctl"),
      ["-D", cluster, "-m", "fast", "-w", "stop"],
      { stdio: "ignore" },
    );
  throw e;
}

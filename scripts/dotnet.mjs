import "./setup.mjs";
import { existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { spawn } from "node:child_process";
export const dotnet =
  process.env.CASELANE_DOTNET_BIN ??
  (existsSync(".artifacts/dotnet/dotnet")
    ? resolve(".artifacts/dotnet/dotnet")
    : "dotnet");
mkdirSync(".artifacts/dotnet-home", { recursive: true, mode: 0o700 });
export const dotnetEnv = {
  ...process.env,
  DOTNET_CLI_HOME: resolve(".artifacts/dotnet-home"),
  NUGET_PACKAGES: resolve(".artifacts/nuget"),
  DOTNET_CLI_TELEMETRY_OPTOUT: "1",
  DOTNET_SKIP_FIRST_TIME_EXPERIENCE: "1",
  ...(dotnet === "dotnet" ? {} : { DOTNET_ROOT: dirname(dotnet) }),
};
if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve("scripts/dotnet.mjs")
) {
  const child = spawn(dotnet, process.argv.slice(2), {
    stdio: "inherit",
    env: dotnetEnv,
  });
  child.on("error", () => {
    console.error(
      "Install the SDK pinned in global.json, or set CASELANE_DOTNET_BIN.",
    );
    process.exitCode = 1;
  });
  child.on("exit", (code) => {
    process.exitCode = code ?? 1;
  });
}

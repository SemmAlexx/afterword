import { readFileSync, writeFileSync, existsSync } from "node:fs";
const lock = JSON.parse(readFileSync("package-lock.json"));
const npm = Object.entries(lock.packages)
  .filter(([p]) => p)
  .map(([p, d]) => {
    const file = p + "/package.json",
      v = existsSync(file) ? JSON.parse(readFileSync(file)) : d;
    return {
      name: v.name ?? p.split("node_modules/").at(-1),
      version: v.version,
      license: v.license ?? d.license ?? "UNDECLARED",
    };
  });
writeFileSync(
  ".artifacts/npm-licenses.json",
  JSON.stringify(npm, null, 2) + "\n",
);
console.log("Recorded " + npm.length + " locked npm package licenses.");

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
process.umask(0o077);
mkdirSync(".artifacts", { recursive: true, mode: 0o700 });
if (!existsSync(".env"))
  writeFileSync(
    ".env",
    "CASELANE_DB_PASSWORD=" +
      randomBytes(24).toString("base64url") +
      "\nCASELANE_DEMO_PASSWORD=" +
      randomBytes(24).toString("base64url") +
      "\n",
    { mode: 0o600, flag: "wx" },
  );
process.loadEnvFile(".env");
const identities = [
  "morgan@northstar.example.invalid — Agent",
  "casey@northstar.example.invalid — Agent",
  "avery@northstar.example.invalid — Customer",
  "drew@northstar.example.invalid — Customer",
  "rowan@seabrook.example.invalid — Agent",
  "blair@seabrook.example.invalid — Customer",
];
writeFileSync(
  ".artifacts/demo-access.txt",
  "LOCAL SYNTHETIC IDENTITIES\n\n" +
    identities.join("\n") +
    "\n\nGenerated local password for these identities:\n" +
    process.env.CASELANE_DEMO_PASSWORD +
    "\n\nDo not publish this file.\n",
  { mode: 0o600 },
);
console.log(
  "Private local configuration and synthetic sign-in details are ready.",
);

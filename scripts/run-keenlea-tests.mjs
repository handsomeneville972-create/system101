import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, ".keenlea-tests-out");
const tsc = path.join(root, "node_modules", "typescript", "bin", "tsc");

fs.rmSync(out, { recursive: true, force: true });
try {
  execFileSync(
    process.execPath,
    [tsc, "-p", path.join(root, "tests", "keenlea", "tsconfig.test.json")],
    { cwd: root, stdio: "inherit" },
  );
  execFileSync(
    process.execPath,
    ["--test", path.join(out, "tests", "keenlea", "keenlea.test.js")],
    { cwd: root, stdio: "inherit" },
  );
} finally {
  fs.rmSync(out, { recursive: true, force: true });
}

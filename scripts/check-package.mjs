// Checks the built package the way n8n loads it: every node and credential that
// package.json names is in the tarball, loads, and has its icon beside it.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, posix, resolve } from "node:path";

const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, "..");
const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const npm = ["pack", "--dry-run", "--json", "--ignore-scripts"];
const [tarball] = Object.values(JSON.parse(execFileSync("npm", npm, { cwd: root, encoding: "utf8" })));
const files = new Set(tarball.files.map((file) => file.path));
const problems = [];

if (Object.keys(pkg.dependencies ?? {}).length > 0) {
  problems.push("n8n does not accept community nodes with run-time dependencies");
}
for (const path of [...pkg.n8n.nodes, ...pkg.n8n.credentials]) {
  if (!files.has(path)) {
    problems.push(`${path} is not in the package`);
    continue;
  }
  const className = basename(path).split(".")[0];
  const Loaded = require(resolve(root, path))[className];
  if (!Loaded) {
    problems.push(`${path} does not export ${className}`);
    continue;
  }
  const loaded = new Loaded();
  const icon = loaded.icon ?? loaded.description?.icon;
  if (!icon) problems.push(`${path} has no icon`);
  for (const file of typeof icon === "string" ? [icon] : Object.values(icon ?? {})) {
    const iconPath = posix.join(dirname(path), file.slice("file:".length));
    if (!files.has(iconPath)) problems.push(`${path}: its icon ${iconPath} is not in the package`);
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${pkg.name} ${pkg.version}: ${files.size} files, all nodes and credentials load`);

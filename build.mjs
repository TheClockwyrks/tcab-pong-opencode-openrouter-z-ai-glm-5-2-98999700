import { build } from "esbuild";
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";

const outDir = "dist";
await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  outfile: `${outDir}/main.js`,
  format: "iife",
  target: "es2020",
  platform: "browser",
  minify: true,
  sourcemap: false,
  logLevel: "info",
});

// Copy and patch index.html so the built bundle loads with a relative path.
let html = await readFile("index.html", "utf8");
html = html.replace(/src="\/src\/main\.ts"/g, 'src="./main.js"');
await writeFile(`${outDir}/index.html`, html);

console.log("Build complete -> dist/");

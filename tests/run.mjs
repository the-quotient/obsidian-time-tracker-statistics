/*
 * Bundles every tests/*.test.ts into a temporary folder and runs the bundles
 * with Node's own test runner. `node tests/run.mjs holidays` runs only the
 * files whose name contains "holidays".
 */
import esbuild from "esbuild";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const wanted = process.argv[2] ?? "";
const files = readdirSync(here)
    .filter(name => name.endsWith(".test.ts") && name.includes(wanted));
if (files.length === 0) {
    console.error(`No test file matches "${wanted}".`);
    process.exit(1);
}

const out = mkdtempSync(join(tmpdir(), "time-tracker-statistics-"));
let status = 1;
try {
    await esbuild.build({
        entryPoints: files.map(name => join(here, name)),
        bundle: true,
        platform: "node",
        format: "cjs",
        outdir: out,
        outExtension: { ".js": ".cjs" },
        sourcemap: "inline",
        alias: { obsidian: join(here, "obsidian-stub.ts") },
        logLevel: "warning",
    });
    const bundles = files.map(name =>
        join(out, basename(name, ".ts") + ".cjs"));
    // A fixed zone with daylight saving time, so that days are the same everywhere.
    status = spawnSync(
        process.execPath,
        ["--enable-source-maps", "--test", ...bundles],
        { stdio: "inherit", env: { ...process.env, TZ: "Europe/Berlin" } }
    ).status ?? 1;
} finally {
    rmSync(out, { recursive: true, force: true });
}
process.exit(status);

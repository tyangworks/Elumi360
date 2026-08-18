import { spawn } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

const repositoryRoot = process.cwd();
const generatedPath = path.join(
  repositoryRoot,
  "src",
  "types",
  "database.types.ts",
);
const supabaseCli = path.join(
  repositoryRoot,
  "node_modules",
  "supabase",
  "dist",
  "supabase.js",
);
const prettierCli = path.join(
  repositoryRoot,
  "node_modules",
  "prettier",
  "bin",
  "prettier.cjs",
);
const commandTimeoutMs = 120_000;

function runCommand(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repositoryRoot,
      env: process.env,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    const stdout = [];
    const stderr = [];
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Command timed out: ${command}`));
    }, commandTimeoutMs);

    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once("exit", (code, signal) => {
      clearTimeout(timer);
      resolve({
        code: code ?? (signal ? 1 : 0),
        stderr: Buffer.concat(stderr).toString("utf8"),
        stdout: Buffer.concat(stdout).toString("utf8"),
      });
    });
  });
}

async function main() {
  const temporaryDirectory = await fs.mkdtemp(
    path.join(os.tmpdir(), "elumi360-db-types-"),
  );
  const temporaryPath = path.join(temporaryDirectory, "database.types.ts");

  try {
    const generated = await runCommand(process.execPath, [
      supabaseCli,
      "gen",
      "types",
      "typescript",
      "--local",
    ]);
    if (generated.code !== 0) {
      throw new Error(
        `Supabase type generation failed: ${generated.stderr.trim() || "unknown error"}`,
      );
    }
    if (!generated.stdout.includes("export type Database")) {
      throw new Error(
        "Supabase type generation did not produce a Database type.",
      );
    }

    await fs.writeFile(temporaryPath, generated.stdout, "utf8");
    const formatted = await runCommand(process.execPath, [
      prettierCli,
      "--write",
      temporaryPath,
    ]);
    if (formatted.code !== 0) {
      throw new Error(
        `Formatting generated database types failed: ${formatted.stderr.trim() || "unknown error"}`,
      );
    }

    await fs.copyFile(temporaryPath, generatedPath);
  } finally {
    await fs.rm(temporaryDirectory, { force: true, recursive: true });
  }
}

await main();

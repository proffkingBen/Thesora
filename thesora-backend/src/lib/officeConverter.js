import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, open, rename, rm } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { HttpError } from "./httpError.js";

const CONVERSION_TIMEOUT_MS = 120_000;
const CONVERTER_ENV_KEYS = [
  "HOME",
  "LANG",
  "LC_ALL",
  "LOCALAPPDATA",
  "PATH",
  "SYSTEMROOT",
  "TEMP",
  "TMP",
  "USERPROFILE",
  "WINDIR",
];

export async function convertOfficeDocumentToPdf(inputPath, outputPath) {
  const outputDirectory = path.dirname(outputPath);
  await mkdir(outputDirectory, { recursive: true });
  const temporaryDirectory = await mkdtemp(path.join(outputDirectory, ".office-convert-"));

  try {
    const conversionDirectory = path.join(temporaryDirectory, "output");
    const profileDirectory = path.join(temporaryDirectory, "profile");
    await mkdir(conversionDirectory);

    await runLibreOffice([
      "--headless",
      "--nologo",
      "--nodefault",
      "--nolockcheck",
      "--norestore",
      `-env:UserInstallation=${pathToFileURL(profileDirectory).href}`,
      "--convert-to",
      "pdf",
      "--outdir",
      conversionDirectory,
      inputPath,
    ]);

    const convertedPath = path.join(conversionDirectory, `${path.parse(inputPath).name}.pdf`);
    let file;
    try {
      file = await open(convertedPath, "r");
    } catch (error) {
      if (error.code === "ENOENT") {
        throw new HttpError(422, "This document could not be converted to a PDF preview.");
      }
      throw error;
    }
    try {
      const signature = Buffer.alloc(5);
      const { bytesRead } = await file.read(signature, 0, signature.length, 0);
      if (bytesRead !== 5 || signature.toString("latin1") !== "%PDF-") {
        throw new HttpError(422, "The uploaded document did not produce a valid PDF preview.");
      }
    } finally {
      await file.close();
    }

    await rename(convertedPath, outputPath);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

function runLibreOffice(args) {
  const executable = process.env.SOFFICE_PATH || getDefaultExecutable();

  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      env: Object.fromEntries(
        CONVERTER_ENV_KEYS
          .filter((key) => process.env[key] !== undefined)
          .map((key) => [key, process.env[key]]),
      ),
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: true,
    });
    let settled = false;
    let stderr = "";

    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      callback(value);
    };

    const timer = setTimeout(() => {
      child.kill();
      finish(reject, new HttpError(504, "Document conversion took too long. Try a smaller or simpler file."));
    }, CONVERSION_TIMEOUT_MS);

    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr = `${stderr}${chunk}`.slice(-4000);
    });
    child.on("error", (error) => {
      if (error.code === "ENOENT") {
        finish(
          reject,
          new HttpError(503, "PDF conversion is unavailable. Install LibreOffice or set SOFFICE_PATH on the backend."),
        );
        return;
      }
      finish(reject, error);
    });
    child.on("close", (code) => {
      if (code === 0) {
        finish(resolve);
        return;
      }
      if (stderr) console.error("[conversion] LibreOffice reported an error:", stderr);
      finish(reject, new HttpError(422, "This document could not be converted to a PDF preview."));
    });
  });
}

function getDefaultExecutable() {
  if (process.platform !== "win32") return "soffice";

  const windowsInstallPaths = [
    "C:\\Program Files\\LibreOffice\\program\\soffice.com",
    "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.com",
    "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
    "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe",
  ];
  return windowsInstallPaths.find((filePath) => existsSync(filePath)) ?? "soffice.exe";
}

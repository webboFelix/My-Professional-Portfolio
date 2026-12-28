import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const MAX_PREVIEW_BYTES = 100 * 1024 * 1024;

export async function convertPresentationToPdf(buffer, extension) {
  const workDir = await mkdtemp(path.join(tmpdir(), "portfolio-document-"));
  const inputPath = path.join(workDir, `presentation.${extension}`);
  const outputPath = path.join(workDir, "presentation.pdf");
  const profilePath = path.join(workDir, "libreoffice-profile");

  try {
    await writeFile(inputPath, buffer, { flag: "wx" });
    await execFileAsync(
      process.env.LIBREOFFICE_PATH || "soffice",
      [
        "--headless",
        "--nologo",
        "--nodefault",
        "--nolockcheck",
        "--norestore",
        `-env:UserInstallation=${pathToFileURL(profilePath).href}`,
        "--convert-to",
        "pdf",
        "--outdir",
        workDir,
        inputPath,
      ],
      { timeout: 60_000, maxBuffer: 1024 * 1024, windowsHide: true },
    );

    const outputStat = await stat(outputPath);
    if (outputStat.size === 0 || outputStat.size > MAX_PREVIEW_BYTES) {
      throw new Error("The converted presentation exceeds the preview size limit.");
    }

    const preview = await readFile(outputPath);
    if (!preview.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
      throw new Error("LibreOffice produced an invalid PDF preview.");
    }
    return preview;
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error("Presentation previews are unavailable: LibreOffice is not installed.");
    }
    if (error.killed || error.code === "ETIMEDOUT") {
      throw new Error("Presentation conversion timed out.");
    }
    throw new Error(`Could not convert presentation: ${error.message}`);
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

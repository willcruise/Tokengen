const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

function isBlobLike(x) {
  return x && typeof x.arrayBuffer === "function";
}

async function inputToFilePath(input) {
  // String path
  if (typeof input === "string") {
    const abs = path.isAbsolute(input) ? input : path.resolve(process.cwd(), input);
    return { filePath: abs, cleanup: async () => {} };
  }

  // Browser-like File/Blob in Node 18+ (or passed through frameworks)
  if (isBlobLike(input)) {
    const buf = Buffer.from(await input.arrayBuffer());
    return await bufferToTempFile(buf);
  }

  // Node Buffer / Uint8Array
  if (input instanceof Uint8Array) {
    return await bufferToTempFile(Buffer.from(input));
  }

  throw new Error(
    "Unsupported audio input. Pass a file path string, a Buffer/Uint8Array, or a File/Blob (arrayBuffer)."
  );
}

async function bufferToTempFile(buf) {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "tokengen-audio-"));
  const filePath = path.join(dir, "input");
  await fs.promises.writeFile(filePath, buf);
  return {
    filePath,
    cleanup: async () => {
      // Best-effort cleanup
      try {
        await fs.promises.rm(dir, { recursive: true, force: true });
      } catch (_) {}
    }
  };
}

function runFpcalc(args, { timeoutMs = 60_000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn("fpcalc", args, { stdio: ["ignore", "pipe", "pipe"] });

    let stdout = "";
    let stderr = "";

    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`fpcalc timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on("data", (d) => (stdout += d.toString("utf8")));
    child.stderr.on("data", (d) => (stderr += d.toString("utf8")));

    child.on("error", (err) => {
      clearTimeout(timer);
      if (err && err.code === "ENOENT") {
        reject(
          new Error(
            "fpcalc not found. Install Chromaprint (includes fpcalc). " +
              "macOS: `brew install chromaprint`"
          )
        );
        return;
      }
      reject(err);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        reject(new Error(`fpcalc exited with code ${code}: ${stderr || stdout}`));
        return;
      }
      resolve({ stdout, stderr });
    });
  });
}

/**
 * Compute Chromaprint audio fingerprint using `fpcalc` (Chromaprint CLI).
 *
 * Requirements:
 * - Chromaprint installed on the system (fpcalc in PATH)
 *   - macOS: `brew install chromaprint`
 *
 * @param {string|Uint8Array|File|Blob} audio audio file path OR bytes OR File/Blob
 * @param {{ lengthSeconds?: number, timeoutMs?: number }} [opts]
 * @returns {Promise<{ fingerprint: string, duration: number, raw: any }>}
 */
async function audioFingerprint(audio, opts = {}) {
  const { lengthSeconds = 120, timeoutMs = 60_000 } = opts;
  if (!Number.isFinite(lengthSeconds) || lengthSeconds <= 0) {
    throw new Error("lengthSeconds must be a positive number");
  }

  const { filePath, cleanup } = await inputToFilePath(audio);
  try {
    // -json makes parsing reliable. -length limits analysis time (seconds).
    const { stdout } = await runFpcalc(
      ["-json", "-length", String(Math.floor(lengthSeconds)), filePath],
      { timeoutMs }
    );

    const data = JSON.parse(stdout);
    if (!data || typeof data.fingerprint !== "string") {
      throw new Error("Unexpected fpcalc output (missing fingerprint)");
    }

    // fpcalc json usually includes "duration" as number (seconds).
    const duration = Number(data.duration);
    return {
      fingerprint: data.fingerprint,
      duration: Number.isFinite(duration) ? duration : NaN,
      raw: data
    };
  } finally {
    await cleanup();
  }
}

module.exports = { audioFingerprint };


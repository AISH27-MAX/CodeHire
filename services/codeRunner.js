const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");

// Judge0 Community Edition Language IDs
const JUDGE0_LANG_IDS = {
  javascript: 63, // Node.js
  python: 71,     // Python 3
  java: 62,       // OpenJDK 13
  cpp: 54,        // GCC C++17
};

// Primary: Execute via Judge0 CE Public API
async function runWithJudge0(language, sourceCode, stdin) {
  const language_id = JUDGE0_LANG_IDS[language];
  if (!language_id) throw new Error(`Unsupported language: ${language}`);

  const response = await fetch(
    "https://ce.judge0.com/submissions?base64_encoded=false&wait=true",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(4000),
      body: JSON.stringify({
        source_code: sourceCode,
        language_id,
        stdin: stdin || "",
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Judge0 HTTP ${response.status}`);
  }

  const data = await response.json();
  return {
    stdout: (data.stdout || "").trim(),
    stderr: (data.stderr || data.compile_output || "").trim(),
    status: data.status?.description || "Unknown",
  };
}

// Fallback: Local execution for JS / Python if Judge0 CE is rate-limited
function runLocally(language, sourceCode, stdin) {
  return new Promise((resolve) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codehire-"));
    let filePath, cmd, args;

    if (language === "javascript") {
      filePath = path.join(tmpDir, "solution.js");
      fs.writeFileSync(filePath, sourceCode);
      cmd = "node";
      args = [filePath];
    } else if (language === "python") {
      filePath = path.join(tmpDir, "solution.py");
      fs.writeFileSync(filePath, sourceCode);
      cmd = "python";
      args = [filePath];
    } else {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      return resolve({
        stdout: "",
        stderr: `Local fallback supports JS/Python; Judge0 required for ${language}.`,
        status: "Runtime Error",
      });
    }

    const child = execFile(cmd, args, { timeout: 5000 }, (error, stdout, stderr) => {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      if (error) {
        return resolve({
          stdout: (stdout || "").trim(),
          stderr: (stderr || error.message).trim(),
          status: "Runtime Error",
        });
      }
      resolve({
        stdout: (stdout || "").trim(),
        stderr: (stderr || "").trim(),
        status: "Accepted",
      });
    });

    if (stdin) {
      child.stdin.write(stdin);
    }
    child.stdin.end();
  });
}

async function executeCode(language, sourceCode, stdin = "") {
  try {
    return await runWithJudge0(language, sourceCode, stdin);
  } catch (err) {
    console.warn("Judge0 unavailable, switching to local runner:", err.message);
    return await runLocally(language, sourceCode, stdin);
  }
}

module.exports = { executeCode };
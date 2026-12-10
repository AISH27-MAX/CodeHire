import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Editor from "@monaco-editor/react";
import API from "../api";

const STARTER_CODE = {
  javascript: `// Read input from stdin and print output
const fs = require("fs");
const input = fs.readFileSync(0, "utf-8").trim();
console.log(input);`,
  python: `# Read input from stdin and print output
import sys

def solve():
    data = sys.stdin.read().strip()
    print(data)

if __name__ == "__main__":
    solve()`,
  java: `import java.util.*;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Read input and print output
    }
}`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    // Read from cin and print to cout
    return 0;
}`,
};

export default function CandidateDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("codehireUser"));

  const [assessments, setAssessments] = useState([]);
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Run Output Console State
  const [running, setRunning] = useState(false);
  const [runResults, setRunResults] = useState(null);

  useEffect(() => {
    const loadAssessments = async () => {
      try {
        const { data } = await API.get("/assessments");
        setAssessments(data);
      } catch (err) {
        console.error("Failed to fetch assessments", err);
      }
    };
    loadAssessments();
  }, []);

  useEffect(() => {
    if (!activeAssessment || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeAssessment, timeLeft]);

  const handleLogout = () => {
    localStorage.removeItem("codehireUser");
    navigate("/login");
  };

  const handleStartTest = async (assessmentId) => {
    setStatusMsg("");
    setRunResults(null);
    try {
      const { data } = await API.get(`/assessments/${assessmentId}`);
      const initialAnswers = {};
      data.questions.forEach((q) => {
        initialAnswers[q._id] = {
          language: "javascript",
          code: STARTER_CODE.javascript,
        };
      });
      setAnswers(initialAnswers);
      setCurrentQIndex(0);
      setTimeLeft(data.durationMinutes * 60);
      setActiveAssessment(data);
    } catch (err) {
      setStatusMsg(err.response?.data?.message || "Could not start assessment");
    }
  };

  const handleLanguageChange = (questionId, newLang) => {
    setRunResults(null);
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        language: newLang,
        code: STARTER_CODE[newLang] || "",
      },
    }));
  };

  const handleCodeChange = (questionId, newCode) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        code: newCode || "",
      },
    }));
  };

  const handleRunCode = async () => {
    const currentQ = activeAssessment.questions[currentQIndex];
    const currentAnswer = answers[currentQ._id];
    setRunning(true);
    setRunResults(null);
    try {
      const { data } = await API.post("/submissions/run", {
        questionId: currentQ._id,
        language: currentAnswer.language,
        code: currentAnswer.code,
      });
      setRunResults(data.results || []);
    } catch (err) {
      setRunResults([
        {
          stderr: err.response?.data?.message || err.message || "Execution failed",
          passed: false,
        },
      ]);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitAssessment = async () => {
    if (!activeAssessment) return;
    setSubmitting(true);
    setStatusMsg("");
    try {
      const formattedAnswers = activeAssessment.questions.map((q) => ({
        question: q._id,
        language: answers[q._id]?.language || "javascript",
        code: answers[q._id]?.code || "",
      }));

      const { data } = await API.post("/submissions", {
        assessmentId: activeAssessment._id,
        answers: formattedAnswers,
      });

      setActiveAssessment(null);
      setRunResults(null);
      setStatusMsg(
        `Assessment graded! Score: ${data.score}% (${data.passedTestCases}/${data.totalTestCases} test cases passed).`
      );
    } catch (err) {
      setStatusMsg(err.response?.data?.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  if (activeAssessment) {
    const currentQ = activeAssessment.questions[currentQIndex];
    const currentAnswer = answers[currentQ._id] || {
      language: "javascript",
      code: "",
    };

    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          fontFamily: "sans-serif",
          overflow: "hidden",
        }}
      >
        {/* Top Bar */}
        <div
          style={{
            background: "#1e1e1e",
            color: "#fff",
            padding: "10px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <strong>{activeAssessment.title}</strong> — Question{" "}
            {currentQIndex + 1} of {activeAssessment.questions.length}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <span
              style={{
                background: "#333",
                padding: "4px 10px",
                borderRadius: "4px",
                fontWeight: "bold",
                color: timeLeft < 60 ? "#ff6b6b" : "#4ade80",
              }}
            >
              Time Left: {formatTime(timeLeft)}
            </span>
            <button
              onClick={handleSubmitAssessment}
              disabled={submitting}
              style={{
                background: "#16a34a",
                color: "#fff",
                border: "none",
                padding: "8px 16px",
                borderRadius: "4px",
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              {submitting ? "Grading..." : "Submit Assessment"}
            </button>
          </div>
        </div>
         
         {/* Error Banner inside Active Test View */}
        {statusMsg && (
          <div
            style={{
              background: "#fef2f2",
              color: "#b91c1c",
              padding: "10px 20px",
              borderBottom: "1px solid #fecaca",
              fontWeight: "bold",
              fontSize: "14px",
            }}
          >
            {statusMsg}
          </div>
        )}
        
        {/* Main Split Workspace */}
        <div
          style={{
            flex: 1,
            display: "grid",
            gridTemplateColumns: "1fr 1.4fr",
            overflow: "hidden",
            minHeight: 0,
          }}
        >
          {/* Left Panel: Problem Statement */}
          <div
            style={{
              padding: "20px",
              overflowY: "auto",
              borderRight: "1px solid #ddd",
            }}
          >
            <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
              {activeAssessment.questions.map((q, idx) => (
                <button
                  key={q._id}
                  onClick={() => {
                    setCurrentQIndex(idx);
                    setRunResults(null);
                  }}
                  style={{
                    padding: "6px 12px",
                    cursor: "pointer",
                    background: idx === currentQIndex ? "#0b57d0" : "#eee",
                    color: idx === currentQIndex ? "#fff" : "#000",
                    border: "none",
                    borderRadius: "4px",
                  }}
                >
                  Q{idx + 1}
                </button>
              ))}
            </div>

            <h2 style={{ marginTop: 0 }}>{currentQ.title}</h2>
            <span
              style={{
                background: "#eef6ff",
                color: "#0b57d0",
                padding: "3px 8px",
                borderRadius: "4px",
                fontSize: "13px",
              }}
            >
              {currentQ.difficulty}
            </span>
            <p
              style={{
                marginTop: "16px",
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
              }}
            >
              {currentQ.description}
            </p>

            <h4>Sample Test Cases</h4>
            {currentQ.testCases?.length > 0 ? (
              currentQ.testCases.map((tc, idx) => (
                <div
                  key={idx}
                  style={{
                    background: "#f5f5f5",
                    padding: "10px",
                    borderRadius: "6px",
                    marginBottom: "8px",
                    fontSize: "14px",
                  }}
                >
                  <div>
                    <strong>Input:</strong> <code>{tc.input}</code>
                  </div>
                  <div>
                    <strong>Expected Output:</strong>{" "}
                    <code>{tc.expectedOutput}</code>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ color: "#666", fontSize: "14px" }}>
                No public sample cases provided.
              </p>
            )}
          </div>

          {/* Right Panel: Monaco Code Editor + Console Output */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              minHeight: 0,
            }}
          >
            <div
              style={{
                background: "#252526",
                padding: "8px 16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <select
                value={currentAnswer.language}
                onChange={(e) =>
                  handleLanguageChange(currentQ._id, e.target.value)
                }
                style={{ padding: "4px 8px", borderRadius: "4px" }}
              >
                <option value="javascript">JavaScript (Node.js)</option>
                <option value="python">Python 3</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
              </select>
              <button
                onClick={handleRunCode}
                disabled={running}
                style={{
                  background: "#2563eb",
                  color: "#fff",
                  border: "none",
                  padding: "6px 14px",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontWeight: "bold",
                }}
              >
                {running ? "Running..." : "▶ Run Sample Tests"}
              </button>
            </div>

            <div style={{ flex: 1, minHeight: 0 }}>
              <Editor
                height="100%"
                theme="vs-dark"
                language={currentAnswer.language}
                value={currentAnswer.code}
                onChange={(val) => handleCodeChange(currentQ._id, val)}
                options={{ minimap: { enabled: false }, fontSize: 15 }}
              />
            </div>

            {/* Execution Console Drawer */}
            {runResults && (
              <div
                style={{
                  height: "220px",
                  overflowY: "auto",
                  background: "#181818",
                  color: "#eee",
                  padding: "12px 16px",
                  borderTop: "2px solid #3b82f6",
                  fontSize: "13px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                  }}
                >
                  <strong>Test Case Results:</strong>
                  <button
                    onClick={() => setRunResults(null)}
                    style={{
                      background: "transparent",
                      color: "#aaa",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    ✕ Close
                  </button>
                </div>
                {runResults.map((res, idx) => (
                  <div
                    key={idx}
                    style={{
                      marginBottom: "8px",
                      padding: "8px",
                      borderRadius: "4px",
                      background: "#252526",
                      borderLeft: `4px solid ${
                        res.passed ? "#4ade80" : "#f87171"
                      }`,
                    }}
                  >
                    <div
                      style={{
                        fontWeight: "bold",
                        color: res.passed ? "#4ade80" : "#f87171",
                      }}
                    >
                      Case {idx + 1}: {res.passed ? "Passed" : "Failed"}
                    </div>
                    {res.input && (
                      <div>
                        Input: <code>{res.input}</code>
                      </div>
                    )}
                    {res.expectedOutput && (
                      <div>
                        Expected: <code>{res.expectedOutput}</code>
                      </div>
                    )}
                    <div>
                      Output: <code>{res.actualOutput || "(empty)"}</code>
                    </div>
                    {res.stderr && (
                      <div style={{ color: "#f87171", marginTop: "4px" }}>
                        Error: {res.stderr}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: "900px",
        margin: "30px auto",
        padding: "0 20px",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #ddd",
          paddingBottom: "12px",
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>CodeHire — Candidate Portal</h1>
          <p style={{ margin: "4px 0 0", color: "#555" }}>
            Welcome, {user?.name}
          </p>
        </div>
        <button
          onClick={handleLogout}
          style={{ padding: "8px 16px", cursor: "pointer" }}
        >
          Logout
        </button>
      </div>

      {statusMsg && (
        <p
          style={{
            background: "#ecfdf5",
            color: "#065f46",
            padding: "12px",
            borderRadius: "6px",
            marginTop: "16px",
            fontWeight: "bold",
          }}
        >
          {statusMsg}
        </p>
      )}

      <h3 style={{ marginTop: "24px" }}>Available Coding Assessments</h3>
      {assessments.length === 0 ? (
        <p>No assessments published yet.</p>
      ) : (
        assessments.map((a) => (
          <div
            key={a._id}
            style={{
              border: "1px solid #ddd",
              padding: "16px",
              borderRadius: "8px",
              marginBottom: "12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <h4 style={{ margin: "0 0 4px" }}>{a.title}</h4>
              <p style={{ margin: "0 0 6px", color: "#555", fontSize: "14px" }}>
                {a.description}
              </p>
              <span style={{ fontSize: "13px", color: "#0b57d0" }}>
                Duration: {a.durationMinutes} mins | Questions:{" "}
                {a.questions?.length || 0}
              </span>
            </div>
            <button
              onClick={() => handleStartTest(a._id)}
              style={{
                background: "#0b57d0",
                color: "#fff",
                border: "none",
                padding: "10px 18px",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              Start Test
            </button>
          </div>
        ))
      )}
    </div>
  );
}
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";

export default function RecruiterDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("codehireUser"));

  const [questions, setQuestions] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedAssessmentTitle, setSelectedAssessmentTitle] = useState("");
  const [message, setMessage] = useState("");

  // New Question Form State
  const [qTitle, setQTitle] = useState("");
  const [qDesc, setQDesc] = useState("");
  const [qDifficulty, setQDifficulty] = useState("Easy");
  const [tcInput, setTcInput] = useState("");
  const [tcOutput, setTcOutput] = useState("");
  const [tcHidden, setTcHidden] = useState(false);

  // New Assessment Form State
  const [aTitle, setATitle] = useState("");
  const [aDesc, setADesc] = useState("");
  const [aDuration, setADuration] = useState(45);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState([]);

  const fetchData = async () => {
    try {
      const [qRes, aRes] = await Promise.all([
        API.get("/questions"),
        API.get("/assessments"),
      ]);
      setQuestions(qRes.data);
      setAssessments(aRes.data);
    } catch (err) {
      console.error("Failed to load dashboard data", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("codehireUser");
    navigate("/login");
  };

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      const testCases =
        tcInput && tcOutput
          ? [{ input: tcInput, expectedOutput: tcOutput, isHidden: tcHidden }]
          : [];

      await API.post("/questions", {
        title: qTitle,
        description: qDesc,
        difficulty: qDifficulty,
        testCases,
      });

      setQTitle("");
      setQDesc("");
      setTcInput("");
      setTcOutput("");
      setTcHidden(false);
      setMessage("Question created!");
      fetchData();
    } catch (err) {
      setMessage(err.response?.data?.message || "Error creating question");
    }
  };

  const toggleQuestionSelection = (id) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      await API.post("/assessments", {
        title: aTitle,
        description: aDesc,
        durationMinutes: Number(aDuration),
        questions: selectedQuestionIds,
      });

      setATitle("");
      setADesc("");
      setADuration(45);
      setSelectedQuestionIds([]);
      setMessage("Assessment created!");
      fetchData();
    } catch (err) {
      setMessage(err.response?.data?.message || "Error creating assessment");
    }
  };

  const handleViewSubmissions = async (assessment) => {
    try {
      const { data } = await API.get(`/submissions/assessment/${assessment._id}`);
      setSubmissions(data);
      setSelectedAssessmentTitle(assessment.title);
    } catch (err) {
      setMessage(err.response?.data?.message || "Error loading submissions");
    }
  };

  const handleGenerateAIReview = async (submissionId) => {
    setMessage("Generating Gemini AI code review...");
    try {
      const { data } = await API.post(`/submissions/${submissionId}/ai-review`);
      setSubmissions((prev) =>
        prev.map((s) =>
          s._id === submissionId ? { ...s, aiFeedback: data.aiFeedback } : s
        )
      );
      setMessage("AI Review updated!");
    } catch (err) {
      setMessage(err.response?.data?.message || "Failed to generate AI review");
    }
  };

  return (
    <div style={{ maxWidth: "1000px", margin: "30px auto", padding: "0 20px", fontFamily: "sans-serif" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #ddd", paddingBottom: "12px" }}>
        <div>
          <h1 style={{ margin: 0 }}>CodeHire — Recruiter Dashboard</h1>
          <p style={{ margin: "4px 0 0", color: "#555" }}>Welcome, {user?.name}</p>
        </div>
        <button onClick={handleLogout} style={{ padding: "8px 16px", cursor: "pointer" }}>
          Logout
        </button>
      </div>

      {message && (
        <p style={{ background: "#eef6ff", padding: "10px", borderRadius: "6px", color: "#0b57d0" }}>
          {message}
        </p>
      )}

      {/* Two-Column Creation Section */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginTop: "24px" }}>
        {/* 1. Create Question */}
        <div style={{ border: "1px solid #ddd", padding: "16px", borderRadius: "8px" }}>
          <h3>1. Add Coding Question</h3>
          <form onSubmit={handleCreateQuestion} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <input
              type="text"
              placeholder="Question Title (e.g. Reverse Array)"
              value={qTitle}
              onChange={(e) => setQTitle(e.target.value)}
              required
            />
            <textarea
              placeholder="Problem Description"
              rows={3}
              value={qDesc}
              onChange={(e) => setQDesc(e.target.value)}
              required
            />
            <select value={qDifficulty} onChange={(e) => setQDifficulty(e.target.value)}>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <input
              type="text"
              placeholder="Sample Test Input (e.g. [1,2,3])"
              value={tcInput}
              onChange={(e) => setTcInput(e.target.value)}
            />
            <input
              type="text"
              placeholder="Expected Output (e.g. [3,2,1])"
              value={tcOutput}
              onChange={(e) => setTcOutput(e.target.value)}
            />
            <label style={{ fontSize: "14px" }}>
              <input
                type="checkbox"
                checked={tcHidden}
                onChange={(e) => setTcHidden(e.target.checked)}
              />{" "}
              Mark test case as hidden
            </label>
            <button type="submit" style={{ padding: "8px", cursor: "pointer" }}>
              Save Question
            </button>
          </form>
        </div>

        {/* 2. Create Assessment */}
        <div style={{ border: "1px solid #ddd", padding: "16px", borderRadius: "8px" }}>
          <h3>2. Create Assessment</h3>
          <form onSubmit={handleCreateAssessment} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <input
              type="text"
              placeholder="Assessment Title (e.g. Java SDE Test)"
              value={aTitle}
              onChange={(e) => setATitle(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Description"
              value={aDesc}
              onChange={(e) => setADesc(e.target.value)}
            />
            <input
              type="number"
              placeholder="Duration (minutes)"
              value={aDuration}
              onChange={(e) => setADuration(e.target.value)}
              min={5}
              required
            />
            <div>
              <strong style={{ fontSize: "14px" }}>Select Questions:</strong>
              <div style={{ maxHeight: "120px", overflowY: "auto", border: "1px solid #eee", padding: "8px", marginTop: "4px" }}>
                {questions.length === 0 && <p style={{ margin: 0, fontSize: "13px" }}>No questions yet.</p>}
                {questions.map((q) => (
                  <label key={q._id} style={{ display: "block", fontSize: "14px", marginBottom: "4px" }}>
                    <input
                      type="checkbox"
                      checked={selectedQuestionIds.includes(q._id)}
                      onChange={() => toggleQuestionSelection(q._id)}
                    />{" "}
                    {q.title} ({q.difficulty})
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" style={{ padding: "8px", cursor: "pointer" }}>
              Publish Assessment
            </button>
          </form>
        </div>
      </div>

      {/* Assessments List & Submissions Viewer */}
      <div style={{ marginTop: "32px" }}>
        <h3>Published Assessments ({assessments.length})</h3>
        {assessments.map((a) => (
          <div
            key={a._id}
            style={{
              border: "1px solid #ddd",
              padding: "12px 16px",
              borderRadius: "8px",
              marginBottom: "10px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <strong>{a.title}</strong> — {a.durationMinutes} mins ({a.questions?.length || 0} questions)
              <div style={{ fontSize: "13px", color: "#666" }}>{a.description}</div>
            </div>
            <button onClick={() => handleViewSubmissions(a)} style={{ padding: "6px 12px", cursor: "pointer" }}>
              View Submissions
            </button>
          </div>
        ))}
      </div>

      {selectedAssessmentTitle && (
        <div style={{ marginTop: "24px", border: "1px solid #ccc", padding: "16px", borderRadius: "8px", background: "#fafafa" }}>
          <h4>Submissions for: {selectedAssessmentTitle}</h4>
          {submissions.length === 0 ? (
            <p>No candidate submissions yet.</p>
          ) : (
            submissions.map((sub) => (
              <div key={sub._id} style={{ borderBottom: "1px solid #ddd", padding: "14px 0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                  <div>
                    <strong>Candidate:</strong> {sub.candidate?.name} ({sub.candidate?.email}) |{" "}
                    <strong>Score:</strong> {sub.score}% |{" "}
                    <span style={{ color: (sub.tabSwitches || 0) >= 2 ? "#dc2626" : "#16a34a", fontWeight: "bold" }}>
                      Tab Switches: {sub.tabSwitches || 0} | Pastes: {sub.pasteCount || 0}
                    </span>
                  </div>
                  <button
                    onClick={() => handleGenerateAIReview(sub._id)}
                    style={{ background: "#7c3aed", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "13px", fontWeight: "bold" }}
                  >
                    ✨ Generate AI Review
                  </button>
                </div>

                {sub.answers?.map((ans, idx) => (
                  <pre key={idx} style={{ background: "#222", color: "#eee", padding: "10px", borderRadius: "6px", overflowX: "auto", marginTop: "8px" }}>
                    {`// Language: ${ans.language}\n${ans.code}`}
                  </pre>
                ))}

                {sub.aiFeedback && (
                  <div style={{ background: "#f3e8ff", borderLeft: "4px solid #7c3aed", padding: "12px", borderRadius: "6px", marginTop: "10px", whiteSpace: "pre-wrap", fontSize: "14px", color: "#1f2937" }}>
                    <strong style={{ color: "#5b21b6", display: "block", marginBottom: "6px" }}>
                      ✨ Gemini AI Technical Evaluation
                    </strong>
                    {sub.aiFeedback}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
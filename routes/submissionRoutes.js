const express = require("express");
const router = express.Router();
const Submission = require("../models/Submission");
const Assessment = require("../models/Assessment");
const Question = require("../models/Question");
const { protect, recruiterOnly } = require("../middleware/authMiddleware");
const { executeCode } = require("../services/codeRunner");
const { generateCodeReview } = require("../services/aiReviewer");

// @route   POST /api/submissions/run
// @desc    Run code against visible sample test cases
// @access  Private (Candidate)
router.post("/run", protect, async (req, res) => {
  try {
    const { questionId, language, code } = req.body;
    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    const visibleCases = question.testCases.filter((tc) => !tc.isHidden);
    const casesToRun =
      visibleCases.length > 0
        ? visibleCases
        : [{ input: "", expectedOutput: "" }];

    const results = [];
    for (const tc of casesToRun) {
      const execResult = await executeCode(language, code, tc.input);
      const passed =
        !execResult.stderr &&
        execResult.stdout.replace(/\s+/g, "") ===
          (tc.expectedOutput || "").replace(/\s+/g, "");

      results.push({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        actualOutput: execResult.stdout,
        stderr: execResult.stderr,
        passed,
      });
    }

    res.json({ results });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/submissions
// @desc    Submit, auto-grade across all test cases, and run AI code review
// @access  Private (Candidate)
router.post("/", protect, async (req, res) => {
  try {
    const { assessmentId, answers } = req.body;

    const assessment = await Assessment.findById(assessmentId).populate(
      "questions"
    );
    if (!assessment) {
      return res.status(404).json({ message: "Assessment not found" });
    }

    let totalTestCases = 0;
    let passedTestCases = 0;
    const answersWithQuestions = [];

    for (const ans of answers) {
      const question = assessment.questions.find(
        (q) => q._id.toString() === ans.question
      );
      if (!question) continue;

      answersWithQuestions.push({
        questionTitle: question.title,
        questionDescription: question.description,
        language: ans.language,
        code: ans.code,
      });

      if (!question.testCases || question.testCases.length === 0) continue;

      for (const tc of question.testCases) {
        totalTestCases++;
        const execResult = await executeCode(ans.language, ans.code, tc.input);
        const isMatch =
          !execResult.stderr &&
          execResult.stdout.replace(/\s+/g, "") ===
            tc.expectedOutput.replace(/\s+/g, "");
        if (isMatch) passedTestCases++;
      }
    }

    const score =
      totalTestCases > 0
        ? Math.round((passedTestCases / totalTestCases) * 100)
        : 100;

    const aiFeedback = await generateCodeReview(
      assessment.title,
      answersWithQuestions
    );

    const submission = await Submission.create({
      assessment: assessmentId,
      candidate: req.user._id || req.user.id,
      answers,
      score,
      status: "graded",
      aiFeedback,
    });

    res.status(201).json({
      submission,
      passedTestCases,
      totalTestCases,
      score,
      aiFeedback,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/submissions/:id/ai-review
// @desc    Generate or refresh AI code review for a submission (Recruiter only)
// @access  Private/Recruiter
router.post("/:id/ai-review", protect, recruiterOnly, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate("assessment")
      .populate("answers.question");

    if (!submission) {
      return res.status(404).json({ message: "Submission not found" });
    }

    const answersWithQuestions = submission.answers.map((ans) => ({
      questionTitle: ans.question?.title || "Coding Question",
      questionDescription: ans.question?.description || "",
      language: ans.language,
      code: ans.code,
    }));

    const aiFeedback = await generateCodeReview(
      submission.assessment?.title || "Coding Assessment",
      answersWithQuestions
    );

    submission.aiFeedback = aiFeedback;
    await submission.save();

    res.json({ aiFeedback });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/submissions/assessment/:assessmentId
// @desc    Get all submissions for an assessment (Recruiter only)
// @access  Private/Recruiter
router.get(
  "/assessment/:assessmentId",
  protect,
  recruiterOnly,
  async (req, res) => {
    try {
      const submissions = await Submission.find({
        assessment: req.params.assessmentId,
      })
        .populate("candidate", "name email")
        .sort({ createdAt: -1 });
      res.json(submissions);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
);

module.exports = router;
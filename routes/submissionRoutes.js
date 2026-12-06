const express = require("express");
const router = express.Router();
const Submission = require("../models/Submission");
const Assessment = require("../models/Assessment");
const { protect, recruiterOnly } = require("../middleware/authMiddleware");

// 1. SUBMIT an assessment (Candidates - POST /api/submissions)
router.post("/", protect, async (req, res) => {
  try {
    const { assessmentId, answers } = req.body;

    if (!assessmentId || !answers || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ message: "Assessment ID and answers are required" });
    }

    const assessment = await Assessment.findById(assessmentId);
    if (!assessment) {
      return res.status(404).json({ message: "Assessment not found" });
    }

    // Prevent duplicate submissions by the same candidate for the same assessment
    const existing = await Submission.findOne({
      assessment: assessmentId,
      candidate: req.user.id,
    });
    if (existing) {
      return res.status(400).json({ message: "You have already submitted this assessment" });
    }

    const submission = await Submission.create({
      assessment: assessmentId,
      candidate: req.user.id,
      answers,
      status: "submitted",
    });

    res.status(201).json(submission);
  } catch (error) {
    res.status(500).json({ message: "Error submitting assessment", error: error.message });
  }
});

// 2. GET logged-in candidate's own submissions (GET /api/submissions/my)
router.get("/my", protect, async (req, res) => {
  try {
    const submissions = await Submission.find({ candidate: req.user.id })
      .populate("assessment", "title durationMinutes")
      .populate("answers.question", "title difficulty")
      .sort({ createdAt: -1 });

    res.status(200).json(submissions);
  } catch (error) {
    res.status(500).json({ message: "Error fetching your submissions", error: error.message });
  }
});

// 3. GET all submissions for a specific assessment (Recruiters only - GET /api/submissions/assessment/:assessmentId)
router.get("/assessment/:assessmentId", protect, recruiterOnly, async (req, res) => {
  try {
    const submissions = await Submission.find({ assessment: req.params.assessmentId })
      .populate("candidate", "name email")
      .populate("answers.question", "title difficulty")
      .sort({ createdAt: -1 });

    res.status(200).json(submissions);
  } catch (error) {
    res.status(500).json({ message: "Error fetching assessment submissions", error: error.message });
  }
});

module.exports = router;
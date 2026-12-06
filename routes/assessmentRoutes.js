const express = require("express");
const router = express.Router();
const Assessment = require("../models/Assessment");
const { protect, recruiterOnly } = require("../middleware/authMiddleware");

// 1. CREATE a new assessment (Recruiters only - POST /api/assessments)
router.post("/", protect, recruiterOnly, async (req, res) => {
  try {
    const { title, description, durationMinutes, questions } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Assessment title is required" });
    }

    const assessment = await Assessment.create({
      title,
      description,
      durationMinutes: durationMinutes || 60,
      questions: questions || [],
      createdBy: req.user.id,
    });

    res.status(201).json(assessment);
  } catch (error) {
    res.status(500).json({ message: "Error creating assessment", error: error.message });
  }
});

// 2. GET all available assessments (Authenticated users - GET /api/assessments)
router.get("/", protect, async (req, res) => {
  try {
    const assessments = await Assessment.find()
      .populate("questions", "title difficulty")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(assessments);
  } catch (error) {
    res.status(500).json({ message: "Error fetching assessments", error: error.message });
  }
});

// 3. GET a single assessment with full question details (GET /api/assessments/:id)
router.get("/:id", protect, async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.id).populate("questions");

    if (!assessment) {
      return res.status(404).json({ message: "Assessment not found" });
    }

    // Strip hidden test cases if the requester is a candidate
    const assessmentObj = assessment.toObject();
    if (req.user.role === "candidate") {
      assessmentObj.questions = assessmentObj.questions.map((q) => ({
        ...q,
        testCases: q.testCases.filter((tc) => !tc.isHidden),
      }));
    }

    res.status(200).json(assessmentObj);
  } catch (error) {
    res.status(500).json({ message: "Error fetching assessment", error: error.message });
  }
});

// 4. DELETE an assessment (Recruiters only - DELETE /api/assessments/:id)
router.delete("/:id", protect, recruiterOnly, async (req, res) => {
  try {
    const deleted = await Assessment.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Assessment not found" });
    }
    res.status(200).json({ message: "Assessment deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting assessment", error: error.message });
  }
});

module.exports = router;
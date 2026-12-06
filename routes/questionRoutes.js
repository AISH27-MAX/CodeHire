const express = require("express");
const router = express.Router();
const Question = require("../models/Question");
const { protect, recruiterOnly } = require("../middleware/authMiddleware");

// 1. CREATE a new question (Recruiters only)
router.post("/", protect, recruiterOnly, async (req, res) => {
  try {
    const { title, description, difficulty, testCases } = req.body;

    if (!title || !description) {
      return res.status(400).json({ message: "Title and description are required" });
    }

    const question = await Question.create({
      title,
      description,
      difficulty,
      testCases,
      createdBy: req.user.id,
    });

    res.status(201).json(question);
  } catch (error) {
    res.status(500).json({ message: "Error creating question", error: error.message });
  }
});

// 2. READ all questions (Public / Authenticated users)
router.get("/", async (req, res) => {
  try {
    const questions = await Question.find().sort({ createdAt: -1 });
    res.status(200).json(questions);
  } catch (error) {
    res.status(500).json({ message: "Error fetching questions", error: error.message });
  }
});

// 3. READ a single question by ID
router.get("/:id", async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    res.status(200).json(question);
  } catch (error) {
    res.status(500).json({ message: "Error fetching question", error: error.message });
  }
});

// 4. UPDATE a question by ID (Recruiters only)
router.put("/:id", protect, recruiterOnly, async (req, res) => {
  try {
    const updatedQuestion = await Question.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updatedQuestion) {
      return res.status(404).json({ message: "Question not found" });
    }

    res.status(200).json(updatedQuestion);
  } catch (error) {
    res.status(500).json({ message: "Error updating question", error: error.message });
  }
});

// 5. DELETE a question by ID (Recruiters only)
router.delete("/:id", protect, recruiterOnly, async (req, res) => {
  try {
    const deletedQuestion = await Question.findByIdAndDelete(req.params.id);
    if (!deletedQuestion) {
      return res.status(404).json({ message: "Question not found" });
    }
    res.status(200).json({ message: "Question deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting question", error: error.message });
  }
});

module.exports = router;
const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
  {
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assessment",
      required: true,
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    answers: [
      {
        question: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Question",
          required: true,
        },
        language: {
          type: String,
          required: true,
          default: "javascript",
        },
        code: {
          type: String,
          required: true,
        },
        passedTestCases: {
          type: Number,
          default: 0,
        },
        totalTestCases: {
          type: Number,
          default: 0,
        },
        aiFeedback: {
          timeComplexity: String,
          spaceComplexity: String,
          suggestions: String,
        },
      },
    ],
    score: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["in-progress", "submitted", "evaluated"],
      default: "submitted",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Submission", submissionSchema);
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
        language: { type: String, required: true },
        code: { type: String, required: true },
      },
    ],
    score: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["in-progress", "submitted", "graded", "evaluated"],
      default: "submitted",
    },
    aiFeedback: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Submission", submissionSchema);
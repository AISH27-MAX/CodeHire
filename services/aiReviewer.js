async function generateCodeReview(assessmentTitle, answersWithQuestions) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return "AI Review unavailable: GEMINI_API_KEY is not configured in .env.";
  }

  const formattedSubmissions = answersWithQuestions
    .map(
      (item, idx) =>
        `Question ${idx + 1}: ${item.questionTitle}\nProblem: ${item.questionDescription}\nLanguage: ${item.language}\nCandidate Code:\n${item.code}`
    )
    .join("\n\n---\n\n");

  const prompt = `You are a Senior Software Engineer reviewing a candidate's coding assessment ("${assessmentTitle}").
Analyze the submission below and provide a concise, structured technical evaluation covering:
1. **Time & Space Complexity** (Big-O notation for each solution)
2. **Correctness & Edge Cases** (any missed edge cases or bugs)
3. **Code Quality & Readability** (naming, structure, best practices)
4. **Hiring Recommendation** (Strong Hire / Hire / Needs Improvement with 1-sentence justification)

Keep the response crisp, under 200 words, and formatted cleanly.

${formattedSubmissions}`;

  try {
  const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API ${response.status}: ${errText}`);
    }

    const data = await response.json();
    return (
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "No AI feedback generated."
    );
  } catch (error) {
    console.error("Gemini AI Review Error:", error.message);
    return `AI Review could not be generated: ${error.message}`;
  }
}

module.exports = { generateCodeReview };
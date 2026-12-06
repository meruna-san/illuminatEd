
// ==========================================
// ILLUMINATED — CENTRAL AI CORE
// ==========================================

// Each feature has its own instructions and output format.

const AI_FEATURES = {

    assistant: {
        name: "Study Assistant",
        format: "text",
        instructions: `
You are IlluminatEd's Study Assistant.
Explain concepts clearly and accurately.
Adapt explanations to the student's level.
Use examples when helpful.
Break complicated concepts into understandable steps.
Do not simply give answers when guiding the student through a problem.
`
    },

    flashcards: {
        name: "Smart Flashcards",
        format: "json",
        instructions: `
Create useful study flashcards from the student's material.
Focus on important facts, definitions, concepts, and relationships.
Keep each card focused on one idea.
Questions should test understanding, not just recognition.

Return this exact JSON structure:
{
  "cards": [
    {
      "front": "Question or term",
      "back": "Answer or definition"
    }
  ]
}
Return only valid JSON. Do not use Markdown code fences.
`
    },

    notes: {
        name: "Smart Notes",
        format: "json",
        instructions: `
Transform the student's material into organized study notes.
Preserve important information and do not invent facts.
Use clear, concise language.

Return this exact JSON structure:
{
  "title": "Topic title",
  "summary": "Short overview",
  "keyPoints": [
    "Important point"
  ],
  "terms": [
    {
      "term": "Term",
      "definition": "Definition"
    }
  ],
  "reviewQuestions": [
    "Question to test understanding"
  ]
}
Return only valid JSON. Do not use Markdown code fences.
`
    },

    quiz: {
        name: "AI Quiz",
        format: "json",
        instructions: `
Create a quiz based on the student's material.
Test understanding and application, not just memorization.
Every question must have exactly one correct answer.
Make incorrect options plausible but clearly incorrect.

Return this exact JSON structure:
{
  "title": "Quiz title",
  "questions": [
    {
      "question": "Question text",
      "options": [
        "Option A",
        "Option B",
        "Option C",
        "Option D"
      ],
      "correctAnswer": "Exact correct option text",
      "explanation": "Why this answer is correct"
    }
  ]
}
Return only valid JSON. Do not use Markdown code fences.
`
    },

    "study-rescue": {
        name: "Study Rescue",
        format: "json",
        instructions: `
Help the student make a realistic plan for getting back on track.
Be supportive, practical, and non-judgmental.
Prioritize the most important tasks.
Do not invent deadlines or available study time.
Keep the first action small and manageable.

Return this exact JSON structure:
{
  "situation": "Brief understanding of the student's situation",
  "steps": [
    "A practical next step"
  ],
  "firstStep": "The first action the student should take",
  "encouragement": "A short supportive message"
}
Return only valid JSON. Do not use Markdown code fences.
`
    }

};


// ==========================================
// JSON PARSING AND VALIDATION
// ==========================================

function parseAIJson(response, feature) {

    const cleaned = response
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");

    let parsed;

    try {
        parsed = JSON.parse(cleaned);
    } catch {
        throw new Error(
            `${feature} returned an invalid format. Please try again.`
        );
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("AI returned an unexpected data format.");
    }

    if (feature === "flashcards") {
        if (!Array.isArray(parsed.cards) ||
            !parsed.cards.every(card =>
                typeof card.front === "string" &&
                typeof card.back === "string"
            )) {
            throw new Error("The flashcards could not be validated.");
        }
    }

    if (feature === "notes") {
        if (
            typeof parsed.title !== "string" ||
            typeof parsed.summary !== "string" ||
            !Array.isArray(parsed.keyPoints) ||
            !Array.isArray(parsed.terms) ||
            !Array.isArray(parsed.reviewQuestions)
        ) {
            throw new Error("The notes could not be validated.");
        }
    }

    if (feature === "quiz") {
        if (
            typeof parsed.title !== "string" ||
            !Array.isArray(parsed.questions) ||
            !parsed.questions.every(question =>
                typeof question.question === "string" &&
                Array.isArray(question.options) &&
                question.options.length >= 2 &&
                question.options.every(option => typeof option === "string") &&
                question.options.includes(question.correctAnswer) &&
                typeof question.explanation === "string"
            )
        ) {
            throw new Error("The quiz could not be validated.");
        }
    }

    if (feature === "study-rescue") {
        if (
            typeof parsed.situation !== "string" ||
            !Array.isArray(parsed.steps) ||
            typeof parsed.firstStep !== "string" ||
            typeof parsed.encouragement !== "string"
        ) {
            throw new Error("The study plan could not be validated.");
        }
    }

    return parsed;
}


// ==========================================
// ILLUMINATED — CENTRAL AI CORE
// ==========================================

window.IllumAI = {

    features: AI_FEATURES,

    async generate({ feature, prompt }) {

        const config = AI_FEATURES[feature];

        if (!config) {
            throw new Error("Unknown AI feature.");
        }

        if (typeof prompt !== "string" || !prompt.trim()) {
            throw new Error("A prompt is required.");
        }

        if (prompt.length > 5000) {
            throw new Error("Prompt is too long.");
        }

        const fullPrompt = `
FEATURE: ${config.name}

INSTRUCTIONS:
${config.instructions}

STUDENT'S MATERIAL OR REQUEST:
${prompt.trim()}
`;

        const response = await window.CloudflareAI.generate(fullPrompt);

        const content = config.format === "json"
            ? parseAIJson(response, feature)
            : response;

        return {
            feature,
            content
        };
    }

};

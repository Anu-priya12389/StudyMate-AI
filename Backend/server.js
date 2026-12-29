const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const app = express();

app.use(cors({
    origin: "https://studymate-ai-smoky-eta.vercel.app",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
}));
app.use(express.json({ limit: "10mb" }));

const PORT = process.env.PORT || 5000;
const MODEL_NAME = "gemini-3.8-flash";

const apiKey = process.env.GEMINI_API_KEY;

const ai = apiKey
    ? new GoogleGenAI({ apiKey: apiKey })
    : null;

// Home route
app.get("/", function (req, res) {
    res.json({
        message: "StudyMate AI backend is running!"
    });
});

// AI Summary route
app.post("/api/summarize", async function (req, res) {
    console.log("SUMMARY API CALLED");
    

    try {
        const text = req.body && req.body.text;

        console.log(
            "Received text:",
            typeof text === "string"
                ? text.length + " characters"
                : "Invalid text"
        );

        // Validate input
        if (typeof text !== "string" || !text.trim()) {
            return res.status(400).json({
                error: "No study material text provided."
            });
        }

        // Validate API key
        if (!apiKey || !ai) {
            return res.status(500).json({
                error: "GEMINI_API_KEY is missing. Check the Backend .env file."
            });
        }

        const prompt = `
You are StudyMate AI, an academic assistant for college students.

Create a simple, clear, and exam-focused summary of the supplied study material.

Follow this exact structure:

## 1. Overview
Explain the main topic in a short paragraph.

## 2. Key Points
Explain the important topics using bullet points.
Use nested bullet points for subtopics.

## 3. Important Concepts
Explain important definitions, features, differences, and concepts.

## 4. Quick Revision
Give short revision points and important examples.

FORMATTING RULES:

1. Use Markdown headings.
2. Use **bold** for important terms.
3. Use bullet points with a hyphen.
4. Keep paragraphs short.
5. Avoid excessive blank lines.
6. Do not generate actual HTML elements.
7. Do not use HTML input, select, form, or other interactive elements.
8. Do not use fenced code blocks.
9. Show HTML examples as plain text descriptions or inline examples.
10. Do not escape Markdown characters with backslashes.
11. Do not add an introduction before the four sections.

Use simple English suitable for college semester examinations.

Study Material:

${text}
`;

        console.log("Sending request to Gemini:", MODEL_NAME);

        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt
        });

        const summary = response.text;

        if (typeof summary !== "string" || !summary.trim()) {
            throw new Error("Gemini returned an empty summary.");
        }

        console.log("Summary generated successfully");

        return res.status(200).json({
            summary: summary.trim()
        });

    } catch (error) {
        console.error("===== AI SUMMARY ERROR =====");
        console.error("Error name:", error.name);
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
        console.error("============================");

        return res.status(500).json({
            error: error.message || "Failed to generate AI summary.",
            stack: error.stack || "Stack trace unavailable"
        });
    }
});
// AI Question Generator route
app.post("/api/generate-questions", async function (req, res) {

    console.log("QUESTION GENERATOR API CALLED");

    try {
        const text = req.body && req.body.text;

        // Validate input
        if (typeof text !== "string" || !text.trim()) {
            return res.status(400).json({
                error: "No study material text provided."
            });
        }

        // Validate API key
        if (!apiKey || !ai) {
            return res.status(500).json({
                error: "GEMINI_API_KEY is missing."
            });
        }

        const prompt = `
You are StudyMate AI, an expert college examination assistant.

Read the following study material and generate important exam questions.

Generate exactly:
- 10 two-mark questions
- 5 five-mark questions
- 3 ten-mark questions

Rules:
1. Questions must be based only on the supplied study material.
2. Use simple English.
3. Avoid duplicate questions.
4. Focus on important definitions, concepts, features, explanations and applications.
5. Do not provide answers.
6. Return ONLY valid JSON.
7. Do not use Markdown or code fences.

Use this exact JSON structure:

{
    "twoMark": ["Question 1", "Question 2"],
    "fiveMark": ["Question 1", "Question 2"],
    "tenMark": ["Question 1", "Question 2"]
}

Study Material:

${text}
`;

        console.log("Generating questions using:", MODEL_NAME);

        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
            config: {
                responseMimeType: "application/json"
            }
        });

        const responseText = response.text;

        if (typeof responseText !== "string" || !responseText.trim()) {
            throw new Error("Gemini returned an empty response.");
        }

        const questions = JSON.parse(responseText);

        // Validate generated question groups
        if (
            !Array.isArray(questions.twoMark) ||
            !Array.isArray(questions.fiveMark) ||
            !Array.isArray(questions.tenMark)
        ) {
            throw new Error("Gemini returned an invalid question format.");
        }

        console.log("Questions generated successfully!");

        return res.status(200).json({
            questions: questions
        });

    } catch (error) {

        console.error("===== QUESTION GENERATOR ERROR =====");
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
        console.error("====================================");

        return res.status(500).json({
            error: error.message || "Failed to generate questions."
        });
    }
});

// Handle invalid JSON
app.use(function (error, req, res, next) {

    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
        return res.status(400).json({
            error: "Invalid JSON received by the server."
        });
    }

    return next(error);
});

// Start server
app.listen(PORT, function () {
    console.log(`StudyMate AI backend running on port ${PORT}`);
});

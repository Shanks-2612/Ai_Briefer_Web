import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Re-create __dirname in ES Modules environment
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Main generate endpoint
app.post('/generate', async (req, res) => {
  const { topic } = req.body;

  // 1. Basic validation
  if (!topic || typeof topic !== 'string' || topic.trim() === '') {
    return res.status(400).json({
      error: 'Please provide a valid topic to generate a briefing.'
    });
  }

  // 2. Check for missing or placeholder Gemini API Key
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_key_here' || apiKey.trim() === '') {
    return res.status(500).json({
      error: 'API_KEY_MISSING',
      message: 'It looks like your Gemini API key is missing or set to the placeholder in the .env file. Please add your actual API key to start generating briefings!'
    });
  }

  try {
    // 3. Prepare the structured prompt for Gemini
    const prompt = `Generate a daily briefing on the topic: "${topic.trim()}".
Provide relevant, high-quality, friendly, and up-to-date information.
You MUST return your output as a single, valid JSON object following this JSON structure exactly:
{
  "title": "A catchy, modern title for the briefing",
  "updates": [
    "Brief update 1 detailing a recent event, development, or key aspect of the topic",
    "Brief update 2 detailing another key aspect or development",
    "Brief update 3 detailing a third key aspect or development"
  ],
  "insight": "A deep, analytical insight, connection, or trend analysis about this topic",
  "actionPoint": "A practical, concrete, and actionable tip or next step for the reader"
}
Keep the tone professional yet friendly and accessible.`;

    // 4. Call the Gemini API directly via fetch (using gemini-2.5-flash)
    // responseMimeType is set to application/json to enforce JSON response structure
    const apiURL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    
    const apiResponse = await fetch(apiURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.7
        }
      })
    });

    if (!apiResponse.ok) {
      const errorData = await apiResponse.json().catch(() => ({}));
      console.error('Gemini API Error details:', errorData);
      throw new Error(`Gemini API returned status ${apiResponse.status}: ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await apiResponse.json();
    
    // Extract text block from the Gemini API response
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      throw new Error('No content returned from the Gemini API.');
    }

    // 5. Parse and return the structured JSON data
    let briefing;
    try {
      briefing = JSON.parse(candidateText.trim());
    } catch (parseErr) {
      console.error('Failed to parse Gemini output as JSON:', candidateText);
      throw new Error('The AI generated content that was not in the expected JSON format. Please try again!');
    }

    // Send the structured briefing back to the frontend
    res.json({ success: true, briefing });

  } catch (error) {
    console.error('Error generating briefing:', error);
    res.status(500).json({
      error: 'GENERATION_ERROR',
      message: error.message || 'An error occurred while generating the briefing. Please try again later.'
    });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`\n🚀 Daily AI Briefer server running at http://localhost:${PORT}\n`);
});

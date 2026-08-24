const { GoogleGenerativeAI } = require('@google/generative-ai');
const env = require('../config/env');

const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY || 'dummy_key');
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

/**
 * Generate a pre-visit summary from patient symptoms
 * @param {string} symptoms 
 * @returns {Promise<Object>} JSON response
 */
async function generatePreVisitSummary(symptoms) {
  const fallback = {
    urgency: 'Medium',
    chief_complaint: 'Unable to process symptoms at this time',
    suggested_questions: ['What are your main symptoms?', 'When did symptoms start?', 'Any existing conditions?']
  };

  try {
    if (!env.GEMINI_API_KEY || env.GEMINI_API_KEY === 'your_gemini_api_key_here') return fallback;

    const prompt = `You are a medical assistant AI. Analyse the following patient symptoms and respond ONLY with a valid JSON object (no markdown, no explanation).

Return this exact JSON structure:
{
  "urgency": "Low" or "Medium" or "High",
  "chief_complaint": "brief description of main complaint",
  "suggested_questions": ["question 1", "question 2", "question 3"]
}

Patient symptoms: ${symptoms}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();
    
    // Remove potential markdown formatting (like \`\`\`json ... \`\`\`)
    const jsonStr = text.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error('LLM Pre-visit summary generation failed:', error);
    return fallback;
  }
}

/**
 * Generate a patient-friendly summary from doctor's notes
 * @param {string} notes 
 * @returns {Promise<Object>} JSON response
 */
async function generatePostVisitSummary(notes) {
  const fallback = {
    summary: 'Please refer to your doctor for visit details.',
    medication_schedule: [],
    follow_up_steps: ['Contact your doctor for post-visit instructions']
  };

  try {
    if (!env.GEMINI_API_KEY || env.GEMINI_API_KEY === 'your_gemini_api_key_here') return fallback;

    const prompt = `You are a medical communication specialist. Convert the following clinical notes into a patient-friendly summary. Respond ONLY with a valid JSON object (no markdown, no explanation).

Return this exact JSON structure:
{
  "summary": "plain language explanation of the visit and diagnosis",
  "medication_schedule": [{"name": "med name", "dose": "dose", "frequency": "how often", "instructions": "with food etc"}],
  "follow_up_steps": ["step 1", "step 2", "step 3"]
}

Clinical notes: ${notes}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();

    // Remove potential markdown formatting
    const jsonStr = text.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error('LLM Post-visit summary generation failed:', error);
    return fallback;
  }
}

module.exports = {
  generatePreVisitSummary,
  generatePostVisitSummary
};

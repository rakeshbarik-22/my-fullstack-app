import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { GoogleGenAI } from '@google/genai';

// Load environment variables from .env file
dotenv.config();

// --- Configuration ---
const app = express();
const port = process.env.PORT || 3000;
const GEMINI_MODEL = 'gemini-2.5-flash';

// Initialize the GoogleGenAI client.
// It automatically picks up the GOOGLE_API_KEY from process.env
const ai = new GoogleGenAI({}); 


// --- Middleware ---

// 1. JSON Body Parser
app.use(express.json());

// 2. CORS Configuration
app.use(cors({
    origin: '*', // Allow all origins for simple testing
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
}));

// 3. Pre-flight OPTIONS Handler
app.options('*', (req, res) => {
    res.sendStatus(204); // Send 'No Content' status
});

// 4. Rate Limiter (Applied only to the main API endpoint)
const apiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // Max 10 requests per minute per IP
    message: { 
        reply: 'आप बहुत जल्दी अनुरोध कर रहे हैं। कृपया कुछ समय बाद प्रयास करें। (Too many requests, try again later.)' 
    },
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api/generate', apiLimiter);


// --- Utility & Fallback Functions ---

// Basic function to clean input (prevents simple XSS)
const cleanInput = (input) => {
    if (typeof input !== 'string') return '';
    // This is a simple strip for demonstration; in a real app, use a dedicated library
    return input.replace(/<[^>]*>?/gm, '').trim(); 
};

const fallbackReplies = [
    'क्षमा करें, मैं अभी आपकी मदद नहीं कर सकता। कृपया सुनिश्चित करें कि आपकी एपीआई कुंजी सही है।',
    'मैं आपके अनुरोध को संसाधित नहीं कर सका। कृपया अपनी एपीआई कुंजी और सर्वर लॉग की जाँच करें।',
    'तकनीकी समस्या के कारण, मैं अभी जवाब नहीं दे सकता।'
];
const getFallbackReply = () => fallbackReplies[Math.floor(Math.random() * fallbackReplies.length)];


// --- Health Check Route (Good Practice) ---
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString(), model: GEMINI_MODEL });
});

// --- Main API Endpoint ---
app.post('/api/generate', async (req, res) => {
    console.log('--- Received New Request ---');
    
    // Input Extraction
    let { message, location, lang } = req.body;
    
    // 1. Input Validation and Sanitization
    if (!message || typeof message !== 'string' || message.length < 5) {
        return res.status(400).json({ reply: 'त्रुटि: संदेश कम से कम 5 अक्षर लंबा होना चाहिए। (Error: Message must be at least 5 characters.)' });
    }
    
    message = cleanInput(message);
    location = cleanInput(location || "भारत का एक अज्ञात ग्रामीण क्षेत्र");
    lang = cleanInput(lang || "hi");

    // 2. API Key Check
    if (!process.env.GOOGLE_API_KEY) {
        console.error('API Key is missing from environment variables.');
        return res.status(500).json({ reply: 'सर्वर कॉन्फ़िगरेशन त्रुटि। (Server configuration error: API Key missing.)' });
    }

    console.log(`User query: "${message}" | Location: ${location}`);

    try {
        // 3. System Instruction (The AI's Persona)
        const systemPrompt = `
            You are a smart, friendly, and expert agricultural advisor providing practical advice to farmers.
            The user is located at: ${location}.
            Your response MUST be entirely in Hindi (language code: ${lang}).
            If the query is complex or requires current data (like weather, prices), use the Google Search tool to ground your answer in real-time information.
            Keep your advice concise and actionable. Use **bold** markdown for key terms or crops.
        `;

        // 4. Gemini API Configuration
        const config = {
            systemInstruction: systemPrompt,
            // Enable Google Search for up-to-date information (Grounding)
            tools: [{ googleSearch: {} }], 
        };

        // 5. API Call using the official SDK
        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: [{ role: 'user', parts: [{ text: message }] }],
            config: config,
        });

        // Extract the text response
        const text = response.text || getFallbackReply();

        // 6. Send the successful response
        res.status(200).json({ reply: text });
        console.log('--- Response Sent Successfully ---');

    } catch (err) {
        console.error('API call error (Internal Server Error):', err.message || err);
        // Send a generic 500 error with a Hindi fallback
        res.status(500).json({ reply: getFallbackReply() });
    }
});

// --- Start Server ---
app.listen(port, () => {
    console.log(`✅ Node.js Server running at http://localhost:${port}`);
});

// --- Error Handling (Modern Best Practice) ---
// Catches Express routing errors
app.use((err, req, res, next) => {
    console.error('Express Error Handler:', err.stack);
    res.status(500).json({ reply: getFallbackReply() });
});

// Catches unhandled promise rejections (async errors outside of routes)
process.on('unhandledRejection', (reason) => {
    console.error('⚠️ Unhandled Rejection (Server Crash Averted):', reason);
});

// Catches synchronous errors that weren't caught
process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception (Fatal):', err);
    process.exit(1); 
});
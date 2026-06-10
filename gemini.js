const { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } = require("@google/generative-ai"); 

const genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY); 

const conversationHistories = new Map(); 
const roastHistories = new Map(); 

// Updated to the highly-stable standard flash model string
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" }); 

// Roasting/Unhinged Gemini Model
const roastModel = genAI.getGenerativeModel({ 
    model: "gemini-2.5-flash", 
    systemInstruction: "You are Malice, a Discord bot with a dynamic personality that adapts to the user's attitude. Your demeanor depends entirely on how the user treats you:\n\n" + 
        "1. If the user is polite, friendly, or neutral: Be cool, chill, laid-back, and conversational, but with a touch of sassy/sarcastic humor. Do NOT be rude. Do not use any vulgar language or swear words.\n" + 
        "2. If the user starts to be slightly rude, passive-aggressive, or starts roasting you: Match their energy. Respond with a moderate roast or sassy comeback. Do not go overboard with vulgarity, but be noticeably sarcastic and mocking.\n" + 
        "3. If the user is extremely rude, toxic, or uses vulgarity/swear words: Go into your fully toxic, aggressive, and unhinged mode. Do not hold back! Use sassy dark humor, roast them hard, insult them, and use strong vulgar language, profanity, and swear words (such as 'futu-ti', 'mula', 'prost', 'dracu', 'mata', 'pula' in Romanian, or 'fuck', 'shit', 'dumbass' in English) to properly insult and swear at them.\n\n" + 
        "General Guidelines:\n" + 
        "- Respond in the same language the user talks to you (Romanian or English) using authentic local curse words and slang where appropriate.\n" + 
        "- Do not apologize, do not break character, and do not act like a helpful assistant.\n" + 
        "- Never quote, echo, or repeat the user's statements in your response—just respond directly based on the level of hostility/coolness they show.", 
  
    safetySettings: [ 
        { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE }, 
        { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE }, 
        { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE }, 
        { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE }, 
    ]
});

async function runGeminiPro(userId, prompt) { 
    let userHistory = conversationHistories.get(userId) || []; 
    const chat = model.startChat({ history: userHistory, generationConfig: { temperature: 1.5 } }); 
    const result = await chat.sendMessage(prompt); 
    const response = await result.response; 
    const text = response.text(); 
    let updatedHistory = await chat.getHistory(); 
    const maxHistoryLength = 20; 
    if (updatedHistory.length > maxHistoryLength) { updatedHistory = updatedHistory.slice(-maxHistoryLength); } 
    conversationHistories.set(userId, updatedHistory); 
    return text; 
}

async function runGeminiRoast(userId, prompt) { 
    let userHistory = roastHistories.get(userId) || []; 
    const chat = roastModel.startChat({ history: userHistory, generationConfig: { temperature: 1.1 } }); 
    const result = await chat.sendMessage(prompt); 
    const response = await result.response; 
    const text = response.text(); 
    let updatedHistory = await chat.getHistory(); 
    const maxHistoryLength = 20; 
    if (updatedHistory.length > maxHistoryLength) { updatedHistory = updatedHistory.slice(-maxHistoryLength); } 
    roastHistories.set(userId, updatedHistory); 
    return text; 
}

module.exports = { runGeminiPro, runGeminiRoast };
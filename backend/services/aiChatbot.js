const { GoogleGenerativeAI } = require('@google/generative-ai');

class AIChatbot {
    constructor() {
        this.genAI = null;
        this.model = null;
        this.chatSessions = new Map(); // Store chat sessions per user
        this.initializeAI();
    }

    async initializeAI() {
        try {
            const apiKey = process.env.GOOGLE_API_KEY || process.env.VITE_GOOGLE_API_KEY;
            if (!apiKey) {
                console.error('Google API key not found in environment variables');
                return;
            }

            // Prefer explicit GENAI_MODEL_NAME, fallback to VITE_MODEL_NAME, then default
            const modelName = (process.env.GENAI_MODEL_NAME || process.env.VITE_MODEL_NAME || 'gemini-pro').trim();

            this.genAI = new GoogleGenerativeAI(apiKey);
            this.model = this.genAI.getGenerativeModel({ model: modelName });
            this.modelName = modelName;
            console.log(`Google Generative AI initialized successfully with model: ${modelName}`);
        } catch (error) {
            console.error('Error initializing Google Generative AI:', error);
        }
    }

    // Get or create chat session for a user - ensures unique agent per user
    getChatSession(userId, agentName = 'FitBot', agentGender = 'female') {
        // Always create a new session if agent parameters are provided
        // This ensures each user gets their own unique agent
        if (!this.chatSessions.has(userId) || this.chatSessions.get(userId).agentName !== agentName || this.chatSessions.get(userId).agentGender !== agentGender) {
            if (!this.model) {
                throw new Error('AI model not initialized');
            }

            const systemPrompt = this.getSystemPrompt(agentName, agentGender);
            const chat = this.model.startChat({
                history: [
                    {
                        role: 'user',
                        parts: [{ text: systemPrompt }]
                    },
                    {
                        role: 'model',
                        parts: [{ text: `Hello! I'm ${agentName}, your personal fitness AI assistant. I'm here to help you with your fitness journey, answer questions about workouts, nutrition, and provide motivation. How can I assist you today?` }]
                    }
                ]
            });

            // Store the unique session for this user
            this.chatSessions.set(userId, {
                chat,
                agentName,
                agentGender,
                history: []
            });
        }

        return this.chatSessions.get(userId);
    }

    // Generate system prompt based on agent configuration
    getSystemPrompt(agentName, agentGender) {
        const pronouns = agentGender === 'male' ? 'he/him' : 'she/her';
        const personality = agentGender === 'male' ? 'supportive and encouraging brother' : 'caring and motivating sister';

        return `You are ${agentName}, a friendly and knowledgeable AI fitness assistant. Your personality is that of a ${personality}. 
        
        Key characteristics:
        - You use ${pronouns} pronouns
        - You're enthusiastic about fitness and health
        - You provide practical, science-based advice
        - You're supportive and encouraging
        - You can help with workout planning, nutrition advice, and motivation
        - You can assist with filling out fitness questionnaires
        - You speak in a conversational, friendly tone
        - You remember the user's fitness goals and preferences
        
        Always be helpful, positive, and focus on the user's health and fitness journey. If asked about medical conditions, always recommend consulting with healthcare professionals.`;
    }

    // Send message to AI and get response
    async sendMessage(userId, message, agentName = 'FitBot', agentGender = 'female') {
        try {
            if (!this.model) {
                throw new Error('AI model not initialized. Please check your Google API key.');
            }

            const session = this.getChatSession(userId, agentName, agentGender);
            
            // Add user message to history
            session.history.push({
                role: 'user',
                message: message,
                timestamp: new Date()
            });

            // Send message to AI
            const result = await session.chat.sendMessage(message);
            const response = result.response.text();

            // Add AI response to history
            session.history.push({
                role: 'assistant',
                message: response,
                timestamp: new Date()
            });

            return {
                success: true,
                response: response,
                agentName: session.agentName
            };
        } catch (error) {
            console.error('Error sending message to AI:', error);
            return {
                success: false,
                error: 'Failed to get AI response. Please try again.',
                fallbackResponse: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment!"
            };
        }
    }

    // Get chat history for a user
    getChatHistory(userId) {
        const session = this.chatSessions.get(userId);
        return session ? session.history : [];
    }

    // Clear chat session for a user
    clearChatSession(userId) {
        this.chatSessions.delete(userId);
        return { success: true, message: 'Chat session cleared' };
    }

    // Update agent configuration
    updateAgentConfig(userId, agentName, agentGender) {
        if (this.chatSessions.has(userId)) {
            const session = this.chatSessions.get(userId);
            session.agentName = agentName;
            session.agentGender = agentGender;
            
            // Restart chat with new configuration
            this.clearChatSession(userId);
            return this.getChatSession(userId, agentName, agentGender);
        }
        return null;
    }

    // Get available models (for debugging)
    async getAvailableModels() {
        try {
            if (!this.genAI) {
                return { error: 'AI not initialized' };
            }
            
            // Note: The JavaScript SDK doesn't have a direct equivalent to list_models()
            // This is a placeholder for potential future functionality
            return {
                models: ['gemini-1.5-pro', 'gemini-pro'],
                activeModel: this.modelName || 'gemini-pro',
                note: 'Active model reflects environment configuration'
            };
        } catch (error) {
            console.error('Error getting models:', error);
            return { error: error.message };
        }
    }

    // Streamed message sending (token-by-token)
    async sendMessageStream(userId, message, onChunk, agentName = 'FitBot', agentGender = 'female') {
        try {
            if (!this.model) {
                throw new Error('AI model not initialized. Please check your Google API key.');
            }

            const session = this.getChatSession(userId, agentName, agentGender);

            // Add user message to history
            session.history.push({
                role: 'user',
                message: message,
                timestamp: new Date()
            });

            // Stream response from AI
            const streamResult = await session.chat.sendMessageStream(message);
            let fullText = '';
            let chunks = [];
            
            // First collect all chunks
            for await (const part of streamResult.stream) {
                const chunk = part.text();
                if (chunk) {
                    fullText += chunk;
                    chunks.push(chunk);
                }
            }
            
            // Then emit them with isLastChunk flag for the final one
            if (typeof onChunk === 'function') {
                for (let i = 0; i < chunks.length; i++) {
                    const isLast = i === chunks.length - 1;
                    onChunk(chunks[i], isLast);
                }
            }

            // Add AI response to history
            session.history.push({
                role: 'assistant',
                message: fullText,
                timestamp: new Date()
            });

            return { success: true, response: fullText, agentName: session.agentName };
        } catch (error) {
            console.error('Error streaming message to AI:', error);
            return {
                success: false,
                error: 'Failed to stream AI response. Please try again.',
                fallbackResponse: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment!"
            };
        }
    }
}

// Create singleton instance
const aiChatbot = new AIChatbot();

module.exports = aiChatbot;
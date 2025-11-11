require('dotenv').config({ override: true });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const questionsRoutes = require('./routes/questions');
const userProfileRoutes = require('./routes/userProfile');
const chatbotRoutes = require('./routes/chatbot');
const contactRoutes = require('./routes/contact');
const ttsRoutes = require('./routes/tts');
const planRoutes = require('./routes/planRoutes');
const noteRoutes = require('./routes/noteRoutes');
const aiWorkoutRoutes = require('./routes/aiWorkoutRoutes');
const exerciseRoutes = require('./routes/exerciseRoutes');
const productionRoutes = require('./routes/production');
const onboardingRoutes = require('./routes/onboarding');
const splitsRoutes = require('./routes/splits');
const yogaCoverRoutes = require('./routes/yogaCoverRoutes');
const dietPlanRoutes = require('./routes/dietPlanRoutes');
const dietRoutes = require('./routes/diet');
// AI Recommendation routes - temporarily commented out due to errors
// const aiRecommendationRoutes = require('./routes/aiRecommendation');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
// User model is imported in controllers where needed
const auth = require('./middleware/auth');
const User = require('./models/user');
const chatProvider = require('./services/chatProvider');
const { scheduleAutoRegeneration } = require('./cron/autoRegenerate');

// Environment variables are already loaded at the top

// Initialize Dialogflow if available
let sessionClient;
let projectId;

const initDialogflow = () => {
    // Check if Dialogflow credentials are provided
    if (process.env.DIALOGFLOW_CREDENTIALS) {
        try {
            // Try to load Dialogflow dependencies
            let SessionsClient;
            let struct;
            
            try {
                SessionsClient = require('dialogflow').SessionsClient;
                struct = require('pb-util').struct;
            } catch (error) {
                console.log('Dialogflow dependencies not installed. To use Dialogflow, run: npm install dialogflow pb-util');
                return;
            }
            
            const credentials = JSON.parse(process.env.DIALOGFLOW_CREDENTIALS);
            projectId = credentials.project_id;
            sessionClient = new SessionsClient({ credentials });
            console.log('Dialogflow initialized successfully');
        } catch (error) {
            console.error('Error initializing Dialogflow:', error);
        }
    } else {
        console.log('Dialogflow credentials not provided, using mock responses');
    }
};

// Environment variables are already loaded at the top

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Initialize cron jobs
const { scheduleCronJob } = require('./cron/aiPlanRegenerationCron');
scheduleCronJob();

// Connect to MongoDB
try {
    mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connection attempt started');
} catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1);
}

// Configure Socket.IO
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

// WebSocket authentication middleware
const authenticateSocket = (socket, next) => {
    const token = socket.handshake.auth.token;
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.user = decoded.user;
            next();
        } catch (error) {
            next(new Error('Authentication error'));
        }
    } else {
        next(new Error('Authentication error'));
    }
};

// WebSocket connection handling
io.use(authenticateSocket).on('connection', (socket) => {
    console.log(`User connected: ${socket.user.id}`);

    // Join a user-specific chat room
    socket.join(`user_${socket.user.id}`);

    // Handle chat messages
    socket.on('chat_message', async (data) => {
        try {
            const user = await User.findById(socket.user.id);
            if (!user) {
                socket.emit('error', { message: 'User not found' });
                return;
            }

            // Get user context for Dialogflow
            const userContext = {
                name: user.name,
                pronouns: user.pronouns,
                agentName: data.meta?.agentName || 'your fitness assistant'
            };

            // Try to use Dialogflow if available
            if (sessionClient && projectId) {
                try {
                    const sessionId = socket.user.id;
                    const sessionPath = sessionClient.projectAgentSessionPath(
                        projectId,
                        sessionId
                    );

                    const request = {
                        session: sessionPath,
                        queryInput: {
                            text: {
                                text: data.message,
                                languageCode: 'en-US',
                            },
                        },
                        queryParams: {
                            payload: struct.encode(userContext),
                        },
                    };

                    const responses = await sessionClient.detectIntent(request);
                    const result = responses[0].queryResult;
                    
                    socket.emit('chat_response', {
                        type: 'text',
                        content: result.fulfillmentText,
                        meta: { intent: result.intent?.displayName }
                    });
                } catch (dialogflowError) {
                    console.error('Dialogflow error:', dialogflowError);
                    // Fallback to mock response if Dialogflow fails
                    await useGenerativeAIOrFallback(socket, data, userContext);
                }
            } else {
                // Use Google Generative AI if configured, otherwise mock
                await useGenerativeAIOrFallback(socket, data, userContext);
            }
        } catch (error) {
            console.error('Chat error:', error);
            socket.emit('error', { message: 'Something went wrong' });
        }
    });

    // Use Google Generative AI (Gemini) if available, otherwise fallback
    const useGenerativeAIOrFallback = async (socket, data, userContext) => {
        try {
            // Stream partial chunks to client
            const result = await chatProvider.sendMessageStream(
                socket.user.id,
                data.message,
                (chunk, isLast = false) => {
                    socket.emit('chat_stream', {
                        type: 'text',
                        content: chunk,
                        isLastChunk: isLast,
                        meta: { agentName: userContext.agentName }
                    });
                },
                userContext.agentName,
                userContext.pronouns === 'he/him' ? 'male' : 'female'
            );

            if (result.success) {
                socket.emit('chat_response', {
                    type: 'text',
                    content: result.response,
                    meta: { agentName: userContext.agentName }
                });
            } else {
                fallbackResponse(socket, data, userContext);
            }
        } catch (err) {
            console.error('Generative AI error:', err);
            fallbackResponse(socket, data, userContext);
        }
    };

    // Helper function for fallback responses
    const fallbackResponse = (socket, data, userContext) => {
        setTimeout(() => {
            // Generate more context-aware mock responses based on the user's message
            let responseText;
            const userMessage = data.message.toLowerCase();
            
            if (userMessage.includes('workout') || userMessage.includes('exercise')) {
                responseText = `I'm here to help with workouts, ${userContext.name}! What type of exercise are you interested in today? Strength training, cardio, or flexibility?`;
            } else if (userMessage.includes('nutrition') || userMessage.includes('diet')) {
                responseText = `Nutrition is a key part of fitness, ${userContext.name}! Are you looking for meal plans, healthy recipes, or advice on specific nutrients?`;
            } else if (userMessage.includes('goal') || userMessage.includes('target')) {
                responseText = `Great to hear you're setting goals, ${userContext.name}! What's your primary fitness objective right now? Weight loss, muscle gain, or overall health?`;
            } else if (userMessage.includes('progress')) {
                responseText = `Tracking progress is important, ${userContext.name}! Have you been logging your workouts and measurements? I can help you analyze your journey.`;
            } else if (userMessage.includes('hi') || userMessage.includes('hello') || userMessage.includes('hey')) {
                responseText = `Hello ${userContext.name}! I'm ${userContext.agentName}. How can I help with your fitness goals today?`;
            } else {
                const defaultResponses = [
                    `I'm here to assist you, ${userContext.name}. Do you have questions about workouts, nutrition, or your progress?`,
                    `How's your fitness journey going, ${userContext.name}? Is there anything specific you'd like to discuss?`,
                    `${userContext.agentName} is here to help! What would you like to focus on today, ${userContext.name}?`
                ];
                responseText = defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
            }
            
            socket.emit('chat_response', {
                type: 'text',
                content: responseText,
                meta: { mock: true, agentName: userContext.agentName, userPronouns: userContext.pronouns }
            });
        }, 1000);
    };

    // Handle audio messages
    socket.on('audio_message', async (data) => {
        try {
            // Simulate processing audio and generating a response
            setTimeout(() => {
                const response = {
                    type: 'text',
                    content: `I've received your voice message. ${data.meta?.agentName || 'I'} can help you with your fitness questions.`,
                    meta: {}
                };
                
                socket.emit('chat_response', response);
            }, 1500);
        } catch (error) {
            console.error('Audio processing error:', error);
            socket.emit('error', { message: 'Failed to process audio' });
        }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.user.id}`);
    });
});

// Middleware
app.use(cors());
app.use(express.json());



// Routes
app.use('/api/auth', authRoutes);
app.use('/api/questions', questionsRoutes);
app.use('/api/users', userProfileRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/tts', ttsRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/workout-plans', require('./routes/workoutPlan'));
app.use('/api/progress', require('./routes/progress'));
app.use('/api/notes', noteRoutes);
app.use('/api/ai-workout', aiWorkoutRoutes);
app.use('/api/exercises', exerciseRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/splits', splitsRoutes);
app.use('/api/userplan', require('./routes/userPlan'));
app.use('/api/yoga-covers', yogaCoverRoutes);
app.use('/api/diet-plans', dietPlanRoutes);
app.use('/api/diet', dietRoutes);
// Temporarily comment out problematic routes
// app.use('/api/ai-progress', require('./routes/aiProgress'));

// GET /api/auth/me endpoint is handled in authController.js

// Default route
app.get('/', (req, res) => {
    res.send('Fit Body Backend Server is running');
});

// Start server after MongoDB connection is open
mongoose.connection.once('open', () => {
    console.log('Connected to MongoDB');
    // Initialize Dialogflow
    initDialogflow();
    // Start the server
    const PORT = process.env.PORT || 5001;
    server.listen(PORT, () => {
        console.log(`Server is running on port ${PORT} with WebSocket support`);
    });
});
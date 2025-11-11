const express = require('express');
const router = express.Router();
const { 
    sendMessage, 
    getChatHistory, 
    clearChatSession, 
    updateAgentConfig, 
    getAvailableModels 
} = require('../controllers/chatbotController');
const auth = require('../middleware/auth');

// @route   POST /api/chatbot/message
// @desc    Send message to AI chatbot
// @access  Private
router.post('/message', auth, sendMessage);

// @route   GET /api/chatbot/history
// @desc    Get chat history
// @access  Private
router.get('/history', auth, getChatHistory);

// @route   DELETE /api/chatbot/session
// @desc    Clear chat session
// @access  Private
router.delete('/session', auth, clearChatSession);

// @route   PUT /api/chatbot/agent
// @desc    Update AI agent configuration
// @access  Private
router.put('/agent', auth, updateAgentConfig);

// @route   GET /api/chatbot/models
// @desc    Get available AI models (for debugging)
// @access  Private
router.get('/models', auth, getAvailableModels);

module.exports = router;
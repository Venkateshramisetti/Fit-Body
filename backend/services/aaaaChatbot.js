// Placeholder adapter for 'aaaa' chatbot code. For now, it proxies to aiChatbot
// while keeping the same interface and agent config semantics.
const aiChatbot = require('./aiChatbot');

module.exports = {
  sendMessage: (userId, message, agentName = 'FitBot', agentGender = 'female') =>
    aiChatbot.sendMessage(userId, message, agentName, agentGender),
  getChatHistory: (userId) => aiChatbot.getChatHistory(userId),
  clearChatSession: (userId) => aiChatbot.clearChatSession(userId),
  updateAgentConfig: (userId, agentName, agentGender) =>
    aiChatbot.updateAgentConfig(userId, agentName, agentGender),
  getAvailableModels: () => aiChatbot.getAvailableModels(),
  sendMessageStream: (userId, message, onChunk, agentName = 'FitBot', agentGender = 'female') =>
    aiChatbot.sendMessageStream(userId, message, onChunk, agentName, agentGender)
};
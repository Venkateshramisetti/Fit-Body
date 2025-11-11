// Simple provider adapter to allow swapping chatbot implementations
const aiChatbot = require('./aiChatbot');
let provider = aiChatbot;

try {
  // Allow selecting alternate provider via env var
  const selected = (process.env.CHAT_PROVIDER || 'ai').toLowerCase();
  if (selected === 'aaaa') {
    // Lazily load aaaa adapter; falls back to aiChatbot if unavailable
    provider = require('./aaaaChatbot');
  }
} catch (e) {
  provider = aiChatbot;
}

module.exports = {
  sendMessage: (userId, message, agentName, agentGender) =>
    provider.sendMessage(userId, message, agentName, agentGender),
  getChatHistory: (userId) => provider.getChatHistory(userId),
  clearChatSession: (userId) => provider.clearChatSession(userId),
  updateAgentConfig: (userId, agentName, agentGender) =>
    provider.updateAgentConfig(userId, agentName, agentGender),
  getAvailableModels: () => provider.getAvailableModels(),
  sendMessageStream: (userId, message, onChunk, agentName, agentGender) =>
    provider.sendMessageStream(userId, message, onChunk, agentName, agentGender)
};
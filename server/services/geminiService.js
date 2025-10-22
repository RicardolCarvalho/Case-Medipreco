const ragService = require('./ragService');
const { ChatGoogleGenerativeAI } = require('@langchain/google-genai');
require('dotenv').config();

class GeminiService {
  constructor() {
    this.llm = new ChatGoogleGenerativeAI({
      apiKey: process.env.GEMINI_API_KEY,
      modelName: 'gemini-2.0-flash',
      temperature: 0.3,
      maxOutputTokens: 500
    });
  }

  async chat(message, sessionId = 'default') {
    try {
      if (ragService.isReady()) {
        const ragResult = await ragService.query(message, sessionId);
        return ragResult.response;
      } else {
        return 'No momento ainda não tenho esse conhecimento 😔 Por isso, não consigo te ajudar com essa pergunta agora. Por favor, entre em contato com nosso suporte através do app ou tente novamente mais tarde!';
      }
    } catch (error) {
      console.error('Erro no Gemini Service:', error);
      
      return 'Desculpe, tive um problema ao processar sua mensagem 😔 Por favor, tente novamente ou entre em contato com nosso suporte através do app.';
    }
  }

  async searchSimilar(query, k = 5) {
    try {
      return await ragService.searchSimilar(query, k);
    } catch (error) {
      console.error('Erro ao buscar similares:', error);
      return [];
    }
  }

  /**
   * Limpa formatação markdown
   */
  cleanMarkdown(text) {
    return (text || '')
      .replace(/\*\*(.*?)\*\*/g, '$1')      // Remove negrito
      .replace(/\*(.*?)\*/g, '$1')          // Remove itálico
      .replace(/__(.*?)__/g, '$1')          // Remove underline duplo
      .replace(/_(.*?)_/g, '$1')            // Remove underline simples
      .replace(/^\s*[\-\*•]\s+/gm, '')      // Remove bullets
      .replace(/#{1,6}\s+/g, '')            // Remove headers
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Remove links
      .trim();
  }

  async isReady() {
    return ragService.isReady();
  }
}

module.exports = new GeminiService();

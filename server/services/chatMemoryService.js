const { Pinecone } = require('@pinecone-database/pinecone');
const { LocalEmbeddings } = require('./localEmbeddings');
require('dotenv').config();

class ChatMemoryService {
  constructor() {
    this.pinecone = null;
    this.index = null;
    this.embeddings = null;
    this.initialized = false;
    this.namespace = 'chat-memory';
  }

  async initialize() {
    try {
      if (!process.env.PINECONE_API_KEY) {
        console.warn('PINECONE_API_KEY não configurada.');
        return false;
      }

      // Inicializa embeddings locais
      this.embeddings = new LocalEmbeddings();
      await this.embeddings.initialize();

      // Inicializa Pinecone
      this.pinecone = new Pinecone({
        apiKey: process.env.PINECONE_API_KEY
      });

      const indexName = process.env.PINECONE_INDEX || 'medipreco-chat-memory';
      this.index = this.pinecone.index(indexName);

      this.initialized = true;
      console.log('Chat Memory inicializado!');
      return true;

    } catch (error) {
      console.error('Erro ao inicializar Chat Memory', error.message);
      this.initialized = false;
      return false;
    }
  }

  /**
   * Salva uma interação (pergunta + resposta) no Pinecone
   */
  async saveInteraction(sessionId, question, response) {
    if (!this.initialized) return false;

    try {
      const timestamp = Date.now();
      const conversationText = `Usuário: ${question}\nAssistente: ${response}`;
      
      // Gera embedding do texto da conversa
      const embedding = await this.embeddings.embedQuery(conversationText);

      // Cria ID único para esta interação
      const id = `${sessionId}-${timestamp}`;

      // Salva no Pinecone
      await this.index.namespace(this.namespace).upsert([{
        id,
        values: embedding,
        metadata: {
          sessionId,
          question,
          response,
          timestamp,
          conversationText
        }
      }]);
      return true;

    } catch (error) {
      return false;
    }
  }

  /**
   * Busca interações anteriores relevantes para a pergunta atual
   */
  async getRelevantHistory(sessionId, currentQuestion, limit = 3) {
    if (!this.initialized) return [];

    try {
      // Gera embedding da pergunta atual
      const queryEmbedding = await this.embeddings.embedQuery(currentQuestion);

      // Busca interações similares no Pinecone (filtradas por sessionId)
      const results = await this.index.namespace(this.namespace).query({
        vector: queryEmbedding,
        topK: limit,
        includeMetadata: true,
        filter: { sessionId: { $eq: sessionId } }
      });

      // Retorna histórico formatado
      return results.matches.map(match => ({
        question: match.metadata.question,
        response: match.metadata.response,
        timestamp: match.metadata.timestamp,
        score: match.score
      }));

    } catch (error) {
      return [];
    }
  }

  /**
   * Limpa histórico de uma sessão específica
   */
  async clearHistory(sessionId) {
    if (!this.initialized) return false;

    try {
      // Deleta vetores por prefix do sessionId
      await this.index.namespace(this.namespace).deleteMany({
        filter: { sessionId: { $eq: sessionId } }
      });
      return true;

    } catch (error) {
      return false;
    }
  }

  /**
   * Formata histórico para inclusão no prompt
   */
  formatHistoryForPrompt(history) {
    if (!history || history.length === 0) return '';

    return history
      .sort((a, b) => a.timestamp - b.timestamp) // Ordena por tempo
      .map(item => `U: ${item.question.substring(0, 100)}\nA: ${item.response.substring(0, 150)}`)
      .join('\n');
  }

  isReady() {
    return this.initialized;
  }
}

// Exporta instância singleton
module.exports = new ChatMemoryService();

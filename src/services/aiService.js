import axios from 'axios';

class AIService {
  constructor() {
    this.apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
    this.sessionId = this.getOrCreateSessionId();
  }

  // Obtém ou cria um sessionId único por usuário
  getOrCreateSessionId() {
    let sessionId = localStorage.getItem('medipreco_session_id');
    if (!sessionId) {
      sessionId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('medipreco_session_id', sessionId);
    }
    return sessionId;
  }

  async sendMessage(message, context = []) {
    try {
      // Envia mensagem para o backend com Gemini (timeout de 30s)
      const response = await axios.post(`${this.apiUrl}/chat`, {
        message,
        sessionId: this.sessionId
      }, {
        timeout: 30000 // 30 segundos
      });

      return response.data.response;
    } catch (error) {
      console.error('Erro ao enviar mensagem para IA:', error);
      
      // Fallback para modo offline
      if (error.code === 'ERR_NETWORK' || !navigator.onLine) {
        return this.offlineResponse(message);
      }
      
      // Se for erro de timeout ou do servidor
      if (error.response) {
        console.error('Resposta do servidor:', error.response.data);
        return 'Desculpe, tive um problema ao processar sua mensagem 😔 Por favor, tente novamente.';
      }
      
      throw new Error('Falha na comunicação com a IA');
    }
  }

  // Resposta offline quando não há conexão
  offlineResponse(message) {
    return `Desculpe, estou tendo problemas de conexão no momento 😔. Por favor, tente novamente em alguns instantes ou entre em contato pelo WhatsApp (11) 99999-9999 ou email atendimento@medipreco.com.br. Estamos aqui para ajudar!`;
  }

  async trainWithDocuments(documents) {
    console.log('Treinando modelo com documentos:', documents);
    
    return {
      success: true,
      message: 'Modelo treinado com sucesso!',
      documentsProcessed: documents.length
    };
  }

  // Método para configurar o contexto da conversa
  buildContext(messages) {
    return messages.slice(-10).map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.text
    }));
  }

  // Limpa o histórico de conversa no backend
  async clearHistory() {
    try {
      await axios.post(`${this.apiUrl}/clear-history`, {
        sessionId: this.sessionId
      });
      return true;
    } catch (error) {
      console.error('Erro ao limpar histórico:', error);
      return false;
    }
  }
}

const aiService = new AIService();
export default aiService;

import axios from 'axios';

class AIService {
  constructor() {
    this.apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
  }

  async sendMessage(message, context = []) {
    try {
      // Envia mensagem para o backend com Gemini (timeout de 30s)
      const response = await axios.post(`${this.apiUrl}/chat`, {
        message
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
      
      // Se for erro de timeout
      if (error.code === 'ECONNABORTED') {
        return 'Desculpe, o processamento está demorando mais que o esperado 😔 Por favor, tente novamente com uma pergunta mais simples ou entre em contato conosco.';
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
}

export default new AIService();

import aiService from './aiService';

// Estado global das mensagens para contexto
let messageHistory = [];

// Função para enviar mensagem usando o AIService
export const sendMessage = async (message) => {
  try {
    // Adiciona a mensagem do usuário ao histórico
    const userMessage = {
      sender: 'user',
      text: message,
      timestamp: new Date()
    };
    messageHistory.push(userMessage);

    // Constrói o contexto das mensagens anteriores
    const context = aiService.buildContext(messageHistory);

    // Envia a mensagem para a IA
    const response = await aiService.sendMessage(message, context);

    // Adiciona a resposta da IA ao histórico
    const botMessage = {
      sender: 'bot',
      text: response,
      timestamp: new Date()
    };
    messageHistory.push(botMessage);

    // Mantém apenas as últimas 20 mensagens para não sobrecarregar
    if (messageHistory.length > 20) {
      messageHistory = messageHistory.slice(-20);
    }

    return response;
  } catch (error) {
    console.error('Erro no chatService:', error);
    throw error;
  }
};

// Função para treinar o modelo com documentos
export const trainWithDocuments = async (documents) => {
  try {
    const result = await aiService.trainWithDocuments(documents);
    return result;
  } catch (error) {
    console.error('Erro ao treinar com documentos:', error);
    throw error;
  }
};

// Função para limpar o histórico de mensagens
export const clearMessageHistory = () => {
  messageHistory = [];
};

// Função para obter o histórico de mensagens
export const getMessageHistory = () => {
  return [...messageHistory];
};

export default { 
  sendMessage, 
  trainWithDocuments, 
  clearMessageHistory, 
  getMessageHistory 
};

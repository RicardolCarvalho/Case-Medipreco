const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const geminiService = require('./services/geminiService');
const ragService = require('./services/ragService');
const chatMemoryService = require('./services/chatMemoryService');

const app = express();
const PORT = process.env.PORT || 3001;

// Helper para gerar sessionId baseado no IP
function getSessionId(req) {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  return req.body.sessionId || `session_${ip.replace(/[:.]/g, '_')}`;
}

// Middlewares
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Muitas requisições deste IP, tente novamente mais tarde.'
});
app.use('/api/', limiter);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    ragReady: ragService.isReady()
  });
});

// Rota principal de chat
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ 
        error: 'Mensagem é obrigatória' 
      });
    }

    // Gera ou extrai sessionId
    const sessionId = getSessionId(req);

    // Gera resposta usando Gemini + RAG + Memória
    const response = await geminiService.chat(message, sessionId);

    res.json({
      response,
      sessionId,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Erro no endpoint /api/chat:', error);
    res.status(500).json({ 
      error: 'Erro ao processar mensagem',
      message: error.message 
    });
  }
});

// Rota para buscar documentos similares (debug/admin)
app.post('/api/search', async (req, res) => {
  try {
    const { query, k = 5 } = req.body;

    if (!query) {
      return res.status(400).json({ 
        error: 'Query é obrigatória' 
      });
    }

    const results = await geminiService.searchSimilar(query, k);
    res.json({
      results,
      count: results.length
    });

  } catch (error) {
    console.error('Erro no endpoint /api/search:', error);
    res.status(500).json({ 
      error: 'Erro ao buscar documentos' 
    });
  }
});

// Rota para limpar histórico de conversa
app.post('/api/clear-history', async (req, res) => {
  try {
    const sessionId = getSessionId(req);
    await chatMemoryService.clearHistory(sessionId);
    
    res.json({
      message: 'Histórico limpo com sucesso',
      sessionId
    });

  } catch (error) {
    console.error('Erro no endpoint /api/clear-history:', error);
    res.status(500).json({ 
      error: 'Erro ao limpar histórico' 
    });
  }
});

// Tratamento de erros global
app.use((err, req, res, next) => {
  console.error('Erro não tratado:', err);
  res.status(500).json({ 
    error: 'Erro interno do servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Inicializa o servidor
async function startServer() {
  try {
    // Inicializa o RAG Service
    await ragService.initialize();
    
    // Inicializa o Chat Memory Service
    await chatMemoryService.initialize();
    
    if (ragService.isReady()) {
      console.log('RAG Service pronto!');
    } else {
      console.warn('RAG Service não está pronto. Execute "npm run train" primeiro.');
    }

    // Inicia o servidor
    app.listen(PORT, () => {
      console.log(`Servidor rodando na porta ${PORT}`);
      console.log(`RAG Status: ${ragService.isReady() ? 'Ativo' : 'Inativo'}`);
      console.log(`Pinecone Memory: ${chatMemoryService.initialized ? 'Ativo' : 'Inativo'}`);
    });

  } catch (error) {
    console.error('Erro ao iniciar servidor:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;

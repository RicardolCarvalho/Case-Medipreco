const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const geminiService = require('./services/geminiService');
const ragService = require('./services/ragService');

const app = express();
const PORT = process.env.PORT || 3001;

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

    // Gera resposta usando Gemini + RAG
    const response = await geminiService.chat(message);

    res.json({
      response,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro no endpoint /api/chat:', error);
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
    
    if (ragService.isReady()) {
      console.log('RAG Service pronto!');
    } else {
      console.warn('RAG Service não está pronto. Execute "npm run train" primeiro.');
    }

    // Inicia o servidor
    app.listen(PORT, () => {
      console.log(`Servidor rodando na porta ${PORT}`);
      console.log(`RAG Status: ${ragService.isReady() ? 'Ativo' : 'Inativo'}`);
    });

  } catch (error) {
    console.error('Erro ao iniciar servidor:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;

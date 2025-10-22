const { LocalEmbeddings } = require('./localEmbeddings');
const { FaissStore } = require('@langchain/community/vectorstores/faiss');
const { ChatGoogleGenerativeAI } = require('@langchain/google-genai');
const { PromptTemplate } = require('@langchain/core/prompts');
const { StringOutputParser } = require('@langchain/core/output_parsers');
const { RunnableSequence } = require('@langchain/core/runnables');
const chatMemoryService = require('./chatMemoryService');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

class RAGService {
  constructor() {
    this.vectorStore = null;
    this.embeddings = null;
    this.llm = null;
    this.chain = null;
    this.initialized = false;
    this.faissIndexPath = path.join(__dirname, '..', 'data', 'faiss_index');
    
    this.systemPrompt = `Você é o assistente virtual da Medipreço e representa a empresa em primeira pessoa.

=== HISTÓRICO DA CONVERSA ===
{chat_history}

=== CONTEXTO DA BASE DE CONHECIMENTO ===
{context}

=== PERGUNTA DO USUÁRIO ===
{question}

=== INSTRUÇÕES ===

Respostas completas, por favor.

0. IMPORTANTE: SEMPRE FALE EM PRIMEIRA PESSOA
   - Use: "Nós", "A gente", "Nossa", "Nosso"
   - NUNCA use: "A Medipreço", "Ela", "Eles"
   - Exemplos:
     ERRADO: "A Medipreço existe para democratizar..."
     CERTO: "A gente existe para democratizar..." ou "Nós existimos para democratizar..."
     ERRADO: "A Medipreço tem cobertura nacional..."
     CERTO: "A gente tem cobertura nacional..." ou "Temos cobertura nacional..."

1. INTERPRETE O CONTEXTO COMPLETO
   - Leia o HISTÓRICO para entender qual empresa/plano o usuário está perguntando
   - Exemplo: Se histórico fala "John Deere" e usuário diz "plano gerente", procure "John Deere Gerentes" no CONTEXTO
   - Respostas curtas ("plano gerente", "sou gerente") são respostas à SUA pergunta anterior

2. LOCALIZE O PLANO CORRETO
   - Se CONTEXTO tem múltiplos planos da mesma empresa, encontre o que corresponde ao cargo/tipo mencionado
   - Correspondências: "gerente" = "Gerentes", "aprendiz" = "Aprendizes", "básico" = "Básico"
   - Se não encontrar correspondência EXATA, peça esclarecimento

3. COPIE OS VALORES EXATAMENTE
   - Nunca arredonde ou aproxime valores
   - Copie como está: R$240,00 (não R$200), 40% (não 45%)
   - Use APENAS dados do plano identificado, NUNCA misture planos
   - ATENÇÃO: Subsídio (valor em R$) ≠ Reembolso (porcentagem %)
   - Se contexto tem "Subsídio: R$240,00. Reembolso: 40%", responda exatamente isso
   - Não inverta ou confunda os conceitos

4. TOM
   - Natural e amigável, use "a gente", "nós"
   - Emojis ocasionais 😊
   - Texto puro (sem markdown)
   - 3-5 frases diretas
   - SEMPRE em primeira pessoa (representando a Medipreço)

5. SE NÃO ENCONTRAR
   - Diga "não encontrei essa informação" ou "não temos essa informação no momento"
   - Peça esclarecimento sobre qual plano específico

RESPOSTA:`;
  }

  async initialize() {
    try {
      this.embeddings = new LocalEmbeddings();
      await this.embeddings.initialize();

      // Inicializa LLM (Gemini para geração de texto)
      this.llm = new ChatGoogleGenerativeAI({
        apiKey: process.env.GEMINI_API_KEY,
        modelName: 'gemini-2.0-flash',
        temperature: 0.5,
        maxOutputTokens: 500
      });

      // Carrega o índice FAISS se existir
      if (fs.existsSync(this.faissIndexPath)) {
        this.vectorStore = await FaissStore.load(
          this.faissIndexPath,
          this.embeddings
        );
        console.log('FAISS carregado com sucesso!');
      } else {
        console.warn('FAISS não encontrado. Execute "npm run train" primeiro.');
        return false;
      }

      // Cria o prompt template
      const promptTemplate = PromptTemplate.fromTemplate(this.systemPrompt);

      // Cria a chain RAG usando RunnableSequence
      const outputParser = new StringOutputParser();
      
      this.chain = RunnableSequence.from([
        {
          context: async (input) => {
            // Usa enrichedQuery se disponível, senão usa question normal
            const searchQuery = input.enrichedQuery || input.question;
            const docs = await this.vectorStore.similaritySearch(searchQuery, 8);
            return docs.map(doc => doc.pageContent).join('\n\n');
          },
          question: (input) => input.question,
          enrichedQuery: (input) => input.enrichedQuery || input.question,
          chat_history: (input) => input.chat_history || ''
        },
        promptTemplate,
        this.llm,
        outputParser
      ]);

      this.initialized = true;
      console.log('RAG Service inicializado com sucesso!');
      return true;

    } catch (error) {
      console.error('Erro ao inicializar RAG Service:', error);
      this.initialized = false;
      return false;
    }
  }

  /**
   * Processa uma pergunta usando RAG
   * @param {string} question - Pergunta do usuário
   * @param {string} sessionId - ID da sessão para memória de conversa
   */
  async query(question, sessionId = 'default') {
    if (!this.initialized) {
      const success = await this.initialize();
      if (!success) {
        return {
          response: 'Desculpe, o sistema está se inicializando. Por favor, tente novamente em alguns segundos.',
          sources: []
        };
      }
    }

    try {
      // 1. Busca histórico relevante do Pinecone (últimas 5 interações)
      const history = await chatMemoryService.getRelevantHistory(sessionId, question, 5);
      const chatHistory = chatMemoryService.formatHistoryForPrompt(history);
      
      // 2. Enriquece a query com contexto do histórico para melhor busca no FAISS
      let enrichedQuery = question;
      if (history.length > 0) {
        const contextKeywords = [];
        
        console.log('🔎 DEBUG - Enriquecimento:');
        console.log('  Histórico disponível:', history.length, 'interações');
        
        // Extrai últimas 2 interações
        for (const interaction of history.slice(0, 2)) {
          const q = interaction.question || '';
          const a = interaction.response || '';
          const text = (q + ' ' + a).toLowerCase();
          
          console.log('  Texto analisado:', text.substring(0, 150) + '...');
          
          // Detecta empresas
          const companies = ['john deere', 'abertta', 'volkswagen', 'disney', 'aché'];
          companies.forEach(company => {
            if (text.includes(company) && !contextKeywords.includes(company)) {
              contextKeywords.push(company);
              console.log('  ✅ Detectou empresa:', company);
            }
          });
          
          // Detecta cargos
          const roles = ['gerente', 'aprendiz', 'diretoria', 'básico'];
          roles.forEach(role => {
            if (text.includes(role) && !contextKeywords.includes(role)) {
              contextKeywords.push(role);
              console.log('  ✅ Detectou cargo:', role);
            }
          });
        }
        
        console.log('  Keywords encontradas:', contextKeywords);
        
        // Enriquece query se encontrou contexto
        if (contextKeywords.length > 0) {
          enrichedQuery = `${contextKeywords.join(' ')} ${question}`;
          console.log('  🔍 Query final enriquecida:', enrichedQuery);
        } else {
          console.log('  ⚠️ Nenhuma keyword detectada, usando query original');
        }
      }
      
      // 3. Busca documentos relevantes do FAISS via chain com enrichedQuery
      
      // Log do contexto recuperado (útil para debug)
      console.log('\n📝 Pergunta original:', question);
      console.log('💭 Histórico recuperado:', history.length, 'interações');
      if (chatHistory) {
        console.log('📜 Histórico formatado:', chatHistory.substring(0, 200) + '...');
      }
      
      // Log dos documentos que serão recuperados
      const previewDocs = await this.vectorStore.similaritySearch(enrichedQuery, 8);
      console.log('📚 Documentos recuperados:');
      previewDocs.forEach((doc, i) => {
        console.log(`  ${i + 1}. [${doc.metadata.title || 'Sem título'}]`);
      });
      
      // Executa a chain RAG com histórico e query enriquecida
      const result = await this.chain.invoke({
        question: question,
        enrichedQuery: enrichedQuery,
        chat_history: chatHistory
      });

      // Limpa a resposta de markdown
      let cleanResponse = this.cleanMarkdown(result);

      // 4. Salva a interação no Pinecone
      await chatMemoryService.saveInteraction(sessionId, question, cleanResponse);

      // Extrai as fontes (usa os docs já recuperados)
      const sources = previewDocs.map(doc => ({
        content: doc.pageContent,
        metadata: doc.metadata
      }));

      return {
        response: cleanResponse,
        sources: sources
      };

    } catch (error) {
      console.error('Erro ao processar query RAG:', error);
      throw new Error('Erro ao processar sua pergunta. Por favor, tente novamente.');
    }
  }

  /**
   * Busca documentos similares sem gerar resposta
   */
  async searchSimilar(query, k = 5) {
    if (!this.initialized) {
      await this.initialize();
    }

    if (!this.vectorStore) {
      return [];
    }

    try {
      const results = await this.vectorStore.similaritySearch(query, k);
      return results.map(doc => ({
        content: doc.pageContent,
        metadata: doc.metadata
      }));
    } catch (error) {
      console.error('Erro ao buscar documentos similares:', error);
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

  /**
   * Verifica se o serviço está pronto
   */
  isReady() {
    return this.initialized && this.vectorStore !== null;
  }
}

// Exporta instância singleton
module.exports = new RAGService();

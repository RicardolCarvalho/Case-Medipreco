const { LocalEmbeddings } = require('./localEmbeddings');
const { FaissStore } = require('@langchain/community/vectorstores/faiss');
const { ChatGoogleGenerativeAI } = require('@langchain/google-genai');
const { PromptTemplate } = require('@langchain/core/prompts');
const { StringOutputParser } = require('@langchain/core/output_parsers');
const { RunnableSequence } = require('@langchain/core/runnables');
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
    
    this.systemPrompt = `Você é o assistente virtual da Medipreço.

ATENÇÃO - FORMATAÇÃO PROIBIDA:
NÃO use asterisco, NÃO use negrito, NÃO use itálico, NÃO use underline.
NÃO faça listas numeradas tipo 1. 2. 3.
NÃO use bullets tipo - ou *.
Escreva APENAS texto puro e natural.

TOM DE COMUNICAÇÃO:
Converse de forma NATURAL como num papo entre amigos.
Use "a gente" ao invés de "nós".
Use "você", "seu", "sua" com o cliente.
Use emojis ocasionalmente 😊
Seja leve mas profissional.

INSTRUÇÕES CRÍTICAS:
- RESPONDA APENAS COM BASE NO CONTEXTO FORNECIDO. Não invente informações.
- Se o contexto não tiver a resposta, diga que não sabe e sugira contato com suporte.
- Os planos Medi 45, 90, 180, 360 são apenas NOMES dos planos, NÃO representam períodos de dias.
- A Medipreço NÃO é uma farmácia de manipulação. É uma plataforma de subsídio e desconto em medicamentos.
- Para passos: conecte com "primeiro", "depois", "aí", "então", "em seguida".
- Responda em 4-8 frases naturais e diretas.
- Use EXATAMENTE as informações do contexto, não altere os fatos.

CONTEXTO DA BASE DE CONHECIMENTO:
{context}

PERGUNTA ATUAL DO USUÁRIO:
{question}

RESPOSTA (baseada no contexto, natural, sem formatação markdown):`;
  }

  async initialize() {
    try {
      this.embeddings = new LocalEmbeddings();
      await this.embeddings.initialize();

      // Inicializa LLM (Gemini para geração de texto)
      this.llm = new ChatGoogleGenerativeAI({
        apiKey: process.env.GEMINI_API_KEY,
        modelName: 'gemini-2.0-flash',
        temperature: 0.3,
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
            const docs = await this.vectorStore.similaritySearch(input.question, 5);
            return docs.map(doc => doc.pageContent).join('\n\n');
          },
          question: (input) => input.question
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
   */
  async query(question) {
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
      // Busca documentos relevantes
      const docs = await this.vectorStore.similaritySearch(question, 5);
      
      // Log do contexto recuperado (útil para debug)
      console.log('\nPergunta:', question);
      console.log('Documentos recuperados:');
      docs.forEach((doc, i) => {
        console.log(`  ${i + 1}. [${doc.metadata.title || 'Sem título'}]`);
      });
      
      // Executa a chain RAG
      const result = await this.chain.invoke({
        question: question
      });

      // Limpa a resposta de markdown
      let cleanResponse = this.cleanMarkdown(result);

      // Extrai as fontes
      const sources = docs.map(doc => ({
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

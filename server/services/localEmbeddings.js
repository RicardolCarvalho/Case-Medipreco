const { Embeddings } = require('@langchain/core/embeddings');
const { pipeline } = require('@xenova/transformers');

class LocalEmbeddings extends Embeddings {
  constructor() {
    super({});
    this.model = null;
    this.modelName = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2';
  }
  /**
   * Inicializa o modelo (baixa na primeira vez, depois usa cache)
   */
  async initialize() {
    if (!this.model) {
      this.model = await pipeline('feature-extraction', this.modelName);
    }
    return this.model;
  }

  /**
   * Gera embedding para um único texto
   */
  async embedQuery(text) {
    await this.initialize();
    
    // Gera o embedding
    const output = await this.model(text, { pooling: 'mean', normalize: true });
    
    // Converte tensor para array
    const embedding = Array.from(output.data);
    return embedding;
  }

  /**
   * Gera embeddings para múltiplos documentos
   */
  async embedDocuments(documents) {
    await this.initialize();
    
    const embeddings = [];
    const total = documents.length;
    
    for (let i = 0; i < documents.length; i++) {
      const doc = documents[i];
        // Log de progresso a cada 10 documentos
      if (i % 10 === 0 || i === total - 1) {
        const progress = Math.round(((i + 1) / total) * 100);
        console.log(`Processando documento ${i + 1}/${total} (${progress}%)`);
      }
      
      const embedding = await this.embedQuery(doc);
      embeddings.push(embedding);
    }
    
    return embeddings;
  }
}

module.exports = { LocalEmbeddings };

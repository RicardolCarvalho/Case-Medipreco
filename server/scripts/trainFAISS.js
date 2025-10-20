const { LocalEmbeddings } = require('../services/localEmbeddings');
const { FaissStore } = require('@langchain/community/vectorstores/faiss');
const { Document } = require('@langchain/core/documents');
const { RecursiveCharacterTextSplitter } = require('@langchain/textsplitters');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

function parseTxtFile(filePath, category) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const sections = content.split(/\n## /).filter(Boolean);
  
  const documents = [];
  
  sections.forEach((section, index) => {
    const cleanSection = section.replace(/^# .+\n\n/, '');
    
    const lines = cleanSection.split('\n');
    const title = lines[0].trim();
    
    // Encontra a linha de tags
    const tagsLine = lines.find(line => line.startsWith('Tags:'));
    const tags = tagsLine 
      ? tagsLine.replace('Tags:', '').trim().split(',').map(t => t.trim())
      : [];
    
    // O conteúdo é tudo entre o título e a linha de tags
    const contentLines = [];
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].startsWith('Tags:')) break;
      contentLines.push(lines[i]);
    }
    const contentText = contentLines.join('\n').trim();
    
    if (title && contentText) {
      documents.push(
        new Document({
          pageContent: `${title}\n\n${contentText}`,
          metadata: {
            title: title,
            category: category,
            tags: tags,
            source: path.basename(filePath),
            id: `${category}-${index}`
          }
        })
      );
    }
  });
  return documents;
}

/**
 * Treina o índice FAISS
 */
async function trainFAISS() {
  try {
    const embeddings = new LocalEmbeddings();
    // Pré-carrega o modelo
    await embeddings.initialize();

    // Caminhos dos arquivos
    const dataDir = path.join(__dirname, '..', 'data');
    const faqCompletoPath = path.join(dataDir, 'faq-completo-medipreco.txt');
    const internoPath = path.join(dataDir, 'conhecimento-interno.txt');

    // Verifica se os arquivos existem
    if (!fs.existsSync(faqCompletoPath)) {
      throw new Error(`Arquivo não encontrado: ${faqCompletoPath}`);
    }
    if (!fs.existsSync(internoPath)) {
      throw new Error(`Arquivo não encontrado: ${internoPath}`);
    }

    const faqCompletoDocs = parseTxtFile(faqCompletoPath, 'faq-completo');
    const internoDocs = parseTxtFile(internoPath, 'conhecimento-interno');
    
    const allDocs = [...faqCompletoDocs, ...internoDocs];

    // Divide documentos em chunks menores se necessário
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200
    });
    
    const splitDocs = await textSplitter.splitDocuments(allDocs);

    // Cria o vector store FAISS
    const vectorStore = await FaissStore.fromDocuments(splitDocs, embeddings);
    
    // Salva o índice FAISS
    const faissIndexPath = path.join(dataDir, 'faiss_index');
    
    // Cria o diretório se não existir
    if (!fs.existsSync(faissIndexPath)) {
      fs.mkdirSync(faissIndexPath, { recursive: true });
    }
    
    await vectorStore.save(faissIndexPath);
    console.log('TREINAMENTO CONCLUÍDO COM SUCESSO!');
  } catch (error) {
    console.error('ERRO NO TREINAMENTO');
  }
}

// Executa o treinamento
if (require.main === module) {
  trainFAISS();
}

module.exports = { trainFAISS, parseTxtFile };

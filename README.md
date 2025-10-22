# Medipreço Chatbot

Chatbot inteligente para atendimento da Medipreço usando **React** + **Gemini AI** + **LangChain** + **FAISS** + **Pinecone**.

## Como usar

```bash
# 1. Clone o repositório
git clone https://github.com/ricardolcarvalho/Case-Medipreco.git

cd Case-Medipreco
# 2. Instalar todas as dependências
npm run setup

# 3. Configurar variáveis de ambiente
cp server/env.example server/.env
# Edite server/.env e adicione:
# - GEMINI_API_KEY (obrigatório)
# - PINECONE_API_KEY (obrigatório)
# - PINECONE_INDEX (obrigatório)

# 4. Treinar índice FAISS
npm run train

# 5. Rodar aplicação (backend + frontend)
cd ..
# Agora no diretório raiz do projeto, rode:
npm run dev
```

#### Ou, se preferir, rode separadamente:
```bash
# Caso queira rodar apenas o backend:
cd server
npm run dev

# Caso queira rodar apenas o frontend:
# Volte para a raiz do projeto
npm run client
```

**Acesse**: http://localhost:3000

## Pré-requisitos

- **Node.js 18+** instalado
- **Chave API do Google Gemini** (geração de texto)
- **Conta Pinecone** (memória de conversa)
- Portas 3000 (frontend) e 3001 (backend) disponíveis

## Configuração de APIs

### 1. Google Gemini API

1. Acesse: https://aistudio.google.com/apikey
2. Faça login com conta Google
3. Clique em "Create API Key"
4. Copie a chave gerada
5. Cole no arquivo `server/.env`:
   ```
   GEMINI_API_KEY=sua_chave_aqui
   ```

### 2. Pinecone

1. Acesse: https://www.pinecone.io/
2. Crie uma conta gratuita (Starter Plan)
3. No dashboard, clique em **"Create Index"**:
   - **Index Name**: `medipreco-chat-memory`
   - **Dimensions**: `384`
   - **Metric**: `cosine`
   - **Region**: `us-east-1` (ou mais próxima)
4. Vá em **"API Keys"** e copie sua chave
5. Cole no arquivo `server/.env`:
   ```env
   PINECONE_API_KEY=pcsk_...
   PINECONE_INDEX=medipreco-chat-memory
   ```

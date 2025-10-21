# Medipreço Chatbot

Chatbot com IA para atendimento da Medipreço usando React + Gemini AI + LangChain + FAISS com embeddings locais.

## Como usar

```bash
# 1. Clone o repositório
git clone https://github.com/ricardolcarvalho/Case-Medipreco.git

cd Case-Medipreco
# 2. Instalar todas as dependências
npm run setup

# 3. Configurar variáveis de ambiente
# Copie server/env.example para server/.env e adicione sua GEMINI_API_KEY

# 4. Treinar o índice FAISS (necessário apenas na primeira vez)
npm run train

# 5. Rodar tudo (backend + frontend)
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

- Node.js 16+ instalado
- Chave da API do Gemini (apenas para geração de texto, embeddings são locais)
- Porta 3000 (frontend) e 3001 (backend) disponíveis

## Obter Chave do Gemini

1. Acesse: https://aistudio.google.com/apikey
2. Faça login com conta Google
3. Clique em "Create API Key"
4. Copie a chave gerada
5. Cole no arquivo `server/.env`:
   ```
   GEMINI_API_KEY=sua_chave_aqui
   ```

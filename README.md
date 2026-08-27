# ContraRAG

ContraRAG is a contradiction-aware RAG workspace. Instead of hiding disagreement behind a single top result, it retrieves relevant evidence, groups competing claims, and explains which source is best supported by relevance, recency, and authority.

Deployment URL: https://contra-rag.vercel.app/

## Features

- Upload and index PDF, DOC, DOCX, TXT, Markdown, CSV, and JSON documents
- Store source, team, author, publication date, and authority metadata
- Retrieve relevant evidence with Gemini embeddings
- Use Gemini structured output to cluster claims, flag conflicts, and produce a grounded recommendation
- Browse indexed documents separately from the source-upload flow
- Local fallback mode when no Gemini API key is configured

## Run locally

1. Install dependencies:

   ```powershell
   npm.cmd install
   ```

2. Create a local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Add your Gemini API key to `.env`:

   ```env
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-3.6-flash
   ```

4. Start the frontend and API server:

   ```powershell
   npm.cmd run dev
   ```

Open `http://localhost:5173`.

## Production build

```powershell
npm.cmd run build
npm.cmd run start
```

The production server runs on `http://localhost:8787` by default. Set `PORT` in `.env` to use another port.



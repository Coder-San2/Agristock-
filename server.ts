import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000;
const MODEL_NAME = 'gemini-helium';

const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

const safeStringify = (value: unknown, maxLen = 12000): string => {
  try {
    const serialized = JSON.stringify(value ?? null);
    if (serialized.length <= maxLen) return serialized;
    return `${serialized.slice(0, maxLen)}... [truncated]`;
  } catch {
    return 'null';
  }
};

const formatAiError = (error: unknown): { status: number; message: string } => {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'API key is invalid or unauthorized. Please check Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message: 'AI usage quota reached. Please try again later or check your API plan in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: raw || 'Failed to generate AI analysis.',
  };
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai/customer-analysis', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const { customerData, salesHistory } = req.body ?? {};
    if (!customerData || typeof customerData !== 'object') {
      res.status(400).json({ error: 'Valid customer data is required.' });
      return;
    }

    try {
      const safeCustomer = safeStringify(customerData, 4000);
      const safeHistory = safeStringify(Array.isArray(salesHistory) ? salesHistory.slice(0, 50) : [], 12000);

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are a concise retail analytics advisor for an agricultural supply shop. Format responses cleanly with short headings and bullet points in Markdown. Never invent numbers that are not present in the provided data.',
        input: `Analyze this customer's data and purchase history.
Customer: ${safeCustomer}
Purchase History: ${safeHistory}

Provide:
1. Buying patterns and top products
2. Loyalty level assessment
3. Suggested personalized discount or retention action`,
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'The AI model returned an empty response.' });
        return;
      }

      res.json({ text });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/stock-trends', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const { inventory, salesData } = req.body ?? {};
    if (!Array.isArray(inventory) || !Array.isArray(salesData)) {
      res.status(400).json({ error: 'Inventory and sales arrays are required.' });
      return;
    }

    try {
      const safeInventory = safeStringify(inventory.slice(0, 100), 10000);
      const safeSales = safeStringify(salesData.slice(0, 100), 12000);

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are a concise inventory advisor for an agricultural supply shop. Format responses cleanly with short headings and bullet points in Markdown. Never invent products or numbers not in the provided data.',
        input: `Analyze these agricultural product inventory levels and sales records.
Inventory: ${safeInventory}
Sales Data: ${safeSales}

Identify:
1. Products likely to run out soon based on stock and sales trends
2. Restocking priorities for upcoming demand
3. Slow-moving stock or expiry risks if expiry dates are present`,
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'The AI model returned an empty response.' });
        return;
      }

      res.json({ text });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

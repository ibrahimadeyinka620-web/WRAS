import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { askSavedRecord, structureSpokenNote } from './src/server/gemini.ts';
import type { Patient } from './src/types/patient.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json());

  // API Route: AI Note Structuring
  app.post('/api/ai/structure-note', async (req, res) => {
    try {
      const { patient, spokenText } = req.body as {
        patient?: Patient;
        spokenText?: string;
      };

      if (!patient || !spokenText) {
        res.status(400).json({
          success: false,
          error: 'Missing required patient data or spoken text.',
        });
        return;
      }

      const structuredFields = await structureSpokenNote(patient, spokenText);
      res.json({ success: true, data: structuredFields });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to structure note with AI.';
      console.error('[API /api/ai/structure-note Error]:', message);
      res.status(500).json({ success: false, error: message });
    }
  });

  // API Route: Ask Saved Record Q&A
  app.post('/api/ai/ask-record', async (req, res) => {
    try {
      const { patient, question } = req.body as {
        patient?: Patient;
        question?: string;
      };

      if (!patient || !question) {
        res.status(400).json({
          success: false,
          error: 'Missing required patient data or question.',
        });
        return;
      }

      const answer = await askSavedRecord(patient, question);
      res.json({ success: true, answer });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to query saved record.';
      console.error('[API /api/ai/ask-record Error]:', message);
      res.status(500).json({ success: false, error: message });
    }
  });

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WardNote server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});

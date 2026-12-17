import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  const PORT = Number(process.env.PORT) || 3000;

  // Gemini AI endpoint for grading essay/isian or analyzing exam results
  app.post('/api/ai-grade', async (req, res) => {
    try {
      const { studentAnswers, answerKey, questions } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Anda adalah asisten guru profesional dalam Kurikulum Merdeka di Indonesia. 
Tugas Anda adalah menilai jawaban isian dan esai siswa berdasarkan Kunci Jawaban dan Rubrik Penilaian.
Berikut adalah data soal dan kunci jawaban:
${JSON.stringify(questions, null, 2)}

Berikut adalah jawaban siswa yang perlu dievaluasi:
${JSON.stringify(studentAnswers, null, 2)}

Berikan penilaian objektif (skor penuh untuk jawaban benar/mendekati, skor sebagian atau 0 untuk salah).
Kembalikan HANYA format JSON valid dengan struktur berikut:
{
  "gradedResults": [
    {
      "questionId": "string",
      "score": number,
      "maxScore": number,
      "isCorrect": boolean,
      "feedback": "string"
    }
  ],
  "aiSummary": "string ringkasan evaluasi jawaban siswa ini"
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      const text = response.text || '';
      // Clean up markdown code blocks if any
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return res.json(parsed);
      } else {
        return res.status(500).json({ error: 'Failed to parse AI response', raw: text });
      }
    } catch (err: any) {
      console.error('AI Grading Error:', err);
      res.status(500).json({ error: err.message || 'Internal server error during AI grading' });
    }
  });

  // AI Class Analysis endpoint
  app.post('/api/ai-analyze', async (req, res) => {
    try {
      const { examData, students, scores } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Anda adalah ahli kurikulum dan asesmen pendidikan Indonesia (Kurikulum Merdeka). 
Analisis hasil ujian kelas berikut dan berikan rekomendasi tindak lanjut (Remedial & Pengayaan) serta analisis ketercapaian Tujuan Pembelajaran (TP).

Data Ujian:
- Mata Pelajaran: ${examData.subject}
- Kelas: ${examData.className}
- Jenis Asesmen: ${examData.assessmentType}
- Jumlah Siswa: ${students.length}
- Ringkasan Nilai: ${JSON.stringify(scores, null, 2)}

Berikan laporan analisis dalam format JSON dengan struktur:
{
  "classMasterySummary": "string",
  "tpAnalysis": [
    {
      "tpCode": "string",
      "description": "string",
      "masteryPercentage": number,
      "status": "Tuntas / Belum Tuntas"
    }
  ],
  "remedialRecommendations": ["string"],
  "enrichmentRecommendations": ["string"]
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      const text = response.text || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return res.json(parsed);
      } else {
        return res.json({ classMasterySummary: text, tpAnalysis: [], remedialRecommendations: [], enrichmentRecommendations: [] });
      }
    } catch (err: any) {
      console.error('AI Analysis Error:', err);
      res.status(500).json({ error: err.message || 'Internal server error during AI analysis' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

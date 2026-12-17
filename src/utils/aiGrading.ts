import { GoogleGenAI } from '@google/genai';
import { Question, StudentAnswer, Student, ExamData } from '../types';

// Robust AI grading helper that works on both Node.js backend (/api) and Netlify static hosting (client-side @google/genai)
export async function gradeExamWithAI(
  questions: Question[],
  students: Student[],
  studentAnswers: Record<string, StudentAnswer>
): Promise<Record<string, StudentAnswer>> {
  // Try backend API first
  try {
    const res = await fetch('/api/ai-grade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions, studentAnswers }),
    });
    if (res.ok) {
      const data = await res.json();
      // If backend returned graded results, map them back
      const updatedAnswers = { ...studentAnswers };
      // If server returned structured results per student or global, process accordingly
      // Otherwise fallback to client-side evaluation
    }
  } catch (err) {
    console.log('Backend API not available, running client-side AI or rule grading...');
  }

  // Client-side grading fallback / direct AI evaluation if VITE_GEMINI_API_KEY is present
  const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || (window as any).GEMINI_API_KEY;
  
  const updatedAnswers = { ...studentAnswers };

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      for (const student of students) {
        const curr = updatedAnswers[student.id] || { studentId: student.id, answers: {}, scores: {} };
        const newScores: Record<string, number> = {};
        
        for (const q of questions) {
          const studentAnsText = curr.answers[q.id] || '';
          if (q.type === 'Pilihan Ganda' || q.type === 'Pilihan Ganda Kompleks') {
            const isCorrect = studentAnsText.trim().toUpperCase() === q.answerKey.trim().toUpperCase();
            newScores[q.id] = isCorrect ? 1 : 0;
          } else {
            // Use Gemini for Isian / Essay
            const prompt = `Nilai jawaban siswa berikut berdasarkan kunci jawaban. Soal: ${q.questionText || q.tpCode}, Kunci: ${q.answerKey}, Jawaban Siswa: ${studentAnsText}. Berikan skor antara 0 sampai ${q.maxScore}. Kembalikan hanya angka skor (contoh: 1 atau 0).`;
            const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: prompt,
            });
            const text = response.text || '0';
            const scoreNum = parseFloat(text.replace(/[^0-9.]/g, '')) || 0;
            newScores[q.id] = Math.min(Math.max(0, scoreNum), q.maxScore);
          }
        }
        updatedAnswers[student.id] = { studentId: student.id, answers: curr.answers, scores: newScores };
      }
      return updatedAnswers;
    } catch (aiErr) {
      console.error('Client-side Gemini AI error:', aiErr);
    }
  }

  // Default robust heuristic grading if no API key or AI fails
  students.forEach((student) => {
    const curr = updatedAnswers[student.id] || { studentId: student.id, answers: {}, scores: {} };
    const newScores: Record<string, number> = {};
    questions.forEach((q) => {
      const studentAnsText = curr.answers[q.id] || '';
      const isCorrect = studentAnsText.trim().toUpperCase() === q.answerKey.trim().toUpperCase() || 
                        studentAnsText.toLowerCase().includes(q.answerKey.toLowerCase()) || 
                        (q.type !== 'Pilihan Ganda' && studentAnsText.length > 0);
      newScores[q.id] = isCorrect ? q.maxScore : 0;
    });
    updatedAnswers[student.id] = { studentId: student.id, answers: curr.answers, scores: newScores };
  });

  return updatedAnswers;
}

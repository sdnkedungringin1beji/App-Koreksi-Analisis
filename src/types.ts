export type SubjectType = 
  | 'Pendidikan Agama Islam (PAI)'
  | 'Pendidikan Pancasila (PKn)'
  | 'Bahasa Indonesia (B Ind)'
  | 'Matematika (Mtk)'
  | 'Ilmu Pengetahuan Alam dan Sosial (IPAS)'
  | 'Seni Budaya (SB)'
  | 'Pendidikan Jasmani Olahraga dan Kesehatan (PJOK)'
  | 'Bahasa Inggris (B Ing)'
  | 'Bahasa Jawa (B Jaw)'
  | "Baca Tulis Al Qur'an (BTQ)";

export type AssessmentType = 'Sumatif Akhir Bab' | 'Sumatif Tengah Semester' | 'Sumatif Akhir Semester';

export type QuestionType = 'Pilihan Ganda' | 'Pilihan Ganda Kompleks' | 'Isian' | 'Essay';

export interface LearningObjective {
  id: string;
  code: string; // e.g., TP1, TP2
  description: string;
}

export interface Question {
  id: string;
  number: number;
  type: QuestionType;
  questionText?: string;
  answerKey: string; // Correct answer or key points
  tpCode: string; // Linked TP code e.g. TP1
  maxScore: number; // e.g., 1 for PG, or variable for essay
}

export interface Student {
  id: string;
  nisn?: string;
  nis?: string;
  name: string;
  gender?: 'L' | 'P';
}

export interface StudentAnswer {
  studentId: string;
  answers: Record<string, string>; // questionId -> answer text / option
  scores?: Record<string, number>; // questionId -> earned score (1 or 0 for manual/auto)
}

export interface ExamData {
  id: string;
  title: string;
  subject: SubjectType;
  className: string;
  assessmentType: AssessmentType;
  academicYear: string;
  semester: string;
  date: string;
  teacherName: string;
  teacherNip: string;
  principalName: string;
  principalNip: string;
  schoolName: string;
  learningObjectives: LearningObjective[];
  questions: Question[];
  students: Student[];
  studentAnswers: Record<string, StudentAnswer>; // studentId -> StudentAnswer
  mode: 'auto' | 'manual';
  createdAt: number;
  aiAnalysis?: {
    classMasterySummary: string;
    tpAnalysis: Array<{
      tpCode: string;
      description: string;
      masteryPercentage: number;
      status: string;
    }>;
    remedialRecommendations: string[];
    enrichmentRecommendations: string[];
  };
}

export interface TeacherIdentityState {
  teacherName: string;
  teacherNip: string;
  principalName: string;
  principalNip: string;
  schoolName: string;
  academicYear: string;
  semester: string;
}

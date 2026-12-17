import React, { useState } from 'react';
import { 
  Sparkles, ArrowLeft, ArrowRight, Upload, Download, Search, CheckCircle, 
  HelpCircle, Save, FileSpreadsheet, FileText, Award, BookOpen, ShieldCheck, Check, X 
} from 'lucide-react';
import { 
  ExamData, SubjectType, AssessmentType, QuestionType, Question, LearningObjective, 
  Student, StudentAnswer, TeacherIdentityState 
} from '../types';
import { downloadStudentTemplate, exportExamAnalysisExcel, exportExamAnalysisPDF, exportExamAnalysisWord } from '../utils/exportUtils';
import { gradeExamWithAI, analyzeExamWithAI } from '../utils/aiGrading';
import * as XLSX from 'xlsx';

interface AutoAnalysisWizardProps {
  identity: TeacherIdentityState;
  onSaveExam: (exam: ExamData) => void;
  onBack: () => void;
  initialExam?: ExamData | null;
}

const SUBJECT_LIST: SubjectType[] = [
  'Pendidikan Agama Islam (PAI)',
  'Pendidikan Pancasila (PKn)',
  'Bahasa Indonesia (B Ind)',
  'Matematika (Mtk)',
  'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
  'Seni Budaya (SB)',
  'Pendidikan Jasmani Olahraga dan Kesehatan (PJOK)',
  'Bahasa Inggris (B Ing)',
  'Bahasa Jawa (B Jaw)',
  "Baca Tulis Al Qur'an (BTQ)",
];

const ASSESSMENT_LIST: AssessmentType[] = [
  'Sumatif Akhir Bab',
  'Sumatif Tengah Semester',
  'Sumatif Akhir Semester',
];

const CLASS_LIST = ['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'];

export const AutoAnalysisWizard: React.FC<AutoAnalysisWizardProps> = ({
  identity,
  onSaveExam,
  onBack,
  initialExam,
}) => {
  const [step, setStep] = useState<number>(1);

  // Form State
  const [className, setClassName] = useState<string>(initialExam?.className || 'Kelas 4');
  const [subject, setSubject] = useState<SubjectType>(initialExam?.subject || ('Matematika' as SubjectType));
  const [assessmentType, setAssessmentType] = useState<AssessmentType>(initialExam?.assessmentType || 'Sumatif Akhir Bab');
  const [examTitle, setExamTitle] = useState<string>(initialExam?.title || 'Sumatif Bab 1 Bilangan Cacat');
  
  const [numQuestions, setNumQuestions] = useState<number>(initialExam?.questions.length || 10);
  const [questions, setQuestions] = useState<Question[]>(
    initialExam?.questions || Array.from({ length: 10 }, (_, i) => ({
      id: `q_${i + 1}`,
      number: i + 1,
      type: 'Pilihan Ganda',
      answerKey: 'A',
      tpCode: `TP${Math.floor(i / 3) + 1}`,
      maxScore: 1,
    }))
  );

  const [learningObjectives, setLearningObjectives] = useState<LearningObjective[]>(
    initialExam?.learningObjectives || [
      { id: 'tp1', code: 'TP1', description: 'Memahami konsep bilangan cacah sampai 10.000' },
      { id: 'tp2', code: 'TP2', description: 'Melakukan operasi hitung penjumlahan dan pengurangan' },
      { id: 'tp3', code: 'TP3', description: 'Menyelesaikan masalah kontekstual bilangan' },
    ]
  );

  const [students, setStudents] = useState<Student[]>(
    initialExam?.students || [
      { id: 's1', nisn: '0012345681', nis: '101', name: 'Ahmad Fauzi', gender: 'L' },
      { id: 's2', nisn: '0012345682', nis: '102', name: 'Siti Rahmawati', gender: 'P' },
      { id: 's3', nisn: '0012345683', nis: '103', name: 'Budi Santoso', gender: 'L' },
      { id: 's4', nisn: '0012345684', nis: '104', name: 'Dewi Lestari', gender: 'P' },
    ]
  );

  const [studentAnswers, setStudentAnswers] = useState<Record<string, StudentAnswer>>(
    initialExam?.studentAnswers || {}
  );

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAiGrading, setIsAiGrading] = useState<boolean>(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<any>(initialExam?.aiAnalysis || null);
  const [aiRecommendations, setAiRecommendations] = useState<any>(null);
  const [loadingAiRecs, setLoadingAiRecs] = useState<boolean>(false);

  React.useEffect(() => {
    if (step === 7 && !aiRecommendations) {
      const fetchRecs = async () => {
        setLoadingAiRecs(true);
        try {
          const tempExam: ExamData = {
            id: 'temp', title: examTitle, subject, className, assessmentType,
            academicYear: identity.academicYear, semester: identity.semester,
            date: new Date().toISOString(), teacherName: identity.teacherName,
            teacherNip: identity.teacherNip, principalName: identity.principalName,
            principalNip: identity.principalNip, schoolName: identity.schoolName,
            learningObjectives, questions, students, studentAnswers, mode: 'auto', createdAt: Date.now()
          };
          const res = await analyzeExamWithAI(tempExam);
          setAiRecommendations(res);
        } catch (e) {
          console.error(e);
        } finally {
          setLoadingAiRecs(false);
        }
      };
      fetchRecs();
    }
  }, [step]);

  // Handle number of questions change
  const handleNumQuestionsChange = (val: number) => {
    setNumQuestions(val);
    const newQ: Question[] = Array.from({ length: val }, (_, i) => {
      const existing = questions[i];
      return existing || {
        id: `q_${i + 1}`,
        number: i + 1,
        type: 'Pilihan Ganda',
        answerKey: 'A',
        tpCode: `TP${Math.floor(i / 3) + 1}`,
        maxScore: 1,
      };
    });
    setQuestions(newQ);
  };

  // Handle file upload for students
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json<any>(ws);

        const loadedStudents: Student[] = data.map((row, idx) => ({
          id: `uploaded_${idx}_${Date.now()}`,
          nisn: String(row['NISN'] || row['nisn'] || ''),
          nis: String(row['NIS'] || row['nis'] || ''),
          name: String(row['Nama Siswa'] || row['nama'] || row['Name'] || `Siswa ${idx + 1}`),
          gender: (row['L/P'] || row['gender'] || 'L') as 'L' | 'P',
        }));

        if (loadedStudents.length > 0) {
          setStudents(loadedStudents);
          alert(`Berhasil mengimpor ${loadedStudents.length} data siswa.`);
        }
      } catch (err) {
        console.error(err);
        alert('Gagal membaca file Excel. Pastikan format sesuai template.');
      }
    };
    reader.readAsBinaryString(file);
  };

  // Run AI Grading / Correction assistance
  const runAiGrading = async () => {
    setIsAiGrading(true);
    try {
      const graded = await gradeExamWithAI(questions, students, studentAnswers);
      setStudentAnswers(graded);
      alert('Koreksi otomatis berhasil dijalankan!');
    } catch (err) {
      console.error(err);
      alert('Gagal menjalankan koreksi AI.');
    } finally {
      setIsAiGrading(false);
    }
  };

  // Save exam
  const handleSave = () => {
    const examData: ExamData = {
      id: initialExam?.id || `exam_${Date.now()}`,
      title: examTitle,
      subject,
      className,
      assessmentType,
      academicYear: identity.academicYear,
      semester: identity.semester,
      date: new Date().toISOString(),
      teacherName: identity.teacherName,
      teacherNip: identity.teacherNip,
      principalName: identity.principalName,
      principalNip: identity.principalNip,
      schoolName: identity.schoolName,
      learningObjectives,
      questions,
      students,
      studentAnswers,
      mode: 'auto',
      createdAt: initialExam?.createdAt || Date.now(),
      aiAnalysis: aiAnalysisResult,
    };
    onSaveExam(examData);
    alert('Analisis otomatis berhasil disimpan ke database!');
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (s.nis && s.nis.includes(searchQuery))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Wizard Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center space-x-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-0.5 bg-indigo-50 text-indigo-700 rounded-full">Analisis Otomatis (AI)</span>
              <span className="text-xs text-slate-400">Langkah {step} dari 7</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              {step === 1 && '1. Pilih Kelas & Mata Pelajaran'}
              {step === 2 && '2. Jenis Asesmen & Tujuan Pembelajaran (TP)'}
              {step === 3 && '3. Atur Jumlah Soal & Kunci Jawaban'}
              {step === 4 && '4. Upload & Kelola Data Siswa'}
              {step === 5 && '5. Input & Koreksi Jawaban Siswa'}
              {step === 6 && '6. Tabel Analisis Hasil Ujian Otomatis'}
              {step === 7 && '7. Laporan Lengkap & Ekspor Dokumen'}
            </h2>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center space-x-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map((s) => (
            <button
              key={s}
              onClick={() => setStep(s)}
              className={`w-8 h-8 rounded-full text-xs font-semibold flex items-center justify-center transition-all ${
                step === s
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 scale-105'
                  : step > s
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              {step > s ? <Check className="w-4 h-4" /> : s}
            </button>
          ))}
        </div>
      </div>

      {/* Step 1: Class & Subject */}
      {step === 1 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Pilih Kelas</label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
              >
                {CLASS_LIST.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Pilih Mata Pelajaran (10 Mapel Kurikulum Merdeka)</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectType)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
              >
                {SUBJECT_LIST.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Judul Ujian / Topik Asesmen</label>
            <input
              type="text"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="Contoh: Sumatif Akhir Bab 1 Bilangan Cacat & Operasi Hitung"
              className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              onClick={() => setStep(2)}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-md shadow-indigo-200 transition-colors"
            >
              <span>Lanjut ke Jenis Asesmen & TP</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Assessment Type & Learning Objectives (TP) */}
      {step === 2 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Pilih Jenis Koreksi / Asesmen</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {ASSESSMENT_LIST.map((ast) => (
                <div
                  key={ast}
                  onClick={() => setAssessmentType(ast)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center space-x-3 ${
                    assessmentType === ast
                      ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 font-semibold shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${assessmentType === ast ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300'}`}>
                    {assessmentType === ast && <Check className="w-3 h-3" />}
                  </div>
                  <span className="text-sm">{ast}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Tujuan Pembelajaran (TP) Kurikulum Merdeka</h3>
                <p className="text-xs text-slate-500">Definisikan kode TP (misal: TP1, TP2) yang akan dihubungkan dengan butir soal.</p>
              </div>
              <button
                onClick={() => setLearningObjectives([...learningObjectives, { id: `tp_${Date.now()}`, code: `TP${learningObjectives.length + 1}`, description: '' }])}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold transition-colors"
              >
                + Tambah TP
              </button>
            </div>

            <div className="space-y-3">
              {learningObjectives.map((tp, idx) => (
                <div key={tp.id} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={tp.code}
                    onChange={(e) => {
                      const updated = [...learningObjectives];
                      updated[idx].code = e.target.value;
                      setLearningObjectives(updated);
                    }}
                    placeholder="Kode (TP1)"
                    className="w-28 px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={tp.description}
                    onChange={(e) => {
                      const updated = [...learningObjectives];
                      updated[idx].description = e.target.value;
                      setLearningObjectives(updated);
                    }}
                    placeholder="Deskripsi Tujuan Pembelajaran..."
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <button
                    onClick={() => setLearningObjectives(learningObjectives.filter(t => t.id !== tp.id))}
                    className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button onClick={() => setStep(1)} className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50">
              Sebelumnya
            </button>
            <button onClick={() => setStep(3)} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-200">
              Lanjut ke Jumlah & Kunci Soal
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Questions, Answer Key & TP assignment */}
      {step === 3 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Atur Jumlah Soal & Kunci Jawaban</h3>
              <p className="text-xs text-slate-500">Tentukan jenis soal, kunci jawaban yang benar, dan kaitkan dengan Kode TP.</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-700 uppercase">Jumlah Soal:</label>
              <select
                value={numQuestions}
                onChange={(e) => handleNumQuestionsChange(Number(e.target.value))}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold bg-white focus:ring-2 focus:ring-indigo-500"
              >
                {[5, 10, 15, 20, 25, 30, 35, 40, 50].map((n) => (
                  <option key={n} value={n}>{n} Butir Soal</option>
                ))}
              </select>
            </div>
          </div>

          <div className="max-h-[450px] overflow-y-auto space-y-3 pr-2">
            {questions.map((q, idx) => (
              <div key={q.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col md:flex-row items-start md:items-center gap-4">
                <div className="flex items-center gap-3 w-full md:w-auto">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {q.number}
                  </div>
                  <select
                    value={q.type}
                    onChange={(e) => {
                      const updated = [...questions];
                      updated[idx].type = e.target.value as QuestionType;
                      setQuestions(updated);
                    }}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium bg-white"
                  >
                    <option value="Pilihan Ganda">Pilihan Ganda</option>
                    <option value="Pilihan Ganda Kompleks">PG Kompleks</option>
                    <option value="Isian">Isian Singkat</option>
                    <option value="Essay">Uraian / Essay</option>
                  </select>
                </div>

                <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Kunci Jawaban / Kata Kunci</label>
                    <input
                      type="text"
                      value={q.answerKey}
                      onChange={(e) => {
                        const updated = [...questions];
                        updated[idx].answerKey = e.target.value;
                        setQuestions(updated);
                      }}
                      placeholder="Contoh: A atau Kata Kunci..."
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Hubungkan ke Tujuan Pembelajaran (TP)</label>
                    <select
                      value={q.tpCode}
                      onChange={(e) => {
                        const updated = [...questions];
                        updated[idx].tpCode = e.target.value;
                        setQuestions(updated);
                      }}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-medium bg-white"
                    >
                      {learningObjectives.map((tp) => (
                        <option key={tp.id} value={tp.code}>{tp.code}: {tp.description.substring(0, 30)}...</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button onClick={() => setStep(2)} className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50">
              Sebelumnya
            </button>
            <button onClick={() => setStep(4)} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-200">
              Lanjut ke Data Siswa
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Student Data Upload */}
      {step === 4 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Data Siswa Kelas {className}</h3>
              <p className="text-xs text-slate-500">Upload daftar siswa dari file Excel template atau tambahkan secara manual.</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={downloadStudentTemplate}
                className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors border border-emerald-200"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Template Excel Siswa</span>
              </button>
              <label className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm shadow-indigo-200 transition-colors">
                <Upload className="w-4 h-4" />
                <span>Upload Data Siswa</span>
                <input type="file" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          {/* Student Search */}
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama siswa atau NIS..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          {/* Student List Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[350px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 text-slate-700 text-xs font-bold uppercase sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="p-3 w-16 text-center">No</th>
                  <th className="p-3">NISN / NIS</th>
                  <th className="p-3">Nama Siswa</th>
                  <th className="p-3 w-24 text-center">L/P</th>
                  <th className="p-3 w-20 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="p-3 text-center font-medium text-slate-500">{idx + 1}</td>
                    <td className="p-3 text-slate-600 font-mono text-xs">{s.nisn || s.nis || '-'}</td>
                    <td className="p-3 font-semibold text-slate-900">{s.name}</td>
                    <td className="p-3 text-center font-medium text-slate-600">{s.gender || 'L'}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => setStudents(students.filter(st => st.id !== s.id))}
                        className="text-slate-400 hover:text-red-600 p-1 rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button onClick={() => setStep(3)} className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50">
              Sebelumnya
            </button>
            <button onClick={() => setStep(5)} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-200">
              Lanjut ke Input & Koreksi Jawaban
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Input & AI Grading of Student Answers */}
      {step === 5 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Input & Koreksi Jawaban Siswa</h3>
              <p className="text-xs text-slate-500">Masukkan jawaban siswa per butir soal atau gunakan AI Koreksi Otomatis.</p>
            </div>
            <button
              onClick={runAiGrading}
              disabled={isAiGrading}
              className="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-indigo-200 transition-all disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isAiGrading ? 'Menilai dengan AI...' : 'Jalankan AI Koreksi Otomatis'}</span>
            </button>
          </div>

          {/* Student Answer Input Matrix */}
          <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-[450px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 text-slate-700 font-bold uppercase sticky top-0 border-b border-slate-200 z-10">
                <tr>
                  <th className="p-3 w-12 text-center">No</th>
                  <th className="p-3 min-w-[180px]">Nama Siswa</th>
                  {questions.map((q) => (
                    <th key={q.id} className="p-2 text-center min-w-[70px]">
                      <div>S{q.number}</div>
                      <div className="text-[9px] text-indigo-600 font-normal">{q.tpCode}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student, sIdx) => {
                  const sAns = studentAnswers[student.id] || { studentId: student.id, answers: {}, scores: {} };
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/80">
                      <td className="p-3 text-center font-medium text-slate-500">{sIdx + 1}</td>
                      <td className="p-3 font-semibold text-slate-900 truncate max-w-[200px]">{student.name}</td>
                      {questions.map((q) => {
                        const val = sAns.answers[q.id] || '';
                        const sc = sAns.scores?.[q.id] ?? 0;
                        return (
                          <td key={q.id} className="p-2 text-center">
                            <input
                              type="text"
                              value={val}
                              onChange={(e) => {
                                const text = e.target.value;
                                const updatedAns = { ...studentAnswers };
                                const curr = updatedAns[student.id] || { studentId: student.id, answers: {}, scores: {} };
                                curr.answers[q.id] = text;
                                // Auto check correct/incorrect for PG
                                const isCorrect = text.trim().toUpperCase() === q.answerKey.trim().toUpperCase();
                                curr.scores = curr.scores || {};
                                curr.scores[q.id] = isCorrect ? 1 : 0;
                                updatedAns[student.id] = curr;
                                setStudentAnswers(updatedAns);
                              }}
                              placeholder={q.answerKey}
                              className={`w-12 h-9 text-center border rounded-lg font-semibold text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none ${
                                sc > 0 ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : val ? 'bg-red-50 border-red-300 text-red-800' : 'border-slate-300 bg-white'
                              }`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button onClick={() => setStep(4)} className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50">
              Sebelumnya
            </button>
            <button onClick={() => setStep(6)} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-200">
              Lanjut ke Analisis Otomatis
            </button>
          </div>
        </div>
      )}

      {/* Step 6: Automated Analysis Table (Strictly adhering to user format requirement) */}
      {step === 6 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Format Analisis Hasil Ujian Kurikulum Merdeka</h3>
              <p className="text-xs text-slate-500">No | Nama Siswa | No Soal & Kode TP (Skor 1/0) | Jumlah Benar | Rerata & Prosentase</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleSave}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm shadow-emerald-200 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Ujian</span>
              </button>
              <button
                onClick={() => setStep(7)}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-indigo-200 transition-colors"
              >
                <span>Lanjut ke Laporan & Ekspor</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Analysis Table */}
          <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-[500px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-900 text-white font-bold uppercase sticky top-0 z-15">
                <tr>
                  <th className="p-3 w-12 text-center border-r border-slate-700">No</th>
                  <th className="p-3 min-w-[180px] border-r border-slate-700">Nama Siswa</th>
                  {questions.map((q) => (
                    <th key={q.id} className="p-2 text-center border-r border-slate-700 min-w-[60px]">
                      <div>S{q.number}</div>
                      <div className="text-[9px] text-indigo-300 font-normal">{q.tpCode}</div>
                    </th>
                  ))}
                  <th className="p-3 text-center bg-indigo-900">Jml Benar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                {students.map((student, sIdx) => {
                  const sAns = studentAnswers[student.id] || { scores: {} };
                  let correctCount = 0;
                  const qCells = questions.map((q) => {
                    const sc = sAns.scores?.[q.id] ?? 0;
                    if (sc > 0) correctCount++;
                    return (
                      <td key={q.id} className={`p-2 text-center border-r border-slate-200 ${sc > 0 ? 'bg-emerald-50 text-emerald-700 font-bold' : 'bg-red-50/50 text-red-600'}`}>
                        {sc > 0 ? '1' : '0'}
                      </td>
                    );
                  });

                  return (
                    <tr key={student.id} className="hover:bg-slate-50">
                      <td className="p-3 text-center font-bold text-slate-600 border-r border-slate-200">{sIdx + 1}</td>
                      <td className="p-3 font-semibold text-slate-900 border-r border-slate-200">{student.name}</td>
                      {qCells}
                      <td className="p-3 text-center font-bold text-indigo-600 bg-indigo-50/50">{correctCount}</td>
                    </tr>
                  );
                })}
              </tbody>

              {/* Summary Rows Requirement */}
              <tfoot className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                {/* Jumlah Benar */}
                <tr>
                  <td className="p-2 text-center border-r border-slate-200" colSpan={2}>JUMLAH BENAR</td>
                  {questions.map((q) => {
                    let totalB = 0;
                    students.forEach((s) => {
                      if ((studentAnswers[s.id]?.scores?.[q.id] || 0) > 0) totalB++;
                    });
                    return <td key={q.id} className="p-2 text-center border-r border-slate-200 text-indigo-700">{totalB}</td>;
                  })}
                  <td className="p-2 text-center text-indigo-700">
                    {questions.reduce((acc, q) => {
                      let sum = 0;
                      students.forEach((s) => { if ((studentAnswers[s.id]?.scores?.[q.id] || 0) > 0) sum++; });
                      return acc + sum;
                    }, 0)}
                  </td>
                </tr>

                {/* Jumlah Salah */}
                <tr>
                  <td className="p-2 text-center border-r border-slate-200" colSpan={2}>JUMLAH SALAH</td>
                  {questions.map((q) => {
                    let totalS = 0;
                    students.forEach((s) => {
                      if ((studentAnswers[s.id]?.scores?.[q.id] ?? 0) <= 0) totalS++;
                    });
                    return <td key={q.id} className="p-2 text-center border-r border-slate-200 text-red-600">{totalS}</td>;
                  })}
                  <td className="p-2 text-center text-red-600">
                    {questions.reduce((acc, q) => {
                      let sum = 0;
                      students.forEach((s) => { if ((studentAnswers[s.id]?.scores?.[q.id] ?? 0) <= 0) sum++; });
                      return acc + sum;
                    }, 0)}
                  </td>
                </tr>

                {/* Rerata */}
                <tr>
                  <td className="p-2 text-center border-r border-slate-200" colSpan={2}>RERATA SKOR SISWA</td>
                  {questions.map((q) => {
                    let totalB = 0;
                    students.forEach((s) => { if ((studentAnswers[s.id]?.scores?.[q.id] || 0) > 0) totalB++; });
                    const avg = students.length > 0 ? (totalB / students.length).toFixed(1) : '0';
                    return <td key={q.id} className="p-2 text-center border-r border-slate-200 text-slate-700">{avg}</td>;
                  })}
                  <td className="p-2 text-center text-slate-700">
                    {(students.reduce((acc, s) => {
                      let c = 0;
                      questions.forEach((q) => { if ((studentAnswers[s.id]?.scores?.[q.id] || 0) > 0) c++; });
                      return acc + c;
                    }, 0) / (students.length || 1)).toFixed(1)}
                  </td>
                </tr>

                {/* Prosentase Benar */}
                <tr>
                  <td className="p-2 text-center border-r border-slate-200" colSpan={2}>PROSENTASE BENAR (%)</td>
                  {questions.map((q) => {
                    let totalB = 0;
                    students.forEach((s) => { if ((studentAnswers[s.id]?.scores?.[q.id] || 0) > 0) totalB++; });
                    const pct = students.length > 0 ? Math.round((totalB / students.length) * 100) : 0;
                    return <td key={q.id} className="p-2 text-center border-r border-slate-200 text-emerald-700">{pct}%</td>;
                  })}
                  <td className="p-2 text-center text-emerald-700">
                    {Math.round((questions.reduce((acc, q) => {
                      let sum = 0;
                      students.forEach((s) => { if ((studentAnswers[s.id]?.scores?.[q.id] || 0) > 0) sum++; });
                      return acc + sum;
                    }, 0) / ((students.length || 1) * (questions.length || 1))) * 100)}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Step 7: Reports & Document Exports */}
      {step === 7 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Laporan Analisis & Pengesahan Ujian Siap Unduh</h3>
            <p className="text-sm text-slate-600">
              Dokumen telah dilengkapi dengan identitas Sekolah, Guru Pengampu, Kepala Sekolah, serta blok tanda tangan pengesahan resmi.
            </p>
          </div>

          {/* AI Assistant Recommendations Panel */}
          <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-violet-900 rounded-2xl p-6 text-white shadow-xl space-y-4 my-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-300" />
                <h4 className="font-bold text-base">AI Assistant: Rekomendasi Perbaikan Pembelajaran</h4>
              </div>
              <button
                onClick={async () => {
                  setLoadingAiRecs(true);
                  const tempExam: ExamData = {
                    id: 'temp', title: examTitle, subject, className, assessmentType,
                    academicYear: identity.academicYear, semester: identity.semester,
                    date: new Date().toISOString(), teacherName: identity.teacherName,
                    teacherNip: identity.teacherNip, principalName: identity.principalName,
                    principalNip: identity.principalNip, schoolName: identity.schoolName,
                    learningObjectives, questions, students, studentAnswers, mode: 'auto', createdAt: Date.now()
                  };
                  const res = await analyzeExamWithAI(tempExam);
                  setAiRecommendations(res);
                  setLoadingAiRecs(false);
                }}
                disabled={loadingAiRecs}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/25 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/20"
              >
                <Sparkles className={`w-3.5 h-3.5 ${loadingAiRecs ? 'animate-spin' : ''}`} />
                <span>Analisis Ulang</span>
              </button>
            </div>

            {loadingAiRecs ? (
              <div className="py-6 text-center text-indigo-200 text-xs animate-pulse">
                AI sedang merumuskan rekomendasi perbaikan pembelajaran...
              </div>
            ) : aiRecommendations ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-white/10 p-4 rounded-xl border border-white/10 space-y-1.5">
                  <div className="font-bold text-indigo-300 uppercase">Penguasaan Kelas</div>
                  <p className="text-indigo-100 leading-relaxed">{aiRecommendations.classMasterySummary}</p>
                </div>
                <div className="bg-white/10 p-4 rounded-xl border border-white/10 space-y-1.5">
                  <div className="font-bold text-amber-300 uppercase">Tindak Lanjut Remedial</div>
                  <ul className="list-disc list-inside space-y-1 text-indigo-100">
                    {(aiRecommendations.remedialRecommendations || []).map((r: string, idx: number) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-white/10 p-4 rounded-xl border border-white/10 space-y-1.5">
                  <div className="font-bold text-emerald-300 uppercase">Pengayaan & Tips Guru</div>
                  <ul className="list-disc list-inside space-y-1 text-indigo-100">
                    {(aiRecommendations.enrichmentRecommendations || []).map((r: string, idx: number) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto pt-4">
            <button
              onClick={() => exportExamAnalysisExcel({
                id: 'temp', title: examTitle, subject, className, assessmentType,
                academicYear: identity.academicYear, semester: identity.semester,
                date: new Date().toISOString(), teacherName: identity.teacherName,
                teacherNip: identity.teacherNip, principalName: identity.principalName,
                principalNip: identity.principalNip, schoolName: identity.schoolName,
                learningObjectives, questions, students, studentAnswers, mode: 'auto', createdAt: Date.now()
              })}
              className="p-6 rounded-2xl border-2 border-emerald-200 hover:border-emerald-500 bg-emerald-50/50 hover:bg-emerald-50 transition-all text-center space-y-3 group"
            >
              <FileSpreadsheet className="w-10 h-10 text-emerald-600 mx-auto group-hover:scale-110 transition-transform" />
              <div className="font-bold text-slate-900">Unduh Format Excel (.xlsx)</div>
              <p className="text-xs text-slate-500">Format spreadsheet lengkap dengan rumus analisis rekapitulasi.</p>
            </button>

            <button
              onClick={() => exportExamAnalysisPDF({
                id: 'temp', title: examTitle, subject, className, assessmentType,
                academicYear: identity.academicYear, semester: identity.semester,
                date: new Date().toISOString(), teacherName: identity.teacherName,
                teacherNip: identity.teacherNip, principalName: identity.principalName,
                principalNip: identity.principalNip, schoolName: identity.schoolName,
                learningObjectives, questions, students, studentAnswers, mode: 'auto', createdAt: Date.now()
              })}
              className="p-6 rounded-2xl border-2 border-indigo-200 hover:border-indigo-500 bg-indigo-50/50 hover:bg-indigo-50 transition-all text-center space-y-3 group"
            >
              <FileText className="w-10 h-10 text-indigo-600 mx-auto group-hover:scale-110 transition-transform" />
              <div className="font-bold text-slate-900">Unduh Laporan PDF</div>
              <p className="text-xs text-slate-500">Laporan siap cetak dengan tanda tangan Kepala Sekolah & Guru.</p>
            </button>

            <button
              onClick={() => exportExamAnalysisWord({
                id: 'temp', title: examTitle, subject, className, assessmentType,
                academicYear: identity.academicYear, semester: identity.semester,
                date: new Date().toISOString(), teacherName: identity.teacherName,
                teacherNip: identity.teacherNip, principalName: identity.principalName,
                principalNip: identity.principalNip, schoolName: identity.schoolName,
                learningObjectives, questions, students, studentAnswers, mode: 'auto', createdAt: Date.now()
              })}
              className="p-6 rounded-2xl border-2 border-violet-200 hover:border-violet-500 bg-violet-50/50 hover:bg-violet-50 transition-all text-center space-y-3 group"
            >
              <Award className="w-10 h-10 text-violet-600 mx-auto group-hover:scale-110 transition-transform" />
              <div className="font-bold text-slate-900">Unduh Dokumen Word (.doc)</div>
              <p className="text-xs text-slate-500">Dapat diedit langsung menggunakan Microsoft Word.</p>
            </button>
          </div>

          <div className="flex justify-between pt-6 border-t border-slate-100">
            <button onClick={() => setStep(6)} className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50">
              Sebelumnya
            </button>
            <button onClick={onBack} className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-semibold shadow-md">
              Selesai & Kembali ke Menu Utama
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

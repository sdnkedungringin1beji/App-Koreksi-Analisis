import React, { useState } from 'react';
import { 
  Edit3, ArrowLeft, ArrowRight, Upload, Download, Search, Check, X, Save, FileSpreadsheet, FileText, Award 
} from 'lucide-react';
import { 
  ExamData, SubjectType, AssessmentType, Question, LearningObjective, Student, StudentAnswer, TeacherIdentityState 
} from '../types';
import { downloadStudentTemplate, exportExamAnalysisExcel, exportExamAnalysisPDF, exportExamAnalysisWord } from '../utils/exportUtils';
import * as XLSX from 'xlsx';

interface ManualAnalysisWizardProps {
  identity: TeacherIdentityState;
  onSaveExam: (exam: ExamData) => void;
  onBack: () => void;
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

export const ManualAnalysisWizard: React.FC<ManualAnalysisWizardProps> = ({
  identity,
  onSaveExam,
  onBack,
}) => {
  const [step, setStep] = useState<number>(1);

  // Form State
  const [className, setClassName] = useState<string>('Kelas 5');
  const [subject, setSubject] = useState<SubjectType>('Ilmu Pengetahuan Alam dan Sosial (IPAS)');
  const [assessmentType, setAssessmentType] = useState<AssessmentType>('Sumatif Tengah Semester');
  const [examTitle, setExamTitle] = useState<string>('Sumatif Tengah Semester IPAS');

  const [numQuestions, setNumQuestions] = useState<number>(10);
  const [questions, setQuestions] = useState<Question[]>(
    Array.from({ length: 10 }, (_, i) => ({
      id: `q_${i + 1}`,
      number: i + 1,
      type: 'Pilihan Ganda',
      answerKey: '1',
      tpCode: `TP${Math.floor(i / 3) + 1}`,
      maxScore: 1,
    }))
  );

  const [learningObjectives, setLearningObjectives] = useState<LearningObjective[]>([
    { id: 'tp1', code: 'TP1', description: 'Menganalisis ekosistem dan jaring-jaring makanan' },
    { id: 'tp2', code: 'TP2', description: 'Memahami magnet dan pemanfaatannya dalam kehidupan' },
  ]);

  const [students, setStudents] = useState<Student[]>([
    { id: 's1', nisn: '0012345691', nis: '201', name: 'Aisyah Putri', gender: 'P' },
    { id: 's2', nisn: '0012345692', nis: '202', name: 'Rizki Mahendra', gender: 'L' },
    { id: 's3', nisn: '0012345693', nis: '203', name: 'Salsabila Zahra', gender: 'P' },
  ]);

  const [studentAnswers, setStudentAnswers] = useState<Record<string, StudentAnswer>>({});
  const [searchQuery, setSearchQuery] = useState<string>('');

  const handleNumQuestionsChange = (val: number) => {
    setNumQuestions(val);
    const newQ: Question[] = Array.from({ length: val }, (_, i) => {
      const existing = questions[i];
      return existing || {
        id: `q_${i + 1}`,
        number: i + 1,
        type: 'Pilihan Ganda',
        answerKey: '1',
        tpCode: `TP${Math.floor(i / 3) + 1}`,
        maxScore: 1,
      };
    });
    setQuestions(newQ);
  };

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
        alert('Gagal membaca file Excel.');
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleSave = () => {
    const examData: ExamData = {
      id: `exam_manual_${Date.now()}`,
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
      mode: 'manual',
      createdAt: Date.now(),
    };
    onSaveExam(examData);
    alert('Analisis manual berhasil disimpan!');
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
              <span className="text-xs font-bold px-2.5 py-0.5 bg-violet-50 text-violet-700 rounded-full">Analisis Manual (1/0)</span>
              <span className="text-xs text-slate-400">Langkah {step} dari 5</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              {step === 1 && '1. Identitas Kelas, Mapel & Asesmen'}
              {step === 2 && '2. Jumlah Soal & Tujuan Pembelajaran'}
              {step === 3 && '3. Upload Data Siswa'}
              {step === 4 && '4. Input Matriks Skor (Benar = 1, Salah = 0)'}
              {step === 5 && '5. Laporan Lengkap & Ekspor Dokumen'}
            </h2>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center space-x-1.5">
          {[1, 2, 3, 4, 5].map((s) => (
            <button
              key={s}
              onClick={() => setStep(s)}
              className={`w-8 h-8 rounded-full text-xs font-semibold flex items-center justify-center transition-all ${
                step === s
                  ? 'bg-violet-600 text-white shadow-md shadow-violet-200 scale-105'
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

      {/* Step 1: Identity */}
      {step === 1 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Pilih Kelas</label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-violet-500 focus:outline-none bg-white"
              >
                {CLASS_LIST.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Pilih Mata Pelajaran</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectType)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-violet-500 focus:outline-none bg-white"
              >
                {SUBJECT_LIST.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Jenis Asesmen</label>
              <select
                value={assessmentType}
                onChange={(e) => setAssessmentType(e.target.value as AssessmentType)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-violet-500 focus:outline-none bg-white"
              >
                {ASSESSMENT_LIST.map((ast) => (
                  <option key={ast} value={ast}>{ast}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Judul Asesmen / Topik</label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              onClick={() => setStep(2)}
              className="px-6 py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-md shadow-violet-200 transition-colors"
            >
              <span>Lanjut ke Jumlah Soal & TP</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Questions & TPs */}
      {step === 2 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Jumlah Soal & Tujuan Pembelajaran</h3>
              <p className="text-xs text-slate-500">Tentukan jumlah butir soal dan kaitkan setiap soal dengan kode TP.</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-700 uppercase">Jumlah Soal:</label>
              <select
                value={numQuestions}
                onChange={(e) => handleNumQuestionsChange(Number(e.target.value))}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold bg-white focus:ring-2 focus:ring-violet-500"
              >
                {[5, 10, 15, 20, 25, 30].map((n) => (
                  <option key={n} value={n}>{n} Butir Soal</option>
                ))}
              </select>
            </div>
          </div>

          <div className="max-h-[400px] overflow-y-auto space-y-3 pr-2">
            {questions.map((q, idx) => (
              <div key={q.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-4">
                <div className="w-8 h-8 rounded-lg bg-violet-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {q.number}
                </div>
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Kode Tujuan Pembelajaran (TP)</label>
                    <input
                      type="text"
                      value={q.tpCode}
                      onChange={(e) => {
                        const updated = [...questions];
                        updated[idx].tpCode = e.target.value;
                        setQuestions(updated);
                      }}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white uppercase font-semibold"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button onClick={() => setStep(1)} className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50">
              Sebelumnya
            </button>
            <button onClick={() => setStep(3)} className="px-6 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-violet-200">
              Lanjut ke Data Siswa
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Student Upload */}
      {step === 3 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Data Siswa Kelas {className}</h3>
              <p className="text-xs text-slate-500">Upload daftar siswa dari file Excel template.</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={downloadStudentTemplate}
                className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors border border-emerald-200"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Template Excel Siswa</span>
              </button>
              <label className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm shadow-violet-200 transition-colors">
                <Upload className="w-4 h-4" />
                <span>Upload Data Siswa</span>
                <input type="file" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[350px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 text-slate-700 text-xs font-bold uppercase sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="p-3 w-16 text-center">No</th>
                  <th className="p-3">NISN / NIS</th>
                  <th className="p-3">Nama Siswa</th>
                  <th className="p-3 w-24 text-center">L/P</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="p-3 text-center font-medium text-slate-500">{idx + 1}</td>
                    <td className="p-3 text-slate-600 font-mono text-xs">{s.nisn || s.nis || '-'}</td>
                    <td className="p-3 font-semibold text-slate-900">{s.name}</td>
                    <td className="p-3 text-center font-medium text-slate-600">{s.gender || 'L'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button onClick={() => setStep(2)} className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50">
              Sebelumnya
            </button>
            <button onClick={() => setStep(4)} className="px-6 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-violet-200">
              Lanjut ke Input Matriks Skor (1/0)
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Matrix Input (1 or 0) */}
      {step === 4 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Input Skor Benar (1) atau Salah (0)</h3>
              <p className="text-xs text-slate-500">Klik atau ketik 1 untuk benar dan 0 untuk salah pada setiap butir soal.</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleSave}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm shadow-emerald-200 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Analisis</span>
              </button>
              <button
                onClick={() => setStep(5)}
                className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-violet-200 transition-colors"
              >
                <span>Lanjut ke Laporan & Ekspor</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Matrix Table */}
          <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-[500px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-900 text-white font-bold uppercase sticky top-0 z-15">
                <tr>
                  <th className="p-3 w-12 text-center border-r border-slate-700">No</th>
                  <th className="p-3 min-w-[180px] border-r border-slate-700">Nama Siswa</th>
                  {questions.map((q) => (
                    <th key={q.id} className="p-2 text-center border-r border-slate-700 min-w-[60px]">
                      <div>S{q.number}</div>
                      <div className="text-[9px] text-violet-300 font-normal">{q.tpCode}</div>
                    </th>
                  ))}
                  <th className="p-3 text-center bg-violet-900">Jml Benar</th>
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
                      <td key={q.id} className="p-2 text-center border-r border-slate-200">
                        <input
                          type="number"
                          min="0"
                          max="1"
                          value={sc}
                          onChange={(e) => {
                            const val = Number(e.target.value) > 0 ? 1 : 0;
                            const updated = { ...studentAnswers };
                            const curr = updated[student.id] || { studentId: student.id, answers: {}, scores: {} };
                            curr.scores = curr.scores || {};
                            curr.scores[q.id] = val;
                            updated[student.id] = curr;
                            setStudentAnswers(updated);
                          }}
                          className={`w-10 h-9 text-center border rounded-lg font-bold text-xs focus:ring-2 focus:ring-violet-500 focus:outline-none ${
                            sc > 0 ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-red-50 border-red-300 text-red-800'
                          }`}
                        />
                      </td>
                    );
                  });

                  return (
                    <tr key={student.id} className="hover:bg-slate-50">
                      <td className="p-3 text-center font-bold text-slate-600 border-r border-slate-200">{sIdx + 1}</td>
                      <td className="p-3 font-semibold text-slate-900 border-r border-slate-200">{student.name}</td>
                      {qCells}
                      <td className="p-3 text-center font-bold text-violet-600 bg-violet-50/50">{correctCount}</td>
                    </tr>
                  );
                })}
              </tbody>

              {/* Summary Rows */}
              <tfoot className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                <tr>
                  <td className="p-2 text-center border-r border-slate-200" colSpan={2}>JUMLAH BENAR</td>
                  {questions.map((q) => {
                    let totalB = 0;
                    students.forEach((s) => {
                      if ((studentAnswers[s.id]?.scores?.[q.id] || 0) > 0) totalB++;
                    });
                    return <td key={q.id} className="p-2 text-center border-r border-slate-200 text-violet-700">{totalB}</td>;
                  })}
                  <td className="p-2 text-center text-violet-700">
                    {questions.reduce((acc, q) => {
                      let sum = 0;
                      students.forEach((s) => { if ((studentAnswers[s.id]?.scores?.[q.id] || 0) > 0) sum++; });
                      return acc + sum;
                    }, 0)}
                  </td>
                </tr>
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
                <tr>
                  <td className="p-2 text-center border-r border-slate-200" colSpan={2}>RERATA SKOR</td>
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

      {/* Step 5: Export Reports */}
      {step === 5 && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="w-12 h-12 bg-violet-100 text-violet-600 rounded-2xl flex items-center justify-center mx-auto">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Laporan Analisis Manual Siap Unduh</h3>
            <p className="text-sm text-slate-600">
              Dokumen telah diformat sesuai standar Kurikulum Merdeka dengan lembar pengesahan kepala sekolah dan guru.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto pt-4">
            <button
              onClick={() => exportExamAnalysisExcel({
                id: 'temp', title: examTitle, subject, className, assessmentType,
                academicYear: identity.academicYear, semester: identity.semester,
                date: new Date().toISOString(), teacherName: identity.teacherName,
                teacherNip: identity.teacherNip, principalName: identity.principalName,
                principalNip: identity.principalNip, schoolName: identity.schoolName,
                learningObjectives, questions, students, studentAnswers, mode: 'manual', createdAt: Date.now()
              })}
              className="p-6 rounded-2xl border-2 border-emerald-200 hover:border-emerald-500 bg-emerald-50/50 hover:bg-emerald-50 transition-all text-center space-y-3 group"
            >
              <FileSpreadsheet className="w-10 h-10 text-emerald-600 mx-auto group-hover:scale-110 transition-transform" />
              <div className="font-bold text-slate-900">Unduh Format Excel (.xlsx)</div>
              <p className="text-xs text-slate-500">Spreadsheet analisis lengkap.</p>
            </button>

            <button
              onClick={() => exportExamAnalysisPDF({
                id: 'temp', title: examTitle, subject, className, assessmentType,
                academicYear: identity.academicYear, semester: identity.semester,
                date: new Date().toISOString(), teacherName: identity.teacherName,
                teacherNip: identity.teacherNip, principalName: identity.principalName,
                principalNip: identity.principalNip, schoolName: identity.schoolName,
                learningObjectives, questions, students, studentAnswers, mode: 'manual', createdAt: Date.now()
              })}
              className="p-6 rounded-2xl border-2 border-violet-200 hover:border-violet-500 bg-violet-50/50 hover:bg-violet-50 transition-all text-center space-y-3 group"
            >
              <FileText className="w-10 h-10 text-violet-600 mx-auto group-hover:scale-110 transition-transform" />
              <div className="font-bold text-slate-900">Unduh Laporan PDF</div>
              <p className="text-xs text-slate-500">Dokumen PDF siap cetak dengan tanda tangan.</p>
            </button>

            <button
              onClick={() => exportExamAnalysisWord({
                id: 'temp', title: examTitle, subject, className, assessmentType,
                academicYear: identity.academicYear, semester: identity.semester,
                date: new Date().toISOString(), teacherName: identity.teacherName,
                teacherNip: identity.teacherNip, principalName: identity.principalName,
                principalNip: identity.principalNip, schoolName: identity.schoolName,
                learningObjectives, questions, students, studentAnswers, mode: 'manual', createdAt: Date.now()
              })}
              className="p-6 rounded-2xl border-2 border-indigo-200 hover:border-indigo-500 bg-indigo-50/50 hover:bg-indigo-50 transition-all text-center space-y-3 group"
            >
              <Award className="w-10 h-10 text-indigo-600 mx-auto group-hover:scale-110 transition-transform" />
              <div className="font-bold text-slate-900">Unduh Dokumen Word (.doc)</div>
              <p className="text-xs text-slate-500">Dapat diedit dengan Microsoft Word.</p>
            </button>
          </div>

          <div className="flex justify-between pt-6 border-t border-slate-100">
            <button onClick={() => setStep(4)} className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50">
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

import React from 'react';
import { Sparkles, Edit3, FileText, CheckCircle2, Award, ArrowRight, BookOpen, Trash2, BarChart3, Users, School, UserCheck } from 'lucide-react';
import { ExamData, TeacherIdentityState } from '../types';
import { exportMasterXlsmWorkbook } from '../utils/exportUtils';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface DashboardProps {
  identity: TeacherIdentityState;
  savedExams: ExamData[];
  onStartAutoAnalysis: () => void;
  onStartManualAnalysis: () => void;
  onOpenIdentityModal: () => void;
  onSelectExam: (exam: ExamData) => void;
  onDeleteExam: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  identity,
  savedExams,
  onStartAutoAnalysis,
  onStartManualAnalysis,
  onOpenIdentityModal,
  onSelectExam,
  onDeleteExam,
}) => {
  // Calculate aggregate stats
  const totalExams = savedExams.length;
  const totalStudentsEvaluated = savedExams.reduce((acc, ex) => acc + (ex.students?.length || 0), 0);

  // Chart data for exam average scores
  const chartData = savedExams.map((ex) => {
    const students = ex.students || [];
    let totalScoreSum = 0;
    students.forEach((s) => {
      const sa = ex.studentAnswers[s.id] || { scores: {} };
      let correct = 0;
      ex.questions.forEach((q) => {
        if ((sa.scores?.[q.id] || 0) > 0) correct++;
      });
      const pct = ex.questions.length > 0 ? (correct / ex.questions.length) * 100 : 0;
      totalScoreSum += pct;
    });
    const avg = students.length > 0 ? Math.round(totalScoreSum / students.length) : 0;
    return {
      name: `${ex.subject.split(' ')[0]} - ${ex.className}`,
      nilaiRataRata: avg,
      assessment: ex.assessmentType,
    };
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-violet-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-violet-500/20 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-indigo-200 text-xs font-medium border border-white/10">
              <School className="w-3.5 h-3.5 text-indigo-300" />
              <span>{identity.schoolName || 'Satuan Pendidikan Dasar / Menengah'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Selamat Datang, {identity.teacherName || 'Bapak/Ibu Guru'}!</h2>
            <p className="text-indigo-200 text-sm max-w-2xl">
              Sistem Koreksi dan Analisis Asesmen Kurikulum Merdeka berbasis AI. Pilih mode Analisis Otomatis atau Analisis Manual di bawah untuk memulai.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => exportMasterXlsmWorkbook(identity, savedExams[0] || null)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-md flex items-center gap-2 shrink-0"
              title="Unduh Template Excel 7 Sheet Lengkap dengan Rumus & Macro VBA"
            >
              <FileText className="w-4 h-4" />
              <span>Unduh Master Excel (.xlsm)</span>
            </button>
            <button
              onClick={onOpenIdentityModal}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all backdrop-blur-md flex items-center gap-2 shrink-0"
            >
              <UserCheck className="w-4 h-4 text-indigo-300" />
              <span>Edit Identitas & Pengesahan</span>
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-white/10">
          <div>
            <div className="text-indigo-200 text-xs">Total Ujian Tersimpan</div>
            <div className="text-2xl font-bold text-white mt-0.5">{totalExams}</div>
          </div>
          <div>
            <div className="text-indigo-200 text-xs">Siswa Dievaluasi</div>
            <div className="text-2xl font-bold text-white mt-0.5">{totalStudentsEvaluated}</div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="text-indigo-200 text-xs">Tahun Ajaran / Semester</div>
            <div className="text-sm font-semibold text-white mt-1">{identity.academicYear} ({identity.semester})</div>
          </div>
        </div>
      </div>

      {/* Main Mode Selection */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 tracking-tight">Pilih Fitur Utama</h3>
          <span className="text-xs text-slate-500 font-medium">Kurikulum Merdeka 10 Mata Pelajaran Lengkap</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Feature 1: Analisis Otomatis */}
          <div 
            onClick={onStartAutoAnalysis}
            className="group bg-white rounded-2xl p-6 sm:p-8 border-2 border-indigo-100 hover:border-indigo-500 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer relative overflow-hidden flex flex-col justify-between"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-bl-full -z-0 group-hover:scale-110 transition-transform duration-500" />
            
            <div className="relative z-10 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-200 group-hover:scale-110 transition-transform">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full">Fitur AI</span>
                  <span className="text-xs text-slate-400">Rekomendasi Pintar</span>
                </div>
                <h4 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Analisis Otomatis</h4>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Mengolah data ujian secara otomatis dari koreksi soal, kunci jawaban, dan tujuan pembelajaran (TP). Dilengkapi bantuan AI Gemini untuk koreksi jawaban esai/isian serta rekomendasi remedial & pengayaan.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center text-xs text-slate-600 gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Pilih kelas, 10 mapel & jenis asesmen lengkap</span>
                </div>
                <div className="flex items-center text-xs text-slate-600 gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Upload siswa via template Excel & pencarian siswa</span>
                </div>
                <div className="flex items-center text-xs text-slate-600 gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Format tabel analisis lengkap dengan rerata & persentase benar</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-6 mt-6 border-t border-slate-100 flex items-center justify-between text-indigo-600 font-semibold text-sm group-hover:translate-x-1 transition-transform">
              <span>Mulai Analisis Otomatis</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          {/* Feature 2: Analisis Manual */}
          <div 
            onClick={onStartManualAnalysis}
            className="group bg-white rounded-2xl p-6 sm:p-8 border-2 border-slate-200 hover:border-violet-500 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer relative overflow-hidden flex flex-col justify-between"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-violet-50 rounded-bl-full -z-0 group-hover:scale-110 transition-transform duration-500" />
            
            <div className="relative z-10 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-lg shadow-violet-200 group-hover:scale-110 transition-transform">
                <Edit3 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 bg-violet-50 text-violet-700 rounded-full">Input Langsung</span>
                  <span className="text-xs text-slate-400">Cepat & Fleksibel</span>
                </div>
                <h4 className="text-xl font-bold text-slate-900 group-hover:text-violet-600 transition-colors">Analisis Manual</h4>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Langsung mengisi nilai siswa per butir soal ke dalam tabel matriks dengan ketentuan benar = 1, salah = 0. Sangat mudah digunakan untuk rekapitulasi ujian kertas atau format penilaian mandiri guru.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center text-xs text-slate-600 gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Identitas kelas, mapel & asesmen mandiri</span>
                </div>
                <div className="flex items-center text-xs text-slate-600 gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Matriks input skor 1 dan 0 interaktif per siswa</span>
                </div>
                <div className="flex items-center text-xs text-slate-600 gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Hitung otomatis total benar, salah, rerata & persentase</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-6 mt-6 border-t border-slate-100 flex items-center justify-between text-violet-600 font-semibold text-sm group-hover:translate-x-1 transition-transform">
              <span>Mulai Analisis Manual</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Class Mastery Analytics & Saved Exams */}
      {savedExams.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Chart */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs lg:col-span-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-indigo-600" />
                  <span>Grafik Nilai Rata-Rata</span>
                </h4>
                <span className="text-xs text-slate-500">Per Asesmen</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', color: '#fff', borderRadius: '8px', fontSize: '12px' }} />
                    <Bar dataKey="nilaiRataRata" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <p className="text-xs text-slate-500 text-center mt-4">Perbandingan rata-rata nilai kelas dari seluruh asesmen tersimpan.</p>
          </div>

          {/* Saved Exams List */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>Riwayat & Bank Analisis Ujian Tersimpan</span>
              </h4>
              <span className="text-xs px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full font-medium">{savedExams.length} Dokumen</span>
            </div>

            <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto">
              {savedExams.map((ex) => {
                const studentCount = ex.students?.length || 0;
                const questionCount = ex.questions?.length || 0;
                return (
                  <div key={ex.id} className="py-3 flex items-center justify-between hover:bg-slate-50/80 px-3 rounded-xl transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 text-sm">{ex.subject}</span>
                        <span className="text-xs px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md font-medium">{ex.className}</span>
                        <span className="text-xs px-2 py-0.5 bg-violet-50 text-violet-700 rounded-md font-medium">{ex.assessmentType}</span>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-3">
                        <span>{studentCount} Siswa</span>
                        <span>•</span>
                        <span>{questionCount} Soal</span>
                        <span>•</span>
                        <span>{new Date(ex.createdAt).toLocaleDateString('id-ID')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onSelectExam(ex)}
                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold transition-colors"
                      >
                        Buka Analisis
                      </button>
                      <button
                        onClick={() => onDeleteExam(ex.id)}
                        className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                        title="Hapus Ujian"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

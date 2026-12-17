import React from 'react';
import { ArrowLeft, FileSpreadsheet, FileText, Award, BarChart3, School, UserCheck, CheckCircle2 } from 'lucide-react';
import { ExamData } from '../types';
import { exportExamAnalysisExcel, exportExamAnalysisPDF, exportExamAnalysisWord } from '../utils/exportUtils';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface ExamReportViewProps {
  exam: ExamData;
  onBack: () => void;
}

export const ExamReportView: React.FC<ExamReportViewProps> = ({ exam, onBack }) => {
  const students = exam.students || [];
  const questions = exam.questions || [];

  // Calculate individual student scores for chart
  const studentScoreData = students.map((s) => {
    const sAns = exam.studentAnswers[s.id] || { scores: {} };
    let correct = 0;
    questions.forEach((q) => {
      if ((sAns.scores?.[q.id] || 0) > 0) correct++;
    });
    const scorePct = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
    return {
      name: s.name.length > 12 ? s.name.substring(0, 10) + '...' : s.name,
      nilai: scorePct,
    };
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center space-x-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-0.5 bg-indigo-50 text-indigo-700 rounded-full">{exam.subject}</span>
              <span className="text-xs px-2.5 py-0.5 bg-violet-50 text-violet-700 rounded-full">{exam.className}</span>
              <span className="text-xs text-slate-400">{exam.assessmentType}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">{exam.title || 'Laporan Hasil Asesmen'}</h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => exportExamAnalysisExcel(exam)}
            className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-emerald-200 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel</span>
          </button>
          <button
            onClick={() => exportExamAnalysisPDF(exam)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-indigo-200 transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>PDF</span>
          </button>
          <button
            onClick={() => exportExamAnalysisWord(exam)}
            className="px-4 py-2 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-violet-200 transition-colors"
          >
            <Award className="w-4 h-4" />
            <span>Word</span>
          </button>
        </div>
      </div>

      {/* Identity & School Info Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-400 uppercase">Satuan Pendidikan</div>
          <div className="font-bold text-slate-900 text-base">{exam.schoolName || 'SD N Kedungringin 01'}</div>
          <div className="text-xs text-slate-500">Tahun Ajaran: {exam.academicYear} ({exam.semester})</div>
        </div>
        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-400 uppercase">Guru Pengampu</div>
          <div className="font-bold text-slate-900 text-base">{exam.teacherName || 'Belum diatur'}</div>
          <div className="text-xs text-slate-500 font-mono">NIP. {exam.teacherNip || '-'}</div>
        </div>
        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-400 uppercase">Kepala Sekolah</div>
          <div className="font-bold text-slate-900 text-base">{exam.principalName || 'Belum diatur'}</div>
          <div className="text-xs text-slate-500 font-mono">NIP. {exam.principalNip || '-'}</div>
        </div>
      </div>

      {/* Student Ability Chart */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            <span>Grafik Tingkat Penguasaan & Kemampuan Siswa (%)</span>
          </h3>
          <span className="text-xs text-slate-500">{students.length} Siswa Dievaluasi</span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={studentScoreData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', color: '#fff', borderRadius: '8px', fontSize: '12px' }} />
              <Bar dataKey="nilai" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Analysis Table Preview */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-900 text-base">Tabel Rekapitulasi & Analisis Butir Soal</h3>
        
        <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-[450px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-900 text-white font-bold uppercase sticky top-0 z-10">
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
                <th className="p-3 text-center bg-slate-800">Nilai (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
              {students.map((student, sIdx) => {
                const sAns = exam.studentAnswers[student.id] || { scores: {} };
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
                const nilaiPct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

                return (
                  <tr key={student.id} className="hover:bg-slate-50">
                    <td className="p-3 text-center font-bold text-slate-600 border-r border-slate-200">{sIdx + 1}</td>
                    <td className="p-3 font-semibold text-slate-900 border-r border-slate-200">{student.name}</td>
                    {qCells}
                    <td className="p-3 text-center font-bold text-indigo-600 bg-indigo-50/50">{correctCount}</td>
                    <td className="p-3 text-center font-bold text-emerald-700 bg-emerald-50/30">{nilaiPct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

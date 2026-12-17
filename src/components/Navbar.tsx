import React from 'react';
import { Award, BookOpen, FileSpreadsheet, UserCheck, ShieldCheck, Sparkles } from 'lucide-react';
import { TeacherIdentityState } from '../types';

interface NavbarProps {
  identity: TeacherIdentityState;
  onOpenIdentityModal: () => void;
  onGoHome: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ identity, onOpenIdentityModal, onGoHome }) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-3 cursor-pointer" onClick={onGoHome}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              EVALUATOR.AI <span className="text-xs px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full font-medium border border-indigo-100">Kurikulum Merdeka</span>
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block">Sistem Koreksi & Analisis Ujian Berbasis AI</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={onOpenIdentityModal}
            className="flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors border border-slate-200"
            title="Pengaturan Identitas Guru & Kepala Sekolah"
          >
            <UserCheck className="w-4 h-4 text-indigo-600" />
            <div className="text-left hidden md:block">
              <div className="font-semibold text-slate-800 truncate max-w-[140px]">{identity.teacherName || 'Atur Identitas Guru'}</div>
              <div className="text-[10px] text-slate-500">{identity.schoolName || 'Nama Sekolah'}</div>
            </div>
          </button>

          <button
            onClick={onGoHome}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm shadow-indigo-200 flex items-center gap-1.5"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">Menu Utama</span>
          </button>
        </div>
      </div>
    </header>
  );
};

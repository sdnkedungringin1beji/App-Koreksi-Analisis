import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { IdentityModal } from './components/IdentityModal';
import { Dashboard } from './components/Dashboard';
import { AutoAnalysisWizard } from './components/AutoAnalysisWizard';
import { ManualAnalysisWizard } from './components/ManualAnalysisWizard';
import { ExamReportView } from './components/ExamReportView';
import { ExamData, TeacherIdentityState } from './types';
import { db } from './firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';

const DEFAULT_IDENTITY: TeacherIdentityState = {
  teacherName: 'Ahmad Syaifudin, S.Pd.SD',
  teacherNip: '198506122010011005',
  principalName: 'Dra. Hj. Siti Aminah, M.Pd',
  principalNip: '196812151992032002',
  schoolName: 'SD N Kedungringin 01',
  academicYear: '2025/2026',
  semester: 'Ganjil',
};

export default function App() {
  const [identity, setIdentity] = useState<TeacherIdentityState>(() => {
    const saved = localStorage.getItem('evaluator_ai_identity');
    return saved ? JSON.parse(saved) : DEFAULT_IDENTITY;
  });

  const [savedExams, setSavedExams] = useState<ExamData[]>([]);
  const [currentView, setCurrentView] = useState<'dashboard' | 'auto-analysis' | 'manual-analysis' | 'exam-report'>('dashboard');
  const [selectedExam, setSelectedExam] = useState<ExamData | null>(null);
  const [isIdentityModalOpen, setIsIdentityModalOpen] = useState<boolean>(false);

  // Load saved exams from Firestore or localStorage fallback
  useEffect(() => {
    const fetchExams = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'exams'));
        const exams: ExamData[] = [];
        querySnapshot.forEach((docSnap: any) => {
          exams.push(docSnap.data() as ExamData);
        });
        if (exams.length > 0) {
          setSavedExams(exams);
        } else {
          // Fallback to localStorage if Firestore is empty
          const local = localStorage.getItem('evaluator_ai_exams');
          if (local) setSavedExams(JSON.parse(local));
        }
      } catch (err) {
        console.error('Error fetching from Firestore:', err);
        const local = localStorage.getItem('evaluator_ai_exams');
        if (local) setSavedExams(JSON.parse(local));
      }
    };
    fetchExams();
  }, []);

  const handleSaveIdentity = (newIdentity: TeacherIdentityState) => {
    setIdentity(newIdentity);
    localStorage.setItem('evaluator_ai_identity', JSON.stringify(newIdentity));
  };

  const handleSaveExam = async (exam: ExamData) => {
    const updated = [exam, ...savedExams.filter(e => e.id !== exam.id)];
    setSavedExams(updated);
    localStorage.setItem('evaluator_ai_exams', JSON.stringify(updated));

    try {
      await setDoc(doc(db, 'exams', exam.id), exam);
    } catch (err) {
      console.error('Error saving to Firestore:', err);
    }
  };

  const handleDeleteExam = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus data ujian ini?')) return;
    const updated = savedExams.filter(e => e.id !== id);
    setSavedExams(updated);
    localStorage.setItem('evaluator_ai_exams', JSON.stringify(updated));

    try {
      await deleteDoc(doc(db, 'exams', id));
    } catch (err) {
      console.error('Error deleting from Firestore:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <Navbar
        identity={identity}
        onOpenIdentityModal={() => setIsIdentityModalOpen(true)}
        onGoHome={() => setCurrentView('dashboard')}
      />

      <main className="flex-1">
        {currentView === 'dashboard' && (
          <Dashboard
            identity={identity}
            savedExams={savedExams}
            onStartAutoAnalysis={() => setCurrentView('auto-analysis')}
            onStartManualAnalysis={() => setCurrentView('manual-analysis')}
            onOpenIdentityModal={() => setIsIdentityModalOpen(true)}
            onSelectExam={(exam) => {
              setSelectedExam(exam);
              setCurrentView('exam-report');
            }}
            onDeleteExam={handleDeleteExam}
          />
        )}

        {currentView === 'auto-analysis' && (
          <AutoAnalysisWizard
            identity={identity}
            onSaveExam={handleSaveExam}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'manual-analysis' && (
          <ManualAnalysisWizard
            identity={identity}
            onSaveExam={handleSaveExam}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'exam-report' && selectedExam && (
          <ExamReportView
            exam={selectedExam}
            onBack={() => {
              setSelectedExam(null);
              setCurrentView('dashboard');
            }}
          />
        )}
      </main>

      <IdentityModal
        isOpen={isIdentityModalOpen}
        onClose={() => setIsIdentityModalOpen(false)}
        identity={identity}
        onSave={handleSaveIdentity}
      />
    </div>
  );
}

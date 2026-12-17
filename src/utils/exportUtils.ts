import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { ExamData } from '../types';

// Download template for student data upload
export function downloadStudentTemplate() {
  const wsData = [
    ['NISN', 'NIS', 'Nama Siswa', 'L/P'],
    ['0012345678', '101', 'Ahmad Fauzi', 'L'],
    ['0012345679', '102', 'Siti Rahmawati', 'P'],
    ['0012345680', '103', 'Budi Santoso', 'L'],
  ];
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa');
  XLSX.writeFile(wb, 'Template_Data_Siswa.xlsx');
}

// Export full analysis to Excel conforming to format requirement
export function exportExamAnalysisExcel(exam: ExamData) {
  const wb = XLSX.utils.book_new();

  // Header info sheet / info
  const infoRows = [
    ['LAPORAN ANALISIS HASIL UJIAN / ASESMEN KURIKULUM MERDEKA'],
    ['Mata Pelajaran', exam.subject],
    ['Kelas', exam.className],
    ['Jenis Asesmen', exam.assessmentType],
    ['Tahun Ajaran', exam.academicYear],
    ['Semester', exam.semester],
    ['Sekolah', exam.schoolName],
    ['Guru Pengampu', exam.teacherName, 'NIP:', exam.teacherNip],
    ['Kepala Sekolah', exam.principalName, 'NIP:', exam.principalNip],
    [],
  ];

  // Table header row 1: No | Nama Siswa | Soal 1 (TP1) | ... | Jumlah Benar | Jumlah Salah | Nilai Akhir
  const qHeaders = exam.questions.map((q) => `Soal ${q.number} (${q.tpCode})`);
  const headerRow1 = ['No', 'Nama Siswa', ...qHeaders, 'Jml Benar', 'Jml Salah', 'Nilai (%)'];

  const studentRows = exam.students.map((student, idx) => {
    const sAns = exam.studentAnswers[student.id] || { answers: {}, scores: {} };
    let correctCount = 0;
    let incorrectCount = 0;

    const qScores = exam.questions.map((q) => {
      // Check score
      const sc = sAns.scores?.[q.id] ?? 0;
      if (sc > 0) correctCount++;
      else incorrectCount++;
      return sc > 0 ? '1' : '0';
    });

    const totalQ = exam.questions.length || 1;
    const finalScore = Math.round((correctCount / totalQ) * 100);

    return [idx + 1, student.name, ...qScores, correctCount, incorrectCount, finalScore];
  });

  // Summary row (Jumlah Benar per soal, Jumlah Salah per soal, Rerata, Prosentase)
  const qTotalsBenar = exam.questions.map((q) => {
    let sum = 0;
    exam.students.forEach((s) => {
      const sa = exam.studentAnswers[s.id];
      if (sa?.scores?.[q.id] && sa.scores[q.id] > 0) sum++;
    });
    return sum;
  });

  const qTotalsSalah = exam.questions.map((q) => {
    let sum = 0;
    exam.students.forEach((s) => {
      const sa = exam.studentAnswers[s.id];
      if (!sa?.scores?.[q.id] || sa.scores[q.id] <= 0) sum++;
    });
    return sum;
  });

  const totalStudents = exam.students.length || 1;
  const totalCorrectAll = exam.questions.reduce((acc, q) => acc + qTotalsBenar[exam.questions.indexOf(q)], 0);
  const totalIncorrectAll = exam.questions.reduce((acc, q) => acc + qTotalsSalah[exam.questions.indexOf(q)], 0);
  const avgCorrect = Number((totalCorrectAll / totalStudents).toFixed(1));
  const percentageCorrect = Number(((totalCorrectAll / (totalStudents * (exam.questions.length || 1))) * 100).toFixed(1));

  const summaryRowBenar = ['', 'JUMLAH BENAR', ...qTotalsBenar, totalCorrectAll, '', ''];
  const summaryRowSalah = ['', 'JUMLAH SALAH', ...qTotalsSalah, '', totalIncorrectAll, ''];
  const summaryRowRerata = ['', 'RERATA SISWA', ...exam.questions.map(() => ''), avgCorrect, '', ''];
  const summaryRowPersen = ['', 'PROSENTASE BENAR (%)', ...qTotalsBenar.map(b => `${Math.round((b/totalStudents)*100)}%`), `${percentageCorrect}%`, '', ''];

  const allData = [
    ...infoRows,
    headerRow1,
    ...studentRows,
    summaryRowBenar,
    summaryRowSalah,
    summaryRowRerata,
    summaryRowPersen
  ];

  const ws = XLSX.utils.aoa_to_sheet(allData);
  XLSX.utils.book_append_sheet(wb, ws, 'Analisis Hasil Ujian');
  XLSX.writeFile(wb, `Analisis_${exam.subject}_${exam.className}_${exam.assessmentType}.xlsx`);
}

// Export PDF analysis report
export function exportExamAnalysisPDF(exam: ExamData) {
  const doc = new jsPDF('landscape', 'mm', 'a4');
  
  // Title & Header
  doc.setFontSize(16);
  doc.text('LAPORAN ANALISIS HASIL UJIAN / ASESMEN KURIKULUM MERDEKA', 14, 15);
  
  doc.setFontSize(10);
  doc.text(`Mata Pelajaran: ${exam.subject}`, 14, 23);
  doc.text(`Kelas: ${exam.className}`, 14, 29);
  doc.text(`Jenis Asesmen: ${exam.assessmentType}`, 100, 23);
  doc.text(`Tahun Ajaran: ${exam.academicYear} (${exam.semester})`, 100, 29);
  doc.text(`Sekolah: ${exam.schoolName}`, 190, 23);

  // Table columns & rows
  const headers = ['No', 'Nama Siswa', ...exam.questions.map(q => `S${q.number}\n(${q.tpCode})`), 'Benar', 'Salah', 'Nilai'];
  
  const rows = exam.students.map((student, idx) => {
    const sAns = exam.studentAnswers[student.id] || { scores: {} };
    let correct = 0;
    let incorrect = 0;
    const qVals = exam.questions.map(q => {
      const sc = sAns.scores?.[q.id] ?? 0;
      if (sc > 0) correct++; else incorrect++;
      return sc > 0 ? '1' : '0';
    });
    const nilai = Math.round((correct / (exam.questions.length || 1)) * 100);
    return [idx + 1, student.name, ...qVals, correct, incorrect, `${nilai}%`];
  });

  (doc as any).autoTable({
    startY: 35,
    head: [headers],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2, halign: 'center' },
    columnStyles: { 1: { halign: 'left' } },
    headStyles: { fillColor: [79, 70, 229] }, // Indigo-600
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;

  // Signatures
  doc.setFontSize(10);
  doc.text(`Mengetahui,`, 20, finalY);
  doc.text(`Kepala Sekolah`, 20, finalY + 5);
  doc.text(exam.principalName || '_______________________', 20, finalY + 25);
  doc.text(`NIP. ${exam.principalNip || '................................'}`, 20, finalY + 30);

  doc.text(`Guru Kelas / Mata Pelajaran,`, 200, finalY);
  doc.text(exam.teacherName || '_______________________', 200, finalY + 25);
  doc.text(`NIP. ${exam.teacherNip || '................................'}`, 200, finalY + 30);

  doc.save(`Laporan_Analisis_${exam.subject}_${exam.className}.pdf`);
}

// Export Word (.doc) report
export function exportExamAnalysisWord(exam: ExamData) {
  let html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"><title>Laporan Analisis</title></head>
    <body style="font-family: Arial, sans-serif;">
      <h2 style="text-align: center;">LAPORAN ANALISIS HASIL UJIAN KURIKULUM MERDEKA</h2>
      <table style="width: 100%; margin-bottom: 20px;">
        <tr><td><strong>Mata Pelajaran:</strong> ${exam.subject}</td><td><strong>Jenis Asesmen:</strong> ${exam.assessmentType}</td></tr>
        <tr><td><strong>Kelas:</strong> ${exam.className}</td><td><strong>Tahun Ajaran:</strong> ${exam.academicYear} (${exam.semester})</td></tr>
        <tr><td><strong>Sekolah:</strong> ${exam.schoolName}</td><td></td></tr>
      </table>
      
      <table border="1" cellspacing="0" cellpadding="5" style="border-collapse: collapse; width: 100%; font-size: 12px;">
        <tr style="background-color: #f2f2f2;">
          <th>No</th>
          <th>Nama Siswa</th>
          ${exam.questions.map(q => `<th>S${q.number}<br/>(${q.tpCode})</th>`).join('')}
          <th>Jml Benar</th>
          <th>Jml Salah</th>
          <th>Nilai</th>
        </tr>
  `;

  exam.students.forEach((student, idx) => {
    const sAns = exam.studentAnswers[student.id] || { scores: {} };
    let correct = 0;
    let incorrect = 0;
    const qVals = exam.questions.map(q => {
      const sc = sAns.scores?.[q.id] ?? 0;
      if (sc > 0) correct++; else incorrect++;
      return `<td>${sc > 0 ? '1' : '0'}</td>`;
    }).join('');
    const nilai = Math.round((correct / (exam.questions.length || 1)) * 100);

    html += `
      <tr>
        <td style="text-align: center;">${idx + 1}</td>
        <td>${student.name}</td>
        ${qVals}
        <td style="text-align: center;">${correct}</td>
        <td style="text-align: center;">${incorrect}</td>
        <td style="text-align: center;">${nilai}%</td>
      </tr>
    `;
  });

  html += `
      </table>
      <br/><br/>
      <table style="width: 100%; margin-top: 40px;">
        <tr>
          <td style="width: 50%; text-align: center;">
            Mengetahui,<br/>Kepala Sekolah<br/><br/><br/><br/>
            <strong>${exam.principalName || '................................'}</strong><br/>
            NIP. ${exam.principalNip || '................................'}
          </td>
          <td style="width: 50%; text-align: center;">
            Guru Kelas / Mata Pelajaran,<br/><br/><br/><br/>
            <strong>${exam.teacherName || '................................'}</strong><br/>
            NIP. ${exam.teacherNip || '................................'}
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff' + html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Laporan_Analisis_${exam.subject}_${exam.className}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

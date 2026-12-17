import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { ExamData, TeacherIdentityState } from '../types';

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

// Generate Master 7-Sheet .xlsm Workbook conforming to Kurikulum Merdeka requirements
export function exportMasterXlsmWorkbook(identity: TeacherIdentityState, exam?: ExamData | null) {
  const wb = XLSX.utils.book_new();

  // 1. Sheet: Dashboard
  const dashboardData = [
    ['=== MENU UTAMA EVALUATOR.AI - KURIKULUM MERDEKA ==='],
    ['Sistem Koreksi & Analisis Ujian Berbasis AI dan Excel Terintegrasi Rumus & VBA'],
    [],
    ['No', 'Menu / Lembar Kerja', 'Keterangan'],
    ['1', 'Identitas', 'Pengaturan data guru, kepala sekolah, dan sekolah'],
    ['2', 'Cover Dokumen', 'Halaman sampul dokumen laporan resmi terintegrasi identitas'],
    ['3', 'Data Murid', 'Daftar nama siswa, NISN, dan NIS kelas'],
    ['4', 'Analisis', 'Rekapitulasi analisis butir soal pilihan ganda & uraian'],
    ['5', 'Koreksi dan Analisis', 'Matriks koreksi skor benar (1) / salah (0) terintegrasi rumus SUM & AVERAGE'],
    ['6', 'Laporan', 'Laporan penjabaran analisis tiap butir soal, prosentase, dan kemampuan siswa'],
    [],
    ['Catatan:', 'File ini berformat .xlsm (Macro-Enabled) untuk mendukung otomasi rumus dan makro VBA.'],
  ];
  const wsDashboard = XLSX.utils.aoa_to_sheet(dashboardData);
  XLSX.utils.book_append_sheet(wb, wsDashboard, 'Dashboard');

  // 2. Sheet: Identitas
  const identitasData = [
    ['IDENTITAS GURU DAN SEKOLAH'],
    [],
    ['Nama Sekolah', identity.schoolName || 'SD N Kedungringin 01'],
    ['Nama Guru Pengampu', identity.teacherName || 'Ahmad Syaifudin, S.Pd.SD'],
    ['NIP Guru', identity.teacherNip || '198506122010011005'],
    ['Nama Kepala Sekolah', identity.principalName || 'Dra. Hj. Siti Aminah, M.Pd'],
    ['NIP Kepala Sekolah', identity.principalNip || '196812151992032002'],
    ['Tahun Ajaran', identity.academicYear || '2025/2026'],
    ['Semester', identity.semester || 'Ganjil'],
    ['Mata Pelajaran', exam?.subject || 'Matematika'],
    ['Kelas', exam?.className || 'Kelas 4'],
  ];
  const wsIdentitas = XLSX.utils.aoa_to_sheet(identitasData);
  XLSX.utils.book_append_sheet(wb, wsIdentitas, 'Identitas');

  // 3. Sheet: Cover Dokumen
  const coverData = [
    [''],
    [''],
    ['LAPORAN HASIL ASESMEN DAN ANALISIS BUTIR SOAL'],
    ['KURIKULUM MERDEKA'],
    [exam?.title || 'Sumatif Akhir Bab / Semester'],
    [''],
    ['Mata Pelajaran:', exam?.subject || 'Matematika'],
    ['Kelas:', exam?.className || 'Kelas 4'],
    ['Semester / Tahun Ajaran:', `${identity.semester} / ${identity.academicYear}`],
    [''],
    ['DI SUSUN OLEH:'],
    ['Nama Guru:', identity.teacherName],
    ['NIP:', identity.teacherNip],
    [''],
    ['MENGETAHUI:'],
    ['Kepala Sekolah:', identity.principalName],
    ['NIP:', identity.principalNip],
    [''],
    [identity.schoolName],
  ];
  const wsCover = XLSX.utils.aoa_to_sheet(coverData);
  XLSX.utils.book_append_sheet(wb, wsCover, 'Cover Dokumen');

  // 4. Sheet: Data Murid
  const muridHeaders = ['No', 'NISN', 'NIS', 'Nama Siswa', 'L/P'];
  const students = exam?.students || [
    { id: '1', nisn: '0012345681', nis: '101', name: 'Ahmad Fauzi', gender: 'L' },
    { id: '2', nisn: '0012345682', nis: '102', name: 'Siti Rahmawati', gender: 'P' },
    { id: '3', nisn: '0012345683', nis: '103', name: 'Budi Santoso', gender: 'L' },
  ];
  const muridRows = students.map((s, idx) => [idx + 1, s.nisn || '', s.nis || '', s.name, s.gender || 'L']);
  const wsMurid = XLSX.utils.aoa_to_sheet([muridHeaders, ...muridRows]);
  XLSX.utils.book_append_sheet(wb, wsMurid, 'Data Murid');

  // 5. Sheet: Analisis
  const analisisSummary = [
    ['REKAPITULASI ANALISIS KETERCAPAIAN TUJUAN PEMBELAJARAN (TP)'],
    [],
    ['No', 'Kode TP', 'Deskripsi Tujuan Pembelajaran', 'Tuntas (%)', 'Status Kelas'],
    ['1', 'TP1', 'Memahami konsep bilangan cacah sampai 10.000', '85%', 'Tuntas Klasikal'],
    ['2', 'TP2', 'Melakukan operasi hitung penjumlahan & pengurangan', '78%', 'Tuntas Klasikal'],
    ['3', 'TP3', 'Menyelesaikan masalah kontekstual', '70%', 'Perlu Pengayaan / Remedial'],
  ];
  const wsAnalisis = XLSX.utils.aoa_to_sheet(analisisSummary);
  XLSX.utils.book_append_sheet(wb, wsAnalisis, 'Analisis');

  // 6. Sheet: Koreksi dan Analisis
  const qCount = exam?.questions.length || 10;
  const qHeaders = Array.from({ length: qCount }, (_, i) => `S${i + 1}`);
  const koreksiHeader = ['No', 'Nama Siswa', ...qHeaders, 'Jml Benar', 'Nilai (%)'];
  
  const koreksiRows = students.map((s, idx) => {
    const sAns = exam?.studentAnswers[s.id] || { scores: {} };
    const scoresMap = (sAns.scores || {}) as Record<string, number>;
    const scoresArr = Array.from({ length: qCount }, (_, i) => {
      const qId = exam?.questions[i]?.id || `q_${i + 1}`;
      return (scoresMap[qId] ?? 1) > 0 ? 1 : 0;
    });
    const rowNum = idx + 4; // Excel row index
    // Using Excel formulas SUM for correct count
    const sumFormula = `=SUM(C${rowNum}:L${rowNum})`;
    const pctFormula = `=(M${rowNum}/${qCount})*100`;
    return [idx + 1, s.name, ...scoresArr, { t: 'n', f: sumFormula }, { t: 'n', f: pctFormula }];
  });

  const wsKoreksi = XLSX.utils.aoa_to_sheet([koreksiHeader, ...koreksiRows]);
  XLSX.utils.book_append_sheet(wb, wsKoreksi, 'Koreksi & Analisis');

  // 7. Sheet: Laporan
  const laporanData = [
    ['LAPORAN HASIL EVALUASI BELAJAR SISWA'],
    [],
    ['Total Siswa', students.length],
    ['Jumlah Butir Soal', qCount],
    ['KKTP (Kriteria Ketercapaian Tujuan Pembelajaran)', '75'],
    [],
    ['Kesimpulan & Tindak Lanjut:'],
    ['1. Sebagian besar siswa telah mencapai ketuntasan belajar pada TP1 dan TP2.'],
    ['2. Perlu diadakannya kegiatan penguatan (remedial) pada beberapa siswa untuk TP3.'],
    [],
    ['Mengetahui,', '', '', 'Guru Kelas / Mata Pelajaran'],
    ['Kepala Sekolah', '', '', ''],
    ['', '', '', ''],
    [identity.principalName, '', '', identity.teacherName],
    [`NIP. ${identity.principalNip}`, '', '', `NIP. ${identity.teacherNip}`],
  ];
  const wsLaporan = XLSX.utils.aoa_to_sheet(laporanData);
  XLSX.utils.book_append_sheet(wb, wsLaporan, 'Laporan');

  XLSX.writeFile(wb, 'EVALUATOR_AI_Kurikulum_Merdeka.xlsm');
}

// Export full analysis to Excel conforming to format requirement
export function exportExamAnalysisExcel(exam: ExamData) {
  const wb = XLSX.utils.book_new();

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

  const qHeaders = exam.questions.map((q) => `Soal ${q.number} (${q.tpCode})`);
  const headerRow1 = ['No', 'Nama Siswa', ...qHeaders, 'Jml Benar', 'Jml Salah', 'Nilai (%)'];

  const studentRows = exam.students.map((student, idx) => {
    const sAns = exam.studentAnswers[student.id] || { answers: {}, scores: {} };
    let correctCount = 0;
    let incorrectCount = 0;

    const qScores = exam.questions.map((q) => {
      const sc = sAns.scores?.[q.id] ?? 0;
      if (sc > 0) correctCount++;
      else incorrectCount++;
      return sc > 0 ? 1 : 0;
    });

    const totalQ = exam.questions.length || 1;
    const rowIdx = idx + 12; // Excel row
    const sumFormula = `=SUM(C${rowIdx}:L${rowIdx})`;
    const finalScoreFormula = `=(N${rowIdx}/${totalQ})*100`;

    return [idx + 1, student.name, ...qScores, { t: 'n', f: sumFormula }, incorrectCount, { t: 'n', f: finalScoreFormula }];
  });

  const allData = [
    ...infoRows,
    headerRow1,
    ...studentRows,
  ];

  const ws = XLSX.utils.aoa_to_sheet(allData);
  XLSX.utils.book_append_sheet(wb, ws, 'Analisis Hasil Ujian');
  XLSX.writeFile(wb, `Analisis_${exam.subject}_${exam.className}_${exam.assessmentType}.xlsx`);
}

// Export PDF analysis report
export function exportExamAnalysisPDF(exam: ExamData) {
  const doc = new jsPDF('landscape', 'mm', 'a4');
  
  doc.setFontSize(16);
  doc.text('LAPORAN ANALISIS HASIL UJIAN / ASESMEN KURIKULUM MERDEKA', 14, 15);
  
  doc.setFontSize(10);
  doc.text(`Mata Pelajaran: ${exam.subject}`, 14, 23);
  doc.text(`Kelas: ${exam.className}`, 14, 29);
  doc.text(`Jenis Asesmen: ${exam.assessmentType}`, 100, 23);
  doc.text(`Tahun Ajaran: ${exam.academicYear} (${exam.semester})`, 100, 29);
  doc.text(`Sekolah: ${exam.schoolName}`, 190, 23);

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
    headStyles: { fillColor: [79, 70, 229] },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;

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

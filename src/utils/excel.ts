import * as XLSX from 'xlsx';

export function exportToExcel<T extends Record<string, unknown>>(
  rows: T[],
  fileName: string,
  sheetName = 'Data'
) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

export async function parseExcelFile(file: File): Promise<Record<string, unknown>[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return [];
  const worksheet = workbook.Sheets[firstSheet];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });
}

export function downloadGradeTemplateExcel(defaultMapel = 'Informatika', defaultKelas = 'XI IPA 1') {
  const sampleRows = [
    {
      NISN: '0081245601',
      'Nama Siswa': 'Raka Pratama Putra',
      Kelas: defaultKelas,
      Mapel: defaultMapel,
      Semester: 'Ganjil 2026/2027',
      'Nilai Harian': 92,
      'Nilai PTS': 90,
      'Nilai PAS': 94,
      Keterangan: 'Tuntas - Sangat Baik',
    },
    {
      NISN: '0081245602',
      'Nama Siswa': 'Nadia Aulia Rahma',
      Kelas: 'XII IPA 1',
      Mapel: defaultMapel,
      Semester: 'Ganjil 2026/2027',
      'Nilai Harian': 88,
      'Nilai PTS': 86,
      'Nilai PAS': 91,
      Keterangan: 'Tuntas - Baik',
    },
    {
      NISN: '0081245603',
      'Nama Siswa': 'Daffa Maulana Yusuf',
      Kelas: 'XII IPS 1',
      Mapel: defaultMapel,
      Semester: 'Ganjil 2026/2027',
      'Nilai Harian': 84,
      'Nilai PTS': 82,
      'Nilai PAS': 86,
      Keterangan: 'Tuntas - Baik',
    },
  ];

  const guideRows = [
    { Kolom: 'NISN', Petunjuk: 'Wajib diisi 10 digit NISN siswa (digunakan siswa saat login NISN).' },
    { Kolom: 'Nama Siswa', Petunjuk: 'Nama lengkap sesuai data induk sekolah.' },
    { Kolom: 'Kelas', Petunjuk: 'Contoh: X IPA 1, XI IPA 1, XII IPS 1.' },
    { Kolom: 'Mapel', Petunjuk: 'Nama mata pelajaran (contoh: Matematika, Informatika, Fisika).' },
    { Kolom: 'Semester', Petunjuk: 'Contoh: Ganjil 2026/2027.' },
    { Kolom: 'Nilai Harian', Petunjuk: 'Angka 0 sampai 100 (bobot 40%).' },
    { Kolom: 'Nilai PTS', Petunjuk: 'Angka 0 sampai 100 (bobot 30%).' },
    { Kolom: 'Nilai PAS', Petunjuk: 'Angka 0 sampai 100 (bobot 30%).' },
    { Kolom: 'Keterangan', Petunjuk: 'Catatan opsional guru untuk siswa.' },
  ];

  const wb = XLSX.utils.book_new();
  const wsData = XLSX.utils.json_to_sheet(sampleRows);
  wsData['!cols'] = [
    { wch: 15 },
    { wch: 24 },
    { wch: 12 },
    { wch: 18 },
    { wch: 18 },
    { wch: 13 },
    { wch: 11 },
    { wch: 11 },
    { wch: 24 },
  ];
  const wsGuide = XLSX.utils.json_to_sheet(guideRows);
  wsGuide['!cols'] = [{ wch: 16 }, { wch: 62 }];

  XLSX.utils.book_append_sheet(wb, wsData, 'Nilai Mapel');
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Petunjuk Pengisian');

  const safeMapel = defaultMapel.replace(/[^a-zA-Z0-9]+/g, '_');
  XLSX.writeFile(wb, `Template_Nilai_${safeMapel}_SMAN27_Garut.xlsx`);
}

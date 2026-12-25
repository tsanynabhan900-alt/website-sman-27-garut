import React, { useMemo, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Megaphone,
  Plus,
  Printer,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import type { GradeItem } from '../../types/school';
import {
  downloadGradeTemplateExcel,
  exportToExcel,
  parseExcelFile,
} from '../../utils/excel';
import { SchoolCrest } from '../ui/Common';

interface GradesProps {
  grades: GradeItem[];
}

interface ParsedGradeRow {
  nisn: string;
  siswaNama: string;
  kelas: string;
  mapel: string;
  semester: string;
  nilaiHarian: number;
  nilaiPTS: number;
  nilaiPAS: number;
  nilaiAkhir: number;
  predikat: 'A' | 'B' | 'C' | 'D';
  keterangan: string;
}

export function GradesModule({ grades }: GradesProps) {
  const { user, profile, nisnSession, activeRole, isActualAdmin } = useAuth();
  const { showToast } = useToast();
  const canEdit =
    !nisnSession && (isActualAdmin || ['ADMIN', 'KEPALA_SEKOLAH', 'GURU'].includes(activeRole));

  const [tab, setTab] = useState<'pengumuman' | 'ranking' | 'upload'>('pengumuman');
  const [filterMapel, setFilterMapel] = useState('Semua');
  const [templateMapel, setTemplateMapel] = useState('Informatika');
  const [templateKelas, setTemplateKelas] = useState('XI IPA 1');
  const [previewRows, setPreviewRows] = useState<ParsedGradeRow[]>([]);
  const [publishing, setPublishing] = useState(false);

  const [form, setForm] = useState({
    nisn: '',
    siswaNama: '',
    kelas: 'XI IPA 1',
    mapel: 'Informatika',
    nilaiHarian: '88',
    nilaiPTS: '85',
    nilaiPAS: '90',
    keterangan: 'Tuntas',
  });
  const [selectedStudentPrint, setSelectedStudentPrint] = useState<string | null>(null);

  // If student logged in with NISN, filter directly to their grades
  const scopedGrades = useMemo(() => {
    if (nisnSession) {
      return grades.filter(
        (g) =>
          (g.nisn && g.nisn === nisnSession.nisn) ||
          g.siswaNama.toLowerCase() === nisnSession.nama.toLowerCase()
      );
    }
    return grades;
  }, [grades, nisnSession]);

  const mapelList = useMemo(() => {
    const s = new Set<string>(['Semua']);
    scopedGrades.forEach((g) => s.add(g.mapel));
    return Array.from(s);
  }, [scopedGrades]);

  const filteredGrades = useMemo(() => {
    if (filterMapel === 'Semua') return scopedGrades;
    return scopedGrades.filter((g) => g.mapel === filterMapel);
  }, [scopedGrades, filterMapel]);

  const ranked = useMemo(() => {
    const map = new Map<
      string,
      { nama: string; nisn?: string; kelas: string; total: number; count: number; items: GradeItem[] }
    >();
    scopedGrades.forEach((g) => {
      const cur = map.get(g.siswaNama) || {
        nama: g.siswaNama,
        nisn: g.nisn,
        kelas: g.kelas,
        total: 0,
        count: 0,
        items: [],
      };
      cur.total += g.nilaiAkhir;
      cur.count += 1;
      cur.items.push(g);
      map.set(g.siswaNama, cur);
    });
    return Array.from(map.values())
      .map((s) => ({ ...s, avg: Number((s.total / s.count).toFixed(1)) }))
      .sort((a, b) => b.avg - a.avg);
  }, [scopedGrades]);

  const computeGrade = (h: number, pts: number, pas: number) => {
    const akhir = Number((h * 0.4 + pts * 0.3 + pas * 0.3).toFixed(1));
    const predikat: 'A' | 'B' | 'C' | 'D' =
      akhir >= 90 ? 'A' : akhir >= 80 ? 'B' : akhir >= 70 ? 'C' : 'D';
    return { akhir, predikat };
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const h = Math.min(100, Math.max(0, Number(form.nilaiHarian) || 0));
    const pts = Math.min(100, Math.max(0, Number(form.nilaiPTS) || 0));
    const pas = Math.min(100, Math.max(0, Number(form.nilaiPAS) || 0));
    const { akhir, predikat } = computeGrade(h, pts, pas);

    try {
      const id = makeSafeId('grd');
      const payload = {
        siswaId: form.nisn.trim() || user.uid,
        nisn: form.nisn.trim(),
        siswaNama: form.siswaNama.trim(),
        kelas: form.kelas.trim(),
        mapel: form.mapel.trim(),
        semester: 'Ganjil 2026/2027',
        nilaiHarian: h,
        nilaiPTS: pts,
        nilaiPAS: pas,
        nilaiAkhir: akhir,
        predikat,
        guruNama: profile?.nama || 'Guru SMAN 27',
        diumumkan: true,
        keterangan: form.keterangan.trim() || 'Tuntas',
        ownerId: user.uid,
        updatedAt: new Date().toISOString(),
      };
      await Promise.all([
        setDoc(doc(db, 'grades', id), payload),
        setDoc(doc(db, 'grade_announcements', id), payload),
      ]);
      setForm({ ...form, nisn: '', siswaNama: '' });
      showToast(
        'Nilai Diumumkan',
        `Nilai akhir ${akhir} (${predikat}) tampil real-time untuk siswa.`,
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'grades', true);
      showToast('Akses Ditolak', 'Hanya Guru atau Admin yang dapat mengumumkan nilai.', 'error');
    }
  };

  const handleImportGradeExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseExcelFile(file);
      const parsed: ParsedGradeRow[] = [];
      for (const r of rows) {
        const siswaNama = String(r['Nama Siswa'] || r.Nama || r.siswaNama || r.nama || '').trim();
        if (!siswaNama) continue;
        const h = Math.min(100, Math.max(0, Number(r['Nilai Harian'] ?? r.Harian ?? r.nilaiHarian ?? 0) || 0));
        const pts = Math.min(100, Math.max(0, Number(r['Nilai PTS'] ?? r.PTS ?? r.nilaiPTS ?? 0) || 0));
        const pas = Math.min(100, Math.max(0, Number(r['Nilai PAS'] ?? r.PAS ?? r.nilaiPAS ?? 0) || 0));
        const { akhir, predikat } = computeGrade(h, pts, pas);
        parsed.push({
          nisn: String(r.NISN || r.nisn || '').trim(),
          siswaNama,
          kelas: String(r.Kelas || r.kelas || templateKelas).trim(),
          mapel: String(r.Mapel || r.mapel || templateMapel).trim(),
          semester: String(r.Semester || r.semester || 'Ganjil 2026/2027').trim(),
          nilaiHarian: h,
          nilaiPTS: pts,
          nilaiPAS: pas,
          nilaiAkhir: akhir,
          predikat,
          keterangan: String(r.Keterangan || r.keterangan || (akhir >= 75 ? 'Tuntas' : 'Remedial')).trim(),
        });
      }
      if (parsed.length === 0) {
        showToast('File Kosong', 'Tidak ada baris nilai valid. Gunakan Template Nilai Excel yang disediakan.', 'error');
      } else {
        setPreviewRows(parsed);
        showToast('File Excel Terbaca', `${parsed.length} baris nilai siap diumumkan. Silakan tinjau lalu klik Publikasikan.`, 'info');
      }
    } catch {
      showToast('Gagal Membaca Excel', 'Pastikan file berformat .xlsx, .xls, atau .csv.', 'error');
    }
    e.target.value = '';
  };

  const publishPreviewRows = async () => {
    if (!user || previewRows.length === 0) return;
    setPublishing(true);
    try {
      const now = new Date().toISOString();
      let count = 0;
      for (const row of previewRows.slice(0, 60)) {
        const id = makeSafeId('grd');
        const payload = {
          siswaId: row.nisn || user.uid,
          nisn: row.nisn,
          siswaNama: row.siswaNama,
          kelas: row.kelas,
          mapel: row.mapel,
          semester: row.semester,
          nilaiHarian: row.nilaiHarian,
          nilaiPTS: row.nilaiPTS,
          nilaiPAS: row.nilaiPAS,
          nilaiAkhir: row.nilaiAkhir,
          predikat: row.predikat,
          guruNama: profile?.nama || 'Guru SMAN 27',
          diumumkan: true,
          keterangan: row.keterangan,
          ownerId: user.uid,
          updatedAt: now,
        };
        await Promise.all([
          setDoc(doc(db, 'grades', id), payload),
          setDoc(doc(db, 'grade_announcements', id), payload),
        ]);
        count += 1;
      }
      setPreviewRows([]);
      setTab('pengumuman');
      showToast(
        'Pengumuman Nilai Dipublikasikan',
        `${count} data nilai mapel berhasil disimpan & dapat diakses siswa via NISN.`,
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'grade_announcements', true);
      showToast('Akses Ditolak', 'Pastikan Anda masuk sebagai Guru/Admin untuk mengunggah pengumuman nilai.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const printStudent = ranked.find((r) => r.nama === selectedStudentPrint);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">
            {nisnSession ? `Pengumuman Nilai — ${nisnSession.nama}` : 'Pengumuman Nilai & Raport Digital'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {nisnSession
              ? `NISN: ${nisnSession.nisn} · Kelas ${nisnSession.kelas} · Lihat nilai per mata pelajaran dan cetak E-Raport PDF.`
              : 'Upload pengumuman nilai tiap mapel via Template Excel, hitung otomatis, ranking kelas, dan cetak raport PDF.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setTab('pengumuman')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'pengumuman'
                  ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Nilai per Mapel
            </button>
            <button
              onClick={() => setTab('ranking')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'ranking'
                  ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Ranking & Raport
            </button>
            {canEdit && (
              <button
                onClick={() => setTab('upload')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'upload'
                    ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Upload Excel Mapel
              </button>
            )}
          </div>
          {!nisnSession && (
            <button
              onClick={() => exportToExcel(scopedGrades as unknown as Record<string, unknown>[], 'Nilai_Raport_SMAN27')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Excel
            </button>
          )}
        </div>
      </div>

      {/* TAB: UPLOAD EXCEL NILAI PER MAPEL */}
      {tab === 'upload' && canEdit && (
        <div className="space-y-5 no-print">
          <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-[#C8A045]" />
                  Template & Upload Pengumuman Nilai Excel per Mapel
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Unduh template resmi Excel (.xlsx), isi nilai siswa lengkap dengan NISN, lalu unggah kembali agar nilai langsung diumumkan ke portal siswa.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Mata Pelajaran</label>
                <input
                  value={templateMapel}
                  onChange={(e) => setTemplateMapel(e.target.value)}
                  placeholder="Contoh: Matematika"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Kelas Default</label>
                <input
                  value={templateKelas}
                  onChange={(e) => setTemplateKelas(e.target.value)}
                  placeholder="Contoh: XI IPA 1"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => downloadGradeTemplateExcel(templateMapel, templateKelas)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#C8A045] bg-[#C8A045]/10 hover:bg-[#C8A045]/20 text-[#0B1F3A] dark:text-[#DFBA62] px-4 py-2.5 text-xs font-bold cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                Unduh Template Excel (.xlsx)
              </button>
            </div>

            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#C8A045] bg-slate-50 dark:bg-[#091525] p-8 text-center cursor-pointer transition-colors">
              <Upload className="w-8 h-8 text-[#C8A045] mb-2" />
              <span className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                Unggah File Pengumuman Nilai Excel (.xlsx / .csv)
              </span>
              <span className="text-xs text-slate-500 mt-1">
                Kolom otomatis dibaca: NISN, Nama Siswa, Kelas, Mapel, Semester, Nilai Harian, PTS, PAS, Keterangan
              </span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleImportGradeExcel}
              />
            </label>

            {previewRows.length > 0 && (
              <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    Pratinjau {previewRows.length} Baris Nilai Siap Diumumkan
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPreviewRows([])}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      onClick={publishPreviewRows}
                      disabled={publishing}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <Megaphone className="w-3.5 h-3.5" />
                      {publishing ? 'Mempublikasikan...' : 'Publikasikan Pengumuman Nilai'}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2 pr-3">NISN</th>
                        <th className="py-2 pr-3">Nama Siswa</th>
                        <th className="py-2 pr-3">Kelas</th>
                        <th className="py-2 pr-3">Mapel</th>
                        <th className="py-2 pr-3 text-right">Harian</th>
                        <th className="py-2 pr-3 text-right">PTS</th>
                        <th className="py-2 pr-3 text-right">PAS</th>
                        <th className="py-2 pr-3 text-right">Akhir</th>
                        <th className="py-2">Predikat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {previewRows.map((r, i) => (
                        <tr key={`${r.nisn}-${r.siswaNama}-${i}`}>
                          <td className="py-2 pr-3 font-mono tabular-nums">{r.nisn || '-'}</td>
                          <td className="py-2 pr-3 font-semibold">{r.siswaNama}</td>
                          <td className="py-2 pr-3">{r.kelas}</td>
                          <td className="py-2 pr-3">{r.mapel}</td>
                          <td className="py-2 pr-3 text-right tabular-nums">{r.nilaiHarian}</td>
                          <td className="py-2 pr-3 text-right tabular-nums">{r.nilaiPTS}</td>
                          <td className="py-2 pr-3 text-right tabular-nums">{r.nilaiPAS}</td>
                          <td className="py-2 pr-3 text-right font-mono font-bold tabular-nums">{r.nilaiAkhir}</td>
                          <td className="py-2 font-bold">{r.predikat}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MANUAL INPUT (Teachers/Admin) */}
      {canEdit && tab !== 'upload' && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 grid sm:grid-cols-3 lg:grid-cols-8 gap-2.5 no-print"
        >
          <input placeholder="NISN" value={form.nisn} onChange={(e) => setForm({ ...form, nisn: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs tabular-nums" />
          <input required placeholder="Nama Siswa" value={form.siswaNama} onChange={(e) => setForm({ ...form, siswaNama: e.target.value })} className="lg:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
          <input required placeholder="Mapel" value={form.mapel} onChange={(e) => setForm({ ...form, mapel: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
          <input type="number" min={0} max={100} placeholder="Harian" value={form.nilaiHarian} onChange={(e) => setForm({ ...form, nilaiHarian: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs tabular-nums" />
          <input type="number" min={0} max={100} placeholder="PTS" value={form.nilaiPTS} onChange={(e) => setForm({ ...form, nilaiPTS: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs tabular-nums" />
          <input type="number" min={0} max={100} placeholder="PAS" value={form.nilaiPAS} onChange={(e) => setForm({ ...form, nilaiPAS: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs tabular-nums" />
          <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Umumkan
          </button>
        </form>
      )}

      {/* Printable Raport PDF */}
      {printStudent && (
        <div className="print-area rounded-2xl bg-white text-[#0B1F3A] border-2 border-[#0B1F3A] p-8 space-y-5">
          <div className="flex items-center justify-between border-b-2 border-[#C8A045] pb-4">
            <div className="flex items-center gap-3">
              <SchoolCrest className="w-12 h-12" />
              <div>
                <p className="text-xs font-semibold text-[#A57F2A]">LAPORAN HASIL BELAJAR (E-RAPORT)</p>
                <h2 className="text-xl font-extrabold">SMAN 27 GARUT</h2>
                <p className="text-xs text-slate-600">Semester Ganjil 2026/2027 · Kec. Cibalong, Kab. Garut</p>
              </div>
            </div>
            <div className="text-right text-xs">
              <p className="font-bold text-sm">{printStudent.nama}</p>
              {printStudent.nisn && <p className="font-mono">NISN: {printStudent.nisn}</p>}
              <p>Kelas: {printStudent.kelas}</p>
              <p>Rata-rata: <strong>{printStudent.avg}</strong></p>
            </div>
          </div>

          <table className="w-full text-sm border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-3 py-2 text-left">Mata Pelajaran</th>
                <th className="border border-slate-300 px-3 py-2 text-right">Harian</th>
                <th className="border border-slate-300 px-3 py-2 text-right">PTS</th>
                <th className="border border-slate-300 px-3 py-2 text-right">PAS</th>
                <th className="border border-slate-300 px-3 py-2 text-right">Nilai Akhir</th>
                <th className="border border-slate-300 px-3 py-2 text-center">Predikat</th>
              </tr>
            </thead>
            <tbody>
              {printStudent.items.map((it) => (
                <tr key={it.id}>
                  <td className="border border-slate-300 px-3 py-2">{it.mapel}</td>
                  <td className="border border-slate-300 px-3 py-2 text-right tabular-nums">{it.nilaiHarian}</td>
                  <td className="border border-slate-300 px-3 py-2 text-right tabular-nums">{it.nilaiPTS}</td>
                  <td className="border border-slate-300 px-3 py-2 text-right tabular-nums">{it.nilaiPAS}</td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-bold tabular-nums">{it.nilaiAkhir}</td>
                  <td className="border border-slate-300 px-3 py-2 text-center font-bold">{it.predikat}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-between items-center pt-4 no-print">
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] text-white px-4 py-2 text-xs font-semibold cursor-pointer">
              <Printer className="w-4 h-4" /> Cetak Raport PDF
            </button>
            <button onClick={() => setSelectedStudentPrint(null)} className="text-xs text-slate-500 cursor-pointer">Tutup</button>
          </div>
        </div>
      )}

      {/* TAB: PENGUMUMAN NILAI PER MAPEL */}
      {tab === 'pengumuman' && (
        <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4 no-print">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#C8A045]" />
              <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">
                Pengumuman Nilai per Mata Pelajaran
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {mapelList.map((m) => (
                <button
                  key={m}
                  onClick={() => setFilterMapel(m)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer border ${
                    filterMapel === m
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] dark:bg-[#C8A045] dark:text-[#071426] dark:border-[#C8A045]'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {filteredGrades.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Belum ada pengumuman nilai untuk filter/NISN ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Mapel</th>
                    <th className="py-2 pr-3">Siswa / NISN</th>
                    <th className="py-2 pr-3">Kelas</th>
                    <th className="py-2 pr-3 text-right">Harian</th>
                    <th className="py-2 pr-3 text-right">PTS</th>
                    <th className="py-2 pr-3 text-right">PAS</th>
                    <th className="py-2 pr-3 text-right">Nilai Akhir</th>
                    <th className="py-2">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredGrades.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-semibold text-[#A57F2A] dark:text-[#DFBA62]">{g.mapel}</td>
                      <td className="py-2.5 pr-3">
                        <span className="font-semibold text-[#0B1F3A] dark:text-white block">{g.siswaNama}</span>
                        {g.nisn && <span className="font-mono text-[11px] text-slate-500 tabular-nums">{g.nisn}</span>}
                      </td>
                      <td className="py-2.5 pr-3 text-xs">{g.kelas}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-xs tabular-nums">{g.nilaiHarian}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-xs tabular-nums">{g.nilaiPTS}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-xs tabular-nums">{g.nilaiPAS}</td>
                      <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {g.nilaiAkhir} ({g.predikat})
                      </td>
                      <td className="py-2.5 text-xs text-slate-600 dark:text-slate-300">
                        {g.keterangan || 'Diumumkan'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: RANKING KELAS */}
      {tab === 'ranking' && (
        <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 no-print">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="w-5 h-5 text-[#C8A045]" />
            <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">Ranking Siswa & Cetak Raport</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Rank</th>
                  <th className="py-2 pr-3">Nama Siswa</th>
                  <th className="py-2 pr-3">Kelas</th>
                  <th className="py-2 pr-3 text-right">Mapel</th>
                  <th className="py-2 pr-3 text-right">Rata-rata</th>
                  <th className="py-2 text-right">Raport</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ranked.map((r, i) => (
                  <tr key={r.nama}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-[#A57F2A] dark:text-[#DFBA62] tabular-nums">#{i + 1}</td>
                    <td className="py-2.5 pr-3 font-semibold text-[#0B1F3A] dark:text-white">
                      {r.nama}
                      {r.nisn && <span className="block font-mono text-[11px] font-normal text-slate-500">{r.nisn}</span>}
                    </td>
                    <td className="py-2.5 pr-3">{r.kelas}</td>
                    <td className="py-2.5 pr-3 text-right tabular-nums">{r.count}</td>
                    <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums">{r.avg}</td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => setSelectedStudentPrint(r.nama)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] dark:text-[#DFBA62] hover:underline cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" /> Cetak PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

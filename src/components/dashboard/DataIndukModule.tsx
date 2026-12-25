import React, { useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { Download, ImagePlus, Plus, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import type {
  SchoolClassItem,
  StudentItem,
  SubjectItem,
  TeacherItem,
} from '../../types/school';
import { exportToExcel, parseExcelFile } from '../../utils/excel';
import {
  compressImageToDataUrl,
  uploadImageWithFallback,
  validateImageFile,
} from '../../utils/imageUpload';

interface DataIndukProps {
  students: StudentItem[];
  teachers: TeacherItem[];
  classes: SchoolClassItem[];
  subjects: SubjectItem[];
}

export function DataIndukModule({ students, teachers, classes, subjects }: DataIndukProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<'siswa' | 'guru' | 'kelas' | 'mapel'>('siswa');
  const [search, setSearch] = useState('');

  // Quick add forms
  const [stuForm, setStuForm] = useState({ nis: '', nisn: '', nama: '', kelas: 'X IPA 1', jurusan: 'IPA' as 'IPA' | 'IPS' | 'Bahasa', jenisKelamin: 'L' as 'L' | 'P', teleponOrtu: '' });
  const [tchForm, setTchForm] = useState({ nip: '', nama: '', kategori: 'Guru' as 'Guru' | 'TU / Tendik', mapel: '', email: '', jabatan: 'Guru' });
  const [tchPhotoFile, setTchPhotoFile] = useState<File | null>(null);
  const [tchPhotoPreview, setTchPhotoPreview] = useState('');
  const [clsForm, setClsForm] = useState({ nama: '', tingkat: 'X' as 'X' | 'XI' | 'XII', jurusan: 'IPA' as 'IPA' | 'IPS' | 'Bahasa', waliKelas: '' });
  const [sbjForm, setSbjForm] = useState({ kode: '', nama: '', jurusan: 'Umum' as 'Umum' | 'IPA' | 'IPS' | 'Bahasa', kkm: '75', guruPengampu: '' });

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId('stu');
      await setDoc(doc(db, 'students', id), {
        ...stuForm,
        alamat: 'Cibalong, Garut',
        status: 'aktif',
        ownerId: user.uid,
      });
      setStuForm({ nis: '', nisn: '', nama: '', kelas: 'X IPA 1', jurusan: 'IPA', jenisKelamin: 'L', teleponOrtu: '' });
      showToast('Siswa Ditambahkan', 'Data siswa tersimpan real-time ke Firestore.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'students', true);
      showToast('Gagal Menambah', 'Pastikan Anda memiliki hak akses staf/admin.', 'error');
    }
  };

  const handleTeacherPhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file, false, 3);
    if (err) {
      showToast('Format Harus JPG', err, 'error');
      e.target.value = '';
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file, {
        maxWidth: 360,
        maxHeight: 360,
        quality: 0.72,
        maxBytes: 115000,
      });
      setTchPhotoFile(file);
      setTchPhotoPreview(compressed);
    } catch {
      showToast('Gagal Memuat Foto', 'File foto JPG tidak dapat dibaca.', 'error');
    }
  };

  const handleUpdateExistingTeacherPhoto = async (
    teacher: TeacherItem,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const err = validateImageFile(file, false, 3);
    if (err) {
      showToast('Format Harus JPG', err, 'error');
      e.target.value = '';
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file, {
        maxWidth: 360,
        maxHeight: 360,
        quality: 0.72,
        maxBytes: 115000,
      });
      const fotoUrl = await uploadImageWithFallback(
        file,
        `staff/${teacher.id}.jpg`,
        compressed,
        true,
        118000
      );
      await setDoc(
        doc(db, 'staff_public', teacher.id),
        {
          nip: teacher.nip,
          nama: teacher.nama,
          kategori: teacher.kategori || 'Guru',
          mapel: teacher.mapel,
          jabatan: teacher.jabatan,
          kelasWali: teacher.kelasWali || '',
          fotoUrl,
          ownerId: user.uid,
        },
        { merge: true }
      );
      await setDoc(
        doc(db, 'teachers', teacher.id),
        {
          ...teacher,
          kategori: teacher.kategori || 'Guru',
          fotoUrl,
          ownerId: teacher.ownerId || user.uid,
        },
        { merge: true }
      );
      showToast('Foto JPG Diperbarui', `Foto ${teacher.nama} telah diperbarui dan tampil di halaman publik.`, 'success');
    } catch (err2) {
      handleFirestoreError(err2, OperationType.UPDATE, `staff_public/${teacher.id}`, true);
      showToast('Gagal Mengunggah Foto', 'Pastikan Anda masuk sebagai Admin/Staf sekolah.', 'error');
    }
    e.target.value = '';
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId(tchForm.kategori === 'TU / Tendik' ? 'tu' : 'tch');
      let fotoUrl = tchPhotoPreview;
      if (tchPhotoFile) {
        fotoUrl = await uploadImageWithFallback(
          tchPhotoFile,
          `staff/${id}.jpg`,
          tchPhotoPreview,
          true,
          118000
        );
      }
      await setDoc(doc(db, 'teachers', id), {
        ...tchForm,
        telepon: '',
        fotoUrl,
        ownerId: user.uid,
      });
      await setDoc(doc(db, 'staff_public', id), {
        nip: tchForm.nip,
        nama: tchForm.nama,
        kategori: tchForm.kategori,
        mapel: tchForm.mapel,
        jabatan: tchForm.jabatan,
        fotoUrl,
        ownerId: user.uid,
      });
      setTchForm({ nip: '', nama: '', kategori: 'Guru', mapel: '', email: '', jabatan: 'Guru' });
      setTchPhotoFile(null);
      setTchPhotoPreview('');
      showToast('Data Disimpan', 'Data Guru / TU beserta foto JPG tersimpan & tampil di direktori publik.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'teachers', true);
      showToast('Akses Ditolak', 'Hanya Admin yang dapat menambah data guru/TU.', 'error');
    }
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId('cls');
      await setDoc(doc(db, 'classes', id), {
        ...clsForm,
        kapasitas: 36,
        jumlahSiswa: 0,
        ownerId: user.uid,
      });
      setClsForm({ nama: '', tingkat: 'X', jurusan: 'IPA', waliKelas: '' });
      showToast('Kelas Ditambahkan', 'Rombel baru berhasil dibuat.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'classes', true);
      showToast('Gagal Menambah', 'Periksa hak akses Anda.', 'error');
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId('sbj');
      await setDoc(doc(db, 'subjects', id), {
        ...sbjForm,
        kkm: Number(sbjForm.kkm) || 75,
        ownerId: user.uid,
      });
      setSbjForm({ kode: '', nama: '', jurusan: 'Umum', kkm: '75', guruPengampu: '' });
      showToast('Mapel Ditambahkan', 'Mata pelajaran baru berhasil disimpan.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'subjects', true);
      showToast('Gagal Menambah', 'Periksa hak akses Anda.', 'error');
    }
  };

  const handleDelete = async (col: string, id: string, label: string) => {
    try {
      await deleteDoc(doc(db, col, id));
      if (col === 'teachers') {
        try {
          await deleteDoc(doc(db, 'staff_public', id));
        } catch {
          // ignore if public doc absent
        }
      }
      showToast('Data Dihapus', `${label} berhasil dihapus.`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${col}/${id}`, true);
      showToast('Akses Ditolak', 'Hanya Admin yang dapat menghapus data induk.', 'error');
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    try {
      const rows = await parseExcelFile(file);
      let imported = 0;
      for (const r of rows.slice(0, 20)) {
        const nama = String(r.Nama || r.nama || '').trim();
        if (!nama) continue;
        const id = makeSafeId('stu_xl');
        await setDoc(doc(db, 'students', id), {
          nis: String(r.NIS || r.nis || `26${imported}`),
          nisn: String(r.NISN || r.nisn || `0099${imported}`),
          nama,
          kelas: String(r.Kelas || r.kelas || 'X IPA 1'),
          jurusan: (['IPA', 'IPS', 'Bahasa'].includes(String(r.Jurusan)) ? String(r.Jurusan) : 'IPA') as 'IPA' | 'IPS' | 'Bahasa',
          jenisKelamin: String(r.JK || 'L') === 'P' ? 'P' : 'L',
          teleponOrtu: String(r.TeleponOrtu || ''),
          alamat: String(r.Alamat || 'Cibalong, Garut'),
          status: 'aktif',
          ownerId: user.uid,
        });
        imported += 1;
      }
      showToast('Import Excel Berhasil', `${imported} data siswa berhasil diimpor ke Firestore.`, 'success');
    } catch {
      showToast('Import Gagal', 'Pastikan format file .xlsx memiliki kolom Nama, NIS, NISN, Kelas, Jurusan.', 'error');
    }
    e.target.value = '';
  };

  const q = search.toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">Data Induk Sekolah</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            CRUD Siswa, Guru, Kelas (X, XI, XII), Mata Pelajaran, serta Import & Export Excel.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:border-[#C8A045]">
            <Upload className="w-3.5 h-3.5 text-[#C8A045]" />
            Import Excel
            <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleImportExcel} />
          </label>
          <button
            onClick={() => {
              if (tab === 'siswa') exportToExcel(students as unknown as Record<string, unknown>[], 'Data_Siswa_SMAN27');
              if (tab === 'guru') exportToExcel(teachers as unknown as Record<string, unknown>[], 'Data_Guru_SMAN27');
              if (tab === 'kelas') exportToExcel(classes as unknown as Record<string, unknown>[], 'Data_Kelas_SMAN27');
              if (tab === 'mapel') exportToExcel(subjects as unknown as Record<string, unknown>[], 'Data_Mapel_SMAN27');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Excel
          </button>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 self-start">
          {[
            { id: 'siswa', label: `Siswa (${students.length})` },
            { id: 'guru', label: `Guru & TU (${teachers.length})` },
            { id: 'kelas', label: `Kelas (${classes.length})` },
            { id: 'mapel', label: `Mapel (${subjects.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as 'siswa' | 'guru' | 'kelas' | 'mapel')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, NIS, NIP, atau kelas..."
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2 text-xs w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
        />
      </div>

      {/* Forms + Tables */}
      <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 space-y-5">
        {tab === 'siswa' && (
          <>
            <form onSubmit={handleAddStudent} className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pb-4 border-b border-slate-200 dark:border-slate-800">
              <input required placeholder="NIS" value={stuForm.nis} onChange={(e) => setStuForm({ ...stuForm, nis: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <input required placeholder="NISN" value={stuForm.nisn} onChange={(e) => setStuForm({ ...stuForm, nisn: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <input required placeholder="Nama Lengkap" value={stuForm.nama} onChange={(e) => setStuForm({ ...stuForm, nama: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <input required placeholder="Kelas (XI IPA 1)" value={stuForm.kelas} onChange={(e) => setStuForm({ ...stuForm, kelas: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <select value={stuForm.jurusan} onChange={(e) => setStuForm({ ...stuForm, jurusan: e.target.value as 'IPA' | 'IPS' | 'Bahasa' })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-xs">
                <option value="IPA">IPA</option><option value="IPS">IPS</option><option value="Bahasa">Bahasa</option>
              </select>
              <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Tambah
              </button>
            </form>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">NIS / NISN</th>
                    <th className="py-2 pr-3">Nama</th>
                    <th className="py-2 pr-3">Kelas</th>
                    <th className="py-2 pr-3">Jurusan</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {students.filter((s) => s.nama.toLowerCase().includes(q) || s.kelas.toLowerCase().includes(q) || s.nisn.includes(q)).map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-mono text-xs tabular-nums">{s.nis} · {s.nisn}</td>
                      <td className="py-2.5 pr-3 font-semibold text-[#0B1F3A] dark:text-white">{s.nama}</td>
                      <td className="py-2.5 pr-3">{s.kelas}</td>
                      <td className="py-2.5 pr-3">{s.jurusan}</td>
                      <td className="py-2.5 pr-3 capitalize text-xs text-emerald-700 dark:text-emerald-400">{s.status}</td>
                      <td className="py-2.5 text-right">
                        <button onClick={() => handleDelete('students', s.id, s.nama)} className="text-rose-500 hover:text-rose-700 cursor-pointer"><Trash2 className="w-4 h-4 inline" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'guru' && (
          <>
            <form onSubmit={handleAddTeacher} className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                <select
                  value={tchForm.kategori}
                  onChange={(e) => setTchForm({ ...tchForm, kategori: e.target.value as 'Guru' | 'TU / Tendik' })}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-xs"
                >
                  <option value="Guru">Guru</option>
                  <option value="TU / Tendik">TU / Tendik</option>
                </select>
                <input required placeholder="NIP" value={tchForm.nip} onChange={(e) => setTchForm({ ...tchForm, nip: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <input required placeholder="Nama Lengkap & Gelar" value={tchForm.nama} onChange={(e) => setTchForm({ ...tchForm, nama: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <input required placeholder={tchForm.kategori === 'Guru' ? 'Mata Pelajaran' : 'Bidang Tugas TU'} value={tchForm.mapel} onChange={(e) => setTchForm({ ...tchForm, mapel: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <input required placeholder="Jabatan" value={tchForm.jabatan} onChange={(e) => setTchForm({ ...tchForm, jabatan: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Tambah
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {tchPhotoPreview && (
                  <img src={tchPhotoPreview} alt="Preview Foto Guru" className="w-10 h-10 rounded-full object-cover border border-[#C8A045]" />
                )}
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#C8A045] bg-[#C8A045]/10 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] dark:text-[#DFBA62] cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  {tchPhotoFile ? `Foto: ${tchPhotoFile.name}` : 'Upload Foto JPG (Guru / TU)'}
                  <input type="file" accept="image/jpeg,.jpg,.jpeg" className="hidden" onChange={handleTeacherPhotoPick} />
                </label>
                <span className="text-[11px] text-slate-500">
                  Format .jpg/.jpeg (maks. 3 MB). Otomatis tampil di menu publik Guru & Tendik.
                </span>
              </div>
            </form>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Foto</th>
                    <th className="py-2 pr-3">NIP</th>
                    <th className="py-2 pr-3">Nama</th>
                    <th className="py-2 pr-3">Kategori</th>
                    <th className="py-2 pr-3">Mapel / Bidang</th>
                    <th className="py-2 pr-3">Jabatan</th>
                    <th className="py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {teachers.filter((t) => t.nama.toLowerCase().includes(q) || t.mapel.toLowerCase().includes(q) || t.jabatan.toLowerCase().includes(q)).map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 pr-3">
                        <label title="Klik untuk ganti foto JPG" className="relative inline-block cursor-pointer group">
                          {t.fotoUrl ? (
                            <img src={t.fotoUrl} alt={t.nama} className="w-9 h-9 rounded-full object-cover object-top border border-slate-200 dark:border-slate-700" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[#0B1F3A] text-[#DFBA62] flex items-center justify-center text-[11px] font-bold">
                              {t.nama.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#C8A045] text-[#071426] flex items-center justify-center opacity-90 group-hover:opacity-100">
                            <ImagePlus className="w-2.5 h-2.5" />
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,.jpg,.jpeg"
                            className="hidden"
                            onChange={(e) => handleUpdateExistingTeacherPhoto(t, e)}
                          />
                        </label>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-xs tabular-nums">{t.nip}</td>
                      <td className="py-2.5 pr-3 font-semibold text-[#0B1F3A] dark:text-white">{t.nama}</td>
                      <td className="py-2.5 pr-3 text-xs">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium">
                          {t.kategori || 'Guru'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">{t.mapel}</td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600 dark:text-slate-300">{t.jabatan}</td>
                      <td className="py-2.5 text-right">
                        <button onClick={() => handleDelete('teachers', t.id, t.nama)} className="text-rose-500 hover:text-rose-700 cursor-pointer"><Trash2 className="w-4 h-4 inline" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'kelas' && (
          <>
            <form onSubmit={handleAddClass} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pb-4 border-b border-slate-200 dark:border-slate-800">
              <input required placeholder="Nama Kelas (X IPA 2)" value={clsForm.nama} onChange={(e) => setClsForm({ ...clsForm, nama: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <select value={clsForm.tingkat} onChange={(e) => setClsForm({ ...clsForm, tingkat: e.target.value as 'X' | 'XI' | 'XII' })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-xs">
                <option value="X">Kelas X</option><option value="XI">Kelas XI</option><option value="XII">Kelas XII</option>
              </select>
              <select value={clsForm.jurusan} onChange={(e) => setClsForm({ ...clsForm, jurusan: e.target.value as 'IPA' | 'IPS' | 'Bahasa' })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-xs">
                <option value="IPA">IPA</option><option value="IPS">IPS</option><option value="Bahasa">Bahasa</option>
              </select>
              <input required placeholder="Wali Kelas" value={clsForm.waliKelas} onChange={(e) => setClsForm({ ...clsForm, waliKelas: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Tambah
              </button>
            </form>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {classes.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between">
                  <div>
                    <p className="text-xs text-[#A57F2A] dark:text-[#DFBA62] font-medium">Tingkat {c.tingkat} · {c.jurusan}</p>
                    <p className="text-base font-bold text-[#0B1F3A] dark:text-white mt-0.5">{c.nama}</p>
                    <p className="text-xs text-slate-500 mt-1">Wali: {c.waliKelas}</p>
                    <p className="text-xs font-mono mt-2 tabular-nums">{c.jumlahSiswa} / {c.kapasitas} siswa</p>
                  </div>
                  <button onClick={() => handleDelete('classes', c.id, c.nama)} className="text-rose-500 hover:text-rose-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'mapel' && (
          <>
            <form onSubmit={handleAddSubject} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pb-4 border-b border-slate-200 dark:border-slate-800">
              <input required placeholder="Kode (MTK)" value={sbjForm.kode} onChange={(e) => setSbjForm({ ...sbjForm, kode: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <input required placeholder="Nama Mapel" value={sbjForm.nama} onChange={(e) => setSbjForm({ ...sbjForm, nama: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <select value={sbjForm.jurusan} onChange={(e) => setSbjForm({ ...sbjForm, jurusan: e.target.value as 'Umum' | 'IPA' | 'IPS' | 'Bahasa' })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-xs">
                <option value="Umum">Umum</option><option value="IPA">IPA</option><option value="IPS">IPS</option><option value="Bahasa">Bahasa</option>
              </select>
              <input type="number" placeholder="KKM" value={sbjForm.kkm} onChange={(e) => setSbjForm({ ...sbjForm, kkm: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Tambah
              </button>
            </form>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Kode</th>
                    <th className="py-2 pr-3">Mata Pelajaran</th>
                    <th className="py-2 pr-3">Jurusan</th>
                    <th className="py-2 pr-3 text-right">KKM</th>
                    <th className="py-2 text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {subjects.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs font-bold">{m.kode}</td>
                      <td className="py-2.5 pr-3 font-semibold text-[#0B1F3A] dark:text-white">{m.nama}</td>
                      <td className="py-2.5 pr-3">{m.jurusan}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{m.kkm}</td>
                      <td className="py-2.5 text-right">
                        <button onClick={() => handleDelete('subjects', m.id, m.nama)} className="text-rose-500 hover:text-rose-700 cursor-pointer"><Trash2 className="w-4 h-4 inline" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

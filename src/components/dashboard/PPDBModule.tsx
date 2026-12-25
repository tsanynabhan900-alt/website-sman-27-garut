import React, { useMemo, useState } from 'react';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Printer,
  Search,
  Upload,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { db, handleFirestoreError, makeSafeId, OperationType, storage } from '../../lib/firebase';
import type { PPDBRegistration } from '../../types/school';
import { exportToExcel } from '../../utils/excel';
import { SchoolCrest } from '../ui/Common';

interface PPDBModuleProps {
  registrations: PPDBRegistration[];
  standalone?: boolean;
  onBack?: () => void;
  onRequireLogin?: () => void;
}

export function PPDBModule({
  registrations,
  standalone = false,
  onBack,
  onRequireLogin,
}: PPDBModuleProps) {
  const { user, activeRole, isActualAdmin } = useAuth();
  const { showToast } = useToast();
  const isVerifier =
    isActualAdmin || ['ADMIN', 'KEPALA_SEKOLAH', 'OPERATOR_PPDB'].includes(activeRole);

  const [tab, setTab] = useState<'daftar' | 'cek' | 'ranking'>('daftar');
  const [searchNisn, setSearchNisn] = useState('');
  const [printItem, setPrintItem] = useState<PPDBRegistration | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    namaLengkap: '',
    nisn: '',
    asalSekolah: '',
    tanggalLahir: '2010-05-15',
    jenisKelamin: 'L' as 'L' | 'P',
    alamat: '',
    namaOrtu: '',
    teleponOrtu: '',
    jurusanPilihan: 'IPA' as 'IPA' | 'IPS' | 'Bahasa',
    nilaiRataRata: '88',
  });

  const [files, setFiles] = useState<{ kk?: File; akta?: File; foto?: File }>({});

  const ranked = useMemo(
    () => [...registrations].sort((a, b) => b.nilaiRataRata - a.nilaiRataRata),
    [registrations]
  );

  const foundRegistration = useMemo(() => {
    const q = searchNisn.trim().toLowerCase();
    if (!q) return null;
    return (
      registrations.find(
        (r) =>
          r.nisn.toLowerCase() === q ||
          r.noPendaftaran.toLowerCase() === q ||
          r.namaLengkap.toLowerCase().includes(q)
      ) || null
    );
  }, [registrations, searchNisn]);

  const uploadDoc = async (file: File | undefined, folder: string): Promise<string> => {
    if (!file || !user) return '';
    try {
      const storageRef = ref(storage, `ppdb/${user.uid}/${folder}_${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      return await getDownloadURL(storageRef);
    } catch {
      return `Tersimpan lokal: ${file.name}`;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Masuk Diperlukan', 'Silakan masuk dengan Google atau Email untuk mengirim formulir PPDB.', 'info');
      onRequireLogin?.();
      return;
    }
    if (!form.namaLengkap.trim() || form.nisn.trim().length < 5) {
      showToast('Data Belum Lengkap', 'Nama lengkap dan NISN wajib diisi dengan benar.', 'error');
      return;
    }

    setSaving(true);
    try {
      const id = makeSafeId('ppdb');
      const noPendaftaran = `PPDB2026-${String(registrations.length + 1).padStart(3, '0')}`;
      const [dokumenKK, dokumenAkta, fotoUrl] = await Promise.all([
        uploadDoc(files.kk, 'kk'),
        uploadDoc(files.akta, 'akta'),
        uploadDoc(files.foto, 'foto'),
      ]);

      const payload: PPDBRegistration = {
        id,
        noPendaftaran,
        namaLengkap: form.namaLengkap.trim(),
        nisn: form.nisn.trim(),
        asalSekolah: form.asalSekolah.trim() || '-',
        tanggalLahir: form.tanggalLahir,
        jenisKelamin: form.jenisKelamin,
        alamat: form.alamat.trim() || 'Cibalong, Garut',
        namaOrtu: form.namaOrtu.trim() || '-',
        teleponOrtu: form.teleponOrtu.trim() || '-',
        jurusanPilihan: form.jurusanPilihan,
        nilaiRataRata: Math.min(100, Math.max(0, Number(form.nilaiRataRata) || 0)),
        status: 'menunggu',
        dokumenKK,
        dokumenAkta,
        fotoUrl,
        ownerId: user.uid,
        createdAt: new Date().toISOString(),
      };

      const { id: docId, ...dataToSave } = payload;
      await setDoc(doc(db, 'ppdb', docId), dataToSave);
      setPrintItem(payload);
      showToast(
        'Pendaftaran Berhasil',
        `Nomor pendaftaran Anda: ${noPendaftaran}. Kartu peserta siap dicetak PDF.`,
        'success'
      );
      setForm({
        namaLengkap: '',
        nisn: '',
        asalSekolah: '',
        tanggalLahir: '2010-05-15',
        jenisKelamin: 'L',
        alamat: '',
        namaOrtu: '',
        teleponOrtu: '',
        jurusanPilihan: 'IPA',
        nilaiRataRata: '88',
      });
      setFiles({});
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'ppdb', true);
      showToast('Gagal Menyimpan', 'Periksa koneksi internet dan coba kirim kembali.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (item: PPDBRegistration, status: PPDBRegistration['status']) => {
    try {
      await updateDoc(doc(db, 'ppdb', item.id), { status });
      showToast('Status Diperbarui', `${item.namaLengkap} → ${status.toUpperCase()}`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `ppdb/${item.id}`, true);
      showToast('Akses Ditolak', 'Hanya Admin atau Operator PPDB yang dapat mengubah status.', 'error');
    }
  };

  const statusLabel = (s: PPDBRegistration['status']) => {
    switch (s) {
      case 'diterima':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
      case 'verifikasi':
        return 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300';
      case 'cadangan':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300';
      case 'ditolak':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300';
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  return (
    <div className={standalone ? 'min-h-screen bg-[#F4F6FA] dark:bg-[#07111F] p-4 sm:p-8' : ''}>
      <div className={standalone ? 'max-w-6xl mx-auto space-y-6' : 'space-y-6'}>
        {standalone && (
          <div className="flex items-center justify-between gap-4 no-print">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Beranda
            </button>
            <div className="flex items-center gap-2">
              <SchoolCrest className="w-8 h-8" />
              <span className="font-bold text-sm text-[#0B1F3A] dark:text-white">PPDB SMAN 27 GARUT</span>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
          <div>
            <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
              PPDB Online 2026/2027
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Pendaftaran daring, unggah berkas KK/Akta/Foto, cek kelulusan, ranking nilai otomatis, dan cetak kartu peserta PDF.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800">
              {[
                { id: 'daftar', label: 'Formulir Daftar' },
                { id: 'cek', label: 'Cek Kelulusan' },
                { id: 'ranking', label: 'Ranking & Data' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as 'daftar' | 'cek' | 'ranking')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    tab === t.id
                      ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Printable Kartu Peserta Modal/Banner */}
        {printItem && (
          <div className="print-area rounded-2xl bg-white text-[#0B1F3A] border-2 border-[#0B1F3A] p-6 sm:p-8 shadow-sm">
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#C8A045] pb-4">
              <div className="flex items-center gap-3">
                <SchoolCrest className="w-12 h-12" />
                <div>
                  <p className="text-xs font-semibold text-[#A57F2A]">PANITIA PPDB TAHUN AJARAN 2026/2027</p>
                  <h2 className="text-xl font-extrabold text-[#0B1F3A]">SMAN 27 GARUT</h2>
                  <p className="text-xs text-slate-600">Jl. Raya Cibalong, Kabupaten Garut, Jawa Barat</p>
                </div>
              </div>
              <QRCodeSVG value={`${printItem.noPendaftaran}|${printItem.nisn}`} size={72} />
            </div>

            <div className="mt-5 grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Nomor Pendaftaran</p>
                <p className="font-mono font-bold text-base">{printItem.noPendaftaran}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status Seleksi</p>
                <p className="font-bold uppercase text-[#A57F2A]">{printItem.status}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Nama Lengkap</p>
                <p className="font-bold">{printItem.namaLengkap}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">NISN / Asal Sekolah</p>
                <p className="font-semibold tabular-nums">
                  {printItem.nisn} · {printItem.asalSekolah}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Jurusan Pilihan</p>
                <p className="font-semibold">{printItem.jurusanPilihan}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Nilai Rata-rata Rapor</p>
                <p className="font-bold tabular-nums">{printItem.nilaiRataRata}</p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between no-print">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak Kartu Peserta (PDF)
              </button>
              <button
                onClick={() => setPrintItem(null)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Tutup Kartu
              </button>
            </div>
          </div>
        )}

        {/* TAB: FORM DAFTAR */}
        {tab === 'daftar' && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-6 no-print"
          >
            {!user && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-amber-900 dark:text-amber-200">
                  Masuk dengan akun Google atau Email terlebih dahulu agar bukti pendaftaran dan dokumen Anda tersimpan aman di Firebase.
                </p>
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="rounded-lg bg-[#0B1F3A] text-white px-4 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Masuk Sekarang
                </button>
              </div>
            )}

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Nama Lengkap *</label>
                <input
                  required
                  value={form.namaLengkap}
                  onChange={(e) => setForm({ ...form, namaLengkap: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  placeholder="Nama sesuai ijazah"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">NISN *</label>
                <input
                  required
                  value={form.nisn}
                  onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  placeholder="10 digit NISN"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Asal Sekolah (SMP/MTs) *</label>
                <input
                  required
                  value={form.asalSekolah}
                  onChange={(e) => setForm({ ...form, asalSekolah: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  placeholder="SMPN 1 Cibalong"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Tanggal Lahir</label>
                <input
                  type="date"
                  value={form.tanggalLahir}
                  onChange={(e) => setForm({ ...form, tanggalLahir: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Jenis Kelamin</label>
                <select
                  value={form.jenisKelamin}
                  onChange={(e) => setForm({ ...form, jenisKelamin: e.target.value as 'L' | 'P' })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Pilihan Jurusan</label>
                <select
                  value={form.jurusanPilihan}
                  onChange={(e) =>
                    setForm({ ...form, jurusanPilihan: e.target.value as 'IPA' | 'IPS' | 'Bahasa' })
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                >
                  <option value="IPA">IPA (MIPA)</option>
                  <option value="IPS">IPS (Sosial)</option>
                  <option value="Bahasa">Bahasa & Budaya</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Nilai Rata-rata Rapor (0–100)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={form.nilaiRataRata}
                  onChange={(e) => setForm({ ...form, nilaiRataRata: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Nama Orang Tua / Wali</label>
                <input
                  value={form.namaOrtu}
                  onChange={(e) => setForm({ ...form, namaOrtu: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  placeholder="Nama lengkap wali"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">No. Telepon / WhatsApp Ortu</label>
                <input
                  value={form.teleponOrtu}
                  onChange={(e) => setForm({ ...form, teleponOrtu: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  placeholder="0812xxxxxxxx"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-semibold mb-1.5">Alamat Lengkap</label>
                <input
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  placeholder="Desa, Kecamatan, Kabupaten Garut"
                />
              </div>
            </div>

            {/* Upload KK, Akta, Foto */}
            <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              {[
                { key: 'kk' as const, label: 'Upload Kartu Keluarga (KK)' },
                { key: 'akta' as const, label: 'Upload Akta Kelahiran' },
                { key: 'foto' as const, label: 'Upload Pas Foto 3×4' },
              ].map((u) => (
                <label
                  key={u.key}
                  className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#C8A045] p-4 text-center cursor-pointer transition-colors"
                >
                  <Upload className="w-5 h-5 text-[#C8A045] mb-1.5" />
                  <span className="text-xs font-semibold">{u.label}</span>
                  <span className="text-[11px] text-slate-500 mt-0.5 truncate max-w-full">
                    {files[u.key]?.name || 'PDF / JPG / PNG'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={(e) =>
                      setFiles((prev) => ({ ...prev, [u.key]: e.target.files?.[0] }))
                    }
                  />
                </label>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] hover:bg-[#122E54] dark:bg-[#C8A045] dark:hover:bg-[#b58f38] text-white dark:text-[#071426] font-semibold text-sm px-6 py-3 transition-colors cursor-pointer disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4" />
                {saving ? 'Menyimpan Pendaftaran...' : 'Kirim Pendaftaran PPDB'}
              </button>
            </div>
          </form>
        )}

        {/* TAB: CEK KELULUSAN */}
        {tab === 'cek' && (
          <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-6 no-print">
            <div className="max-w-lg">
              <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white">
                Cek Status Kelulusan PPDB
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Masukkan Nomor Pendaftaran (contoh: PPDB2026-001), NISN, atau nama lengkap.
              </p>
              <div className="relative mt-4">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchNisn}
                  onChange={(e) => setSearchNisn(e.target.value)}
                  placeholder="PPDB2026-001 atau 0098112201"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                />
              </div>
            </div>

            {foundRegistration ? (
              <div className="rounded-xl bg-slate-50 dark:bg-[#091525] border border-slate-200 dark:border-slate-700 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {foundRegistration.noPendaftaran}
                    </span>
                  </div>
                  <p className="text-lg font-bold text-[#0B1F3A] dark:text-white">
                    {foundRegistration.namaLengkap}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {foundRegistration.asalSekolah} · Jurusan {foundRegistration.jurusanPilihan} · Nilai{' '}
                    <span className="font-semibold tabular-nums">{foundRegistration.nilaiRataRata}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${statusLabel(
                      foundRegistration.status
                    )}`}
                  >
                    {foundRegistration.status}
                  </span>
                  <button
                    onClick={() => setPrintItem(foundRegistration)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Kartu PDF
                  </button>
                </div>
              </div>
            ) : searchNisn.trim() ? (
              <p className="text-sm text-slate-500">Data pendaftar tidak ditemukan.</p>
            ) : null}
          </div>
        )}

        {/* TAB: RANKING & DATA */}
        {tab === 'ranking' && (
          <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4 no-print">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-[#C8A045]" />
                <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">
                  Ranking Nilai Otomatis PPDB
                </h2>
              </div>
              <button
                onClick={() =>
                  exportToExcel(
                    ranked.map((r, i) => ({
                      Ranking: i + 1,
                      NoPendaftaran: r.noPendaftaran,
                      Nama: r.namaLengkap,
                      NISN: r.nisn,
                      AsalSekolah: r.asalSekolah,
                      Jurusan: r.jurusanPilihan,
                      Nilai: r.nilaiRataRata,
                      Status: r.status,
                    })),
                    'Ranking_PPDB_SMAN27_Garut'
                  )
                }
                className="rounded-lg border border-slate-300 dark:border-slate-700 hover:border-[#C8A045] px-3.5 py-1.5 text-xs font-semibold cursor-pointer self-start"
              >
                Export Excel
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-3">Rank</th>
                    <th className="py-2.5 pr-3">No. Daftar</th>
                    <th className="py-2.5 pr-3">Nama</th>
                    <th className="py-2.5 pr-3">Jurusan</th>
                    <th className="py-2.5 pr-3 text-right">Nilai</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ranked.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-3 font-mono font-bold tabular-nums text-[#A57F2A] dark:text-[#DFBA62]">
                        #{idx + 1}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs tabular-nums">{r.noPendaftaran}</td>
                      <td className="py-3 pr-3 font-semibold text-[#0B1F3A] dark:text-white">
                        {r.namaLengkap}
                        <span className="block text-[11px] font-normal text-slate-500">
                          {r.asalSekolah}
                        </span>
                      </td>
                      <td className="py-3 pr-3">{r.jurusanPilihan}</td>
                      <td className="py-3 pr-3 text-right font-mono font-bold tabular-nums">
                        {r.nilaiRataRata}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold capitalize ${statusLabel(
                            r.status
                          )}`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() => setPrintItem(r)}
                          className="text-xs font-medium text-[#0B1F3A] dark:text-[#DFBA62] hover:underline cursor-pointer"
                        >
                          Kartu
                        </button>
                        {isVerifier && (
                          <select
                            value={r.status}
                            onChange={(e) =>
                              updateStatus(r, e.target.value as PPDBRegistration['status'])
                            }
                            className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] text-[11px] px-1.5 py-0.5"
                          >
                            <option value="menunggu">Menunggu</option>
                            <option value="verifikasi">Verifikasi</option>
                            <option value="diterima">Diterima</option>
                            <option value="cadangan">Cadangan</option>
                            <option value="ditolak">Ditolak</option>
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

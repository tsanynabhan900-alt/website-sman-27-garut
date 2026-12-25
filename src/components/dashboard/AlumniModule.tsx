import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ArrowLeft,
  Briefcase,
  Download,
  GraduationCap,
  ImagePlus,
  MapPin,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { db, handleFirestoreError, makeSafeId, OperationType, storage } from '../../lib/firebase';
import type { AlumniItem } from '../../types/school';
import { exportToExcel } from '../../utils/excel';
import { SafeImage, SchoolCrest } from '../ui/Common';

interface AlumniModuleProps {
  alumni: AlumniItem[];
  standalone?: boolean;
  onBack?: () => void;
}

async function compressJpgToDataUrl(file: File, maxSize = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar JPG'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.readAsDataURL(file);
  });
}

export function AlumniModule({ alumni, standalone = false, onBack }: AlumniModuleProps) {
  const { user, activeRole, isActualAdmin } = useAuth();
  const { showToast } = useToast();
  const canModerate = isActualAdmin || ['ADMIN', 'KEPALA_SEKOLAH', 'GURU'].includes(activeRole);

  const [tab, setTab] = useState<'direktori' | 'form'>('direktori');
  const [search, setSearch] = useState('');
  const [filterJurusan, setFilterJurusan] = useState('Semua');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    namaLengkap: '',
    nisn: '',
    tahunLulus: '2025',
    jurusan: 'IPA' as AlumniItem['jurusan'],
    statusKegiatan: 'Kuliah' as AlumniItem['statusKegiatan'],
    instansi: '',
    kota: 'Garut',
    telepon: '',
    email: '',
    pesan: '',
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const isJpg =
      file.type === 'image/jpeg' || lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg');
    if (!isJpg) {
      showToast('Format Harus JPG', 'Mohon unggah foto alumni dengan format .jpg atau .jpeg.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast('Ukuran Terlalu Besar', 'Maksimal ukuran file foto JPG adalah 3 MB.', 'error');
      e.target.value = '';
      return;
    }
    setPhotoFile(file);
    try {
      const compressed = await compressJpgToDataUrl(file);
      setPhotoPreview(compressed);
    } catch {
      showToast('Gagal Memuat Pratinjau', 'File foto JPG tidak dapat dibaca.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaLengkap.trim() || form.tahunLulus.trim().length < 4) {
      showToast('Data Belum Lengkap', 'Nama lengkap dan tahun lulus wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      const id = makeSafeId('alm');
      let fotoUrl = photoPreview;

      if (photoFile && user) {
        try {
          const storageRef = ref(storage, `alumni/${id}.jpg`);
          await uploadBytes(storageRef, photoFile, { contentType: 'image/jpeg' });
          fotoUrl = await getDownloadURL(storageRef);
        } catch {
          // Keep compressed JPEG preview safely within Firestore rules limit (<= 120KB)
          fotoUrl = photoPreview.length <= 115000 ? photoPreview : '';
        }
      } else if (fotoUrl.length > 115000) {
        fotoUrl = '';
      }

      await setDoc(doc(db, 'alumni', id), {
        namaLengkap: form.namaLengkap.trim(),
        nisn: form.nisn.trim(),
        tahunLulus: form.tahunLulus.trim(),
        jurusan: form.jurusan,
        statusKegiatan: form.statusKegiatan,
        instansi: form.instansi.trim() || '-',
        kota: form.kota.trim() || 'Garut',
        telepon: form.telepon.trim(),
        email: form.email.trim(),
        pesan: form.pesan.trim() || 'Sukses selalu untuk adik-adik SMAN 27 Garut.',
        fotoUrl,
        ownerId: user?.uid || 'public_self',
        createdAt: new Date().toISOString(),
      });

      showToast(
        'Data Alumni Tersimpan',
        `Terima kasih ${form.namaLengkap}! Profil Anda kini tampil di direktori alumni.`,
        'success'
      );
      setForm({
        namaLengkap: '',
        nisn: '',
        tahunLulus: '2025',
        jurusan: 'IPA',
        statusKegiatan: 'Kuliah',
        instansi: '',
        kota: 'Garut',
        telepon: '',
        email: '',
        pesan: '',
      });
      setPhotoFile(null);
      setPhotoPreview('');
      setTab('direktori');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'alumni', true);
      showToast('Gagal Menyimpan', 'Periksa koneksi internet Anda lalu coba kirim ulang.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, nama: string) => {
    try {
      await deleteDoc(doc(db, 'alumni', id));
      showToast('Alumni Dihapus', `${nama} dihapus dari direktori.`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `alumni/${id}`, true);
      showToast('Akses Ditolak', 'Hanya staf/admin yang dapat menghapus data alumni.', 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return alumni.filter((a) => {
      const matchJ = filterJurusan === 'Semua' || a.jurusan === filterJurusan;
      const matchQ =
        !q ||
        a.namaLengkap.toLowerCase().includes(q) ||
        a.tahunLulus.includes(q) ||
        (a.instansi || '').toLowerCase().includes(q) ||
        (a.kota || '').toLowerCase().includes(q);
      return matchJ && matchQ;
    });
  }, [alumni, search, filterJurusan]);

  return (
    <div className={standalone ? 'min-h-screen bg-[#F4F6FA] dark:bg-[#07111F] p-4 sm:p-8' : ''}>
      <div className={standalone ? 'max-w-6xl mx-auto space-y-6' : 'space-y-6'}>
        {standalone && (
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Beranda
            </button>
            <div className="flex items-center gap-2">
              <SchoolCrest className="w-8 h-8" />
              <span className="font-bold text-sm text-[#0B1F3A] dark:text-white">
                ALUMNI SMAN 27 GARUT
              </span>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
              Data Alumni SMAN 27 Garut
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Direktori jejak lulusan dan formulir pengisian mandiri alumni lengkap dengan unggah foto JPG.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setTab('direktori')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'direktori'
                    ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Direktori ({alumni.length})
              </button>
              <button
                onClick={() => setTab('form')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'form'
                    ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Isi Form Mandiri
              </button>
            </div>

            {canModerate && (
              <button
                onClick={() =>
                  exportToExcel(
                    alumni.map((a) => ({
                      Nama: a.namaLengkap,
                      NISN: a.nisn || '-',
                      Angkatan: a.tahunLulus,
                      Jurusan: a.jurusan,
                      Status: a.statusKegiatan,
                      Instansi: a.instansi,
                      Kota: a.kota,
                      WhatsApp: a.telepon || '-',
                      Email: a.email || '-',
                      Pesan: a.pesan,
                    })),
                    'Data_Alumni_SMAN27_Garut'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:border-[#C8A045]"
              >
                <Download className="w-3.5 h-3.5 text-[#C8A045]" />
                Export Excel
              </button>
            )}
          </div>
        </div>

        {/* SELF-SERVICE FORM */}
        {tab === 'form' && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-6"
          >
            <div>
              <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white">
                Formulir Pendataan Alumni Mandiri
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Lengkapi data diri terbaru Anda dan unggah pas foto berformat JPG/JPEG agar terhubung dengan jejaring alumni sekolah.
              </p>
            </div>

            <div className="grid md:grid-cols-12 gap-6">
              {/* Upload Foto JPG */}
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold mb-2">Foto Profil Alumni (Format JPG) *</label>
                <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#C8A045] bg-slate-50 dark:bg-[#091525] p-5 text-center cursor-pointer transition-colors min-h-[240px]">
                  {photoPreview ? (
                    <div className="space-y-3 w-full">
                      <img
                        src={photoPreview}
                        alt="Pratinjau foto alumni"
                        className="w-32 h-32 mx-auto object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                      />
                      <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 truncate">
                        {photoFile?.name || 'Foto JPG siap diunggah'}
                      </p>
                      <span className="inline-block text-[11px] font-semibold text-[#A57F2A] dark:text-[#DFBA62]">
                        Ganti Foto JPG
                      </span>
                    </div>
                  ) : (
                    <>
                      <ImagePlus className="w-9 h-9 text-[#C8A045] mb-2" />
                      <span className="text-xs font-semibold text-[#0B1F3A] dark:text-white">
                        Klik untuk Pilih Foto JPG
                      </span>
                      <span className="text-[11px] text-slate-500 mt-1">
                        Khusus file .jpg / .jpeg (maks. 3 MB)
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept=".jpg,.jpeg,image/jpeg"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </label>
              </div>

              {/* Fields */}
              <div className="md:col-span-8 grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5">Nama Lengkap *</label>
                  <input
                    required
                    value={form.namaLengkap}
                    onChange={(e) => setForm({ ...form, namaLengkap: e.target.value })}
                    placeholder="Contoh: Dr. Ridwan Fauzi"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Tahun Lulus *</label>
                  <input
                    required
                    value={form.tahunLulus}
                    onChange={(e) => setForm({ ...form, tahunLulus: e.target.value })}
                    placeholder="2025"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">NISN (Opsional)</label>
                  <input
                    value={form.nisn}
                    onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                    placeholder="10 digit NISN"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Jurusan Sewaktu SMA</label>
                  <select
                    value={form.jurusan}
                    onChange={(e) => setForm({ ...form, jurusan: e.target.value as AlumniItem['jurusan'] })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2.5 text-sm"
                  >
                    <option value="IPA">IPA</option>
                    <option value="IPS">IPS</option>
                    <option value="Bahasa">Bahasa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Aktivitas Saat Ini</label>
                  <select
                    value={form.statusKegiatan}
                    onChange={(e) => setForm({ ...form, statusKegiatan: e.target.value as AlumniItem['statusKegiatan'] })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2.5 text-sm"
                  >
                    <option value="Kuliah">Kuliah</option>
                    <option value="Bekerja">Bekerja</option>
                    <option value="Wirausaha">Wirausaha</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Kampus / Perusahaan / Usaha</label>
                  <input
                    value={form.instansi}
                    onChange={(e) => setForm({ ...form, instansi: e.target.value })}
                    placeholder="Contoh: ITB / RSUD Garut"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Kota Domisili</label>
                  <input
                    value={form.kota}
                    onChange={(e) => setForm({ ...form, kota: e.target.value })}
                    placeholder="Garut / Bandung / Jakarta"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">No. WhatsApp (Privat - Admin)</label>
                  <input
                    value={form.telepon}
                    onChange={(e) => setForm({ ...form, telepon: e.target.value })}
                    placeholder="0812xxxxxxxx"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Email (Privat - Admin)</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="alumni@email.com"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5">Pesan / Kesan untuk Adik Kelas</label>
                  <textarea
                    rows={3}
                    value={form.pesan}
                    onChange={(e) => setForm({ ...form, pesan: e.target.value })}
                    placeholder="Tuliskan pengalaman inspiratif selama bersekolah di SMAN 27 Garut..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] hover:bg-[#122E54] dark:bg-[#C8A045] dark:hover:bg-[#b58f38] text-white dark:text-[#071426] font-semibold text-sm px-6 py-3 transition-colors cursor-pointer disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4" />
                {saving ? 'Menyimpan...' : 'Simpan Data Alumni'}
              </button>
            </div>
          </form>
        )}

        {/* DIRECTORY */}
        {tab === 'direktori' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, angkatan, kampus, atau kota..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                />
              </div>
              <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 self-start">
                {['Semua', 'IPA', 'IPS', 'Bahasa'].map((j) => (
                  <button
                    key={j}
                    onClick={() => setFilterJurusan(j)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      filterJurusan === j
                        ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {j}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start gap-4">
                      {a.fotoUrl ? (
                        <SafeImage
                          src={a.fotoUrl}
                          alt={a.namaLengkap}
                          className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-[#0B1F3A] text-[#DFBA62] flex items-center justify-center font-bold text-lg shrink-0">
                          {a.namaLengkap.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-[#A57F2A] dark:text-[#DFBA62] tabular-nums">
                          Angkatan {a.tahunLulus} · {a.jurusan}
                        </p>
                        <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white leading-snug truncate">
                          {a.namaLengkap}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-1">
                          {a.statusKegiatan === 'Kuliah' ? (
                            <GraduationCap className="w-3.5 h-3.5 text-[#C8A045] shrink-0" />
                          ) : (
                            <Briefcase className="w-3.5 h-3.5 text-[#C8A045] shrink-0" />
                          )}
                          <span className="truncate">{a.instansi}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" /> {a.kota}
                        </p>
                      </div>
                    </div>

                    {a.pesan && (
                      <p className="mt-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed italic">
                        “{a.pesan}”
                      </p>
                    )}
                  </div>

                  {canModerate && (
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 truncate">
                        {a.telepon || a.email || 'Kontak belum diisi'}
                      </span>
                      <button
                        onClick={() => handleDelete(a.id, a.namaLengkap)}
                        className="text-rose-500 hover:text-rose-700 cursor-pointer shrink-0 ml-2"
                        aria-label={`Hapus ${a.namaLengkap}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

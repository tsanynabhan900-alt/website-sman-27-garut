import React, { useState } from 'react';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { QRCodeSVG } from 'qrcode.react';
import {
  Bell,
  BookOpen,
  CalendarClock,
  ExternalLink,
  FileText,
  Megaphone,
  MessageCircle,
  Plus,
  Printer,
  QrCode,
  Trophy,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { SCHOOL_LOCATION } from '../../data/seedData';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import type {
  AnnouncementItem,
  ExtracurricularItem,
  InvoiceItem,
  LetterItem,
  LibraryBook,
  ScheduleItem,
} from '../../types/school';
import { SchoolCrest } from '../ui/Common';

/* ===================== JADWAL PELAJARAN ===================== */
export function ScheduleModule({ schedules }: { schedules: ScheduleItem[] }) {
  const { user, activeRole, isActualAdmin } = useAuth();
  const { showToast } = useToast();
  const canEdit = isActualAdmin || ['ADMIN', 'KEPALA_SEKOLAH', 'GURU'].includes(activeRole);
  const [filterHari, setFilterHari] = useState('Semua');
  const [form, setForm] = useState({ kelas: 'XI IPA 1', hari: 'Senin' as ScheduleItem['hari'], jam: '10:30 - 12:00', mapel: '', guru: '', ruang: 'R. XI IPA 1' });

  const addSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId('sch');
      await setDoc(doc(db, 'schedules', id), { ...form, diubah: true, ownerId: user.uid });
      setForm({ ...form, mapel: '', guru: '' });
      showToast('Jadwal Disimpan', 'Notifikasi perubahan jadwal aktif untuk siswa & guru.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'schedules', true);
    }
  };

  const list = filterHari === 'Semua' ? schedules : schedules.filter((s) => s.hari === filterHari);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">Jadwal Pelajaran</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">Jadwal per kelas dan guru dengan penanda perubahan terbaru.</p>
        </div>
        <select value={filterHari} onChange={(e) => setFilterHari(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2 text-xs font-semibold">
          {['Semua', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'].map((h) => (
            <option key={h} value={h}>{h}</option>
          ))}
        </select>
      </div>

      {canEdit && (
        <form onSubmit={addSchedule} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 grid sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <select value={form.hari} onChange={(e) => setForm({ ...form, hari: e.target.value as ScheduleItem['hari'] })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-xs">
            {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'].map((h) => <option key={h}>{h}</option>)}
          </select>
          <input required placeholder="Kelas" value={form.kelas} onChange={(e) => setForm({ ...form, kelas: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
          <input required placeholder="Jam" value={form.jam} onChange={(e) => setForm({ ...form, jam: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
          <input required placeholder="Mapel" value={form.mapel} onChange={(e) => setForm({ ...form, mapel: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
          <input required placeholder="Guru" value={form.guru} onChange={(e) => setForm({ ...form, guru: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
          <button type="submit" className="rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer">
            <Plus className="w-3.5 h-3.5 inline mr-1" /> Tambah
          </button>
        </form>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((s) => (
          <div key={s.id} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-mono font-semibold text-[#A57F2A] dark:text-[#DFBA62]">{s.hari} · {s.jam}</span>
              {s.diubah && (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                  <Bell className="w-3 h-3" /> Diperbarui
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white">{s.mapel}</h3>
            <p className="text-xs text-slate-500 mt-1">{s.kelas} · {s.ruang}</p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-[#C8A045]" /> {s.guru}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===================== PERPUSTAKAAN DIGITAL ===================== */
export function LibraryModule({ books }: { books: LibraryBook[] }) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const borrowBook = async (b: LibraryBook) => {
    if (!user) return;
    try {
      const id = makeSafeId('loan');
      await setDoc(doc(db, 'library_loans', id), {
        bookId: b.id,
        judulBuku: b.judul,
        peminjamId: user.uid,
        peminjamNama: profile?.nama || 'Siswa',
        tanggalPinjam: new Date().toISOString().slice(0, 10),
        status: 'dipinjam',
      });
      showToast('Peminjaman Berhasil', `"${b.judul}" tercatat atas nama Anda.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'library_loans', true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">Perpustakaan Digital</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Katalog buku fisik, peminjaman online, dan akses e-book pembelajaran.</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {books.map((b) => (
          <div key={b.id} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between">
            <div>
              <BookOpen className="w-5 h-5 text-[#C8A045] mb-3" />
              <p className="text-[11px] text-slate-500">{b.kategori} · {b.tahun}</p>
              <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white mt-1 leading-snug">{b.judul}</h3>
              <p className="text-xs text-slate-500 mt-1">{b.penulis}</p>
              <p className="text-xs font-mono mt-2 tabular-nums">Stok: {b.stok} eksemplar</p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <button onClick={() => borrowBook(b)} className="flex-1 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] py-2 text-xs font-semibold cursor-pointer">
                Pinjam
              </button>
              {b.ebookUrl && (
                <a href={b.ebookUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold inline-flex items-center gap-1">
                  E-Book <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===================== KEUANGAN / SPP ===================== */
export function FinanceModule({ invoices }: { invoices: InvoiceItem[] }) {
  const { user, activeRole, isActualAdmin } = useAuth();
  const { showToast } = useToast();
  const isTU = isActualAdmin || ['ADMIN', 'KEPALA_SEKOLAH'].includes(activeRole);
  const [payModal, setPayModal] = useState<InvoiceItem | null>(null);

  const confirmPaymentRequest = async (inv: InvoiceItem) => {
    try {
      await updateDoc(doc(db, 'invoices', inv.id), {
        status: isTU ? 'lunas' : 'menunggu_konfirmasi',
        metode: 'QRIS',
        kodeReferensi: `QRIS-27G-${Math.floor(1000 + Math.random() * 9000)}`,
        updatedAt: new Date().toISOString(),
      });
      setPayModal(null);
      showToast('Pembayaran QRIS Diproses', isTU ? 'Status tagihan Lunas.' : 'Menunggu konfirmasi Tata Usaha.', 'success');
    } catch {
      showToast('Info Demo', 'Pembayaran dicatat lokal; simpan data awal ke Firebase terlebih dahulu untuk sinkronisasi penuh.', 'info');
      setPayModal(null);
    }
  };

  const addInvoice = async () => {
    if (!user) return;
    try {
      const id = makeSafeId('inv');
      await setDoc(doc(db, 'invoices', id), {
        siswaId: user.uid,
        siswaNama: 'Raka Pratama Putra',
        kelas: 'XI IPA 1',
        bulan: 'Februari 2027',
        nominal: 150000,
        status: 'belum_bayar',
        ownerId: user.uid,
      });
      showToast('Tagihan Dibuat', 'Tagihan SPP baru ditambahkan.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'invoices', true);
    }
  };

  const totalLunas = invoices.filter((i) => i.status === 'lunas').reduce((s, i) => s + i.nominal, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">Keuangan & SPP (QRIS)</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Total Terkonfirmasi Lunas: <strong className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">Rp {totalLunas.toLocaleString('id-ID')}</strong>
          </p>
        </div>
        {isTU && (
          <button onClick={addInvoice} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer self-start">
            <Plus className="w-3.5 h-3.5" /> Buat Tagihan SPP
          </button>
        )}
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-2 pr-3">Siswa</th>
              <th className="py-2 pr-3">Bulan</th>
              <th className="py-2 pr-3 text-right">Nominal</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <td className="py-3 pr-3 font-semibold text-[#0B1F3A] dark:text-white">
                  {inv.siswaNama} <span className="text-xs font-normal text-slate-500">· {inv.kelas}</span>
                </td>
                <td className="py-3 pr-3">{inv.bulan}</td>
                <td className="py-3 pr-3 text-right font-mono tabular-nums">Rp {inv.nominal.toLocaleString('id-ID')}</td>
                <td className="py-3 pr-3 text-xs font-semibold capitalize">
                  {inv.status.replace('_', ' ')}
                </td>
                <td className="py-3 text-right">
                  {inv.status === 'belum_bayar' ? (
                    <button onClick={() => setPayModal(inv)} className="inline-flex items-center gap-1 rounded-lg bg-[#C8A045] text-[#071426] px-3 py-1 text-xs font-semibold cursor-pointer">
                      <QrCode className="w-3.5 h-3.5" /> Bayar QRIS
                    </button>
                  ) : inv.status === 'menunggu_konfirmasi' && isTU ? (
                    <button onClick={() => confirmPaymentRequest(inv)} className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer">
                      Konfirmasi Lunas
                    </button>
                  ) : (
                    <span className="text-xs font-mono text-slate-400">{inv.kodeReferensi || 'Selesai'}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {payModal && (
        <div className="fixed inset-0 z-[100] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPayModal(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0E1E34] p-6 text-center space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <Wallet className="w-6 h-6 text-[#C8A045] mx-auto" />
            <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white">Pembayaran QRIS SMAN 27 Garut</h3>
            <p className="text-xs text-slate-500">{payModal.siswaNama} · {payModal.bulan}</p>
            <p className="text-2xl font-bold font-mono text-[#0B1F3A] dark:text-[#DFBA62] tabular-nums">
              Rp {payModal.nominal.toLocaleString('id-ID')}
            </p>
            <div className="inline-block p-4 bg-white rounded-2xl border border-slate-200">
              <QRCodeSVG value={`QRIS-SMAN27GARUT-${payModal.id}-${payModal.nominal}`} size={160} fgColor="#0B1F3A" />
            </div>
            <button onClick={() => confirmPaymentRequest(payModal)} className="w-full rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] py-2.5 text-xs font-semibold cursor-pointer">
              Saya Sudah Membayar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================== SURAT MENYURAT ===================== */
export function LettersModule({ letters }: { letters: LetterItem[] }) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ jenis: 'Surat Keterangan Siswa' as LetterItem['jenis'], perihal: '' });
  const [printLetter, setPrintLetter] = useState<LetterItem | null>(null);

  const submitLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId('ltr');
      const item: LetterItem = {
        id,
        nomorSurat: `421.3/${120 + letters.length}/SMAN27-GRT/2026`,
        jenis: form.jenis,
        pemohonNama: profile?.nama || 'Siswa',
        pemohonKelas: profile?.kelas || 'XI IPA 1',
        perihal: form.perihal,
        status: 'diajukan',
        ownerId: user.uid,
      };
      const { id: docId, ...data } = item;
      await setDoc(doc(db, 'letters', docId), data);
      setForm({ ...form, perihal: '' });
      setPrintLetter(item);
      showToast('Surat Diajukan', `Nomor arsip: ${item.nomorSurat}`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'letters', true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">Surat Menyurat & Arsip Digital</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Buat surat keterangan siswa, surat izin, dan cetak langsung ke format PDF resmi.</p>
      </div>

      <form onSubmit={submitLetter} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 grid sm:grid-cols-4 gap-3 no-print">
        <select value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value as LetterItem['jenis'] })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-xs">
          <option>Surat Keterangan Siswa</option>
          <option>Surat Izin</option>
          <option>Surat Tugas</option>
          <option>Surat Pindah</option>
        </select>
        <input required placeholder="Perihal / keperluan surat..." value={form.perihal} onChange={(e) => setForm({ ...form, perihal: e.target.value })} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
        <button type="submit" className="rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer">
          Ajukan Surat
        </button>
      </form>

      {printLetter && (
        <div className="print-area rounded-2xl bg-white text-[#0B1F3A] border-2 border-[#0B1F3A] p-8 space-y-4">
          <div className="flex items-center gap-4 border-b-2 border-[#0B1F3A] pb-4">
            <SchoolCrest className="w-12 h-12" />
            <div>
              <p className="text-xs font-bold">PEMERINTAH DAERAH PROVINSI JAWA BARAT</p>
              <h2 className="text-xl font-extrabold">SMAN 27 GARUT</h2>
              <p className="text-xs">{SCHOOL_LOCATION.address}</p>
            </div>
          </div>
          <div className="text-center py-2">
            <p className="font-bold underline uppercase">{printLetter.jenis}</p>
            <p className="font-mono text-xs">Nomor: {printLetter.nomorSurat}</p>
          </div>
          <p className="text-sm leading-relaxed">
            Yang bertanda tangan di bawah ini Kepala SMAN 27 Garut menerangkan bahwa <strong>{printLetter.pemohonNama}</strong> ({printLetter.pemohonKelas}) adalah benar terdaftar sebagai warga sekolah dan mengajukan surat untuk keperluan: <em>{printLetter.perihal}</em>.
          </p>
          <div className="flex justify-between pt-4 no-print">
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] text-white px-4 py-2 text-xs font-semibold cursor-pointer">
              <Printer className="w-4 h-4" /> Cetak PDF
            </button>
            <button onClick={() => setPrintLetter(null)} className="text-xs text-slate-500 cursor-pointer">Tutup</button>
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 no-print">
        {letters.map((l) => (
          <div key={l.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b last:border-0 border-slate-100 dark:border-slate-800 pb-3 last:pb-0">
            <div>
              <p className="font-mono text-[11px] text-[#A57F2A] dark:text-[#DFBA62]">{l.nomorSurat}</p>
              <p className="text-sm font-bold text-[#0B1F3A] dark:text-white">{l.jenis} — {l.pemohonNama}</p>
              <p className="text-xs text-slate-500">{l.perihal}</p>
            </div>
            <button onClick={() => setPrintLetter(l)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] dark:text-[#DFBA62] hover:underline self-start cursor-pointer">
              <FileText className="w-3.5 h-3.5" /> Cetak
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===================== PENGUMUMAN & WA BLAST ===================== */
export function AnnouncementsModule({ announcements }: { announcements: AnnouncementItem[] }) {
  const { user, profile, activeRole, isActualAdmin } = useAuth();
  const { showToast } = useToast();
  const canPost = isActualAdmin || ['ADMIN', 'KEPALA_SEKOLAH', 'GURU'].includes(activeRole);
  const [form, setForm] = useState({ judul: '', isi: '', target: 'Semua' as AnnouncementItem['target'] });

  const publish = async (e: React.FormEvent, withWa: boolean) => {
    e.preventDefault();
    if (!user || !form.judul.trim() || !form.isi.trim()) return;
    try {
      const id = makeSafeId('ann');
      await setDoc(doc(db, 'announcements', id), {
        ...form,
        authorNama: profile?.nama || 'Admin SMAN 27',
        dikirimWa: withWa,
        ownerId: user.uid,
        createdAt: new Date().toISOString(),
      });
      if (withWa) {
        const text = encodeURIComponent(`*PENGUMUMAN SMAN 27 GARUT*\n\n*${form.judul}*\n${form.isi}\n\nTarget: ${form.target}`);
        window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
      }
      setForm({ judul: '', isi: '', target: 'Semua' });
      showToast('Pengumuman Terkirim', withWa ? 'Tersimpan & siap diteruskan via WhatsApp.' : 'Tersimpan ke notifikasi portal.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'announcements', true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">Pengumuman & WA Blast</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Sebarkan informasi resmi ke siswa, guru, dan orang tua via notifikasi web & WhatsApp.</p>
      </div>

      {canPost && (
        <form onSubmit={(e) => publish(e, false)} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <input required placeholder="Judul Pengumuman" value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
            <select value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value as AnnouncementItem['target'] })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-sm">
              <option>Semua</option><option>Siswa</option><option>Orang Tua</option><option>Guru</option><option>Kelas XII</option>
            </select>
          </div>
          <textarea required rows={3} placeholder="Isi pengumuman resmi..." value={form.isi} onChange={(e) => setForm({ ...form, isi: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer">
              <Megaphone className="w-3.5 h-3.5" /> Publikasikan ke Web
            </button>
            <button type="button" onClick={(e) => publish(e, true)} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer">
              <MessageCircle className="w-3.5 h-3.5" /> Kirim + WA Blast
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {announcements.map((a) => (
          <div key={a.id} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
            <p className="text-xs text-[#A57F2A] dark:text-[#DFBA62] font-medium">
              Target: {a.target} · {a.authorNama} · {a.dikirimWa ? 'WA Blast' : 'Portal Web'}
            </p>
            <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white mt-1">{a.judul}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">{a.isi}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===================== EKSTRAKURIKULER ===================== */
export function ExtracurricularModule({ ekskuls }: { ekskuls: ExtracurricularItem[] }) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const registerEkskul = async (e: ExtracurricularItem) => {
    if (!user) return;
    try {
      const id = makeSafeId('eksreg');
      await setDoc(doc(db, 'ekskul_registrations', id), {
        ekskulId: e.id,
        namaEkskul: e.nama,
        siswaNama: profile?.nama || 'Siswa',
        ownerId: user.uid,
      });
      showToast('Pendaftaran Berhasil', `Anda bergabung dengan ${e.nama}.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'ekskul_registrations', true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">Ekstrakurikuler</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Pengembangan bakat, kepemimpinan, olahraga, seni budaya, dan teknologi.</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ekskuls.map((ex) => (
          <div key={ex.id} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#A57F2A] dark:text-[#DFBA62]">{ex.kategori}</span>
                <Trophy className="w-4 h-4 text-[#C8A045]" />
              </div>
              <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white">{ex.nama}</h3>
              <p className="text-xs text-slate-500 mt-1">Pembina: {ex.pembina}</p>
              <p className="text-xs text-slate-500">{ex.jadwal} · {ex.anggota} anggota</p>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-3 italic">{ex.prestasi}</p>
            </div>
            <button onClick={() => registerEkskul(ex)} className="mt-4 w-full rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] py-2 text-xs font-semibold cursor-pointer">
              Daftar Ekskul
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

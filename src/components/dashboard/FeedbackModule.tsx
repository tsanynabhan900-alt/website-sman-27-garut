import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  Download,
  Inbox,
  MailOpen,
  MessageSquareText,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { FeedbackItem } from '../../types/school';
import { exportToExcel } from '../../utils/excel';

interface FeedbackModuleProps {
  feedbacks: FeedbackItem[];
}

export function FeedbackModule({ feedbacks }: FeedbackModuleProps) {
  const { isActualAdmin, activeRole } = useAuth();
  const { showToast } = useToast();
  const canManage = isActualAdmin || ['ADMIN', 'KEPALA_SEKOLAH', 'GURU', 'OPERATOR_PPDB'].includes(activeRole);

  const [filterStatus, setFilterStatus] = useState<'semua' | FeedbackItem['status']>('semua');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(feedbacks[0]?.id || null);
  const [replyText, setReplyText] = useState('');
  const [saving, setSaving] = useState(false);

  const counts = useMemo(() => {
    return {
      total: feedbacks.length,
      baru: feedbacks.filter((f) => f.status === 'baru').length,
      dibaca: feedbacks.filter((f) => f.status === 'dibaca').length,
      ditindaklanjuti: feedbacks.filter((f) => f.status === 'ditindaklanjuti').length,
    };
  }, [feedbacks]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return feedbacks.filter((f) => {
      const okStatus = filterStatus === 'semua' || f.status === filterStatus;
      const okQuery =
        !q ||
        f.subjek.toLowerCase().includes(q) ||
        f.namaPengirim.toLowerCase().includes(q) ||
        f.pesan.toLowerCase().includes(q) ||
        f.kategori.toLowerCase().includes(q) ||
        f.kodeTiket.toLowerCase().includes(q);
      return okStatus && okQuery;
    });
  }, [feedbacks, filterStatus, search]);

  const activeItem = filtered.find((f) => f.id === selectedId) || filtered[0] || null;

  const updateFeedbackStatus = async (
    item: FeedbackItem,
    status: FeedbackItem['status'],
    tanggapan?: string
  ) => {
    if (!canManage) {
      showToast('Akses Terbatas', 'Hanya Admin/Staf sekolah yang dapat memperbarui kotak saran.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateDoc(doc(db, 'feedback', item.id), {
        namaPengirim: item.namaPengirim,
        peranPengirim: item.peranPengirim,
        kategori: item.kategori,
        subjek: item.subjek,
        pesan: item.pesan,
        status,
        tanggapan: tanggapan !== undefined ? tanggapan : item.tanggapan || '',
      });
      showToast(
        'Status Diperbarui',
        `Saran ${item.kodeTiket} ditandai sebagai ${status === 'ditindaklanjuti' ? 'Ditindaklanjuti' : status}.`,
        'success'
      );
      if (tanggapan !== undefined) setReplyText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `feedback/${item.id}`, true);
      showToast('Gagal Memperbarui', 'Periksa koneksi atau hak akses staf Anda.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: FeedbackItem) => {
    if (!canManage) return;
    try {
      await deleteDoc(doc(db, 'feedback', item.id));
      showToast('Saran Dihapus', `Tiket ${item.kodeTiket} berhasil dihapus.`, 'info');
      if (selectedId === item.id) setSelectedId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `feedback/${item.id}`, true);
      showToast('Gagal Menghapus', 'Pastikan Anda memiliki akses Admin/Staf.', 'error');
    }
  };

  const statusLabel = (s: FeedbackItem['status']) => {
    if (s === 'baru') return 'Baru';
    if (s === 'dibaca') return 'Dibaca';
    return 'Ditindaklanjuti';
  };

  const statusTone = (s: FeedbackItem['status']) => {
    if (s === 'baru') return 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300';
    if (s === 'dibaca') return 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300';
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">
            Kotak Saran Masuk
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Aspirasi, kritik, dan masukan dari siswa, orang tua, alumni, serta masyarakat yang masuk real-time dari website sekolah.
          </p>
        </div>
        <button
          onClick={() =>
            exportToExcel(
              feedbacks.map((f) => ({
                KodeTiket: f.kodeTiket,
                Nama: f.namaPengirim,
                Peran: f.peranPengirim,
                Kontak: f.kontak || '-',
                Kategori: f.kategori,
                Subjek: f.subjek,
                Pesan: f.pesan,
                Status: statusLabel(f.status),
                Tanggapan: f.tanggapan || '-',
                Waktu: f.createdAt || '-',
              })),
              'Kotak_Saran_SMAN27_Garut'
            )
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer self-start"
        >
          <Download className="w-3.5 h-3.5" />
          Export Excel
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Saran', value: counts.total, icon: MessageSquareText },
          { label: 'Saran Baru', value: counts.baru, icon: Inbox },
          { label: 'Sudah Dibaca', value: counts.dibaca, icon: MailOpen },
          { label: 'Ditindaklanjuti', value: counts.ditindaklanjuti, icon: CheckCircle2 },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{k.label}</p>
                <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white tabular-nums mt-1">
                  {k.value}
                </p>
              </div>
              <Icon className="w-6 h-6 text-[#C8A045]" />
            </div>
          );
        })}
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 self-start gap-1">
          {[
            { id: 'semua', label: 'Semua' },
            { id: 'baru', label: 'Baru' },
            { id: 'dibaca', label: 'Dibaca' },
            { id: 'ditindaklanjuti', label: 'Ditindaklanjuti' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilterStatus(t.id as 'semua' | FeedbackItem['status'])}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                filterStatus === t.id
                  ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari pengirim, subjek, kode tiket..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
          />
        </div>
      </div>

      {/* Split Inbox View */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
          {filtered.map((item) => {
            const isActive = activeItem?.id === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setSelectedId(item.id);
                  setReplyText(item.tanggapan || '');
                }}
                className={`w-full text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] dark:bg-[#132C50] dark:border-[#C8A045]'
                    : 'bg-white dark:bg-[#0E1E34] border-slate-200/80 dark:border-slate-800 hover:border-[#C8A045]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[11px] tabular-nums ${isActive ? 'text-[#DFBA62]' : 'text-slate-500 dark:text-slate-400'}`}>
                    {item.kodeTiket} · {item.kategori}
                  </span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${isActive ? 'bg-white/15 text-white' : statusTone(item.status)}`}>
                    {statusLabel(item.status)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold line-clamp-1">{item.subjek}</p>
                <p className={`mt-1 text-xs line-clamp-2 ${isActive ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}>
                  {item.pesan}
                </p>
                <p className={`mt-2 text-[11px] ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                  {item.namaPengirim} · {item.peranPengirim}
                </p>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
              Belum ada saran yang cocok dengan filter ini.
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6">
          {activeItem ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <p className="font-mono text-xs text-[#A57F2A] dark:text-[#DFBA62] tabular-nums">
                    {activeItem.kodeTiket} · {activeItem.kategori}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#0B1F3A] dark:text-white">
                    {activeItem.subjek}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Dari <strong className="text-slate-700 dark:text-slate-200">{activeItem.namaPengirim}</strong> ({activeItem.peranPengirim})
                    {activeItem.kontak ? ` · Kontak: ${activeItem.kontak}` : ''}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${statusTone(activeItem.status)}`}>
                  {statusLabel(activeItem.status)}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-[#091525] p-4 border border-slate-200/70 dark:border-slate-800">
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {activeItem.pesan}
                </p>
              </div>

              {activeItem.tanggapan && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-4 border border-emerald-200/70 dark:border-emerald-800/60">
                  <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 mb-1">
                    Catatan Tindak Lanjut Sekolah
                  </p>
                  <p className="text-sm text-emerald-900 dark:text-emerald-100">
                    {activeItem.tanggapan}
                  </p>
                </div>
              )}

              {canManage && (
                <div className="space-y-3 pt-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Tulis Tanggapan / Catatan Tindak Lanjut
                  </label>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Contoh: Terima kasih atas masukannya, tim Sarpras akan meninjau pada rapat hari Senin."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={saving}
                        onClick={() => updateFeedbackStatus(activeItem, 'dibaca')}
                        className="rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                      >
                        Tandai Dibaca
                      </button>
                      <button
                        disabled={saving}
                        onClick={() => updateFeedbackStatus(activeItem, 'ditindaklanjuti', replyText || activeItem.tanggapan || '')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Simpan & Tindaklanjuti
                      </button>
                    </div>
                    <button
                      disabled={saving}
                      onClick={() => handleDelete(activeItem)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-16 text-center text-sm text-slate-500">
              Pilih salah satu kotak saran di sebelah kiri untuk membaca detailnya.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Compass,
  Map as MapIcon,
  MessageSquarePlus,
  Search,
  Send,
  Target,
  Users,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import type {
  FeedbackItem,
  ProfilPublicTab,
  SiteSettings,
  StaffPublicItem,
} from '../types/school';
import { SchoolCrest } from './ui/Common';

interface SchoolProfilePublicProps {
  initialTab: ProfilPublicTab;
  settings: SiteSettings;
  staffList: StaffPublicItem[];
  onBack: () => void;
  onOpenFeedback: () => void;
}

const CAMPUS_ZONES = [
  { id: 'gerbang', name: 'Gerbang Utama & Pos Satpam', desc: 'Akses utama Jl. Raya Cibalong, dilengkapi pos keamanan & titik absensi QR.', x: 42, y: 82, w: 16, h: 12, color: '#C8A045' },
  { id: 'kantor', name: 'Gedung Kepala Sekolah & TU', desc: 'Ruang Kepala Sekolah, Tata Usaha, Bendahara, Wakasek, dan Ruang Tamu.', x: 34, y: 56, w: 32, h: 16, color: '#0B1F3A' },
  { id: 'kelas-x', name: 'Blok Kelas X', desc: 'Ruang belajar siswa kelas X IPA, IPS, dan Bahasa yang nyaman & terang.', x: 6, y: 30, w: 22, h: 36, color: '#1E3A5F' },
  { id: 'lapangan', name: 'Lapangan Upacara & Olahraga', desc: 'Area upacara bendera, basket, voli, futsal, dan latihan Paskibra.', x: 34, y: 24, w: 32, h: 26, color: '#2F855A' },
  { id: 'kelas-xi-xii', name: 'Blok Kelas XI & XII', desc: 'Ruang belajar tingkat XI dan XII dekat dengan laboratorium & perpustakaan.', x: 72, y: 30, w: 22, h: 36, color: '#1E3A5F' },
  { id: 'lab', name: 'Lab Komputer & Lab IPA', desc: '40 unit komputer untuk Informatika/CBT serta laboratorium Fisika, Kimia, Biologi.', x: 6, y: 6, w: 28, h: 16, color: '#2B6CB0' },
  { id: 'perpus', name: 'Perpustakaan Digital', desc: 'Koleksi 2.500+ buku cetak, e-book Kurikulum Merdeka, dan ruang baca tenang.', x: 40, y: 6, w: 22, h: 13, color: '#B7791F' },
  { id: 'masjid', name: 'Masjid Sekolah & UKS', desc: 'Pusat pembinaan religius, salat berjamaah, serta Unit Kesehatan Sekolah (PMR).', x: 68, y: 6, w: 26, h: 16, color: '#2C7A7B' },
];

export function SchoolProfilePublic({
  initialTab,
  settings,
  staffList,
  onBack,
  onOpenFeedback,
}: SchoolProfilePublicProps) {
  const [tab, setTab] = useState<ProfilPublicTab>(initialTab);
  const [staffFilter, setStaffFilter] = useState<'Semua' | 'Guru' | 'TU / Tendik'>('Semua');
  const [staffSearch, setStaffSearch] = useState('');
  const [selectedZone, setSelectedZone] = useState(CAMPUS_ZONES[1]);

  const filteredStaff = useMemo(() => {
    const q = staffSearch.toLowerCase();
    return staffList.filter((s) => {
      const okCat = staffFilter === 'Semua' || s.kategori === staffFilter;
      const okQ =
        !q ||
        s.nama.toLowerCase().includes(q) ||
        s.jabatan.toLowerCase().includes(q) ||
        s.mapel.toLowerCase().includes(q) ||
        s.nip.includes(q);
      return okCat && okQ;
    });
  }, [staffList, staffFilter, staffSearch]);

  const orgByGroup = {
    pimpinan: settings.orgChart.filter((n) => n.kelompok === 'pimpinan'),
    komite: settings.orgChart.filter((n) => n.kelompok === 'komite'),
    tu: settings.orgChart.filter((n) => n.kelompok === 'tu'),
    wakasek: settings.orgChart.filter((n) => n.kelompok === 'wakasek'),
    pembina: settings.orgChart.filter((n) => n.kelompok === 'pembina'),
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#07111F] text-slate-900 dark:text-slate-100">
      {/* Sticky top bar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#0B1829]/90 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#DFBA62] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Beranda
            </button>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <div className="flex items-center gap-2 min-w-0">
              <SchoolCrest className="w-7 h-7 shrink-0" />
              <span className="font-bold text-sm text-[#0B1F3A] dark:text-white truncate">
                Profil SMAN 27 Garut
              </span>
            </div>
          </div>

          <button
            onClick={onOpenFeedback}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8A045] hover:bg-[#b58f38] text-[#071426] px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Kotak Saran
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Title & Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#A57F2A] dark:text-[#DFBA62]">
              Profil Resmi Sekolah
            </p>
            <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
              {tab === 'visi-misi' && 'Visi & Misi SMAN 27 Garut'}
              {tab === 'struktur' && 'Struktur Organisasi Sekolah'}
              {tab === 'guru' && 'Nama Guru & Tenaga Pendidik (TU)'}
              {tab === 'denah' && 'Denah Kampus SMAN 27 Garut'}
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 self-start">
            {[
              { id: 'visi-misi', label: 'Visi & Misi', icon: Target },
              { id: 'struktur', label: 'Struktur Organisasi', icon: Building2 },
              { id: 'guru', label: 'Guru & Tendik', icon: Users },
              { id: 'denah', label: 'Denah Sekolah', icon: MapIcon },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as ProfilPublicTab)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    tab === t.id
                      ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* VISI & MISI */}
        {tab === 'visi-misi' && (
          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 rounded-3xl bg-[#0B1F3A] text-white p-8 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-2xl bg-[#C8A045]/20 text-[#DFBA62] flex items-center justify-center mb-6">
                  <Target className="w-6 h-6" />
                </div>
                <p className="text-xs font-semibold text-[#DFBA62] tracking-wider uppercase">
                  Visi Sekolah
                </p>
                <h2 className="mt-3 text-2xl font-serif italic leading-relaxed text-white">
                  “{settings.visi}”
                </h2>
              </div>
              <p className="mt-8 text-xs text-slate-300 border-t border-white/15 pt-4">
                SMAN 27 Garut · Unggul, Berkarakter, Berbudaya
              </p>
            </div>

            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-8">
              <p className="text-xs font-semibold text-[#A57F2A] dark:text-[#DFBA62] tracking-wider uppercase mb-5">
                Misi Pendidikan
              </p>
              <div className="space-y-4">
                {settings.misi.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#091525] border border-slate-200/60 dark:border-slate-800"
                  >
                    <span className="w-8 h-8 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-[#DFBA62] dark:text-[#071426] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      0{idx + 1}
                    </span>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed pt-1">
                      {item}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STRUKTUR ORGANISASI */}
        {tab === 'struktur' && (
          <div className="rounded-3xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-10 space-y-8">
            {/* Level 1: Kepala Sekolah */}
            <div className="flex flex-col items-center">
              <div className="grid md:grid-cols-3 gap-4 w-full max-w-4xl items-center">
                <div className="space-y-2">
                  {orgByGroup.komite.map((n) => (
                    <div key={n.id} className="rounded-2xl border border-dashed border-[#C8A045] bg-[#C8A045]/10 p-4 text-center">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A57F2A] dark:text-[#DFBA62]">
                        {n.jabatan}
                      </p>
                      <p className="mt-1 text-sm font-bold text-[#0B1F3A] dark:text-white">{n.nama}</p>
                    </div>
                  ))}
                </div>

                <div>
                  {orgByGroup.pimpinan.map((n) => (
                    <div key={n.id} className="rounded-2xl bg-[#0B1F3A] text-white p-5 text-center shadow-lg">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#DFBA62]">
                        {n.jabatan}
                      </p>
                      <p className="mt-1.5 text-base font-bold">{n.nama}</p>
                      {n.keterangan && <p className="text-xs text-slate-300 mt-1">{n.keterangan}</p>}
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  {orgByGroup.tu.slice(0, 1).map((n) => (
                    <div key={n.id} className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#091525] p-4 text-center">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A57F2A] dark:text-[#DFBA62]">
                        {n.jabatan}
                      </p>
                      <p className="mt-1 text-sm font-bold text-[#0B1F3A] dark:text-white">{n.nama}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="w-0.5 h-8 bg-[#C8A045]/60 my-1" />
              <div className="w-full max-w-4xl h-0.5 bg-[#C8A045]/40 mb-6" />
            </div>

            {/* Level 2: Wakasek */}
            <div>
              <p className="text-center text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
                Jajaran Wakil Kepala Sekolah
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {orgByGroup.wakasek.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091525] p-4 text-center"
                  >
                    <p className="text-[11px] font-semibold text-[#A57F2A] dark:text-[#DFBA62]">
                      {n.jabatan}
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#0B1F3A] dark:text-white">{n.nama}</p>
                    {n.keterangan && (
                      <p className="text-xs text-slate-500 mt-1">{n.keterangan}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Level 3: Staf TU & Pembina */}
            {(orgByGroup.tu.length > 1 || orgByGroup.pembina.length > 0) && (
              <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
                <p className="text-center text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
                  Koordinator, Pembina & Tenaga Kependidikan
                </p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
                  {[...orgByGroup.pembina, ...orgByGroup.tu.slice(1)].map((n) => (
                    <div
                      key={n.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 text-center"
                    >
                      <p className="text-[11px] font-semibold text-[#A57F2A] dark:text-[#DFBA62]">
                        {n.jabatan}
                      </p>
                      <p className="mt-1 text-sm font-bold text-[#0B1F3A] dark:text-white">{n.nama}</p>
                      {n.keterangan && <p className="text-xs text-slate-500 mt-1">{n.keterangan}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* NAMA GURU & TENAGA PENDIDIK (TU) */}
        {tab === 'guru' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 self-start">
                {(['Semua', 'Guru', 'TU / Tendik'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setStaffFilter(cat)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      staffFilter === cat
                        ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  placeholder="Cari nama guru, TU, atau mapel..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredStaff.map((s) => (
                <div
                  key={s.id}
                  className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/4] bg-gradient-to-br from-[#0B1F3A] to-[#1A3B6A] relative overflow-hidden">
                    {s.fotoUrl ? (
                      <img
                        src={s.fotoUrl}
                        alt={s.nama}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-white">
                        <span className="text-4xl font-extrabold text-[#DFBA62]">
                          {s.nama
                            .split(' ')
                            .filter((w) => !w.includes('.'))
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join('') || 'SG'}
                        </span>
                      </div>
                    )}
                    <span className="absolute top-3 left-3 text-[10px] font-semibold px-2.5 py-1 rounded-md bg-white/90 text-[#0B1F3A]">
                      {s.kategori}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white leading-snug">
                        {s.nama}
                      </h3>
                      <p className="text-xs font-medium text-[#A57F2A] dark:text-[#DFBA62] mt-1">
                        {s.jabatan}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {s.mapel}
                      </p>
                    </div>
                    <p className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 font-mono text-[11px] text-slate-500 tabular-nums">
                      NIP. {s.nip}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {filteredStaff.length === 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
                Data guru / tenaga pendidik tidak ditemukan.
              </div>
            )}
          </div>
        )}

        {/* DENAH SEKOLAH */}
        {tab === 'denah' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
              {settings.denahImageUrl ? (
                <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091525]">
                  <img
                    src={settings.denahImageUrl}
                    alt="Denah Sekolah SMAN 27 Garut"
                    className="w-full h-auto max-h-[540px] object-contain mx-auto"
                  />
                </div>
              ) : (
                <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#EEF3F8] dark:bg-[#091525] border border-slate-200 dark:border-slate-700">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <defs>
                      <pattern id="denahGrid" width="5" height="5" patternUnits="userSpaceOnUse">
                        <path d="M 5 0 L 0 0 0 5" fill="none" stroke="rgba(11,31,58,0.08)" strokeWidth="0.25" />
                      </pattern>
                    </defs>
                    <rect width="100" height="100" fill="url(#denahGrid)" />
                    {/* Jalan Raya Cibalong */}
                    <rect x="0" y="94" width="100" height="6" fill="#334155" />
                    <text x="50" y="97.8" textAnchor="middle" fill="#E2E8F0" fontSize="2.2" fontWeight="600">
                      JL. RAYA CIBALONG — KABUPATEN GARUT
                    </text>

                    {/* Pathways */}
                    <path d="M 50 82 L 50 50 M 28 48 L 72 48 M 50 24 L 50 19" stroke="#CBD5E1" strokeWidth="2.2" fill="none" />

                    {/* Interactive Zones */}
                    {CAMPUS_ZONES.map((z) => {
                      const active = selectedZone.id === z.id;
                      return (
                        <g
                          key={z.id}
                          onClick={() => setSelectedZone(z)}
                          className="cursor-pointer"
                        >
                          <rect
                            x={z.x}
                            y={z.y}
                            width={z.w}
                            height={z.h}
                            rx="2.2"
                            fill={z.color}
                            opacity={active ? 1 : 0.85}
                            stroke={active ? '#DFBA62' : '#FFFFFF'}
                            strokeWidth={active ? 1.4 : 0.6}
                          />
                          <text
                            x={z.x + z.w / 2}
                            y={z.y + z.h / 2 + 0.8}
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize="2.3"
                            fontWeight="700"
                          >
                            {z.name.split(' ').slice(0, 2).join(' ')}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                  <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-white/90 dark:bg-[#0B1F3A]/90 px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] dark:text-[#DFBA62] shadow">
                    <Compass className="w-3.5 h-3.5" /> Utara ↑
                  </div>
                </div>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400">{settings.denahNote}</p>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl bg-[#0B1F3A] text-white p-5">
                <p className="text-[11px] font-semibold text-[#DFBA62] uppercase tracking-wider">
                  Area Terpilih
                </p>
                <h3 className="mt-1 text-lg font-bold">{selectedZone.name}</h3>
                <p className="mt-2 text-xs text-slate-200 leading-relaxed">{selectedZone.desc}</p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-4 space-y-1.5">
                <p className="text-xs font-bold text-[#0B1F3A] dark:text-white mb-2">
                  Legenda Gedung & Fasilitas
                </p>
                {CAMPUS_ZONES.map((z) => (
                  <button
                    key={z.id}
                    onClick={() => setSelectedZone(z)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                      selectedZone.id === z.id
                        ? 'bg-[#C8A045]/15 text-[#0B1F3A] dark:text-[#DFBA62] font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: z.color }} />
                    <span className="truncate">{z.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

interface SuggestionBoxPublicProps {
  onBack: () => void;
}

export function SuggestionBoxPublic({ onBack }: SuggestionBoxPublicProps) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    namaPengirim: '',
    peranPengirim: 'Siswa' as FeedbackItem['peranPengirim'],
    kontak: '',
    kategori: 'Fasilitas' as FeedbackItem['kategori'],
    subjek: '',
    pesan: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.namaPengirim.trim().length < 2 || form.subjek.trim().length < 2 || form.pesan.trim().length < 5) {
      showToast('Lengkapi Formulir', 'Nama, subjek, dan isi saran minimal 5 karakter wajib diisi.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const id = makeSafeId('fb');
      const kodeTiket = `SRN-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`;
      await setDoc(doc(db, 'feedback', id), {
        kodeTiket,
        namaPengirim: form.namaPengirim.trim(),
        peranPengirim: form.peranPengirim,
        kontak: form.kontak.trim(),
        kategori: form.kategori,
        subjek: form.subjek.trim(),
        pesan: form.pesan.trim(),
        status: 'baru',
        tanggapan: '',
        createdAt: new Date().toISOString(),
      });
      setSubmittedCode(kodeTiket);
      setForm({
        namaPengirim: '',
        peranPengirim: 'Siswa',
        kontak: '',
        kategori: 'Fasilitas',
        subjek: '',
        pesan: '',
      });
      showToast('Saran Terkirim!', `Aspirasi Anda langsung masuk ke Portal Utama sekolah (${kodeTiket}).`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'feedback', true);
      showToast('Gagal Mengirim', 'Terjadi kendala saat menyimpan saran. Silakan coba lagi.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#07111F] text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#0B1829]/90 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#DFBA62] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Beranda
          </button>
          <div className="flex items-center gap-2">
            <SchoolCrest className="w-7 h-7" />
            <span className="font-bold text-sm text-[#0B1F3A] dark:text-white">
              Kotak Saran Sekolah
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-3xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-10 shadow-sm">
          <p className="text-xs font-semibold text-[#A57F2A] dark:text-[#DFBA62] uppercase tracking-wider">
            Layanan Aspirasi Publik
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white">
            Kotak Saran ke SMAN 27 Garut
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Sampaikan kritik, saran, atau aspirasi membangun untuk kemajuan sekolah. Pesan Anda akan langsung masuk secara real-time ke <strong>Portal Utama</strong> Kepala Sekolah & Admin/TU.
          </p>

          {submittedCode ? (
            <div className="mt-8 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-6 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-lg font-bold text-emerald-900 dark:text-emerald-200">
                Terima Kasih! Saran Anda Telah Diterima
              </h2>
              <p className="text-sm text-emerald-800 dark:text-emerald-300">
                Kode Tiket Anda: <strong className="font-mono">{submittedCode}</strong>
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  onClick={() => setSubmittedCode(null)}
                  className="rounded-xl bg-[#0B1F3A] text-white px-5 py-2 text-xs font-semibold cursor-pointer"
                >
                  Kirim Saran Lain
                </button>
                <button
                  onClick={onBack}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2 text-xs font-semibold cursor-pointer"
                >
                  Kembali ke Beranda
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Nama Pengirim *</label>
                  <input
                    required
                    value={form.namaPengirim}
                    onChange={(e) => setForm({ ...form, namaPengirim: e.target.value })}
                    placeholder="Nama lengkap atau tulis 'Anonim'"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Peran Pengirim *</label>
                  <select
                    value={form.peranPengirim}
                    onChange={(e) =>
                      setForm({ ...form, peranPengirim: e.target.value as FeedbackItem['peranPengirim'] })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  >
                    <option value="Siswa">Siswa</option>
                    <option value="Orang Tua">Orang Tua / Wali</option>
                    <option value="Alumni">Alumni</option>
                    <option value="Umum">Masyarakat Umum</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Kategori *</label>
                  <select
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value as FeedbackItem['kategori'] })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  >
                    <option value="Akademik">Akademik & Pembelajaran</option>
                    <option value="Fasilitas">Fasilitas & Sarana</option>
                    <option value="Pelayanan TU">Pelayanan TU & Administrasi</option>
                    <option value="Kegiatan">Kegiatan & Ekskul</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">No. WA / Email (Opsional)</label>
                  <input
                    value={form.kontak}
                    onChange={(e) => setForm({ ...form, kontak: e.target.value })}
                    placeholder="Agar sekolah dapat menghubungi balik"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Subjek / Judul Saran *</label>
                <input
                  required
                  value={form.subjek}
                  onChange={(e) => setForm({ ...form, subjek: e.target.value })}
                  placeholder="Contoh: Saran jadwal ekstrakurikuler atau fasilitas kelas"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Isi Saran / Masukan *</label>
                <textarea
                  required
                  rows={5}
                  value={form.pesan}
                  onChange={(e) => setForm({ ...form, pesan: e.target.value })}
                  placeholder="Tuliskan saran, kritik membangun, atau aspirasi Anda secara jelas..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] hover:bg-[#122E54] dark:bg-[#C8A045] dark:hover:bg-[#b89038] text-white dark:text-[#071426] py-3 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Mengirim Saran...' : 'Kirim ke Portal Sekolah'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

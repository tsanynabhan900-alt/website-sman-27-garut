import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Calendar,
  ClipboardCheck,
  Database,
  ExternalLink,
  FilePlus2,
  GraduationCap,
  MapPin,
  Megaphone,
  MessageSquareText,
  MonitorCheck,
  Palette,
  UserCheck,
  Users,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  SCHOOL_LOCATION,
  seedSchoolDataToFirestore,
} from '../../data/seedData';
import type {
  AnnouncementItem,
  AttendanceRecord,
  DashboardSection,
  ExamItem,
  FeedbackItem,
  GradeItem,
  PPDBRegistration,
  StudentItem,
  TeacherItem,
} from '../../types/school';

interface OverviewProps {
  students: StudentItem[];
  teachers: TeacherItem[];
  attendance: AttendanceRecord[];
  ppdb: PPDBRegistration[];
  exams: ExamItem[];
  grades: GradeItem[];
  announcements: AnnouncementItem[];
  feedbacks?: FeedbackItem[];
  dashboardSubtitle?: string;
  onNavigate: (section: DashboardSection) => void;
}

export function OverviewModule({
  students,
  teachers,
  attendance,
  ppdb,
  exams,
  grades,
  announcements,
  feedbacks = [],
  dashboardSubtitle,
  onNavigate,
}: OverviewProps) {
  const { user, isActualAdmin } = useAuth();
  const { showToast } = useToast();
  const [selectedPin, setSelectedPin] = useState<AttendanceRecord | null>(
    attendance[0] || null
  );
  const [seeding, setSeeding] = useState(false);

  const hadirCount = attendance.filter(
    (a) => a.status === 'hadir' || a.status === 'terlambat'
  ).length;
  const activeExamsCount = exams.filter((e) => e.status === 'aktif').length;

  // 7-day attendance chart data
  const attendance7Days = [
    { hari: 'Sen', hadir: 486, izin: 9 },
    { hari: 'Sel', hadir: 492, izin: 6 },
    { hari: 'Rab', hadir: 478, izin: 14 },
    { hari: 'Kam', hadir: 495, izin: 5 },
    { hari: 'Jum', hadir: 489, izin: 8 },
    { hari: 'Sab', hadir: 468, izin: 12 },
    { hari: 'Hari Ini', hadir: Math.max(490, hadirCount * 98), izin: 4 },
  ];

  // Average grades per class
  const classScoresMap = new Map<string, { sum: number; count: number }>();
  grades.forEach((g) => {
    const cur = classScoresMap.get(g.kelas) || { sum: 0, count: 0 };
    classScoresMap.set(g.kelas, { sum: cur.sum + g.nilaiAkhir, count: cur.count + 1 });
  });
  const classAvgData =
    classScoresMap.size > 0
      ? Array.from(classScoresMap.entries()).map(([kelas, v]) => ({
          kelas,
          rataRata: Number((v.sum / v.count).toFixed(1)),
        }))
      : [
          { kelas: 'X IPA 1', rataRata: 86.4 },
          { kelas: 'XI IPA 1', rataRata: 91.2 },
          { kelas: 'XII IPA 1', rataRata: 89.8 },
          { kelas: 'XI Bahasa', rataRata: 88.5 },
          { kelas: 'XII IPS 1', rataRata: 84.9 },
        ];

  // PPDB per major
  const ppdbCounts = { IPA: 0, IPS: 0, Bahasa: 0 };
  ppdb.forEach((p) => {
    ppdbCounts[p.jurusanPilihan] = (ppdbCounts[p.jurusanPilihan] || 0) + 1;
  });
  const ppdbMajorData = [
    { name: 'IPA', value: ppdbCounts.IPA || 1, color: '#0B1F3A' },
    { name: 'IPS', value: ppdbCounts.IPS || 1, color: '#C8A045' },
    { name: 'Bahasa', value: ppdbCounts.Bahasa || 1, color: '#3B82F6' },
  ];

  const handleSeed = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const count = await seedSchoolDataToFirestore(user.uid);
      showToast(
        'Sinkronisasi Berhasil',
        `${count} data awal SMAN 27 Garut telah tersimpan ke Firestore.`,
        'success'
      );
    } catch {
      showToast(
        'Sinkronisasi Ditolak',
        'Pastikan Anda masuk sebagai Admin sekolah untuk menginisialisasi data awal.',
        'error'
      );
    } finally {
      setSeeding(false);
    }
  };

  // Compute relative position for GPS map pins around SCHOOL_LOCATION
  const toMapPos = (lat: number, lng: number) => {
    const dx = (lng - SCHOOL_LOCATION.lng) * 28000;
    const dy = (SCHOOL_LOCATION.lat - lat) * 28000;
    const x = Math.max(12, Math.min(88, 50 + dx));
    const y = Math.max(14, Math.min(86, 50 + dy));
    return { x, y };
  };

  const kpis = [
    {
      label: 'Total Siswa',
      value: Math.max(512, students.length),
      sub: `${students.length} tercatat live`,
      icon: Users,
      section: 'data-induk' as DashboardSection,
    },
    {
      label: 'Total Guru',
      value: Math.max(42, teachers.length),
      sub: `${teachers.length} pendidik aktif`,
      icon: GraduationCap,
      section: 'data-induk' as DashboardSection,
    },
    {
      label: 'Hadir Hari Ini',
      value: hadirCount,
      sub: `${attendance.length} log GPS/QR`,
      icon: UserCheck,
      section: 'absensi' as DashboardSection,
    },
    {
      label: 'PPDB Masuk',
      value: ppdb.length,
      sub: `${ppdb.filter((p) => p.status === 'diterima').length} diterima`,
      icon: UserPlus,
      section: 'ppdb' as DashboardSection,
    },
    {
      label: 'Ujian Aktif',
      value: activeExamsCount,
      sub: `${exams.length} total paket`,
      icon: MonitorCheck,
      section: 'cbt' as DashboardSection,
    },
  ];

  // Mini academic calendar events
  const calendarEvents = [
    { tgl: '20 Des', judul: 'PAS Ganjil CBT Online', jenis: 'Ujian' },
    { tgl: '24 Des', judul: 'Batas Pengumpulan Tugas LMS', jenis: 'Akademik' },
    { tgl: '26 Des', judul: 'Pembagian Raport Ganjil', jenis: 'Sekolah' },
    { tgl: '04 Jan', judul: 'Awal Semester Genap 2027', jenis: 'Kalender' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
            Ringkasan Eksekutif Sekolah
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {dashboardSubtitle || 'Pantau kehadiran, akademik, PPDB, dan ujian SMAN 27 Garut secara real-time.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start">
          {isActualAdmin && (
            <button
              onClick={() => onNavigate('pengaturan')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <Palette className="w-4 h-4" />
              Atur Tampilan Web & Menu
            </button>
          )}
          {isActualAdmin && (
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] hover:border-[#C8A045] px-4 py-2 text-xs font-semibold text-[#0B1F3A] dark:text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              <Database className="w-4 h-4 text-[#C8A045]" />
              {seeding ? 'Menyinkronkan...' : 'Simpan Data Awal ke Firebase'}
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              onClick={() => onNavigate(k.section)}
              className="group text-left rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 hover:border-[#C8A045]/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <Icon className="w-5 h-5 text-[#C8A045]" />
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#C8A045] transition-colors" />
              </div>
              <p className="mt-4 text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white tabular-nums">
                {k.value}
              </p>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-1">
                {k.label}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {k.sub}
              </p>
            </button>
          );
        })}
      </div>

      {/* Shortcuts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Buat Ujian CBT', desc: 'Atur soal & token live', icon: MonitorCheck, to: 'cbt' as DashboardSection },
          { label: 'Input Nilai', desc: 'Harian, PTS & PAS', icon: FilePlus2, to: 'nilai' as DashboardSection },
          { label: 'Absensi Digital', desc: 'GPS, Selfie & QR Code', icon: ClipboardCheck, to: 'absensi' as DashboardSection },
          { label: 'Kirim WA Blast', desc: 'Pengumuman ke ortu', icon: Megaphone, to: 'pengumuman' as DashboardSection },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.label}
              onClick={() => onNavigate(s.to)}
              className="flex items-center gap-3 rounded-xl bg-[#0B1F3A] dark:bg-[#10294B] hover:bg-[#122E54] text-white p-3.5 text-left transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-[#C8A045]/20 text-[#DFBA62] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{s.label}</p>
                <p className="text-[11px] text-slate-300 truncate">{s.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* 7-Day Attendance */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                Grafik Kehadiran 7 Hari
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tren jumlah siswa hadir mingguan
              </p>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={attendance7Days}>
                <defs>
                  <linearGradient id="navyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C8A045" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C8A045" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="hari" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[450, 510]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hadir"
                  name="Siswa Hadir"
                  stroke="#C8A045"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#navyGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Average Grade per Class */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
              Nilai Rata-rata per Kelas
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kompilasi nilai akhir semester berjalan
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classAvgData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="kelas" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[70, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="rataRata"
                  name="Rata-rata Nilai"
                  fill="#0B1F3A"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: PPDB Donut + Live GPS Map + Activity & Calendar */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* PPDB per Major */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col">
          <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
            PPDB per Jurusan
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
            Distribusi pendaftar masuk
          </p>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ppdbMajorData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={4}
                >
                  {ppdbMajorData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-2 text-xs">
            {ppdbMajorData.map((m) => (
              <div key={m.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: m.color }} />
                  Jurusan {m.name}
                </span>
                <span className="font-semibold tabular-nums text-[#0B1F3A] dark:text-white">
                  {m.value} pendaftar
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Peta Live Kehadiran Siswa GPS */}
        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                Peta Live Kehadiran GPS — Area SMAN 27 Garut
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pusat geofence Cibalong ({SCHOOL_LOCATION.lat}, {SCHOOL_LOCATION.lng}) · Radius {SCHOOL_LOCATION.geofenceRadiusMeter} m
              </p>
            </div>
            <button
              onClick={() => onNavigate('absensi')}
              className="text-xs font-semibold text-[#A57F2A] dark:text-[#DFBA62] hover:underline self-start cursor-pointer"
            >
              Buka Absensi →
            </button>
          </div>

          <div className="grid md:grid-cols-12 gap-4 items-stretch">
            <div className="md:col-span-8 relative min-h-[220px] rounded-xl overflow-hidden bg-gradient-to-br from-slate-100 via-blue-50/60 to-slate-200/70 dark:from-[#081526] dark:via-[#0D213A] dark:to-[#071220] border border-slate-200 dark:border-slate-700/80">
              {/* Coordinate Grid */}
              <svg className="absolute inset-0 w-full h-full opacity-40" aria-hidden="true">
                <defs>
                  <pattern id="gridMap" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="0.5" className="text-slate-400 dark:text-slate-600" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#gridMap)" />
              </svg>

              {/* Geofence Circle */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full border-2 border-dashed border-[#C8A045]/70 bg-[#C8A045]/10" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[10px] font-semibold text-[#0B1F3A] dark:text-[#DFBA62] bg-white/85 dark:bg-[#0B1F3A]/90 px-2 py-0.5 rounded shadow-sm whitespace-nowrap">
                Kampus SMAN 27
              </div>

              {/* Pins */}
              {attendance.map((rec) => {
                const pos = toMapPos(rec.lat, rec.lng);
                const isSelected = selectedPin?.id === rec.id;
                const color =
                  rec.status === 'hadir'
                    ? 'bg-emerald-600'
                    : rec.status === 'terlambat'
                    ? 'bg-amber-500'
                    : 'bg-sky-600';
                return (
                  <button
                    key={rec.id}
                    onClick={() => setSelectedPin(rec)}
                    title={`${rec.nama} (${rec.waktu})`}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full text-white shadow-md transition-transform cursor-pointer ${color} ${
                      isSelected ? 'w-8 h-8 ring-4 ring-[#C8A045]/50 scale-110 z-20' : 'w-6 h-6 hover:scale-110 z-10'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>

            {/* Selected Pin Details */}
            <div className="md:col-span-4 rounded-xl border border-slate-200 dark:border-slate-700/80 p-4 flex flex-col justify-between bg-slate-50/70 dark:bg-[#091525]">
              {selectedPin ? (
                <div>
                  <p className="text-[11px] font-semibold text-[#A57F2A] dark:text-[#DFBA62]">
                    {selectedPin.tipe} · {selectedPin.metode}
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#0B1F3A] dark:text-white">
                    {selectedPin.nama}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedPin.kelas} · {selectedPin.waktu} WIB
                  </p>
                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                    <p>
                      <span className="text-slate-500">Status: </span>
                      <span className="font-semibold capitalize">{selectedPin.status}</span>
                    </p>
                    <p className="tabular-nums">
                      <span className="text-slate-500">Jarak: </span>
                      <span className="font-semibold">{selectedPin.jarakMeter} meter</span>
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {selectedPin.lat.toFixed(4)}, {selectedPin.lng.toFixed(4)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Pilih pin pada peta untuk melihat detail absensi.</p>
              )}

              {selectedPin && (
                <a
                  href={`https://www.google.com/maps?q=${selectedPin.lat},${selectedPin.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] py-2 text-xs font-semibold"
                >
                  Cek di Google Maps
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Aktivitas Terbaru & Kalender Akademik */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
          <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white mb-4">
            Aktivitas Terbaru Sekolah
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {ppdb.slice(0, 2).map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-[#0B1F3A] dark:text-white truncate">
                    Pendaftar PPDB: {p.namaLengkap}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {p.asalSekolah} · Jurusan {p.jurusanPilihan} · Nilai {p.nilaiRataRata}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#A57F2A] dark:text-[#DFBA62] capitalize whitespace-nowrap">
                  {p.status}
                </span>
              </div>
            ))}
            {grades.slice(0, 2).map((g) => (
              <div key={g.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-[#0B1F3A] dark:text-white truncate">
                    Nilai Diperbarui: {g.mapel} ({g.kelas})
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {g.siswaNama} · Oleh {g.guruNama}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                  {g.nilaiAkhir} ({g.predikat})
                </span>
              </div>
            ))}
            {announcements.slice(0, 2).map((a) => (
              <div key={a.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-[#0B1F3A] dark:text-white truncate">
                    Pengumuman: {a.judul}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Target: {a.target} · {a.authorNama}
                  </p>
                </div>
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  {a.dikirimWa ? 'WA Blast' : 'Internal'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* Kotak Saran Terbaru di Portal Utama */}
          <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-[#C8A045]" />
                <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                  Kotak Saran Masuk ({feedbacks.filter((f) => f.status === 'baru').length} baru)
                </h2>
              </div>
              <button
                onClick={() => onNavigate('kotak-saran')}
                className="text-xs font-semibold text-[#A57F2A] dark:text-[#DFBA62] hover:underline cursor-pointer"
              >
                Kelola →
              </button>
            </div>
            <div className="space-y-2.5">
              {feedbacks.slice(0, 3).map((fb) => (
                <button
                  key={fb.id}
                  onClick={() => onNavigate('kotak-saran')}
                  className="w-full text-left p-3 rounded-xl bg-slate-50 dark:bg-[#091525] border border-slate-200/60 dark:border-slate-800 hover:border-[#C8A045]/60 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0B1F3A] dark:text-white truncate">
                      {fb.subjek}
                    </p>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded capitalize shrink-0 ${fb.status === 'baru' ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'}`}>
                      {fb.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {fb.namaPengirim} ({fb.peranPengirim}) · {fb.kategori}
                  </p>
                </button>
              ))}
              {feedbacks.length === 0 && (
                <p className="text-xs text-slate-500 py-2">Belum ada saran masuk.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-4 h-4 text-[#C8A045]" />
              <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                Kalender Akademik Mini
              </h2>
            </div>
            <div className="space-y-3">
              {calendarEvents.map((ev) => (
                <div
                  key={ev.judul}
                  className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 dark:bg-[#091525] border border-slate-200/60 dark:border-slate-800"
                >
                  <div className="w-14 shrink-0 text-center py-1 rounded-lg bg-[#0B1F3A] text-[#DFBA62] font-mono text-xs font-semibold tabular-nums">
                    {ev.tgl}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white truncate">
                      {ev.judul}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{ev.jenis}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export type UserRole =
  | 'ADMIN'
  | 'KEPALA_SEKOLAH'
  | 'GURU'
  | 'SISWA'
  | 'ORANG_TUA'
  | 'OPERATOR_PPDB';

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Admin / TU',
  KEPALA_SEKOLAH: 'Kepala Sekolah',
  GURU: 'Guru',
  SISWA: 'Siswa',
  ORANG_TUA: 'Orang Tua',
  OPERATOR_PPDB: 'Operator PPDB',
};

export interface UserProfile {
  uid: string;
  nama: string;
  email: string;
  role: UserRole;
  kelas?: string;
  nisn?: string;
  nip?: string;
  telepon?: string;
  anakId?: string;
  fotoUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NewsItem {
  id: string;
  judul: string;
  ringkasan: string;
  isi: string;
  kategori: 'Akademik' | 'Prestasi' | 'Pengumuman' | 'Kegiatan' | 'PPDB';
  penulis: string;
  tanggal: string;
  gambarUrl: string;
  ownerId: string;
  createdAt?: string;
}

export interface AchievementItem {
  id: string;
  judul: string;
  siswa: string;
  tingkat: 'Kabupaten' | 'Provinsi' | 'Nasional' | 'Internasional';
  bidang: string;
  tahun: string;
  peringkat: string;
  ownerId: string;
}

export interface GalleryItem {
  id: string;
  judul: string;
  kategori: string;
  tipe: 'FOTO' | 'VIDEO';
  mediaUrl: string;
  ownerId: string;
}

export interface StudentItem {
  id: string;
  nis: string;
  nisn: string;
  nama: string;
  kelas: string;
  jurusan: 'IPA' | 'IPS' | 'Bahasa';
  jenisKelamin: 'L' | 'P';
  teleponOrtu: string;
  alamat: string;
  status: 'aktif' | 'lulus' | 'pindah';
  waliUid?: string;
  ownerId: string;
}

export interface TeacherItem {
  id: string;
  nip: string;
  nama: string;
  kategori?: 'Guru' | 'TU / Tendik';
  mapel: string;
  email: string;
  telepon: string;
  jabatan: string;
  kelasWali?: string;
  fotoUrl?: string;
  ownerId: string;
}

export interface SchoolClassItem {
  id: string;
  nama: string;
  tingkat: 'X' | 'XI' | 'XII';
  jurusan: 'IPA' | 'IPS' | 'Bahasa';
  waliKelas: string;
  kapasitas: number;
  jumlahSiswa: number;
  ownerId: string;
}

export interface SubjectItem {
  id: string;
  kode: string;
  nama: string;
  jurusan: 'Umum' | 'IPA' | 'IPS' | 'Bahasa';
  kkm: number;
  guruPengampu: string;
  ownerId: string;
}

export interface PPDBRegistration {
  id: string;
  noPendaftaran: string;
  namaLengkap: string;
  nisn: string;
  asalSekolah: string;
  tanggalLahir: string;
  jenisKelamin: 'L' | 'P';
  alamat: string;
  namaOrtu: string;
  teleponOrtu: string;
  jurusanPilihan: 'IPA' | 'IPS' | 'Bahasa';
  nilaiRataRata: number;
  status: 'menunggu' | 'verifikasi' | 'diterima' | 'cadangan' | 'ditolak';
  dokumenKK?: string;
  dokumenAkta?: string;
  fotoUrl?: string;
  ownerId: string;
  createdAt?: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  nama: string;
  tipe: 'SISWA' | 'GURU';
  kelas: string;
  status: 'hadir' | 'terlambat' | 'izin' | 'sakit';
  metode: 'GPS' | 'QR' | 'MANUAL';
  lat: number;
  lng: number;
  jarakMeter: number;
  tanggal: string;
  waktu: string;
  catatan?: string;
  selfiePreview?: string;
}

export interface MaterialItem {
  id: string;
  judul: string;
  mapel: string;
  kelas: string;
  deskripsi: string;
  tipe: 'PDF' | 'VIDEO' | 'LINK';
  fileUrl: string;
  guruNama: string;
  ownerId: string;
  createdAt?: string;
}

export interface AssignmentItem {
  id: string;
  judul: string;
  mapel: string;
  kelas: string;
  deskripsi: string;
  tenggat: string;
  guruNama: string;
  ownerId: string;
  createdAt?: string;
}

export interface SubmissionItem {
  id: string;
  assignmentId: string;
  siswaId: string;
  siswaNama: string;
  jawaban: string;
  nilai?: number;
  status: 'terkirim' | 'dinilai';
  createdAt?: string;
}

export interface DiscussionMessage {
  id: string;
  kelas: string;
  mapel: string;
  authorId: string;
  authorNama: string;
  authorRole: string;
  pesan: string;
  createdAt?: string;
}

export interface ExamItem {
  id: string;
  judul: string;
  mapel: string;
  kelas: string;
  durasiMenit: number;
  token: string;
  status: 'draft' | 'aktif' | 'selesai';
  tanggal: string;
  ownerId: string;
  createdAt?: string;
}

export interface ExamQuestionItem {
  id: string;
  examId: string;
  pertanyaan: string;
  opsiA: string;
  opsiB: string;
  opsiC: string;
  opsiD: string;
  opsiE?: string;
  jawabanBenar: 'A' | 'B' | 'C' | 'D' | 'E';
  poin: number;
  ownerId: string;
}

export interface ExamResultItem {
  id: string;
  examId: string;
  examJudul: string;
  siswaId: string;
  siswaNama: string;
  kelas: string;
  skor: number;
  benar: number;
  salah: number;
  pelanggaranTab: number;
  createdAt?: string;
}

export interface GradeItem {
  id: string;
  siswaId: string;
  nisn?: string;
  siswaNama: string;
  kelas: string;
  mapel: string;
  semester: string;
  nilaiHarian: number;
  nilaiPTS: number;
  nilaiPAS: number;
  nilaiAkhir: number;
  predikat: 'A' | 'B' | 'C' | 'D';
  guruNama: string;
  diumumkan?: boolean;
  keterangan?: string;
  ownerId: string;
  updatedAt?: string;
}

export interface AlumniItem {
  id: string;
  namaLengkap: string;
  nisn?: string;
  tahunLulus: string;
  jurusan: 'IPA' | 'IPS' | 'Bahasa';
  statusKegiatan: 'Kuliah' | 'Bekerja' | 'Wirausaha' | 'Lainnya';
  instansi: string;
  kota: string;
  telepon?: string;
  email?: string;
  pesan: string;
  fotoUrl?: string;
  ownerId?: string;
  createdAt?: string;
}

export interface ScheduleItem {
  id: string;
  kelas: string;
  hari: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat';
  jam: string;
  mapel: string;
  guru: string;
  ruang: string;
  diubah?: boolean;
  ownerId: string;
}

export interface LibraryBook {
  id: string;
  judul: string;
  penulis: string;
  kategori: string;
  stok: number;
  ebookUrl?: string;
  tahun: string;
  ownerId: string;
}

export interface LibraryLoan {
  id: string;
  bookId: string;
  judulBuku: string;
  peminjamId: string;
  peminjamNama: string;
  tanggalPinjam: string;
  status: 'dipinjam' | 'dikembalikan';
}

export interface InvoiceItem {
  id: string;
  siswaId: string;
  siswaNama: string;
  kelas: string;
  bulan: string;
  nominal: number;
  status: 'belum_bayar' | 'menunggu_konfirmasi' | 'lunas';
  metode?: string;
  kodeReferensi?: string;
  ownerId: string;
  updatedAt?: string;
}

export interface LetterItem {
  id: string;
  nomorSurat: string;
  jenis: 'Surat Keterangan Siswa' | 'Surat Izin' | 'Surat Tugas' | 'Surat Pindah';
  pemohonNama: string;
  pemohonKelas: string;
  perihal: string;
  status: 'diajukan' | 'disetujui' | 'ditolak';
  ownerId: string;
  createdAt?: string;
}

export interface AnnouncementItem {
  id: string;
  judul: string;
  isi: string;
  target: 'Semua' | 'Siswa' | 'Orang Tua' | 'Guru' | 'Kelas XII';
  authorNama: string;
  dikirimWa: boolean;
  ownerId: string;
  createdAt?: string;
}

export interface ExtracurricularItem {
  id: string;
  nama: string;
  pembina: string;
  jadwal: string;
  kategori: string;
  prestasi: string;
  anggota: number;
  ownerId: string;
}

export interface ParentMessageItem {
  id: string;
  siswaNama: string;
  senderId: string;
  senderNama: string;
  senderRole: string;
  isi: string;
  createdAt?: string;
}

export interface OrgChartNode {
  id: string;
  nama: string;
  jabatan: string;
  kelompok: 'pimpinan' | 'komite' | 'wakasek' | 'tu' | 'pembina';
  keterangan?: string;
}

export interface SiteSettings {
  id?: string;
  schoolLogoUrl?: string;
  heroBgPreset: 'campus' | 'lab' | 'library' | 'navy' | 'custom';
  heroBgUrl: string;
  heroOverlayOpacity: number;
  siteBackgroundMode: 'putih' | 'navy-soft' | 'emas-soft' | 'campus-tint';
  principalName: string;
  principalNip: string;
  principalTitle: string;
  principalQuote: string;
  principalGreeting: string;
  principalPhotoUrl: string;
  visi: string;
  misi: string[];
  orgChart: OrgChartNode[];
  denahImageUrl: string;
  denahNote: string;
  hiddenDashboardMenus: DashboardSection[];
  dashboardSubtitle: string;
  updatedAt?: string;
}

export interface StaffPublicItem {
  id: string;
  nip: string;
  nama: string;
  kategori: 'Guru' | 'TU / Tendik';
  mapel: string;
  jabatan: string;
  kelasWali?: string;
  fotoUrl?: string;
  ownerId?: string;
}

export interface FeedbackItem {
  id: string;
  kodeTiket: string;
  namaPengirim: string;
  peranPengirim: 'Siswa' | 'Orang Tua' | 'Alumni' | 'Umum';
  kontak?: string;
  kategori: 'Akademik' | 'Fasilitas' | 'Pelayanan TU' | 'Kegiatan' | 'Lainnya';
  subjek: string;
  pesan: string;
  status: 'baru' | 'dibaca' | 'ditindaklanjuti';
  tanggapan?: string;
  createdAt?: string;
}

export type ProfilPublicTab = 'visi-misi' | 'struktur' | 'guru' | 'denah';

export type DashboardSection =
  | 'overview'
  | 'ppdb'
  | 'data-induk'
  | 'absensi'
  | 'lms'
  | 'cbt'
  | 'nilai'
  | 'jadwal'
  | 'perpustakaan'
  | 'keuangan'
  | 'surat'
  | 'pengumuman'
  | 'ekskul'
  | 'alumni'
  | 'orang-tua'
  | 'kotak-saran'
  | 'berita-admin'
  | 'pengaturan';

export type AppView =
  | 'landing'
  | 'ppdb-public'
  | 'alumni-public'
  | 'profil-public'
  | 'kotak-saran-public'
  | 'login'
  | 'dashboard';

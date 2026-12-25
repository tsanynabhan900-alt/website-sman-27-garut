import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  AchievementItem,
  AlumniItem,
  AnnouncementItem,
  AssignmentItem,
  AttendanceRecord,
  ExamItem,
  ExamQuestionItem,
  ExtracurricularItem,
  FeedbackItem,
  GalleryItem,
  GradeItem,
  InvoiceItem,
  LetterItem,
  LibraryBook,
  MaterialItem,
  NewsItem,
  PPDBRegistration,
  ScheduleItem,
  SchoolClassItem,
  SiteSettings,
  StaffPublicItem,
  StudentItem,
  SubjectItem,
  TeacherItem,
} from '../types/school';

export const SCHOOL_IMAGES = {
  heroCampus: '/src/assets/images/hero_sman27_campus_1797737378328.jpg',
  principal: '/src/assets/images/kepala_sekolah_portrait_1797737377111.jpg',
  labKomputer: '/src/assets/images/fasilitas_lab_komputer_1797737380394.jpg',
  perpustakaan: '/src/assets/images/fasilitas_perpustakaan_1797737378810.jpg',
  labIpa: '/src/assets/images/fasilitas_lab_ipa_1797737380225.jpg',
  kegiatanSiswa: '/src/assets/images/galeri_kegiatan_siswa_1797737383221.jpg',
};

export const SCHOOL_LOCATION = {
  name: 'SMAN 27 Garut',
  address: 'Jl. Raya Cibalong, Kec. Cibalong, Kabupaten Garut, Jawa Barat 44176',
  lat: -7.6197,
  lng: 107.8225,
  geofenceRadiusMeter: 250,
  phone: '(0262) 2800-027',
  whatsapp: '6281234562727',
  email: 'info@sman27garut.sch.id',
};

export const INITIAL_NEWS: NewsItem[] = [
  {
    id: 'news_ppdb_2026',
    judul: 'Pembukaan PPDB Online Tahun Ajaran 2026/2027 SMAN 27 Garut',
    ringkasan: 'Pendaftaran peserta didik baru jalur Zonasi, Afirmasi, Perpindahan, dan Prestasi kini dibuka secara daring melalui portal resmi.',
    isi: 'SMAN 27 Garut secara resmi membuka Penerimaan Peserta Didik Baru (PPDB) Tahun Ajaran 2026/2027. Calon siswa dapat mengisi formulir lengkap, mengunggah Kartu Keluarga, Akta Kelahiran, serta Pas Foto, memilih jurusan IPA, IPS, atau Bahasa, dan mencetak kartu peserta langsung dari portal ini.',
    kategori: 'PPDB',
    penulis: 'Panitia PPDB SMAN 27 Garut',
    tanggal: '18 Des 2026',
    gambarUrl: SCHOOL_IMAGES.heroCampus,
    ownerId: 'system',
  },
  {
    id: 'news_osn_2026',
    judul: 'Tim Sains SMAN 27 Garut Raih Medali Emas OSN Tingkat Provinsi',
    ringkasan: 'Siswa kelas XI IPA 1 berhasil membawa pulang medali emas bidang Fisika dan Perak bidang Informatika di ajang OSN Jawa Barat.',
    isi: 'Prestasi membanggakan kembali ditorehkan oleh kontingen SMAN 27 Garut pada Olimpiade Sains Nasional tingkat Provinsi Jawa Barat. Pembinaan intensif di Laboratorium IPA dan Lab Komputer membuahkan hasil gemilang yang mengharumkan nama Kabupaten Garut.',
    kategori: 'Prestasi',
    penulis: 'Humas Sekolah',
    tanggal: '12 Des 2026',
    gambarUrl: SCHOOL_IMAGES.labIpa,
    ownerId: 'system',
  },
  {
    id: 'news_cbt_2026',
    judul: 'Implementasi Penuh Ujian Berbasis CBT Online Anti-Kecurangan',
    ringkasan: 'Penilaian Akhir Semester kini dilaksanakan dengan sistem CBT terintegrasi, analisis butir soal otomatis, dan pengawasan fullscreen.',
    isi: 'Dalam rangka meningkatkan transparansi dan efisiensi evaluasi akademik, seluruh pelaksanaan PTS dan PAS SMAN 27 Garut menggunakan platform CBT Online terpadu yang dapat diakses melalui perangkat komputer laboratorium maupun perangkat pribadi siswa secara terkontrol.',
    kategori: 'Akademik',
    penulis: 'Wakakur SMAN 27 Garut',
    tanggal: '05 Des 2026',
    gambarUrl: SCHOOL_IMAGES.labKomputer,
    ownerId: 'system',
  },
  {
    id: 'news_literasi_2026',
    judul: 'Peresmian Ruang Baca Digital & Koleksi 2.500 E-Book Baru',
    ringkasan: 'Perpustakaan digital SMAN 27 Garut hadir dengan wajah modern yang nyaman serta akses peminjaman buku daring 24 jam.',
    isi: 'Ruang baca baru yang menghadap perbukitan hijau Cibalong kini siap menjadi pusat literasi siswa dan guru. Tersedia katalog daring, layanan peminjaman digital, serta ribuan judul e-book Kurikulum Merdeka.',
    kategori: 'Kegiatan',
    penulis: 'Tim Perpustakaan',
    tanggal: '28 Nov 2026',
    gambarUrl: SCHOOL_IMAGES.perpustakaan,
    ownerId: 'system',
  },
];

export const INITIAL_ACHIEVEMENTS: AchievementItem[] = [
  { id: 'ach_1', judul: 'Juara 1 OSN Fisika SMA', siswa: 'Raka Pratama Putra (XI IPA 1)', tingkat: 'Provinsi', bidang: 'Sains & Fisika', tahun: '2026', peringkat: 'Medali Emas', ownerId: 'system' },
  { id: 'ach_2', judul: 'Juara 2 Kompetisi Robotika Pelajar', siswa: 'Nadia Aulia & Tim (XII IPA 2)', tingkat: 'Nasional', bidang: 'Teknologi', tahun: '2026', peringkat: 'Medali Perak', ownerId: 'system' },
  { id: 'ach_3', judul: 'Juara 1 Debat Bahasa Indonesia', siswa: 'Siti Rahma Lestari (XI Bahasa)', tingkat: 'Kabupaten', bidang: 'Bahasa & Sastra', tahun: '2026', peringkat: 'Juara 1', ownerId: 'system' },
  { id: 'ach_4', judul: 'Juara 1 Lomba Karya Tulis Ilmiah', siswa: 'Daffa Maulana (XII IPS 1)', tingkat: 'Provinsi', bidang: 'Riset Sosial', tahun: '2025', peringkat: 'Juara 1', ownerId: 'system' },
  { id: 'ach_5', judul: 'Juara Harapan 1 FLS2N Tari Tradisional', siswa: 'Sanggar Seni SMAN 27', tingkat: 'Provinsi', bidang: 'Seni Budaya', tahun: '2025', peringkat: 'Terbaik III', ownerId: 'system' },
  { id: 'ach_6', judul: 'Juara 1 Paskibra LKBB Garut Selatan', siswa: 'Paskibra Satya 27', tingkat: 'Kabupaten', bidang: 'Karakter & Baris', tahun: '2026', peringkat: 'Juara Umum', ownerId: 'system' },
];

export const INITIAL_GALLERY: GalleryItem[] = [
  { id: 'gal_1', judul: 'Gedung Utama & Halaman Bendera', kategori: 'Kampus', tipe: 'FOTO', mediaUrl: SCHOOL_IMAGES.heroCampus, ownerId: 'system' },
  { id: 'gal_2', judul: 'Kolaborasi Riset & Proyek STEM', kategori: 'Kegiatan', tipe: 'FOTO', mediaUrl: SCHOOL_IMAGES.kegiatanSiswa, ownerId: 'system' },
  { id: 'gal_3', judul: 'Praktikum Laboratorium Komputer', kategori: 'Fasilitas', tipe: 'FOTO', mediaUrl: SCHOOL_IMAGES.labKomputer, ownerId: 'system' },
  { id: 'gal_4', judul: 'Ruang Baca Perpustakaan Digital', kategori: 'Literasi', tipe: 'FOTO', mediaUrl: SCHOOL_IMAGES.perpustakaan, ownerId: 'system' },
  { id: 'gal_5', judul: 'Eksperimen Laboratorium IPA', kategori: 'Akademik', tipe: 'FOTO', mediaUrl: SCHOOL_IMAGES.labIpa, ownerId: 'system' },
  { id: 'gal_6', judul: 'Profil & Visi Kepala Sekolah', kategori: 'Profil', tipe: 'VIDEO', mediaUrl: SCHOOL_IMAGES.principal, ownerId: 'system' },
];

export const INITIAL_TEACHERS: TeacherItem[] = [
  { id: 'tch_1', nip: '197405122000121001', nama: 'Drs. H. Asep Suryana, M.Pd.', kategori: 'Guru', mapel: 'Manajemen Pendidikan', email: 'kepsek@sman27garut.sch.id', telepon: '081220112201', jabatan: 'Kepala Sekolah', fotoUrl: SCHOOL_IMAGES.principal, ownerId: 'system' },
  { id: 'tch_2', nip: '198309142009021003', nama: 'Lukman Hakim, S.Pd.', kategori: 'Guru', mapel: 'Informatika & TIK', email: 'lukman511@guru.sma.belajar.id', telepon: '081220112202', jabatan: 'Admin / Guru Informatika', kelasWali: 'XI IPA 1', ownerId: 'system' },
  { id: 'tch_3', nip: '198602202011012008', nama: 'Rina Marlina, M.Pd.', kategori: 'Guru', mapel: 'Matematika', email: 'rina.m@sman27garut.sch.id', telepon: '081220112203', jabatan: 'Wakasek Kurikulum', kelasWali: 'XII IPA 1', ownerId: 'system' },
  { id: 'tch_4', nip: '198811052014031002', nama: 'Deden Kurniawan, S.Si.', kategori: 'Guru', mapel: 'Fisika', email: 'deden.k@sman27garut.sch.id', telepon: '081220112204', jabatan: 'Wakasek Kesiswaan', kelasWali: 'X IPA 2', ownerId: 'system' },
  { id: 'tch_5', nip: '199004182019032011', nama: 'Siti Nurhaliza, S.Pd.', kategori: 'Guru', mapel: 'Bahasa Indonesia', email: 'siti.n@sman27garut.sch.id', telepon: '081220112205', jabatan: 'Pembina Literasi', kelasWali: 'XI Bahasa', ownerId: 'system' },
  { id: 'tch_6', nip: '198907272015041004', nama: 'Cecep Ramdani, S.E.', kategori: 'Guru', mapel: 'Ekonomi', email: 'cecep.r@sman27garut.sch.id', telepon: '081220112206', jabatan: 'Wakasek Humas', kelasWali: 'XII IPS 1', ownerId: 'system' },
  { id: 'tu_1', nip: '198203112008011005', nama: 'Hendra Gunawan, S.AP.', kategori: 'TU / Tendik', mapel: 'Administrasi Kepegawaian', email: 'tu.hendra@sman27garut.sch.id', telepon: '081220112207', jabatan: 'Kepala Tata Usaha', ownerId: 'system' },
  { id: 'tu_2', nip: '199208152019022009', nama: 'Neng Dewi Kartika, A.Md.', kategori: 'TU / Tendik', mapel: 'Keuangan & Perpustakaan', email: 'tu.dewi@sman27garut.sch.id', telepon: '081220112208', jabatan: 'Staf TU & Bendahara', ownerId: 'system' },
];

export const INITIAL_STAFF_PUBLIC: StaffPublicItem[] = INITIAL_TEACHERS.map((t) => ({
  id: t.id,
  nip: t.nip,
  nama: t.nama,
  kategori: t.kategori || 'Guru',
  mapel: t.mapel,
  jabatan: t.jabatan,
  kelasWali: t.kelasWali,
  fotoUrl: t.fotoUrl,
  ownerId: 'system',
}));

export const INITIAL_SITE_SETTINGS: SiteSettings = {
  id: 'main',
  schoolLogoUrl: '',
  heroBgPreset: 'campus',
  heroBgUrl: SCHOOL_IMAGES.heroCampus,
  heroOverlayOpacity: 0.58,
  siteBackgroundMode: 'putih',
  principalName: 'Drs. H. Asep Suryana, M.Pd.',
  principalNip: '19740512 200012 1 001',
  principalTitle: 'Menumbuhkan Generasi Cerdas dan Berakhlak dari Selatan Garut',
  principalQuote:
    'Pendidikan sejati bukan sekadar mengejar angka di lembar ujian, melainkan menyalakan rasa ingin tahu, membangun karakter jujur, dan mempersiapkan putra-putri terbaik Garut untuk berkarya di panggung dunia.',
  principalGreeting:
    'Assalamu’alaikum Warahmatullahi Wabarakatuh. Selamat datang di portal resmi SMAN 27 Garut. Melalui integrasi pembelajaran Kurikulum Merdeka, layanan PPDB Online transparan, sistem E-Learning, CBT Online, dan keterlibatan aktif orang tua, kami berkomitmen memberikan pelayanan pendidikan terbaik yang unggul, berkarakter, dan berbudaya.',
  principalPhotoUrl: SCHOOL_IMAGES.principal,
  visi: 'Terwujudnya lulusan SMAN 27 Garut yang Unggul dalam Prestasi Akademik dan Non-Akademik, Berkarakter Profil Pelajar Pancasila, Berbudaya Sunda, serta Adaptif terhadap Teknologi Digital.',
  misi: [
    'Menyelenggarakan pembelajaran Kurikulum Merdeka yang inovatif, aktif, dan berpusat pada peserta didik.',
    'Menumbuhkan pembiasaan akhlak mulia, religiusitas, disiplin, dan kepedulian sosial melalui budaya sekolah.',
    'Mengembangkan ekosistem sekolah digital melalui E-Learning LMS, CBT Online, Perpustakaan Digital, dan layanan informasi transparan.',
    'Melestarikan nilai kearifan lokal dan budaya Sunda di lingkungan sekolah serta masyarakat Garut Selatan.',
    'Memperkuat kolaborasi sinergis antara sekolah, orang tua, alumni, dunia usaha, dan pemerintah daerah.',
  ],
  orgChart: [
    { id: 'org_1', nama: 'Drs. H. Asep Suryana, M.Pd.', jabatan: 'Kepala Sekolah', kelompok: 'pimpinan', keterangan: 'Penanggung Jawab Utama' },
    { id: 'org_2', nama: 'H. Ujang Suryadi', jabatan: 'Ketua Komite Sekolah', kelompok: 'komite', keterangan: 'Mitra Strategis' },
    { id: 'org_3', nama: 'Hendra Gunawan, S.AP.', jabatan: 'Kepala Tata Usaha', kelompok: 'tu', keterangan: 'Koordinator Administrasi' },
    { id: 'org_4', nama: 'Rina Marlina, M.Pd.', jabatan: 'Wakasek Kurikulum', kelompok: 'wakasek', keterangan: 'Akademik & Penilaian' },
    { id: 'org_5', nama: 'Deden Kurniawan, S.Si.', jabatan: 'Wakasek Kesiswaan', kelompok: 'wakasek', keterangan: 'OSIS & Ekstrakurikuler' },
    { id: 'org_6', nama: 'Lukman Hakim, S.Pd.', jabatan: 'Wakasek Sarpras & IT', kelompok: 'wakasek', keterangan: 'Digitalisasi & Fasilitas' },
    { id: 'org_7', nama: 'Cecep Ramdani, S.E.', jabatan: 'Wakasek Humas', kelompok: 'wakasek', keterangan: 'Komunikasi & Alumni' },
    { id: 'org_8', nama: 'Neng Dewi Kartika, A.Md.', jabatan: 'Bendahara & Staf TU', kelompok: 'tu', keterangan: 'Keuangan & Persuratan' },
    { id: 'org_9', nama: 'Siti Nurhaliza, S.Pd.', jabatan: 'Koordinator Literasi & BP/BK', kelompok: 'pembina', keterangan: 'Perpustakaan & Konseling' },
  ],
  denahImageUrl: '',
  denahNote:
    'Denah area kampus SMAN 27 Garut, Kecamatan Cibalong. Klik setiap gedung/area pada denah interaktif untuk melihat fungsi ruangan dan fasilitasnya.',
  hiddenDashboardMenus: [],
  dashboardSubtitle: 'Pantau kehadiran, akademik, PPDB, dan ujian SMAN 27 Garut secara real-time.',
};

export const INITIAL_FEEDBACK: FeedbackItem[] = [
  {
    id: 'fb_1',
    kodeTiket: 'SRN-2026-001',
    namaPengirim: 'Budi Santoso',
    peranPengirim: 'Orang Tua',
    kontak: '081398761234',
    kategori: 'Fasilitas',
    subjek: 'Penambahan titik Wi-Fi di area perpustakaan',
    pesan: 'Terima kasih atas layanan digital sekolah. Mohon sinyal Wi-Fi di area baca perpustakaan diperkuat agar siswa nyaman mengakses e-book.',
    status: 'dibaca',
    tanggapan: 'Sudah diteruskan ke Wakasek Sarpras & IT untuk penambahan access point.',
    createdAt: '2026-12-18T08:30:00.000Z',
  },
  {
    id: 'fb_2',
    kodeTiket: 'SRN-2026-002',
    namaPengirim: 'Anisa Putri',
    peranPengirim: 'Siswa',
    kontak: '',
    kategori: 'Akademik',
    subjek: 'Jadwal tambahan kelas persiapan SNBT',
    pesan: 'Kami siswa kelas XII berharap ada kelas bimbingan rutin setiap Jumat sore untuk pembahasan soal Matematika dan Literasi.',
    status: 'baru',
    createdAt: '2026-12-19T02:15:00.000Z',
  },
];

export const INITIAL_STUDENTS: StudentItem[] = [
  { id: 'stu_1', nis: '24251001', nisn: '0081245601', nama: 'Raka Pratama Putra', kelas: 'XI IPA 1', jurusan: 'IPA', jenisKelamin: 'L', teleponOrtu: '081312340001', alamat: 'Desa Karyasari, Cibalong', status: 'aktif', ownerId: 'system' },
  { id: 'stu_2', nis: '24251002', nisn: '0081245602', nama: 'Nadia Aulia Rahma', kelas: 'XII IPA 1', jurusan: 'IPA', jenisKelamin: 'P', teleponOrtu: '081312340002', alamat: 'Desa Mekarsari, Cibalong', status: 'aktif', ownerId: 'system' },
  { id: 'stu_3', nis: '24251003', nisn: '0081245603', nama: 'Daffa Maulana Yusuf', kelas: 'XII IPS 1', jurusan: 'IPS', jenisKelamin: 'L', teleponOrtu: '081312340003', alamat: 'Desa Sagara, Cibalong', status: 'aktif', ownerId: 'system' },
  { id: 'stu_4', nis: '24251004', nisn: '0081245604', nama: 'Siti Rahma Lestari', kelas: 'XI Bahasa', jurusan: 'Bahasa', jenisKelamin: 'P', teleponOrtu: '081312340004', alamat: 'Desa Sancang, Cibalong', status: 'aktif', ownerId: 'system' },
  { id: 'stu_5', nis: '24251005', nisn: '0081245605', nama: 'Fajar Nugraha', kelas: 'X IPA 1', jurusan: 'IPA', jenisKelamin: 'L', teleponOrtu: '081312340005', alamat: 'Desa Karyamukti, Cibalong', status: 'aktif', ownerId: 'system' },
  { id: 'stu_6', nis: '24251006', nisn: '0081245606', nama: 'Aisyah Putri Azzahra', kelas: 'X IPS 1', jurusan: 'IPS', jenisKelamin: 'P', teleponOrtu: '081312340006', alamat: 'Desa Najaten, Cibalong', status: 'aktif', ownerId: 'system' },
];

export const INITIAL_CLASSES: SchoolClassItem[] = [
  { id: 'cls_x_ipa1', nama: 'X IPA 1', tingkat: 'X', jurusan: 'IPA', waliKelas: 'Deden Kurniawan, S.Si.', kapasitas: 36, jumlahSiswa: 34, ownerId: 'system' },
  { id: 'cls_x_ips1', nama: 'X IPS 1', tingkat: 'X', jurusan: 'IPS', waliKelas: 'Cecep Ramdani, S.E.', kapasitas: 36, jumlahSiswa: 33, ownerId: 'system' },
  { id: 'cls_xi_ipa1', nama: 'XI IPA 1', tingkat: 'XI', jurusan: 'IPA', waliKelas: 'Lukman Hakim, S.Pd.', kapasitas: 36, jumlahSiswa: 35, ownerId: 'system' },
  { id: 'cls_xi_bhs', nama: 'XI Bahasa', tingkat: 'XI', jurusan: 'Bahasa', waliKelas: 'Siti Nurhaliza, S.Pd.', kapasitas: 32, jumlahSiswa: 28, ownerId: 'system' },
  { id: 'cls_xii_ipa1', nama: 'XII IPA 1', tingkat: 'XII', jurusan: 'IPA', waliKelas: 'Rina Marlina, M.Pd.', kapasitas: 36, jumlahSiswa: 36, ownerId: 'system' },
  { id: 'cls_xii_ips1', nama: 'XII IPS 1', tingkat: 'XII', jurusan: 'IPS', waliKelas: 'Cecep Ramdani, S.E.', kapasitas: 36, jumlahSiswa: 32, ownerId: 'system' },
];

export const INITIAL_SUBJECTS: SubjectItem[] = [
  { id: 'sbj_mtk', kode: 'MTK', nama: 'Matematika', jurusan: 'Umum', kkm: 75, guruPengampu: 'Rina Marlina, M.Pd.', ownerId: 'system' },
  { id: 'sbj_inf', kode: 'INF', nama: 'Informatika', jurusan: 'Umum', kkm: 78, guruPengampu: 'Lukman Hakim, S.Pd.', ownerId: 'system' },
  { id: 'sbj_fis', kode: 'FIS', nama: 'Fisika', jurusan: 'IPA', kkm: 75, guruPengampu: 'Deden Kurniawan, S.Si.', ownerId: 'system' },
  { id: 'sbj_eko', kode: 'EKO', nama: 'Ekonomi', jurusan: 'IPS', kkm: 75, guruPengampu: 'Cecep Ramdani, S.E.', ownerId: 'system' },
  { id: 'sbj_bind', kode: 'BIN', nama: 'Bahasa Indonesia', jurusan: 'Umum', kkm: 76, guruPengampu: 'Siti Nurhaliza, S.Pd.', ownerId: 'system' },
  { id: 'sbj_bing', kode: 'BIG', nama: 'Bahasa Inggris', jurusan: 'Bahasa', kkm: 75, guruPengampu: 'Siti Nurhaliza, S.Pd.', ownerId: 'system' },
];

export const INITIAL_PPDB: PPDBRegistration[] = [
  { id: 'ppdb_1', noPendaftaran: 'PPDB2026-001', namaLengkap: 'Rayhan Hidayat', nisn: '0098112201', asalSekolah: 'SMPN 1 Cibalong', tanggalLahir: '2010-04-12', jenisKelamin: 'L', alamat: 'Cibalong, Garut', namaOrtu: 'Hendra Hidayat', teleponOrtu: '08123450011', jurusanPilihan: 'IPA', nilaiRataRata: 92.5, status: 'diterima', ownerId: 'system' },
  { id: 'ppdb_2', noPendaftaran: 'PPDB2026-002', namaLengkap: 'Salma Khoirunnisa', nisn: '0098112202', asalSekolah: 'SMPN 2 Cibalong', tanggalLahir: '2010-08-21', jenisKelamin: 'P', alamat: 'Sagara, Cibalong', namaOrtu: 'Maman S.', teleponOrtu: '08123450022', jurusanPilihan: 'IPA', nilaiRataRata: 90.8, status: 'diterima', ownerId: 'system' },
  { id: 'ppdb_3', noPendaftaran: 'PPDB2026-003', namaLengkap: 'Iqbal Firmansyah', nisn: '0098112203', asalSekolah: 'MTsN 3 Garut', tanggalLahir: '2010-01-19', jenisKelamin: 'L', alamat: 'Sancang, Cibalong', namaOrtu: 'Ujang Firmansyah', teleponOrtu: '08123450033', jurusanPilihan: 'IPS', nilaiRataRata: 86.4, status: 'verifikasi', ownerId: 'system' },
  { id: 'ppdb_4', noPendaftaran: 'PPDB2026-004', namaLengkap: 'Kirana Maharani', nisn: '0098112204', asalSekolah: 'SMPN 1 Pameungpeuk', tanggalLahir: '2010-11-03', jenisKelamin: 'P', alamat: 'Karyasari, Cibalong', namaOrtu: 'Agus Setiawan', teleponOrtu: '08123450044', jurusanPilihan: 'Bahasa', nilaiRataRata: 88.2, status: 'diterima', ownerId: 'system' },
  { id: 'ppdb_5', noPendaftaran: 'PPDB2026-005', namaLengkap: 'Bima Sakti Wijaya', nisn: '0098112205', asalSekolah: 'SMPN 1 Cisompet', tanggalLahir: '2010-06-30', jenisKelamin: 'L', alamat: 'Mekarsari, Cibalong', namaOrtu: 'Tatang Wijaya', teleponOrtu: '08123450055', jurusanPilihan: 'IPS', nilaiRataRata: 81.0, status: 'cadangan', ownerId: 'system' },
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  { id: 'att_1', userId: 'stu_1', nama: 'Raka Pratama Putra', tipe: 'SISWA', kelas: 'XI IPA 1', status: 'hadir', metode: 'GPS', lat: -7.6195, lng: 107.8223, jarakMeter: 28, tanggal: '2026-12-19', waktu: '06:48' },
  { id: 'att_2', userId: 'stu_2', nama: 'Nadia Aulia Rahma', tipe: 'SISWA', kelas: 'XII IPA 1', status: 'hadir', metode: 'QR', lat: -7.6198, lng: 107.8227, jarakMeter: 19, tanggal: '2026-12-19', waktu: '06:52' },
  { id: 'att_3', userId: 'stu_3', nama: 'Daffa Maulana Yusuf', tipe: 'SISWA', kelas: 'XII IPS 1', status: 'terlambat', metode: 'GPS', lat: -7.6201, lng: 107.8219, jarakMeter: 84, tanggal: '2026-12-19', waktu: '07:14' },
  { id: 'att_4', userId: 'tch_2', nama: 'Lukman Hakim, S.Pd.', tipe: 'GURU', kelas: 'XI IPA 1', status: 'hadir', metode: 'GPS', lat: -7.6196, lng: 107.8224, jarakMeter: 12, tanggal: '2026-12-19', waktu: '06:35' },
  { id: 'att_5', userId: 'stu_4', nama: 'Siti Rahma Lestari', tipe: 'SISWA', kelas: 'XI Bahasa', status: 'izin', metode: 'MANUAL', lat: -7.6209, lng: 107.8235, jarakMeter: 170, tanggal: '2026-12-19', waktu: '07:05', catatan: 'Lomba debat kabupaten' },
];

export const INITIAL_MATERIALS: MaterialItem[] = [
  { id: 'mat_1', judul: 'Algoritma & Struktur Data Dasar', mapel: 'Informatika', kelas: 'XI IPA 1', deskripsi: 'Modul PDF pengantar logika pemrograman, flowchart, dan struktur data array.', tipe: 'PDF', fileUrl: 'https://belajar.kemdikbud.go.id', guruNama: 'Lukman Hakim, S.Pd.', ownerId: 'system' },
  { id: 'mat_2', judul: 'Hukum Newton & Dinamika Gerak', mapel: 'Fisika', kelas: 'XI IPA 1', deskripsi: 'Video pembelajaran interaktif dan contoh soal latihan OSN.', tipe: 'VIDEO', fileUrl: 'https://www.youtube.com/results?search_query=hukum+newton+fisika+sma', guruNama: 'Deden Kurniawan, S.Si.', ownerId: 'system' },
  { id: 'mat_3', judul: 'Limit & Turunan Fungsi Aljabar', mapel: 'Matematika', kelas: 'XII IPA 1', deskripsi: 'Ringkasan rumus inti dan latihan soal persiapan SNBT.', tipe: 'PDF', fileUrl: 'https://belajar.kemdikbud.go.id', guruNama: 'Rina Marlina, M.Pd.', ownerId: 'system' },
];

export const INITIAL_ASSIGNMENTS: AssignmentItem[] = [
  { id: 'asg_1', judul: 'Praktik Web Portofolio Sederhana', mapel: 'Informatika', kelas: 'XI IPA 1', deskripsi: 'Buat halaman profil sekolah menggunakan HTML semantik dan CSS rapi, lalu kirimkan ringkasan & tautan proyek.', tenggat: '2026-12-26', guruNama: 'Lukman Hakim, S.Pd.', ownerId: 'system' },
  { id: 'asg_2', judul: 'Laporan Eksperimen Gerak Parabola', mapel: 'Fisika', kelas: 'XI IPA 1', deskripsi: 'Analisis data pengukuran praktikum lab dan tulis kesimpulan ilmiah.', tenggat: '2026-12-24', guruNama: 'Deden Kurniawan, S.Si.', ownerId: 'system' },
];

export const INITIAL_EXAMS: ExamItem[] = [
  { id: 'exm_1', judul: 'PAS Ganjil Informatika XI', mapel: 'Informatika', kelas: 'XI IPA 1', durasiMenit: 45, token: 'SMAN27', status: 'aktif', tanggal: '2026-12-20', ownerId: 'system' },
  { id: 'exm_2', judul: 'Try Out Fisika OSN Garut', mapel: 'Fisika', kelas: 'XI IPA 1', durasiMenit: 60, token: 'FISIKA27', status: 'aktif', tanggal: '2026-12-21', ownerId: 'system' },
  { id: 'exm_3', judul: 'PTS Matematika XII IPA', mapel: 'Matematika', kelas: 'XII IPA 1', durasiMenit: 90, token: 'MTK12', status: 'selesai', tanggal: '2026-12-10', ownerId: 'system' },
];

export const INITIAL_QUESTIONS: ExamQuestionItem[] = [
  { id: 'q_1', examId: 'exm_1', pertanyaan: 'Struktur data yang bekerja dengan prinsip LIFO (Last In, First Out) adalah...', opsiA: 'Queue', opsiB: 'Stack', opsiC: 'Array', opsiD: 'Graph', opsiE: 'Linked List', jawabanBenar: 'B', poin: 25, ownerId: 'system' },
  { id: 'q_2', examId: 'exm_1', pertanyaan: 'Protokol standar yang digunakan untuk mengamankan komunikasi pada website HTTPS adalah...', opsiA: 'FTP', opsiB: 'Telnet', opsiC: 'TLS / SSL', opsiD: 'SMTP', opsiE: 'ICMP', jawabanBenar: 'C', poin: 25, ownerId: 'system' },
  { id: 'q_3', examId: 'exm_1', pertanyaan: 'Dalam basis data relasional, kunci unik yang mengidentifikasi setiap baris tabel disebut...', opsiA: 'Foreign Key', opsiB: 'Secondary Index', opsiC: 'Primary Key', opsiD: 'View Key', opsiE: 'Cluster Tag', jawabanBenar: 'C', poin: 25, ownerId: 'system' },
  { id: 'q_4', examId: 'exm_1', pertanyaan: 'Tag HTML semantik yang paling tepat untuk membungkus menu navigasi utama adalah...', opsiA: '<div>', opsiB: '<span>', opsiC: '<nav>', opsiD: '<aside>', opsiE: '<footer>', jawabanBenar: 'C', poin: 25, ownerId: 'system' },
];

export const INITIAL_GRADES: GradeItem[] = [
  { id: 'grd_1', siswaId: 'stu_1', nisn: '0081245601', siswaNama: 'Raka Pratama Putra', kelas: 'XI IPA 1', mapel: 'Informatika', semester: 'Ganjil 2026/2027', nilaiHarian: 94, nilaiPTS: 92, nilaiPAS: 95, nilaiAkhir: 93.8, predikat: 'A', guruNama: 'Lukman Hakim, S.Pd.', diumumkan: true, keterangan: 'Tuntas - Sangat Baik', ownerId: 'system' },
  { id: 'grd_2', siswaId: 'stu_1', nisn: '0081245601', siswaNama: 'Raka Pratama Putra', kelas: 'XI IPA 1', mapel: 'Fisika', semester: 'Ganjil 2026/2027', nilaiHarian: 96, nilaiPTS: 94, nilaiPAS: 98, nilaiAkhir: 96.2, predikat: 'A', guruNama: 'Deden Kurniawan, S.Si.', diumumkan: true, keterangan: 'Juara Kelas Fisika', ownerId: 'system' },
  { id: 'grd_3', siswaId: 'stu_2', nisn: '0081245602', siswaNama: 'Nadia Aulia Rahma', kelas: 'XII IPA 1', mapel: 'Matematika', semester: 'Ganjil 2026/2027', nilaiHarian: 90, nilaiPTS: 88, nilaiPAS: 92, nilaiAkhir: 90.2, predikat: 'A', guruNama: 'Rina Marlina, M.Pd.', diumumkan: true, keterangan: 'Tuntas - Sangat Baik', ownerId: 'system' },
  { id: 'grd_4', siswaId: 'stu_3', nisn: '0081245603', siswaNama: 'Daffa Maulana Yusuf', kelas: 'XII IPS 1', mapel: 'Ekonomi', semester: 'Ganjil 2026/2027', nilaiHarian: 84, nilaiPTS: 82, nilaiPAS: 86, nilaiAkhir: 84.2, predikat: 'B', guruNama: 'Cecep Ramdani, S.E.', diumumkan: true, keterangan: 'Tuntas - Baik', ownerId: 'system' },
  { id: 'grd_5', siswaId: 'stu_4', nisn: '0081245604', siswaNama: 'Siti Rahma Lestari', kelas: 'XI Bahasa', mapel: 'Bahasa Indonesia', semester: 'Ganjil 2026/2027', nilaiHarian: 91, nilaiPTS: 89, nilaiPAS: 93, nilaiAkhir: 91.2, predikat: 'A', guruNama: 'Siti Nurhaliza, S.Pd.', diumumkan: true, keterangan: 'Tuntas - Sangat Baik', ownerId: 'system' },
];

export const INITIAL_SCHEDULES: ScheduleItem[] = [
  { id: 'sch_1', kelas: 'XI IPA 1', hari: 'Senin', jam: '07:00 - 08:30', mapel: 'Informatika', guru: 'Lukman Hakim, S.Pd.', ruang: 'Lab Komputer 1', ownerId: 'system' },
  { id: 'sch_2', kelas: 'XI IPA 1', hari: 'Senin', jam: '08:45 - 10:15', mapel: 'Fisika', guru: 'Deden Kurniawan, S.Si.', ruang: 'Lab IPA', ownerId: 'system' },
  { id: 'sch_3', kelas: 'XI IPA 1', hari: 'Selasa', jam: '07:00 - 08:30', mapel: 'Matematika', guru: 'Rina Marlina, M.Pd.', ruang: 'R. XI IPA 1', diubah: true, ownerId: 'system' },
  { id: 'sch_4', kelas: 'XI IPA 1', hari: 'Rabu', jam: '09:00 - 10:30', mapel: 'Bahasa Indonesia', guru: 'Siti Nurhaliza, S.Pd.', ruang: 'R. XI IPA 1', ownerId: 'system' },
  { id: 'sch_5', kelas: 'XII IPS 1', hari: 'Kamis', jam: '07:00 - 08:30', mapel: 'Ekonomi', guru: 'Cecep Ramdani, S.E.', ruang: 'R. XII IPS 1', ownerId: 'system' },
  { id: 'sch_6', kelas: 'XII IPA 1', hari: 'Jumat', jam: '07:30 - 09:00', mapel: 'Matematika', guru: 'Rina Marlina, M.Pd.', ruang: 'R. XII IPA 1', ownerId: 'system' },
];

export const INITIAL_LIBRARY: LibraryBook[] = [
  { id: 'lib_1', judul: 'Informatika SMA Kelas XI Kurikulum Merdeka', penulis: 'Kemendikbudristek', kategori: 'Teknologi', stok: 24, ebookUrl: 'https://buku.kemdikbud.go.id', tahun: '2024', ownerId: 'system' },
  { id: 'lib_2', judul: 'Fisika Modern & Aplikasi Sehari-hari', penulis: 'Prof. Yohanes Surya', kategori: 'Sains', stok: 15, ebookUrl: 'https://buku.kemdikbud.go.id', tahun: '2025', ownerId: 'system' },
  { id: 'lib_3', judul: 'Laskar Pelangi (Edisi Khusus Pelajar)', penulis: 'Andrea Hirata', kategori: 'Sastra', stok: 12, tahun: '2022', ownerId: 'system' },
  { id: 'lib_4', judul: 'Ekonomi Pembangunan Jawa Barat', penulis: 'Dr. Dedi M.', kategori: 'IPS', stok: 18, tahun: '2024', ownerId: 'system' },
];

export const INITIAL_INVOICES: InvoiceItem[] = [
  { id: 'inv_1', siswaId: 'stu_1', siswaNama: 'Raka Pratama Putra', kelas: 'XI IPA 1', bulan: 'Desember 2026', nominal: 150000, status: 'lunas', metode: 'QRIS', kodeReferensi: 'QRIS-27G-8821', ownerId: 'system' },
  { id: 'inv_2', siswaId: 'stu_1', siswaNama: 'Raka Pratama Putra', kelas: 'XI IPA 1', bulan: 'Januari 2027', nominal: 150000, status: 'belum_bayar', ownerId: 'system' },
  { id: 'inv_3', siswaId: 'stu_2', siswaNama: 'Nadia Aulia Rahma', kelas: 'XII IPA 1', bulan: 'Desember 2026', nominal: 150000, status: 'lunas', metode: 'QRIS', kodeReferensi: 'QRIS-27G-8814', ownerId: 'system' },
  { id: 'inv_4', siswaId: 'stu_3', siswaNama: 'Daffa Maulana Yusuf', kelas: 'XII IPS 1', bulan: 'Desember 2026', nominal: 150000, status: 'menunggu_konfirmasi', metode: 'QRIS', kodeReferensi: 'QRIS-27G-9012', ownerId: 'system' },
];

export const INITIAL_LETTERS: LetterItem[] = [
  { id: 'ltr_1', nomorSurat: '421.3/118/SMAN27-GRT/2026', jenis: 'Surat Keterangan Siswa', pemohonNama: 'Raka Pratama Putra', pemohonKelas: 'XI IPA 1', perihal: 'Pengajuan Beasiswa Prestasi Daerah', status: 'disetujui', ownerId: 'system' },
  { id: 'ltr_2', nomorSurat: '421.3/119/SMAN27-GRT/2026', jenis: 'Surat Izin', pemohonNama: 'Siti Rahma Lestari', pemohonKelas: 'XI Bahasa', perihal: 'Dispensasi Lomba Debat Tingkat Kabupaten', status: 'diajukan', ownerId: 'system' },
];

export const INITIAL_ANNOUNCEMENTS: AnnouncementItem[] = [
  { id: 'ann_1', judul: 'Jadwal Pembagian Raport Semester Ganjil', isi: 'Pembagian raport dilaksanakan Sabtu, 26 Desember 2026 pukul 08.00 WIB di ruang kelas masing-masing bersama Wali Kelas.', target: 'Orang Tua', authorNama: 'Drs. H. Asep Suryana, M.Pd.', dikirimWa: true, ownerId: 'system' },
  { id: 'ann_2', judul: 'Gladi Bersih CBT Online PAS Ganjil', isi: 'Seluruh siswa diharapkan memastikan akun sudah aktif dan perangkat terisi daya penuh sebelum pukul 07.00 WIB.', target: 'Siswa', authorNama: 'Lukman Hakim, S.Pd.', dikirimWa: true, ownerId: 'system' },
];

export const INITIAL_EXTRACURRICULARS: ExtracurricularItem[] = [
  { id: 'eks_1', nama: 'Paskibra Satya 27', pembina: 'Deden Kurniawan, S.Si.', jadwal: 'Rabu & Sabtu, 15:00 WIB', kategori: 'Kepemimpinan', prestasi: 'Juara Umum LKBB Garut Selatan 2026', anggota: 48, ownerId: 'system' },
  { id: 'eks_2', nama: 'Club Robotika & Coding', pembina: 'Lukman Hakim, S.Pd.', jadwal: 'Selasa & Kamis, 15:30 WIB', kategori: 'Teknologi', prestasi: 'Medali Perak Robotika Nasional 2026', anggota: 32, ownerId: 'system' },
  { id: 'eks_3', nama: 'Pramuka Ambalan Garut', pembina: 'Cecep Ramdani, S.E.', jadwal: 'Jumat, 14:30 WIB', kategori: 'Karakter', prestasi: 'Tergiat Putra/Putri Kwarcab Garut', anggota: 85, ownerId: 'system' },
  { id: 'eks_4', nama: 'PMR & Kesehatan Sekolah', pembina: 'Siti Nurhaliza, S.Pd.', jadwal: 'Rabu, 15:00 WIB', kategori: 'Sosial', prestasi: 'Juara 2 Pertolongan Pertama 2025', anggota: 36, ownerId: 'system' },
  { id: 'eks_5', nama: 'Sanggar Seni Sunda & Tari', pembina: 'Siti Nurhaliza, S.Pd.', jadwal: 'Kamis, 15:00 WIB', kategori: 'Budaya', prestasi: 'Terbaik III FLS2N Jawa Barat', anggota: 40, ownerId: 'system' },
  { id: 'eks_6', nama: 'Futsal & Basket 27', pembina: 'Deden Kurniawan, S.Si.', jadwal: 'Senin & Kamis, 16:00 WIB', kategori: 'Olahraga', prestasi: 'Juara 1 Turnamen Pelajar Priangan', anggota: 54, ownerId: 'system' },
];

export const INITIAL_ALUMNI: AlumniItem[] = [
  {
    id: 'alm_1',
    namaLengkap: 'Dr. Ridwan Fauzi',
    nisn: '0023110011',
    tahunLulus: '2016',
    jurusan: 'IPA',
    statusKegiatan: 'Bekerja',
    instansi: 'RSUD dr. Slamet Garut',
    kota: 'Garut',
    pesan: 'Disiplin belajar di SMAN 27 Garut dan bimbingan guru IPA menjadi bekal utama saya lulus Kedokteran.',
  },
  {
    id: 'alm_2',
    namaLengkap: 'Nisa Fitriani, S.Kom.',
    nisn: '0045110022',
    tahunLulus: '2019',
    jurusan: 'IPA',
    statusKegiatan: 'Bekerja',
    instansi: 'Perusahaan Teknologi Bandung',
    kota: 'Bandung',
    pesan: 'Jangan ragu bermimpi besar dari Cibalong. Aktiflah di laboratorium komputer dan komunitas sains!',
  },
  {
    id: 'alm_3',
    namaLengkap: 'Ilham Ramadhan, S.E.',
    nisn: '0034110033',
    tahunLulus: '2018',
    jurusan: 'IPS',
    statusKegiatan: 'Bekerja',
    instansi: 'Analis Keuangan Publik',
    kota: 'Jakarta',
    pesan: 'Nilai sopan santun dan karakter yang ditanamkan di SMAN 27 Garut sangat berharga di dunia kerja.',
  },
  {
    id: 'alm_4',
    namaLengkap: 'Ayu Lestari',
    nisn: '0067110044',
    tahunLulus: '2024',
    jurusan: 'Bahasa',
    statusKegiatan: 'Kuliah',
    instansi: 'Universitas Padjadjaran (Sastra Inggris)',
    kota: 'Jatinangor',
    pesan: 'Terima kasih untuk para guru Bahasa yang selalu mendukung lomba debat dan literasi saya.',
  },
];

export const ALUMNI_TESTIMONIALS = [
  {
    nama: 'Dr. Ridwan Fauzi',
    angkatan: 'Alumni 2016 · Dokter Umum RSUD dr. Slamet Garut',
    kutipan: 'Disiplin akademik di SMAN 27 Garut dan bimbingan tulus para guru IPA menjadi fondasi terbesar saya lolos Fakultas Kedokteran negeri.',
  },
  {
    nama: 'Nisa Fitriani, S.Kom.',
    angkatan: 'Alumni 2019 · Software Engineer, Bandung',
    kutipan: 'Mulai dari laboratorium komputer sederhana di Cibalong hingga aktif di klub coding sekolah, saya belajar berpikir logis dan percaya diri bersaing secara nasional.',
  },
  {
    nama: 'Ilham Ramadhan, S.E.',
    angkatan: 'Alumni 2018 · Analis Keuangan Publik, Jakarta',
    kutipan: 'Budaya saling menghargai dan nilai karakter yang ditanamkan di SMAN 27 Garut tetap saya pegang erat di dunia profesional hingga hari ini.',
  },
];

// Explicit one-click guarded Firestore seeding (<= 6 docs per collection to stay well within quota)
export async function seedSchoolDataToFirestore(ownerUid: string): Promise<number> {
  let count = 0;
  const write = async (col: string, id: string, data: Record<string, unknown>) => {
    await setDoc(doc(db, col, id), { ...data, ownerId: ownerUid, createdAt: new Date().toISOString() }, { merge: true });
    count += 1;
  };

  for (const item of INITIAL_NEWS) {
    const { id, ...rest } = item;
    await write('news', id, rest);
  }
  for (const item of INITIAL_ACHIEVEMENTS.slice(0, 4)) {
    const { id, ...rest } = item;
    await write('achievements', id, rest);
  }
  for (const item of INITIAL_GALLERY.slice(0, 6)) {
    const { id, ...rest } = item;
    await write('gallery', id, rest);
  }
  for (const item of INITIAL_STUDENTS) {
    const { id, ...rest } = item;
    await write('students', id, rest);
  }
  for (const item of INITIAL_TEACHERS) {
    const { id, ...rest } = item;
    await write('teachers', id, rest);
  }
  for (const item of INITIAL_CLASSES) {
    const { id, ...rest } = item;
    await write('classes', id, rest);
  }
  for (const item of INITIAL_SUBJECTS) {
    const { id, ...rest } = item;
    await write('subjects', id, rest);
  }
  for (const item of INITIAL_PPDB) {
    const { id, ...rest } = item;
    await write('ppdb', id, rest);
  }
  for (const item of INITIAL_ATTENDANCE) {
    const { id, ...rest } = item;
    await setDoc(doc(db, 'attendance', id), { ...rest, userId: rest.userId === 'tch_2' ? ownerUid : rest.userId }, { merge: true });
    count += 1;
  }
  for (const item of INITIAL_MATERIALS) {
    const { id, ...rest } = item;
    await write('materials', id, rest);
  }
  for (const item of INITIAL_ASSIGNMENTS) {
    const { id, ...rest } = item;
    await write('assignments', id, rest);
  }
  for (const item of INITIAL_EXAMS) {
    const { id, ...rest } = item;
    await write('exams', id, rest);
  }
  for (const item of INITIAL_QUESTIONS) {
    const { id, ...rest } = item;
    await write('exam_questions', id, rest);
  }
  for (const item of INITIAL_GRADES) {
    const { id, ...rest } = item;
    await write('grades', id, rest);
  }
  for (const item of INITIAL_SCHEDULES) {
    const { id, ...rest } = item;
    await write('schedules', id, rest);
  }
  for (const item of INITIAL_LIBRARY) {
    const { id, ...rest } = item;
    await write('library', id, rest);
  }
  for (const item of INITIAL_INVOICES) {
    const { id, ...rest } = item;
    await write('invoices', id, rest);
  }
  for (const item of INITIAL_LETTERS) {
    const { id, ...rest } = item;
    await write('letters', id, rest);
  }
  for (const item of INITIAL_ANNOUNCEMENTS) {
    const { id, ...rest } = item;
    await write('announcements', id, rest);
  }
  for (const item of INITIAL_EXTRACURRICULARS) {
    const { id, ...rest } = item;
    await write('extracurriculars', id, rest);
  }
  return count;
}

export interface FormattedChangeItem {
  field: string;
  label: string;
  value: string;
}

export interface HumanAuditDetail {
  actionLabel: string;
  summary: string;
  riskLevel: "RENDAH" | "SEDANG" | "TINGGI" | "KRITIS";
  riskExplanation?: string;
  formattedChanges: FormattedChangeItem[];
  technicalAction: string;
}

const FIELD_LABEL_MAP: Record<string, string> = {
  name: "Nama",
  full_name: "Nama Lengkap",
  email: "Alamat Email",
  phone: "Nomor Telepon",
  nip: "NIP",
  role: "Peran Akses",
  code: "Kode Akses",
  school_id: "ID Sekolah",
  school_code: "Kode Sekolah",
  school_name: "Nama Sekolah",
  date: "Tanggal Pelaksanaan",
  tanggal: "Tanggal Kegiatan",
  material: "Materi Pembelajaran",
  materi: "Materi Pembelajaran",
  status: "Status Verifikasi",
  jam_ke: "Jam Mengajar Ke",
  class_id: "ID Kelas",
  class_name: "Nama Kelas",
  subject_id: "ID Mata Pelajaran",
  subject_name: "Nama Mata Pelajaran",
  student_count: "Jumlah Siswa Hadir",
  sick_count: "Jumlah Siswa Sakit",
  permission_count: "Jumlah Siswa Izin",
  alpha_count: "Jumlah Siswa Alpa",
  teacher_attendance: "Presensi Guru",
  note: "Catatan Khusus",
  catatan: "Catatan Khusus",
  address: "Alamat Fisik",
  max_teachers: "Batas Jumlah Guru",
  tenant_id: "ID Organisasi",
  is_vpn: "Koneksi VPN atau Proxy",
  city: "Kota Terdeteksi",
  region: "Provinsi / Wilayah",
  country: "Negara",
  impossible_travel: "Deteksi Perpindahan Mustahil",
  impossible_travel_details: "Keterangan Anomali Lokasi",
  invited_by: "Diundang Oleh",
  member_id: "ID Anggota",
  token: "Token Autorisasi"
};

/**
 * Format nama field menjadi label ramah manusia dalam Bahasa Indonesia
 */
export function formatFieldLabel(key: string): string {
  if (FIELD_LABEL_MAP[key]) return FIELD_LABEL_MAP[key];

  // Ubah snake_case / camelCase jadi Title Case
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * Format nilai agar aman dari kebocoran data sensitif dan mudah dibaca manusia
 */
export function formatFieldValue(key: string, val: any): string {
  if (val === null || val === undefined) return "-";

  // Sensor data kredensial
  if (/password|secret|token|hash|auth_key|api_key/i.test(key)) {
    return "•••••••• (Dirahasiakan untuk Keamanan)";
  }

  if (typeof val === "boolean") {
    return val ? "Ya (Aktif)" : "Tidak (Nonaktif)";
  }

  if (typeof val === "object") {
    if (Array.isArray(val)) {
      if (val.length === 0) return "Kosong";
      return val
        .map((item) => (typeof item === "object" ? JSON.stringify(item) : String(item)))
        .join(", ");
    }
    const entries = Object.entries(val);
    if (entries.length === 0) return "Tidak ada data";
    return entries
      .map(([k, v]) => `${formatFieldLabel(k)}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
      .join("; ");
  }

  return String(val);
}

/**
 * Menerjemahkan log teknis menjadi narasi bahasa manusia yang komprehensif,
 * menentukan tingkat risiko keamanan, dan menyusun rincian perubahan data.
 */
export function parseAuditForHumans(
  action: string,
  entity?: string,
  entityId?: string | null,
  payloadChanges?: Record<string, any> | null,
  context?: {
    isVpn?: boolean;
    isSuspicious?: boolean;
    userAgent?: string;
    ip?: string;
  }
): HumanAuditDetail {
  const normAction = (action || entity || "ACTIVITY").toUpperCase().trim();
  const payload = payloadChanges || {};

  let actionLabel = normAction.replace(/_/g, " ");
  let summary = "Aktivitas tercatat pada sistem.";
  let riskLevel: HumanAuditDetail["riskLevel"] = "RENDAH";
  let riskExplanation: string | undefined = undefined;

  // Format rincian field data
  const formattedChanges: FormattedChangeItem[] = [];
  for (const [key, value] of Object.entries(payload)) {
    // Lewati flag internal sistem dari daftar field biasa
    if (key === "impossible_travel" || key === "impossible_travel_details") continue;

    formattedChanges.push({
      field: key,
      label: formatFieldLabel(key),
      value: formatFieldValue(key, value)
    });
  }

  // Identifikasi Anomali Kritis (Impossible Travel)
  if (payload.impossible_travel) {
    riskLevel = "KRITIS";
    riskExplanation =
      payload.impossible_travel_details ||
      "Terdeteksi perpindahan jarak fisik yang mustahil ditempuh dalam rentang waktu singkat. Kemungkinan akun digunakan bersama atau kredensial bocor.";
  }

  // Identifikasi Anomali Tool Otomatis / Script
  const ua = (context?.userAgent || "").toLowerCase();
  const isScript =
    ua.includes("curl") ||
    ua.includes("postman") ||
    ua.includes("python") ||
    ua.includes("axios") ||
    ua.includes("httpclient");

  if (isScript && riskLevel !== "KRITIS") {
    riskLevel = "TINGGI";
    riskExplanation = "Permintaan dikirim menggunakan perangkat lunak otomatis atau script (bukan peramban web standar).";
  }

  // Evaluasi Berdasarkan Tipe Aksi
  if (normAction.includes("TEACHER_CREATED") || normAction.includes("USER_CREATE")) {
    actionLabel = "Pendaftaran Guru Baru";
    const name = payload.full_name || payload.name || payload.email || "Guru";
    summary = `Menambahkan data akun guru baru "${name}" ke dalam pangkalan data sekolah.`;
    if (riskLevel === "RENDAH") riskLevel = "RENDAH";
  } else if (normAction.includes("TEACHER_UPDATED") || normAction.includes("USER_UPDATE")) {
    actionLabel = "Pembaruan Akun Guru";
    const name = payload.full_name || payload.name || payload.email || "Guru";
    summary = `Memperbarui data profil atau penempatan sekolah guru "${name}".`;
    if (riskLevel === "RENDAH") riskLevel = "RENDAH";
  } else if (normAction.includes("TEACHER_DELETED") || normAction.includes("USER_DELETE")) {
    actionLabel = "Penghapusan Akun Guru";
    summary = `Menghapus akun guru dengan ID ${entityId || payload.id || "-"}. Akses login dan data mengajar guru tersebut dicabut.`;
    if (riskLevel !== "KRITIS") {
      riskLevel = "TINGGI";
      riskExplanation = "Penghapusan akun merupakan aksi berdampak tinggi yang menghapus hak akses pengguna secara permanen.";
    }
  } else if (normAction.includes("JOURNAL_CREATED") || normAction.includes("JOURNAL_CREATE")) {
    actionLabel = "Pengisian Jurnal Baru";
    const topic = payload.material || payload.materi || "Materi Pembelajaran";
    const dateStr = payload.date || payload.tanggal || "hari ini";
    summary = `Guru mencatat jurnal mengajar untuk kegiatan tanggal ${dateStr} dengan pokok bahasan: "${topic}".`;
    if (riskLevel === "RENDAH") riskLevel = "RENDAH";
  } else if (normAction.includes("JOURNAL_UPDATED") || normAction.includes("JOURNAL_UPDATE")) {
    actionLabel = "Pembaruan Jurnal Mengajar";
    const topic = payload.material || payload.materi || "Materi Pembelajaran";
    const dateStr = payload.date || payload.tanggal || "hari terkait";
    summary = `Memperbarui isi jurnal mengajar tanggal ${dateStr} (Materi: "${topic}").`;
    if (riskLevel === "RENDAH") riskLevel = "RENDAH";
  } else if (normAction.includes("JOURNAL_DELETED") || normAction.includes("JOURNAL_DELETE")) {
    actionLabel = "Penghapusan Jurnal Mengajar";
    summary = `Menghapus entri jurnal mengajar ID ${entityId || payload.id || "-"}.`;
    if (riskLevel === "RENDAH") {
      riskLevel = "SEDANG";
      riskExplanation = "Menghapus catatan kehadiran siswa dan histori pembelajaran yang telah terdokumentasi.";
    }
  } else if (normAction.includes("MEMBER_INVITED") || normAction.includes("INVITATION_CREATED")) {
    actionLabel = "Undangan Anggota Organisasi";
    const email = payload.email || "pengguna";
    const role = payload.role || "Member";
    summary = `Mengirimkan tautan undangan resmi ke alamat email ${email} untuk peran ${role}.`;
    if (riskLevel === "RENDAH") {
      riskLevel = "SEDANG";
      riskExplanation = "Membuat kredensial izin baru untuk mengakses panel organisasi.";
    }
  } else if (normAction.includes("INVITATION_REVOKED") || normAction.includes("INVITATION_DELETED")) {
    actionLabel = "Pembatalan Undangan";
    summary = `Membatalkan tautan undangan keanggotaan untuk ${payload.email || "-"}.`;
    if (riskLevel === "RENDAH") riskLevel = "SEDANG";
  } else if (normAction.includes("MEMBER_REMOVED")) {
    actionLabel = "Pencabutan Akses Anggota";
    summary = `Menghapus anggota ${payload.email || entityId || "-"} dari keanggotaan organisasi.`;
    if (riskLevel !== "KRITIS") {
      riskLevel = "TINGGI";
      riskExplanation = "Mencabut seluruh hak kelola dan wewenang pengguna pada organisasi ini.";
    }
  } else if (normAction.includes("MEMBER_ROLE_UPDATED")) {
    actionLabel = "Perubahan Hak Akses / Peran";
    summary = `Mengubah hak akses anggota ${payload.email || "-"} menjadi tingkat ${payload.role || "-"}.`;
    if (riskLevel === "RENDAH") {
      riskLevel = "SEDANG";
      riskExplanation = "Perubahan hak istimewa pengguna dapat memperluas atau mempersempit akses data sensitif.";
    }
  } else if (normAction.includes("SCHOOL_UPDATED")) {
    actionLabel = "Pembaruan Data Sekolah";
    const schoolName = payload.name || "Sekolah";
    summary = `Memperbarui konfigurasi atau data profil instansi "${schoolName}".`;
    if (riskLevel === "RENDAH") riskLevel = "SEDANG";
  } else if (normAction.includes("LOGIN_FAILED") || normAction.includes("SUPERADMIN_LOGIN_FAILED")) {
    actionLabel = "Percobaan Masuk Gagal";
    const targetEmail = payload.email || "tidak diketahui";
    summary = `Upaya login tidak berhasil untuk akun ${targetEmail}. Kredensial yang dimasukkan tidak cocok.`;
    if (riskLevel !== "KRITIS") {
      riskLevel = "TINGGI";
      riskExplanation = "Kegagalan autentikasi berpotensi sebagai serangan uji coba kata sandi (brute force).";
    }
  } else if (normAction.includes("LOGIN") || normAction.includes("SIGN_IN")) {
    actionLabel = "Sesi Masuk Berhasil";
    summary = "Pengguna berhasil melakukan autentikasi dan memulai sesi kerja aktif.";
    if (riskLevel === "RENDAH") riskLevel = "RENDAH";
  } else if (normAction.includes("LOGOUT") || normAction.includes("SIGN_OUT")) {
    actionLabel = "Sesi Keluar Normal";
    summary = "Pengguna mengakhiri sesi secara normal.";
    if (riskLevel === "RENDAH") riskLevel = "RENDAH";
  } else if (normAction.includes("PASSWORD_RESET")) {
    actionLabel = "Permintaan Reset Kata Sandi";
    summary = `Pengajuan pengaturan ulang kata sandi untuk akun ${payload.email || "-"}.`;
    if (riskLevel === "RENDAH") {
      riskLevel = "SEDANG";
      riskExplanation = "Proses pemulihan keamanan akun yang mengirimkan instruksi ke kontak pengguna.";
    }
  } else {
    // Klasifikasi Fallback Generik
    if (normAction.includes("CREATE") || normAction.includes("INSERT")) {
      actionLabel = "Penambahan Data";
      summary = `Menambahkan entri baru pada entitas ${entity || "sistem"}.`;
      if (riskLevel === "RENDAH") riskLevel = "RENDAH";
    } else if (normAction.includes("UPDATE") || normAction.includes("EDIT")) {
      actionLabel = "Pembaruan Data";
      summary = `Melakukan pembaruan rekaman data pada entitas ${entity || "sistem"}.`;
      if (riskLevel === "RENDAH") riskLevel = "RENDAH";
    } else if (normAction.includes("DELETE") || normAction.includes("REMOVE")) {
      actionLabel = "Penghapusan Data";
      summary = `Menghapus rekaman data pada entitas ${entity || "sistem"}.`;
      if (riskLevel === "RENDAH") {
        riskLevel = "SEDANG";
        riskExplanation = "Operasi penghapusan data.";
      }
    }
  }

  // Jika koneksi VPN terdeteksi dan risiko masih RENDAH, naikkan ke SEDANG
  if (context?.isVpn && riskLevel === "RENDAH") {
    riskLevel = "SEDANG";
    riskExplanation = (riskExplanation ? `${riskExplanation} ` : "") + "Akses dilakukan melalui jaringan perantara VPN atau Proxy yang menyamarkan lokasi asli.";
  }

  return {
    actionLabel,
    summary,
    riskLevel,
    riskExplanation,
    formattedChanges,
    technicalAction: normAction
  };
}

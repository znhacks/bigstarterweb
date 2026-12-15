import schoolsJson from "@/data/schools.json";

export type SchoolCategory = "dasar" | "menengah" | "atas" | "lainnya";

export interface School {
  slug: string;
  name: string;
  level: string;
  category: SchoolCategory;
  status?: string;
  city: string;
  province?: string;
  district?: string;
  address?: string;
  postalCode?: string;
  npsn?: string;
  students?: number;
  accreditation?: string;
  email?: string;
  website?: string;
  foundation?: string;
  curriculum?: string;
  schedule?: string;
  semester?: string;
  internetAccess?: string;
  internetType?: string;
  electricitySource?: string;
  electricityPower?: number;
  landArea?: number;
  latitude?: number;
  longitude?: number;
  logo?: string;
  featured?: boolean;
  summary: string;
  description: string;
  programs?: string[];
}

const SCHOOLS = schoolsJson as unknown as School[];

const DEFAULT_PROVINCE = "Jawa Timur";

export const SCHOOL_CATEGORIES = [
  { id: "semua", label: "Semua", hint: "Seluruh jenjang" },
  { id: "dasar", label: "Dasar", hint: "SD & MI" },
  { id: "menengah", label: "Menengah", hint: "SMP & MTs" },
  { id: "atas", label: "Atas", hint: "SMA, MA & SMK" },
  { id: "lainnya", label: "Lainnya", hint: "SLB, pesantren & nonformal" }
] as const;

export type SchoolCategoryFilter = (typeof SCHOOL_CATEGORIES)[number]["id"];

const LEVEL_LABELS: Record<string, string> = {
  SD: "Sekolah Dasar",
  MI: "Madrasah Ibtidaiyah",
  SMP: "Sekolah Menengah Pertama",
  MTs: "Madrasah Tsanawiyah",
  SMA: "Sekolah Menengah Atas",
  MA: "Madrasah Aliyah",
  SMK: "Sekolah Menengah Kejuruan",
  SLB: "Sekolah Luar Biasa",
  SKB: "Sanggar Kegiatan Belajar",
  Pesantren: "Pesantren",
  "Sekolah Alam": "Sekolah Alam"
};

const LEVEL_PARAGRAPHS: Record<string, string> = {
  SD: "Di jenjang sekolah dasar, satu guru memegang hampir seluruh mata pelajaran dalam satu kelas. Jurnal harian menjadi catatan tunggal tentang materi yang disampaikan, kehadiran siswa, dan tugas yang diberikan.",
  MI: "Di madrasah ibtidaiyah, jadwal menggabungkan mata pelajaran umum dengan pelajaran keagamaan. Guru kelas perlu mencatat keduanya dalam satu jurnal agar rekap jam mengajar tetap utuh.",
  SMP: "Di jenjang menengah pertama, satu guru mengajar beberapa kelas paralel dengan jadwal yang berbeda setiap hari. Jurnal membantu memastikan setiap pertemuan tercatat dan jam mengajar tidak terlewat.",
  MTs: "Di madrasah tsanawiyah, mata pelajaran umum dan keagamaan berjalan berdampingan. Jurnal mencatat keduanya sehingga rekap per guru dan per mata pelajaran bisa ditelusuri.",
  SMA: "Di jenjang sekolah menengah atas, guru mata pelajaran mengajar lintas kelas dan lintas tingkatan. Jurnal menyatukan catatan pertemuan, kehadiran siswa, dan penilaian harian dalam satu alur.",
  MA: "Di madrasah aliyah, jam pelajaran keagamaan berjalan bersama mata pelajaran umum. Jurnal membantu memisahkan keduanya saat rekap beban mengajar disusun.",
  SMK: "Di sekolah menengah kejuruan, jam teori dan jam praktik berjalan bergantian, sebagian di bengkel dan laboratorium. Jurnal mencatat keduanya sehingga beban mengajar guru produktif tetap terhitung.",
  SLB: "Di sekolah luar biasa, rombongan belajar lebih kecil dan pendampingan bersifat individual. Jurnal mencatat perkembangan setiap siswa, bukan hanya materi yang disampaikan di kelas.",
  SKB: "Di sanggar kegiatan belajar, program berjalan dengan jadwal yang fleksibel dan peserta yang berganti. Jurnal membantu merapikan catatan kegiatan agar tetap bisa direkap per program.",
  Pesantren: "Di pesantren, kegiatan belajar formal dan kajian kepesantrenan berjalan sepanjang hari. Jurnal mencakup dua jalur kegiatan tersebut agar laporan pengasuhan dan akademik saling terhubung.",
  "Sekolah Alam": "Di sekolah alam, banyak kegiatan berlangsung di luar ruang kelas dan berbasis proyek. Jurnal mencatat proses, bukan hanya hasil, sehingga perkembangan siswa tetap terdokumentasi."
};

export const SCHOOL_USAGE = [
  {
    title: "Jurnal harian terisi dari perangkat apa pun",
    description:
      "Guru mencatat materi, kehadiran, dan catatan kelas langsung dari ponsel atau laptop, tanpa menunggu jam kosong di sekolah."
  },
  {
    title: "Rekap jam mengajar terbentuk otomatis",
    description:
      "Admin sekolah membaca rekap per guru, per kelas, dan per periode tanpa menarik data dari beberapa berkas terpisah."
  },
  {
    title: "Persetujuan dan pemantauan berjalan singkat",
    description:
      "Kepala sekolah dan wakil kurikulum meninjau jurnal yang masuk, memberi catatan, lalu menyetujuinya dalam satu tampilan."
  }
];

export function getAllSchools(): School[] {
  return SCHOOLS;
}

export function getSchoolBySlug(slug: string): School | undefined {
  return SCHOOLS.find((school) => school.slug === slug);
}

export function getFeaturedSchools(): School[] {
  return SCHOOLS.filter((school) => school.featured);
}

export function getLevelLabel(level: string): string {
  return LEVEL_LABELS[level] ?? level;
}

export function getLevelParagraph(level: string): string {
  return LEVEL_PARAGRAPHS[level] ?? LEVEL_PARAGRAPHS.SMA;
}

export function getCategoryLabel(category: SchoolCategory | "semua"): string {
  return SCHOOL_CATEGORIES.find((item) => item.id === category)?.label ?? "Semua";
}

export function getCategoryCounts(): Record<SchoolCategoryFilter, number> {
  const counts: Record<SchoolCategoryFilter, number> = {
    semua: SCHOOLS.length,
    dasar: 0,
    menengah: 0,
    atas: 0,
    lainnya: 0
  };

  for (const school of SCHOOLS) {
    counts[school.category] += 1;
  }

  return counts;
}

export function filterSchools({
  category = "semua",
  query = ""
}: {
  category?: SchoolCategoryFilter;
  query?: string;
}): School[] {
  const normalizedQuery = query.trim().toLowerCase();

  return SCHOOLS.filter((school) => {
    if (category !== "semua" && school.category !== category) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      school.name,
      school.level,
      school.city,
      school.district ?? "",
      school.province ?? DEFAULT_PROVINCE,
      school.address ?? "",
      school.programs?.join(" ") ?? ""
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function getSchoolStats() {
  const cities = new Set(SCHOOLS.map((school) => school.city));
  const categories = new Set(SCHOOLS.map((school) => school.category));
  const students = SCHOOLS.reduce((total, school) => total + (school.students ?? 0), 0);

  return {
    total: SCHOOLS.length,
    cities: cities.size,
    levels: categories.size,
    documentedStudents: students
  };
}

export function getSchoolLocation(school: School): string {
  if (school.district) {
    return `${school.district}, ${school.city}`;
  }

  return school.city;
}

export function getSchoolFullAddress(school: School): string {
  const cityAndPostalCode = school.postalCode
    ? `${school.city} ${school.postalCode}`
    : school.city;

  return [
    school.address,
    school.district ? `Kec. ${school.district}` : undefined,
    cityAndPostalCode,
    school.province ?? DEFAULT_PROVINCE
  ]
    .filter(Boolean)
    .join(", ");
}

export function getSchoolCoordinates(
  school: School
): { latitude: number; longitude: number } | undefined {
  if (typeof school.latitude !== "number" || typeof school.longitude !== "number") {
    return undefined;
  }

  return { latitude: school.latitude, longitude: school.longitude };
}

export function getSchoolMapsUrl(school: School): string | undefined {
  const coordinates = getSchoolCoordinates(school);

  if (!coordinates) {
    return undefined;
  }

  return `https://www.google.com/maps?q=${coordinates.latitude},${coordinates.longitude}`;
}

export function getSchoolMapsEmbedUrl(school: School): string | undefined {
  const coordinates = getSchoolCoordinates(school);

  if (!coordinates) {
    return undefined;
  }

  return `https://www.google.com/maps?q=${coordinates.latitude},${coordinates.longitude}&z=16&output=embed`;
}

export function formatCoordinate(value: number): string {
  return String(Number(value.toFixed(6)));
}

export function formatArea(value: number): string {
  return `${new Intl.NumberFormat("id-ID").format(value)} m²`;
}

export function formatStudentCount(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatPower(value: number): string {
  return `${new Intl.NumberFormat("id-ID").format(value)} VA`;
}

export function getWebsiteLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, "");
    const path = parsed.pathname === "/" ? "" : parsed.pathname;

    return `${host}${path}`;
  } catch {
    return url;
  }
}

const LEVEL_TAGS: Record<string, string> = {
  "Sekolah Alam": "ALAM",
  Pesantren: "PST",
  SKB: "SKB",
  SLB: "SLB"
};

export function getSchoolMonogram(school: School): { main: string; tag: string } {
  const tag = LEVEL_TAGS[school.level] ?? school.level;
  const stopWords = new Set([
    "negeri",
    "swasta",
    "kota",
    "kabupaten",
    "kab.",
    "pesantren",
    "sekolah",
    "islam"
  ]);

  for (const word of school.city.split(/\s+/)) {
    stopWords.add(word.toLowerCase());
  }

  const prefixPattern = /^(SMKN|SMKS|SMK|SMAN|SMAS|SMA|SMPN|SMPS|SMP|SDN|SDS|SD|MIN|MIS|MI|MTSN|MTSS|MTS|MAN|MAS|MA|SLBN|SLB|SKB)\b/i;

  const words = school.name
    .split(/\s+/)
    .map((word) => word.trim())
    .filter(Boolean);

  const withoutPrefix = prefixPattern.test(words[0] ?? "")
    ? words.slice(1)
    : words.slice();

  const significant = withoutPrefix.filter((word) => !stopWords.has(word.toLowerCase()));

  if (significant.length === 0) {
    return { main: sanitizeToken(school.name).slice(0, 3).toUpperCase(), tag };
  }

  if (significant.length === 1) {
    const only = sanitizeToken(significant[0]);

    if (/^\d+$/.test(only)) {
      return { main: `${school.level.charAt(0).toUpperCase()}${only}`, tag };
    }

    return { main: only.slice(0, 3).toUpperCase(), tag };
  }

  const first = sanitizeToken(significant[0]);
  const second = sanitizeToken(significant[1]);
  const secondPart = /^\d+$/.test(second) ? second : second.charAt(0).toUpperCase();

  return {
    main: `${first.charAt(0).toUpperCase()}${secondPart}`,
    tag
  };
}

function sanitizeToken(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, "");
}

export function getRelatedSchools(school: School, limit = 3): School[] {
  const sameCategory = SCHOOLS.filter(
    (item) => item.slug !== school.slug && item.category === school.category
  );

  const sameCity = sameCategory.filter((item) => item.city === school.city);
  const others = sameCategory.filter((item) => item.city !== school.city);

  return [...sameCity, ...others].slice(0, limit);
}

import fs from "fs/promises";
import path from "path";
import { eq } from "drizzle-orm";
import { db } from "../index";
import { ensureSchema } from "../bootstrap";
import {
  auditLogs,
  clients,
  contentRevisions,
  documents,
  galleryAlbums,
  galleryItems,
  inquiries,
  inquiryActivities,
  mediaAssets,
  navigationItems,
  offices,
  pages,
  pageSections,
  permissions,
  projectCategories,
  projects,
  projectServices,
  redirects,
  rolePermissions,
  roles,
  seoMetadata,
  services,
  siteSettings,
  testimonials,
  users,
  type ProjectContentBundle,
  type ServiceContentBundle,
} from "../schema";
import {
  PERMISSION_CATALOG,
  ROLE_DEFINITIONS,
  type RoleSlug,
} from "../../modules/auth/permissions";
import { hashPassword } from "../../modules/auth/session";
import { generateCompanyProfilePdf } from "./generate-pdf";

async function fileSizeOrZero(publicRelativePath: string): Promise<number> {
  try {
    const stat = await fs.stat(path.join(process.cwd(), "public", publicRelativePath));
    return stat.size;
  } catch {
    return 0;
  }
}

export async function runSeed(): Promise<void> {
  await ensureSchema();

  // 1. Seed Roles & Permissions
  const roleMap = new Map<RoleSlug, string>();
  for (const [slug, def] of Object.entries(ROLE_DEFINITIONS) as [
    RoleSlug,
    (typeof ROLE_DEFINITIONS)[RoleSlug],
  ][]) {
    const existing = await db.select().from(roles).where(eq(roles.slug, slug)).limit(1);
    if (existing[0]) {
      roleMap.set(slug, existing[0].id);
    } else {
      const [inserted] = await db
        .insert(roles)
        .values({ slug, name: def.name, description: def.description })
        .returning();
      roleMap.set(slug, inserted.id);
    }
  }

  const permMap = new Map<string, string>();
  for (const perm of PERMISSION_CATALOG) {
    const existing = await db
      .select()
      .from(permissions)
      .where(eq(permissions.key, perm.key))
      .limit(1);
    if (existing[0]) {
      permMap.set(perm.key, existing[0].id);
    } else {
      const [inserted] = await db.insert(permissions).values(perm).returning();
      permMap.set(perm.key, inserted.id);
    }
  }

  for (const [slug, def] of Object.entries(ROLE_DEFINITIONS) as [
    RoleSlug,
    (typeof ROLE_DEFINITIONS)[RoleSlug],
  ][]) {
    const roleId = roleMap.get(slug)!;
    for (const permKey of def.permissions) {
      const permId = permMap.get(permKey)!;
      await db
        .insert(rolePermissions)
        .values({ roleId, permissionId: permId })
        .onConflictDoNothing();
    }
  }

  // 2. Seed Default CMS Users (one per RBAC role for testing)
  const seedUsers: {
    email: string;
    name: string;
    password: string;
    role: RoleSlug;
  }[] = [
    {
      email: "admin@access-indonesia.local",
      name: "Nadia Pratama",
      password: "AdminAccess2026!",
      role: "super_admin",
    },
    {
      email: "editor@access-indonesia.local",
      name: "Bima Santoso",
      password: "EditorAccess2026!",
      role: "editor",
    },
    {
      email: "reviewer@access-indonesia.local",
      name: "Rani Kusuma",
      password: "ReviewerAccess2026!",
      role: "reviewer",
    },
    {
      email: "sales@access-indonesia.local",
      name: "Dimas Wijaya",
      password: "SalesAccess2026!",
      role: "sales",
    },
  ];

  const userMap = new Map<string, string>();
  for (const u of seedUsers) {
    const existing = await db.select().from(users).where(eq(users.email, u.email)).limit(1);
    if (existing[0]) {
      userMap.set(u.role, existing[0].id);
    } else {
      const passwordHash = await hashPassword(u.password);
      const [inserted] = await db
        .insert(users)
        .values({
          email: u.email,
          name: u.name,
          passwordHash,
          roleId: roleMap.get(u.role)!,
          isActive: true,
        })
        .returning();
      userMap.set(u.role, inserted.id);
    }
  }

  const adminId = userMap.get("super_admin")!;
  const salesId = userMap.get("sales")!;

  // 3. Seed Bespoke Editorial Dev Media Assets (explicitly marked isDevPlaceholder: true)
  const devMediaSpecs = [
    {
      key: "hero",
      filename: "hero-stage.jpg",
      url: "/media/dev/hero-stage.jpg",
      width: 1600,
      height: 900,
      folder: "hero",
      altId: "Panggung produksi konferensi dan gala berskala besar dengan tata cahaya arsitektural",
      altEn: "Large-scale gala and conference stage production with architectural beam lighting",
      captionId: "Visual pengembangan sementara: tata panggung dan pencahayaan arena utama.",
      captionEn: "Development visual placeholder: main arena stage and lighting plot.",
    },
    {
      key: "mice",
      filename: "service-mice.jpg",
      url: "/media/dev/service-mice.jpg",
      width: 1440,
      height: 1080,
      folder: "services",
      altId: "Ruang sidang konferensi internasional dengan layar proyeksi lebar dan kursi bertingkat",
      altEn: "International conference auditorium with panoramic projection stage and executive seating",
      captionId: "Visual pengembangan sementara: konferensi dan forum eksekutif MICE.",
      captionEn: "Development visual placeholder: executive MICE summit hall.",
    },
    {
      key: "concert",
      filename: "service-concert.jpg",
      url: "/media/dev/service-concert.jpg",
      width: 1440,
      height: 1080,
      folder: "services",
      altId: "Produksi panggung konser musik dengan rigging truss dan sorot lampu arena",
      altEn: "Live music concert arena stage production with overhead trusses and volumetric lighting",
      captionId: "Visual pengembangan sementara: produksi konser dan pertunjukan langsung.",
      captionEn: "Development visual placeholder: live arena concert production.",
    },
    {
      key: "production",
      filename: "service-production.jpg",
      url: "/media/dev/service-production.jpg",
      width: 1440,
      height: 1080,
      folder: "services",
      altId: "Konsol kontrol tata suara dan tata cahaya front-of-house menghadap panggung utama",
      altEn: "Front-of-house audio and lighting control console facing the main arena stage",
      captionId: "Visual pengembangan sementara: meja kendali teknis FOH saat gladi resik.",
      captionEn: "Development visual placeholder: FOH technical console during live cueing.",
    },
    {
      key: "activation",
      filename: "service-activation.jpg",
      url: "/media/dev/service-activation.jpg",
      width: 1440,
      height: 1080,
      folder: "services",
      altId: "Paviliun aktivasi merek berkonsep arsitektural di dalam ruang pameran modern",
      altEn: "Contemporary architectural brand activation pavilion inside a modern exhibition hall",
      captionId: "Visual pengembangan sementara: paviliun pameran dan ruang aktivasi merek.",
      captionEn: "Development visual placeholder: architectural brand activation pavilion.",
    },
    {
      key: "marcomm",
      filename: "service-marcomm.jpg",
      url: "/media/dev/service-marcomm.jpg",
      width: 1440,
      height: 1080,
      folder: "services",
      altId: "Meja studio arahan kreatif berisi denah panggung, sketsa tata cahaya, dan palet warna",
      altEn: "Creative studio desk with stage floorplans, lighting plots, and material swatches",
      captionId: "Visual pengembangan sementara: perencanaan kreatif dan komunikasi acara.",
      captionEn: "Development visual placeholder: creative planning and stage floorplans.",
    },
    {
      key: "multimedia",
      filename: "service-multimedia.jpg",
      url: "/media/dev/service-multimedia.jpg",
      width: 1440,
      height: 1080,
      folder: "services",
      altId: "Layar LED melengkung panoramik menampilkan komposisi visual arsitektural di ruang gelap",
      altEn: "Curved panoramic LED stage screen displaying geometric architectural light visuals",
      captionId: "Visual pengembangan sementara: tata layar LED dan konten multimedia panggung.",
      captionEn: "Development visual placeholder: panoramic LED wall and multimedia visuals.",
    },
    {
      key: "registration",
      filename: "service-registration.jpg",
      url: "/media/dev/service-registration.jpg",
      width: 1440,
      height: 1080,
      folder: "services",
      altId: "Area registrasi delegasi eksekutif dengan konter minimalis dan kios check-in digital",
      altEn: "Executive summit registration foyer with stone counters and digital check-in kiosks",
      captionId: "Visual pengembangan sementara: sistem registrasi dan akreditasi peserta.",
      captionEn: "Development visual placeholder: digital registration and VIP accreditation desk.",
    },
    {
      key: "team",
      filename: "about-team.jpg",
      url: "/media/dev/about-team.jpg",
      width: 1500,
      height: 1000,
      folder: "about",
      altId: "Tim produksi dan show caller mengenakan headset saat koordinasi teknis di dalam arena",
      altEn: "Production engineers and show caller wearing headsets coordinating rehearsal in an arena",
      captionId: "Visual pengembangan sementara: koordinasi tim produksi saat gladi teknis.",
      captionEn: "Development visual placeholder: technical crew coordinating show rehearsal.",
    },
  ];

  const mediaMap = new Map<string, string>();
  for (const item of devMediaSpecs) {
    const existing = await db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.url, item.url))
      .limit(1);
    if (existing[0]) {
      mediaMap.set(item.key, existing[0].id);
    } else {
      const sizeBytes = await fileSizeOrZero(item.url.replace(/^\//, ""));
      const [inserted] = await db
        .insert(mediaAssets)
        .values({
          filename: item.filename,
          originalName: item.filename,
          url: item.url,
          mimeType: "image/jpeg",
          mediaType: "image",
          fileSizeBytes: sizeBytes,
          width: item.width,
          height: item.height,
          folder: item.folder,
          altId: item.altId,
          altEn: item.altEn,
          captionId: item.captionId,
          captionEn: item.captionEn,
          rightsInfo: "Development placeholder visual. Replace with verified Access Indonesia event photography before production.",
          photographer: "Development Asset Studio",
          isDevPlaceholder: true,
          uploadedBy: adminId,
        })
        .returning();
      mediaMap.set(item.key, inserted.id);
    }
  }

  // 4. Seed 7 Core Services
  const serviceSeedList: {
    slug: string;
    sortOrder: number;
    mediaKey: string;
    content: ServiceContentBundle;
  }[] = [
    {
      slug: "mice",
      sortOrder: 1,
      mediaKey: "mice",
      content: {
        coverMediaId: mediaMap.get("mice")!,
        id: {
          title: "MICE",
          eyebrow: "KONFERENSI & PAMERAN",
          tagline: "Pertemuan kenegaraan, konferensi nasional, dan pameran terkoordinasi.",
          intro:
            "Kami merancang dan menjalankan forum resmi, kongres asosiasi, rapat kerja korporasi, serta pameran berskala nasional dengan protokol yang tertib dan alur delegasi yang jelas.",
          scopeOfWork: [
            "Perencanaan tata ruang sidang utama, ruang breakout, dan area pameran",
            "Koordinasi protokol VVIP, pengamanan venue, dan jadwal delegasi",
            "Integrasi sistem interpretasi simultan, tata suara sidang, dan layar presentasi",
            "Manajemen akomodasi, transportasi delegasi, serta meja informasi terpusat",
          ],
          capabilities: [
            {
              title: "Kepatuhan Protokol Resmi",
              detail: "Alur ruang, pengamanan, dan tata acara mengikuti standar forum pemerintahan dan korporasi.",
            },
            {
              title: "Kendali Ruang Multi-Sesi",
              detail: "Sinkronisasi jadwal dan teknis antar aula pleno serta ruang diskusi paralel.",
            },
            {
              title: "Pelaporan Kehadiran Terukur",
              detail: "Terhubung langsung dengan sistem registrasi digital untuk data peserta yang akurat.",
            },
          ],
          productionProcess: [
            { phase: "Tahap 1", title: "Audit Kebutuhan & Venue", detail: "Survei lokasi, pemetaan kapasitas delegasi, dan rincian protokol." },
            { phase: "Tahap 2", title: "Desain Spasial & Teknis", detail: "Gambar kerja 2D/3D, plot audio-visual, dan jadwal loading venue." },
            { phase: "Tahap 3", title: "Instalasi & Gladi Resik", detail: "Pemasangan struktur, uji sistem AV, serta simulasi penuh bersama panitia." },
            { phase: "Tahap 4", title: "Eksekusi & Laporan", detail: "Pengendalian acara langsung dan rekapitulasi dokumentasi pascaacara." },
          ],
          faq: [
            {
              question: "Apakah Access Indonesia menangani forum kenegaraan dengan protokol VVIP?",
              answer: "Ya. Tim kami terbiasa menyusun tata ruang, alur kedatangan, serta koordinasi teknis bersama tim protokol dan keamanan venue.",
            },
            {
              question: "Berapa waktu persiapan ideal untuk konferensi berskala nasional?",
              answer: "Untuk konferensi dengan peserta ratusan hingga ribuan orang, kami menyarankan persiapan 8 sampai 16 minggu sebelum hari pelaksanaan.",
            },
          ],
        },
        en: {
          title: "MICE",
          eyebrow: "CONFERENCE & EXHIBITION",
          tagline: "State forums, national conferences, and structured corporate exhibitions.",
          intro:
            "We plan and operate official summits, association congresses, corporate assemblies, and national exhibitions with disciplined protocol and clear delegate flow.",
          scopeOfWork: [
            "Plenary hall, breakout room, and exhibition floor spatial planning",
            "VVIP protocol alignment, venue security coordination, and delegate scheduling",
            "Simultaneous interpretation systems, conference audio, and wide-format projection",
            "Centralized hospitality desk, transport logistics, and on-site operations",
          ],
          capabilities: [
            {
              title: "Official Protocol Readiness",
              detail: "Room zoning, arrival routing, and stage cues aligned with government and corporate governance.",
            },
            {
              title: "Multi-Track Room Control",
              detail: "Unified technical management across plenary halls and parallel breakout sessions.",
            },
            {
              title: "Verified Delegate Reporting",
              detail: "Connected to digital check-in desks for accurate session attendance records.",
            },
          ],
          productionProcess: [
            { phase: "Stage 1", title: "Brief & Venue Audit", detail: "Site inspection, delegate capacity mapping, and protocol alignment." },
            { phase: "Stage 2", title: "Spatial & Technical Design", detail: "CAD layouts, audio-visual plots, and venue load-in schedules." },
            { phase: "Stage 3", title: "Build & Full Rehearsal", detail: "Rigging installation, AV testing, and full cue-to-cue rehearsal." },
            { phase: "Stage 4", title: "Live Operations & Debrief", detail: "Show direction and structured post-event documentation." },
          ],
          faq: [
            {
              question: "Does Access Indonesia manage VVIP and diplomatic protocol requirements?",
              answer: "Yes. Our producers align floor layouts, arrival corridors, and technical cues directly with institutional protocol officers.",
            },
            {
              question: "What lead time is recommended for a national conference?",
              answer: "For multi-hundred to multi-thousand delegate summits, we recommend 8 to 16 weeks of preparation.",
            },
          ],
        },
      },
    },
    {
      slug: "music-concert",
      sortOrder: 2,
      mediaKey: "concert",
      content: {
        coverMediaId: mediaMap.get("concert")!,
        id: {
          title: "Music Concert",
          eyebrow: "HIBURAN LANGSUNG",
          tagline: "Produksi konser dan festival musik dengan kendali teknis panggung menyeluruh.",
          intro:
            "Dari konser tunggal hingga festival multi-panggung, kami mengelola konstruksi panggung, tata suara konser, tata cahaya terprogram, serta keselamatan alur penonton.",
          scopeOfWork: [
            "Konstruksi panggung utama, rigging atap, dan sistem kelistrikan genset redundan",
            "Tata suara FOH, monitor panggung, serta pemenuhan technical rider artis",
            "Desain pencahayaan konser berbasis timecode dan visual panggung LED",
            "Pemetaan zona penonton, barikade keselamatan, dan koordinasi backstage",
          ],
          capabilities: [
            {
              title: "Kesiapan Technical Rider",
              detail: "Pemenuhan spesifikasi audio, backline, dan pencahayaan artis nasional maupun internasional.",
            },
            {
              title: "Manajemen Alur Penonton",
              detail: "Pembagian gerbang masuk, koridor evakuasi, dan koordinasi medis di lapangan.",
            },
            {
              title: "Daya & Sistem Cadangan",
              detail: "Distribusi daya terpisah untuk audio, pencahayaan, dan sistem video guna mencegah gangguan pertunjukan.",
            },
          ],
          productionProcess: [
            { phase: "Tahap 1", title: "Kajian Rider & Lokasi", detail: "Verifikasi rider artis, survei akustik venue, dan rencana keselamatan." },
            { phase: "Tahap 2", title: "Rekayasa Panggung", detail: "Perhitungan beban rigging, plot lampu, dan skema distribusi daya." },
            { phase: "Tahap 3", title: "Load-In & Soundcheck", detail: "Pemasangan bertahap, line-check sistem, dan soundcheck bersama artis." },
            { phase: "Tahap 4", title: "Show Call & Strike", detail: "Pengendalian pertunjukan langsung dan pembongkaran aman pascaacara." },
          ],
          faq: [
            {
              question: "Apakah layanan mencakup produksi luar ruang (outdoor) maupun arena tertutup?",
              answer: "Ya. Kami menangani konser stadion, lapangan terbuka dengan rigging cuaca, serta gedung konser dan konvensi tertutup.",
            },
          ],
        },
        en: {
          title: "Music Concert",
          eyebrow: "LIVE ENTERTAINMENT",
          tagline: "Concert and music festival production with disciplined stage engineering.",
          intro:
            "From solo concerts to multi-stage festivals, we manage stage construction, concert-grade audio, timecoded lighting plots, and audience safety flows.",
          scopeOfWork: [
            "Main stage construction, load-rated rigging, and redundant generator power",
            "Front-of-house sound, stage monitoring, and artist technical rider fulfillment",
            "Timecoded concert lighting direction and panoramic LED stage screens",
            "Crowd zoning, safety barricades, and artist backstage operations",
          ],
          capabilities: [
            {
              title: "Rider Precision",
              detail: "Full technical compliance for domestic and international touring riders.",
            },
            {
              title: "Crowd & Site Safety",
              detail: "Structured ingress lanes, clear emergency exits, and field medical coordination.",
            },
            {
              title: "Isolated Power Architecture",
              detail: "Dedicated power feeds for audio, lighting, and video to prevent show interruptions.",
            },
          ],
          productionProcess: [
            { phase: "Stage 1", title: "Rider & Site Review", detail: "Artist rider verification, acoustic survey, and crowd flow plan." },
            { phase: "Stage 2", title: "Stage Engineering", detail: "Rigging load calculations, lighting plots, and power schematics." },
            { phase: "Stage 3", title: "Load-In & Soundcheck", detail: "Phased rigging build, system tuning, and artist soundcheck." },
            { phase: "Stage 4", title: "Live Show & Strike", detail: "Show calling, backstage turnover, and safe load-out." },
          ],
          faq: [
            {
              question: "Do you produce both outdoor festivals and indoor arena concerts?",
              answer: "Yes. We engineer weather-rated outdoor festival structures as well as indoor arena and convention hall productions.",
            },
          ],
        },
      },
    },
    {
      slug: "event-production",
      sortOrder: 3,
      mediaKey: "production",
      content: {
        coverMediaId: mediaMap.get("production")!,
        id: {
          title: "Event Production",
          eyebrow: "PRODUKSI TEKNIS",
          tagline: "Presisi eksekusi teknis dari gambar kerja hingga lampu panggung menyala.",
          intro:
            "Kami menjadi tulang punggung produksi bagi agenda korporasi, peresmian proyek strategis, gala dinner, dan acara khusus yang menuntut akurasi jadwal serta kerapian konstruksi.",
          scopeOfWork: [
            "Show direction, penyusunan rundown teknis, dan manajemen panggung",
            "Fabrikasi set panggung, backdrop struktural, serta elemen ruang khusus",
            "Integrasi tata suara, pencahayaan arsitektural, dan sistem multimedia",
            "Pengawasan keselamatan kerja lapangan dan jadwal bongkar pasang",
          ],
          capabilities: [
            {
              title: "Satu Komando Produksi",
              detail: "Show caller, technical director, dan manajer lapangan bekerja pada satu dokumen cue terpadu.",
            },
            {
              title: "Fabrikasi Terukur",
              detail: "Material konstruksi dipersiapkan di bengkel produksi sebelum pengiriman agar waktu pasang di venue efisien.",
            },
          ],
          productionProcess: [
            { phase: "Tahap 1", title: "Pemetaan Teknis", detail: "Penyelarasan rundown acara dengan batasan struktur dan daya venue." },
            { phase: "Tahap 2", title: "Fabrikasi & Uji Sistem", detail: "Pengerjaan elemen panggung dan pemeriksaan perangkat AV sebelum berangkat." },
            { phase: "Tahap 3", title: "Pemasangan & Gladi Teknis", detail: "Instalasi tepat waktu dan latihan cue pencahayaan, audio, serta visual." },
            { phase: "Tahap 4", title: "Eksekusi Langsung", detail: "Pengendalian penuh dari pembukaan hingga penutupan acara." },
          ],
          faq: [
            {
              question: "Dapatkah kami bekerja sama hanya untuk bagian produksi teknis jika konsep kreatif sudah tersedia?",
              answer: "Bisa. Kami rutin berkolaborasi sebagai mitra produksi teknis bagi agensi kreatif, promotor, dan tim internal perusahaan.",
            },
          ],
        },
        en: {
          title: "Event Production",
          eyebrow: "TECHNICAL PRODUCTION",
          tagline: "Technical execution built on CAD precision, clean fabrication, and tight cueing.",
          intro:
            "We serve as the production backbone for corporate assemblies, inaugurations, gala dinners, and special events where structural finish and timing accuracy matter.",
          scopeOfWork: [
            "Show direction, technical cue sheets, and stage management",
            "Custom scenic fabrication, structural backdrops, and spatial builds",
            "Audio, architectural lighting, and live video switching integration",
            "On-site load-in supervision, safety briefings, and scheduled strike",
          ],
          capabilities: [
            {
              title: "Single Production Command",
              detail: "Show callers, technical directors, and site managers run from one unified cue sheet.",
            },
            {
              title: "Pre-Built Fabrication",
              detail: "Scenic components are pre-fitted off-site to shorten venue build windows.",
            },
          ],
          productionProcess: [
            { phase: "Stage 1", title: "Technical Breakdown", detail: "Matching program rundown against venue rigging and power limits." },
            { phase: "Stage 2", title: "Fabrication & QC", detail: "Workshop build and pre-dispatch AV equipment inspection." },
            { phase: "Stage 3", title: "Installation & Cueing", detail: "Scheduled load-in followed by technical cue rehearsal." },
            { phase: "Stage 4", title: "Show Execution", detail: "Live show calling through final venue handover." },
          ],
          faq: [
            {
              question: "Can Access Indonesia execute technical production for an existing creative concept?",
              answer: "Yes. We frequently partner with brand teams and creative agencies as their dedicated technical production house.",
            },
          ],
        },
      },
    },
    {
      slug: "brand-activation",
      sortOrder: 4,
      mediaKey: "activation",
      content: {
        coverMediaId: mediaMap.get("activation")!,
        id: {
          title: "Brand Activation",
          eyebrow: "PENGALAMAN MEREK",
          tagline: "Ruang interaksi fisik yang membuat produk dan cerita merek mudah diingat.",
          intro:
            "Kami merancang paviliun pameran, peluncuran produk, roadshow multi-kota, dan instalasi interaktif yang mengundang pengunjung terlibat langsung dengan produk Anda.",
          scopeOfWork: [
            "Konsep perjalanan pengunjung dan desain arsitektur booth atau paviliun",
            "Produksi instalasi interaktif, demo produk, dan area uji coba",
            "Manajemen kru lapangan, talent, serta operasional roadshow antar kota",
            "Pencatatan interaksi pengunjung dan dokumentasi pelaporan kampanye",
          ],
          capabilities: [
            {
              title: "Arsitektur Ruang Merek",
              detail: "Struktur booth dirancang untuk keterbacaan visual dari jarak jauh sekaligus nyaman di dalam area.",
            },
            {
              title: "Operasional Multi-Kota",
              detail: "Jaringan operasional dari Surabaya dan Jakarta memudahkan eksekusi roadshow nasional.",
            },
          ],
          productionProcess: [
            { phase: "Tahap 1", title: "Riset Merek & Audiens", detail: "Menentukan tujuan aktivasi, profil pengunjung, dan metrik keberhasilan." },
            { phase: "Tahap 2", title: "Desain Pengalaman & 3D", detail: "Perancangan zona interaksi, material fisik, dan integrasi digital." },
            { phase: "Tahap 3", title: "Produksi & Pelatihan Kru", detail: "Fabrikasi modul dan pembekalan tim lapangan terkait standar merek." },
            { phase: "Tahap 4", title: "Aktivasi & Evaluasi", detail: "Operasional harian dan penyusunan laporan keterlibatan pengunjung." },
          ],
          faq: [],
        },
        en: {
          title: "Brand Activation",
          eyebrow: "EXPERIENTIAL MARKETING",
          tagline: "Physical brand spaces designed for direct product engagement.",
          intro:
            "We build exhibition pavilions, product launches, multi-city roadshows, and interactive installations that turn brand positioning into tangible audience experiences.",
          scopeOfWork: [
            "Visitor journey mapping and architectural booth or pavilion design",
            "Interactive installations, live product demonstrations, and trial zones",
            "Field staffing, crew training, and multi-city roadshow logistics",
            "Visitor engagement tracking and post-activation reporting",
          ],
          capabilities: [
            {
              title: "Spatial Brand Architecture",
              detail: "Pavilions designed for clear sightlines across crowded exhibition halls.",
            },
            {
              title: "Multi-City Rollout",
              detail: "Operational hubs in Surabaya and Jakarta support synchronized regional activations.",
            },
          ],
          productionProcess: [
            { phase: "Stage 1", title: "Brand & Audience Brief", detail: "Defining activation goals, target visitors, and measurable KPIs." },
            { phase: "Stage 2", title: "Spatial & 3D Design", detail: "Zoning, physical materials, and interactive touchpoint planning." },
            { phase: "Stage 3", title: "Build & Crew Briefing", detail: "Modular fabrication and brand protocol training for field staff." },
            { phase: "Stage 4", title: "Live Activation & Report", detail: "Daily site management and consolidated participation reporting." },
          ],
          faq: [],
        },
      },
    },
    {
      slug: "marketing-communication",
      sortOrder: 5,
      mediaKey: "marcomm",
      content: {
        coverMediaId: mediaMap.get("marcomm")!,
        id: {
          title: "Marketing Communication",
          eyebrow: "KOMUNIKASI & KAMPANYE",
          tagline: "Narasi kampanye dan identitas acara yang menyatu dari undangan hingga panggung.",
          intro:
            "Kami membantu perusahaan dan instansi menyusun sistem komunikasi acara secara menyeluruh, mulai dari identitas visual, materi prapublikasi, hingga komunikasi di lokasi acara.",
          scopeOfWork: [
            "Pengembangan tema kampanye dan panduan identitas visual acara",
            "Perancangan materi komunikasi cetak, digital, dan penunjuk arah venue",
            "Koordinasi publikasi media, kit pers, serta dokumentasi editorial",
            "Strategi komunikasi pra-acara, saat acara, dan pascaacara",
          ],
          capabilities: [
            {
              title: "Konsistensi Lintas Kanal",
              detail: "Pesan utama dan bahasa visual dijaga seragam dari undangan resmi hingga layar panggung.",
            },
            {
              title: "Kesiapan Materi Korporasi",
              detail: "Bahasa komunikasi disusun sesuai karakter B2B, B2G, maupun audiens publik.",
            },
          ],
          productionProcess: [
            { phase: "Tahap 1", title: "Perumusan Pesan Utama", detail: "Menyusun struktur narasi sesuai target audiens acara." },
            { phase: "Tahap 2", title: "Sistem Identitas Visual", detail: "Membuat key visual, tipografi, dan turunan materi komunikasi." },
            { phase: "Tahap 3", title: "Produksi Aset Kanal", detail: "Menyiapkan aset digital, signage venue, dan materi media." },
            { phase: "Tahap 4", title: "Distribusi & Dokumentasi", detail: "Pelaksanaan jadwal publikasi dan arsip liputan acara." },
          ],
          faq: [],
        },
        en: {
          title: "Marketing Communication",
          eyebrow: "CAMPAIGN & IDENTITY",
          tagline: "Cohesive event narratives carried from official invitations to stage screens.",
          intro:
            "We partner with institutions and enterprises to build end-to-end event communication systems covering visual identity, pre-event campaigns, wayfinding, and editorial coverage.",
          scopeOfWork: [
            "Event campaign positioning and visual identity guidelines",
            "Print, digital, and venue wayfinding communication collateral",
            "Press kit preparation, media desk support, and editorial documentation",
            "Pre-event, on-site, and post-event audience communication schedules",
          ],
          capabilities: [
            {
              title: "Cross-Channel Consistency",
              detail: "Unified visual and verbal language across invitations, venues, and live broadcasts.",
            },
            {
              title: "Institutional Tone Control",
              detail: "Messaging calibrated for government protocols, enterprise stakeholders, and public audiences.",
            },
          ],
          productionProcess: [
            { phase: "Stage 1", title: "Messaging Framework", detail: "Aligning core narrative with target stakeholder groups." },
            { phase: "Stage 2", title: "Visual Identity System", detail: "Key visual creation, typographic hierarchy, and asset templates." },
            { phase: "Stage 3", title: "Collateral Production", detail: "Digital rollouts, venue signage, and press kits." },
            { phase: "Stage 4", title: "Rollout & Archive", detail: "Scheduled campaign publishing and post-event editorial wrap." },
          ],
          faq: [],
        },
      },
    },
    {
      slug: "design-multimedia",
      sortOrder: 6,
      mediaKey: "multimedia",
      content: {
        coverMediaId: mediaMap.get("multimedia")!,
        id: {
          title: "Design & Multimedia",
          eyebrow: "VISUAL & PANGGUNG DIGITAL",
          tagline: "Desain panggung, motion graphics, dan kendali layar lebar beresolusi tinggi.",
          intro:
            "Kami merancang komposisi visual ruang dan konten multimedia panggung agar setiap sesi pembicara, peluncuran, maupun pertunjukan tampil tajam dan terarah.",
          scopeOfWork: [
            "Desain 3D panggung, pencahayaan ruang, dan layout layar LED panoramik",
            "Produksi motion graphics bumper, visual latar panggung, dan video profil acara",
            "Pengoperasian media server, live camera switching, dan siaran multi-kamera",
            "Video mapping arsitektural dan konten layar interaktif",
          ],
          capabilities: [
            {
              title: "Konten Sesuai Rasio Layar",
              detail: "Setiap aset motion diproduksi mengikuti resolusi piksel aktual layar LED venue.",
            },
            {
              title: "Operasi Multi-Kamera",
              detail: "Pengarahan kamera langsung dan switching visual untuk layar IMAG serta siaran hybrid.",
            },
          ],
          productionProcess: [
            { phase: "Tahap 1", title: "Konsep Visual & Resolusi", detail: "Menetapkan arahan estetika dan pemetaan piksel layar." },
            { phase: "Tahap 2", title: "Desain 3D & Storyboard", detail: "Pratinjau visual ruang dan urutan adegan motion graphics." },
            { phase: "Tahap 3", title: "Produksi & Uji Media Server", detail: "Render resolusi penuh dan uji pemutaran pada sistem kontrol panggung." },
            { phase: "Tahap 4", title: "Pengendalian Live Visual", detail: "Eksekusi cue visual sinkron bersama pencahayaan dan audio." },
          ],
          faq: [],
        },
        en: {
          title: "Design & Multimedia",
          eyebrow: "STAGE VISUALS & MOTION",
          tagline: "Spatial stage design, motion graphics, and high-resolution screen direction.",
          intro:
            "We design architectural stage visuals and custom multimedia content so keynotes, launches, and live shows read with clarity from every seat in the room.",
          scopeOfWork: [
            "3D stage design, spatial lighting visualization, and panoramic LED layouts",
            "Show bumpers, stage motion graphics, and bespoke event films",
            "Media server operation, multi-camera IMAG switching, and hybrid streaming",
            "Architectural projection mapping and synchronized visual playback",
          ],
          capabilities: [
            {
              title: "Pixel-Accurate Production",
              detail: "Motion deliverables built to the exact physical pixel map of each LED wall.",
            },
            {
              title: "Live Broadcast Direction",
              detail: "Multi-camera direction integrated directly with stage graphics and lower thirds.",
            },
          ],
          productionProcess: [
            { phase: "Stage 1", title: "Visual Direction & Pixel Map", detail: "Defining visual language and exact screen dimensions." },
            { phase: "Stage 2", title: "3D Pre-Viz & Storyboards", detail: "Reviewing spatial renders and motion sequences before final render." },
            { phase: "Stage 3", title: "Rendering & Server Test", detail: "Full-resolution delivery tested directly on playback servers." },
            { phase: "Stage 4", title: "Live Show Playback", detail: "Synchronized screen calling alongside lighting and sound cues." },
          ],
          faq: [],
        },
      },
    },
    {
      slug: "digital-registration-system",
      sortOrder: 7,
      mediaKey: "registration",
      content: {
        coverMediaId: mediaMap.get("registration")!,
        id: {
          title: "Digital Registration System",
          eyebrow: "TEKNOLOGI ACARA",
          tagline: "Sistem registrasi, akreditasi QR, dan pemantauan kehadiran secara real-time.",
          intro:
            "Kami menyediakan infrastruktur registrasi digital dan check-in di lokasi untuk mengurangi antrean masuk, menjaga akurasi data tamu VVIP, serta menghasilkan laporan kehadiran seketika.",
          scopeOfWork: [
            "Microsite pendaftaran peserta, konfirmasi otomatis, dan penerbitan tiket QR",
            "Kios check-in mandiri, pencetakan lanyard/badge cepat, dan jalur khusus VVIP",
            "Pelacakan kehadiran per sesi breakout serta kontrol akses zona terbatas",
            "Dasbor pemantauan kehadiran langsung dan ekspor laporan terstruktur",
          ],
          capabilities: [
            {
              title: "Kecepatan Check-In Tinggi",
              detail: "Pemindaian QR dan pencetakan kartu identitas dirancang untuk menangani lonjakan kedatangan serentak.",
            },
            {
              title: "Mode Cadangan Jaringan Lokal",
              detail: "Sinkronisasi jaringan lokal menjaga meja registrasi tetap beroperasi ketika koneksi internet venue tidak stabil.",
            },
          ],
          productionProcess: [
            { phase: "Tahap 1", title: "Pemetaan Kategori Tamu", detail: "Menyusun skema akses VVIP, pembicara, delegasi, media, dan panitia." },
            { phase: "Tahap 2", title: "Konfigurasi Portal & QR", detail: "Pengaturan formulir pendaftaran, email konfirmasi, dan template badge." },
            { phase: "Tahap 3", title: "Uji Perangkat & Jaringan", detail: "Simulasi pemindaian massal, printer badge, dan server cadangan lokal." },
            { phase: "Tahap 4", title: "Operasi Meja Registrasi", detail: "Dukungan operator di lokasi serta serah terima laporan kehadiran." },
          ],
          faq: [],
        },
        en: {
          title: "Digital Registration System",
          eyebrow: "EVENT TECHNOLOGY",
          tagline: "Guest registration, QR accreditation, and real-time attendance reporting.",
          intro:
            "We deploy digital registration portals and on-site check-in desks that eliminate entry bottlenecks, protect VVIP guest accuracy, and deliver live attendance visibility.",
          scopeOfWork: [
            "Event registration portals, automated confirmations, and QR pass issuance",
            "Self-check-in kiosks, rapid badge printing, and dedicated VVIP lanes",
            "Session-level attendance tracking and restricted zone access verification",
            "Live attendance dashboard and structured post-event data export",
          ],
          capabilities: [
            {
              title: "High-Throughput Check-In",
              detail: "QR scanning and on-demand badge printing calibrated for peak morning arrivals.",
            },
            {
              title: "Local Network Redundancy",
              detail: "On-premise sync keeps check-in desks operational if venue internet drops.",
            },
          ],
          productionProcess: [
            { phase: "Stage 1", title: "Guest Tier Mapping", detail: "Structuring VVIP, speaker, delegate, press, and crew access rules." },
            { phase: "Stage 2", title: "Portal & Badge Setup", detail: "Configuring registration forms, QR confirmations, and badge templates." },
            { phase: "Stage 3", title: "Stress Test & Local Sync", detail: "Load testing scanners, badge printers, and local fallback servers." },
            { phase: "Stage 4", title: "On-Site Desk Operations", detail: "Dedicated technical operators and verified attendance handover." },
          ],
          faq: [],
        },
      },
    },
  ];

  const serviceIdMap = new Map<string, string>();
  for (const svc of serviceSeedList) {
    const existing = await db
      .select()
      .from(services)
      .where(eq(services.slug, svc.slug))
      .limit(1);
    if (existing[0]) {
      serviceIdMap.set(svc.slug, existing[0].id);
    } else {
      const [inserted] = await db
        .insert(services)
        .values({
          slug: svc.slug,
          sortOrder: svc.sortOrder,
          status: "published",
          coverMediaId: mediaMap.get(svc.mediaKey)!,
          draftContent: svc.content,
          publishedContent: svc.content,
          hasUnpublishedChanges: false,
          publishedAt: new Date(),
          createdBy: adminId,
          updatedBy: adminId,
        })
        .returning();
      serviceIdMap.set(svc.slug, inserted.id);
    }
  }

  // 5. Seed Pages & Structured Page Sections (Home + About)
  const pageSpecs = [
    { slug: "home", titleId: "Beranda", titleEn: "Home" },
    { slug: "about", titleId: "Tentang Kami", titleEn: "About Us" },
    { slug: "services", titleId: "Layanan", titleEn: "Services" },
    { slug: "works", titleId: "Portofolio", titleEn: "Our Works" },
    { slug: "clients", titleId: "Klien & Mitra", titleEn: "Clients & Partners" },
    { slug: "gallery", titleId: "Galeri Dokumentasi", titleEn: "Gallery" },
    { slug: "company-profile", titleId: "Company Profile", titleEn: "Company Profile" },
    { slug: "contact", titleId: "Kontak & RFP", titleEn: "Contact & RFP" },
    { slug: "privacy-policy", titleId: "Kebijakan Privasi", titleEn: "Privacy Policy" },
  ];

  const pageIdMap = new Map<string, string>();
  for (const p of pageSpecs) {
    const existing = await db.select().from(pages).where(eq(pages.slug, p.slug)).limit(1);
    if (existing[0]) {
      pageIdMap.set(p.slug, existing[0].id);
    } else {
      const [inserted] = await db
        .insert(pages)
        .values({
          slug: p.slug,
          titleId: p.titleId,
          titleEn: p.titleEn,
          status: "published",
          publishedAt: new Date(),
          createdBy: adminId,
          updatedBy: adminId,
        })
        .returning();
      pageIdMap.set(p.slug, inserted.id);
    }
  }

  const homePageId = pageIdMap.get("home")!;
  const homeSections = [
    {
      sectionKey: "hero",
      sectionType: "hero",
      sortOrder: 1,
      isVisible: true,
      layoutVariant: "cinematic_split",
      data: {
        id: {
          eyebrow: "EVENT. KREATIF. SOLUSI DIGITAL.",
          headline: "Mewujudkan gagasan berskala besar.",
          subheadline:
            "Mitra produksi event nasional, MICE, konser musik, aktivasi merek, dan solusi multimedia untuk pemerintahan serta korporasi di Indonesia.",
          primaryCtaLabel: "Mulai Konsultasi Proyek",
          primaryCtaHref: "/contact",
          secondaryCtaLabel: "Lihat Portofolio",
          secondaryCtaHref: "/works",
        },
        en: {
          eyebrow: "EVENTS. CREATIVE. DIGITAL SOLUTIONS.",
          headline: "Bringing ideas to life at scale.",
          subheadline:
            "National event production, MICE, live concerts, brand activation, and multimedia engineering partner for institutions and enterprises across Indonesia.",
          primaryCtaLabel: "Start a Project",
          primaryCtaHref: "/contact",
          secondaryCtaLabel: "Explore Our Work",
          secondaryCtaHref: "/works",
        },
        mediaUrl: "/media/dev/hero-stage.jpg",
      },
    },
    {
      sectionKey: "company_intro",
      sectionType: "company_intro",
      sortOrder: 2,
      isVisible: true,
      layoutVariant: "editorial_statement",
      data: {
        id: {
          eyebrow: "01 / SIAPA KAMI",
          heading: "Lebih dari sekadar penyelenggara acara.",
          body: "Beroperasi dari Surabaya dan Jakarta, Access Indonesia menyatukan perencanaan kreatif, disiplin produksi teknis, dan teknologi registrasi digital untuk menghasilkan pengalaman acara yang terukur bagi instansi pemerintah maupun perusahaan swasta.",
          pillars: [
            { title: "People", detail: "Produser, technical director, dan kru lapangan berpengalaman." },
            { title: "Ideas", detail: "Konsep ruang dan narasi acara yang berpijak pada tujuan klien." },
            { title: "Technology", detail: "Multimedia panggung, tata cahaya terprogram, dan registrasi digital." },
          ],
          metricsNote: "Angka statistik perusahaan final ditampilkan setelah verifikasi data resmi melalui CMS.",
        },
        en: {
          eyebrow: "01 / WHO WE ARE",
          heading: "More than an event company.",
          body: "Operating from Surabaya and Jakarta, Access Indonesia unites creative direction, technical production discipline, and digital registration infrastructure to deliver structured live experiences for government institutions and enterprises.",
          pillars: [
            { title: "People", detail: "Producers, technical directors, and field crews aligned under one command." },
            { title: "Ideas", detail: "Spatial concepts and event narratives built around client objectives." },
            { title: "Technology", detail: "Panoramic multimedia, programmed lighting, and real-time registration." },
          ],
          metricsNote: "Verified corporate figures are published after official company audit in the CMS.",
        },
      },
    },
    {
      sectionKey: "services_showcase",
      sectionType: "services_showcase",
      sortOrder: 3,
      isVisible: true,
      layoutVariant: "editorial_rows",
      data: {
        id: {
          eyebrow: "02 / KAPABILITAS KAMI",
          heading: "Tujuh layanan terintegrasi dalam satu ekosistem produksi.",
          intro: "Setiap layanan dapat berjalan mandiri maupun terhubung dalam satu komando produksi.",
        },
        en: {
          eyebrow: "02 / OUR EXPERTISE",
          heading: "Seven integrated practice areas under one production roof.",
          intro: "Each discipline operates standalone or combines into a unified turnkey production.",
        },
      },
    },
    {
      sectionKey: "selected_works",
      sectionType: "selected_works",
      sortOrder: 4,
      isVisible: true,
      layoutVariant: "asymmetric_editorial",
      data: {
        id: {
          eyebrow: "03 / STUDI KASUS PILIHAN",
          heading: "Dirancang untuk dampak yang terukur.",
          intro: "Studi kasus di bawah ini merupakan struktur portofolio contoh sambil menunggu pengunggahan dokumentasi proyek resmi melalui CMS.",
        },
        en: {
          eyebrow: "03 / SELECTED WORKS",
          heading: "Built to deliver measurable impact.",
          intro: "The case studies below illustrate the CMS portfolio format while official project photography and verified figures await approval.",
        },
      },
    },
    {
      sectionKey: "trusted_clients",
      sectionType: "trusted_clients",
      sortOrder: 5,
      isVisible: true,
      layoutVariant: "sector_matrix",
      data: {
        id: {
          eyebrow: "04 / KLIEN & MITRA TERPERCAYA",
          heading: "Dipercaya oleh instansi, BUMN, dan merek nasional.",
          intro: "Kolaborasi produksi untuk kementerian, lembaga nasional, korporasi perbankan, energi, hingga forum internasional.",
        },
        en: {
          eyebrow: "04 / TRUSTED CLIENTS & PARTNERS",
          heading: "Trusted by ministries, enterprises, and national brands.",
          intro: "Production partnerships across government ministries, state-owned enterprises, consumer brands, and international forums.",
        },
      },
    },
    {
      sectionKey: "company_profile",
      sectionType: "company_profile",
      sortOrder: 6,
      isVisible: true,
      layoutVariant: "document_band",
      data: {
        id: {
          eyebrow: "05 / DOKUMEN PERUSAHAAN",
          heading: "Akses langsung Company Profile resmi.",
          body: "Unduh ringkasan kapabilitas, daftar tujuh layanan, dan profil operasional Access Indonesia dalam format PDF tanpa formulir penghalang.",
        },
        en: {
          eyebrow: "05 / CORPORATE DOCUMENT",
          heading: "Direct access to our Company Profile.",
          body: "Download the overview of our seven practice areas and operational capabilities in PDF format directly, with no email gate.",
        },
      },
    },
    {
      sectionKey: "gallery_preview",
      sectionType: "gallery_preview",
      sortOrder: 7,
      isVisible: true,
      layoutVariant: "editorial_strip",
      data: {
        id: {
          eyebrow: "06 / DOKUMENTASI VISUAL",
          heading: "Di balik panggung dan ruang acara.",
          intro: "Jelajahi dokumentasi spasial, teknis FOH, dan arsitektur ruang acara dalam galeri layar penuh.",
        },
        en: {
          eyebrow: "06 / VISUAL ARCHIVE",
          heading: "Behind the stage and inside the venue.",
          intro: "Browse spatial setups, technical FOH controls, and live architecture inside our fullscreen gallery.",
        },
      },
    },
    {
      sectionKey: "faq",
      sectionType: "faq",
      sortOrder: 8,
      isVisible: true,
      layoutVariant: "editorial_accordion",
      data: {
        id: {
          eyebrow: "07 / PERTANYAAN UMUM",
          heading: "Hal yang sering ditanyakan sebelum memulai produksi.",
          intro: "Jawaban ringkas seputar cakupan layanan, jangkauan kota, protokol resmi, dan alur pengajuan proposal Access Indonesia.",
          items: [
            {
              question: "Apakah Access Indonesia melayani produksi acara di luar Surabaya dan Jakarta?",
              answer: "Ya. Meski kantor operasional utama berada di Surabaya dan Jakarta, tim produksi kami rutin menangani konferensi, pameran, aktivasi merek, dan konser musik di berbagai kota di Indonesia.",
            },
            {
              question: "Apakah kami bisa menggunakan satu layanan saja, misalnya produksi teknis atau sistem registrasi digital?",
              answer: "Bisa. Ketujuh layanan kami dapat dijalankan secara terintegrasi sebagai paket turnkey maupun secara terpisah sesuai kebutuhan panitia, promotor, atau agensi mitra.",
            },
            {
              question: "Bagaimana kesiapan Access Indonesia untuk acara pemerintahan dan protokol VVIP?",
              answer: "Tim produser dan technical director kami menyusun tata ruang, alur kedatangan, serta cue acara mengikuti koordinasi tim protokol dan pengamanan instansi penyelenggara.",
            },
            {
              question: "Berapa waktu persiapan yang disarankan sebelum hari pelaksanaan acara?",
              answer: "Untuk acara korporasi skala menengah disarankan 4 sampai 8 minggu, sedangkan konferensi nasional, konser arena, atau aktivasi multi-kota disarankan 8 sampai 16 minggu agar survei teknis dan fabrikasi berjalan optimal.",
            },
            {
              question: "Bagaimana proses pengadaan (procurement) dan pengajuan RFP di Access Indonesia?",
              answer: "Anda dapat mengunduh Company Profile PDF secara langsung tanpa formulir penghalang, lalu mengirimkan brief melalui halaman Kontak & RFP untuk memperoleh nomor referensi dan respons resmi dari tim sales kami.",
            },
            {
              question: "Bagaimana jika koneksi internet venue tidak stabil saat menggunakan Digital Registration System?",
              answer: "Infrastruktur check-in QR kami mendukung sinkronisasi jaringan lokal (on-premise fallback) sehingga pemindaian tiket dan pencetakan badge peserta tetap beroperasi normal di lokasi.",
            },
          ],
        },
        en: {
          eyebrow: "07 / FREQUENTLY ASKED QUESTIONS",
          heading: "Key details before starting your production.",
          intro: "Direct answers regarding national coverage, modular service scope, institutional protocols, and our RFP workflow.",
          items: [
            {
              question: "Does Access Indonesia operate outside Surabaya and Jakarta?",
              answer: "Yes. While our operational hubs are based in Surabaya and Jakarta, our production crews regularly deliver conferences, concerts, exhibitions, and brand activations across Indonesia.",
            },
            {
              question: "Can we engage Access Indonesia for a single discipline such as technical production or digital registration?",
              answer: "Yes. All seven practice areas can be commissioned individually alongside your internal team or combined into a single turnkey production.",
            },
            {
              question: "How does your team handle government summits and VVIP protocol requirements?",
              answer: "Our producers and technical directors align venue zoning, arrival corridors, and stage cue sheets directly with official institutional protocol and security teams.",
            },
            {
              question: "What lead time is recommended before event day?",
              answer: "We recommend 4 to 8 weeks for mid-scale corporate gatherings and 8 to 16 weeks for national conferences, arena concerts, or multi-city activations to allow thorough site surveys and fabrication.",
            },
            {
              question: "How do procurement teams request a formal proposal?",
              answer: "Procurement officers can download our Company Profile PDF directly with no email gate, then submit scope details via the Contact & RFP page to receive a tracked reference number.",
            },
            {
              question: "What happens if venue internet drops during Digital Registration System check-in?",
              answer: "Our QR accreditation setup supports local network fallback sync so scanning desks and badge printers continue running reliably on site.",
            },
          ],
        },
      },
    },
    {
      sectionKey: "contact_cta",
      sectionType: "contact_cta",
      sortOrder: 9,
      isVisible: true,
      layoutVariant: "cinematic_dark",
      data: {
        id: {
          eyebrow: "08 / MULAI PROYEK",
          heading: "Mari rancang acara Anda berikutnya bersama kami.",
          body: "Diskusikan kebutuhan konferensi, konser, aktivasi merek, atau produksi multimedia Anda bersama produser Access Indonesia.",
          ctaLabel: "Ajukan Permohonan Proposal (RFP)",
          ctaHref: "/contact",
        },
        en: {
          eyebrow: "08 / START A PROJECT",
          heading: "Let us produce your next milestone event.",
          body: "Discuss your conference, concert, brand activation, or multimedia production brief with the Access Indonesia team.",
          ctaLabel: "Submit Proposal Request (RFP)",
          ctaHref: "/contact",
        },
      },
    },
  ];

  for (const sec of homeSections) {
    const existing = await db
      .select()
      .from(pageSections)
      .where(eq(pageSections.sectionKey, sec.sectionKey))
      .limit(1);
    if (!existing[0]) {
      await db.insert(pageSections).values({
        pageId: homePageId,
        sectionKey: sec.sectionKey,
        sectionType: sec.sectionType,
        layoutVariant: sec.layoutVariant,
        sortOrder: sec.sortOrder,
        isVisible: sec.isVisible,
        draftData: sec.data,
        publishedData: sec.data,
        hasUnpublishedChanges: false,
        updatedBy: adminId,
      });
    } else if (sec.sectionKey === "contact_cta" && existing[0].sortOrder < sec.sortOrder) {
      await db
        .update(pageSections)
        .set({ sortOrder: sec.sortOrder, draftData: sec.data, publishedData: sec.data })
        .where(eq(pageSections.id, existing[0].id));
    }
  }

  // About page structured sections
  const aboutPageId = pageIdMap.get("about")!;
  const aboutSections = [
    {
      sectionKey: "about_hero",
      sectionType: "hero",
      sortOrder: 1,
      data: {
        id: {
          eyebrow: "TENTANG ACCESS INDONESIA",
          headline: "Pengalaman, disiplin produksi, dan presisi di setiap skala acara.",
          lead: "Sejak 1999 (dalam verifikasi dokumen legal resmi), Access Indonesia berkembang dari tim produksi lapangan menjadi mitra solusi event, kreatif, dan teknologi bagi instansi pemerintahan serta korporasi.",
        },
        en: {
          eyebrow: "ABOUT ACCESS INDONESIA",
          headline: "Experience, production discipline, and precision at every scale.",
          lead: "Established in 1999 (pending official corporate registry verification), Access Indonesia has grown into an integrated event, creative, and digital production partner for institutions and enterprises.",
        },
        mediaUrl: "/media/dev/about-team.jpg",
      },
    },
    {
      sectionKey: "about_milestones",
      sectionType: "timeline",
      sortOrder: 2,
      data: {
        id: {
          heading: "Perjalanan & Fase Pertumbuhan",
          verificationNotice: "Catatan: seluruh tonggak sejarah berikut tersimpan sebagai draf editorial untuk diverifikasi tim manajemen Access Indonesia.",
          items: [
            { year: "1999", title: "Fondasi Operasional", detail: "Memulai layanan penyelenggaraan acara dan dukungan produksi teknis di Surabaya." },
            { year: "2008", title: "Ekspansi Produksi Nasional", detail: "Menangani rangkaian konferensi korporasi, pameran, dan aktivasi merek lintas kota." },
            { year: "2016", title: "Integrasi Desain & Multimedia", detail: "Memperkuat kapabilitas desain panggung 3D, layar LED panoramik, serta tata cahaya terprogram." },
            { year: "2022", title: "Sistem Registrasi Digital & Kantor Jakarta", detail: "Menghadirkan infrastruktur registrasi QR real-time dan memperkuat jangkauan operasional Jakarta serta Surabaya." },
          ],
        },
        en: {
          heading: "Milestones & Evolution",
          verificationNotice: "Note: the milestones below are structured as editorial drafts awaiting formal Access Indonesia management confirmation.",
          items: [
            { year: "1999", title: "Operational Foundation", detail: "Began delivering live event management and technical staging support from Surabaya." },
            { year: "2008", title: "National Production Expansion", detail: "Expanded into multi-city corporate conferences, exhibitions, and brand activations." },
            { year: "2016", title: "Design & Multimedia Integration", detail: "Built dedicated 3D stage design, panoramic LED direction, and timecoded lighting teams." },
            { year: "2022", title: "Digital Registration & Dual-Hub Operations", detail: "Launched real-time QR delegate accreditation and expanded operational hubs across Surabaya and Jakarta." },
          ],
        },
      },
    },
  ];

  for (const sec of aboutSections) {
    const existing = await db
      .select()
      .from(pageSections)
      .where(eq(pageSections.sectionKey, sec.sectionKey))
      .limit(1);
    if (!existing[0]) {
      await db.insert(pageSections).values({
        pageId: aboutPageId,
        sectionKey: sec.sectionKey,
        sectionType: sec.sectionType,
        layoutVariant: "default",
        sortOrder: sec.sortOrder,
        isVisible: true,
        draftData: sec.data,
        publishedData: sec.data,
        hasUnpublishedChanges: false,
        updatedBy: adminId,
      });
    }
  }

  // 6. Seed Project Categories
  const categorySpecs = [
    { slug: "special-event", nameId: "Special Event", nameEn: "Special Event", sortOrder: 1 },
    { slug: "mice", nameId: "MICE", nameEn: "MICE", sortOrder: 2 },
    { slug: "brand-activation", nameId: "Brand Activation", nameEn: "Brand Activation", sortOrder: 3 },
    { slug: "concert", nameId: "Music Concert", nameEn: "Music Concert", sortOrder: 4 },
  ];
  const catMap = new Map<string, string>();
  for (const c of categorySpecs) {
    const existing = await db
      .select()
      .from(projectCategories)
      .where(eq(projectCategories.slug, c.slug))
      .limit(1);
    if (existing[0]) {
      catMap.set(c.slug, existing[0].id);
    } else {
      const [inserted] = await db.insert(projectCategories).values(c).returning();
      catMap.set(c.slug, inserted.id);
    }
  }

  // 7. Seed Official Client Logos in Media Assets & Real Clients Directory
  const clientLogoSpecs = [
    {
      slug: "pertamina",
      name: "Pertamina",
      industryId: "Energi & BUMN",
      industryEn: "Energy & State-Owned Enterprise",
      file: "pertamina.svg",
      mimeType: "image/svg+xml",
      width: 400,
      height: 400,
      sortOrder: 1,
    },
    {
      slug: "bank-mandiri",
      name: "Bank Mandiri",
      industryId: "Perbankan & Keuangan",
      industryEn: "Banking & Financial Services",
      file: "mandiri.svg",
      mimeType: "image/svg+xml",
      width: 400,
      height: 400,
      sortOrder: 2,
    },
    {
      slug: "kementerian-agama-ri",
      name: "Kementerian Agama RI",
      industryId: "Pemerintahan (B2G)",
      industryEn: "Government Ministry (B2G)",
      file: "kemenag.png",
      mimeType: "image/png",
      width: 400,
      height: 381,
      sortOrder: 3,
    },
    {
      slug: "halal-indonesia",
      name: "Halal Indonesia (BPJPH)",
      industryId: "Lembaga Sertifikasi Nasional",
      industryEn: "National Certification Agency",
      file: "halal.png",
      mimeType: "image/png",
      width: 798,
      height: 800,
      sortOrder: 4,
    },
    {
      slug: "kispray",
      name: "Kispray",
      industryId: "FMCG & Konsumer",
      industryEn: "Fast-Moving Consumer Goods",
      file: "kispray.png",
      mimeType: "image/png",
      width: 400,
      height: 120,
      sortOrder: 5,
    },
    {
      slug: "r20-religion-forum",
      name: "R20 Religion Forum",
      industryId: "Forum Internasional",
      industryEn: "International Forum",
      file: "r20.png",
      mimeType: "image/png",
      width: 800,
      height: 646,
      sortOrder: 6,
    },
    {
      slug: "gkmnu",
      name: "Gerakan Keluarga Maslahat NU (GKMNU)",
      industryId: "Organisasi Nasional",
      industryEn: "National Institution",
      file: "gkmnu.png",
      mimeType: "image/png",
      width: 278,
      height: 283,
      sortOrder: 7,
    },
    {
      slug: "partai-solidaritas-indonesia",
      name: "Partai Solidaritas Indonesia (PSI)",
      industryId: "Organisasi Publik",
      industryEn: "Public Organization",
      file: "psi.svg",
      mimeType: "image/svg+xml",
      width: 400,
      height: 400,
      sortOrder: 8,
    },
  ];

  const clientMap = new Map<string, string>();
  // Remove legacy generic sector placeholder clients if previously seeded
  for (const legacySlug of [
    "kementerian-lembaga-nasional",
    "bumn-energi-perbankan",
    "fmcg-konsumer-nasional",
    "asosiasi-forum-internasional",
  ]) {
    await db.delete(clients).where(eq(clients.slug, legacySlug));
  }

  for (const cl of clientLogoSpecs) {
    const logoUrl = `/client_logos/${cl.file}`;
    const existingMedia = await db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.url, logoUrl))
      .limit(1);

    let logoMediaId = existingMedia[0]?.id;
    if (!logoMediaId) {
      const sizeBytes = await fileSizeOrZero(`client_logos/${cl.file}`);
      const [insertedMedia] = await db
        .insert(mediaAssets)
        .values({
          filename: cl.file,
          originalName: cl.file,
          url: logoUrl,
          mimeType: cl.mimeType,
          mediaType: "logo",
          fileSizeBytes: sizeBytes,
          width: cl.width,
          height: cl.height,
          folder: "clients",
          altId: `Logo resmi ${cl.name}`,
          altEn: `${cl.name} official logo`,
          rightsInfo: "Client brand asset supplied by Access Indonesia.",
          isDevPlaceholder: false,
          uploadedBy: adminId,
        })
        .returning();
      logoMediaId = insertedMedia.id;
    }

    const existingClient = await db
      .select()
      .from(clients)
      .where(eq(clients.slug, cl.slug))
      .limit(1);

    if (existingClient[0]) {
      await db
        .update(clients)
        .set({
          name: cl.name,
          industryId: cl.industryId,
          industryEn: cl.industryEn,
          logoMediaId,
          isFeatured: true,
          isVerified: true,
          status: "published",
          sortOrder: cl.sortOrder,
          updatedBy: adminId,
          updatedAt: new Date(),
        })
        .where(eq(clients.id, existingClient[0].id));
      clientMap.set(cl.slug, existingClient[0].id);
    } else {
      const [inserted] = await db
        .insert(clients)
        .values({
          slug: cl.slug,
          name: cl.name,
          industryId: cl.industryId,
          industryEn: cl.industryEn,
          logoMediaId,
          isFeatured: true,
          isVerified: true,
          verificationNote: "",
          status: "published",
          sortOrder: cl.sortOrder,
          createdBy: adminId,
          updatedBy: adminId,
        })
        .returning();
      clientMap.set(cl.slug, inserted.id);
    }
  }

  // Keep draft verification slot hidden from public site
  const existingDraftClient = await db
    .select()
    .from(clients)
    .where(eq(clients.slug, "draft-client-verification-queue"))
    .limit(1);
  if (existingDraftClient[0]) {
    clientMap.set("draft-client-verification-queue", existingDraftClient[0].id);
  } else {
    const [insertedDraft] = await db
      .insert(clients)
      .values({
        slug: "draft-client-verification-queue",
        name: "[Draft] Klien Baru Menunggu Verifikasi",
        industryId: "Menunggu Persetujuan Logo",
        industryEn: "Pending Brand Guideline Approval",
        isFeatured: false,
        isVerified: false,
        status: "draft",
        verificationNote:
          "Tambahkan klien baru di CMS sebagai draf sebelum mendapat persetujuan publikasi.",
        sortOrder: 99,
        createdBy: adminId,
        updatedBy: adminId,
      })
      .returning();
    clientMap.set("draft-client-verification-queue", insertedDraft.id);
  }

  // Update homepage trusted_clients section text if already seeded
  const existingTrustedSec = await db
    .select()
    .from(pageSections)
    .where(eq(pageSections.sectionKey, "trusted_clients"))
    .limit(1);
  if (existingTrustedSec[0]) {
    const updatedTrustedData = homeSections.find((s) => s.sectionKey === "trusted_clients")!.data;
    await db
      .update(pageSections)
      .set({ draftData: updatedTrustedData, publishedData: updatedTrustedData })
      .where(eq(pageSections.id, existingTrustedSec[0].id));
  }

  // Seed 1 Draft Testimonial (NEVER shown on public site until isApproved && isVerified && status === 'published')
  const existingTestimonials = await db.select().from(testimonials).limit(1);
  if (existingTestimonials.length === 0) {
    await db.insert(testimonials).values({
      clientId: clientMap.get("draft-client-verification-queue")!,
      authorName: "[Menunggu Verifikasi Nama Narasumber]",
      authorRoleId: "[Jabatan & Instansi Resmi]",
      authorRoleEn: "[Official Title & Institution]",
      quoteId: "Draf slot testimoni klien. Hanya boleh dipublikasikan setelah kutipan dan izin atribusi tertulis diterima dari klien resmi.",
      quoteEn: "Draft client testimonial slot. Publish only after signed quote attribution is confirmed by an actual client.",
      isApproved: false,
      isVerified: false,
      verificationNote: "Bagian 28 PRD: Pastikan testimoni autentik dan diizinkan sebelum status diubah ke Published.",
      status: "draft",
      sortOrder: 1,
      createdBy: adminId,
      updatedBy: adminId,
    });
  }

  // 8. Seed Portfolio Projects (4 published sample case studies + 2 drafts for publishing workflow demo)
  const projectSeedList: {
    slug: string;
    categorySlug: string;
    clientSlug: string;
    clientDisplayName: string;
    year: number;
    location: string;
    mediaKey: string;
    serviceSlugs: string[];
    isFeatured: boolean;
    isVerified: boolean;
    verificationNote: string;
    status: "published" | "draft";
    sortOrder: number;
    content: ProjectContentBundle;
  }[] = [
    {
      slug: "forum-ekonomi-dan-diplomasi-nasional",
      categorySlug: "mice",
      clientSlug: "kementerian-agama-ri",
      clientDisplayName: "Institusi Penyelenggara Forum Nasional [Sampel]",
      year: 2025,
      location: "Jakarta",
      mediaKey: "mice",
      serviceSlugs: ["mice", "event-production", "digital-registration-system"],
      isFeatured: true,
      isVerified: false,
      verificationNote: "Studi kasus sampel untuk demonstrasi struktur CMS. Ganti dengan data proyek, angka peserta, dan dokumentasi foto resmi Access Indonesia sebelum rilis produksi.",
      status: "published",
      sortOrder: 1,
      content: {
        documentationMediaIds: [mediaMap.get("mice")!, mediaMap.get("registration")!, mediaMap.get("production")!],
        id: {
          title: "Forum Ekonomi & Diplomasi Nasional",
          subtitle: "Tata kelola konferensi pleno, ruang breakout paralel, dan akreditasi delegasi digital.",
          overview:
            "Perancangan dan eksekusi ruang konferensi dua hari yang menampung sesi pleno utama, panel sektoral paralel, serta area pameran institusi dengan alur registrasi terintegrasi.",
          challenge:
            "Penyelenggara membutuhkan pergantian tata ruang cepat antara sesi pembukaan protokol VVIP dan empat ruang diskusi paralel tanpa mengganggu jadwal pembicara.",
          approach:
            "Tim menyusun denah zonasi terpisah antara koridor delegasi umum, jalur VVIP, dan area kontrol teknis FOH, dipadukan dengan meja check-in QR berkecepatan tinggi.",
          execution:
            "Pemasangan struktur panggung, layar proyeksi lebar, sistem audio konferensi, dan jaringan lokal registrasi diselesaikan dengan gladi penuh satu hari sebelum pembukaan.",
          impact: [
            { label: "Status Data", value: "Menunggu verifikasi angka aktual di CMS" },
            { label: "Cakupan Ruang", value: "Aula Pleno + 4 Ruang Paralel + Foyer Registrasi" },
            { label: "Integrasi", value: "Produksi AV + Sistem Registrasi QR" },
          ],
          technicalSpecs: [
            { label: "Layar Utama", detail: "Layar LED panoramik rasio lebar dengan media server ganda" },
            { label: "Audio Sidang", detail: "Sistem mikrofon konferensi dengan manajemen umpan balik ruangan" },
            { label: "Registrasi", detail: "Kios pemindaian QR dan pencetakan badge dengan sinkronisasi lokal" },
          ],
        },
        en: {
          title: "National Economic & Diplomacy Forum",
          subtitle: "Plenary hall engineering, parallel breakout tracks, and digital delegate accreditation.",
          overview:
            "Two-day conference architecture covering a main plenary auditorium, four concurrent policy tracks, and an institutional exhibition foyer connected to digital check-in.",
          challenge:
            "The organizer required seamless turnover between a VVIP opening protocol session and parallel breakout tracks without delaying scheduled speakers.",
          approach:
            "Our production team separated VVIP arrival corridors from general delegate circulation and deployed high-throughput QR check-in counters backed by a local sync server.",
          execution:
            "Scenic build, panoramic screen calibration, conference audio tuning, and full technical cue rehearsals completed 24 hours ahead of doors opening.",
          impact: [
            { label: "Metrics Status", value: "Pending verified client figures in CMS" },
            { label: "Spatial Footprint", value: "Plenary Hall + 4 Breakout Rooms + Registration Foyer" },
            { label: "Systems", value: "Integrated AV Production + QR Accreditation" },
          ],
          technicalSpecs: [
            { label: "Primary Display", detail: "Wide-aspect panoramic LED stage wall on redundant playback servers" },
            { label: "Conference Audio", detail: "Speech-calibrated line array and delegated discussion mics" },
            { label: "Accreditation", detail: "QR scan kiosks and rapid badge printers with local network fallback" },
          ],
        },
      },
    },
    {
      slug: "konser-simfoni-dan-musik-arena",
      categorySlug: "concert",
      clientSlug: "bank-mandiri",
      clientDisplayName: "Promotor & Mitra Hiburan [Sampel]",
      year: 2025,
      location: "Surabaya",
      mediaKey: "concert",
      serviceSlugs: ["music-concert", "event-production", "design-multimedia"],
      isFeatured: true,
      isVerified: false,
      verificationNote: "Studi kasus sampel untuk verifikasi struktur portofolio. Ganti dokumentasi dengan arsip konser asli Access Indonesia.",
      status: "published",
      sortOrder: 2,
      content: {
        documentationMediaIds: [mediaMap.get("concert")!, mediaMap.get("hero")!, mediaMap.get("production")!],
        id: {
          title: "Konser Musik Arena & Tata Panggung Simfoni",
          subtitle: "Rekayasa panggung konser, tata suara arena, dan pemrograman cahaya timecode.",
          overview:
            "Produksi konser musik skala arena dengan sistem rigging terukur, integrasi layar visual panggung, serta pengelolaan alur masuk penonton secara tertib.",
          challenge:
            "Waktu load-in arena terbatas pada 36 jam sementara jadwal penampil membutuhkan perpindahan tata panggung dan backline yang cepat.",
          approach:
            "Seluruh modul truss dan rak audio dipersiapkan melalui pre-rigging di gudang produksi sehingga pemasangan di venue berjalan paralel per zona.",
          execution:
            "Pengujian beban rigging, penyelarasan akustik FOH, dan pemrograman cue pencahayaan rampung sebelum sesi soundcheck penampil utama.",
          impact: [
            { label: "Status Data", value: "Menunggu verifikasi jumlah penonton aktual di CMS" },
            { label: "Jendela Instalasi", value: "36 Jam Load-In Terjadwal" },
            { label: "Kendali Pertunjukan", value: "FOH Audio + Timecoded Lighting + Live IMAG" },
          ],
          technicalSpecs: [
            { label: "Rigging & Struktur", detail: "Truss aluminium berkapasitas beban tinggi dengan titik gantung terverifikasi" },
            { label: "Tata Cahaya", detail: "Moving beam, wash arsitektural, dan pemrograman timecode" },
            { label: "Daya Listrik", detail: "Distribusi genset terpisah untuk audio, pencahayaan, dan layar LED" },
          ],
        },
        en: {
          title: "Arena Music Concert & Stage Production",
          subtitle: "Arena stage engineering, acoustic line arrays, and timecoded lighting direction.",
          overview:
            "Full-scale arena concert production integrating load-rated overhead rigging, panoramic LED visuals, and structured crowd ingress operations.",
          challenge:
            "Venue load-in was capped at 36 hours while multi-artist billing required rapid stage changeovers and strict soundcheck windows.",
          approach:
            "Truss modules and audio racks were pre-rigged off-site so lighting, audio, and scenic teams could deploy simultaneously across dedicated floor zones.",
          execution:
            "Rigging sign-off, FOH acoustic calibration, and lighting cue programming finished ahead of headliner soundcheck.",
          impact: [
            { label: "Metrics Status", value: "Pending verified attendance figures in CMS" },
            { label: "Build Window", value: "36-Hour Phased Load-In" },
            { label: "Show Control", value: "FOH Sound + Timecoded Lighting + IMAG Switching" },
          ],
          technicalSpecs: [
            { label: "Rigging & Staging", detail: "Load-certified aluminum truss grid and modular rolling risers" },
            { label: "Lighting System", detail: "Beam arrays, architectural washes, and timecode show console" },
            { label: "Power Distribution", detail: "Isolated redundant generators for audio, lighting, and video" },
          ],
        },
      },
    },
    {
      slug: "paviliun-aktivasi-merek-arsitektural",
      categorySlug: "brand-activation",
      clientSlug: "kispray",
      clientDisplayName: "Mitra Merek Nasional [Sampel]",
      year: 2024,
      location: "Jakarta",
      mediaKey: "activation",
      serviceSlugs: ["brand-activation", "design-multimedia", "marketing-communication"],
      isFeatured: true,
      isVerified: false,
      verificationNote: "Studi kasus sampel. Ganti judul proyek, nama merek, dan foto dokumentasi dengan arsip aktivasi merek resmi Access Indonesia.",
      status: "published",
      sortOrder: 3,
      content: {
        documentationMediaIds: [mediaMap.get("activation")!, mediaMap.get("multimedia")!, mediaMap.get("marcomm")!],
        id: {
          title: "Paviliun Aktivasi Merek & Instalasi Ruang",
          subtitle: "Arsitektur ruang pameran yang menggabungkan struktur fisik dan konten visual interaktif.",
          overview:
            "Pembangunan paviliun pameran berkarakter arsitektural untuk peluncuran lini produk baru, lengkap dengan zona demonstrasi langsung dan ruang pertemuan mitra bisnis.",
          challenge:
            "Paviliun harus mudah dilihat di tengah ruang pameran yang padat sekaligus menyediakan ruang diskusi privat yang tenang bagi klien korporasi.",
          approach:
            "Kami merancang komposisi dinding tegas dengan pencahayaan terarah, memisahkan area interaksi publik di sisi depan dan lounge bisnis tertutup di sisi belakang.",
          execution:
            "Fabrikasi modul diselesaikan di workshop sebelum dirakit di lokasi pameran sehingga hasil akhir rapi dalam batas waktu konstruksi pameran.",
          impact: [
            { label: "Status Data", value: "Menunggu verifikasi data kunjungan aktual di CMS" },
            { label: "Format Ruang", value: "Zona Interaksi Publik + Lounge Bisnis Privat" },
            { label: "Cakupan", value: "Desain 3D + Fabrikasi + Operasi Lapangan" },
          ],
          technicalSpecs: [
            { label: "Struktur Paviliun", detail: "Rangka baja modular dengan finishing panel matte bertekstur" },
            { label: "Visual Ruang", detail: "Layar LED terintegrasi rata dinding untuk demonstrasi produk" },
            { label: "Pencahayaan", detail: "Track lighting hangat terarah pada area pamer produk" },
          ],
        },
        en: {
          title: "Architectural Brand Activation Pavilion",
          subtitle: "Exhibition architecture pairing clean structural build with interactive visual zones.",
          overview:
            "Bespoke exhibition pavilion created for a national product launch, combining an open public product trial deck with an acoustic corporate meeting lounge.",
          challenge:
            "The pavilion needed clear visual presence across a crowded convention floor while maintaining a quiet meeting environment for trade partners.",
          approach:
            "We designed monolithic matte architectural planes with recessed warm illumination, separating public engagement lanes from the enclosed partner lounge.",
          execution:
            "Modular steel and timber components were pre-assembled off-site to ensure crisp joinery within tight exhibition hall build hours.",
          impact: [
            { label: "Metrics Status", value: "Pending verified visitor counts in CMS" },
            { label: "Spatial Format", value: "Public Trial Deck + Private B2B Lounge" },
            { label: "Deliverables", value: "3D Spatial Design + Fabrication + Field Operations" },
          ],
          technicalSpecs: [
            { label: "Pavilion Build", detail: "Modular dark steel framing with matte architectural panels" },
            { label: "Integrated Media", detail: "Flush-mounted fine-pitch LED screens for live product demos" },
            { label: "Lighting", detail: "Warm recessed architectural spots focused on display plinths" },
          ],
        },
      },
    },
    {
      slug: "gala-peresmian-dan-multimedia-panoramik",
      categorySlug: "special-event",
      clientSlug: "r20-religion-forum",
      clientDisplayName: "Mitra Acara Khusus [Sampel]",
      year: 2024,
      location: "Surabaya",
      mediaKey: "multimedia",
      serviceSlugs: ["event-production", "design-multimedia", "marketing-communication"],
      isFeatured: false,
      isVerified: false,
      verificationNote: "Studi kasus sampel untuk pengujian filter kategori Special Event. Ganti dengan dokumentasi acara resmi perusahaan.",
      status: "published",
      sortOrder: 4,
      content: {
        documentationMediaIds: [mediaMap.get("multimedia")!, mediaMap.get("hero")!],
        id: {
          title: "Gala Peresmian & Panggung Multimedia Panoramik",
          subtitle: "Tata panggung layar melengkung dan arahan pertunjukan seremonial tingkat eksekutif.",
          overview:
            "Produksi malam gala dan seremoni peresmian perusahaan dengan panggung layar LED melengkung, tata cahaya panggung yang terkendali, serta dukungan kamera langsung.",
          challenge:
            "Menyelaraskan momen simbolis peresmian di atas panggung dengan transisi visual layar lebar, audio orkestra, dan pencahayaan dalam satu hitungan detik.",
          approach:
            "Seluruh cue panggung dikunci melalui timecode dan media server cadangan sehingga momen puncak berjalan mulus tanpa jeda teknis.",
          execution:
            "Koordinasi erat antara show director, tim multimedia, dan panitia klien menghasilkan malam seremoni yang tepat waktu dari pembukaan hingga penutupan.",
          impact: [
            { label: "Status Data", value: "Menunggu verifikasi data acara resmi di CMS" },
            { label: "Format Acara", value: "Malam Gala & Seremoni Peresmian" },
            { label: "Teknis Utama", value: "Layar LED Melengkung + Switching Multi-Kamera" },
          ],
          technicalSpecs: [
            { label: "Layar LED", detail: "Konfigurasi LED melengkung dengan kalibrasi warna seragam" },
            { label: "Playback", detail: "Dual media server sinkronisasi otomatis" },
            { label: "Broadcast", detail: "Switching 4 kamera untuk layar IMAG dan dokumentasi arsip" },
          ],
        },
        en: {
          title: "Executive Gala & Panoramic Multimedia Stage",
          subtitle: "Curved panoramic LED stage direction and precision ceremonial show calling.",
          overview:
            "Executive inauguration gala built around a curved panoramic LED stage, disciplined architectural lighting, and multi-camera IMAG direction.",
          challenge:
            "Synchronizing the live ceremonial reveal with wide-format motion graphics, orchestral audio cues, and lighting shifts to the exact second.",
          approach:
            "All stage cues were locked to show timecode with mirrored backup playback servers to eliminate transition latency during the centerpiece moment.",
          execution:
            "Show directors, multimedia operators, and client leadership rehearsed full cues ahead of guest arrival for punctual execution.",
          impact: [
            { label: "Metrics Status", value: "Pending verified event figures in CMS" },
            { label: "Format", value: "Executive Gala & Ceremonial Launch" },
            { label: "Core Systems", value: "Curved LED Canvas + 4-Camera IMAG Switching" },
          ],
          technicalSpecs: [
            { label: "LED Canvas", detail: "Curved fine-pitch LED wall with unified color calibration" },
            { label: "Playback", detail: "Dual hot-standby media servers with timecode sync" },
            { label: "Camera System", detail: "4-camera live switching for IMAG projection and archive" },
          ],
        },
      },
    },
    {
      slug: "draft-verifikasi-harlah-100-tahun-nu",
      categorySlug: "special-event",
      clientSlug: "draft-client-verification-queue",
      clientDisplayName: "[Perlu Verifikasi Resmi]",
      year: 2026,
      location: "Indonesia",
      mediaKey: "hero",
      serviceSlugs: ["event-production"],
      isFeatured: false,
      isVerified: false,
      verificationNote: "Bagian 28 PRD: Harlah 100 Tahun NU bertahun 2026 wajib diverifikasi tahun pelaksanaan, peran aktual Access Indonesia, dan dokumentasi aslinya sebelum dipublikasikan.",
      status: "draft",
      sortOrder: 5,
      content: {
        documentationMediaIds: [],
        id: {
          title: "[Draf Verifikasi] Harlah 100 Tahun NU",
          subtitle: "Tersimpan sebagai draf internal hingga tahun pelaksanaan dan dokumentasi asli terverifikasi.",
          overview: "Konten draf yang tidak tampil di website publik sampai Reviewer memverifikasi detail acara dan mengunggah foto dokumentasi resmi.",
          challenge: "Menunggu verifikasi data operasional.",
          approach: "Menunggu verifikasi data operasional.",
          execution: "Menunggu verifikasi data operasional.",
          impact: [],
          technicalSpecs: [],
        },
        en: {
          title: "[Verification Draft] Harlah 100 Tahun NU",
          subtitle: "Held in CMS draft state pending official event year and documentation verification.",
          overview: "Internal draft entry hidden from the public website until a Reviewer confirms factual details and authentic event photography.",
          challenge: "Pending verification.",
          approach: "Pending verification.",
          execution: "Pending verification.",
          impact: [],
          technicalSpecs: [],
        },
      },
    },
  ];

  for (const pr of projectSeedList) {
    const existing = await db.select().from(projects).where(eq(projects.slug, pr.slug)).limit(1);
    let projectId = existing[0]?.id;
    if (!projectId) {
      const [inserted] = await db
        .insert(projects)
        .values({
          slug: pr.slug,
          categoryId: catMap.get(pr.categorySlug) ?? null,
          clientId: clientMap.get(pr.clientSlug) ?? null,
          clientDisplayName: pr.clientDisplayName,
          year: pr.year,
          location: pr.location,
          coverMediaId: mediaMap.get(pr.mediaKey) ?? null,
          isFeatured: pr.isFeatured,
          isVerified: pr.isVerified,
          verificationNote: pr.verificationNote,
          status: pr.status,
          sortOrder: pr.sortOrder,
          draftContent: pr.content,
          publishedContent: pr.status === "published" ? pr.content : null,
          hasUnpublishedChanges: pr.status === "draft",
          publishedAt: pr.status === "published" ? new Date() : null,
          createdBy: adminId,
          updatedBy: adminId,
        })
        .returning();
      projectId = inserted.id;

      await db.insert(contentRevisions).values({
        entityType: "project",
        entityId: projectId,
        versionNumber: 1,
        snapshot: { status: pr.status, content: pr.content },
        changeNote: "Initial seeded revision",
        createdBy: adminId,
      });
    }

    for (const sSlug of pr.serviceSlugs) {
      const serviceId = serviceIdMap.get(sSlug);
      if (serviceId) {
        await db
          .insert(projectServices)
          .values({ projectId, serviceId })
          .onConflictDoNothing();
      }
    }
  }

  // 9. Seed Gallery Albums & Items (CMS-managed taxonomy)
  const albumSpecs = [
    { slug: "conference-mice", nameId: "Konferensi & MICE", nameEn: "Conference & MICE", sortOrder: 1 },
    { slug: "live-concert", nameId: "Konser & Panggung", nameEn: "Concert & Staging", sortOrder: 2 },
    { slug: "production-foh", nameId: "Teknis & FOH", nameEn: "Technical & FOH", sortOrder: 3 },
    { slug: "brand-spaces", nameId: "Ruang Aktivasi Merek", nameEn: "Brand Spaces", sortOrder: 4 },
  ];
  const albumMap = new Map<string, string>();
  for (const alb of albumSpecs) {
    const existing = await db
      .select()
      .from(galleryAlbums)
      .where(eq(galleryAlbums.slug, alb.slug))
      .limit(1);
    if (existing[0]) {
      albumMap.set(alb.slug, existing[0].id);
    } else {
      const [inserted] = await db.insert(galleryAlbums).values(alb).returning();
      albumMap.set(alb.slug, inserted.id);
    }
  }

  const existingGalleryItems = await db.select().from(galleryItems).limit(1);
  if (existingGalleryItems.length === 0) {
    const gItems = [
      {
        albumSlug: "live-concert",
        mediaKey: "hero",
        titleId: "Tata Cahaya & Panggung Arena Utama",
        titleEn: "Main Arena Architectural Lighting & Stage",
        captionId: "Visual pengembangan sementara: perspektif panggung utama dan tata cahaya linier.",
        captionEn: "Development placeholder: main stage perspective and architectural lighting beams.",
        location: "Jakarta",
        year: 2025,
        sortOrder: 1,
      },
      {
        albumSlug: "conference-mice",
        mediaKey: "mice",
        titleId: "Aula Pleno Konferensi Eksekutif",
        titleEn: "Executive Summit Plenary Hall",
        captionId: "Visual pengembangan sementara: tata duduk delegasi dan layar presentasi lebar.",
        captionEn: "Development placeholder: delegate seating tiers and panoramic keynote stage.",
        location: "Jakarta",
        year: 2025,
        sortOrder: 2,
      },
      {
        albumSlug: "live-concert",
        mediaKey: "concert",
        titleId: "Perspektif FOH Konser Musik Arena",
        titleEn: "Arena Concert Front-of-House Perspective",
        captionId: "Visual pengembangan sementara: rigging atap dan sorot lampu pertunjukan langsung.",
        captionEn: "Development placeholder: overhead truss array and live arena lighting plot.",
        location: "Surabaya",
        year: 2025,
        sortOrder: 3,
      },
      {
        albumSlug: "production-foh",
        mediaKey: "production",
        titleId: "Konsol Kendali Audio & Pencahayaan FOH",
        titleEn: "FOH Audio & Lighting Control Desk",
        captionId: "Visual pengembangan sementara: kendali cue langsung dari posisi front-of-house.",
        captionEn: "Development placeholder: live cue operation from front-of-house console.",
        location: "Surabaya",
        year: 2025,
        sortOrder: 4,
      },
      {
        albumSlug: "brand-spaces",
        mediaKey: "activation",
        titleId: "Paviliun Aktivasi Merek Modular",
        titleEn: "Modular Architectural Brand Pavilion",
        captionId: "Visual pengembangan sementara: ruang pameran dan area demonstrasi produk.",
        captionEn: "Development placeholder: architectural exhibition structure and visitor flow.",
        location: "Jakarta",
        year: 2024,
        sortOrder: 5,
      },
      {
        albumSlug: "brand-spaces",
        mediaKey: "multimedia",
        titleId: "Layar LED Panoramik Melengkung",
        titleEn: "Curved Panoramic LED Canvas",
        captionId: "Visual pengembangan sementara: komposisi visual spasial pada layar panggung.",
        captionEn: "Development placeholder: spatial architectural graphics across a curved LED wall.",
        location: "Surabaya",
        year: 2024,
        sortOrder: 6,
      },
      {
        albumSlug: "conference-mice",
        mediaKey: "registration",
        titleId: "Area Registrasi & Akreditasi Delegasi",
        titleEn: "Executive Delegate Registration Foyer",
        captionId: "Visual pengembangan sementara: meja check-in digital untuk tamu forum.",
        captionEn: "Development placeholder: digital check-in counters for summit delegates.",
        location: "Jakarta",
        year: 2025,
        sortOrder: 7,
      },
      {
        albumSlug: "production-foh",
        mediaKey: "team",
        titleId: "Gladi Teknis Tim Produksi Lapangan",
        titleEn: "Field Production Crew Technical Rehearsal",
        captionId: "Visual pengembangan sementara: koordinasi show caller dan teknisi sebelum pembukaan.",
        captionEn: "Development placeholder: show caller and production engineers during rehearsal.",
        location: "Surabaya",
        year: 2025,
        sortOrder: 8,
      },
      {
        albumSlug: "brand-spaces",
        mediaKey: "marcomm",
        titleId: "Perencanaan Denah Panggung & Visual",
        titleEn: "Stage Floorplan & Visual Direction Desk",
        captionId: "Visual pengembangan sementara: gambar teknis panggung dan sistem identitas acara.",
        captionEn: "Development placeholder: stage plots, lighting sketches, and event identity swatches.",
        location: "Surabaya",
        year: 2025,
        sortOrder: 9,
      },
    ];

    for (const gi of gItems) {
      await db.insert(galleryItems).values({
        albumId: albumMap.get(gi.albumSlug)!,
        mediaId: mediaMap.get(gi.mediaKey)!,
        titleId: gi.titleId,
        titleEn: gi.titleEn,
        captionId: gi.captionId,
        captionEn: gi.captionEn,
        location: gi.location,
        year: gi.year,
        sortOrder: gi.sortOrder,
        status: "published",
      });
    }
  }

  // 10. Generate Real Binary Company Profile PDF & Seed Document Record
  const pdfInfo = await generateCompanyProfilePdf();
  const existingDoc = await db
    .select()
    .from(documents)
    .where(eq(documents.slug, "company-profile-v1-0"))
    .limit(1);
  if (!existingDoc[0]) {
    await db.insert(documents).values({
      slug: "company-profile-v1-0",
      titleId: "Company Profile Access Indonesia",
      titleEn: "Access Indonesia Company Profile",
      descriptionId:
        "Dokumen PDF resmi edisi draf verifikasi berisi profil kapabilitas, tujuh layanan inti, dan kantor operasional Access Indonesia.",
      descriptionEn:
        "Official verification-draft PDF summarizing Access Indonesia's seven core services and operational hubs.",
      version: "1.0",
      language: "bilingual",
      fileUrl: pdfInfo.fileUrl,
      fileName: pdfInfo.fileName,
      fileSizeBytes: pdfInfo.fileSizeBytes,
      mimeType: "application/pdf",
      pageCount: pdfInfo.pageCount,
      isActive: true,
      downloadCount: 0,
      uploadedBy: adminId,
    });
  } else {
    await db
      .update(documents)
      .set({ fileSizeBytes: pdfInfo.fileSizeBytes, pageCount: pdfInfo.pageCount })
      .where(eq(documents.id, existingDoc[0].id));
  }

  // 11. Seed Operational Offices (Surabaya & Jakarta, transparently marking contact verification status)
  const existingOffices = await db.select().from(offices).limit(1);
  if (existingOffices.length === 0) {
    await db.insert(offices).values([
      {
        city: "Surabaya",
        labelId: "Kantor Pusat Surabaya",
        labelEn: "Surabaya Headquarters",
        address: "Surabaya, Jawa Timur, Indonesia (Alamat jalan lengkap diverifikasi melalui CMS)",
        phone: "Verifikasi nomor telepon resmi di Pengaturan CMS",
        email: "info@access-indonesia.example",
        whatsapp: "6281100000000",
        mapsUrl: "https://maps.google.com/?q=Surabaya,Indonesia",
        isPrimary: true,
        isVerified: false,
        sortOrder: 1,
      },
      {
        city: "Jakarta",
        labelId: "Kantor Perwakilan Jakarta",
        labelEn: "Jakarta Representative Office",
        address: "DKI Jakarta, Indonesia (Alamat jalan lengkap diverifikasi melalui CMS)",
        phone: "Verifikasi nomor telepon resmi di Pengaturan CMS",
        email: "jakarta@access-indonesia.example",
        whatsapp: "6281100000000",
        mapsUrl: "https://maps.google.com/?q=Jakarta,Indonesia",
        isPrimary: false,
        isVerified: false,
        sortOrder: 2,
      },
    ]);
  }

  // 12. Seed Navigation Items
  const existingNav = await db.select().from(navigationItems).limit(1);
  if (existingNav.length === 0) {
    await db.insert(navigationItems).values([
      { location: "header", labelId: "Tentang", labelEn: "About", href: "/about", sortOrder: 1, isVisible: true },
      { location: "header", labelId: "Layanan", labelEn: "Services", href: "/services", sortOrder: 2, isVisible: true },
      { location: "header", labelId: "Portofolio", labelEn: "Works", href: "/works", sortOrder: 3, isVisible: true },
      { location: "header", labelId: "Klien", labelEn: "Clients", href: "/clients", sortOrder: 4, isVisible: true },
      { location: "header", labelId: "Galeri", labelEn: "Gallery", href: "/gallery", sortOrder: 5, isVisible: true },
      { location: "header", labelId: "Company Profile", labelEn: "Profile", href: "/company-profile", sortOrder: 6, isVisible: true },
    ]);
  }

  // 13. Seed Site Settings
  const defaultSettings: { key: string; value: Record<string, unknown> }[] = [
    {
      key: "brand",
      value: {
        companyName: "Access Indonesia",
        wordmark: "ACCESS INDONESIA",
        logoFullColorUrl: "/brand/logo-fc.png",
        logoWhiteUrl: "/brand/logo-wh.png",
        primaryNavy: "#003A74",
        officialRed: "#EC1C24",
        taglineId: "Event, Creative & Digital Solutions",
        taglineEn: "Event, Creative & Digital Solutions",
        accentColorNote: "Official Access Indonesia Color Guideline (#003A74 Navy, #EC1C24 Red, #FFFFFF White).",
        whatsappNumber: "6281100000000",
        contactEmail: "info@access-indonesia.example",
      },
    },
    {
      key: "social",
      value: {
        instagram: "https://instagram.com",
        linkedin: "https://linkedin.com",
        youtube: "https://youtube.com",
      },
    },
  ];
  for (const s of defaultSettings) {
    await db
      .insert(siteSettings)
      .values({ key: s.key, value: s.value, updatedBy: adminId })
      .onConflictDoNothing();
  }

  // 14. Seed SEO Metadata
  const seoSeeds = [
    {
      routeKey: "home",
      titleId: "Access Indonesia | Event Production, MICE & Solusi Kreatif Nasional",
      titleEn: "Access Indonesia | National Event Production, MICE & Creative Solutions",
      descriptionId:
        "Mitra produksi event nasional, MICE, konser musik, aktivasi merek, multimedia, dan registrasi digital untuk pemerintahan dan korporasi.",
      descriptionEn:
        "National event production, MICE, live concerts, brand activation, multimedia design, and digital registration systems for government and enterprise clients.",
      ogImageUrl: "/media/dev/hero-stage.jpg",
    },
    {
      routeKey: "about",
      titleId: "Tentang Access Indonesia | Pengalaman & Kapabilitas Produksi",
      titleEn: "About Access Indonesia | Experience & Production Capabilities",
      descriptionId:
        "Profil perusahaan, pilar People, Ideas, Technology, serta kantor operasional Surabaya dan Jakarta.",
      descriptionEn:
        "Company overview, People, Ideas, Technology pillars, and operational hubs in Surabaya and Jakarta.",
      ogImageUrl: "/media/dev/about-team.jpg",
    },
    {
      routeKey: "services",
      titleId: "Layanan | MICE, Konser Musik, Produksi Event & Solusi Digital",
      titleEn: "Services | MICE, Music Concerts, Event Production & Digital Systems",
      descriptionId: "Tujuh layanan inti Access Indonesia untuk penyelenggaraan acara berskala besar.",
      descriptionEn: "Seven integrated practice areas for large-scale corporate, institutional, and live events.",
      ogImageUrl: "/media/dev/service-production.jpg",
    },
    {
      routeKey: "works",
      titleId: "Portofolio & Studi Kasus | Access Indonesia",
      titleEn: "Our Works & Case Studies | Access Indonesia",
      descriptionId: "Eksplorasi struktur studi kasus, spesifikasi teknis, dan eksekusi produksi Access Indonesia.",
      descriptionEn: "Explore project case studies, technical specifications, and production execution by Access Indonesia.",
      ogImageUrl: "/media/dev/service-mice.jpg",
    },
    {
      routeKey: "contact",
      titleId: "Kontak & Permohonan Proposal (RFP) | Access Indonesia",
      titleEn: "Contact & Proposal Request (RFP) | Access Indonesia",
      descriptionId: "Ajukan brief acara dan permohonan proposal resmi kepada tim produksi Access Indonesia.",
      descriptionEn: "Submit your event brief and formal proposal request to the Access Indonesia production team.",
      ogImageUrl: "/media/dev/hero-stage.jpg",
    },
  ];
  for (const seo of seoSeeds) {
    await db
      .insert(seoMetadata)
      .values({ ...seo, updatedBy: adminId })
      .onConflictDoNothing();
  }

  // 15. Seed 1 Sample Redirect
  await db
    .insert(redirects)
    .values({
      fromPath: "/portfolio",
      toPath: "/id/works",
      statusCode: 301,
      isActive: true,
      createdBy: adminId,
    })
    .onConflictDoNothing();

  // 16. Seed Sample Inquiries for CMS Pipeline Testing (clearly labeled as sample seed records)
  const existingInquiries = await db.select().from(inquiries).limit(1);
  if (existingInquiries.length === 0) {
    const [inq1] = await db
      .insert(inquiries)
      .values({
        referenceCode: "ACC-2026-0001",
        fullName: "[Sampel] Koordinasi Panitia Forum",
        company: "[Sampel] Forum Infrastruktur Nasional",
        email: "rfp-sample-1@example.invalid",
        whatsapp: "+62 812 0000 0001",
        serviceSlug: "mice",
        eventType: "Konferensi Nasional & Pameran",
        estimatedDate: "Q3 2026",
        estimatedAttendees: "800 - 1.200 peserta",
        location: "Jakarta",
        budgetRange: "Diskusi bersama tim procurement",
        projectBrief:
          "Sampel permohonan proposal untuk demonstrasi alur kerja pipeline CRM di CMS Access Indonesia.",
        privacyConsent: true,
        status: "new",
        assignedTo: salesId,
        sourceLocale: "id",
      })
      .returning();

    await db.insert(inquiryActivities).values({
      inquiryId: inq1.id,
      actorId: adminId,
      actionType: "created",
      note: "Sample seed inquiry created for CRM pipeline verification.",
      toStatus: "new",
    });

    const [inq2] = await db
      .insert(inquiries)
      .values({
        referenceCode: "ACC-2026-0002",
        fullName: "[Sample] Brand Activation Lead",
        company: "[Sample] Nusantara Consumer Group",
        email: "rfp-sample-2@example.invalid",
        whatsapp: "+62 812 0000 0002",
        serviceSlug: "brand-activation",
        eventType: "Product Launch & Pavilion",
        estimatedDate: "Q4 2026",
        estimatedAttendees: "500 guests",
        location: "Surabaya",
        budgetRange: "To be discussed",
        projectBrief:
          "Sample bilingual RFP brief demonstrating the In Review stage and account manager assignment.",
        privacyConsent: true,
        status: "in_review",
        assignedTo: salesId,
        sourceLocale: "en",
      })
      .returning();

    await db.insert(inquiryActivities).values({
      inquiryId: inq2.id,
      actorId: salesId,
      actionType: "status_changed",
      note: "Assigned to Sales Lead for initial feasibility check.",
      fromStatus: "new",
      toStatus: "in_review",
    });
  }

  // 17. Initial Audit Log Entry
  const existingLogs = await db.select().from(auditLogs).limit(1);
  if (existingLogs.length === 0) {
    await db.insert(auditLogs).values({
      actorId: adminId,
      actorEmail: "admin@access-indonesia.local",
      action: "system.seed",
      entityType: "database",
      entityId: "initial",
      details: { message: "Initial Access Indonesia CMS schema and draft content seeded." },
    });
  }
}

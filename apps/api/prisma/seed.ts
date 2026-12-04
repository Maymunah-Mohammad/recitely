import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Recitly database...');

  const passwordHash = await bcrypt.hash('password123', 10);

  // Demo Students
  const studentSarah = await prisma.user.upsert({
    where: { email: 'student@recitly.app' },
    update: {},
    create: {
      name: 'سارة العتيبي',
      email: 'student@recitly.app',
      passwordHash,
      role: 'STUDENT',
      gender: 'FEMALE',
      preferredLocale: 'ar',
    },
  });

  const studentAhmed = await prisma.user.upsert({
    where: { email: 'ahmed@recitly.app' },
    update: {},
    create: {
      name: 'أحمد السبيعي',
      email: 'ahmed@recitly.app',
      passwordHash,
      role: 'STUDENT',
      gender: 'MALE',
      preferredLocale: 'ar',
    },
  });

  const teachersData = [
    {
      name: 'الشيخ عبد الرحمن المنصور',
      email: 'teacher@recitly.app',
      gender: 'MALE',
      preferredLocale: 'ar',
      profile: {
        headlineAr: 'مقرئ مجاز بالقراءات السبع ومعلم تجويد وتسميع',
        headlineEn: 'Certified Qari with Ijazah in 7 Qiraat & Tajweed Specialist',
        bioAr:
          'حاصل على إجازة متصلة السند في رواية حفص عن عاصم وشعبة، خبرة ١٢ عاماً في تحفيظ القرآن الكريم وتصحيح التلاوة للناطقين بالعربية والإنجليزية.',
        bioEn:
          'Certified with connected Ijazah in Hafs & Shubah. 12+ years helping students master Hifz, Makharij, and fluent recitation in Arabic and English.',
        country: 'السعودية',
        yearsExperience: 12,
        hasIjazah: true,
        ijazahDetails: 'إجازة متصلة السند برواية حفص وشعبة عن عاصم من المدينة المنورة',
        riwayat: ['HAFS', 'SHUBAH'],
        specialties: ['HIFZ_TASMEE', 'TILAWAH_CORRECTION', 'TAJWEED', 'IJAZAH'],
        spokenLanguages: ['ar', 'en'],
        isOnline: true,
        ratingAvg: 4.96,
        reviewCount: 48,
        totalSessions: 420,
      },
      slots: [
        { dayOfWeek: 0, startTime: '16:00', endTime: '22:00' },
        { dayOfWeek: 1, startTime: '18:00', endTime: '22:00' },
        { dayOfWeek: 2, startTime: '16:00', endTime: '21:00' },
        { dayOfWeek: 4, startTime: '15:00', endTime: '21:00' },
        { dayOfWeek: 6, startTime: '10:00', endTime: '15:00' },
      ],
    },
    {
      name: 'الأستاذة فاطمة الزهراني',
      email: 'fatima@recitly.app',
      gender: 'FEMALE',
      preferredLocale: 'ar',
      profile: {
        headlineAr: 'معلمة قرآن مجازة للنساء والأطفال — تصحيح تلاوة وحفظ',
        headlineEn: 'Certified Female Quran Teacher for Sisters & Kids (Hafs)',
        bioAr:
          'مجازة في رواية حفص عن عاصم، متخصصة في برامج المراجعة المكثفة للأخوات وتصحيح مخارج الحروف والصفات بأسلوب هادئ ومشجع.',
        bioEn:
          'Ijazah-certified teacher dedicated to sisters and children. Focuses on gentle Tilawah correction, Makharij, and structured Hifz revision plans.',
        country: 'السعودية',
        yearsExperience: 9,
        hasIjazah: true,
        ijazahDetails: 'إجازة برواية حفص عن عاصم من طريق الشاطبية',
        riwayat: ['HAFS'],
        specialties: ['TILAWAH_CORRECTION', 'HIFZ_TASMEE', 'TAJWEED', 'KIDS'],
        spokenLanguages: ['ar', 'en'],
        isOnline: true,
        ratingAvg: 4.98,
        reviewCount: 62,
        totalSessions: 530,
      },
      slots: [
        { dayOfWeek: 0, startTime: '14:00', endTime: '20:00' },
        { dayOfWeek: 2, startTime: '14:00', endTime: '20:00' },
        { dayOfWeek: 3, startTime: '17:00', endTime: '22:00' },
        { dayOfWeek: 5, startTime: '15:00', endTime: '19:00' },
      ],
    },
    {
      name: 'الشيخ يوسف الإدريسي',
      email: 'youssef@recitly.app',
      gender: 'MALE',
      preferredLocale: 'ar',
      profile: {
        headlineAr: 'متخصص في روايتي ورش وقالون عن نافع وحفص',
        headlineEn: 'Warsh, Qalun & Hafs Recitation Specialist (AR / FR / EN)',
        bioAr:
          'مقرئ مغربي مجاز في رواية ورش عن نافع من طريق الأزرق وقالون وحفص، أُدرّس باللغات العربية والفرنسية والإنجليزية.',
        bioEn:
          'Moroccan Qari certified in Warsh, Qalun, and Hafs. Experienced with Arabic, French, and English-speaking students worldwide.',
        country: 'المغرب',
        yearsExperience: 10,
        hasIjazah: true,
        ijazahDetails: 'إجازة في رواية ورش من طريق الأزرق ورواية قالون عن نافع',
        riwayat: ['WARSH', 'QALUN', 'HAFS'],
        specialties: ['IJAZAH', 'TAJWEED', 'HIFZ_TASMEE'],
        spokenLanguages: ['ar', 'fr', 'en'],
        isOnline: true,
        ratingAvg: 4.92,
        reviewCount: 35,
        totalSessions: 290,
      },
      slots: [
        { dayOfWeek: 1, startTime: '15:00', endTime: '21:00' },
        { dayOfWeek: 3, startTime: '15:00', endTime: '21:00' },
        { dayOfWeek: 6, startTime: '12:00', endTime: '18:00' },
      ],
    },
    {
      name: 'الأستاذة مريم البصري',
      email: 'maryam@recitly.app',
      gender: 'FEMALE',
      preferredLocale: 'en',
      profile: {
        headlineAr: 'معلمة تلاوة وتجويد للناطقين بالإنجليزية والمبتدئات',
        headlineEn: 'Bilingual Quran & Noorani Qaida Tutor for Beginners & Sisters',
        bioAr:
          'متخصصة في تأسيس المبتدئات والقاعدة النورانية وشرح أحكام التجويد باللغتين الإنجليزية والعربية بخطوات مبسطة.',
        bioEn:
          'Specializes in teaching non-Arabic speakers, Noorani Qaida, and practical Tajweed rules with clear English explanations.',
        country: 'مصر',
        yearsExperience: 7,
        hasIjazah: true,
        ijazahDetails: 'إجازة برواية حفص عن عاصم — الأزهر الشريف',
        riwayat: ['HAFS'],
        specialties: ['BEGINNERS', 'TAJWEED', 'TILAWAH_CORRECTION', 'KIDS'],
        spokenLanguages: ['ar', 'en'],
        isOnline: false,
        ratingAvg: 4.95,
        reviewCount: 41,
        totalSessions: 315,
      },
      slots: [
        { dayOfWeek: 0, startTime: '13:00', endTime: '19:00' },
        { dayOfWeek: 1, startTime: '13:00', endTime: '19:00' },
        { dayOfWeek: 4, startTime: '16:00', endTime: '21:00' },
      ],
    },
    {
      name: 'الشيخ طارق الشامي',
      email: 'tariq@recitly.app',
      gender: 'MALE',
      preferredLocale: 'ar',
      profile: {
        headlineAr: 'تحفيظ مكثف ومراجعة الأجزاء للبالغين والناشئة',
        headlineEn: 'Structured Hifz & Daily Juz Revision Coach',
        bioAr:
          'أساعد الطلاب على الالتزام بورد حفظ يومي ثابت ومراجعة الأجزاء السابقة بأساليب تربوية عملية وتقارير متابعة أسبوعية.',
        bioEn:
          'Helps adults and youth build a sustainable daily Hifz habit with structured Juz revision and weekly progress tracking.',
        country: 'الأردن',
        yearsExperience: 6,
        hasIjazah: false,
        ijazahDetails: null,
        riwayat: ['HAFS'],
        specialties: ['HIFZ_TASMEE', 'TILAWAH_CORRECTION', 'KIDS'],
        spokenLanguages: ['ar', 'en', 'tr'],
        isOnline: false,
        ratingAvg: 4.88,
        reviewCount: 24,
        totalSessions: 185,
      },
      slots: [
        { dayOfWeek: 2, startTime: '18:00', endTime: '23:00' },
        { dayOfWeek: 4, startTime: '18:00', endTime: '23:00' },
        { dayOfWeek: 5, startTime: '16:00', endTime: '21:00' },
      ],
    },
    {
      name: 'الأستاذة خديجة الأنصاري',
      email: 'khadija@recitly.app',
      gender: 'FEMALE',
      preferredLocale: 'en',
      profile: {
        headlineAr: 'معلمة إقراء وتجويد متقن — العربية والإنجليزية والأردية',
        headlineEn: 'Ijazah Teacher in Hafs & Shubah (Arabic, English, Urdu)',
        bioAr:
          'معلمة مجازة متخصصة في ضبط أحكام المدود والغنة والوقف والابتداء وتدريب الطالبات على الإتقان التام في التلاوة.',
        bioEn:
          'Focused on perfecting Madd, Ghunnah, Waqf, and fluent memorization. Comfortable teaching in Arabic, English, and Urdu.',
        country: 'باكستان / الإمارات',
        yearsExperience: 11,
        hasIjazah: true,
        ijazahDetails: 'إجازة في رواية حفص عن عاصم مع سند عالٍ',
        riwayat: ['HAFS', 'SHUBAH'],
        specialties: ['IJAZAH', 'TAJWEED', 'HIFZ_TASMEE'],
        spokenLanguages: ['ar', 'en', 'ur'],
        isOnline: true,
        ratingAvg: 4.94,
        reviewCount: 29,
        totalSessions: 260,
      },
      slots: [
        { dayOfWeek: 0, startTime: '15:00', endTime: '21:00' },
        { dayOfWeek: 3, startTime: '15:00', endTime: '21:00' },
        { dayOfWeek: 6, startTime: '14:00', endTime: '20:00' },
      ],
    },
  ];

  const createdTeachers: Record<string, string> = {};

  for (const t of teachersData) {
    const user = await prisma.user.upsert({
      where: { email: t.email },
      update: {},
      create: {
        name: t.name,
        email: t.email,
        passwordHash,
        role: 'TEACHER',
        gender: t.gender,
        preferredLocale: t.preferredLocale,
        teacherProfile: {
          create: {
            headlineAr: t.profile.headlineAr,
            headlineEn: t.profile.headlineEn,
            bioAr: t.profile.bioAr,
            bioEn: t.profile.bioEn,
            country: t.profile.country,
            yearsExperience: t.profile.yearsExperience,
            hasIjazah: t.profile.hasIjazah,
            ijazahDetails: t.profile.ijazahDetails,
            riwayatJson: JSON.stringify(t.profile.riwayat),
            specialtiesJson: JSON.stringify(t.profile.specialties),
            spokenLanguagesJson: JSON.stringify(t.profile.spokenLanguages),
            isOnline: t.profile.isOnline,
            isVerified: true,
            ratingAvg: t.profile.ratingAvg,
            reviewCount: t.profile.reviewCount,
            totalSessions: t.profile.totalSessions,
            availabilitySlots: {
              create: t.slots.map((s) => ({
                dayOfWeek: s.dayOfWeek,
                startTime: s.startTime,
                endTime: s.endTime,
                timezone: 'Asia/Riyadh',
              })),
            },
          },
        },
      },
    });
    createdTeachers[t.email] = user.id;
  }

  // Seed sample sessions if none exist yet
  const existingSessions = await prisma.session.count();
  if (existingSessions === 0) {
    const fatimaId = createdTeachers['fatima@recitly.app'];
    const abdulrahmanId = createdTeachers['teacher@recitly.app'];

    const pastSession = await prisma.session.create({
      data: {
        type: 'INSTANT',
        mode: 'AUDIO',
        status: 'COMPLETED',
        studentId: studentSarah.id,
        teacherId: fatimaId,
        startedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
        endedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2 + 1000 * 60 * 25),
        durationMinutes: 25,
        surahNumber: 93,
        ayahFrom: 1,
        ayahTo: 11,
        studentGoal: 'تسميع سورة الضحى مع مراجعة أحكام المد والغنة',
        teacherSummary:
          'تلاوة ممتازة وحفظ متقن ما شاء الله. تم التركيز على إتمام حركات الإمالة والمد الطبيعي في أواخر الآيات.',
        nextHomework: 'مراجعة سورة الشرح والتين للجلسة القادمة',
        notes: {
          create: [
            {
              authorId: fatimaId,
              surahNumber: 93,
              ayahNumber: 6,
              category: 'TAJWEED',
              text: 'إخفاء حقيقي في (يَتِيمًا فَآوَىٰ) بمقدار حركتين مع مراعاة ترقيق الغنة.',
            },
            {
              authorId: fatimaId,
              surahNumber: 93,
              ayahNumber: 7,
              category: 'TAJWEED',
              text: 'مد لازم كلمي مثقل في (ضَالًّا) بمقدار ٦ حركات ثم إخفاء عند الفاء.',
            },
            {
              authorId: fatimaId,
              surahNumber: 93,
              ayahNumber: 9,
              category: 'GENERAL',
              text: 'أداء رائع ومخارج واضحة، استمري على هذا الإتقان.',
            },
          ],
        },
        review: {
          create: {
            studentId: studentSarah.id,
            teacherId: fatimaId,
            rating: 5,
            comment: 'أسلوب الأستاذة فاطمة رائع وهادئ جداً، استفدت كثيراً من ملاحظات التجويد.',
          },
        },
      },
    });

    await prisma.session.create({
      data: {
        type: 'SCHEDULED',
        mode: 'AUDIO',
        status: 'SCHEDULED',
        studentId: studentSarah.id,
        teacherId: fatimaId,
        scheduledAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
        durationMinutes: 30,
        surahNumber: 94,
        ayahFrom: 1,
        studentGoal: 'تسميع سورة الشرح وسورة التين',
      },
    });

    await prisma.session.create({
      data: {
        type: 'SCHEDULED',
        mode: 'VIDEO',
        status: 'SCHEDULED',
        studentId: studentAhmed.id,
        teacherId: abdulrahmanId,
        scheduledAt: new Date(Date.now() + 1000 * 60 * 60 * 5),
        durationMinutes: 20,
        surahNumber: 1,
        ayahFrom: 1,
        studentGoal: 'تصحيح تلاوة سورة الفاتحة وضبط مخارج الحروف',
      },
    });

    console.log('Seeded sample sessions:', pastSession.id);
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const adminHash = await bcrypt.hash(adminPassword, 10);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        role: 'ADMIN',
        passwordHash: adminHash,
        spokenLanguagesJson: JSON.stringify(['ar', 'en']),
      },
      create: {
        name: 'مدير المنصة',
        email: adminEmail,
        passwordHash: adminHash,
        role: 'ADMIN',
        gender: 'FEMALE',
        preferredLocale: 'ar',
        spokenLanguagesJson: JSON.stringify(['ar', 'en']),
      },
    });
    console.log('Seeded Admin account:', adminEmail);
  }

  console.log('Seed completed successfully.');
  console.log('Demo Student: student@recitly.app / password123');
  console.log('Demo Teacher: teacher@recitly.app / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

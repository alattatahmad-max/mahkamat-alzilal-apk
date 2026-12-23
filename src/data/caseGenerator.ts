import {
  CaseDifficultyLabel,
  CrimeSceneHotspot,
  EvidenceItem,
  InterrogationQuestion,
  LegalCase,
  Suspect,
  TimelineEvent,
  Witness,
} from '../types/game';
import { COURT_IMAGES } from './cases';

const MALE_NAMES = [
  'رامي الخوري',
  'وليد الحسن',
  'زياد منصور',
  'باسل عبد الله',
  'طلال الصباغ',
  'مازن الدروبي',
  'سامر العوض',
  'عماد زهران',
  'نضال العبادي',
  'رائد الجبوري',
  'هشام التل',
  'قيس البرغوثي',
  'شادي القاسم',
  'فراس الشامي',
  'أيمن النابلسي',
  'أنس العلي',
  'مروان حداد',
  'تامر السعيد',
  'بشار الرمحي',
  'عدنان الحلبي',
];

const FEMALE_NAMES = [
  'ليلى العيسى',
  'دينا الكيلاني',
  'رنا الصالح',
  'مها الزعبي',
  'سلمى نصر',
  'هديل الخطيب',
  'يارا عابدين',
  'علا التميمي',
  'سيرين حمود',
  'تغريد الشهابي',
  'ندى المبيض',
  'لينا السعدي',
];

const DIVISIONS = [
  'المحكمة الجزئية — الدائرة الرابعة',
  'محكمة الجنايات الصغرى — الدائرة الأولى',
  'محكمة الجنايات — الدائرة الثانية',
  'محكمة الاستئناف — الدائرة الخاصة',
  'المحكمة العليا — هيئة التحقيق الكبرى',
];

const MONTHS_AR = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];

const HOTSPOT_COORDS = [
  { x: 24, y: 34 },
  { x: 74, y: 28 },
  { x: 52, y: 62 },
  { x: 22, y: 70 },
  { x: 78, y: 68 },
  { x: 48, y: 26 },
];

type ArchetypeId =
  | 'framed_theft'
  | 'forged_document'
  | 'sabotage_loss'
  | 'poison_attempt'
  | 'locked_room';

function pick<T>(arr: T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

function pickUnique<T>(arr: T[], count: number, rand: () => number): T[] {
  const pool = [...arr];
  const result: T[] = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(rand() * pool.length);
    result.push(pool.splice(idx, 1)[0]);
  }
  return result;
}

/** Fast deterministic PRNG (Mulberry32) */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getDifficultyProfile(level: number): {
  difficultyScore: 1 | 2 | 3 | 4 | 5;
  difficultyLabel: CaseDifficultyLabel;
  wrongfulConvictionPenalty: number;
  wrongfulAcquittalPenalty: number;
  reputationGainOnCorrect: number;
  baseXpReward: number;
  suspectCount: number;
  maxMistakes: number;
} {
  if (level <= 1) {
    return {
      difficultyScore: 2,
      difficultyLabel: 'مبتدئ متقدم',
      wrongfulConvictionPenalty: 30,
      wrongfulAcquittalPenalty: 22,
      reputationGainOnCorrect: 4,
      baseXpReward: 110,
      suspectCount: 2,
      maxMistakes: 2,
    };
  }
  if (level === 2) {
    return {
      difficultyScore: 3,
      difficultyLabel: 'متوسط',
      wrongfulConvictionPenalty: 34,
      wrongfulAcquittalPenalty: 26,
      reputationGainOnCorrect: 5,
      baseXpReward: 155,
      suspectCount: 3,
      maxMistakes: 2,
    };
  }
  if (level === 3) {
    return {
      difficultyScore: 3,
      difficultyLabel: 'متوسط',
      wrongfulConvictionPenalty: 38,
      wrongfulAcquittalPenalty: 29,
      reputationGainOnCorrect: 6,
      baseXpReward: 200,
      suspectCount: 3,
      maxMistakes: 1,
    };
  }
  if (level === 4) {
    return {
      difficultyScore: 4,
      difficultyLabel: 'متقدم',
      wrongfulConvictionPenalty: 42,
      wrongfulAcquittalPenalty: 32,
      reputationGainOnCorrect: 7,
      baseXpReward: 255,
      suspectCount: 3,
      maxMistakes: 1,
    };
  }
  if (level === 5) {
    return {
      difficultyScore: 5,
      difficultyLabel: 'خبير',
      wrongfulConvictionPenalty: 46,
      wrongfulAcquittalPenalty: 36,
      reputationGainOnCorrect: 8,
      baseXpReward: 315,
      suspectCount: 3,
      maxMistakes: 1,
    };
  }
  // Level 6+ infinite scaling of stakes & XP!
  const extraLevels = Math.min(8, level - 6);
  return {
    difficultyScore: 5,
    difficultyLabel: 'قاضي القضاة',
    wrongfulConvictionPenalty: Math.min(56, 48 + extraLevels * 2),
    wrongfulAcquittalPenalty: Math.min(44, 38 + extraLevels),
    reputationGainOnCorrect: Math.min(12, 9 + Math.floor(extraLevels / 3)),
    baseXpReward: 380 + extraLevels * 35,
    suspectCount: 3,
    maxMistakes: 1,
  };
}

/**
 * Generates a completely unique, logically consistent, solvable Arabic courtroom case
 * tailored to the player's current Judge Level. Unlimited sequence count.
 */
export function generateProceduralCase(
  sequenceNumber: number,
  playerLevel: number,
): LegalCase {
  const seed = (sequenceNumber * 7919 + playerLevel * 104729 + Date.now() % 100000) >>> 0;
  const rand = createRng(seed);
  const diff = getDifficultyProfile(playerLevel);

  const caseNumber = `${200 + sequenceNumber}/ج`;
  const caseId = `gen-case-${sequenceNumber}-${seed.toString(36).slice(0, 5)}`;

  const day = 1 + Math.floor(rand() * 27);
  const month = pick(MONTHS_AR, rand);
  const dateLabel = `${day} ${month} 2026`;
  const division =
    DIVISIONS[Math.min(DIVISIONS.length - 1, Math.max(0, diff.difficultyScore - 1))];

  const archetypes: ArchetypeId[] =
    diff.suspectCount === 1
      ? ['framed_theft']
      : ['forged_document', 'sabotage_loss', 'poison_attempt', 'locked_room', 'framed_theft'];

  const archetype = pick(archetypes, rand);
  const chosenNames = pickUnique(MALE_NAMES, 5, rand);
  const neutralWitnessName = pick(FEMALE_NAMES, rand);

  const coverImages = [
    COURT_IMAGES.evidenceDesk,
    COURT_IMAGES.witnessStand,
    COURT_IMAGES.gavelSeal,
    COURT_IMAGES.heroBanner,
  ];
  const coverImage = pick(coverImages, rand);

  const objectsByArchetype: Record<ArchetypeId, { item: string; place: string; value: string }[]> = {
    framed_theft: [
      { item: 'ساعة الجيب الذهبية', place: 'متجر التحف العتيقة', value: '95 ألف دينار' },
      { item: 'خاتم الزمرد الملكي', place: 'صالة المجوهرات الشرقية', value: '140 ألف دينار' },
      { item: 'صندوق اللؤلؤ البحري', place: 'مكتب الصرافة القديم', value: '110 آلاف دينار' },
    ],
    forged_document: [
      { item: 'صك ملكية أرض المرج', place: 'دائرة التوثيق العقاري', value: '2.5 مليون دينار' },
      { item: 'وكالة بيع المستودعات', place: 'مكتب المحاماة المركزي', value: '1.8 مليون دينار' },
      { item: 'سند شراكة تجارية', place: 'غرفة التجارة الإقليمية', value: '900 ألف دينار' },
    ],
    sabotage_loss: [
      { item: 'مخزن الأقمشة الفاخرة', place: 'المنطقة الحرفية الشمالية', value: '320 ألف دينار' },
      { item: 'معمل الزجاج الفني', place: 'شارع المصانع القديمة', value: '270 ألف دينار' },
      { item: 'مستودع التوابل النادرة', place: 'السوق التجاري الغربي', value: '410 آلاف دينار' },
    ],
    poison_attempt: [
      { item: 'كأس القهوة العربية', place: 'منزل التاجر الكبير', value: 'شروع بالقتل' },
      { item: 'إبريق النعناع الدافئ', place: 'قاعة الاجتماعات الخاصة', value: 'شروع بالقتل' },
      { item: 'قدح الشاي الملكي', place: 'دار الضيافة الريفية', value: 'شروع بالقتل' },
    ],
    locked_room: [
      { item: 'حقيبة السندات السرية', place: 'الجناح الرابع في الفندق', value: '600 ألف دينار' },
      { item: 'مجلد التصاميم الهندسية', place: 'مختبر الابتكار المغلق', value: '750 ألف دينار' },
      { item: 'لوحة النحاس النادرة', place: 'قاعة العرض العليا', value: '500 ألف دينار' },
    ],
  };

  const scenario = pick(objectsByArchetype[archetype], rand);
  const hourBase = 19 + Math.floor(rand() * 4);
  const minuteOpen = 10 + Math.floor(rand() * 15);
  const minuteCrime = minuteOpen + 6;
  const minuteExit = minuteCrime + 5;
  const timeOpen = `${hourBase}:${String(minuteOpen).padStart(2, '0')}`;
  const timeCrime = `${hourBase}:${String(minuteCrime).padStart(2, '0')}`;
  const timeExit = `${hourBase}:${String(minuteExit).padStart(2, '0')}`;
  const timeBefore = `${hourBase - 1}:45`;

  // Decide culprit cleanly
  // For single-suspect 'framed_theft', randomize innocent vs guilty so players can't guess!
  const isAcquittalCase = archetype === 'framed_theft' && rand() < 0.65;

  let title = '';
  let subtitle = '';
  let charge = '';
  let briefing = '';
  let prosecutionClaim = '';
  let defenseClaim = '';
  let suspects: Suspect[] = [];
  let evidence: EvidenceItem[] = [];
  let witnesses: Witness[] = [];
  let timeline: TimelineEvent[] = [];
  let truthTitle = '';
  let truthExplanation = '';
  let judicialLesson = '';
  let guiltySuspectId: string | undefined;
  let witnessQuestions: Record<string, InterrogationQuestion[]> = {};

  if (archetype === 'framed_theft' && isAcquittalCase) {
    const defendant = chosenNames[0];
    const lyingGuard = chosenNames[1];
    title = `لغز اختفاء ${scenario.item}`;
    subtitle = `اتهام موظف بالسرقة رغم وجود تضارب رقمي في سجل الدخول`;
    charge = `السرقة الليلية وتزوير محضر التسليم`;
    briefing = `اختفت ${scenario.item} (بقيمة ${scenario.value}) من ${scenario.place} قرابة الساعة ${timeCrime}. أُوقف الموظف ${defendant} بعد العثور على مفتاحه قرب الخزانة وتوقيع منسوب إليه على إيصال النقل.`;
    prosecutionClaim = `يتمسك الادعاء بأن ${defendant} استعمل مفتاحه لدخول الموقع عند ${timeCrime} وسرق القطعة ثم زور إيصال النقل.`;
    defenseClaim = `ينفي ${defendant} التهمة ويؤكد أنه سلّم المفتاح لمكتب الحراسة وغادر المكان قبل الساعة ${timeBefore}.`;

    suspects = [
      {
        id: 'sus-def',
        name: defendant,
        role: 'الموظف المتهم الرئيسي',
        age: 27 + Math.floor(rand() * 14),
        motiveSummary: 'كان لديه خلاف بسيط حول جدول المناوبات الأسبوعية.',
        alibiSummary: `غادر الموقع قبل ${timeBefore} وتوجه إلى حيّه السكني.`,
        isPrimaryDefendant: true,
        courtroomStatement: `سيدي القاضي، لم أقترب من المكان بعد ${timeBefore}، وبطاقتي لم تُسجّل أبداً في تلك الساعة!`,
      },
    ];

    evidence = [
      {
        id: 'ev-log',
        code: 'د-1',
        title: 'سجل الدخول الإلكتروني',
        category: 'تسجيل أمني',
        locationFound: 'لوحة الأمان عند المدخل',
        timestamp: `${timeOpen} – ${timeExit}`,
        summary: 'قائمة إلكترونية توثّق جميع البطاقات المستخدمة لفتح الخزانة والباب الداخلي.',
        deepInspectionNote: `يثبت السجل أن بطاقة المتهم ${defendant} لم تُستخدم إطلاقاً بعد الظهر، بينما فُتح الباب الداخلي الساعة ${timeOpen} باستخدام بطاقة الحارس ${lyingGuard}.`,
        keyInsight: `بطاقة ${defendant} لم تُستخدم ليلاً؛ الباب فُتح ببطاقة الحارس ${lyingGuard}.`,
      },
      {
        id: 'ev-receipt',
        code: 'د-2',
        title: 'إيصال التسليم الموقّع',
        category: 'سجل رسمي',
        locationFound: 'درج الاستقبال الأمامي',
        timestamp: `مؤرخ الساعة ${timeCrime}`,
        summary: `إيصال نقل يحمل اسم وتوقيع ${defendant}.`,
        deepInspectionNote: `تحليل الحبر يؤكد كتابة الإيصال بقلم خاص بغرفة الحراسة، كما أن التوقيع مرسوم ببطء شديد مما يكشف تزويراً متعمداً وليس توقيع ${defendant} الأصلي.`,
        keyInsight: `توقيع المتهم مزوّر بحبر مكتب الحراسة.`,
      },
      {
        id: 'ev-key',
        code: 'د-3',
        title: 'المفتاح المعدني الملقى',
        category: 'أداة مادية',
        locationFound: 'الممر الجانبي',
        timestamp: `عُثر عليه ${timeExit}`,
        summary: `مفتاح احتياطي مسجّل باسم ${defendant}.`,
        deepInspectionNote: `المفتاح خالٍ تماماً من بصمات ${defendant}، وتوجد عليه مسحة قفاز صيانة يُستخدم في غرفة الحراسة فقط.`,
        isRedHerring: true,
        keyInsight: 'المفتاح وُضع لتضليل التحقيق ولا يحمل بصمات المتهم.',
      },
    ];

    witnesses = [
      {
        id: 'wit-guard',
        name: lyingGuard,
        role: 'حارس الفترة الليلية',
        credibilityLabel: 'مشبوهة',
        demeanorNote: 'يُسرع في الكلام كلما سُئل عن سجل الباب الإلكتروني.',
        statements: [
          {
            id: 'st-1',
            text: `أؤكد أنني لم أفتح الباب الداخلي أو أستخدم بطاقتي بين ${timeOpen} و${timeExit} أبداً.`,
            timeMentioned: `${timeOpen} – ${timeExit}`,
            contradictedByEvidenceId: 'ev-log',
            requiresDeepInspection: true,
            contradictionReveal: `يرتبك ${lyingGuard} ويعترف: «نعم فتحت الباب ببطاقتي عند ${timeOpen} واختفت القطعة... خشيت العقوبة فحاولت توريط زميلي!»`,
            unlockedFactTitle: `كذب الحارس ${lyingGuard} حول فتح الباب`,
            wrongEvidenceHint: 'راجع السجل الإلكتروني الذي يوثق رقم البطاقة المستخدمة.',
          },
          {
            id: 'st-2',
            text: `شاهدت ${defendant} يوقّع إيصال التسليم بيده المسرعة قرابة ${timeCrime}.`,
            timeMentioned: timeCrime,
            contradictedByEvidenceId: 'ev-receipt',
            requiresDeepInspection: true,
            contradictionReveal: `ينهار ${lyingGuard}: «التوقيع مزوّر... لقد نقلته من نموذج قديم لأبعد الشبهة عني!»`,
            unlockedFactTitle: 'تزوير توقيع المتهم على الإيصال',
            wrongEvidenceHint: 'افحص إيصال التسليم مخبرياً للتحقق من الحبر وطريقة التوقيع.',
          },
        ],
      },
      {
        id: 'wit-neutral',
        name: neutralWitnessName,
        role: 'صاحبة المتجر المجاور',
        credibilityLabel: 'مرتفعة',
        demeanorNote: 'واضحة ولا تربطها مصلحة بالقضية.',
        statements: [
          {
            id: 'st-3',
            text: `رأيت ${defendant} يغادر الشارع باتجاه منزله عند الساعة ${timeBefore} قبل وقوع أي جلبة.`,
            timeMentioned: timeBefore,
          },
        ],
      },
    ];

    witnessQuestions = {
      'wit-guard': [
        {
          id: `q-${caseId}-g1`,
          topic: 'سجل البطاقة',
          question: 'هل أعطيت بطاقتك الأمنية لأي شخص تلك الليلة؟',
          answer: 'لا، بطاقتي تبقى في جيبي طوال المناوبة ولا يستلمها أحد سواي.',
          observation: 'هذا يعني أنه المسؤول الوحيد عن أي استخدام مسجل لبطاقته!',
        },
        {
          id: `q-${caseId}-g2`,
          topic: 'أدوات الحراسة',
          question: 'من يملك صلاحية الوصول إلى أقلام وحبر غرفة الحراسة؟',
          answer: 'أقلامنا محفوظة في درج الحراسة، والموظفون لا يستخدمونها عادة.',
          observation: 'افحص إيصال التسليم مخبرياً لمقارنة نوع الحبر.',
        },
      ],
      'wit-neutral': [
        {
          id: `q-${caseId}-n1`,
          topic: 'توقيت المغادرة',
          question: 'هل أنتِ واثقة من التوقيت الذي شاهدتِ فيه المتهم؟',
          answer: `نعم تماماً، شاهدته يمضي عند ${timeBefore} وأتذكر الساعة لأنها موعد إغلاق متجري.`,
          observation: 'شهادة مستقلة تدعم حجة غياب المتهم.',
        },
      ],
    };

    timeline = [
      { time: timeBefore, event: `مغادرة ${defendant} للمنطقة`, source: `شهادة ${neutralWitnessName}` },
      { time: timeOpen, event: `فتح الباب ببطاقة الحارس ${lyingGuard}`, source: 'سجل الدخول الإلكتروني', isDisputed: true },
      { time: timeCrime, event: 'تحرير الإيصال الموقّع بتوقيع مزوّر', source: 'فحص المختبر', isDisputed: true },
    ];

    truthTitle = `براءة المتهم ${defendant} — التهمة ملفقة`;
    truthExplanation = `كشف الفحص المعمّق براءة ${defendant} تماماً؛ فبطاقته لم تُستخدم بعد الظهر، بينما فتح الحارس ${lyingGuard} الباب ببطاقته الساعة ${timeOpen}، وتبيّن أن التوقيع على الإيصال مزوّر بحبر مكتب الحراسة.`;
    judicialLesson = 'الاعتماد على مفتاح ملقى أو توقيع ظاهري دون فحص مخبري يؤدي إلى إدانة الأبرياء وتدهور سمعة القاضي.';
  } else {
    // Guilty culprit case (2 or 3 suspects scaled by level)
    const suspectPool = pickUnique(chosenNames, diff.suspectCount, rand);
    const guiltyIdx = Math.floor(rand() * suspectPool.length);
    const guiltyName = suspectPool[guiltyIdx];
    guiltySuspectId = `sus-${guiltyIdx}`;

    const rolesPool =
      archetype === 'forged_document'
        ? ['الشريك التجاري', 'سكرتيرة المكتب', 'المدقق المتقاعد']
        : archetype === 'sabotage_loss'
        ? ['مالك المنشأة', 'الشريك السابق', 'مسؤول الصيانة']
        : archetype === 'poison_attempt'
        ? ['رئيس الضيافة', 'المحاسب الخاص', 'القريب الوريث']
        : ['النزيل المجاور', 'مفتش الأمن الخاص', 'مدير الصالة'];

    const titlesByArch: Record<ArchetypeId, string> = {
      framed_theft: `سرقة ${scenario.item}`,
      forged_document: `تزوير ${scenario.item}`,
      sabotage_loss: `حريق ${scenario.item}`,
      poison_attempt: `تسميم ${scenario.item}`,
      locked_room: `سطو ${scenario.item}`,
    };

    const chargesByArch: Record<ArchetypeId, string> = {
      framed_theft: 'السرقة من موقع محمي وخيانة الأمانة',
      forged_document: 'تزوير محرّر رسمي واستعمال ختم مقلّد',
      sabotage_loss: 'الإتلاف العمد وإشعال الحريق المخطَّط له',
      poison_attempt: 'الشروع بالقتل العمد باستخدام مادة ضارة',
      locked_room: 'الاعتداء والاستيلاء على طرد محمي داخل غرفة مغلقة',
    };

    title = titlesByArch[archetype];
    subtitle = `${scenario.place} · تحقيق مع ${diff.suspectCount} مشتبه بهم`;
    charge = chargesByArch[archetype];
    briefing = `وقعت الجريمة في ${scenario.place} (الأضرار أو القيمة: ${scenario.value}) بين الساعة ${timeOpen} و${timeExit}. تتشابه الدوافع الظاهرية بين المشتبه بهم، وعلى المحكمة عزل الأدلة المضللة وكشف من تواجد فعلياً ونفّذ الفعل المادي.`;
    prosecutionClaim = `يطلب الادعاء تحديد الفاعل الحقيقي بين المشتبه بهم (${suspectPool.join('، ')}) بالاستناد إلى الأدلة المادية والتسلسل الزمني.`;
    defenseClaim = `ينفي جميع المشتبه بهم أي صلة مباشرة بالواقعة ويدّعي كل منهم وجوده في موقع بعيد خلال الفترة الحرجة.`;

    suspects = suspectPool.map((name, idx) => ({
      id: `sus-${idx}`,
      name,
      role: rolesPool[idx % rolesPool.length],
      age: 26 + Math.floor(rand() * 32),
      motiveSummary:
        idx === guiltyIdx
          ? 'كان يواجه أزمة مالية/قانونية حادة ويستفيد مباشرة من إخفاء الحقيقة.'
          : 'خلاف مهني قديم أثار شبهة المحققين في البداية لكنه غير حاسم.',
      alibiSummary:
        idx === guiltyIdx
          ? `يدّعي أنه لم يغادر مقعده أو منزله بين ${timeOpen} و${timeExit}.`
          : `أفاد بوجوده في مكان آخر، وهناك سجل يضعف الشبهة حوله.`,
      isPrimaryDefendant: idx === 0,
      courtroomStatement:
        idx === guiltyIdx
          ? `سيدي القاضي، وجود أي دافع مزعوم لا يكفي! لم أعبر إلى ${scenario.place} عند الساعة ${timeCrime} مطلقاً.`
          : `أتعاون بالكامل مع المحكمة، وكل ما نسب إليّ مجرد شبهة عابرة لا يسندها أي دليل مادي.`,
    }));

    const innocentName = suspectPool.find((_, i) => i !== guiltyIdx) ?? 'المشتبه الآخر';

    evidence = [
      {
        id: 'ev-access',
        code: 'د-1',
        title: 'سجل الدخول الإلكتروني للموقع',
        category: 'تسجيل أمني',
        locationFound: 'بوابة الجناح المحمي',
        timestamp: `${timeOpen} – ${timeExit}`,
        summary: 'قائمة رقمية تسجل مرور البطاقات الوظيفية أو المفاتيح الإلكترونية.',
        deepInspectionNote: `التحقق التفصيلي يثبت فتح الممر الداخلي الساعة ${timeOpen} باستخدام بطاقة ${guiltyName} الممغنطة ولم يُرصد مرور ${innocentName} إطلاقاً.`,
        keyInsight: `بطاقة ${guiltyName} فتحت الجناح المحمي عند الساعة ${timeOpen}.`,
      },
      {
        id: 'ev-forensic',
        code: 'د-2',
        title: 'تقرير المختبر الجنائي والأثر المادي',
        category: 'تقرير جنائي',
        locationFound: `قلب مسرح الحادث`,
        timestamp: `تحليل الساعة ${timeExit}`,
        summary: 'فحص مخبري لبصمات دقيقة ومادة نادرة مرتبطة بأداة الجريمة.',
        deepInspectionNote: `تم العثور على أثر فريد (ختم/مادة كيميائية/زيت خاص) مطابق تماماً لما ثبت شراؤه واستخدامه حصراً من قبل ${guiltyName} قبل الحادثة بأيام.`,
        keyInsight: `الأثر المادي المخبري يطابق عهدة ${guiltyName} حصرياً.`,
      },
      {
        id: 'ev-red1',
        code: 'د-3',
        title: 'ملف خلاف إداري ومالي قديم',
        category: 'مراسلة',
        locationFound: 'أرشيف المكتب العام',
        timestamp: 'قبل الحادثة بشهر',
        summary: `رسائل متوترة تخص ${innocentName} أثارت شكوكاً أولية لدى الشرطة.`,
        deepInspectionNote: `المراجعة الكاملة تُظهر أن الخلاف حُلّ ودياً قبل أسبوعين وتم توثيق تسوية قانونية رسمية تغلق الملف بالكامل.`,
        isRedHerring: true,
        keyInsight: `الخلاف المنسوب إلى ${innocentName} انتهى ودياً ولا يرتبط بالجريمة.`,
      },
    ];

    if (diff.suspectCount >= 3) {
      evidence.push({
        id: 'ev-timecheck',
        code: 'د-4',
        title: 'بيان الاتصالات وكاميرا الشارع',
        category: 'سجل رسمي',
        locationFound: 'البرج الخارجي للمنطقة',
        timestamp: `${timeOpen} – ${timeExit}`,
        summary: 'تحليل حركة الهواتف والكاميرات الخارجية أثناء وقوع الجريمة.',
        deepInspectionNote: `تؤكد البيانات أن المشتبهين الآخرين كانا بعيدين عن الجناح الحرج، بينما رُصد تحرك مركبة/هاتف ${guiltyName} عند مدخل الموقع في ${timeCrime}.`,
        keyInsight: `إشارة الموقع تثبت وجود ${guiltyName} في نقطة الجريمة عند ${timeCrime}.`,
      });
    }

    witnesses = [
      {
        id: 'wit-guilty',
        name: guiltyName,
        role: rolesPool[guiltyIdx % rolesPool.length],
        credibilityLabel: 'مشبوهة',
        demeanorNote: 'يحاول تحويل الأنظار نحو خلافات الآخرين ويتجنب ذكر التوقيت الدقيق.',
        statements: [
          {
            id: 'st-g1',
            text: `لم أدخل الجناح المحمي ولم أستعمل بطاقتي بين ${timeOpen} و${timeExit} إطلاقاً.`,
            timeMentioned: `${timeOpen} – ${timeExit}`,
            contradictedByEvidenceId: 'ev-access',
            requiresDeepInspection: true,
            contradictionReveal: `يصمت ${guiltyName} طويلاً ثم يقر: «نعم دخلت عند ${timeOpen}... لم أستطع تبرير الأثر الرقمي، لكنني حاولت فقط تسوية أمري!»`,
            unlockedFactTitle: `دخول ${guiltyName} السري للجناح المحمي`,
            wrongEvidenceHint: 'ابحث عن السجل الإلكتروني الذي يرصد استخدام البطاقات عند البوابة.',
          },
          {
            id: 'st-g2',
            text: 'لا يوجد أي أثر مادي أو مختبري يمكن أن يربطني بأداة الجريمة داخل الموقع.',
            timeMentioned: timeCrime,
            contradictedByEvidenceId: 'ev-forensic',
            requiresDeepInspection: true,
            contradictionReveal: `ينهار ${guiltyName} أمام التقرير الجنائي: «أعترف... أنا من دبّر الواقعة وأخفيت الدلائل خلف الشبهات المضللة!»`,
            unlockedFactTitle: `الأثر الجنائي يدين ${guiltyName} مباشرة`,
            wrongEvidenceHint: 'افحص تقرير المختبر الجنائي فحصاً معمقاً لمواجهة هذا الإنكار.',
          },
        ],
      },
      {
        id: 'wit-neutral',
        name: neutralWitnessName,
        role: 'شاهدة عيان محايدة',
        credibilityLabel: 'مرتفعة',
        demeanorNote: 'إفادتها دقيقة ولا تربطها مصلحة بأي مشتبه به.',
        statements: [
          {
            id: 'st-n1',
            text: `لاحظت حركة متوترة قرب بوابة الجناح عند الساعة ${timeCrime}، وبعد دقائق فقط دقّ الإنذار.`,
            timeMentioned: timeCrime,
          },
        ],
      },
    ];

    witnessQuestions = {
      'wit-guilty': [
        {
          id: `q-${caseId}-g1`,
          topic: 'توقيت الوجود',
          question: `أين كنت بالضبط ما بين الساعة ${timeOpen} و${timeExit}؟`,
          answer: 'كنت منشغلاً بمراجعة ملفات قديمة بعيداً عن الجناح، ولم أستعمل بطاقتي أبداً.',
          observation: 'تصريح حاسم يسهل دحضه بمراجعة سجل الدخول الإلكتروني بعد فحصه.',
        },
        {
          id: `q-${caseId}-g2`,
          topic: 'الأثر المخبري',
          question: 'هل اشتريت أو احتفظت مؤخراً بأي مواد أو أدوات خاصة تتشابه مع ما وُجد بالمسرح؟',
          answer: 'لا علاقة لي بهذه المواد، والمختبر سيثبت أنني أبعد ما أكون عن الموقع.',
          observation: 'افحص تقرير المختبر الجنائي بدقة لمقارنة العهدة والأثر المادي.',
        },
      ],
      'wit-neutral': [
        {
          id: `q-${caseId}-n1`,
          topic: 'الملاحظة المباشرة',
          question: 'هل سمعتِ أصواتاً أو حركة خروج مستعجلة قبل الإنذار؟',
          answer: `نعم، عند ${timeExit} أُغلق الباب الداخلي بسرعة غير معتادة وغاب الشخص عن الأنظار.`,
          observation: 'يتطابق هذا الوصف الزمني بدقة مع سجل الدخول الإلكتروني.',
        },
      ],
    };

    timeline = [
      { time: timeBefore, event: 'بداية هدوء الموقع وخلوه من المراجعين', source: 'سجل الاستقبال' },
      { time: timeOpen, event: `تسجيل دخول بطاقة ${guiltyName} إلى الجناح`, source: 'السجل الإلكتروني', isDisputed: true },
      { time: timeCrime, event: `وقوع الجريمة داخل ${scenario.place}`, source: `شهادة ${neutralWitnessName}` },
      { time: timeExit, event: 'انتشال الأثر المادي المطابق لعهدة الجاني', source: 'المختبر الجنائي', isDisputed: true },
    ];

    truthTitle = `إدانة الجاني الحقيقي: ${guiltyName}`;
    truthExplanation = `أثبتت الأدلة الرقمية والمخبرية تورّط ${guiltyName} بشكل قاطع؛ فقد فتح الجناح ببطاقته الساعة ${timeOpen} رغم إنكاره، وربط تقرير المختبر الجنائي الأثر المادي المباشر به، بينما كانت الشبهة ضد ${innocentName} مجرد دليل مضلل.`;
    judicialLesson = 'تجنب الانسياق خلف الخلافات الظاهرية القديمة، واجعل تطابق السجل الزمني مع الأثر المخبري أساس حكمك دائماً.';
  }

  const sceneHotspots: CrimeSceneHotspot[] = evidence.map((ev, idx) => ({
    evidenceId: ev.id,
    zoneLabel: ev.locationFound,
    xPercent: HOTSPOT_COORDS[idx % HOTSPOT_COORDS.length].x,
    yPercent: HOTSPOT_COORDS[idx % HOTSPOT_COORDS.length].y,
    hint: `${ev.code} · ${ev.category} (${ev.locationFound})`,
  }));

  return {
    id: caseId,
    caseNumber,
    title,
    subtitle,
    courtDivision: division,
    dateLabel,
    location: scenario.place,
    charge,
    requiredLevel: Math.max(1, playerLevel),
    difficultyScore: diff.difficultyScore,
    difficultyLabel: diff.difficultyLabel,
    maxDeepInspections: evidence.length + 1,
    maxMistakes: diff.maxMistakes,
    wrongfulConvictionPenalty: diff.wrongfulConvictionPenalty,
    wrongfulAcquittalPenalty: diff.wrongfulAcquittalPenalty,
    reputationGainOnCorrect: diff.reputationGainOnCorrect,
    baseXpReward: diff.baseXpReward,
    coverImage,
    briefing,
    prosecutionClaim,
    defenseClaim,
    suspects,
    evidence,
    witnesses,
    timeline,
    solution: {
      verdictType: isAcquittalCase ? 'acquit_all' : 'convict_suspect',
      guiltySuspectId,
      truthTitle,
      truthExplanation,
      decisiveEvidenceIds: isAcquittalCase
        ? ['ev-log', 'ev-receipt']
        : ['ev-access', 'ev-forensic'],
      totalContradictions: 2,
      judicialLesson,
    },
    isGenerated: true,
    sceneTitle: `${scenario.place} — مسرح التحقيق`,
    sceneDescription:
      'تم تأمين مسرح الجريمة لهذه القضية الجديدة. اجمع الأدلة المخفية وأجرِ الفحص المخبري ثم استجوب الشهود قبل جلسة الحكم.',
    sceneHotspots,
    witnessQuestions,
  };
}

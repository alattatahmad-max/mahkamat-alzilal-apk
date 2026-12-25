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
  'خالد السعد',
  'يزن المصري',
  'غيث العماري',
  'معتز الحاج',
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
  'مريم داود',
  'أمل الحريري',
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
  { x: 20, y: 30 },
  { x: 76, y: 26 },
  { x: 50, y: 60 },
  { x: 22, y: 72 },
  { x: 78, y: 70 },
  { x: 48, y: 24 },
];

export type CaseArchetypeId =
  | 'cyber_fraud'
  | 'forged_document'
  | 'arson_or_accident'
  | 'poison_mystery'
  | 'embezzlement'
  | 'hit_and_run'
  | 'locked_room_heist'
  | 'framed_innocent';

const ARCHETYPE_ORDER: CaseArchetypeId[] = [
  'cyber_fraud',
  'forged_document',
  'arson_or_accident',
  'poison_mystery',
  'embezzlement',
  'hit_and_run',
  'locked_room_heist',
  'framed_innocent',
];

const ARCHETYPE_LABELS: Record<CaseArchetypeId, string> = {
  cyber_fraud: 'جريمة إلكترونية',
  forged_document: 'تزوير وثائق',
  arson_or_accident: 'حريق وتحقيق فني',
  poison_mystery: 'تسميم وسموم',
  embezzlement: 'اختلاس مالي',
  hit_and_run: 'حادث سير وفرار',
  locked_room_heist: 'غرفة مغلقة وسرقة',
  framed_innocent: 'تلفيق وبلاغ كاذب',
};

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

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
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

function fmtTime(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

interface DifficultyProfile {
  difficultyScore: 1 | 2 | 3 | 4 | 5;
  difficultyLabel: CaseDifficultyLabel;
  wrongfulConvictionPenalty: number;
  wrongfulAcquittalPenalty: number;
  reputationGainOnCorrect: number;
  baseXpReward: number;
  suspectCount: number;
  maxMistakes: number;
  includeThirdContradiction: boolean;
  includeExtraEvidence: boolean;
}

function getDifficultyProfile(level: number): DifficultyProfile {
  if (level <= 1) {
    return {
      difficultyScore: 2,
      difficultyLabel: 'مبتدئ متقدم',
      wrongfulConvictionPenalty: 30,
      wrongfulAcquittalPenalty: 22,
      reputationGainOnCorrect: 4,
      baseXpReward: 120,
      suspectCount: 3,
      maxMistakes: 2,
      includeThirdContradiction: false,
      includeExtraEvidence: false,
    };
  }
  if (level === 2) {
    return {
      difficultyScore: 3,
      difficultyLabel: 'متوسط',
      wrongfulConvictionPenalty: 35,
      wrongfulAcquittalPenalty: 26,
      reputationGainOnCorrect: 5,
      baseXpReward: 165,
      suspectCount: 3,
      maxMistakes: 2,
      includeThirdContradiction: true,
      includeExtraEvidence: false,
    };
  }
  if (level === 3) {
    return {
      difficultyScore: 3,
      difficultyLabel: 'متوسط',
      wrongfulConvictionPenalty: 38,
      wrongfulAcquittalPenalty: 30,
      reputationGainOnCorrect: 6,
      baseXpReward: 215,
      suspectCount: 3,
      maxMistakes: 1,
      includeThirdContradiction: true,
      includeExtraEvidence: true,
    };
  }
  if (level === 4) {
    return {
      difficultyScore: 4,
      difficultyLabel: 'متقدم',
      wrongfulConvictionPenalty: 42,
      wrongfulAcquittalPenalty: 33,
      reputationGainOnCorrect: 7,
      baseXpReward: 270,
      suspectCount: 4,
      maxMistakes: 1,
      includeThirdContradiction: true,
      includeExtraEvidence: true,
    };
  }
  if (level === 5) {
    return {
      difficultyScore: 5,
      difficultyLabel: 'خبير',
      wrongfulConvictionPenalty: 46,
      wrongfulAcquittalPenalty: 36,
      reputationGainOnCorrect: 8,
      baseXpReward: 330,
      suspectCount: 4,
      maxMistakes: 1,
      includeThirdContradiction: true,
      includeExtraEvidence: true,
    };
  }
  const extraLevels = Math.max(0, Math.min(94, level - 6));
  return {
    difficultyScore: 5,
    difficultyLabel: level >= 100 ? 'أسطورة العدالة' : 'قاضي القضاة',
    wrongfulConvictionPenalty: Math.min(64, 48 + Math.floor(extraLevels / 6)),
    wrongfulAcquittalPenalty: Math.min(50, 38 + Math.floor(extraLevels / 8)),
    reputationGainOnCorrect: Math.min(14, 9 + Math.floor(extraLevels / 18)),
    baseXpReward: 395 + extraLevels * 22,
    suspectCount: 4,
    maxMistakes: 1,
    includeThirdContradiction: true,
    includeExtraEvidence: true,
  };
}

/**
 * Picks misleading-yet-realistic initial credibility labels so players can NEVER
 * spot the culprit simply by clicking whoever is labeled "مشبوهة".
 */
function pickDeceptiveCredibility(
  role: 'culprit' | 'red_herring' | 'neutral',
  hardMode: boolean,
  rand: () => number,
): 'مرتفعة' | 'متوسطة' | 'مشبوهة' {
  if (role === 'culprit') {
    if (hardMode) {
      return rand() < 0.45 ? 'مرتفعة' : 'متوسطة';
    }
    return rand() < 0.35 ? 'متوسطة' : rand() < 0.7 ? 'مرتفعة' : 'مشبوهة';
  }
  if (role === 'red_herring') {
    return rand() < 0.65 ? 'مشبوهة' : 'متوسطة';
  }
  return rand() < 0.55 ? 'متوسطة' : 'مرتفعة';
}

interface BuiltScenario {
  title: string;
  subtitle: string;
  location: string;
  charge: string;
  coverImage: string;
  briefing: string;
  prosecutionClaim: string;
  defenseClaim: string;
  suspects: Suspect[];
  evidence: EvidenceItem[];
  witnesses: Witness[];
  timeline: TimelineEvent[];
  witnessQuestions: Record<string, InterrogationQuestion[]>;
  verdictType: 'convict_suspect' | 'acquit_all';
  guiltySuspectId?: string;
  decisiveEvidenceIds: string[];
  truthTitle: string;
  truthExplanation: string;
  judicialLesson: string;
  sceneTitle: string;
  sceneDescription: string;
}

interface BuildContext {
  caseId: string;
  diff: DifficultyProfile;
  rand: () => number;
  men: string[];
  women: string[];
  baseMin: number;
  day: number;
  month: string;
}

function buildCyberFraud(ctx: BuildContext): BuiltScenario {
  const { caseId, diff, rand, men, women, baseMin } = ctx;
  const targets = [
    { name: 'نظام رواتب شركة المدار', place: 'المركز التقني — الطابق السابع', loss: '420 ألف دينار' },
    { name: 'قاعدة بيانات عملاء بنك الأفق', place: 'غرفة الخوادم الرئيسية', loss: 'ابتزاز رقمي خطير' },
    { name: 'ملفات العطاءات الحكومية السرية', place: 'مكتب التحول الرقمي', loss: 'مليون ومائة ألف دينار' },
  ];
  const target = pick(targets, rand);
  const t0 = fmtTime(baseMin - 25);
  const t1 = fmtTime(baseMin);
  const t2 = fmtTime(baseMin + 9);
  const t3 = fmtTime(baseMin + 21);

  const isFramedAcquittal = rand() < 0.28;
  const roles = ['مهندس الشبكات', 'مدير الحسابات الرقمية', 'مستشارة الأمن السيبراني', 'المتعاقد التقني السابق'];
  const names = [men[0], men[1], women[0], men[2]].slice(0, diff.suspectCount);
  const culpritIdx = 0; // will be shuffled later
  const culprit = names[culpritIdx];
  const redHerring = names[1];
  const bystander = names[2];
  const fourth = names[3];
  const thirdPartyComplainant = men[4];

  const suspectPool: Suspect[] = names.map((name, idx) => ({
    id: `sus-${idx}`,
    name,
    role: roles[idx],
    age: 26 + Math.floor(rand() * 24),
    motiveSummary:
      idx === culpritIdx && !isFramedAcquittal
        ? 'طلب ترقية مالية مرفوضة ويمتلك صلاحيات وصول تقنية متقدمة.'
        : idx === 1
        ? 'سُجّل له اتصال خارجي مريب بالشبكة قبل الواقعة بيومين.'
        : idx === 2
        ? 'يغادر المكتب متأخراً عادةً دون تبرير واضح لساعاته الإضافية.'
        : 'تم إنهاء عقده الاستشاري الشهر الماضي بخلاف على مستحقاته.',
    alibiSummary:
      idx === 1
        ? 'يقول إنه كان يعمل عن بُعد لإصلاح عطل طارئ ولا علاقة له بالتسريب.'
        : idx === culpritIdx
        ? `يدّعي أنه أغلق جهازه وغادر عند ${t0} ولم يتصل بالخادم الداخلي.`
        : `أفاد بأنه كان في اجتماع عائلي أو دورة تدريبية خارج المقر طوال المساء.`,
    isPrimaryDefendant: idx === 1, // deliberately misdirect primary defendant badge
    courtroomStatement:
      idx === 1
        ? 'نعم استخدمت شبكة خاصة للاطلاع على تقاريري لأنني كنت أخشى تجميد المشروع، لكنني لم أنسخ حرفاً واحداً!'
        : idx === culpritIdx
        ? 'سيدي القاضي، حسابي محمي بكلمة مرور وموقفي التقني نظيف تماماً، راجعوا من يملك جهاز التشفير!'
        : 'ليس لي أي صلاحية على خوادم التسريب، ووجود اسمي في القائمة مجرد اشتباه غير عادل.',
  }));

  const evidence: EvidenceItem[] = [
    {
      id: 'ev-router',
      code: 'د-1',
      title: 'سجل الموجّه الداخلي وعناوين الشبكة',
      category: 'تسجيل أمني',
      locationFound: 'جدار الحماية الرئيسي',
      timestamp: `${t1} – ${t2}`,
      summary: 'بيانات حزم البيانات الخارجة من الخادم المحمي أثناء وقت التسريب.',
      deepInspectionNote: isFramedAcquittal
        ? `التحليل العميق للتوجيه يكشف أن عنوان الجهاز المنسوب لـ${culprit} كان مزيفاً عبر ثغرة تحويل محلي من المحطة الطرفية للمبلِّغ ${thirdPartyComplainant}، ولم تُرسل أي حزمة بيانات من أجهزة المشتبه بهم.`
        : `التتبع الرقمي للـ MAC Address يكشف أن الجلسة استُنسخت من محطة ${culprit} الفعلية داخل الطابق السابع عند ${t1} ثم حُوّلت عبر نفق VPN مسجل على جهازه الشخصي.`,
      keyInsight: isFramedAcquittal
        ? `العنوان الرقمي مُزيَّف من محطة المبلّغ الخارجي ${thirdPartyComplainant} ولا يدين أي متهم.`
        : `حزم التسريب خرجت فعلياً من جهاز ${culprit} عند الساعة ${t1}.`,
    },
    {
      id: 'ev-usb',
      code: 'د-2',
      title: 'ذاكرة USB مشفّرة مهملة',
      category: 'أداة مادية',
      locationFound: 'مجرى التبريد أسفل الخزانة',
      timestamp: `عُثر عليها ${t3}`,
      summary: 'وحدة تخزين صغيرة تحتوي على أجزاء تالفة من البيانات المسروقة.',
      deepInspectionNote: isFramedAcquittal
        ? `تاريخ الإنشاء الداخلي لنظام الملفات يسبق الحادثة بـ 4 ساعات عندما كان جميع المشتبه بهم في مؤتمر عام خارج المبنى، وبصمة القفل تخص جهاز ${thirdPartyComplainant}.`
        : `البيانات الوصفية (Metadata) تُظهر نسخة غير مكتملة من ملف العمل الخاص بـ${culprit} أُنشئت قبل دقيقتين من التسريب عند ${t2}، وتحمل معرف التشفير الشخصي له.`,
      keyInsight: isFramedAcquittal
        ? 'الذاكرة المشفرة زُرعت قبل الحادثة بـ 4 ساعات حين كان المتهمون خارج المبنى.'
        : `البيانات الوصفية للذاكرة تربطها مباشرة بحساب التشفير الخاص بـ${culprit}.`,
    },
    {
      id: 'ev-phish',
      code: 'د-3',
      title: 'رسالة تصيّد إلكتروني مشبوهة',
      category: 'مراسلة',
      locationFound: `صندوق بريد ${redHerring}`,
      timestamp: 'قبل الحادثة بيومين',
      summary: `رسالة خارجية وصلت لـ${redHerring} تتضمن رابطاً مريباً فُتح لثوانٍ.`,
      deepInspectionNote: `تقرير الفحص الجنائي يثبت أن الرابط فُتح من هاتف معزول لا يتصل بالشبكة الداخلية للشركة، وتُرك الملف نظيفاً تماماً دون تنزيل أي برمجية خبيثة.`,
      isRedHerring: true,
      keyInsight: `رسالة التصيّد لم تخترق الخادم ولا تُدين ${redHerring}.`,
    },
    {
      id: 'ev-temp',
      code: 'د-4',
      title: 'سجل حرارة وتبريد غرفة الخوادم',
      category: 'سجل رسمي',
      locationFound: 'لوحة التحكم البيئية',
      timestamp: `${t0} – ${t3}`,
      summary: 'قراءة مستشعرات الحرارة وفتح باب الغرفة التقنية.',
      deepInspectionNote: isFramedAcquittal
        ? `ارتفعت حرارة وحدة الخادم نتيجة دخول خارجي عند ${t1} برمز الصيانة الخاص بـ${thirdPartyComplainant}، دون فتح أي من بطاقات الموظفين المشتبه بهم.`
        : `رُصد انفتاح الباب الداخلي عند ${t1} وارتفاع استهلاك المعالج بنسبة 94% بالتزامن مع تشغيل محطة ${culprit}، مما ينفي تماماً مزاعم خروجه المبكر.`,
      keyInsight: isFramedAcquittal
        ? `رمز الصيانة الخاص بـ${thirdPartyComplainant} هو الوحيد المسجل داخل الغرفة.`
        : `ارتفاع حمل الخادم عند ${t1} يتطابق زمنياً مع دخول محطة ${culprit}.`,
    },
  ];

  if (diff.includeExtraEvidence) {
    evidence.push({
      id: 'ev-contract',
      code: 'د-5',
      title: 'مراسلات المطالبة المالية القديمة',
      category: 'مراسلة',
      locationFound: 'أرشيف الموارد البشرية',
      timestamp: 'قبل 3 أسابيع',
      summary: `مطالبة رسمية متوترة من ${fourth ?? bystander} بشأن مكافأة متأخرة.`,
      deepInspectionNote: `أُرفقت بها مخالصة بنكية موقّعة قبل أسبوع من الحادثة تؤكد سداد كامل المستحقات وإغلاق النزاع قانونياً.`,
      isRedHerring: true,
      keyInsight: 'النزاع المالي القديم سُوّي قانونياً قبل الحادثة.',
    });
  }

  if (evidence.length < 6 && diff.suspectCount >= 4) {
    evidence.push({
      id: 'ev-backup',
      code: 'د-6',
      title: 'تذكرة مؤتمر السحابة الرقمية',
      category: 'سجل رسمي',
      locationFound: `مكتب ${bystander}`,
      timestamp: `${t0} – ${t3}`,
      summary: `إثبات حضور إلكتروني باسم ${bystander} طوال المساء.`,
      deepInspectionNote: `توقيع الخادم الخارجي يؤكد حضور ${bystander} بالصوت والصورة في ندوة مباشرة طوال فترة الاختراق.`,
      isRedHerring: true,
      keyInsight: `${bystander} كانت تشارك في ندوة مباشرة وقت التسريب.`,
    });
  }

  const witnesses: Witness[] = [
    {
      id: 'wit-main',
      name: isFramedAcquittal ? thirdPartyComplainant : culprit,
      role: isFramedAcquittal ? 'المبلّغ ومسؤول الأرشيف التقني' : roles[culpritIdx],
      credibilityLabel: pickDeceptiveCredibility('culprit', diff.difficultyScore >= 4, rand),
      demeanorNote: isFramedAcquittal
        ? 'يبدو هادئاً ومتعاوناً لكنه يسرّع الإجابة عند السؤال عن أجهزة التحويل المحلية.'
        : 'مرتب ومقنع للغاية في حديثه، لكنه يستخدم مصطلحات تقنية مبهمة لإبعاد الشبهة عن جهازه.',
      statements: [
        {
          id: 'st-c1',
          text: isFramedAcquittal
            ? `لم أستخدم محطتي لإعادة توجيه أي حزمة داخلية، وكل الإشارات الخارجة صدرت مباشرة من أجهزة المتهمين بين ${t1} و${t2}.`
            : `أؤكد أن محطتي كانت مفصولة عن الشبكة الداخلية منذ الساعة ${t0} ولم تصدر عنها أي حزمة بيانات وقت الاختراق.`,
          timeMentioned: `${t1} – ${t2}`,
          contradictedByEvidenceId: 'ev-router',
          requiresDeepInspection: true,
          contradictionReveal: isFramedAcquittal
            ? `يرتبك ${thirdPartyComplainant} ويقر: «نعم، أنشأت التحويل المحلي لتوجيه الاتهام نحو فريق التقنية والتغطية على خسارتي في الصفقة!»`
            : `يتجمد ${culprit}: «ربما... كان هناك نفق مشترك مفتوح على جهازي، لكن لم أتوقع بقاء عنوان البطاقة الشبكية في سجل الموجّه!»`,
          unlockedFactTitle: isFramedAcquittal
            ? `تزييف عنوان الشبكة من محطة ${thirdPartyComplainant}`
            : `إثبات خروج بيانات التسريب من محطة ${culprit}`,
          wrongEvidenceHint: 'راجع سجل الموجّه الداخلي وعناوين الشبكة بعد فحصه مخبرياً.',
        },
        {
          id: 'st-c2',
          text: isFramedAcquittal
            ? `الذاكرة المشفرة وُجدت بعد الحادثة مباشرة ولا يمكن أن تكون قد أُعدّت قبل ${t0}.`
            : 'لا أملك أي ذاكرة خارجية مشفّرة، ولم يسبق لي إنشاء ملفات باسم نظام الشركة خارج الخادم.',
          timeMentioned: t2,
          contradictedByEvidenceId: 'ev-usb',
          requiresDeepInspection: true,
          contradictionReveal: isFramedAcquittal
            ? `يسقط دفاع ${thirdPartyComplainant}: «أعددت الذاكرة قبل أربع ساعات وخبّأتها في مجرى التبريد لتكون دليلاً قاطعاً ضدهم!»`
            : `يتلعثم ${culprit} ويعترف: «بصمة التشفير في الذاكرة لي... أخذت النسخة لبيعها لمنافس، ولم أتوقع بقاء بيانات النسخ!»`,
          unlockedFactTitle: isFramedAcquittal
            ? 'كشف زرع الذاكرة المشفرة قبل الحادثة'
            : `البيانات الوصفية للذاكرة تدين ${culprit}`,
          wrongEvidenceHint: 'افحص ذاكرة USB المشفّرة لفك بياناتها الوصفية وتاريخ إنشائها.',
        },
      ],
    },
    {
      id: 'wit-red',
      name: redHerring,
      role: roles[1],
      credibilityLabel: pickDeceptiveCredibility('red_herring', true, rand),
      demeanorNote: 'متوتر بوضوح ويخفي تفاصيل اتصاله غير المصرح به بالنظام قبل الحادثة.',
      statements: diff.includeThirdContradiction
        ? [
            {
              id: 'st-c3',
              text: 'لم أتلقَّ أي رسالة خارجية مشبوهة ولم أفتح أي رابط غريب خلال الأيام الثلاثة الماضية.',
              timeMentioned: 'قبل الحادثة بيومين',
              contradictedByEvidenceId: 'ev-phish',
              requiresDeepInspection: true,
              contradictionReveal: `يتنهد ${redHerring}: «أعترف بأنني فتحت رابطاً غريباً على هاتفي الشخصي وخفت أن أُفصل إن أبلغت... لكنه لم يكن متصلاً بالخادم الداخلي إطلاقاً!»`,
              unlockedFactTitle: `${redHerring} أخفى رابط التصيّد خوفاً من العقوبة الإدارية`,
              wrongEvidenceHint: `ابحث في مراسلات ${redHerring} التي سبقت الواقعة بيومين.`,
            },
          ]
        : [
            {
              id: 'st-c3',
              text: `كنت أراجع التقارير من منزلي بين ${t1} و${t2} ولم ألاحظ أي دخول مألوف إلا بعد انطلاق تنبيه الخادم.`,
              timeMentioned: t1,
            },
          ],
    },
    {
      id: 'wit-expert',
      name: bystander,
      role: roles[2],
      credibilityLabel: pickDeceptiveCredibility('neutral', true, rand),
      demeanorNote: 'إفادتها موجزة ومركزة على قراءات البنية التحتية.',
      statements: [
        {
          id: 'st-c4',
          text: isFramedAcquittal
            ? `لم تسجل بوابات الخادم دخول أي من موظفي التقنية المشتبه بهم خلال فترة التبريد الحرجة ${t0}–${t3}.`
            : `النظام البيئي التقط حملاً غير عادي على الخادم عند ${t1} مباشرة قبل ظهور التنبيهات الأمنية.`,
          timeMentioned: t1,
        },
      ],
    },
  ];

  const witnessQuestions: Record<string, InterrogationQuestion[]> = {
    'wit-main': [
      {
        id: `q-${caseId}-m1`,
        topic: 'مسار الشبكة',
        question: 'كيف يمكن تفسير مرور الحزم عبر عنوان داخلي موثّق داخل الطابق السابع؟',
        answer: 'الشبكة واسعة وقد تتعرض للتلاعب... لست مسؤولاً عن كل إشارة يظهرها الموجّه.',
        observation: 'يقلل من أهمية تتبع عناوين الـ MAC؛ افحص سجل الموجّه بدقة.',
      },
      {
        id: `q-${caseId}-m2`,
        topic: 'التوقيت التقني',
        question: `أين كنت بالضبط ما بين ${t0} و${t2}؟`,
        answer: 'كنت أنهي مهامي اليومية بعيداً عن غرفة الخوادم ولم أستخدم أي ذاكرة خارجية.',
        observation: 'قارن إجابته بنتيجة تحليل ذاكرة USB وسجل حرارة الغرفة.',
      },
    ],
    'wit-red': [
      {
        id: `q-${caseId}-r1`,
        topic: 'سرعة التوتر',
        question: 'لماذا تبدو متوتراً عند ذكر الرسائل الإلكترونية قبل يومين؟',
        answer: 'هناك أخطاء إدارية صغيرة يخشى كل موظف أن تُفسّر خطأً في تحقيق جنائي!',
        observation: 'قد يكون يخفي إهمالاً شخصياً لا صلة له بالجريمة الأصلية — تحقّق قبل أن تتهمه.',
      },
    ],
    'wit-expert': [
      {
        id: `q-${caseId}-e1`,
        topic: 'مستشعر الحرارة',
        question: 'هل يتطابق ارتفاع حرارة الخادم مع نسخ كمية ضخمة من البيانات؟',
        answer: `نعم، قفزة المعالج عند ${t1} تدل على عملية تصدير واسعة استغرقت أقل من 12 دقيقة.`,
        observation: 'معلومة تقنية محايدة تضبط النافذة الزمنية للجريمة.',
      },
    ],
  };

  const timeline: TimelineEvent[] = [
    { time: 'قبل يومين', event: `فتح رابط تصيّد معزول على هاتف ${redHerring}`, source: 'فحص البريد' },
    { time: t0, event: `خلو المكتب الظاهري وبداية نافذة المراقبة`, source: 'نظام الدخول' },
    { time: t1, event: isFramedAcquittal ? `دخول برمز ${thirdPartyComplainant} وتزييف التحويل` : `بدء تسريب البيانات من محطة ${culprit}`, source: 'سجل الموجّه', isDisputed: true },
    { time: t2, event: `إنشاء ملفات الذاكرة المشفّرة`, source: 'تحليل USB', isDisputed: true },
    { time: t3, event: `اكتشاف التسريب وبدء العزل الأمني`, source: 'غرفة العمليات' },
  ];

  const decisiveEvidenceIds = diff.includeThirdContradiction
    ? ['ev-router', 'ev-usb', 'ev-phish']
    : ['ev-router', 'ev-usb'];

  return {
    title: isFramedAcquittal ? `لغز اختراق ${target.name}` : `تسريب ${target.name}`,
    subtitle: `${target.place} · ${isFramedAcquittal ? 'ادعاء رقمي مريب وتضليل متعمد' : `شبهة إلكترونية مع ${diff.suspectCount} مشتبه بهم`}`,
    location: target.place,
    charge: 'الاختراق الإلكتروني وتسريب بيانات محمية وابتزاز رقمي',
    coverImage: COURT_IMAGES.evidenceDesk,
    briefing: `تعرّض ${target.name} لتسريب خطير (${target.loss}) داخل ${target.place} ما بين ${t1} و${t2}. تشير الأدلة الأولية إلى ${redHerring} بعد فتحه رسالة تصيّد مريبة، لكن مسارات التشفير والـIP قد تخفي حقيقة مختلفة تماماً.`,
    prosecutionClaim: `يطالب الادعاء بتحديد الفاعل الحقيقي أو إعلان البراءة إذا ثبت تلفيق المسار الرقمي ضد المشتبه بهم (${names.join('، ')}).`,
    defenseClaim: 'يؤكد المشتبه بهم أن عناوين الشبكة يمكن تزييفها وأن أي خلاف إداري سابق لا يبرر الإدانة.',
    suspects: suspectPool,
    evidence,
    witnesses,
    timeline,
    witnessQuestions,
    verdictType: isFramedAcquittal ? 'acquit_all' : 'convict_suspect',
    guiltySuspectId: isFramedAcquittal ? undefined : `sus-${culpritIdx}`,
    decisiveEvidenceIds,
    truthTitle: isFramedAcquittal
      ? 'براءة جميع المشتبه بهم — تلاعب رقمي من المبلّغ'
      : `إدانة ${culprit} بتسريب البيانات`,
    truthExplanation: isFramedAcquittal
      ? `أثبت فحص الموجّه وتاريخ إنشاء الذاكرة المشفّرة أن جميع المشتبه بهم أبرياء؛ إذ قام المبلّغ ${thirdPartyComplainant} بتزييف التحويل الداخلي وزرع الذاكرة قبل الحادثة بأربع ساعات للتغطية على خسارته.`
      : `تتبع عنوان الجهاز كشف خروج البيانات من محطة ${culprit} الفعلية، وطابقت البيانات الوصفية للذاكرة المشفّرة حسابه الشخصي. أما ${redHerring} فأخفى فتح رابط تصيّد معزول لا علاقة له بالاختراق.`,
    judicialLesson: isFramedAcquittal
      ? 'لا تنخدع بالبلاغ الأول أو المشتبه الرئيسي؛ تتبع المصدر التقني الحقيقي قد يبرّئ جميع المتهمين.'
      : 'إخفاء خطأ إداري صغير (كرابط تصيّد معزول) لا يعني بالضرورة ارتكاب الجريمة الكبرى؛ افصل بين الشبهة والدليل القاطع.',
    sceneTitle: `${target.place} — غرفة الخوادم والتحقيق الرقمي`,
    sceneDescription:
      'اجمع السجلات الشبكية وذاكرة USB ومراسلات البريد، ثم افحصها مخبرياً لكشف مصدر الاختراق الحقيقي قبل استجواب الشهود.',
  };
}

function buildForgedDocument(ctx: BuildContext): BuiltScenario {
  const { caseId, diff, rand, men, women, day, month } = ctx;
  const docs = [
    { item: 'وصية قصر التلال', place: 'دائرة التوثيق العقاري — الفرع الشمالي', value: '3.2 مليون دينار' },
    { item: 'صك بيع المجمع الطبي', place: 'مكتب كاتب العدل المركزي', value: '2.4 مليون دينار' },
    { item: 'وكالة إدارة الأوقاف التجارية', place: 'سجل الشركات والاستثمار', value: '4.1 مليون دينار' },
  ];
  const docItem = pick(docs, rand);
  const forgedDay = Math.max(1, ((day + 11) % 26) + 1);
  const travelStart = Math.max(1, forgedDay - 1);
  const travelEnd = Math.min(28, forgedDay + 2);
  const dateForged = `${forgedDay} ${month}`;

  const roles = ['الوريث المستفيد', 'كاتبة التوثيق', 'المحامي المساعد', 'موظف الأرشيف'];
  const names = [men[0], women[0], men[1], men[2]].slice(0, diff.suspectCount);
  const culprit = names[0];
  const clerk = names[1];
  const lawyer = names[2];
  const archivist = names[3];

  const suspects: Suspect[] = names.map((name, idx) => ({
    id: `sus-${idx}`,
    name,
    role: roles[idx],
    age: 29 + Math.floor(rand() * 28),
    motiveSummary:
      idx === 0
        ? 'المستفيد الأول والمباشر من نفاذ الوثيقة الجديدة.'
        : idx === 1
        ? 'تغيبّت عن الدوام يوم التوثيق المزعوم وسُجّلت باسمها شكاوى إدارية طفيفة.'
        : idx === 2
        ? 'أعدّ مسودة سابقة للاتفاق لكنها بقيت غير موقّعة.'
        : 'يحمل مفاتيح أرشيف الدفاتر القديمة التي تحوي نماذج أختام.',
    alibiSummary:
      idx === 0
        ? `يقول إنه حضر مع صاحب العلاقة يوم ${dateForged} لتوقيع الوثيقة.`
        : `ينفي أي مشاركة في تحرير النسخة النهائية أو استخدام طابعة المكتب بعد الدوام.`,
    isPrimaryDefendant: idx === 2,
    courtroomStatement:
      idx === 0
        ? `سيدي القاضي، الورقة تحمل توقيعاً وختماً رسمياً من الدائرة، لماذا أُلام إن طعن الخصوم فيها؟`
        : idx === 1
        ? 'تأخرتُ في تسليم سجل الإجازات لأنني راجعت طبيباً خاصاً، لكن لم أختم أي ورقة ذلك اليوم!'
        : 'مهنتي تمنعني من التورط في التزوير؛ افحصوا مصدر الورق ونقاط الطابعة قبل اتهامي.',
  }));

  const evidence: EvidenceItem[] = [
    {
      id: 'ev-microdots',
      code: 'د-1',
      title: 'تحليل نقاط التتبع المجهري للطابعة',
      category: 'تقرير جنائي',
      locationFound: 'مختبر الوثائق المزورة',
      timestamp: 'فحص النسخة الأصلية',
      summary: 'دراسة النقاط الصفراء الدقيقة المخفية داخل صفحات الصك.',
      deepInspectionNote: `تحمل الوثيقة شيفرة طابعة ليزر منزلية مسجلة فاتورة شرائها باسم ${culprit}، ولم تُطبع بأجهزة دائرة التوثيق الرسمية إطلاقاً، كما أظهر فحص الحبر جفافه منذ أقل من 10 أيام فقط.`,
      keyInsight: `الوثيقة طُبعت بطابعة منزلية يملكها ${culprit} بحبر حديث.`,
    },
    {
      id: 'ev-travel',
      code: 'د-2',
      title: 'بيان المعبر الحدودي والفندق',
      category: 'سجل رسمي',
      locationFound: 'هيئة الجوازات والحدود',
      timestamp: `${travelStart} – ${travelEnd} ${month}`,
      summary: 'قائمة مغادرة وعودة الموقّع الأصلي المنسوب إليه الصك.',
      deepInspectionNote: `يثبت الختم الرسمي أن صاحب الصك غادر المدينة يوم ${travelStart} ${month} ولم يعد إلا يوم ${travelEnd} ${month}، ما يجعل توقيعه شخصياً يوم ${dateForged} مستحيلاً قانونياً.`,
      keyInsight: `صاحب الصك كان خارج البلاد يوم ${dateForged} بالكامل.`,
    },
    {
      id: 'ev-gap',
      code: 'د-3',
      title: 'سجل تسلسل أرقام التوثيق',
      category: 'سجل رسمي',
      locationFound: 'خزنة مكتب التوثيق',
      timestamp: `شهر ${month}`,
      summary: 'دفتر الترقيم المتسلسل لكل المعاملات المعتمدة خلال الشهر.',
      deepInspectionNote: `الرقم التسلسلي المطبوع على الصك يعود فعلياً لمعاملة قديمة أُلغيت، لكن الموظفة ${clerk} نسيت تدوين سبب الإلغاء في الهامش رغم غيابها الرسمي بعذر طبي يوم ${dateForged}.`,
      isRedHerring: true,
      keyInsight: `الإهمال الإداري في الدفتر سببه نسيان ${clerk} وليس تواطؤها بالتزوير.`,
    },
    {
      id: 'ev-stamp-press',
      code: 'د-4',
      title: 'وصل مطبعة تجارية للأختام المطاطية',
      category: 'مراسلة',
      locationFound: 'أرشيف حي السوق',
      timestamp: 'بعد تاريخ الصك بأسبوع',
      summary: 'فاتورة دفع لإنتاج ختم يحمل إطاراً مطابقاً لختم الدائرة.',
      deepInspectionNote: `المشتري هو شركة استشارية يديرها ${culprit}، ودُفعت الفاتورة نقداً مع ملاحظة استعجال التسليم قبل جلسة حصر التركة.`,
      keyInsight: `${culprit} طلب تصنيع ختم مطابق لختم الدائرة.`,
    },
  ];

  if (diff.includeExtraEvidence) {
    evidence.push({
      id: 'ev-draft-email',
      code: 'د-5',
      title: 'مسودة بريد إلكتروني سابقة',
      category: 'مراسلة',
      locationFound: `حاسوب ${lawyer}`,
      timestamp: 'قبل شهرين',
      summary: `مسودة عقد قديمة أعدّها ${lawyer} ثم تراجع عنها.`,
      deepInspectionNote: 'صياغة المسودة تختلف في 7 بنود جوهرية عن الصك المزور، ولا تحتوي على أي تلاعب بالتاريخ أو الأرقام.',
      isRedHerring: true,
      keyInsight: `مسودة ${lawyer} قديمة ومشروعة وتختلف عن الوثيقة المزوّرة.`,
    });
  }

  const witnesses: Witness[] = [
    {
      id: 'wit-forger',
      name: culprit,
      role: roles[0],
      credibilityLabel: pickDeceptiveCredibility('culprit', diff.difficultyScore >= 4, rand),
      demeanorNote: 'واثق من صحة أوراقه ويعرضها بجرأة لافتة أمام المنصة.',
      statements: [
        {
          id: 'st-f1',
          text: `جرى طباعة الصك داخل دائرة التوثيق الرسمية أمامي، ولا توجد أي صلة لي بمصدر الورقة أو حبرها.`,
          timeMentioned: dateForged,
          contradictedByEvidenceId: 'ev-microdots',
          requiresDeepInspection: true,
          contradictionReveal: `تتغيّر نبرة ${culprit}: «طابعة منزلي؟! ربما... أعدنا طباعة نسخة احتياطية هناك! لكنني لم أزوّر شيئاً!»`,
          unlockedFactTitle: `ثبوت طباعة الصك بطابعة ${culprit} المنزلية`,
          wrongEvidenceHint: 'راجع التقرير المخبري لنقاط التتبع المجهري للطابعة.',
        },
        {
          id: 'st-f2',
          text: `أقسم أنني رأيت صاحب الصك يوقّع بيده في المكتب يوم ${dateForged} قبل الظهر.`,
          timeMentioned: dateForged,
          contradictedByEvidenceId: 'ev-travel',
          requiresDeepInspection: true,
          contradictionReveal: `يصمت ${culprit} ثم يقر مكسوراً: «نعم... كان مسافراً ذلك اليوم، واستعجلت بتوقيع الوثيقة قبل أن يُحرم نصيبي!»`,
          unlockedFactTitle: `سفر صاحب الصك يدحض شهادة ${culprit}`,
          wrongEvidenceHint: 'تحقق من بيان المعبر الحدودي والفندق لتاريخ التوقيع المزعوم.',
        },
      ],
    },
    {
      id: 'wit-clerk',
      name: clerk,
      role: roles[1],
      credibilityLabel: pickDeceptiveCredibility('red_herring', true, rand),
      demeanorNote: 'مرتبكة وتحاول طمس ثغرة في دفتر الترقيم اليومي.',
      statements: diff.includeThirdContradiction
        ? [
            {
              id: 'st-f3',
              text: 'دفتر الترقيم مكتمل بنسبة مئة بالمئة ولا يوجد أي رقم مُلغى بلا تبرير في هذا الشهر.',
              timeMentioned: month,
              contradictedByEvidenceId: 'ev-gap',
              requiresDeepInspection: true,
              contradictionReveal: `تعترف ${clerk} بأسف: «نسيتُ إثبات سبب إلغاء الرقم لأنني كنت مشغولة بإجازتي الطبية... خطئي إداري بحت ولم أسلّم أحداً ختماً!»`,
              unlockedFactTitle: `إقرار ${clerk} بخطأ إداري في الترقيم لا علاقة له بالتزوير`,
              wrongEvidenceHint: 'افحص سجل تسلسل أرقام التوثيق بدقة.',
            },
          ]
        : [
            {
              id: 'st-f3',
              text: `كنت في إجازة طبية معتمدة يوم ${dateForged} ولم أدخل المبنى إطلاقاً.`,
              timeMentioned: dateForged,
            },
          ],
    },
    {
      id: 'wit-lawyer',
      name: archivist ?? lawyer,
      role: archivist ? roles[3] : roles[2],
      credibilityLabel: pickDeceptiveCredibility('neutral', true, rand),
      demeanorNote: 'يتحدث بهدوء ويعرف لوائح الحفظ والترقيم.',
      statements: [
        {
          id: 'st-f4',
          text: 'الأختام الرسمية تُحفظ داخل خزنة مزدوجة القفل، ولا يُصدر أي ختم من مطبعة تجارية خارجية.',
          timeMentioned: month,
        },
      ],
    },
  ];

  const witnessQuestions: Record<string, InterrogationQuestion[]> = {
    'wit-forger': [
      {
        id: `q-${caseId}-f1`,
        topic: 'تفاصيل التوقيع',
        question: `هل تذكر أين كان صاحب الصك قبل يوم ${dateForged} مباشرة؟`,
        answer: 'لا أتذكر تفاصيل سفره، كل ما أعرفه أنه حضر معي صباح ذلك اليوم للتوقيع.',
        observation: 'قارن ادعاءه ببيان المعبر الحدودي الرسمي.',
      },
      {
        id: `q-${caseId}-f2`,
        topic: 'الأجهزة الخاصة',
        question: 'هل تملك طابعة ليزر حديثة في منزلك أو مكتبك؟',
        answer: 'نعم كأي رجل أعمال، لكنني لا أستعملها في المعاملات العقارية الرسمية.',
        observation: 'افحص نقاط التتبع المجهري على الوثيقة للتثبت من مصدرها.',
      },
    ],
    'wit-clerk': [
      {
        id: `q-${caseId}-c1`,
        topic: 'دفتر الترقيم',
        question: 'هل حدث أي خطأ إداري في إغلاق المعاملات الملغاة هذا الشهر؟',
        answer: 'كلنا بشر وقد يسهو الموظف، لكن الدفتر سليم عموماً ولا علاقة له بأي جريمة.',
        observation: 'راجع سجل الترقيم المتسلسل للتحقق من الفجوات المخفية.',
      },
    ],
  };

  return {
    title: `تزوير ${docItem.item}`,
    subtitle: `${docItem.place} · نزاع على وثيقة بقيمة ${docItem.value}`,
    location: docItem.place,
    charge: 'تزوير محرّر رسمي واستعمال ختم مقلّد والشهادة الزور',
    coverImage: COURT_IMAGES.gavelSeal,
    briefing: `طُعن بصحة ${docItem.item} (${docItem.value}) المؤرخة يوم ${dateForged} في ${docItem.place}. تتشابك الشبهات بين المستفيد المباشر، وكاتبة التوثيق التي أخفت ثغرة بالدفتر، والمحامي الذي أعد مسودة قديمة.`,
    prosecutionClaim: `يطلب الادعاء كشف من اصطنع الوثيقة والختم بين (${names.join('، ')}).`,
    defenseClaim: 'يدفع المتهمون بعدم كفاية الشبهات الإدارية ويطالب كل طرف بفحص الورقة فنياً.',
    suspects,
    evidence,
    witnesses,
    timeline: [
      { time: `${travelStart} ${month}`, event: 'مغادرة صاحب الصك للبلاد', source: 'الجوازات' },
      { time: dateForged, event: 'التاريخ المزعوم للتوقيع داخل الدائرة', source: `إفادة ${culprit}`, isDisputed: true },
      { time: `${travelEnd} ${month}`, event: 'عودة صاحب الصك عبر المعبر الحدودي', source: 'الجوازات' },
      { time: 'بعد أسبوع', event: 'طباعة ختم تجاري مطابق وطبع الوثيقة', source: 'مختبر الوثائق', isDisputed: true },
    ],
    witnessQuestions,
    verdictType: 'convict_suspect',
    guiltySuspectId: 'sus-0',
    decisiveEvidenceIds: diff.includeThirdContradiction
      ? ['ev-microdots', 'ev-travel', 'ev-gap']
      : ['ev-microdots', 'ev-travel'],
    truthTitle: `إدانة ${culprit} بتزوير ${docItem.item}`,
    truthExplanation: `كشف التحليل المجهري أن الوثيقة طُبعت بطابعة ${culprit} المنزلية، وأثبت سجل السفر استحالة وجود صاحب الصك يوم ${dateForged}. كما موّل ${culprit} تصنيع ختم مطابق، بينما كان خطأ ${clerk} في الدفتر إهمالاً إدارياً فقط.`,
    judicialLesson: 'الإهمال الإداري في الأرشفة ليس دليلاً على التزوير؛ الدليل العلمي على الأداة وزمان السفر هما الفيصل.',
    sceneTitle: `${docItem.place} — قاعة التوثيق والأرشيف`,
    sceneDescription:
      'اجمع الوثيقة المطعون فيها وبيان السفر ودفتر الترقيم وفواتير المطابع، ثم واجه التناقضات المخبرية.',
  };
}

function buildArsonOrAccident(ctx: BuildContext): BuiltScenario {
  const { caseId, diff, rand, men, women, baseMin } = ctx;
  const venues = [
    { item: 'مستودع المواد الغذائية', place: 'المنطقة الصناعية الشرقية', loss: '680 ألف دينار' },
    { item: 'مصنع النسيج والتطريز', place: 'طريق المطار القديم', loss: '920 ألف دينار' },
    { item: 'معرض الأثاث الخشبي', place: 'الشارع التجاري الغربي', loss: '510 آلاف دينار' },
  ];
  const venue = pick(venues, rand);
  const isAccident = rand() < 0.35;
  const t0 = fmtTime(baseMin - 40);
  const t1 = fmtTime(baseMin - 10);
  const t2 = fmtTime(baseMin + 5);
  const t3 = fmtTime(baseMin + 28);

  const roles = ['مالك المنشأة', 'مسؤول الصيانة الكهربائية', 'الشريك المنسحب', 'حارس الفترة المسائية'];
  const names = [men[0], men[1], women[0], men[2]].slice(0, diff.suspectCount);
  const owner = names[0];
  const electrician = names[1];
  const partner = names[2];
  const guard = names[3];

  // If arson, culprit is either partner (index 2) or owner (index 0) randomly!
  const arsonCulpritIdx = rand() < 0.5 ? 2 : 0;
  const arsonCulprit = names[arsonCulpritIdx];

  const suspects: Suspect[] = names.map((name, idx) => ({
    id: `sus-${idx}`,
    name,
    role: roles[idx],
    age: 30 + Math.floor(rand() * 27),
    motiveSummary:
      idx === 0
        ? 'رفع سقف بوليصة التأمين قبل شهرين ولديه التزامات موردين.'
        : idx === 1
        ? 'قصّر في صيانة لوحة التوزيع وتوتر عند سؤال الدفاع المدني عن التقرير الدوري.'
        : idx === 2
        ? 'خسر نزاعاً مالياً إثر فسخ الشراكة وافتتح منشأة منافسة.'
        : 'غادر نقطة الحراسة قبل الحريق بدقائق لشراء وجبة سريعة.',
    alibiSummary:
      idx === arsonCulpritIdx && !isAccident
        ? `يدّعي أنه لم يقترب من المنطقة الصناعية منذ الساعة ${t0}.`
        : 'أفاد بوجوده خارج الموقع وقت اندلاع الشرارة الأولى.',
    isPrimaryDefendant: idx === 0,
    courtroomStatement:
      idx === 0
        ? 'بوليصة التأمين غطّت بضاعة حقيقية مستوردة بفواتير جمركية، ولن أحرق تعب عمري!'
        : idx === 1
        ? 'نعم أجّلت فحص القاطع أسبوعاً لضغط العمل... لكنني لم أشعل ناراً متعمدة أبداً!'
        : 'لا علاقة لي بنشوب الحريق، وانتظروا نتائج التحليل الهندسي قبل إصدار أي حكم.',
  }));

  const evidence: EvidenceItem[] = [
    {
      id: 'ev-breaker',
      code: 'د-1',
      title: 'مخطط حمل القواطع الكهربائية',
      category: 'سجل رسمي',
      locationFound: 'وحدة التوزيع الفرعية',
      timestamp: `${t0} – ${t2}`,
      summary: 'تسجيل التيار الكهربائي وانقطاع الدوائر قبل اندلاع الحريق.',
      deepInspectionNote: isAccident
        ? `يكشف التسجيل ذبذبة حرارية مستمرة وتآكل عازل الكابل الرئيسي طوال 40 دقيقة قبل الانفجار عند ${t2} — نمط كلاسيكي لتماس كهربائي عرضي غير مفتعل، دون أي فصل يدوي مسبق.`
        : `تُظهر البيانات أن القاطع الرئيسي فُصل يدوياً لمدة 4 دقائق عند ${t1} قبل اندلاع الحريق ثم أُعيد تشغيله بعد بدء الاشتعال في بؤرة منفصلة عن الكابلات، مما ينفي فرضية التماس العرضي.`,
      keyInsight: isAccident
        ? 'الحريق بدأ بتماس كهربائي تراكمي غير مفتعل وفق مخطط القواطع.'
        : `انقطاع القاطع اليدوي عند ${t1} يثبت وجود فعل بشري متعمد قبل الحريق.`,
    },
    {
      id: 'ev-accel',
      code: 'د-2',
      title: 'مسحة البقايا الكيميائية من بؤرة النار',
      category: 'تقرير جنائي',
      locationFound: 'أرضية الجناح الخلفي',
      timestamp: `جمع العينات ${t3}`,
      summary: 'تحليل غازي للتحقق من وجود مواد مسرّعة للاشتعال.',
      deepInspectionNote: isAccident
        ? 'جميع العينات خالية تماماً من الكيروسين أو البنزين أو أي مسرّع احتراق؛ الآثار الكيميائية ناتجة فقط عن احتراق العازل البلاستيكي والمخزون الطبيعي.'
        : `وُجد أثر صريح لمادة مذيبة صناعية نادرة مسجّلة فاتورة شرائها باسم ${arsonCulprit} قبل الواقعة بأيام، وليست ضمن مواد ${venue.item}.`,
      keyInsight: isAccident
        ? 'المخبر الجنائي يثبت خلو البؤرة من أي مادة حارقة أو مسرّعة.'
        : `تم العثور على مذيب صناعي نادر مرتبط بمشتريات ${arsonCulprit}.`,
    },
    {
      id: 'ev-ins',
      code: 'د-3',
      title: 'ملحق بوليصة التأمين والفواتير',
      category: 'سجل رسمي',
      locationFound: 'شركة التأمين الوطنية',
      timestamp: 'قبل الحادثة بشهرين',
      summary: 'رفع التغطية التأمينية للمنشأة قبل نشوب الحريق.',
      deepInspectionNote: isAccident || arsonCulpritIdx !== 0
        ? 'الزيادة طابقت تماماً شحنة بضاعة جديدة موثقة ببيان جمركي وتحويل بنكي مكتمل، مما يضعف شبهة الاحتيال على التأمين.'
        : `رغم وجود بضاعة حقيقية، حاول ${owner} بيع نصفها سراً قبل الحريق بأسبوع مع إبقاء قيمة التأمين مرتفعة بالكامل!`,
      isRedHerring: isAccident || arsonCulpritIdx !== 0,
      keyInsight:
        isAccident || arsonCulpritIdx !== 0
          ? 'رفع التأمين مبرَّر ببضاعة جديدة موثقة جمركياً.'
          : `${owner} فرّغ نصف البضاعة قبل الحريق مع الإبقاء على كامل مبلغ التأمين.`,
    },
    {
      id: 'ev-maint',
      code: 'د-4',
      title: 'دفتر جولات الصيانة الأسبوعية',
      category: 'سجل رسمي',
      locationFound: 'غرفة الصيانة',
      timestamp: 'الأسبوع السابق للحادثة',
      summary: `توقيع ${electrician} على استكمال فحص القاطع الحراري.`,
      deepInspectionNote: `تاريخ طباعة التقرير ومقارنة توقيت الكاميرا يثبتان أن ${electrician} لم يفتح لوحة الكهرباء فعلياً ووقّع التقرير شكلياً لتفادي اللوم الإداري.`,
      isRedHerring: !isAccident,
      keyInsight: `${electrician} أهمل جولة الصيانة ووقّع تقريراً صورياً.`,
    },
  ];

  if (diff.includeExtraEvidence) {
    evidence.push({
      id: 'ev-camera-fire',
      code: 'د-5',
      title: 'تفريغ كاميرا التقاطع الخارجي',
      category: 'تسجيل أمني',
      locationFound: 'مدخل المنطقة الصناعية',
      timestamp: `${t0} – ${t2}`,
      summary: 'رصد المركبات المتوقفة قرب البوابة الخلفية.',
      deepInspectionNote: isAccident
        ? 'لم تقترب أي مركبة خاصة أو مشتبه به من محيط المنشأة بين إغلاق المساء وبدء انبعاث الدخان.'
        : `تظهر مركبة مطابقة لطراز ولوحة ${arsonCulprit} تتوقف لست دقائق خلف السور عند ${t1} ثم تغادر مسرعة قبل انطلاق الإنذار.`,
      keyInsight: isAccident
        ? 'الكاميرا تنفي وجود أي زائر مشبوه قبل الحريق.'
        : `مركبة ${arsonCulprit} رُصدت خلف السور عند الساعة ${t1}.`,
    });
  }

  const witnesses: Witness[] = [
    {
      id: 'wit-elec',
      name: electrician,
      role: roles[1],
      credibilityLabel: pickDeceptiveCredibility('red_herring', true, rand),
      demeanorNote: 'شديد التوتر ويقاطع الحديث عند ذكر جدول الصيانة الأسبوعي.',
      statements: diff.includeThirdContradiction
        ? [
            {
              id: 'st-a1',
              text: 'فحصت لوحة التوزيع الكهربائية شخصياً الأسبوع الماضي وكانت جميع العوازل سليمة تماماً.',
              timeMentioned: 'الأسبوع الماضي',
              contradictedByEvidenceId: 'ev-maint',
              requiresDeepInspection: true,
              contradictionReveal: `يعترف ${electrician} منكساً رأسه: «أجّلت الفحص لضغط العمل ووقّعت الدفتر شكلياً... خطئي إهمال مهني، لم أشعل أي نار!»`,
              unlockedFactTitle: `إهمال ${electrician} للصيانة الدورية وتوقيعه الصوري`,
              wrongEvidenceHint: 'راجع دفتر جولات الصيانة الأسبوعية بعد فحصه.',
            },
          ]
        : [
            {
              id: 'st-a1',
              text: 'اللوحة الكهربائية قديمة ولم يتوفر وقت كافٍ لتبديل الكابل الرئيسي هذا الشهر.',
              timeMentioned: 'الأسبوع الماضي',
            },
          ],
    },
    {
      id: 'wit-key',
      name: isAccident ? owner : arsonCulprit,
      role: isAccident ? roles[0] : roles[arsonCulpritIdx],
      credibilityLabel: pickDeceptiveCredibility('culprit', diff.difficultyScore >= 4, rand),
      demeanorNote: isAccident
        ? 'منفعل وخائف من خسارة سمعته التجارية أمام شركة التأمين.'
        : 'مفرط في الهدوء ويلقي اللوم بثقة على إهمال الصيانة.',
      statements: isAccident
        ? [
            {
              id: 'st-a2',
              text: `نُقلت الشحنة الجديدة فعلاً قبل تعديل التأمين، لكن الدفاع المدني يدّعي وجود مواد مسرّعة للاشتعال دون فحص كامل.`,
              timeMentioned: t3,
              contradictedByEvidenceId: 'ev-accel',
              requiresDeepInspection: true,
              contradictionReveal: `توضح نتائج المختبر براءة الجميع من الإحراق العمد: المسحات خالية تماماً من المسرّعات الكيميائية!`,
              unlockedFactTitle: 'المختبر ينفي وجود أي مادة مسرّعة للاشتعال',
              wrongEvidenceHint: 'افحص مسحة البقايا الكيميائية من بؤرة النار.',
            },
            {
              id: 'st-a3',
              text: 'أخشى أن أحداً تلاعب بالقاطع الكهربائي يدوياً لإسقاطي في تهمة الاحتيال.',
              timeMentioned: t2,
              contradictedByEvidenceId: 'ev-breaker',
              requiresDeepInspection: true,
              contradictionReveal: 'المخطط الكهربائي يثبت حدوث تماس حراري متدرج استمر 40 دقيقة — أي أنه حادث عرضي بالكامل دون فاعل جنائي!',
              unlockedFactTitle: 'الحادث ناتج عن تماس عرضي متدرج وليس فعلاً جنائياً',
              wrongEvidenceHint: 'راجع مخطط حمل القواطع الكهربائية.',
            },
          ]
        : [
            {
              id: 'st-a2',
              text: 'لا يوجد أي أثر لمواد كيميائية غريبة، والحريق نجم قطعاً عن تماس كهربائي تلقائي.',
              timeMentioned: t2,
              contradictedByEvidenceId: 'ev-accel',
              requiresDeepInspection: true,
              contradictionReveal: `يشحب وجه ${arsonCulprit}: «المذيب الصناعي... اشتريته لمشروع آخر، لا أصدق أنه بقي بعد الحريق!»`,
              unlockedFactTitle: `المسحة الكيميائية تكشف مذيب ${arsonCulprit}`,
              wrongEvidenceHint: 'افحص مسحة البقايا الكيميائية من بؤرة النار مخبرياً.',
            },
            {
              id: 'st-a3',
              text: `لم يقترب أي شخص من القواطع عند الساعة ${t1} قبل اندلاع النيران.`,
              timeMentioned: t1,
              contradictedByEvidenceId: 'ev-breaker',
              requiresDeepInspection: true,
              contradictionReveal: `ينهار ${arsonCulprit}: «فصلت القاطع لأوقف الإنذار وأسكب المذيب... لم أحتمل خسارة الشراكة!»`,
              unlockedFactTitle: `الفصل اليدوي للقاطع عند ${t1} يدحض فرضية التماس`,
              wrongEvidenceHint: 'افحص مخطط حمل القواطع الكهربائية لكشف الفصل اليدوي.',
            },
          ],
    },
    {
      id: 'wit-neutral',
      name: guard ?? partner,
      role: guard ? roles[3] : roles[2],
      credibilityLabel: 'متوسطة',
      demeanorNote: 'هادئ لكنه حريص على تبرئة نفسه من أي تقصير.',
      statements: [
        {
          id: 'st-a4',
          text: isAccident
            ? `شممت رائحة بلاستيك محترق قرابة ${t2} قبل ظهور أي لهب ولم أرَ أي شخص يتسلل للداخل.`
            : `رأيت انطفاءً قصيراً في أضواء الجناح الخلفي عند ${t1} قبل أن تشتعل النار بعشر دقائق.`,
          timeMentioned: isAccident ? t2 : t1,
        },
      ],
    },
  ];

  const witnessQuestions: Record<string, InterrogationQuestion[]> = {
    'wit-elec': [
      {
        id: `q-${caseId}-e1`,
        topic: 'جولة الفحص',
        question: 'هل اختبرت درجة حرارة الكابل الرئيسي فعلياً الأسبوع الماضي؟',
        answer: 'أُجريت المراجعة المعتادة... يعني، لم ألاحظ حينها شيئاً يبدو طارئاً.',
        observation: 'تهرّب واضح؛ راجع دفتر الصيانة للتحقق من صدق توقيعه.',
      },
    ],
    'wit-key': [
      {
        id: `q-${caseId}-k1`,
        topic: 'المسرعات الكيميائية',
        question: 'هل تُخزَّن أي مذيبات صناعية أو مواد مشتعلة داخل الموقع؟',
        answer: 'إطلاقاً، المواد المخزّنة كلها غير قابلة للاشتعال الذاتي.',
        observation: 'قارن هذه الإفادة بنتائج التحليل الكيميائي للعينات.',
      },
    ],
  };

  return {
    title: isAccident ? `حريق ${venue.item} — عمد أم تماس؟` : `حريق ${venue.item}`,
    subtitle: `${venue.place} · خسائر ${venue.loss} ${isAccident ? '(فحص جنائي وهندسي دقيق)' : `مع ${diff.suspectCount} مشتبه بهم`}`,
    location: venue.place,
    charge: 'إضرام النار عمداً والاحتيال على التأمين',
    coverImage: COURT_IMAGES.gavelSeal,
    briefing: `التهمت النيران ${venue.item} في ${venue.place} مخلفة خسائر بقيمة ${venue.loss}. تتوجه الشبهات إلى بوليصة التأمين وإهمال الصيانة، وعلى المحكمة الفصل: هل الحريق جنائي متعمد ومن فاعله، أم أنه حادث عرضي يستوجب تبرئة الجميع؟`,
    prosecutionClaim: `يطلب الادعاء فحص المسؤولية الجنائية بين (${names.join('، ')}) وتحديد ما إذا كان الحادث مفتعلاً.`,
    defenseClaim: 'يؤكد المشتبه بهم أن التقصير الإداري أو زيادة التأمين لا يثبتان جريمة الحرق العمد.',
    suspects,
    evidence,
    witnesses,
    timeline: [
      { time: t0, event: isAccident ? 'بداية ارتفاع حرارة الكابل المتآكل' : 'هدوء المنشأة قبل وقوع التلاعب', source: 'سجل القواطع' },
      { time: t1, event: isAccident ? 'استمرار الذبذبة الكهربائية دون تدخل' : 'فصل القاطع الرئيسي يدوياً لمدة 4 دقائق', source: 'وحدة التوزيع', isDisputed: !isAccident },
      { time: t2, event: 'انطلاق الشرارة الأولى وتفعيل الإنذار', source: 'الدفاع المدني' },
      { time: t3, event: 'جمع المسحات الكيميائية من بؤرة الحريق', source: 'المختبر الجنائي', isDisputed: true },
    ],
    witnessQuestions,
    verdictType: isAccident ? 'acquit_all' : 'convict_suspect',
    guiltySuspectId: isAccident ? undefined : `sus-${arsonCulpritIdx}`,
    decisiveEvidenceIds: diff.includeThirdContradiction
      ? ['ev-breaker', 'ev-accel', 'ev-maint']
      : ['ev-breaker', 'ev-accel'],
    truthTitle: isAccident
      ? 'تبرئة جميع المشتبه بهم — تماس كهربائي عرضي'
      : `إدانة ${arsonCulprit} بإضرام النار عمداً`,
    truthExplanation: isAccident
      ? `أثبت مخطط القواطع ومسحة المختبر أن الحريق ناتج عن تماس كهربائي عرضي غير مفتعل دون أي مسرّعات كيميائية. إهمال ${electrician} مخالفة إدارية لا ترقى إلى جريمة حرق عمد، لذا يتعين تبرئة جميع المتهمين.`
      : `كشف الفصل اليدوي للقاطع عند ${t1} ووجود المذيب الصناعي النادر أن الحريق متعمد نفّذه ${arsonCulprit}، بينما ثبت أن إهمال ${electrician} خطأ إداري منفصل عن الجريمة.`,
    judicialLesson: isAccident
      ? 'لا كل حريق جريمة، ولا كل إهمال إداري قتل أو إحراق عمد؛ إن غياب القصد والأثر الكيميائي يفرض البراءة.'
      : 'قد يجتمع خطأ إداري بريء مع جريمة متعمدة في المكان نفسه؛ ميّز بين المهمل والفاعل العمد.',
    sceneTitle: `${venue.place} — موقع الحريق والتحقيق الهندسي`,
    sceneDescription:
      'اجمع مخطط القواطع الكهربائية ومسحات البؤرة ووثيقة التأمين ودفتر الصيانة لتحديد: هل هو عمد أم قضاء وقدر؟',
  };
}

function buildPoisonMystery(ctx: BuildContext): BuiltScenario {
  const { caseId, diff, rand, men, women, baseMin } = ctx;
  const scenarios = [
    { item: 'عصير الرمان المثلّج', place: 'فيلا العائلة — صالة الضيافة' },
    { item: 'فنجان القهوة التركية', place: 'مكتب رجل الأعمال الخاص' },
    { item: 'حساء العشاء الدافئ', place: 'دار الاستراحة الجبلية' },
  ];
  const sc = pick(scenarios, rand);
  const isAccident = rand() < 0.25;
  const t0 = fmtTime(baseMin - 35);
  const t1 = fmtTime(baseMin - 12);
  const t2 = fmtTime(baseMin);
  const t3 = fmtTime(baseMin + 24);

  const roles = ['رئيس الطهاة', 'الوريث المديون', 'الطبيبة المعالجة', 'المساعد الخاص'];
  const names = [men[0], men[1], women[0], men[2]].slice(0, diff.suspectCount);
  const chef = names[0];
  const heir = names[1];
  const doctor = names[2];
  const assistant = names[3];
  const culpritIdx = diff.suspectCount >= 4 ? 3 : 1;
  const culprit = names[culpritIdx];

  const suspects: Suspect[] = names.map((name, idx) => ({
    id: `sus-${idx}`,
    name,
    role: roles[idx],
    age: 28 + Math.floor(rand() * 29),
    motiveSummary:
      idx === 1
        ? 'طلب سلفة عاجلة من المجني عليه ورُفض طلبه صباح اليوم.'
        : idx === 0
        ? 'كان مسؤولاً مباشراً عن تحضير الضيافة في المطبخ.'
        : idx === 2
        ? 'تغيّرت وصفة الدواء الأسبوع الماضي وتملّكها قلق ظاهر.'
        : 'اكتشف المجني عليه تلاعباً مالياً في مصروفاته المنزلية.',
    alibiSummary:
      idx === culpritIdx && !isAccident
        ? `يقول إنه ظل خارج المطبخ ولم يدخل ممر التقديم عند ${t1}.`
        : 'أفاد بوجوده في الحديقة أو مكتب الاستقبال أثناء تناول الشراب.',
    isPrimaryDefendant: idx === 0,
    courtroomStatement:
      idx === 0
        ? 'أعددتُ الإبريق كاملاً وتذوّقتُ منه بنفسي! لو كان السم بالداخل لسقطت قبله!'
        : idx === culpritIdx
        ? 'كنت أمرّ بالممر لحمل الملفات، لا أدري شيئاً عن أي قطرات أو دواء.'
        : 'التزموا بتقرير السموم وتوقيت الامتصاص في الدم قبل اتهام أي شخص.',
  }));

  const evidence: EvidenceItem[] = [
    {
      id: 'ev-tox',
      code: 'د-1',
      title: 'تقرير منحنى الامتصاص والسموم',
      category: 'شهادة طبية',
      locationFound: 'مستشفى المدينة التخصصي',
      timestamp: `تحليل ${t3}`,
      summary: 'قياس تركيز المادة الضارة في الدم مقارنة بوقت تناول المشروب.',
      deepInspectionNote: isAccident
        ? `النتيجة حاسمة: لا يوجد سم صناعي! بل تفاعل دوائي خطير بين مسكّن جديد تناوله الضحية بنفسه عند ${t0} وعلاج الضغط المعتاد، بينما خلا ${sc.item} من أي مادة مضافة.`
        : `منحنى الامتصاص يثبت أن المادة أُضيفت مباشرة إلى كأس الضحية بين ${t1} و${t2} فقط (وليس في الإبريق الرئيسي)، ما يبرّئ ${chef} تماماً.`,
      keyInsight: isAccident
        ? 'الأعراض سببها تفاعل دوائي عرضي ولا وجود لأي تسميم في الشراب.'
        : `المادة السامة وُضعت بالكأس وحده بين ${t1} و${t2} وليس في الإبريق.`,
    },
    {
      id: 'ev-pharmacy',
      code: 'د-2',
      title: 'سجل الصيدلية ووصفة الصرف',
      category: 'سجل رسمي',
      locationFound: 'صيدلية الحي الرئيسي',
      timestamp: 'قبل الواقعة بأربعة أيام',
      summary: 'دفتر صرف المهدئات القوية والمركبات عالية التركيز.',
      deepInspectionNote: isAccident
        ? 'الضحية بنفسه اشترى المسكّن من صيدلية أخرى دون إبلاغ طبيبته المعالجة بتناوله مع دواء الضغط القديم.'
        : `سُجّل صرف عبوة مطابقة تماماً للمادة المكتشفة باسم وتوقيع ${culprit} رغم إنكاره التعامل مع الصيدلية.`,
      keyInsight: isAccident
        ? 'الضحية اشترى الدواء المتعارض بنفسه دون علم أحد.'
        : `عبوة المادة السامة صُرفت رسمياً باسم ${culprit}.`,
    },
    {
      id: 'ev-kitchen',
      code: 'د-3',
      title: 'سجل ممر تقديم الضيافة',
      category: 'تسجيل أمني',
      locationFound: 'حساس الباب الداخلي',
      timestamp: `${t0} – ${t2}`,
      summary: 'توقيت عبور الموظفين والضيوف قرب صينية الضيافة.',
      deepInspectionNote: isAccident
        ? 'لم يُسجل أي توقف غير عادي قرب الصينية؛ وحده الطاهي عبر بها مباشرة من المطبخ إلى الطاولة.'
        : `عبر ${culprit} إلى الممر عند ${t1} وبقي لمدة 48 ثانية بجانب الصينية المتروكة قبل وصولها للضحية، ولم يعبر ${chef} إلا قبل ذلك.`,
      keyInsight: isAccident
        ? 'لا وجود لأي تلاعب أو وقوف مريب قرب صينية الضيافة.'
        : `دخول ${culprit} الممر عند ${t1} يتطابق تماماً مع نافذة وضع السم.`,
    },
    {
      id: 'ev-debt',
      code: 'د-4',
      title: 'رسالة طلب سلفة قديمة',
      category: 'مراسلة',
      locationFound: 'مكتب الضحية',
      timestamp: 'قبل أسبوع',
      summary: `رسالة حادة من ${heir} يطلب فيها مساعدة مالية عاجلة.`,
      deepInspectionNote: isAccident || culpritIdx !== 1
        ? `ردّ الضحية بموافقة مبدئية بعد ثلاثة أيام وأرفق شيكاً مؤجلاً، مما ينفي وجود دافع انتقامي لدى ${heir}.`
        : `رفض الضحية السلفة نهائياً وتوعد بحرمان ${heir} من إدارة المشاريع، ما يعزز الدافع.`,
      isRedHerring: isAccident || culpritIdx !== 1,
      keyInsight:
        isAccident || culpritIdx !== 1
          ? `خلاف ${heir} حول السلفة حُلّ ودياً قبل الحادثة.`
          : `رفض السلفة شكّل دافعاً مالياً مباشراً لدى ${heir}.`,
    },
  ];

  if (diff.includeExtraEvidence) {
    evidence.push({
      id: 'ev-chart',
      code: 'د-5',
      title: 'ملف المتابعة الطبية للضحية',
      category: 'شهادة طبية',
      locationFound: 'عيادة الطبيبة المعالجة',
      timestamp: 'آخر زيارة قبل 10 أيام',
      summary: 'جدول الأدوية المصرح بها والتحذيرات الغذائية.',
      deepInspectionNote: `الوصفة التي كتبتها ${doctor} سليمة تماماً ومتوافقة علمياً، لكنها أغفلت تحذير المريض شفهياً من مسكنات خارجية مما جعلها متوترة أثناء الاستجواب.`,
      isRedHerring: true,
      keyInsight: 'الوصفة الطبية الرسمية سليمة وتبرّئ الطبيبة.',
    });
  }

  const witnesses: Witness[] = [
    {
      id: 'wit-suspect',
      name: isAccident ? doctor : culprit,
      role: isAccident ? roles[2] : roles[culpritIdx],
      credibilityLabel: pickDeceptiveCredibility('culprit', diff.difficultyScore >= 4, rand),
      demeanorNote: 'يحافظ على هدوء لافت، لكنه يتجنب الحديث عن الصيدلية.',
      statements: isAccident
        ? [
            {
              id: 'st-p1',
              text: 'أخشى أن المشروب احتوى مادة سامة وُضعت في المطبخ وأدت إلى الإغماء المباشر.',
              timeMentioned: t2,
              contradictedByEvidenceId: 'ev-tox',
              requiresDeepInspection: true,
              contradictionReveal: 'تقرير السموم يبرّئ المشروب تماماً ويكشف أن السبب تفاعل دوائي عرضي من أدوية الضحية!',
              unlockedFactTitle: 'المشروب خالٍ من السم والتفاعل دوائي عرضي',
              wrongEvidenceHint: 'افحص تقرير منحنى الامتصاص والسموم مخبرياً.',
            },
            {
              id: 'st-p2',
              text: 'المريض لم يشترِ أي مسكنات خارجية خارج إشرافي المباشر هذا الأسبوع.',
              timeMentioned: 'قبل الحادثة',
              contradictedByEvidenceId: 'ev-pharmacy',
              requiresDeepInspection: true,
              contradictionReveal: 'يُظهر سجل الصيدلية أن المريض اشترى المسكّن بنفسه دون إخبار الطبيبة — لا توجد جريمة!',
              unlockedFactTitle: 'شراء المريض للدواء المتعارض بنفسه',
              wrongEvidenceHint: 'راجع سجل الصيدلية ووصفة الصرف.',
            },
          ]
        : [
            {
              id: 'st-p1',
              text: 'لم أشترِ أي مهدئات أو مستحضرات طبية قوية من صيدلية الحي طوال الشهر.',
              timeMentioned: 'قبل 4 أيام',
              contradictedByEvidenceId: 'ev-pharmacy',
              requiresDeepInspection: true,
              contradictionReveal: `يرتبك ${culprit}: «اشتريتُها لنفسي فقط بسبب الأرق... لم أتوقع مطابقة تركيزها في الكأس!»`,
              unlockedFactTitle: `شراء ${culprit} للمادة المطابقة للسم`,
              wrongEvidenceHint: 'راجع سجل الصيدلية ووصفة الصرف.',
            },
            {
              id: 'st-p2',
              text: `لم أدخل ممر الضيافة ولم أقترب من الصينية بين ${t1} و${t2} أبداً.`,
              timeMentioned: `${t1} – ${t2}`,
              contradictedByEvidenceId: 'ev-kitchen',
              requiresDeepInspection: true,
              contradictionReveal: `ينهار ${culprit}: «توقفتُ أقل من دقيقة... لم أقصد القتل، أردت فقط إفقاده الوعي لأخفي الأوراق!»`,
              unlockedFactTitle: `حساس الممر يثبت وقوف ${culprit} قرب الصينية`,
              wrongEvidenceHint: 'افحص سجل ممر تقديم الضيافة.',
            },
          ],
    },
    {
      id: 'wit-chef',
      name: chef,
      role: roles[0],
      credibilityLabel: pickDeceptiveCredibility('red_herring', true, rand),
      demeanorNote: 'منفعل ويشعر بأن أصابع الاتهام تتجه نحوه أولاً.',
      statements: diff.includeThirdContradiction && !isAccident
        ? [
            {
              id: 'st-p3',
              text: 'لم أترك صينية الضيافة في الممر ثانية واحدة منذ صبّ المشروب وحتى وصوله للطاولة.',
              timeMentioned: t1,
              contradictedByEvidenceId: 'ev-kitchen',
              requiresDeepInspection: true,
              contradictionReveal: `يتراجع ${chef}: «تركتها دقيقة واحدة فقط لأطفئ الفرن... خشيتُ أن أُطرد إن اعترفت بإهمالي!»`,
              unlockedFactTitle: `${chef} أخفى ترك الصينية خوفاً من اللوم`,
              wrongEvidenceHint: 'راجع سجل حساس ممر تقديم الضيافة.',
            },
          ]
        : [
            {
              id: 'st-p3',
              text: `أعددتُ ${sc.item} في إبريق واحد وقدّمتُه لبقية الضيوف دون أن يشتكي أحد منهم.`,
              timeMentioned: t0,
            },
          ],
    },
    {
      id: 'wit-doc',
      name: isAccident ? heir : doctor,
      role: isAccident ? roles[1] : roles[2],
      credibilityLabel: 'متوسطة',
      demeanorNote: 'يتحدث بوقار ويركز على الأعراض السريرية.',
      statements: [
        {
          id: 'st-p4',
          text: isAccident
            ? 'لاحظتُ أنه تناول قرصاً من علبة جديدة داخل مكتبه قبل أن يُصبَّ له المشروب.'
            : 'الأعراض تشير إلى مادة عالية التركيز يظهر أثرها بعد نحو ربع ساعة من الابتلاع.',
          timeMentioned: t0,
        },
      ],
    },
  ];

  const witnessQuestions: Record<string, InterrogationQuestion[]> = {
    'wit-suspect': [
      {
        id: `q-${caseId}-s1`,
        topic: 'الوصول للممر',
        question: `أين كنت عند الساعة ${t1} قبل سقوط الضحية؟`,
        answer: 'كنت مشغولاً بالاتصال الهاتفي أو مراجعة الأوراق بعيداً عن ممر الضيافة.',
        observation: 'راجع سجل ممر تقديم الضيافة وقارنه بساعة الامتصاص الطبي.',
      },
    ],
    'wit-chef': [
      {
        id: `q-${caseId}-c1`,
        topic: 'سلسلة التقديم',
        question: 'هل مرّ أحدٌ بالقرب من الصينية قبل دخولها إلى صالة الضيوف؟',
        answer: 'الممر هادئ عادة، ولا يفترض أن يتوقف أحدٌ عند الطاولة الجانبية.',
        observation: 'إجابة غير جازمة؛ تحقّق من حساس الباب الداخلي.',
      },
    ],
  };

  return {
    title: isAccident ? `إغماء غامض — ${sc.item}` : `تسميم ${sc.item}`,
    subtitle: `${sc.place} · ${isAccident ? 'اشتباه جنائي أم خطأ دوائي؟' : `تحقيق سموم مع ${diff.suspectCount} مشتبه بهم`}`,
    location: sc.place,
    charge: 'الشروع بالقتل العمد باستخدام مادة سامة',
    coverImage: COURT_IMAGES.heroBanner,
    briefing: `سقط صاحب ${sc.place} فاقداً الوعي عقب تناول ${sc.item} قرابة ${t2}. رغم إنقاذه في المستشفى، كشفت التحاليل أعراض تسمم حادة؛ هل وضع أحد المشتبه بهم السمّ، أم وقع حادث طبي عرضي؟`,
    prosecutionClaim: `يطلب الادعاء تحديد الفاعل بين (${names.join('، ')}) أو تبرئتهم عند ثبوت عدم وجود جريمة.`,
    defenseClaim: 'يصرّ كل مشتبه على براءته ويدفع بأن التحقيق الطبي لم يكتمل.',
    suspects,
    evidence,
    witnesses,
    timeline: [
      { time: t0, event: 'إعداد المشروب وتناول الدواء المعتاد', source: 'سجل المنزل' },
      { time: t1, event: isAccident ? 'غياب أي عبور مريب قرب الصينية' : `وقوف ${culprit} قرب صينية الضيافة`, source: 'حساس الممر', isDisputed: !isAccident },
      { time: t2, event: `تناول ${sc.item} وظهور الأعراض`, source: 'صالة الضيافة' },
      { time: t3, event: 'تحليل السموم ومنحنى الامتصاص', source: 'المستشفى', isDisputed: true },
    ],
    witnessQuestions,
    verdictType: isAccident ? 'acquit_all' : 'convict_suspect',
    guiltySuspectId: isAccident ? undefined : `sus-${culpritIdx}`,
    decisiveEvidenceIds:
      diff.includeThirdContradiction && !isAccident
        ? ['ev-tox', 'ev-pharmacy', 'ev-kitchen']
        : ['ev-tox', 'ev-pharmacy'],
    truthTitle: isAccident
      ? 'براءة جميع المشتبه بهم — تفاعل دوائي عرضي'
      : `إدانة ${culprit} بمحاولة التسميم`,
    truthExplanation: isAccident
      ? 'كشف تقرير السموم وسجل الصيدلية أن الشراب كان خالياً من السم وأن الحالة نتجت عن تفاعل دوائي بين مسكّن اشتراه المريض بنفسه ودوائه اليومي.'
      : `ثبت أن السم وُضع في الكأس وحده وليس في الإبريق، وأكد سجل الصيدلية شراء ${culprit} للمادة المطابقة، بينما رصد حساس الممر وقوفه قرب الصينية عند ${t1}.`,
    judicialLesson: isAccident
      ? 'لا تحكم بالإدانة لمجرد وجود أعراض خطيرة؛ التحقق الطبي قد يكشف أن الكارثة بلا جريمة.'
      : 'طابق بين توقيت الامتصاص في الدم، ونافذة الفرصة في الممر، ومصدر المادة الكيميائية.',
    sceneTitle: `${sc.place} — صالة الضيافة وممر المطبخ`,
    sceneDescription:
      'اجمع تقرير السموم وسجل الصيدلية وحساس الممر وملف المتابعة الطبية قبل الجزم بوجود جريمة.',
  };
}

function buildEmbezzlement(ctx: BuildContext): BuiltScenario {
  const { caseId, diff, rand, men, women, baseMin } = ctx;
  const orgs = [
    { item: 'صندوق نقابة المهندسين', place: 'المبنى الإداري المركزي', loss: '760 ألف دينار' },
    { item: 'حسابات مؤسسة النقل البحري', place: 'إدارة الخزينة — الطابق الرابع', loss: '1.3 مليون دينار' },
    { item: 'وقفية الرعاية الصحية', place: 'مكتب الإدارة المالية', loss: '540 ألف دينار' },
  ];
  const org = pick(orgs, rand);
  const t0 = fmtTime(baseMin - 20);
  const t1 = fmtTime(baseMin + 4);
  const t2 = fmtTime(baseMin + 15);

  const roles = ['المدير المالي', 'مسؤولة المشتريات', 'المدقق الداخلي', 'أمين الصندوق'];
  const names = [men[0], women[0], men[1], men[2]].slice(0, diff.suspectCount);
  const culpritIdx = 2; // auditor! unexpected twist!
  const culprit = names[culpritIdx];
  const procurement = names[1];
  const director = names[0];

  const suspects: Suspect[] = names.map((name, idx) => ({
    id: `sus-${idx}`,
    name,
    role: roles[idx],
    age: 31 + Math.floor(rand() * 25),
    motiveSummary:
      idx === 0
        ? 'يملك صلاحية الاعتماد النهائي ويمر بأزمة عقارية شخصية.'
        : idx === 1
        ? 'وقّعت فواتير موردين متكررين وتجنبت توضيح علاقتها بأحدهم.'
        : idx === 2
        ? 'شخصية مرموقة ومؤتمنة على إغلاق الدفاتر دون رقابة ثانية.'
        : 'يحمل رمز الدخول الاحتياطي للخزينة منذ سنتين.',
    alibiSummary:
      idx === culpritIdx
        ? `يدّعي أنه كان خارج المبنى قبل ${t0} ولم يفوّض أي تحويل ليلي.`
        : 'ينفي علمه بالشركة الوهمية التي استقبلت الحوالة.',
    isPrimaryDefendant: idx === 0,
    courtroomStatement:
      idx === culpritIdx
        ? 'بصفتي المدقق الداخلي، أنا من كشف الفجوة المالية! كيف أسرق ثم أبلّغ عنها؟'
        : idx === 1
        ? 'صحيح أن أحد الموردين قريب لي، لكن بضاعته وصلت بالكامل ومختومة في المخازن!'
        : 'يجب تتبع جهاز التوقيع الإلكتروني (Token) لمعرفة من مرّر الحوالة ليلاً.',
  }));

  const evidence: EvidenceItem[] = [
    {
      id: 'ev-token',
      code: 'د-1',
      title: 'سجل جهاز التوقيع البنكي (SWIFT Token)',
      category: 'تسجيل أمني',
      locationFound: 'بوابة التحويلات الدولية',
      timestamp: `${t1} – ${t2}`,
      summary: 'بيان رقمي يكشف رمز الجهاز الذي وقّع الحوالة الليلية.',
      deepInspectionNote: `لم يُستخدم جهاز ${director}، بل استُخدم الجهاز الاحتياطي المسلَّم سراً إلى المدقق ${culprit} من داخل المبنى عند ${t1} برغم ادعائه المغادرة.`,
      keyInsight: `الحوالة الليلية وُقّعت بجهاز المدقق ${culprit} عند الساعة ${t1}.`,
    },
    {
      id: 'ev-ledger',
      code: 'د-2',
      title: 'مقارنة الدفتر المزدوج والحساب المستفيد',
      category: 'سجل رسمي',
      locationFound: 'خادم المحاسبة المشفّر',
      timestamp: 'تدقيق ربع سنوي',
      summary: 'كشف حسابات الشركة الوهمية المستلمة للمبلغ المختلس.',
      deepInspectionNote: `بيان السجل التجاري يثبت أن الشركة الوسيطة مسجّلة بتوكيل بنكي يعود إلى صهر ${culprit}، وتلقّت 4 تحويلات مجزأة مطابقة لنفس نمط تقارير التدقيق.`,
      keyInsight: `الحساب الوهمي المستفيد يعود لعائلة المدقق ${culprit}.`,
    },
    {
      id: 'ev-supplier',
      code: 'د-3',
      title: 'فواتير المشتريات ومحضر الاستلام',
      category: 'سجل رسمي',
      locationFound: 'مخازن المؤسسة',
      timestamp: 'الشهر الماضي',
      summary: `عقود أبرمتها ${procurement} مع شركة يملكها أحد أقاربها.`,
      deepInspectionNote: `رغم المخالفة الإدارية لعدم الإفصاح عن القرابة، تطابق أوزان وأختام الاستلام كامل القيمة المدفوعة، وليست هي الشركة الوهمية المستلمة للمبلغ المختلس.`,
      isRedHerring: true,
      keyInsight: `مخالفة ${procurement} تضارب مصالح إداري لا صلة له بالاختلاس الليلي.`,
    },
    {
      id: 'ev-biometric',
      code: 'د-4',
      title: 'بصمة الدخول لطابق الخزينة',
      category: 'تسجيل أمني',
      locationFound: 'مصعد الإدارة',
      timestamp: `${t0} – ${t2}`,
      summary: 'قراءة البصمة الرقمية لمن صعدوا بعد انتهاء الدوام.',
      deepInspectionNote: `صعد ${culprit} الساعة ${t0} عبر مصعد الخدمة ومكث 24 دقيقة — نفس الفترة التي خرجت فيها الحوالة الدولية.`,
      keyInsight: `${culprit} كان فعلياً داخل الطابق وقت تنفيذ التحويل.`,
    },
  ];

  if (diff.includeExtraEvidence) {
    evidence.push({
      id: 'ev-mortgage',
      code: 'د-5',
      title: 'كشف حساب قرض المدير المالي',
      category: 'سجل رسمي',
      locationFound: 'البنك التجاري',
      timestamp: 'آخر 6 أشهر',
      summary: `سجل أقساط متأخرة على ${director}.`,
      deepInspectionNote: `تمت إعادة جدولة القرض رسمياً بضمان عقار عائلي قبل شهر، ولم يدخل حسابه أي تحويل مشبوه.`,
      isRedHerring: true,
      keyInsight: `أزمة ${director} المالية سُوّيت بقرض بنكي نظامي.`,
    });
  }

  const witnesses: Witness[] = [
    {
      id: 'wit-auditor',
      name: culprit,
      role: roles[2],
      credibilityLabel: pickDeceptiveCredibility('culprit', true, rand),
      demeanorNote: 'يبدو الأكثر نزاهة وثقة، ويجيب بصيغة قانونية محترفة.',
      statements: [
        {
          id: 'st-e1',
          text: `لم أوقّع أي حوالة ليلية، ولا أملك أصلاً أي جهاز تحويل دولي مرتبط بحساب ${org.item}.`,
          timeMentioned: `${t1} – ${t2}`,
          contradictedByEvidenceId: 'ev-token',
          requiresDeepInspection: true,
          contradictionReveal: `يتبدد هدوء ${culprit}: «نعم كان لدي جهاز احتياطي... لم أتوقع أن يحتفظ النظام بالرقم التسلسلي للتوقيع!»`,
          unlockedFactTitle: `جهاز التوقيع الخاص بـ${culprit} نفّذ الحوالة`,
          wrongEvidenceHint: 'افحص سجل جهاز التوقيع البنكي (SWIFT Token).',
        },
        {
          id: 'st-e2',
          text: 'ليست لي أو لأي من أقاربي أي صلة تجارية بالشركات الخارجية المستفيدة من التحويلات.',
          timeMentioned: 'ربع سنوي',
          contradictedByEvidenceId: 'ev-ledger',
          requiresDeepInspection: true,
          contradictionReveal: `يقرّ ${culprit} باستسلام: «استخدمت موقعي لأمرّر تحويلات مجزأة باسم شركة صهري ثم أُخفيها في التدقيق!»`,
          unlockedFactTitle: 'كشف صلة المدقق بالشركة الوهمية المستفيدة',
          wrongEvidenceHint: 'راجع مقارنة الدفتر المزدوج والحساب المستفيد.',
        },
      ],
    },
    {
      id: 'wit-proc',
      name: procurement,
      role: roles[1],
      credibilityLabel: pickDeceptiveCredibility('red_herring', true, rand),
      demeanorNote: 'متوترة وتتهرب من ذكر هوية أحد الموردين المحليين.',
      statements: diff.includeThirdContradiction
        ? [
            {
              id: 'st-e3',
              text: 'جميع العقود التي وقّعتها كانت مع جهات أجنبية مستقلة لا تربطني بأي منها قرابة عائلية.',
              timeMentioned: 'الشهر الماضي',
              contradictedByEvidenceId: 'ev-supplier',
              requiresDeepInspection: true,
              contradictionReveal: `تعترف ${procurement}: «نعم أحد الموردين قريب لي، وأخطأت بعدم الإفصاح... لكنه سلّم البضاعة كاملة ولا علاقة لي بالتحويلات الخارجية!»`,
              unlockedFactTitle: `${procurement} أخفت تضارب مصالح إداري فقط`,
              wrongEvidenceHint: 'افحص فواتير المشتريات ومحضر الاستلام.',
            },
          ]
        : [
            {
              id: 'st-e3',
              text: `سُلّمت كافة المشتريات المحلية بأختام المخزن، والتحويلات الدولية خارج صلاحياتي تماماً.`,
              timeMentioned: 'الشهر الماضي',
            },
          ],
    },
    {
      id: 'wit-dir',
      name: director,
      role: roles[0],
      credibilityLabel: 'متوسطة',
      demeanorNote: 'غاضب من توجيه أصابع الاتهام نحوه لكنه يسلّم كل السجلات.',
      statements: [
        {
          id: 'st-e4',
          text: `جهازي البنكي بقي داخل خزنتي المغلقة، وسمعت أن شخصاً صعد للمكتب ليلاً عند ${t0}.`,
          timeMentioned: t0,
        },
      ],
    },
  ];

  const witnessQuestions: Record<string, InterrogationQuestion[]> = {
    'wit-auditor': [
      {
        id: `q-${caseId}-a1`,
        topic: 'التحقق المالي',
        question: 'هل يستطيع المدقق الاحتفاظ بنسخة احتياطية من أداة التوقيع البنكي؟',
        answer: 'نظرياً لا يجوز إلا بتفويض قديم... لكن لم أستعمل شيئاً خارج ساعات العمل.',
        observation: 'راجع سجل SWIFT وبصمة المصعد بعد الدوام.',
      },
    ],
    'wit-proc': [
      {
        id: `q-${caseId}-p1`,
        topic: 'الموردون',
        question: 'لماذا لم تُفصحي عن علاقتك بأحد الموردين في نموذج النزاهة؟',
        answer: 'أخشى أن يُساء فهم ذلك... لكنني متأكدة من وصول كل البضائع.',
        observation: 'مخالفة إدارية محتملة — ميّز بينها وبين الاختلاس الليلي.',
      },
    ],
  };

  return {
    title: `اختلاس ${org.item}`,
    subtitle: `${org.place} · فقدان ${org.loss} بتحويلات دولية ليلية`,
    location: org.place,
    charge: 'الاختلاس المالي وغسل الأموال واستغلال المنصب',
    coverImage: COURT_IMAGES.evidenceDesk,
    briefing: `اختفى مبلغ ${org.loss} من ${org.item} عبر تحويلات ليلية مجزأة إلى حساب خارجي. اتجهت الشبهات سريعاً للمدير المالي المديون ومسؤولة المشتريات، لكن من كان يملك القدرة على إخفاء الأثر في الدفاتر؟`,
    prosecutionClaim: `يطالب الادعاء بمحاسبة المختلس الحقيقي بين (${names.join('، ')}).`,
    defenseClaim: 'يطلب الدفاع التمييز بين الضائقة المالية الشخصية أو تضارب المصالح وبين الاختلاس الفعلي.',
    suspects,
    evidence,
    witnesses,
    timeline: [
      { time: t0, event: `صعود ${culprit} بالبصمة لطابق الخزينة`, source: 'مصعد الإدارة', isDisputed: true },
      { time: t1, event: 'توقيع الحوالة الدولية بالجهاز الاحتياطي', source: 'بوابة SWIFT', isDisputed: true },
      { time: t2, event: 'إخفاء القيد داخل الدفتر المزدوج', source: 'سجل المحاسبة' },
    ],
    witnessQuestions,
    verdictType: 'convict_suspect',
    guiltySuspectId: `sus-${culpritIdx}`,
    decisiveEvidenceIds: diff.includeThirdContradiction
      ? ['ev-token', 'ev-ledger', 'ev-supplier']
      : ['ev-token', 'ev-ledger'],
    truthTitle: `إدانة المدقق الداخلي ${culprit}`,
    truthExplanation: `استغل المدقق ${culprit} ثقة المؤسسة وحظي بمظهر النزاهة لتوقيع تحويلات ليلية عبر الجهاز الاحتياطي نحو شركة وهمية يملكها صهره. أما أزمة ${director} ومخالفة ${procurement} فلم يرتبطا بالاختلاس.`,
    judicialLesson: 'قد يكون المراقب هو الجاني الأخطر؛ لا تمنح الحصانة لأحد بناءً على منصبه أو مظهره الوقور.',
    sceneTitle: `${org.place} — الخزينة وسجلات التدقيق`,
    sceneDescription:
      'اجمع سجل SWIFT ومقارنة الدفاتر وفواتير المشتريات وبصمات الدخول لكشف مصدر الاختلاس الحقيقي.',
  };
}

function buildHitAndRun(ctx: BuildContext): BuiltScenario {
  const { caseId, diff, rand, men, women, baseMin } = ctx;
  const sites = [
    { item: 'الجسر الشرقي', place: 'تقاطع الجسر الشرقي — مسار الخروج' },
    { item: 'كورنيش الميناء', place: 'شارع الميناء البحري' },
    { item: 'النفق الشمالي', place: 'مدخل النفق الشمالي المظلم' },
  ];
  const site = pick(sites, rand);
  const t0 = fmtTime(baseMin - 18);
  const t1 = fmtTime(baseMin);
  const t2 = fmtTime(baseMin + 14);
  const t3 = fmtTime(baseMin + 35);

  const roles = ['سائق سيارة دفع رباعي', 'صاحبة مركبة فضية', 'موظف توصيل ليلي', 'مالك ورشة السمكرة'];
  const names = [men[0], women[0], men[1], men[2]].slice(0, diff.suspectCount);
  const culpritIdx = 1; // female driver with calm alibi!
  const culprit = names[culpritIdx];
  const suvDriver = names[0];
  const courier = names[2];

  const suspects: Suspect[] = names.map((name, idx) => ({
    id: `sus-${idx}`,
    name,
    role: roles[idx],
    age: 24 + Math.floor(rand() * 28),
    motiveSummary:
      idx === 0
        ? 'مرّ بنفس الشارع بعد الحادث بدقائق وحُجزت مركبته لخدش قديم في المصد.'
        : idx === 1
        ? 'تقود مركبة بلون نادر وتم دفع فاتورة إصلاح سريعة في اليوم التالي.'
        : idx === 2
        ? 'يُعرف بتجاوزه للسرعة وقد شوهد يفر مسرعاً من نفق قريب.'
        : 'استلم مركبة مصدومة ليلاً دون تسجيل رقم اللوحة في دفتر الورشة.',
    alibiSummary:
      idx === culpritIdx
        ? `تؤكد أنها كانت في منزلها منذ ${t0} وأن سيارتها لم تتعرض لأي حادث.`
        : 'أفاد بأنه مرّ بالشارع قبل أو بعد التوقيت الحرج للحادث.',
    isPrimaryDefendant: idx === 0,
    courtroomStatement:
      idx === 0
        ? 'الخدش في سيارتي قديم ومثبَّت في صورة تأمينية قبل شهر، لم أصطدم بأحد!'
        : idx === culpritIdx
        ? 'أنا قائدة حذرة للغاية ولم أمرّ من ذلك الطريق تلك الليلة، ربما أخطأ الشهود بلون المركبة.'
        : 'التزموا بتقرير الطلاء وطول آثار الكبح؛ الكاميرات وحدها لا تكفي في الظلام.',
  }));

  const evidence: EvidenceItem[] = [
    {
      id: 'ev-paint',
      code: 'د-1',
      title: 'تحليل طيفي لرقائق الطلاء المعدني',
      category: 'تقرير جنائي',
      locationFound: 'موقع الاصطدام على الرصيف',
      timestamp: `جمع العينات ${t3}`,
      summary: 'مقارنة كيميائية لرقائق طلاء سقطت من المركبة الفارّة.',
      deepInspectionNote: `التحليل الطيفي يطابق طلاء «لؤلؤي رمادي معدني» ثلاثي الطبقات لا يتوفر إلا في طراز سيارة ${culprit}، بينما يختلف كيميائياً عن طلاء مركبة ${suvDriver}.`,
      keyInsight: `رقائق الطلاء تطابق سيارة ${culprit} حصراً.`,
    },
    {
      id: 'ev-cell',
      code: 'د-2',
      title: 'سجل برج الاتصالات ومسار الكاميرا',
      category: 'تسجيل أمني',
      locationFound: 'برج المراقبة المروري',
      timestamp: `${t0} – ${t2}`,
      summary: 'تحركات الهواتف الخلوية وانعكاس الضوء على واجهة متجر مقابل.',
      deepInspectionNote: `التقط برج ${site.item} إشارة هاتف ${culprit} تتحرك بسرعة عالية عند ${t1} ثم تتوقف 90 ثانية قرب موقع الحادث قبل الانطلاق مباشرة نحو ورشة إصلاح جانبية.`,
      keyInsight: `إشارة هاتف ${culprit} كانت فوق نقطة الحادث تماماً عند ${t1}.`,
    },
    {
      id: 'ev-suv',
      code: 'د-3',
      title: 'صورة معاينة تأمينية قديمة لسيارة الدفع الرباعي',
      category: 'سجل رسمي',
      locationFound: 'ملف التأمين الشامل',
      timestamp: 'قبل الحادث بـ 26 يوماً',
      summary: `معاينة مصوّرة لخدش أمامي على مركبة ${suvDriver}.`,
      deepInspectionNote: `المقارنة المليمترية تثبت أن الخدش موجود بالكامل في صورة التأمين المؤرخة قبل شهر، ولا يطابق ارتفاع الإصابة في الحادث.`,
      isRedHerring: true,
      keyInsight: `خدش سيارة ${suvDriver} قديم وموثق قبل الحادث.`,
    },
    {
      id: 'ev-bodyshop',
      code: 'د-4',
      title: 'إيصال استبدال مصدّ أمامي نقداً',
      category: 'مراسلة',
      locationFound: 'ورشة إصلاح بالحي الجنوبي',
      timestamp: 'صباح اليوم التالي',
      summary: 'طلب إصلاح عاجل ودفع نقدي مضاعف لتجنب تسجيل اللوحة.',
      deepInspectionNote: `التحويل المصاحب لوصف الضرر وموعد السحب يؤكدان دفع ${culprit} للمبلغ لإخفاء كسر المصد وتبديل الزجاج الأمامي.`,
      keyInsight: `${culprit} استبدلت مصدّ سيارتها فجراً ودفعَت نقداً لإخفاء الحادث.`,
    },
  ];

  if (diff.includeExtraEvidence) {
    evidence.push({
      id: 'ev-skid',
      code: 'د-5',
      title: 'قياس آثار الكبح وعرض الإطارات',
      category: 'تقرير جنائي',
      locationFound: 'مسرب الطوارئ بالشارع',
      timestamp: `قياس ${t3}`,
      summary: 'تحديد قاعدة العجلات والمسافة من علامات الاحتكاك.',
      deepInspectionNote: `عرض المسار (1.54 م) يطابق فئة السيارات السيدان الصغيرة كمركبة ${culprit} وينفي تماماً تورط دراجة ${courier} أو مركبة ${suvDriver} العريضة.`,
      keyInsight: 'أثر الإطار ينفي الدفع الرباعي والتوصيل ويطابق سيارة سيدان.',
    });
  }

  const witnesses: Witness[] = [
    {
      id: 'wit-culprit',
      name: culprit,
      role: roles[culpritIdx],
      credibilityLabel: pickDeceptiveCredibility('culprit', true, rand),
      demeanorNote: 'هادئة ومقنعة، لكنها تتجنب ذكر وجهتها صباح اليوم التالي.',
      statements: [
        {
          id: 'st-h1',
          text: `لم أمرّ قرب ${site.item} إطلاقاً عند ${t1}، وهاتفي بقي في منزلي طوال المساء.`,
          timeMentioned: t1,
          contradictedByEvidenceId: 'ev-cell',
          requiresDeepInspection: true,
          contradictionReveal: `تتلعثم ${culprit}: «كنت أعبر الشارع مسرعة... ولم أكن أركز في الطريق، أصبت بالذعر فهربت!»`,
          unlockedFactTitle: `برج الاتصالات يكشف مرور ${culprit} عند ${t1}`,
          wrongEvidenceHint: 'راجع سجل برج الاتصالات ومسار الكاميرا.',
        },
        {
          id: 'st-h2',
          text: 'سيارتي سليمة تماماً ولم أراجع أي ورشة إصلاح أو أستبدل أي جزء من الطلاء.',
          timeMentioned: 'اليوم التالي',
          contradictedByEvidenceId: 'ev-bodyshop',
          requiresDeepInspection: true,
          contradictionReveal: `تُطرق ${culprit} باكية: «دفعتُ نقداً لأخفي كسر المصد... ندمت كثيراً لكنني خفت من السجن!»`,
          unlockedFactTitle: 'إثبات إصلاح السيارة سراً بعد الحادث',
          wrongEvidenceHint: 'افحص إيصال استبدال المصدّ الأمامي.',
        },
      ],
    },
    {
      id: 'wit-suv',
      name: suvDriver,
      role: roles[0],
      credibilityLabel: pickDeceptiveCredibility('red_herring', true, rand),
      demeanorNote: 'غاضب ومتحفز وقد أخفى سبب قيادته السريعة تلك الليلة.',
      statements: diff.includeThirdContradiction
        ? [
            {
              id: 'st-h3',
              text: 'مركبتي لم تتعرض لأي صدمة أو خدش أمامي طوال العام الماضي، وهي بحالة الوكالة.',
              timeMentioned: 'العام الماضي',
              contradictedByEvidenceId: 'ev-suv',
              requiresDeepInspection: true,
              contradictionReveal: `يُقرّ ${suvDriver}: «هناك خدش قديم سبّبته في موقف ضيق... أخفيته خوفاً من اتهامي، لكنه ليس من هذا الحادث!»`,
              unlockedFactTitle: `${suvDriver} أخفى خدشاً قديماً موثقاً بالتأمين`,
              wrongEvidenceHint: 'راجع صورة المعاينة التأمينية القديمة.',
            },
          ]
        : [
            {
              id: 'st-h3',
              text: `الخدش الموجود على مركبتي موثّق في التأمين قبل أسابيع ولا صلة لي بالحادث.`,
              timeMentioned: 'قبل شهر',
            },
          ],
    },
    {
      id: 'wit-third',
      name: courier ?? 'شاهد عيان عابر',
      role: roles[2],
      credibilityLabel: 'متوسطة',
      demeanorNote: 'مضطرب بسبب الظلام وسرعة المشهد.',
      statements: [
        {
          id: 'st-h4',
          text: `سمعت صوت كبح مفاجئ عند ${t1} وشاهدت مصابيح مركبة متوسطة تنعطف مسرعة نحو الجنوب.`,
          timeMentioned: t1,
        },
      ],
    },
  ];

  const witnessQuestions: Record<string, InterrogationQuestion[]> = {
    'wit-culprit': [
      {
        id: `q-${caseId}-h1`,
        topic: 'مسار السيارة',
        question: 'هل غادرتِ حيّك السكني في المساء أو في الصباح الباكر؟',
        answer: 'بقيت في المنزل مساءً، ولم أُخرج السيارة إلا في وقت متأخر من صباح اليوم التالي.',
        observation: 'قارن إجابتها ببرج الاتصالات وإيصال ورشة الإصلاح.',
      },
    ],
    'wit-suv': [
      {
        id: `q-${caseId}-s1`,
        topic: 'حالة المصد',
        question: 'ما سبب وجود خدش واضح على مقدمة سيارتك؟',
        answer: 'موقف بسيط قديم... ويمكن التحقق من ذلك بسهولة في شركة التأمين.',
        observation: 'افحص ملف التأمين للتحقق من عمر الخدش.',
      },
    ],
  };

  return {
    title: `حادث الفرار في ${site.item}`,
    subtitle: `${site.place} · إصابة خطيرة وفرار السائق في الظلام`,
    location: site.place,
    charge: 'الدهس والفرار من موقع الحادث وعدم إسعاف المصاب',
    coverImage: COURT_IMAGES.witnessStand,
    briefing: `تعرض عابر طريق لإصابة بالغة في ${site.place} عند ${t1} ولاذ السائق بالفرار. وُجه الاتهام الأولي إلى ${suvDriver} بسبب خدش على مقدمة سيارته، غير أن آثار الطلاء والكبح قد تحكي قصة أخرى.`,
    prosecutionClaim: `يطلب الادعاء تحديد السائق الحقيقي بين (${names.join('، ')}) اعتماداً على الفيزياء والمختبر.`,
    defenseClaim: 'يطالب المتهمون بمطابقة الطلاء وآثار الإطارات بدلاً من الشبهات البصرية الليلية.',
    suspects,
    evidence,
    witnesses,
    timeline: [
      { time: t0, event: 'رصد انطلاق حركة السيارات في المسرب', source: 'الكاميرا المرورية' },
      { time: t1, event: `وقوع الاصطدام وتوقف إشارة هاتف ${culprit}`, source: 'برج الاتصالات', isDisputed: true },
      { time: t2, event: 'هروب المركبة باتجاه الورش الجنوبية', source: 'شهادة العابر' },
      { time: 'صباحاً', event: `استبدال مصدّ مركبة ${culprit} نقداً`, source: 'ورشة الإصلاح', isDisputed: true },
    ],
    witnessQuestions,
    verdictType: 'convict_suspect',
    guiltySuspectId: `sus-${culpritIdx}`,
    decisiveEvidenceIds: diff.includeThirdContradiction
      ? ['ev-paint', 'ev-cell', 'ev-suv']
      : ['ev-paint', 'ev-cell'],
    truthTitle: `إدانة ${culprit} بحادث الدهس والفرار`,
    truthExplanation: `طابقت رقائق الطلاء الثلاثي وعرض الإطارات سيارة ${culprit} حصراً، كما أثبت برج الاتصالات وجودها عند ${t1} ثم إصلاحها للمصدّ نقداً صباحاً، بينما كان خدش ${suvDriver} قديماً وموثقاً بالتأمين.`,
    judicialLesson: 'الشبهة الظاهرية السريعة (كخدش قديم) قد تُضلّل القاضي؛ القياسات الجنائية الدقيقة هي الفيصل في حوادث الطرق.',
    sceneTitle: `${site.place} — معاينة الطريق وآثار الكبح`,
    sceneDescription:
      'اجمع رقائق الطلاء وسجل الأبراج وصورة التأمين القديمة وإيصال الورشة لكشف المركبة الفارّة.',
  };
}

function buildLockedRoomHeist(ctx: BuildContext): BuiltScenario {
  const { caseId, diff, rand, men, women, baseMin } = ctx;
  const galleries = [
    { item: 'مخطوطة التاج الأندلسي', place: 'متحف الفن القديم — القاعة الزجاجية', value: '1.9 مليون دينار' },
    { item: 'ماسة النجم الشرقي', place: 'معرض المجوهرات الملكية', value: '2.7 مليون دينار' },
    { item: 'تمثال البرونز الفينيقي', place: 'قاعة الآثار المغلقة', value: '1.5 مليون دينار' },
  ];
  const g = pick(galleries, rand);
  const t0 = fmtTime(baseMin - 22);
  const t1 = fmtTime(baseMin);
  const t2 = fmtTime(baseMin + 12);

  const roles = ['مدير المعرض', 'خبيرة الترميم', 'مهندس التكييف والصيانة', 'ضابط الأمن الداخلي'];
  const names = [men[0], women[0], men[1], men[2]].slice(0, diff.suspectCount);
  const culpritIdx = 2; // HVAC engineer!
  const culprit = names[culpritIdx];
  const restorer = names[1];
  const director = names[0];

  const suspects: Suspect[] = names.map((name, idx) => ({
    id: `sus-${idx}`,
    name,
    role: roles[idx],
    age: 29 + Math.floor(rand() * 27),
    motiveSummary:
      idx === 0
        ? 'يتولى إدارة المعرض ويملك الشيفرة الرئيسية للقفل المزدوج.'
        : idx === 1
        ? 'تتعامل مباشرة مع القطعة الأصلية وأعدت نسخة تعليمية مطابقة قبل شهر.'
        : idx === 2
        ? 'صمّم مسالك التهوية العلوية ويمتلك مفاتيح صالة السطح غير المراقَبة.'
        : 'يشرف على إنذار المحيط الذي انطلق في الجناح المقابل لتشتيت الانتباه.',
    alibiSummary:
      idx === culpritIdx
        ? `يقول إنه كان في استراحة الموظفين بالطابق الأول ولم يصعد للسطح أبداً.`
        : 'أفاد ببقائه خارج القاعة المغلقة منذ إغلاق المساء.',
    isPrimaryDefendant: idx === 1,
    courtroomStatement:
      idx === 1
        ? 'صنعتُ النسخة المقلدة لأغراض العرض التدريبي وبإذن مكتوب من الإدارة! القطعة كانت أصلية حين فحصتها!'
        : idx === culpritIdx
        ? 'القاعة مغلقة بإحكام ولا يمكن لأحد دخولها دون فتح الباب الرئيسي، وأنا لا أملك رمزه!'
        : 'راجعوا مستشعر الوزن والتهوية العلوية، فالإنذار الكاذب لم يكن صدفة.',
  }));

  const evidence: EvidenceItem[] = [
    {
      id: 'ev-weight',
      code: 'د-1',
      title: 'مخطط مستشعر الوزن والرطوبة بالخزانة',
      category: 'سجل رسمي',
      locationFound: 'قاعدة العرض الزجاجية',
      timestamp: `${t0} – ${t2}`,
      summary: 'تسجيل مستمر لوزن القطعة وتغيرات الهواء داخل الخزانة المغلقة.',
      deepInspectionNote: `يسجل المخطط استبدالاً سريعاً للقطعة عند ${t1} (تذبذب -240 جم خلال 3 ثوانٍ) بالتزامن مع هبوط مفاجئ في رطوبة الهواء من السقف، وليس عبر فتح الباب الرئيسي.`,
      keyInsight: `الاستبدال تم عند ${t1} عبر تيار هوائي من السقف دون فتح الباب.`,
    },
    {
      id: 'ev-hvac',
      code: 'د-2',
      title: 'فحص مجرى التكييف العلوي وبقايا الغبار',
      category: 'تقرير جنائي',
      locationFound: 'سقف القاعة الزجاجية',
      timestamp: `معاينة ${t2}`,
      summary: 'تحليل آثار الاحتكاك والحبال الدقيقة داخل فتحات التهوية.',
      deepInspectionNote: `شبكة المجرى فُكّت بمفتاح سداسي خاص مسجل حصراً ضمن عدة صيانة ${culprit}، وعُثر داخلها على خيط من قماش سترته الواقية.`,
      keyInsight: `المجرى العلوي فُكّ بمفتاح ${culprit} وبقي فيه أثر سترته.`,
    },
    {
      id: 'ev-replica',
      code: 'د-3',
      title: 'تصريح صنع النسخة التدريبية',
      category: 'سجل رسمي',
      locationFound: 'مكتب الترميم',
      timestamp: 'قبل 28 يوماً',
      summary: `طلب قديم لصنع نسخة مقلّدة قدمته ${restorer}.`,
      deepInspectionNote: `التصريح مختوم رسمياً من مجلس المتحف، لكن ${restorer} احتفظت بالنسخة في خزنة غير مؤمنة فسهل أخذها واستبدالها.`,
      isRedHerring: true,
      keyInsight: `النسخة التدريبية صنعت بإذن رسمي؛ خطأ ${restorer} كان ضعف حفظها فقط.`,
    },
    {
      id: 'ev-uv',
      code: 'د-4',
      title: 'أثر الصبغة الأمنية فوق البنفسجية',
      category: 'تقرير جنائي',
      locationFound: 'إطار القاعدة والحقيبة',
      timestamp: 'فحص الأشعة',
      summary: 'مسح لصبغة غير مرئية تغطي حواف القطعة الأصلية.',
      deepInspectionNote: `الصبغة تفاعلت إيجابياً على قفاز صيانة عُثر عليه داخل صندوق أدوات ${culprit} في غرفة التكييف، وتغيبت تماماً عن أيدي بقية المشتبه بهم.`,
      keyInsight: `الصبغة الأمنية غير المرئية تطابق قفاز ${culprit} وحده.`,
    },
  ];

  if (diff.includeExtraEvidence) {
    evidence.push({
      id: 'ev-decoy',
      code: 'د-5',
      title: 'سجل الإنذار الكاذب بالجناح الغربي',
      category: 'تسجيل أمني',
      locationFound: 'لوحة التحكم المركزية',
      timestamp: t0,
      summary: 'انطلاق إنذار الدخان بالجناح المقابل قبل السرقة بدقائق.',
      deepInspectionNote: 'انطلق الإنذار بعد إدخال قطعة قطن مشبعة بالبخار داخل حساس التكييف المرتبط بغرفة السطح لتشتيت الحراس.',
      isRedHerring: true,
      keyInsight: 'الإنذار الكاذب أُطلق لتشتيت الأمن من غرفة التكييف.',
    });
  }

  const witnesses: Witness[] = [
    {
      id: 'wit-hvac',
      name: culprit,
      role: roles[2],
      credibilityLabel: pickDeceptiveCredibility('culprit', true, rand),
      demeanorNote: 'يستخف بنظرية السرقة من السقف ويدعو المحكمة للتركيز على النسخة التدريبية.',
      statements: [
        {
          id: 'st-l1',
          text: 'شبكات التهوية العلوية ضيقة ومختومة ولا يمكن فتحها إلا بتصريح هندسي خاص.',
          timeMentioned: t1,
          contradictedByEvidenceId: 'ev-hvac',
          requiresDeepInspection: true,
          contradictionReveal: `يرتبك ${culprit}: «نعم... فككتها للمعاينة العاجلة، لكنني لم ألمس القطعة الأصلية!»`,
          unlockedFactTitle: `ثبوت فك ${culprit} لشبكة التهوية العلوية`,
          wrongEvidenceHint: 'راجع فحص مجرى التكييف العلوي وبقايا الغبار.',
        },
        {
          id: 'st-l2',
          text: 'ليس على أدواتي أو قفازاتي أي أثر يربطني بملمس القطعة الأصلية.',
          timeMentioned: t2,
          contradictedByEvidenceId: 'ev-uv',
          requiresDeepInspection: true,
          contradictionReveal: `يُطرق ${culprit} مستسلماً: «تسللتُ عبر المجرى بعد إطلاق الإنذار الكاذب... لم أعلم بوجود الصبغة غير المرئية!»`,
          unlockedFactTitle: `الصبغة الأمنية تثبت ملامسة ${culprit} للقطعة`,
          wrongEvidenceHint: 'افحص دليل الصبغة الأمنية فوق البنفسجية.',
        },
      ],
    },
    {
      id: 'wit-rest',
      name: restorer,
      role: roles[1],
      credibilityLabel: pickDeceptiveCredibility('red_herring', true, rand),
      demeanorNote: 'مرتبكة بشدة بسبب ترك النسخة المقلدة خارج الخزنة المحكمة.',
      statements: diff.includeThirdContradiction
        ? [
            {
              id: 'st-l3',
              text: 'النسخة التدريبية بقيت مقفلة داخل خزنتي الفولاذية طوال الشهر ولم أترك مفتاحها مع أحد.',
              timeMentioned: 'الشهر الماضي',
              contradictedByEvidenceId: 'ev-replica',
              requiresDeepInspection: true,
              contradictionReveal: `تعترف ${restorer}: «تركتها على رف مفتوح بعد العرض... خشيتُ العقوبة، لكنني بريئة من السرقة!»`,
              unlockedFactTitle: `${restorer} أهملت حفظ النسخة التدريبية فقط`,
              wrongEvidenceHint: 'راجع تصريح صنع النسخة التدريبية.',
            },
          ]
        : [
            {
              id: 'st-l3',
              text: 'أعددت النسخة بإذن الإدارة الرسمي، ولا أملك أي وصول إلى سقف القاعة.',
              timeMentioned: t1,
            },
          ],
    },
    {
      id: 'wit-dir',
      name: director,
      role: roles[0],
      credibilityLabel: 'متوسطة',
      demeanorNote: 'جاد وقلق على سمعة المتحف أمام الرأي العام.',
      statements: [
        {
          id: 'st-l4',
          text: `باب القاعة الرئيسي لم يُفتح إلكترونياً طوال الليل، ومع ذلك فُقدت القطعة بين ${t0} و${t2}.`,
          timeMentioned: t1,
        },
      ],
    },
  ];

  const witnessQuestions: Record<string, InterrogationQuestion[]> = {
    'wit-hvac': [
      {
        id: `q-${caseId}-v1`,
        topic: 'مفاتيح السطح',
        question: 'من يملك المفاتيح السداسية الخاصة بفك مجاري التهوية فوق القاعة؟',
        answer: 'هي معي بحكم عملي، لكن المجرى مقفل ولا يتسع للاستخدام غير الرسمي.',
        observation: 'راجع فحص مجرى التكييف ومستشعر الرطوبة.',
      },
    ],
    'wit-rest': [
      {
        id: `q-${caseId}-r1`,
        topic: 'حفظ النسخة',
        question: 'هل تأكدتِ من قفل الخزنة على النسخة المقلدة قبل يوم الحادثة؟',
        answer: 'أظن... يعني، تركتها في مكتب الترميم بعد انتهاء التمرين.',
        observation: 'تقصير في الحفظ قد يكون سهل سرقتها من الفاعل الحقيقي.',
      },
    ],
  };

  return {
    title: `سرقة ${g.item}`,
    subtitle: `${g.place} · لغز الغرفة المغلقة (${g.value})`,
    location: g.place,
    charge: 'السطو على قطعة محمية داخل غرفة مغلقة وخيانة الأمانة',
    coverImage: COURT_IMAGES.heroBanner,
    briefing: `اختفت ${g.item} (${g.value}) من داخل ${g.place} واستُبدلت بنسخة تدريبية رغم بقاء الباب الرئيسي مغلقاً طوال الليل. تشير الأنظار نحو خبيرة الترميم، لكن كيف دخلت النسخة المقلدة وخرجت القطعة؟`,
    prosecutionClaim: `يطلب الادعاء حل لغز الغرفة المغلقة وتحديد الجاني بين (${names.join('، ')}).`,
    defenseClaim: 'تدفع خبيرة الترميم بأن صنع النسخة كان رسمياً وأن البحث يجب أن يتجه نحو مداخل القاعة الخفية.',
    suspects,
    evidence,
    witnesses,
    timeline: [
      { time: t0, event: 'انطلاق إنذار الدخان الكاذب بالجناح المقابل', source: 'الأمن الداخلي' },
      { time: t1, event: 'تذبذب الوزن والرطوبة داخل الخزانة الزجاجية', source: 'مستشعر القاعدة', isDisputed: true },
      { time: t2, event: 'اكتشاف الاستبدال وفحص مجرى التكييف العلوي', source: 'المختبر الجنائي', isDisputed: true },
    ],
    witnessQuestions,
    verdictType: 'convict_suspect',
    guiltySuspectId: `sus-${culpritIdx}`,
    decisiveEvidenceIds: diff.includeThirdContradiction
      ? ['ev-hvac', 'ev-uv', 'ev-replica']
      : ['ev-hvac', 'ev-uv'],
    truthTitle: `إدانة مهندس التكييف ${culprit}`,
    truthExplanation: `استغل ${culprit} مجاري التهوية العلوية وأطلق إنذاراً كاذباً لتشتيت الأمن ثم استبدل القطعة بالنسخة المقلدة. أثبت فحص المفتاح السداسي وخيط السترة والصبغة فوق البنفسجية تورطه الكامل.`,
    judicialLesson: 'في جرائم الغرف المغلقة، انظر دائماً خارج الباب الرئيسي؛ المخارج الخفية والآثار المادية تكشف الحيلة.',
    sceneTitle: `${g.place} — القاعة الزجاجية ومجاري التهوية`,
    sceneDescription:
      'اجمع مخطط الوزن والرطوبة وفحص التكييف وتصريح النسخة التدريبية وأثر الصبغة فوق البنفسجية.',
  };
}

function buildFramedInnocent(ctx: BuildContext): BuiltScenario {
  const { caseId, diff, rand, men, women, baseMin } = ctx;
  const casesList = [
    { item: 'حقيبة المجوهرات الملكية', place: 'جناح الضيافة الفاخرة', value: '840 ألف دينار' },
    { item: 'سندات الخزانة الحاملية', place: 'مكتب الصرافة الدولي', value: '1.1 مليون دينار' },
    { item: 'أقراط اللؤلؤ العتيقة', place: 'معرض التحف الشرقية', value: '620 ألف دينار' },
  ];
  const sc = pick(casesList, rand);
  const t0 = fmtTime(baseMin - 28);
  const t1 = fmtTime(baseMin);
  const t2 = fmtTime(baseMin + 16);

  const roles = ['الموظف الموقوف', 'مساعدته في الاستقبال', 'موظفة الأرشفة', 'السائق المناوب'];
  const names = [men[0], women[0], women[1], men[1]].slice(0, diff.suspectCount);
  const complainant = men[3];
  const framed = names[0];
  const colleague = names[1];

  const suspects: Suspect[] = names.map((name, idx) => ({
    id: `sus-${idx}`,
    name,
    role: roles[idx],
    age: 25 + Math.floor(rand() * 20),
    motiveSummary:
      idx === 0
        ? 'اتهمه المبلِّغ مباشرة بعد رسالة نصية منسوبة له ومبلغ مالي عابر.'
        : idx === 1
        ? 'ساعدته في تسليم الطرد الصباحي وتبدو قلقة من التورط.'
        : 'موجودة بالمبنى في نفس اليوم دون حجة غياب أولية كاملة.',
    alibiSummary: `غادر المشتبه به الموقع قبل الساعة ${t0} ولديه إثبات مستقل بعيد عن الجناح.`,
    isPrimaryDefendant: idx === 0,
    courtroomStatement:
      idx === 0
        ? `سيدي القاضي، لم أرسل تلك الرسالة ولم أتسلم أي حقيبة عند ${t1}! هذه تهمة ملفقة لإخفاء خسارة حقيقية!`
        : 'نشعر بالخوف لأن الشهادة ضدنا منسقة، نرجو فحص مصدر الرسالة وسجل الاستلام الأصلي.',
  }));

  const evidence: EvidenceItem[] = [
    {
      id: 'ev-sms-meta',
      code: 'د-1',
      title: 'بيانات الخادم للرسالة النصية المزعومة',
      category: 'مراسلة',
      locationFound: 'شركة الاتصالات',
      timestamp: t1,
      summary: `رسالة اعتراف منسوبة لـ${framed} قُدّمت كدليل رئيسي ضد المتهمين.`,
      deepInspectionNote: `بيانات البوابة الرقمية تكشف أن الرسالة أُرسلت من تطبيق تزييف رقم (Spoofer) دفع اشتراكه ببطاقة ائتمانية تخص المبلِّغ ${complainant} نفسه، وليس من شريحة ${framed}.`,
      keyInsight: `الرسالة المنسوبة للمتهم مُزيّفة ومدفوعة ببطاقة المبلِّغ ${complainant}.`,
    },
    {
      id: 'ev-receipt-lab',
      code: 'د-2',
      title: 'فحص محضر التسليم وتوقيت الإضافة',
      category: 'تقرير جنائي',
      locationFound: 'درج الاستقبال',
      timestamp: `مؤرخ ${t2}`,
      summary: `محضر يزعم توقيع ${framed} و${colleague} على استلام ${sc.item}.`,
      deepInspectionNote: `يكشف الفحص المجهري أن أسماء المتهمين أُضيفت لاحقاً بطبقة حبر مختلفة فوق توقيع قديم ممحُوّ، بينما تُثبت ورقة الكربون السفلية أن ${complainant} وقّع الاستلام وحده صباحاً!`,
      keyInsight: `أسماء المتهمين زُوّرت فوق إيصال وقّعه المبلّغ ${complainant} بنفسه.`,
    },
    {
      id: 'ev-alibi-cctv',
      code: 'د-3',
      title: 'فاتورة وكاميرا صيدلية الضاحية',
      category: 'تسجيل أمني',
      locationFound: 'الضاحية الغربية',
      timestamp: `${t0} – ${t2}`,
      summary: `وجود ${framed} خارج المدينة وقت وقوع السرقة المزعومة.`,
      deepInspectionNote: `تظهر الكاميرا ${framed} يبتاع وصفة طبية بعيداً بـ 12 كيلومتراً عند ${t1} تماماً، ما ينفي وجوده في ${sc.place}.`,
      keyInsight: `حجة غياب ${framed} ثابتة بالكاميرا بعيداً عن مسرح الحادث.`,
    },
    {
      id: 'ev-planted',
      code: 'د-4',
      title: 'بطاقة دخول ملقاة قرب الخزنة',
      category: 'أداة مادية',
      locationFound: 'الممر المؤدي للخزنة',
      timestamp: `عُثر عليها ${t2}`,
      summary: `بطاقة احتياطية مسجلة باسم ${colleague}.`,
      deepInspectionNote: `البطاقة معطّلة إلكترونياً منذ 3 أشهر ولا تفتح أي باب، ولم تحمل بصمات ${colleague}، بل بصمة قفاز واحد يخص غرفة ${complainant}.`,
      isRedHerring: true,
      keyInsight: 'البطاقة معطّلة ووُضعت عمداً لتضليل المحكمة.',
    },
  ];

  const witnesses: Witness[] = [
    {
      id: 'wit-accuser',
      name: complainant,
      role: 'صاحب البلاغ والمدير المسؤول',
      credibilityLabel: pickDeceptiveCredibility('culprit', true, rand),
      demeanorNote: 'يُظهر تعاطفاً مبالغاً فيه ويصرّ على أن الرسالة النصية تحسم القضية.',
      statements: [
        {
          id: 'st-fr1',
          text: `وصلتني رسالة نصية من هاتف ${framed} عند ${t1} يلمّح فيها لنيته أخذ ${sc.item}.`,
          timeMentioned: t1,
          contradictedByEvidenceId: 'ev-sms-meta',
          requiresDeepInspection: true,
          contradictionReveal: `يتراجع ${complainant} مذعوراً: «أنا... لم أتصور أن يُفحص خادم الرسائل! اشتريتُ التطبيق لأصرف الأنظار عن عجز الخزنة!»`,
          unlockedFactTitle: `ثبوت تزييف ${complainant} للرسالة النصية`,
          wrongEvidenceHint: 'افحص بيانات الخادم للرسالة النصية المزعومة.',
        },
        {
          id: 'st-fr2',
          text: `لم أستلم ${sc.item} صباح اليوم، وإيصال الاستلام موقّع بيد ${framed} و${colleague}.`,
          timeMentioned: t2,
          contradictedByEvidenceId: 'ev-receipt-lab',
          requiresDeepInspection: true,
          contradictionReveal: `ينهار ${complainant}: «أضفتُ اسميهما على المحضر بعد أن رهنتُ القطعة لسداد ديوني... جميع الموظفين أبرياء!»`,
          unlockedFactTitle: `تزوير محضر التسليم وتبرئة جميع المتهمين`,
          wrongEvidenceHint: 'راجع الفحص المجهري لمحضر التسليم.',
        },
      ],
    },
    {
      id: 'wit-colleague',
      name: colleague,
      role: roles[1],
      credibilityLabel: pickDeceptiveCredibility('red_herring', true, rand),
      demeanorNote: 'خائفة ومرتبكة لعثور الشرطة على بطاقتها القديمة قرب الخزنة.',
      statements: diff.includeThirdContradiction
        ? [
            {
              id: 'st-fr3',
              text: 'بطاقتي الاحتياطية ما زالت فعالة في حقيبتي ولم أفقدها منذ تعيينني في الشركة.',
              timeMentioned: 'قبل الحادثة',
              contradictedByEvidenceId: 'ev-planted',
              requiresDeepInspection: true,
              contradictionReveal: `توضح ${colleague} بدموعها: «أبلغت عن ضياعها قبل 3 أشهر وعُطّلت... خفت أن تتهموني بها!»`,
              unlockedFactTitle: `بطاقة ${colleague} معطّلة ومُلقاة لتضليل التحقيق`,
              wrongEvidenceHint: 'افحص البطاقة الملقاة قرب الخزنة مخبرياً.',
            },
          ]
        : [
            {
              id: 'st-fr3',
              text: `شهدت خروج ${framed} قبل ${t0} متجهاً إلى الصيدلية، وكانت الخزنة مقفلة.`,
              timeMentioned: t0,
            },
          ],
    },
    {
      id: 'wit-neutral',
      name: names[2] ?? 'شاهد الصيدلية',
      role: roles[2],
      credibilityLabel: 'مرتفعة',
      demeanorNote: 'هادئة ومتمسكة بتفاصيل التوقيت.',
      statements: [
        {
          id: 'st-fr4',
          text: `لم نرَ أياً من الموظفين يدخل جناح ${complainant} بعد الساعة ${t0}.`,
          timeMentioned: t0,
        },
      ],
    },
  ];

  const witnessQuestions: Record<string, InterrogationQuestion[]> = {
    'wit-accuser': [
      {
        id: `q-${caseId}-a1`,
        topic: 'الرسالة المزعومة',
        question: 'هل تحققت من رقم المرسل الفعلي للرسالة التي قدّمتها للمحكمة؟',
        answer: 'يظهر اسم الموظف على الشاشة، وهذا يكفي لاتهامه ولا داعي لتعطيل الوقت!',
        observation: 'إصرار مريب على منع الفحص التقني للرسالة.',
      },
      {
        id: `q-${caseId}-a2`,
        topic: 'استلام العهدة',
        question: 'من وقع محضر استلام القطعة في الدفتر الأصلي صباح اليوم؟',
        answer: 'الموظفون يستلمون كل شيء عادة... أنا لا أوقع على تفاصيل يومية.',
        observation: 'افحص ورقة الكربون السفلية لمحضر التسليم.',
      },
    ],
  };

  return {
    title: `لغز تلفيق سرقة ${sc.item}`,
    subtitle: `${sc.place} · بلاغ مشبوه ضد ${diff.suspectCount} موظفين`,
    location: sc.place,
    charge: 'السرقة وخيانة الأمانة وتزوير محاضر التسليم',
    coverImage: COURT_IMAGES.gavelSeal,
    briefing: `تقدّم المدير المسؤول ${complainant} ببلاغ عاجل ضد ${diff.suspectCount} موظفين بتهمة سرقة ${sc.item} (${sc.value})، مسنداً اتهامه إلى رسالة نصية ومحضر تسليم وبطاقة ملقاة قرب الخزنة.`,
    prosecutionClaim: `يطالب الادعاء بالتحقق من مدى صحة التهم المنسوبة إلى (${names.join('، ')}).`,
    defenseClaim: 'يدفع جميع المشتبه بهم ببراءتهم المطلقة ويطالبون بفحص مصدر الرسالة وورقة الكربون.',
    suspects,
    evidence,
    witnesses,
    timeline: [
      { time: t0, event: `مغادرة ${framed} وبداية حجة الغياب`, source: 'كاميرا الصيدلية' },
      { time: t1, event: 'إرسال رسالة مزيفة عبر تطبيق مدفوع', source: 'شركة الاتصالات', isDisputed: true },
      { time: t2, event: 'تحرير محضر تسليم معدّل فوق توقيع قديم', source: 'مختبر الوثائق', isDisputed: true },
    ],
    witnessQuestions,
    verdictType: 'acquit_all',
    guiltySuspectId: undefined,
    decisiveEvidenceIds: diff.includeThirdContradiction
      ? ['ev-sms-meta', 'ev-receipt-lab', 'ev-planted']
      : ['ev-sms-meta', 'ev-receipt-lab'],
    truthTitle: 'براءة جميع المشتبه بهم — التهمة ملفّقة من المبلّغ',
    truthExplanation: `كشف فحص خادم الرسائل والمختبر الجنائي أن المبلِّغ ${complainant} زيّف الرسالة النصية وعدّل محضر التسليم وألقى بطاقة معطلة لتوريط موظفيه والتغطية على عجز الخزنة. جميع المشتبه بهم أبرياء.`,
    judicialLesson: 'قد يكون صاحب البلاغ نفسه هو صانع الجريمة؛ القاضي العادل يبرّئ كل متهم تسقط ضده الأدلة اليقينية.',
    sceneTitle: `${sc.place} — جناح الخزنة وبلاغات الاتهام`,
    sceneDescription:
      'اجمع بيانات الرسالة النصية ومحضر التسليم وفيديو الصيدلية والبطاقة الملقاة لاختبار صدق البلاغ.',
  };
}

/**
 * Generates a genuinely diverse, non-repetitive, challenging Arabic courtroom case
 * rotating through 8 unique blueprints and scaling difficulty by Judge Level.
 */
export function generateProceduralCase(
  sequenceNumber: number,
  playerLevel: number,
): LegalCase {
  const seed = (sequenceNumber * 7919 + playerLevel * 104729 + (Date.now() % 100000)) >>> 0;
  const rand = createRng(seed);
  const diff = getDifficultyProfile(playerLevel);

  const caseNumber = `${200 + sequenceNumber}/ج`;
  const caseId = `gen-case-${sequenceNumber}-${seed.toString(36).slice(0, 5)}`;

  const day = 1 + Math.floor(rand() * 27);
  const month = pick(MONTHS_AR, rand);
  const dateLabel = `${day} ${month} 2026`;
  const division =
    DIVISIONS[Math.min(DIVISIONS.length - 1, Math.max(0, diff.difficultyScore - 1))];

  // Deterministic rotation across all 8 distinct archetypes so consecutive cases NEVER repeat!
  const archetypeIdx = (sequenceNumber - 1 + Math.floor(rand() * 0)) % ARCHETYPE_ORDER.length;
  const archetype = ARCHETYPE_ORDER[Math.abs(archetypeIdx) % ARCHETYPE_ORDER.length];

  const men = pickUnique(MALE_NAMES, 6, rand);
  const women = pickUnique(FEMALE_NAMES, 3, rand);
  const baseMin = (19 + Math.floor(rand() * 4)) * 60 + 10 + Math.floor(rand() * 20);

  const ctx: BuildContext = {
    caseId,
    diff,
    rand,
    men,
    women,
    baseMin,
    day,
    month,
  };

  let built: BuiltScenario;
  switch (archetype) {
    case 'cyber_fraud':
      built = buildCyberFraud(ctx);
      break;
    case 'forged_document':
      built = buildForgedDocument(ctx);
      break;
    case 'arson_or_accident':
      built = buildArsonOrAccident(ctx);
      break;
    case 'poison_mystery':
      built = buildPoisonMystery(ctx);
      break;
    case 'embezzlement':
      built = buildEmbezzlement(ctx);
      break;
    case 'hit_and_run':
      built = buildHitAndRun(ctx);
      break;
    case 'locked_room_heist':
      built = buildLockedRoomHeist(ctx);
      break;
    case 'framed_innocent':
    default:
      built = buildFramedInnocent(ctx);
      break;
  }

  // Shuffle suspect & witness order so culprits aren't stuck in slot #1!
  const shuffledSuspects = shuffle(built.suspects, rand);
  const shuffledWitnesses = shuffle(built.witnesses, rand);
  const shuffledEvidence = built.evidence.map((ev, idx) => ({
    ...ev,
    code: `د-${idx + 1}`,
  }));

  // Compute exact contradiction count dynamically from witness statements to guarantee 100% consistency
  const actualContradictions = shuffledWitnesses.reduce(
    (sum, w) => sum + w.statements.filter((s) => Boolean(s.contradictedByEvidenceId)).length,
    0,
  );

  // Guarantee every decisiveEvidenceId exists and covers required contradiction proofs
  const validEvidenceIds = new Set(shuffledEvidence.map((e) => e.id));
  const mergedDecisive = new Set<string>(
    built.decisiveEvidenceIds.filter((id) => validEvidenceIds.has(id)),
  );
  for (const w of shuffledWitnesses) {
    for (const s of w.statements) {
      if (s.contradictedByEvidenceId && validEvidenceIds.has(s.contradictedByEvidenceId)) {
        mergedDecisive.add(s.contradictedByEvidenceId);
      }
    }
  }
  const decisiveEvidenceIds = Array.from(mergedDecisive);

  const sceneHotspots: CrimeSceneHotspot[] = shuffledEvidence.map((ev, idx) => ({
    evidenceId: ev.id,
    zoneLabel: ev.locationFound,
    xPercent: HOTSPOT_COORDS[idx % HOTSPOT_COORDS.length].x,
    yPercent: HOTSPOT_COORDS[idx % HOTSPOT_COORDS.length].y,
    hint: `${ev.code} · ${ev.category} (${ev.locationFound})`,
  }));

  // Tighter deep inspection budget on higher difficulties (still always >= decisive clues!)
  const maxDeepInspections = Math.max(
    decisiveEvidenceIds.length,
    Math.min(shuffledEvidence.length, decisiveEvidenceIds.length + 1),
  );

  return {
    id: caseId,
    caseNumber,
    title: built.title,
    subtitle: built.subtitle,
    courtDivision: division,
    dateLabel,
    location: built.location,
    charge: built.charge,
    caseCategory: ARCHETYPE_LABELS[archetype],
    requiredLevel: Math.max(1, playerLevel),
    difficultyScore: diff.difficultyScore,
    difficultyLabel: diff.difficultyLabel,
    maxDeepInspections,
    maxMistakes: diff.maxMistakes,
    wrongfulConvictionPenalty: diff.wrongfulConvictionPenalty,
    wrongfulAcquittalPenalty: diff.wrongfulAcquittalPenalty,
    reputationGainOnCorrect: diff.reputationGainOnCorrect,
    baseXpReward: diff.baseXpReward,
    coverImage: built.coverImage,
    briefing: built.briefing,
    prosecutionClaim: built.prosecutionClaim,
    defenseClaim: built.defenseClaim,
    suspects: shuffledSuspects,
    evidence: shuffledEvidence,
    witnesses: shuffledWitnesses,
    timeline: built.timeline,
    solution: {
      verdictType: built.verdictType,
      guiltySuspectId: built.guiltySuspectId,
      truthTitle: built.truthTitle,
      truthExplanation: built.truthExplanation,
      decisiveEvidenceIds,
      totalContradictions: actualContradictions,
      judicialLesson: built.judicialLesson,
    },
    isGenerated: true,
    sceneTitle: built.sceneTitle,
    sceneDescription: built.sceneDescription,
    sceneHotspots,
    witnessQuestions: built.witnessQuestions,
  };
}

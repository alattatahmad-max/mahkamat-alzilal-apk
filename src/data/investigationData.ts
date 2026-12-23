import { CrimeSceneHotspot, InterrogationQuestion, LegalCase } from '../types/game';
import { COURT_IMAGES } from './cases';

export interface CaseSceneMetadata {
  sceneImage: string;
  sceneTitle: string;
  sceneDescription: string;
  hotspots: CrimeSceneHotspot[];
}

const DEFAULT_COORDS: { x: number; y: number }[] = [
  { x: 24, y: 34 },
  { x: 74, y: 28 },
  { x: 52, y: 62 },
  { x: 22, y: 72 },
  { x: 78, y: 68 },
];

const CUSTOM_SCENES: Record<string, CaseSceneMetadata> = {
  'case-101-necklace': {
    sceneImage: COURT_IMAGES.evidenceDesk,
    sceneTitle: 'متجر المرجان — مكتب المحاسبة والممر الخلفي',
    sceneDescription:
      'تم تجميد مسرح الجريمة بعد الإبلاغ عن اختفاء العقد المرجاني. انقر على العلامات المضيئة لجمع الأدلة وضمّها إلى حقيبة التحقيق.',
    hotspots: [
      {
        evidenceId: 'ev-101-receipt',
        zoneLabel: 'مكتب المحاسبة',
        xPercent: 32,
        yPercent: 36,
        hint: 'ورقة إيصال مؤرخة الساعة 21:20 قرب المصباح',
      },
      {
        evidenceId: 'ev-101-backdoor',
        zoneLabel: 'وحدة الإنذار الداخلية',
        xPercent: 72,
        yPercent: 28,
        hint: 'سجل إلكتروني لفتح الباب الخلفي',
      },
      {
        evidenceId: 'ev-101-key',
        zoneLabel: 'أرضية الممر الخلفي',
        xPercent: 56,
        yPercent: 70,
        hint: 'مفتاح نحاسي ملقى قرب عتبة الباب',
      },
    ],
  },
  'case-104-manuscript': {
    sceneImage: COURT_IMAGES.witnessStand,
    sceneTitle: 'مكتبة التراث — الجناح الشرقي والقبو',
    sceneDescription:
      'أُغلقت قاعة المخطوطات عقب انقطاع الكهرباء المفاجئ. اجمع كل الأثار الفنية قبل استجواب أمين المكتبة والباحث.',
    hotspots: [
      {
        evidenceId: 'ev-104-gen',
        zoneLabel: 'غرفة القبو الكهربائي',
        xPercent: 22,
        yPercent: 68,
        hint: 'سجل تشغيل وإطفاء مولد الطوارئ',
      },
      {
        evidenceId: 'ev-104-dust',
        zoneLabel: 'قبة العرض الزجاجية',
        xPercent: 52,
        yPercent: 36,
        hint: 'آثار غبار وجير حول قفل القبة',
      },
      {
        evidenceId: 'ev-104-bag',
        zoneLabel: 'بوابة الخروج',
        xPercent: 78,
        yPercent: 62,
        hint: 'محضر تفتيش حقيبة الباحث الزائر',
      },
      {
        evidenceId: 'ev-104-letter',
        zoneLabel: 'أرشيف الإدارة',
        xPercent: 76,
        yPercent: 26,
        hint: 'طلب شراء مرفوض محفوظ بالأرشيف',
      },
    ],
  },
  'case-112-watchshop': {
    sceneImage: COURT_IMAGES.gavelSeal,
    sceneTitle: 'ورشة الدقة للساعات — موقع الحريق',
    sceneDescription:
      'بعد إخماد النيران فُتح مسرح الحادث لجمع البقايا المعدنية ومراجعة سجلات التأمين والمستشفى.',
    hotspots: [
      {
        evidenceId: 'ev-112-insurance',
        zoneLabel: 'خزانة ملفات التأمين',
        xPercent: 24,
        yPercent: 32,
        hint: 'ملحق بوليصة التأمين المحدّثة',
      },
      {
        evidenceId: 'ev-112-timer',
        zoneLabel: 'أسفل منضدة الزيوت',
        xPercent: 54,
        yPercent: 68,
        hint: 'بقايا تروس معدنية محترقة ومشبوهة',
      },
      {
        evidenceId: 'ev-112-hospital',
        zoneLabel: 'ملف الطوارئ المرسل',
        xPercent: 77,
        yPercent: 30,
        hint: 'إفادة دخول المستشفى ليلة الحريق',
      },
      {
        evidenceId: 'ev-112-toll',
        zoneLabel: 'كاميرا التقاطع القريب',
        xPercent: 75,
        yPercent: 70,
        hint: 'إيصال وتفريغ كاميرا محطة الوقود',
      },
    ],
  },
};

export function getCaseSceneMetadata(legalCase: LegalCase): CaseSceneMetadata {
  if (legalCase.sceneHotspots && legalCase.sceneHotspots.length > 0) {
    return {
      sceneImage: legalCase.coverImage ?? COURT_IMAGES.evidenceDesk,
      sceneTitle: legalCase.sceneTitle ?? `${legalCase.location} — مسرح التحقيق`,
      sceneDescription:
        legalCase.sceneDescription ??
        'تفقّد نقاط التفتيش داخل مسرح الجريمة واجمع جميع الأدلة لإرسالها إلى الفحص المخبري.',
      hotspots: legalCase.sceneHotspots,
    };
  }
  if (CUSTOM_SCENES[legalCase.id]) {
    return CUSTOM_SCENES[legalCase.id];
  }
  return {
    sceneImage: legalCase.coverImage ?? COURT_IMAGES.evidenceDesk,
    sceneTitle: `${legalCase.location} — مسرح التحقيق`,
    sceneDescription:
      'تفقّد نقاط التفتيش داخل مسرح الجريمة واجمع جميع الأدلة المادية والمستندات لإرسالها إلى الفحص المعمّق وتجهيز ملف المحكمة.',
    hotspots: legalCase.evidence.map((ev, idx) => ({
      evidenceId: ev.id,
      zoneLabel: ev.locationFound,
      xPercent: DEFAULT_COORDS[idx % DEFAULT_COORDS.length].x,
      yPercent: DEFAULT_COORDS[idx % DEFAULT_COORDS.length].y,
      hint: `${ev.code} · ${ev.category}`,
    })),
  };
}

/** Custom structured interrogation questions tailored per witness */
const CUSTOM_QUESTIONS: Record<string, InterrogationQuestion[]> = {
  'w-101-mansour': [
    {
      id: 'q-101-m1',
      topic: 'عهدة المفاتيح',
      question: 'هل استلمت المفتاح الاحتياطي من سالم يوم الحادثة؟',
      answer: 'نعم... لكنني وضعته على الطاولة ونسيت أمره قبل غروبه! لا أعلم كيف وصل للممر الخلفي.',
      observation: 'ارتبك عند ذكر مكان وضع المفتاح، وتجنب تحديد من دخل غرفة الحراسة.',
    },
    {
      id: 'q-101-m2',
      topic: 'أدوات المكتب',
      question: 'هل يستخدم سالم أقلام مكتب الحراسة لتحرير إيصالات المتجر؟',
      answer: 'إطلاقاً، لكل صائغ قلمه الخاص، أقلامنا الزرقاء تبقى داخل درج الحراسة المغلق.',
      observation: 'معلومة مفيدة للغاية لمقارنتها بنتيجة فحص حبر إيصال النقل.',
    },
  ],
  'w-101-nadia': [
    {
      id: 'q-101-n1',
      topic: 'الوقت الدقيق',
      question: 'هل أنتِ متأكدة من الساعة التي رأيتِ فيها سالم في المخبز؟',
      answer: 'نعم بالتأكيد، كنت أُغلق الفرن عند الساعة 8:50 تماماً، ودفع لي ثمن الخبز ومضى نحو بيته.',
      observation: 'شهادة متماسكة تؤكد خروج سالم قبل فتح الباب الخلفي بنحو نصف ساعة.',
    },
  ],
  'w-104-fouad': [
    {
      id: 'q-104-f1',
      topic: 'مفاتيح القبو',
      question: 'من يملك صلاحية الدخول إلى غرفة القاطع الرئيسي في القبو؟',
      answer: 'أنا ومدير الصيانة فقط، لكن مدير الصيانة كان في إجازة رسمية يوم الحادث.',
      observation: 'يقرّ ضمنياً بأنه الوحيد القادر على الوصول إلى القاطع الإداري ذلك المساء.',
    },
    {
      id: 'q-104-f2',
      topic: 'ممر القبو الداخلي',
      question: 'هل يصل ممر القبو مباشرة إلى قاعة عرض المخطوطات؟',
      answer: 'نعم يوجد درج خدمة خلفي، وجدرانه لم تُرمّم فالجير يتساقط منها أحياناً على الملابس.',
      observation: 'اربط هذا الاعتراف بأي أثر مادي يظهر عند فحص قبة الزجاج!',
    },
  ],
  'w-104-huda': [
    {
      id: 'q-104-h1',
      topic: 'تصرفات الباحث',
      question: 'هل سمعتِ حركة أو خطوات قرب قاعة المطالعة أثناء الانقطاع؟',
      answer: 'سمعت صوت باب الدرج الخلفي يُغلق بخفة، بينما كان الباحث كريم يطلب مصباحاً من موقعه.',
      observation: 'تعزز براءة كريم وتُبرز استخدام درج الخدمة الخلفي.',
    },
  ],
  'w-112-tareq': [
    {
      id: 'q-112-t1',
      topic: 'الزيوت الصناعية',
      question: 'ما نوع الزيت الذي تستخدمه لتشحيم تروس الساعات الدقيقة في ورشتك الجديدة؟',
      answer: 'زيت اصطناعي أزرق أستورده بنفسي لأنه باهظ الثمن ولا يتوفر في الورش المحلية.',
      observation: 'تفصيل خطير جداً — افحص المؤقت المحترق للتحقق من نوع الزيت!',
    },
  ],
};

export function getWitnessQuestions(
  legalCase: LegalCase,
  witnessId: string,
): InterrogationQuestion[] {
  if (legalCase.witnessQuestions?.[witnessId]) {
    return legalCase.witnessQuestions[witnessId];
  }
  if (CUSTOM_QUESTIONS[witnessId]) {
    return CUSTOM_QUESTIONS[witnessId];
  }
  const witness = legalCase.witnesses.find((w) => w.id === witnessId);
  if (!witness) return [];
  return [
    {
      id: `q-${witness.id}-context`,
      topic: 'علاقته بالواقعة',
      question: `ما سبب وجودك أو صلتك بمكان الحادث (${legalCase.location})؟`,
      answer: `بحكم دوري كـ «${witness.role}»، كانت لدي معرفة مباشرة بالتفاصيل المحيطة بالواقعة، وما أدليتُ به هو ما شهدته حسب علمي.`,
      observation: witness.demeanorNote,
    },
    {
      id: `q-${witness.id}-consistency`,
      topic: 'مراجعة التوقيت',
      question: 'هل يمكنك تأكيد التوقيت المذكور في إفادتك دون تردد؟',
      answer:
        witness.credibilityLabel === 'مشبوهة'
          ? 'التوقيت... تقريبي، لكنني متأكد أنني لم أخالف التعليمات أو أتواجد في مكان محظور.'
          : 'نعم، ألتزم تماماً بما ورد في إفادتي وبإمكان المحكمة التحقق من السجلات الرسمية.',
      observation:
        witness.credibilityLabel === 'مشبوهة'
          ? 'تردّد ملحوظ في تأكيد التوقيت؛ راجع الأدلة الزمنية وفحوصات المختبر لمواجهته.'
          : 'إجابة ثابتة تتوافق مع الملاحظات الميدانية المسجلة.',
    },
  ];
}

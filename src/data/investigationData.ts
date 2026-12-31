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
    sceneTitle: 'متجر المرجان — طابق المحاسبة والممر الخلفي',
    sceneDescription:
      'تم تجميد مسرح الجريمة بعد اختفاء العقد المرجاني. اجمع الأدلة الستة من كافة الزوايا وادرس تزامن الأوقات وتفاصيل الوصول الداخلي بعناية.',
    hotspots: [
      {
        evidenceId: 'ev-101-receipt',
        zoneLabel: 'مكتب المحاسبة',
        xPercent: 28,
        yPercent: 34,
        hint: 'ورقة إيصال مؤرخة الساعة 21:20',
      },
      {
        evidenceId: 'ev-101-backdoor',
        zoneLabel: 'وحدة الإنذار والأقفال',
        xPercent: 72,
        yPercent: 26,
        hint: 'سجل الأقفال الإلكترونية والباب الخلفي',
      },
      {
        evidenceId: 'ev-101-audit',
        zoneLabel: 'محطة المحاسبة والخادم',
        xPercent: 48,
        yPercent: 24,
        hint: 'سجل تعديلات الجرد والتأمين المسائي',
      },
      {
        evidenceId: 'ev-101-key',
        zoneLabel: 'أرضية الممر الخلفي',
        xPercent: 56,
        yPercent: 68,
        hint: 'مفتاح نحاسي ملقى قرب عتبة الباب',
      },
      {
        evidenceId: 'ev-101-bakery',
        zoneLabel: 'المخبز والشارع الرئيسي',
        xPercent: 20,
        yPercent: 70,
        hint: 'إيصال الدفع ومقارنة كاميرات الشارع',
      },
      {
        evidenceId: 'ev-101-memo',
        zoneLabel: 'موقف الممر الخلفي',
        xPercent: 78,
        yPercent: 66,
        hint: 'تفريغ تتبع شاحنة التوصيل والرسالة الصوتية',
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
  'w-101-layla': [
    {
      id: 'q-101-l1',
      topic: 'الرمز السري والنسخ الاحتياطي',
      question: 'من يملك صلاحية معرفة الرمز الداخلي لباب العرض المتصل بطابق المحاسبة؟',
      answer: 'الرمز محفوظ داخل نظام الإدارة فقط، ولا أغادر المكتب قبل إغلاق جميع الملفات والنسخ الاحتياطي يومياً.',
      observation: 'تحدثت بنبرة مهنية ثابتة دون أن تحدد من دخل إلى محطة المحاسبة بعد الساعة الثامنة.',
    },
    {
      id: 'q-101-l2',
      topic: 'أدوات المكتب والطابعة',
      question: 'هل تُستخدم طابعة مكتبك لتحرير إيصالات نقل المجوهرات الخارجية؟',
      answer: 'إطلاقاً، نستخدمها للكشوفات المالية فقط، وكل مستندات النقل تُحرّر في الطابق الأرضي.',
      observation: 'إجابة قطعية يمكن اختبارها فنياً عند مطابقة ترويسات الطابعات وأدراج المكتب.',
    },
  ],
  'w-101-mansour': [
    {
      id: 'q-101-m1',
      topic: 'عهدة البطاقة الأمنية',
      question: 'هل فارقتك بطاقتك الأمنية رقم (04) في أي لحظة خلال اليومين الماضيين؟',
      answer: 'كانت معي في الحزام، لكنني تركت سترتي على الكرسي ساعة الظهيرة عندما ذهبت إلى المخبز.',
      observation: 'ذكر وجود فجوة زمنية أثناء الظهيرة لم تكن واردة في المحضر الأولي.',
    },
    {
      id: 'q-101-m2',
      topic: 'الأقلام والقفازات',
      question: 'هل تقع أقلام الحراسة أو قفازات التنظيف في متناول بقية الموظفين؟',
      answer: 'أقلامنا الزرقاء فوق المكتب طوال الوقت، وقفازات اللاتكس تُحفظ في مخزن التنظيف المشترك لجميع الطوابق.',
      observation: 'الأدوات الشائعة لا تنحصر بمستخدم واحد وحده.',
    },
  ],
  'w-101-nadia': [
    {
      id: 'q-101-n1',
      topic: 'ضبط ساعة المخبز',
      question: 'متى كانت آخر مرة تحققتِ فيها من دقة ساعة طابعة الإيصالات مقارنة بتوقيت الهاتف؟',
      answer: 'لا أراقبها بصراحة؛ أحيانا أشعر أنها تسبق أو تتأخر ببضع دقائق لكنني لم أعد ضبطها منذ الشتاء الماضي.',
      observation: 'التوقيت المطبوع على الإيصال الحراري يحتاج إلى معايرة رسمية قبل الاعتماد عليه.',
    },
  ],
  'w-104-fouad': [
    {
      id: 'q-104-f1',
      topic: 'مفاتيح القبو',
      question: 'من يملك صلاحية الدخول إلى غرفة القاطع الرئيسي في القبو؟',
      answer: 'أنا ومدير الصيانة فقط، لكن مدير الصيانة كان في إجازة رسمية يوم الحادث.',
      observation: 'سُجل اسم مدير الصيانة كغائب رسمي في ذلك اليوم.',
    },
    {
      id: 'q-104-f2',
      topic: 'ممر القبو الداخلي',
      question: 'هل يصل ممر القبو مباشرة إلى قاعة عرض المخطوطات؟',
      answer: 'نعم يوجد درج خدمة خلفي، وجدرانه لم تُرمّم فالجير يتساقط منها أحياناً على الملابس.',
      observation: 'أُثبت وجود ممر داخلي غير مرصود بالكاميرات الرئيسية.',
    },
  ],
  'w-104-huda': [
    {
      id: 'q-104-h1',
      topic: 'تصرفات الباحث',
      question: 'هل سمعتِ حركة أو خطوات قرب قاعة المطالعة أثناء الانقطاع؟',
      answer: 'سمعت صوت باب الدرج الخلفي يُغلق بخفة، بينما كان الباحث كريم يطلب مصباحاً من موقعه.',
      observation: 'وُثقت إفادة صوتية متزامنة مع انقطاع الإضاءة.',
    },
  ],
  'w-112-tareq': [
    {
      id: 'q-112-t1',
      topic: 'الزيوت الصناعية',
      question: 'ما نوع الزيت الذي تستخدمه لتشحيم تروس الساعات الدقيقة في ورشتك الجديدة؟',
      answer: 'زيت اصطناعي أزرق أستورده بنفسي لأنه باهظ الثمن ولا يتوفر في الورش المحلية.',
      observation: 'سُجّل نوع مادة تشحيم مميزة ضمن وقائع التحقيق.',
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
      observation: 'إجابة رسمية موجزة؛ تحقق من اتساقها مع السجلات والأدلة المادية.',
    },
    {
      id: `q-${witness.id}-consistency`,
      topic: 'مراجعة التوقيت',
      question: 'هل يمكنك تأكيد التوقيت المذكور في إفادتك دون تردد؟',
      answer:
        'أؤكد ما ذكرته ضمن حدود ما أتذكره من ذلك اليوم، ويمكن للمحكمة مطابقة الساعات والأوراق الرسمية كما ترى.',
      observation: 'لا يمكن الجزم بصدق التوقيت من نبرة الصوت وحدها — قارن الأرقام الموثّقة.',
    },
  ];
}

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookmarkPlus,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Crosshair,
  Eye,
  FileSearch,
  Gavel,
  MessageSquare,
  MessageSquareWarning,
  NotebookPen,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ActiveCaseProgress,
  EvidenceTag,
  JudgeNoteEntry,
  LegalCase,
  NoteCategory,
  Witness,
  WitnessStatement,
} from '../types/game';
import { getCaseSceneMetadata, getWitnessQuestions } from '../data/investigationData';
import { courtroomAudio } from '../utils/sound';
import { SafeImage } from './SafeImage';

interface InvestigationViewProps {
  legalCase: LegalCase;
  progress: ActiveCaseProgress;
  onUpdateProgress: (next: ActiveCaseProgress) => void;
  onEnterCourtroom: () => void;
  onBackToCases: () => void;
}

type DossierTab =
  | 'scene'
  | 'evidence'
  | 'witnesses'
  | 'suspects'
  | 'timeline'
  | 'notes';

interface ConfrontTarget {
  witness: Witness;
  statement: WitnessStatement;
}

interface FeedbackBanner {
  type: 'success' | 'error' | 'info';
  title: string;
  body: string;
}

const EVIDENCE_TAG_OPTIONS: { id: EvidenceTag; label: string; className: string }[] = [
  { id: 'decisive', label: 'دليل حاسم', className: 'text-[#67D4AC] border-[#2C9674]/60 bg-[#132620]' },
  { id: 'suspicious', label: 'مشبوه', className: 'text-[#C084FC] border-[#38BDF8]/60 bg-[#302f72]' },
  { id: 'dismissed', label: 'مستبعد', className: 'text-[#A8BFE5] border-[#6E61BF]/60 bg-[#1B325C]' },
];

const NOTE_CATEGORIES: NoteCategory[] = ['دليل', 'شاهد', 'زمن', 'استنتاج'];

export const InvestigationView: React.FC<InvestigationViewProps> = ({
  legalCase,
  progress,
  onUpdateProgress,
  onEnterCourtroom,
  onBackToCases,
}) => {
  const [activeTab, setActiveTab] = useState<DossierTab>('scene');
  const [confrontTarget, setConfrontTarget] = useState<ConfrontTarget | null>(null);
  const [selectedWitnessId, setSelectedWitnessId] = useState<string>(
    legalCase.witnesses[0]?.id ?? '',
  );
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  // Structured notes form state
  const [noteDraftText, setNoteDraftText] = useState('');
  const [noteDraftCategory, setNoteDraftCategory] = useState<NoteCategory>('استنتاج');
  const [noteFilter, setNoteFilter] = useState<'all' | NoteCategory>('all');

  const sceneMeta = useMemo(() => getCaseSceneMetadata(legalCase), [legalCase]);

  const collectedSet = new Set(progress.collectedEvidenceIds);
  const inspectedSet = new Set(progress.inspectedEvidenceIds);
  const exposedSet = new Set(progress.exposedStatementIds);
  const askedSet = new Set(progress.askedQuestionIds);

  const collectedEvidenceList = useMemo(
    () => legalCase.evidence.filter((e) => collectedSet.has(e.id)),
    [legalCase.evidence, progress.collectedEvidenceIds],
  );

  const allWitnessQuestions = useMemo(() => {
    const map: Record<string, ReturnType<typeof getWitnessQuestions>> = {};
    for (const w of legalCase.witnesses) {
      map[w.id] = getWitnessQuestions(legalCase, w.id);
    }
    return map;
  }, [legalCase]);

  const totalQuestionsCount = useMemo(
    () => Object.values(allWitnessQuestions).reduce((acc, list) => acc + list.length, 0),
    [allWitnessQuestions],
  );

  const selectedWitness =
    legalCase.witnesses.find((w) => w.id === selectedWitnessId) ??
    legalCase.witnesses[0];

  // Court readiness computation
  const readinessItems = useMemo(() => {
    const allCollected = progress.collectedEvidenceIds.length === legalCase.evidence.length;
    const decisiveChecked = legalCase.solution.decisiveEvidenceIds.filter((id) =>
      progress.inspectedEvidenceIds.includes(id),
    ).length;
    const allQuestionsAsked = progress.askedQuestionIds.length >= Math.min(2, totalQuestionsCount);
    const contradictionsDone =
      progress.exposedStatementIds.length >= Math.min(1, legalCase.solution.totalContradictions);
    const hypothesisSet = Boolean(progress.hypothesisChoice);

    return [
      {
        label: 'جمع الأدلة من مسرح الجريمة',
        progressText: `${progress.collectedEvidenceIds.length}/${legalCase.evidence.length}`,
        done: allCollected,
        tab: 'scene' as DossierTab,
      },
      {
        label: 'الفحص المخبري للأدلة الحاسمة',
        progressText: `${decisiveChecked}/${legalCase.solution.decisiveEvidenceIds.length}`,
        done: decisiveChecked >= legalCase.solution.decisiveEvidenceIds.length,
        tab: 'evidence' as DossierTab,
      },
      {
        label: 'استجواب الشهود وطرح الأسئلة',
        progressText: `${progress.askedQuestionIds.length}/${totalQuestionsCount}`,
        done: allQuestionsAsked,
        tab: 'witnesses' as DossierTab,
      },
      {
        label: 'كشف التناقضات الجوهرية في الشهادات',
        progressText: `${progress.exposedStatementIds.length}/${legalCase.solution.totalContradictions}`,
        done: contradictionsDone,
        tab: 'witnesses' as DossierTab,
      },
      {
        label: 'تدوين فرضية الحكم في دفتر التحضير',
        progressText: hypothesisSet ? 'محدّدة' : 'غير محدّدة',
        done: hypothesisSet,
        tab: 'notes' as DossierTab,
      },
    ];
  }, [legalCase, progress, totalQuestionsCount]);

  const readinessPercent = Math.round(
    (readinessItems.filter((i) => i.done).length / readinessItems.length) * 100,
  );

  // Actions
  const handleCollectEvidence = (evidenceId: string) => {
    if (collectedSet.has(evidenceId)) return;
    const item = legalCase.evidence.find((e) => e.id === evidenceId);
    if (!item) return;

    courtroomAudio.playInspect();
    onUpdateProgress({
      ...progress,
      collectedEvidenceIds: [...progress.collectedEvidenceIds, evidenceId],
    });
    setFeedback({
      type: 'success',
      title: `تم جمع الدليل: ${item.title}`,
      body: `أُضيف الدليل (${item.code}) من «${item.locationFound}» إلى حقيبة الأدلة. يمكنك الآن فحصه مخبرياً.`,
    });
  };

  const handleInspectEvidence = (evidenceId: string) => {
    if (inspectedSet.has(evidenceId)) return;
    const item = legalCase.evidence.find((e) => e.id === evidenceId);
    if (!item) return;

    courtroomAudio.playInspect();
    const nextCollected = collectedSet.has(evidenceId)
      ? progress.collectedEvidenceIds
      : [...progress.collectedEvidenceIds, evidenceId];

    onUpdateProgress({
      ...progress,
      collectedEvidenceIds: nextCollected,
      inspectedEvidenceIds: [...progress.inspectedEvidenceIds, evidenceId],
    });

    setFeedback({
      type: item.isRedHerring ? 'info' : 'success',
      title: `اكتمل الفحص المخبري: ${item.title}`,
      body: item.keyInsight,
    });
  };

  const handleTagEvidence = (evidenceId: string, tag: EvidenceTag) => {
    const current = progress.evidenceTags[evidenceId];
    onUpdateProgress({
      ...progress,
      evidenceTags: {
        ...progress.evidenceTags,
        [evidenceId]: current === tag ? 'untagged' : tag,
      },
    });
  };

  const handleAskQuestion = (questionId: string, witnessName: string, observation: string) => {
    if (askedSet.has(questionId)) return;
    courtroomAudio.playInspect();
    onUpdateProgress({
      ...progress,
      askedQuestionIds: [...progress.askedQuestionIds, questionId],
    });
    setFeedback({
      type: 'info',
      title: `ملاحظة استجواب — ${witnessName}`,
      body: observation,
    });
  };

  const handlePinNote = (category: NoteCategory, text: string, sourceLabel: string) => {
    const cleanText = text.trim();
    if (!cleanText) return;
    const exists = progress.structuredNotes.some(
      (n) => n.text === cleanText && n.sourceLabel === sourceLabel,
    );
    if (exists) {
      setFeedback({
        type: 'info',
        title: 'الملاحظة مدوّنة مسبقاً',
        body: 'هذه المعلومة موجودة بالفعل في دفتر تجهيز الجلسة.',
      });
      return;
    }

    const entry: JudgeNoteEntry = {
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category,
      text: cleanText,
      sourceLabel,
      createdAt: new Date().toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    courtroomAudio.playInspect();
    onUpdateProgress({
      ...progress,
      structuredNotes: [entry, ...progress.structuredNotes],
    });
    setFeedback({
      type: 'success',
      title: 'أُضيفت المعلومة إلى دفتر الملاحظات',
      body: `تم تسجيلها ضمن تصنيف «${category}» للرجوع إليها قبل جلسة الحكم.`,
    });
  };

  const handleAddManualNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = noteDraftText.trim();
    if (!cleaned) return;

    const entry: JudgeNoteEntry = {
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category: noteDraftCategory,
      text: cleaned,
      sourceLabel: 'ملاحظة القاضي الشخصية',
      createdAt: new Date().toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    courtroomAudio.playInspect();
    onUpdateProgress({
      ...progress,
      structuredNotes: [entry, ...progress.structuredNotes],
    });
    setNoteDraftText('');
  };

  const handleDeleteNote = (noteId: string) => {
    onUpdateProgress({
      ...progress,
      structuredNotes: progress.structuredNotes.filter((n) => n.id !== noteId),
    });
  };

  const handleSubmitConfrontation = (evidenceId: string) => {
    if (!confrontTarget) return;
    const { witness, statement } = confrontTarget;
    const chosenEvidence = legalCase.evidence.find((e) => e.id === evidenceId);
    if (!chosenEvidence) return;

    const isRightEvidence = statement.contradictedByEvidenceId === evidenceId;
    const needsInspection = Boolean(statement.requiresDeepInspection);
    const isInspected = inspectedSet.has(evidenceId);

    if (isRightEvidence && (!needsInspection || isInspected)) {
      courtroomAudio.playContradiction();
      const alreadyExposed = exposedSet.has(statement.id);
      const nextExposed = alreadyExposed
        ? progress.exposedStatementIds
        : [...progress.exposedStatementIds, statement.id];
      const nextFacts = alreadyExposed
        ? progress.unlockedFacts
        : [
            ...progress.unlockedFacts,
            {
              id: statement.id,
              title: statement.unlockedFactTitle ?? 'تناقض جوهري في الشهادة',
              detail: statement.contradictionReveal ?? '',
              witnessName: witness.name,
            },
          ];

      // Auto-record contradiction in structured notebook
      const autoNote: JudgeNoteEntry = {
        id: `auto_${statement.id}`,
        category: 'شاهد',
        text: `${statement.unlockedFactTitle ?? 'تناقض مكتشف'} (${witness.name}) — باستخدام ${chosenEvidence.title}`,
        sourceLabel: 'محضر المواجهة',
        createdAt: new Date().toLocaleTimeString('ar-EG', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      const nextNotes = progress.structuredNotes.some((n) => n.id === autoNote.id)
        ? progress.structuredNotes
        : [autoNote, ...progress.structuredNotes];

      onUpdateProgress({
        ...progress,
        exposedStatementIds: nextExposed,
        unlockedFacts: nextFacts,
        structuredNotes: nextNotes,
      });

      setFeedback({
        type: 'success',
        title: `انكشف التناقض في شهادة ${witness.name}!`,
        body: statement.contradictionReveal ?? 'اعترف الشاهد بعدم صحة إفادته الأولى.',
      });
      setConfrontTarget(null);
      return;
    }

    if (isRightEvidence && needsInspection && !isInspected) {
      courtroomAudio.playMistake();
      setShakeKey((k) => k + 1);
      setFeedback({
        type: 'info',
        title: 'الدليل يحتاج إلى فحص مخبري أولاً',
        body: `لا يمكن إثبات التناقض بدليل «${chosenEvidence.title}» قبل إجراء الفحص المعمّق له في تبويب حقيبة الأدلة.`,
      });
      setConfrontTarget(null);
      return;
    }

    courtroomAudio.playMistake();
    setShakeKey((k) => k + 1);
    onUpdateProgress({
      ...progress,
      mistakeCount: progress.mistakeCount + 1,
    });
    setFeedback({
      type: 'error',
      title: 'اعتراض مرفوض — الدليل لا يدحض هذه الشهادة',
      body:
        statement.wrongEvidenceHint ??
        'راجع الأدلة المفحوصة والجدول الزمني ثم حاول المواجهة بالدليل المطابق.',
    });
    setConfrontTarget(null);
  };

  const tabs: { id: DossierTab; label: string; count?: string }[] = [
    {
      id: 'scene',
      label: 'مسرح الجريمة',
      count: `${progress.collectedEvidenceIds.length}/${legalCase.evidence.length}`,
    },
    {
      id: 'evidence',
      label: 'حقيبة الأدلة',
      count: `${progress.inspectedEvidenceIds.length}/${legalCase.evidence.length}`,
    },
    {
      id: 'witnesses',
      label: 'استجواب الشهود',
      count: `${progress.exposedStatementIds.length}/${legalCase.solution.totalContradictions}`,
    },
    {
      id: 'suspects',
      label: 'المشتبه بهم',
      count: `${legalCase.suspects.length}`,
    },
    { id: 'timeline', label: 'الجدول الزمني' },
    {
      id: 'notes',
      label: 'الملاحظات والتحضير',
      count: `${progress.structuredNotes.length}`,
    },
  ];

  const filteredNotes =
    noteFilter === 'all'
      ? progress.structuredNotes
      : progress.structuredNotes.filter((n) => n.category === noteFilter);

  return (
    <div className="animate-chamber mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 pb-16 space-y-6">
      {/* Compact Session Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#38BDF8]/20 pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#7DD3FC]">
            <button
              type="button"
              onClick={onBackToCases}
              className="hover:underline cursor-pointer"
            >
              إدارة القضايا
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-mono tabular-nums">قضية {legalCase.caseNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{legalCase.difficultyLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{legalCase.courtDivision}</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#E8EEFF]">
            {legalCase.title}
          </h1>
          <p className="text-xs text-[#A4BCE3]">{legalCase.charge}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-[#B8C3E8] flex items-center gap-4 px-3.5 py-2 rounded-lg bg-[#172c52] border border-[#38BDF8]/20 tabular-nums">
            <span>
              جاهزية الجلسة:{' '}
              <strong className={readinessPercent >= 80 ? 'text-[#67D4AC]' : 'text-[#C084FC]'}>
                {readinessPercent}%
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#5f54b0]">|</span>
            <span>
              هفوات الجلسة:{' '}
              <strong className={progress.mistakeCount >= 2 ? 'text-[#EC7B7C]' : 'text-[#E8EEFF]'}>
                {progress.mistakeCount}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onEnterCourtroom}
            className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-5 py-2.5 text-sm font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Gavel className="h-4 w-4" />
            <span>افتتاح جلسة المحكمة</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          key={`${shakeKey}-${feedback.title}`}
          className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
            feedback.type === 'success'
              ? 'border-[#2C9674]/55 bg-[#12221D] text-[#E6F7F1]'
              : feedback.type === 'error'
              ? 'border-[#C43F40]/60 bg-[#271414] text-[#FDECEC] animate-shake'
              : 'border-[#38BDF8]/50 bg-[#25346A] text-[#EAEFFF]'
          }`}
        >
          <div className="flex items-start gap-3">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-[#67D4AC] shrink-0 mt-0.5" />
            ) : feedback.type === 'error' ? (
              <AlertCircle className="h-5 w-5 text-[#EC7B7C] shrink-0 mt-0.5" />
            ) : (
              <FileSearch className="h-5 w-5 text-[#C084FC] shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold text-sm">{feedback.title}</p>
              <p className="text-sm opacity-90 mt-1 leading-relaxed">{feedback.body}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="إغلاق الإشعار"
            className="text-current opacity-60 hover:opacity-100 p-1 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Segmented Investigation Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#172c52] border border-[#38BDF8]/20 p-1">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                active
                  ? 'bg-[#38BDF8] text-[#0D1D35] font-bold'
                  : 'text-[#B8C3E8] hover:text-[#E8EEFF] hover:bg-[#27336D]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-[#0D1D35]/80' : 'text-[#95aed8]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* ─── TAB 1: CRIME SCENE & EVIDENCE COLLECTION ─── */}
          {activeTab === 'scene' && (
            <div className="space-y-5">
              {/* Case Briefing Strip (Completely Dark) */}
              <div className="dark-dossier rounded-xl border border-[#38BDF8]/20 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A4BCE3] border-b border-[#38BDF8]/15 pb-3">
                  <span>{legalCase.location}</span>
                  <span aria-hidden="true">·</span>
                  <span>{legalCase.dateLabel}</span>
                </div>
                <p className="text-sm sm:text-base leading-[1.85] text-[#CFD8F5]">
                  {legalCase.briefing}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs leading-relaxed">
                  <div className="rounded-lg border border-[#C43F40]/30 bg-[#221414]/80 p-3.5">
                    <p className="font-bold text-[#EC7B7C] mb-1">الادعاء العام</p>
                    <p className="text-[#E0CFCF]">{legalCase.prosecutionClaim}</p>
                  </div>
                  <div className="rounded-lg border border-[#2C9674]/30 bg-[#12201C]/80 p-3.5">
                    <p className="font-bold text-[#67D4AC] mb-1">موقف الدفاع</p>
                    <p className="text-[#CFE0D9]">{legalCase.defenseClaim}</p>
                  </div>
                </div>
              </div>

              {/* Interactive Crime Scene Viewport */}
              <div className="rounded-xl border border-[#38BDF8]/25 bg-[#13294B] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#38BDF8]/15 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#C084FC]">
                    <Crosshair className="h-4 w-4" />
                    <span>{sceneMeta.sceneTitle}</span>
                  </div>
                  <span className="font-mono text-xs text-[#A4BCE3] tabular-nums">
                    مجموع: {progress.collectedEvidenceIds.length}/{legalCase.evidence.length}
                  </span>
                </div>

                <div className="relative h-[300px] sm:h-[360px] bg-[#0D1D35]">
                  <SafeImage
                    src={sceneMeta.sceneImage}
                    alt={sceneMeta.sceneTitle}
                    className="h-full w-full object-cover brightness-[0.55] contrast-[1.08]"
                    fallbackLabel={sceneMeta.sceneTitle}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D1D35]/85 via-transparent to-[#0D1D35]/45" />

                  {/* Interactive Evidence Hotspots */}
                  {sceneMeta.hotspots.map((spot) => {
                    const ev = legalCase.evidence.find((e) => e.id === spot.evidenceId);
                    if (!ev) return null;
                    const isCollected = collectedSet.has(ev.id);

                    return (
                      <button
                        key={spot.evidenceId}
                        type="button"
                        onClick={() => {
                          if (isCollected) {
                            setActiveTab('evidence');
                          } else {
                            handleCollectEvidence(ev.id);
                          }
                        }}
                        style={{
                          left: `${spot.xPercent}%`,
                          top: `${spot.yPercent}%`,
                        }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-transform hover:scale-105 cursor-pointer flex items-center gap-1.5 shadow-lg ${
                          isCollected
                            ? 'bg-[#132620]/90 border-[#2C9674]/70 text-[#67D4AC]'
                            : 'bg-[#1B325C]/95 border-[#7DD3FC] text-[#EBE9FF]'
                        }`}
                        title={spot.hint}
                      >
                        {isCollected ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Search className="h-3.5 w-3.5 shrink-0 text-[#7DD3FC]" />
                        )}
                        <span className="font-mono whitespace-nowrap">{ev.code}</span>
                      </button>
                    );
                  })}

                  <div className="absolute bottom-3 right-4 left-4 text-xs text-[#C5CEF0]">
                    {sceneMeta.sceneDescription}
                  </div>
                </div>

                {/* Accessible Hotspot Index List */}
                <div className="divide-y divide-[#38BDF8]/10 bg-[#172c52]">
                  {sceneMeta.hotspots.map((spot) => {
                    const ev = legalCase.evidence.find((e) => e.id === spot.evidenceId);
                    if (!ev) return null;
                    const isCollected = collectedSet.has(ev.id);
                    return (
                      <div
                        key={`list-${spot.evidenceId}`}
                        className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 text-xs text-[#A4BCE3]">
                            <span className="font-mono text-[#C084FC]">{ev.code}</span>
                            <span aria-hidden="true">·</span>
                            <span>{spot.zoneLabel}</span>
                          </div>
                          <p className="text-sm font-bold text-[#E8EEFF]">
                            {isCollected ? ev.title : spot.hint}
                          </p>
                        </div>

                        {isCollected ? (
                          <button
                            type="button"
                            onClick={() => setActiveTab('evidence')}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#67D4AC] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>في حقيبة الأدلة</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCollectEvidence(ev.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#38BDF8] px-3.5 py-1.5 text-xs font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Search className="h-3.5 w-3.5" />
                            <span>جمع الدليل</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 2: EVIDENCE LOCKER & FORENSIC LAB ─── */}
          {activeTab === 'evidence' && (
            <div className="space-y-4">
              {collectedEvidenceList.length === 0 ? (
                <div className="rounded-xl border border-[#38BDF8]/20 bg-[#172c52] p-10 text-center space-y-4">
                  <p className="text-sm text-[#B8C3E8]">
                    حقيبة الأدلة فارغة حالياً. توجّه إلى مسرح الجريمة لجمع الأدلة المادية والمستندات أولاً.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('scene')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-5 py-2.5 text-xs font-bold text-[#0D1D35] hover:bg-[#7DD3FC] cursor-pointer"
                  >
                    <span>الذهاب إلى مسرح الجريمة</span>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  {collectedEvidenceList.length < legalCase.evidence.length && (
                    <div className="rounded-lg border border-[#38BDF8]/25 bg-[#1B325C] px-4 py-3 text-xs text-[#7DD3FC] flex items-center justify-between gap-3">
                      <span className="tabular-nums">
                        تم جمع {collectedEvidenceList.length} من أصل {legalCase.evidence.length} أدلة من مسرح الجريمة.
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('scene')}
                        className="font-bold hover:underline cursor-pointer whitespace-nowrap shrink-0"
                      >
                        استكمال الجمع
                      </button>
                    </div>
                  )}

                  {collectedEvidenceList.map((item) => {
                    const isInspected = inspectedSet.has(item.id);
                    const currentTag = progress.evidenceTags[item.id] ?? 'untagged';

                    return (
                      <article
                        key={item.id}
                        className={`rounded-xl border p-5 sm:p-6 space-y-4 ${
                          isInspected
                            ? 'dark-dossier border-[#38BDF8]/45'
                            : 'bg-[#172c52] border-[#38BDF8]/20'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A4BCE3]">
                              <span className="font-mono font-semibold text-[#C084FC]">{item.code}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.category}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.timestamp}</span>
                            </div>
                            <h3 className="font-display text-2xl font-bold text-[#E8EEFF]">
                              {item.title}
                            </h3>
                          </div>

                          <div className="flex items-center gap-2">
                            {isInspected ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#67D4AC]">
                                <CheckCircle2 className="h-4 w-4" />
                                <span>تم الفحص</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleInspectEvidence(item.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#38BDF8] px-4 py-2 text-xs font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <FileSearch className="h-3.5 w-3.5" />
                                <span>فحص مخبري معمّق</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-sm leading-relaxed text-[#C2CCEE]">{item.summary}</p>
                        <p className="text-xs text-[#95aed8]">موقع الجمع: {item.locationFound}</p>

                        {isInspected && (
                          <div className="rounded-lg border border-[#2C9674]/35 bg-[#101F1A] p-4 space-y-2">
                            <p className="text-xs font-bold text-[#67D4AC]">
                              تقرير المختبر الجنائي
                            </p>
                            <p className="text-sm leading-relaxed text-[#E3EFEA]">
                              {item.deepInspectionNote}
                            </p>
                            <p className="text-xs font-bold text-[#C084FC] pt-1">
                              الخلاصة: {item.keyInsight}
                            </p>
                          </div>
                        )}

                        {/* Evidence Classification & Pin to Notes */}
                        <div className="border-t border-[#38BDF8]/15 pt-3 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs text-[#95aed8] ml-1">تصنيف القاضي:</span>
                            {EVIDENCE_TAG_OPTIONS.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleTagEvidence(item.id, opt.id)}
                                className={`px-2.5 py-1 text-[11px] rounded border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                  currentTag === opt.id
                                    ? opt.className + ' font-bold'
                                    : 'border-[#5248A3] text-[#95aed8] hover:text-[#E8EEFF]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handlePinNote(
                                'دليل',
                                `${item.title}: ${isInspected ? item.keyInsight : item.summary}`,
                                item.code,
                              )
                            }
                            className="inline-flex items-center gap-1.5 text-xs text-[#C084FC] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            <span>إضافة للملاحظات</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </>
              )}
            </div>
          )}

          {/* ─── TAB 3: WITNESS INTERROGATION ROOM ─── */}
          {activeTab === 'witnesses' && (
            <div className="space-y-5">
              {/* Witness Selector Tabs */}
              <div className="flex flex-wrap items-center gap-2">
                {legalCase.witnesses.map((w) => {
                  const isActive = w.id === selectedWitness?.id;
                  const exposedCount = w.statements.filter((s) => exposedSet.has(s.id)).length;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedWitnessId(w.id)}
                      className={`rounded-lg border px-4 py-2 text-xs transition-colors cursor-pointer flex items-center gap-2 ${
                        isActive
                          ? 'border-[#38BDF8] bg-[#2c2e6b] text-[#E5E2FF] font-bold'
                          : 'border-[#38BDF8]/20 bg-[#172c52] text-[#B8C3E8] hover:text-[#E8EEFF]'
                      }`}
                    >
                      <span>{w.name}</span>
                      <span className="text-[11px] font-mono text-[#95aed8]">
                        {exposedCount > 0 ? `(${exposedCount} تناقض)` : w.credibilityLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedWitness && (
                <article className="dark-dossier rounded-xl border border-[#38BDF8]/25 p-5 sm:p-6 space-y-6">
                  {/* Witness Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#38BDF8]/15 pb-4">
                    <div>
                      <h3 className="font-display text-2xl font-bold text-[#E8EEFF]">
                        {selectedWitness.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#A4BCE3] mt-1">
                        <span>{selectedWitness.role}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          المصداقية المبدئية:{' '}
                          <strong
                            className={
                              selectedWitness.credibilityLabel === 'مرتفعة'
                                ? 'text-[#67D4AC]'
                                : selectedWitness.credibilityLabel === 'مشبوهة'
                                ? 'text-[#EC7B7C]'
                                : 'text-[#C084FC]'
                            }
                          >
                            {selectedWitness.credibilityLabel}
                          </strong>
                        </span>
                      </div>
                    </div>
                    <MessageSquare className="h-5 w-5 text-[#38BDF8]/70" />
                  </div>

                  <p className="text-xs text-[#B8C3E8]">
                    تقرير السلوك داخل الجلسة: {selectedWitness.demeanorNote}
                  </p>

                  {/* Section A: Structured Interrogation Questions */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-[#C084FC]">
                      أسئلة الاستجواب التحضيري
                    </h4>
                    {(allWitnessQuestions[selectedWitness.id] ?? []).map((q) => {
                      const asked = askedSet.has(q.id);
                      return (
                        <div
                          key={q.id}
                          className="rounded-lg border border-[#38BDF8]/15 bg-[#102544] p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="text-[11px] text-[#A4BCE3]">{q.topic}</p>
                              <p className="text-sm font-bold text-[#E8EEFF] mt-0.5">
                                {q.question}
                              </p>
                            </div>
                            {!asked && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleAskQuestion(q.id, selectedWitness.name, q.observation)
                                }
                                className="rounded-lg border border-[#38BDF8]/45 px-3.5 py-1.5 text-xs font-bold text-[#C084FC] hover:bg-[#38BDF8] hover:text-[#0D1D35] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                طرح السؤال
                              </button>
                            )}
                          </div>

                          {asked && (
                            <div className="border-t border-[#38BDF8]/15 pt-3 space-y-2">
                              <p className="text-sm leading-relaxed text-[#D6DFFA]">
                                «{q.answer}»
                              </p>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="text-[#7DD3FC]">
                                  ملاحظة المحقق: {q.observation}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePinNote(
                                      'شاهد',
                                      `${selectedWitness.name} — ${q.answer}`,
                                      q.topic,
                                    )
                                  }
                                  className="inline-flex items-center gap-1 text-[#B8C3E8] hover:text-[#C084FC] cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  <BookmarkPlus className="h-3.5 w-3.5" />
                                  <span>تدوين</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Section B: Official Statements & Confrontation */}
                  <div className="space-y-3 pt-2 border-t border-[#38BDF8]/15">
                    <h4 className="text-sm font-bold text-[#C084FC]">
                      الإفادات الرسمية ومواجهة التناقض بالأدلة
                    </h4>
                    {selectedWitness.statements.map((stmt) => {
                      const isExposed = exposedSet.has(stmt.id);
                      return (
                        <div
                          key={stmt.id}
                          className={`rounded-lg border p-4 space-y-3 ${
                            isExposed
                              ? 'border-[#2C9674]/55 bg-[#11221D]'
                              : 'border-[#38BDF8]/20 bg-[#102544]'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1 flex-1 min-w-[200px]">
                              <span className="font-mono text-[11px] text-[#A4BCE3]">
                                التوقيت المذكور: {stmt.timeMentioned}
                              </span>
                              <p className="text-sm sm:text-base leading-relaxed text-[#E8EEFF]">
                                «{stmt.text}»
                              </p>
                            </div>

                            {isExposed ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#67D4AC] shrink-0">
                                <CheckCircle2 className="h-4 w-4" />
                                <span>تم كشف الكذب</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfrontTarget({ witness: selectedWitness, statement: stmt })
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#9E2A2B]/85 px-3.5 py-2 text-xs font-bold text-[#FDECEC] hover:bg-[#B43536] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <MessageSquareWarning className="h-3.5 w-3.5" />
                                <span>مواجهة بدليل</span>
                              </button>
                            )}
                          </div>

                          {isExposed && stmt.contradictionReveal && (
                            <div className="border-t border-[#2C9674]/35 pt-3 text-sm text-[#D6F5EA] leading-relaxed">
                              {stmt.contradictionReveal}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              )}
            </div>
          )}

          {/* ─── TAB 4: SUSPECTS ─── */}
          {activeTab === 'suspects' && (
            <div className="space-y-4">
              {legalCase.suspects.map((suspect) => {
                const isHypothesis = progress.hypothesisChoice === suspect.id;
                return (
                  <article
                    key={suspect.id}
                    className={`rounded-xl border p-6 space-y-4 ${
                      isHypothesis
                        ? 'border-[#38BDF8] bg-[#25346A]'
                        : 'border-[#38BDF8]/20 bg-[#172c52]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#38BDF8]/15 pb-3">
                      <div>
                        <h3 className="font-display text-2xl font-bold text-[#E8EEFF]">
                          {suspect.name}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-[#A4BCE3] mt-1">
                          <span>{suspect.role}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{suspect.age} عاماً</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProgress({
                            ...progress,
                            hypothesisChoice: isHypothesis ? undefined : suspect.id,
                          })
                        }
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          isHypothesis
                            ? 'bg-[#38BDF8] text-[#0D1D35]'
                            : 'border border-[#38BDF8]/35 text-[#C084FC] hover:bg-[#37327C]'
                        }`}
                      >
                        {isHypothesis ? 'الفرضية الحالية ✓' : 'تحديد كفرضية إدانة'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="space-y-1">
                        <p className="text-xs text-[#7DD3FC] font-bold">الدافع المحتمل</p>
                        <p className="text-[#B8C3E8] leading-relaxed">{suspect.motiveSummary}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-[#7DD3FC] font-bold">حجة الغياب</p>
                        <p className="text-[#B8C3E8] leading-relaxed">{suspect.alibiSummary}</p>
                      </div>
                    </div>

                    <div className="rounded-lg bg-[#0F2240] border border-[#38BDF8]/10 p-4">
                      <p className="text-xs text-[#95aed8] mb-1">إفادة المتهم أمام المحكمة</p>
                      <p className="text-sm text-[#E8EEFF] leading-relaxed">
                        «{suspect.courtroomStatement}»
                      </p>
                    </div>
                  </article>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  onUpdateProgress({
                    ...progress,
                    hypothesisChoice:
                      progress.hypothesisChoice === 'acquit_all' ? undefined : 'acquit_all',
                  })
                }
                className={`w-full rounded-xl border p-4 text-sm font-bold transition-colors cursor-pointer ${
                  progress.hypothesisChoice === 'acquit_all'
                    ? 'border-[#2C9674] bg-[#12241F] text-[#67D4AC]'
                    : 'border-[#38BDF8]/20 bg-[#172c52] text-[#B8C3E8] hover:border-[#2C9674]/50'
                }`}
              >
                {progress.hypothesisChoice === 'acquit_all'
                  ? 'فرضيتك الحالية: براءة جميع المشتبه بهم ✓'
                  : 'اعتماد فرضية: براءة جميع المشتبه بهم'}
              </button>
            </div>
          )}

          {/* ─── TAB 5: TIMELINE ─── */}
          {activeTab === 'timeline' && (
            <div className="rounded-xl border border-[#38BDF8]/20 bg-[#172c52] p-6 space-y-5">
              <div className="flex items-center gap-2 text-sm text-[#C084FC] font-bold">
                <Clock className="h-4 w-4" />
                <span>التسلسل الزمني الموثّق للواقعة</span>
              </div>

              <div className="divide-y divide-[#38BDF8]/15">
                {legalCase.timeline.map((entry, idx) => (
                  <div
                    key={`${entry.time}-${idx}`}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                      <span className="font-mono text-sm font-semibold text-[#C084FC] w-28 shrink-0 tabular-nums">
                        {entry.time}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-[#E8EEFF]">{entry.event}</p>
                        <p className="text-xs text-[#95aed8] mt-0.5">
                          المصدر: {entry.source}
                          {entry.isDisputed ? ' · نقطة خلاف جوهرية' : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handlePinNote('زمن', `[${entry.time}] ${entry.event}`, entry.source)
                      }
                      className="inline-flex items-center gap-1 text-xs text-[#A4BCE3] hover:text-[#C084FC] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      <span>تدوين</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── TAB 6: STRUCTURED NOTES & COURT PREP ─── */}
          {activeTab === 'notes' && (
            <div className="space-y-5">
              {/* Add Categorized Note Form */}
              <form
                onSubmit={handleAddManualNote}
                className="rounded-xl border border-[#38BDF8]/25 bg-[#172c52] p-5 space-y-4"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#C084FC]">
                  <NotebookPen className="h-4 w-4" />
                  <span>إضافة ملاحظة جديدة لملف التحضير</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {NOTE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNoteDraftCategory(cat)}
                      className={`px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
                        noteDraftCategory === cat
                          ? 'bg-[#38BDF8] text-[#0D1D35] font-bold'
                          : 'bg-[#27336D] text-[#B8C3E8] hover:text-[#E8EEFF]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={noteDraftText}
                  onChange={(e) => setNoteDraftText(e.target.value)}
                  placeholder="اكتب ملاحظتك حول تناقض، دليل حاسم، أو تسلسل الأحداث..."
                  className="w-full rounded-lg border border-[#38BDF8]/20 bg-[#0F213D] p-3 text-sm text-[#E8EEFF] placeholder:text-[#809BC9] focus:outline-none focus:border-[#38BDF8] resize-none"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#38BDF8] px-5 py-2 text-xs font-bold text-[#0D1D35] hover:bg-[#7DD3FC] cursor-pointer"
                  >
                    حفظ الملاحظة في الملف
                  </button>
                </div>
              </form>

              {/* Notes List & Filter */}
              <div className="rounded-xl border border-[#38BDF8]/20 bg-[#172c52] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-xl font-bold text-[#E8EEFF]">
                    الملاحظات المدوّنة ({filteredNotes.length})
                  </h3>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setNoteFilter('all')}
                      className={`px-2.5 py-1 text-xs rounded cursor-pointer ${
                        noteFilter === 'all'
                          ? 'bg-[#3A3380] text-[#C084FC] font-bold'
                          : 'text-[#95aed8] hover:text-[#E8EEFF]'
                      }`}
                    >
                      الكل
                    </button>
                    {NOTE_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNoteFilter(cat)}
                        className={`px-2.5 py-1 text-xs rounded cursor-pointer ${
                          noteFilter === cat
                            ? 'bg-[#3A3380] text-[#C084FC] font-bold'
                            : 'text-[#95aed8] hover:text-[#E8EEFF]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredNotes.length === 0 ? (
                  <p className="text-xs text-[#95aed8] py-4 text-center">
                    لا توجد ملاحظات مسجّلة بعد. استخدم زر «إضافة للملاحظات» في الأدلة أو الشهود، أو اكتب ملاحظتك أعلاه.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredNotes.map((note) => (
                      <div
                        key={note.id}
                        className="rounded-lg border border-[#38BDF8]/15 bg-[#0F2240] p-4 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#A4BCE3]">
                            <span className="text-[#C084FC] font-bold">{note.category}</span>
                            {note.sourceLabel && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{note.sourceLabel}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{note.createdAt}</span>
                          </div>
                          <p className="text-sm text-[#E8EEFF] leading-relaxed">{note.text}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteNote(note.id)}
                          aria-label="حذف الملاحظة"
                          className="text-[#8FA8D4] hover:text-[#EC7B7C] p-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Free Scratchpad */}
              <div className="rounded-xl border border-[#38BDF8]/20 bg-[#172c52] p-5 space-y-2.5">
                <label
                  htmlFor="judge-scratchpad"
                  className="font-display text-lg font-bold text-[#E8EEFF] block"
                >
                  المسودة الحرة للمرافعة
                </label>
                <textarea
                  id="judge-scratchpad"
                  rows={4}
                  value={progress.notes}
                  onChange={(e) =>
                    onUpdateProgress({
                      ...progress,
                      notes: e.target.value,
                    })
                  }
                  placeholder="صغ مسودة حكمك أو تسلسل الأسئلة التي ستطرحها في الجلسة..."
                  className="w-full rounded-lg border border-[#38BDF8]/20 bg-[#0F213D] p-3 text-sm text-[#E8EEFF] placeholder:text-[#809BC9] focus:outline-none focus:border-[#38BDF8] resize-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Side Column: Court Preparation Checklist & Unlocked Facts */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Court Readiness Checklist */}
          <div className="rounded-xl border border-[#38BDF8]/25 bg-[#172c52] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-[#C084FC]" />
                <h3 className="font-display text-xl font-bold text-[#E8EEFF]">
                  تجهيز جلسة المحكمة
                </h3>
              </div>
              <span className="font-mono text-sm font-bold text-[#C084FC] tabular-nums">
                {readinessPercent}%
              </span>
            </div>

            <div className="h-1.5 rounded-full bg-[#37327C] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  readinessPercent === 100 ? 'bg-[#2C9674]' : 'bg-[#38BDF8]'
                }`}
                style={{ width: `${readinessPercent}%` }}
              />
            </div>

            <div className="space-y-2">
              {readinessItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setActiveTab(item.tab)}
                  className="w-full flex items-center justify-between gap-2 rounded-lg border border-[#38BDF8]/10 bg-[#102442] px-3 py-2 text-xs hover:border-[#38BDF8]/35 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-right">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        item.done ? 'text-[#67D4AC]' : 'text-[#7063C2]'
                      }`}
                    />
                    <span className={item.done ? 'text-[#E8EEFF]' : 'text-[#A4BCE3]'}>
                      {item.label}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-[#C084FC] tabular-nums shrink-0">
                    {item.progressText}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Confirmed Contradictions */}
          <div className="rounded-xl border border-[#38BDF8]/20 bg-[#172c52] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#E8EEFF]">
                التناقضات المثبتة
              </h3>
              <span className="font-mono text-xs text-[#67D4AC] tabular-nums">
                {progress.unlockedFacts.length}/{legalCase.solution.totalContradictions}
              </span>
            </div>

            {progress.unlockedFacts.length === 0 ? (
              <p className="text-xs leading-relaxed text-[#95aed8]">
                لم يُكشف أي تناقض بعد. اجمع الأدلة وافحصها ثم واجه الشهود بالأدلة الحاسمة.
              </p>
            ) : (
              <div className="space-y-2.5">
                {progress.unlockedFacts.map((fact) => (
                  <div
                    key={fact.id}
                    className="rounded-lg border border-[#2C9674]/35 bg-[#10201B] p-3 space-y-1"
                  >
                    <p className="text-xs font-bold text-[#67D4AC]">{fact.title}</p>
                    <p className="text-[11px] text-[#C8E4DA]">الشاهد: {fact.witnessName}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Proceed to Trial */}
          <button
            type="button"
            onClick={onEnterCourtroom}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#38BDF8] px-5 py-3 text-sm font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
          >
            <Gavel className="h-4 w-4" />
            <span>رفع الجلسة والنطق بالحكم</span>
          </button>
        </aside>
      </div>

      {/* Confrontation Evidence Picker Modal */}
      {confrontTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confront-modal-title"
        >
          <div className="w-full max-w-2xl rounded-xl border border-[#38BDF8]/40 bg-[#172c52] p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#38BDF8]/15 pb-4">
              <div>
                <p className="text-xs text-[#C084FC] mb-1">
                  مواجهة الشاهد: {confrontTarget.witness.name}
                </p>
                <h2
                  id="confront-modal-title"
                  className="font-display text-2xl font-bold text-[#E8EEFF]"
                >
                  اختر الدليل من حقيبتك لدحض الشهادة
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setConfrontTarget(null)}
                aria-label="إغلاق النافذة"
                className="text-[#A4BCE3] hover:text-[#E8EEFF] p-1 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-lg bg-[#0F213D] border border-[#38BDF8]/15 p-4">
              <p className="text-sm text-[#E8EEFF] leading-relaxed">
                «{confrontTarget.statement.text}»
              </p>
            </div>

            {collectedEvidenceList.length === 0 ? (
              <div className="rounded-lg border border-[#38BDF8]/20 bg-[#102544] p-6 text-center space-y-3">
                <p className="text-sm text-[#B8C3E8]">
                  لم تجمع أي دليل من مسرح الجريمة بعد!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setConfrontTarget(null);
                    setActiveTab('scene');
                  }}
                  className="rounded-lg bg-[#38BDF8] px-4 py-2 text-xs font-bold text-[#0D1D35] cursor-pointer"
                >
                  الانتقال لمسرح الجريمة
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {collectedEvidenceList.map((ev) => {
                  const isInspected = inspectedSet.has(ev.id);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => handleSubmitConfrontation(ev.id)}
                      className="w-full text-right rounded-lg border border-[#38BDF8]/20 bg-[#223666] hover:border-[#38BDF8] hover:bg-[#343178] p-4 transition-colors cursor-pointer flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-[#7DD3FC]">
                          <span className="font-mono">{ev.code}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ev.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className={isInspected ? 'text-[#67D4AC]' : 'text-[#A4BCE3]'}>
                            {isInspected ? 'مفحوص مخبرياً' : 'غير مفحوص بعد'}
                          </span>
                        </div>
                        <p className="font-bold text-sm text-[#E8EEFF]">{ev.title}</p>
                        <p className="text-xs text-[#B8C3E8] leading-relaxed">
                          {isInspected ? ev.keyInsight : ev.summary}
                        </p>
                      </div>
                      <Eye className="h-4 w-4 text-[#38BDF8] shrink-0 mt-1" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, ShieldCheck } from 'lucide-react';
import { APP_VERSION } from '../config/appVersion';

interface ManifestData {
  version?: string;
  releaseDate?: string;
  notes?: string[];
  downloadUrl?: string;
  fallbackPageUrl?: string;
  actionsUrl?: string;
}

const DEFAULT_DOWNLOAD_URL =
  'https://github.com/alattatahmad-max/mahkamat-alzilal-apk/releases/latest/download/mahkamat-alzilal-standalone.apk';
const DEFAULT_RELEASES_URL =
  'https://github.com/alattatahmad-max/mahkamat-alzilal-apk/releases/latest';
const DEFAULT_ACTIONS_URL =
  'https://github.com/alattatahmad-max/mahkamat-alzilal-apk/actions';

function safeHttps(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return /^https:\/\//i.test(trimmed) ? trimmed : fallback;
}

export const UpdateDownloadPage: React.FC = () => {
  const [manifest, setManifest] = useState<ManifestData>({
    version: APP_VERSION,
    downloadUrl: DEFAULT_DOWNLOAD_URL,
    fallbackPageUrl: DEFAULT_RELEASES_URL,
    actionsUrl: DEFAULT_ACTIONS_URL,
  });
  const [downloadStarted, setDownloadStarted] = useState(false);

  useEffect(() => {
    document.title = 'تنزيل وتثبيت محكمة الظلال (APK)';

    // Refresh any stale Service Worker so future direct visits to /update.html serve cleanly
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          regs.forEach((reg) => {
            reg.update().catch(() => {});
          });
        })
        .catch(() => {});
    }

    let active = true;
    fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ManifestData | null) => {
        if (!active || !data || typeof data !== 'object') return;
        setManifest({
          version:
            typeof data.version === 'string' && data.version.trim()
              ? data.version.trim()
              : APP_VERSION,
          releaseDate:
            typeof data.releaseDate === 'string' ? data.releaseDate.trim() : undefined,
          notes: Array.isArray(data.notes)
            ? data.notes
                .filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
                .slice(0, 8)
            : undefined,
          downloadUrl: safeHttps(data.downloadUrl, DEFAULT_DOWNLOAD_URL),
          fallbackPageUrl: safeHttps(data.fallbackPageUrl, DEFAULT_RELEASES_URL),
          actionsUrl: safeHttps(data.actionsUrl, DEFAULT_ACTIONS_URL),
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const downloadUrl = safeHttps(manifest.downloadUrl, DEFAULT_DOWNLOAD_URL);
  const releasesUrl = safeHttps(manifest.fallbackPageUrl, DEFAULT_RELEASES_URL);
  const actionsUrl = safeHttps(manifest.actionsUrl, DEFAULT_ACTIONS_URL);

  return (
    <main
      dir="rtl"
      className="min-h-screen w-full flex items-center justify-center px-4 py-10 text-[#E8EEFF]"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#38BDF8]/35 bg-[#172C52] p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-4 border-b border-[#38BDF8]/20 pb-5">
          <img
            src="/pwa-192x192.png"
            alt="أيقونة محكمة الظلال"
            className="h-16 w-16 rounded-2xl border border-[#38BDF8]/40 object-cover shrink-0"
          />
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F0F4FF]">
              تنزيل محكمة الظلال (APK)
            </h1>
            <p className="text-xs sm:text-sm text-[#C084FC] mt-1 tabular-nums">
              أحدث إصدار: {manifest.version || APP_VERSION}
              {manifest.releaseDate ? ` · ${manifest.releaseDate}` : ''}
            </p>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#C2CCEE]">
          هذه الصفحة مخصّصة لتنزيل وتثبيت التطبيق بصيغة <strong className="text-[#F0F4FF]">APK</strong> مباشرةً على هاتف Android. اضغط الزر بالأسفل لبدء التحميل فوراً.
        </p>

        {manifest.notes && manifest.notes.length > 0 && (
          <section
            aria-label="مميزات الإصدار الجديد"
            className="rounded-xl border border-[#A855F7]/25 bg-[#1E335F] p-4 space-y-2.5"
          >
            <h2 className="text-xs font-bold text-[#C084FC]">ما الجديد في هذا الإصدار:</h2>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-[#CAD3F2] list-disc pr-5">
              {manifest.notes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </section>
        )}

        <a
          href={downloadUrl}
          download="mahkamat-alzilal-standalone.apk"
          rel="noopener noreferrer"
          onClick={() => setDownloadStarted(true)}
          className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#38BDF8] px-6 py-4 text-base font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors shadow-lg"
        >
          <Download className="h-5 w-5" />
          <span>تنزيل ملف APK وتثبيت التحديث</span>
        </a>

        {downloadStarted && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-[#2C9674]/45 bg-[#10201B] px-4 py-3 text-xs leading-relaxed text-[#67D4AC]"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              بدأ تنزيل ملف APK. راقب شريط الإشعارات، وعند اكتمال التحميل افتح الملف واضغط <strong>تثبيت</strong> فوق النسخة الحالية حتى تبقى بياناتك محفوظة.
            </span>
          </div>
        )}

        <div className="rounded-xl border border-[#38BDF8]/18 bg-[#102544] p-4 text-xs leading-relaxed text-[#C2CCEE] space-y-1.5">
          <p className="font-bold text-[#F0F4FF]">خطوات التثبيت على هاتفك:</p>
          <p>1) اضغط زر <strong>تنزيل ملف APK</strong> أعلاه.</p>
          <p>2) بعد انتهاء التحميل افتح ملف <strong>mahkamat-alzilal-standalone.apk</strong>.</p>
          <p>3) وافق على <strong>تثبيت</strong> (وإن طلب الهاتف إذن «تثبيت تطبيقات غير معروفة» ففعّله لمتصفحك ثم اضغط تثبيت).</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <a
            href={releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/30 bg-[#1E335F] px-4 py-2 text-xs font-bold text-[#C084FC] hover:bg-[#2C2E6B] transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>رابط الإصدار البديل</span>
          </a>
          <a
            href={actionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#A855F7]/30 bg-[#1E335F] px-4 py-2 text-xs font-bold text-[#C2CCEE] hover:bg-[#2C2E6B] transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>ملفات البناء في GitHub</span>
          </a>
        </div>

        <p className="text-center text-xs text-[#95AED8] pt-2 border-t border-[#38BDF8]/15">
          <a href="/privacy.html" className="text-[#C084FC] hover:underline">
            سياسة الخصوصية
          </a>
        </p>
      </div>
    </main>
  );
};

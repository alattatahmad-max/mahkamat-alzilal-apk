import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Globe } from 'lucide-react';
import { APP_VERSION } from '../config/appVersion';

interface ManifestData {
  version?: string;
  releaseDate?: string;
  notes?: string[];
  downloadUrl?: string;
  fallbackPageUrl?: string;
  actionsUrl?: string;
}

interface GithubReleaseAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
}

interface GithubLatestRelease {
  tag_name?: string;
  html_url?: string;
  assets?: GithubReleaseAsset[];
}

const DEFAULT_DOWNLOAD_URL =
  'https://github.com/alattatahmad-max/mahkamat-alzilal-apk/releases/latest/download/mahkamat-alzilal-standalone.apk';
const DEFAULT_RELEASES_URL =
  'https://github.com/alattatahmad-max/mahkamat-alzilal-apk/releases/latest';
const DEFAULT_ACTIONS_URL =
  'https://github.com/alattatahmad-max/mahkamat-alzilal-apk/actions';
const GITHUB_LATEST_API =
  'https://api.github.com/repos/alattatahmad-max/mahkamat-alzilal-apk/releases/latest';

function safeHttps(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return /^https:\/\//i.test(trimmed) ? trimmed : fallback;
}

function buildChromeIntentUrl(httpsUrl: string): string {
  try {
    const parsed = new URL(httpsUrl);
    if (parsed.protocol !== 'https:') return httpsUrl;
    const withoutScheme = `${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
    const fallback = encodeURIComponent(httpsUrl);
    return `intent://${withoutScheme}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
  } catch {
    return httpsUrl;
  }
}

function formatSizeMb(bytes: number | null): string | null {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return null;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const UpdateDownloadPage: React.FC = () => {
  const [manifest, setManifest] = useState<ManifestData>({
    version: APP_VERSION,
    downloadUrl: DEFAULT_DOWNLOAD_URL,
    fallbackPageUrl: DEFAULT_RELEASES_URL,
    actionsUrl: DEFAULT_ACTIONS_URL,
  });
  const [directApkUrl, setDirectApkUrl] = useState<string>(DEFAULT_DOWNLOAD_URL);
  const [apkSizeBytes, setApkSizeBytes] = useState<number | null>(null);
  const [releaseTag, setReleaseTag] = useState<string | null>(null);
  const [clickedDownload, setClickedDownload] = useState(false);
  const [copied, setCopied] = useState(false);

  const isAndroid =
    typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
  const isInAppWebView =
    typeof navigator !== 'undefined' &&
    /;\s*wv\)|FBAN|FBAV|Instagram|Telegram|Line\//i.test(navigator.userAgent);

  useEffect(() => {
    document.title = 'تنزيل وتثبيت محكمة الظلال (APK)';

    // Refresh any stale Service Worker so future visits serve cleanly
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
        const resolvedUrl = safeHttps(data.downloadUrl, DEFAULT_DOWNLOAD_URL);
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
          downloadUrl: resolvedUrl,
          fallbackPageUrl: safeHttps(data.fallbackPageUrl, DEFAULT_RELEASES_URL),
          actionsUrl: safeHttps(data.actionsUrl, DEFAULT_ACTIONS_URL),
        });
        setDirectApkUrl((prev) => (prev === DEFAULT_DOWNLOAD_URL ? resolvedUrl : prev));
      })
      .catch(() => {});

    // Resolve the exact single-hop asset URL + size from GitHub Releases API
    fetch(GITHUB_LATEST_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((release: GithubLatestRelease | null) => {
        if (!active || !release || typeof release !== 'object') return;
        if (typeof release.tag_name === 'string' && release.tag_name.trim()) {
          setReleaseTag(release.tag_name.trim());
        }
        if (typeof release.html_url === 'string' && /^https:\/\//i.test(release.html_url)) {
          setManifest((prev) => ({ ...prev, fallbackPageUrl: release.html_url }));
        }
        const apkAsset = Array.isArray(release.assets)
          ? release.assets.find(
              (a) =>
                typeof a?.name === 'string' &&
                a.name.toLowerCase().endsWith('.apk') &&
                typeof a.browser_download_url === 'string',
            )
          : undefined;
        if (apkAsset?.browser_download_url) {
          setDirectApkUrl(safeHttps(apkAsset.browser_download_url, DEFAULT_DOWNLOAD_URL));
          if (typeof apkAsset.size === 'number' && apkAsset.size > 0) {
            setApkSizeBytes(apkAsset.size);
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const downloadUrl = safeHttps(directApkUrl, DEFAULT_DOWNLOAD_URL);
  const releasesUrl = safeHttps(manifest.fallbackPageUrl, DEFAULT_RELEASES_URL);
  const actionsUrl = safeHttps(manifest.actionsUrl, DEFAULT_ACTIONS_URL);
  const sizeLabel = formatSizeMb(apkSizeBytes);
  const chromeDownloadHref = isAndroid ? buildChromeIntentUrl(downloadUrl) : downloadUrl;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(downloadUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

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
              الإصدار {manifest.version || APP_VERSION}
              {releaseTag ? ` · ${releaseTag}` : ''}
              {sizeLabel ? ` · ${sizeLabel}` : ''}
            </p>
          </div>
        </div>

        {isInAppWebView && (
          <div className="rounded-xl border border-[#C084FC]/45 bg-[#2C2E6B] px-4 py-3 text-xs leading-relaxed text-[#E9D5FF]">
            أنت تتصفح الصفحة من داخل متصفح مضمّن قد يمنع تحميل ملفات APK. اضغط زر <strong>«فتح التحميل في Chrome»</strong> بالأسفل لبدء التنزيل فوراً.
          </div>
        )}

        <p className="text-sm leading-relaxed text-[#C2CCEE]">
          هذه الصفحة مخصّصة لتنزيل وتثبيت ملف <strong className="text-[#F0F4FF]">APK</strong> مباشرةً على هاتف Android.
        </p>

        {manifest.notes && manifest.notes.length > 0 && (
          <section
            aria-label="مميزات الإصدار الجديد"
            className="rounded-xl border border-[#A855F7]/25 bg-[#1E335F] p-4 space-y-2.5"
          >
            <h2 className="text-xs font-bold text-[#C084FC]">ما الجديد في هذا الإصدار:</h2>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-[#C9D2F0] list-disc pr-5">
              {manifest.notes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </section>
        )}

        <div className="space-y-3">
          {/* No cross-origin `download` attribute: Android Chrome uses Content-Disposition directly */}
          <a
            href={downloadUrl}
            rel="noopener noreferrer"
            onClick={() => setClickedDownload(true)}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#38BDF8] px-6 py-4 text-base font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors shadow-lg"
          >
            <Download className="h-5 w-5" />
            <span>{sizeLabel ? `تنزيل ملف APK (${sizeLabel})` : 'تنزيل ملف APK الآن'}</span>
          </a>

          {isAndroid && (
            <a
              href={chromeDownloadHref}
              rel="noopener noreferrer"
              onClick={() => setClickedDownload(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#C084FC]/45 bg-[#2C2E6B] px-5 py-3 text-sm font-bold text-[#E9D5FF] hover:bg-[#3A3380] transition-colors"
            >
              <Globe className="h-4 w-4" />
              <span>فتح التحميل في Chrome مباشرةً</span>
            </a>
          )}
        </div>

        {clickedDownload && (
          <div
            role="status"
            className="rounded-xl border border-[#38BDF8]/35 bg-[#102544] px-4 py-3 text-xs leading-relaxed text-[#C2CCEE] space-y-2"
          >
            <p className="font-bold text-[#F0F4FF]">
              إذا لم يظهر إشعار التنزيل خلال 3 ثوانٍ:
            </p>
            <p>
              اضغط زر <strong>«فتح التحميل في Chrome مباشرةً»</strong> أعلاه، أو افتح <strong>«صفحة الإصدارات في GitHub»</strong> بالأسفل ثم اضغط على ملف <span dir="ltr" className="font-mono text-[#7DD3FC]">mahkamat-alzilal-standalone.apk</span>.
            </p>
          </div>
        )}

        <div className="rounded-xl border border-[#38BDF8]/18 bg-[#102544] p-4 text-xs leading-relaxed text-[#C2CCEE] space-y-1.5">
          <p className="font-bold text-[#F0F4FF]">خطوات التثبيت على هاتفك:</p>
          <p>1) حمّل ملف <strong>mahkamat-alzilal-standalone.apk</strong>.</p>
          <p>2) بعد انتهاء التحميل افتح الملف من الإشعارات أو مجلد «التنزيلات».</p>
          <p>3) اضغط <strong>تثبيت</strong> فوق النسخة الحالية (وإن طلب الهاتف إذن «تثبيت تطبيقات غير معروفة» ففعّله لمتصفحك).</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/30 bg-[#1E335F] px-3.5 py-2 text-xs font-bold text-[#7DD3FC] hover:bg-[#2C2E6B] transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#67D4AC]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'تم نسخ رابط APK' : 'نسخ رابط التحميل'}</span>
          </button>

          <a
            href={releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#A855F7]/35 bg-[#1E335F] px-3.5 py-2 text-xs font-bold text-[#C084FC] hover:bg-[#2C2E6B] transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>صفحة الإصدارات في GitHub</span>
          </a>

          <a
            href={actionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/25 bg-[#1E335F] px-3.5 py-2 text-xs font-bold text-[#C2CCEE] hover:bg-[#2C2E6B] transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>البناءات</span>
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

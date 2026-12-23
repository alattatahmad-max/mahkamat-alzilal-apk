import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  className = 'w-full',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      {isInstallable ? (
        <button
          type="button"
          onClick={install}
          className={`${className} inline-flex items-center justify-center gap-2 rounded-lg bg-[#C9A255] px-4 py-2.5 text-xs font-bold text-[#0D0B0A] hover:bg-[#D8B56C] transition-colors cursor-pointer whitespace-nowrap shrink-0`}
        >
          <Download className="h-4 w-4" />
          <span>تثبيت التطبيق على الجهاز</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`${className} inline-flex items-center justify-center gap-2 rounded-lg border border-[#C9A255]/40 px-4 py-2.5 text-xs font-bold text-[#E5CB94] hover:bg-[#241E17] transition-colors cursor-pointer whitespace-nowrap shrink-0`}
        >
          <Smartphone className="h-4 w-4" />
          <span>{isIOS ? 'تثبيت على iPhone / iPad' : 'تثبيت التطبيق على الهاتف'}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#C9A255]/40 bg-[#171412] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#C9A255]/15 pb-3">
              <h3
                id="install-guide-title"
                className="font-display text-2xl font-bold text-[#EFE8DC]"
              >
                {isIOS ? 'التثبيت على iPhone / iPad' : 'تثبيت التطبيق على الهاتف'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="إغلاق"
                className="text-[#A59889] hover:text-[#EFE8DC] p-1 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2 text-sm text-[#CFC3B5] leading-relaxed">
                <p>1. اضغط على زر المشاركة (Share) في شريط Safari السفلي.</p>
                <p>2. مرّر لأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).</p>
              </div>
            ) : (
              <div className="space-y-2.5 text-sm text-[#CFC3B5] leading-relaxed">
                <p>
                  • للتثبيت المباشر على Android بدون شريط متصفح: افتح الرابط المنشور عبر Chrome، اضغط القائمة ⋮ واختر «تثبيت التطبيق»؛ سيفتح التطبيق بوضع ملء الشاشة الكامل.
                </p>
                <p>
                  • لإخفاء شريط الويب أعلى الشاشة داخل نسخة متجر Google Play (TWA): استبدل اسم الحزمة وبصمة SHA-256 في الملف <span className="font-mono text-xs text-[#E5CB94]">/.well-known/assetlinks.json</span> ثم أعد النشر.
                </p>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg bg-[#C9A255] px-5 py-2 text-xs font-bold text-[#0D0B0A] hover:bg-[#D8B56C] cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

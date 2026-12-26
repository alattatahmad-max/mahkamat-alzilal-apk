import React from 'react';
import { Download, RefreshCw, X } from 'lucide-react';
import { APP_VERSION } from '../config/appVersion';
import { AppVersionInfo } from '../services/updateChecker';

interface UpdateModalProps {
  updateInfo: AppVersionInfo;
  onDismiss: () => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  updateInfo,
  onDismiss,
}) => {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#38BDF8]/45 bg-[#172c52] p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#38BDF8]/35 bg-[#2c2e6b] text-[#C084FC]">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="update-modal-title"
                className="font-display text-2xl font-bold text-[#F0F4FF]"
              >
                عليك تحديث اللعبة
              </h2>
              <p className="text-xs text-[#38BDF8] tabular-nums mt-0.5">
                الإصدار الحالي {APP_VERSION} · الإصدار الجديد {updateInfo.version}
              </p>
            </div>
          </div>

          {!updateInfo.forceUpdate && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="إغلاق النافذة"
              className="rounded-lg p-1.5 text-[#A8BFE5] hover:bg-[#2c2e6b] hover:text-[#F0F4FF] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="text-sm leading-relaxed text-[#C2CCEE]">
          يتوفر إصدار أحدث بصيغة APK يتضمن التحسينات الجديدة. اضغط على زر «تنزيل التحديث (APK)» لفتح صفحة التثبيت مباشرةً.
        </p>

        {updateInfo.notes.length > 0 && (
          <div className="rounded-xl border border-[#38BDF8]/20 bg-[#1E335F] p-4 space-y-2">
            <p className="text-xs font-bold text-[#C084FC]">ما الجديد في هذا الإصدار:</p>
            <ul className="space-y-1.5 text-xs leading-relaxed text-[#C9D2F0] list-disc pr-4">
              {updateInfo.notes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          {!updateInfo.forceUpdate && (
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg border border-[#38BDF8]/25 px-4 py-2.5 text-xs font-bold text-[#C2CCEE] hover:bg-[#2c2e6b] transition-colors cursor-pointer"
            >
              لاحقاً
            </button>
          )}

          <a
            href={updateInfo.updatePageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#38BDF8] px-6 py-2.5 text-sm font-bold text-[#0D1D35] hover:bg-[#7DD3FC] transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>تنزيل التحديث (APK)</span>
          </a>
        </div>
      </div>
    </div>
  );
};

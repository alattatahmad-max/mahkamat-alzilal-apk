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
      <div className="w-full max-w-md rounded-2xl border border-[#C9A255]/45 bg-[#171412] p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C9A255]/35 bg-[#241E17] text-[#E5CB94]">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="update-modal-title"
                className="font-display text-2xl font-bold text-[#F6F0E4]"
              >
                عليك تحديث اللعبة
              </h2>
              <p className="text-xs text-[#C9A255] tabular-nums mt-0.5">
                الإصدار الحالي {APP_VERSION} · الإصدار الجديد {updateInfo.version}
              </p>
            </div>
          </div>

          {!updateInfo.forceUpdate && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="إغلاق النافذة"
              className="rounded-lg p-1.5 text-[#A89A8A] hover:bg-[#241F1B] hover:text-[#F6F0E4] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="text-sm leading-relaxed text-[#CFC3B5]">
          يتوفر إصدار أحدث يتضمن تحسينات وقضايا جديدة. اضغط على زر «تحديث» للانتقال إلى صفحة التحديث الرسمية وتنزيل النسخة الأحدث.
        </p>

        {updateInfo.notes.length > 0 && (
          <div className="rounded-xl border border-[#C9A255]/20 bg-[#1D1916] p-4 space-y-2">
            <p className="text-xs font-bold text-[#E5CB94]">ما الجديد في هذا الإصدار:</p>
            <ul className="space-y-1.5 text-xs leading-relaxed text-[#D8CCC0] list-disc pr-4">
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
              className="rounded-lg border border-[#C9A255]/25 px-4 py-2.5 text-xs font-bold text-[#CFC3B5] hover:bg-[#241F1B] transition-colors cursor-pointer"
            >
              لاحقاً
            </button>
          )}

          <a
            href={updateInfo.updatePageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C9A255] px-6 py-2.5 text-sm font-bold text-[#0D0B0A] hover:bg-[#D8B56C] transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>تحديث</span>
          </a>
        </div>
      </div>
    </div>
  );
};

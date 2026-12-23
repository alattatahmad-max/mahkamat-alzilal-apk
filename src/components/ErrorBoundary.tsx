import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message ?? 'حدث خطأ غير متوقع أثناء التشغيل.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#0D0B0A] text-[#F6F0E4] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-xl border border-[#C43F40]/45 bg-[#171412] p-7 space-y-4 text-center">
            <AlertTriangle className="h-10 w-10 text-[#EC7B7C] mx-auto" />
            <h1 className="font-display text-2xl font-bold">
              تعذّر إكمال العملية
            </h1>
            <p className="text-sm text-[#CFC3B5] leading-relaxed">
              حدث عطل مؤقت في الاتصال أو حفظ البيانات. يمكنك إعادة تحميل الصفحة للمتابعة بأمان.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C9A255] px-5 py-2.5 text-sm font-bold text-[#0D0B0A] hover:bg-[#D8B56C] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>إعادة تحميل اللعبة</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

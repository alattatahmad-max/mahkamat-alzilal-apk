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
          className="min-h-screen bg-[#0D1D35] text-[#F0F4FF] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-xl border border-[#C43F40]/45 bg-[#172c52] p-7 space-y-4 text-center">
            <AlertTriangle className="h-10 w-10 text-[#EC7B7C] mx-auto" />
            <h1 className="font-display text-2xl font-bold">
              تعذّر إكمال العملية
            </h1>
            <p className="text-sm text-[#C2CCEE] leading-relaxed">
              حدث عطل مؤقت في الاتصال أو حفظ البيانات. يمكنك إعادة تحميل الصفحة للمتابعة بأمان.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#38BDF8] px-5 py-2.5 text-sm font-bold text-[#0D1D35] hover:bg-[#7DD3FC] cursor-pointer"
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

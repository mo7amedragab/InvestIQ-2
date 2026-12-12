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
      message: error?.message || 'Unexpected application error',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly =
        'حدث خطأ غير متوقع أثناء عرض الواجهة. يمكنك إعادة تحميل المنصة للمتابعة. / An unexpected display error occurred. Reload to continue.';
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
        };
        if (parsed?.error) {
          friendly =
            'تعذر إتمام عملية المزامنة السحابية للبيانات. يرجى إعادة التحميل والمحاولة مجددًا. / Cloud data sync encountered an issue. Please reload and retry.';
        }
      } catch {
        if (this.state.message && !this.state.message.includes('{') && this.state.message.length < 180) {
          friendly = this.state.message;
        }
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-red-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-base font-bold">
                حدث خطأ غير متوقع / Application Error
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 break-words bg-slate-50 border border-slate-200 rounded-xl p-3 font-mono-num">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#13294B] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة تحميل المنصة / Reload Platform</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

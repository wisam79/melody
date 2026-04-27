// ErrorBoundary: React class component required for componentDidCatch
// We use a namespace trick to satisfy the strict tsconfig
import React from 'react';

type EBProps = { children: React.ReactNode };
type EBState = { hasError: boolean; error: Error | null };

const ErrorFallback = ({ error, onReset }: { error: Error | null; onReset: () => void }) => (
  <div className="min-h-screen bg-pink-50 flex items-center justify-center p-6" dir="rtl">
    <div className="bg-white rounded-3xl shadow-xl border border-pink-100 p-10 max-w-md w-full text-center">
      <div className="text-6xl mb-4">🥺</div>
      <h2 className="text-2xl font-black text-gray-900 mb-3">حدث خطأ غير متوقع</h2>
      <p className="text-gray-500 mb-6 text-sm leading-relaxed">
        نعتذر عن هذا الخطأ. يرجى تحديث الصفحة أو العودة للصفحة الرئيسية.
      </p>
      {error && (
        <pre className="text-xs bg-red-50 text-red-700 p-3 rounded-xl mb-6 overflow-auto border border-red-100 max-h-28 text-right">
          {error.message}
        </pre>
      )}
      <div className="flex gap-3">
        <button onClick={onReset} className="flex-1 bg-pink-500 hover:bg-pink-600 text-white py-3 rounded-2xl font-bold transition-colors">
          تحديث الصفحة
        </button>
        <button onClick={() => { window.location.href = '/'; }} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-2xl font-bold transition-colors">
          الرئيسية
        </button>
      </div>
    </div>
  </div>
);

// We extend React.Component via prototype to avoid useDefineForClassFields issues
function createErrorBoundary() {
  class EB extends React.Component {
    declare props: EBProps;
    declare state: EBState;

    constructor(p: EBProps) {
      super(p);
      this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error): EBState {
      return { hasError: true, error };
    }

    componentDidCatch(error: Error, info: React.ErrorInfo) {
      console.error('ErrorBoundary caught:', error, info);
    }

    render(): React.ReactNode {
      if ((this.state as EBState).hasError) {
        return (
          <ErrorFallback
            error={(this.state as EBState).error}
            onReset={() => window.location.reload()}
          />
        );
      }
      return (this.props as EBProps).children;
    }
  }
  return EB;
}

export const ErrorBoundary = createErrorBoundary();

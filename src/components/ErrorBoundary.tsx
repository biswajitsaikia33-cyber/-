import React from 'react';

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
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('বৰ্ণিল AI UI error boundary caught:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-[#F7F8FA] p-6 text-[#11181C] dark:bg-[#0B0F13] dark:text-[#EEF2F5]">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#131920]">
          <h1
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            বৰ্ণিল AI ran into an unexpected error
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {this.state.message}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="min-h-[40px] rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[40px] rounded-lg bg-[#0F766E] px-4 text-sm font-medium text-white hover:bg-[#0D655E] cursor-pointer"
            >
              Reload app
            </button>
          </div>
        </div>
      </div>
    );
  }
}

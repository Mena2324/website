import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(readable);
      if (parsed && typeof parsed.error === 'string') {
        readable = parsed.error;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  override componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught error:', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-surface text-on-surface p-6">
          <div className="max-w-md w-full rounded-lg border border-outline-variant bg-surface-card p-6 flex flex-col gap-4 shadow-lg">
            <div className="flex items-center gap-2 text-error">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                error
              </span>
              <h1 className="font-headline text-headline-md">Something went wrong</h1>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-lg self-start transition-colors"
            >
              Reload Portfolio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

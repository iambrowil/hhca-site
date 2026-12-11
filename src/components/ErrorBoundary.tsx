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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#fffdfc] px-6">
          <div className="max-w-md w-full border border-[#e9e0dd] bg-white p-8">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#880a27]">
              Application Notice
            </p>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-[#201d1e]">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-[#6f6869] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 bg-[#880a27] text-white text-sm font-semibold hover:bg-[#65071d] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application Error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f6f5f2] text-[#1e1c1a] flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-[#fcfbf8] border border-[#dfd9cf] p-8 text-center">
            <h1 className="font-editorial text-3xl text-[#1e1c1a] mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5c574f] leading-relaxed mb-6">
              We could not load this part of the invitation right now. Please refresh the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 text-sm font-medium bg-[#1e1c1a] text-[#fcfbf8] hover:bg-[#3a3632] transition-colors cursor-pointer"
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

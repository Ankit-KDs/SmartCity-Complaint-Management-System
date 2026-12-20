import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-slate-900">
          <div className="w-full max-w-md rounded-lg border border-bordergray bg-white p-6 text-center shadow-sm sm:p-8">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-700">
              <AlertTriangle className="h-6 w-6" strokeWidth={1.75} />
            </div>
            <h1 className="text-lg font-semibold text-slate-900">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-600">
              An unexpected display error occurred. Reload the page or return to the portal home.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button type="button" variant="primary" onClick={this.handleReload}>
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                <span>Reload page</span>
              </Button>
              <Button type="button" variant="secondary" onClick={this.handleGoHome}>
                Back to home
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

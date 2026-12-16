// src/components/shared/ErrorBoundary.jsx
import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

const CACHE_KEY = 'fuelguard_state_v3';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[FuelGuard UI ErrorBoundary]', error, info);
  }

  reloadWorkspace = () => window.location.reload();

  clearCacheAndReload = () => {
    try {
      window.localStorage.removeItem(CACHE_KEY);
    } catch (e) {
      console.warn('[FuelGuard] Unable to clear cache:', e);
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08101c] p-6 text-slate-100">
        <section className="w-full max-w-lg rounded-2xl border border-red-900/60 bg-[#0d1626] p-6 shadow-2xl">
          <div className="flex items-center gap-3 text-red-300">
            <AlertTriangle className="h-6 w-6" />
            <h1 className="text-lg font-semibold">Workspace recovery</h1>
          </div>
          <p className="mt-3 text-sm text-slate-300">
            The page encountered an unexpected error. Reload the workspace first. Clear the saved
            demo cache only if the error continues.
          </p>
          <pre className="mt-4 max-h-32 overflow-auto rounded-lg bg-black/30 p-3 text-xs text-slate-400">
            {this.state.error?.message || 'Unknown rendering error'}
          </pre>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={this.reloadWorkspace}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" /> Reload workspace
            </button>
            <button
              type="button"
              onClick={this.clearCacheAndReload}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200"
            >
              <Trash2 className="h-4 w-4" /> Clear local cache
            </button>
          </div>
        </section>
      </main>
    );
  }
}
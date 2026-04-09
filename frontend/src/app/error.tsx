'use client';
import { useEffect } from 'react';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center px-4 max-w-md">
        <div className="text-6xl mb-4">⚠️</div>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-2">Something went wrong</h1>
        <p className="text-slate-500 mb-2">কিছু একটা ভুল হয়েছে</p>
        {process.env.NODE_ENV === 'development' && (
          <p className="text-xs text-red-500 bg-red-50 rounded-lg px-4 py-2 mb-4 text-left font-mono">
            {error.message}
          </p>
        )}
        <div className="flex gap-4 justify-center">
          <button onClick={reset} className="btn-primary">Try Again</button>
          <a href="/login" className="btn-secondary">Go to Login</a>
        </div>
      </div>
    </div>
  );
}

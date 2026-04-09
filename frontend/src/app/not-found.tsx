import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center px-4">
        <div className="text-8xl font-extrabold text-primary-200 mb-4">404</div>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-2">Page Not Found</h1>
        <p className="text-slate-500 mb-2">পেজটি পাওয়া যায়নি</p>
        <p className="text-slate-400 text-sm mb-8">The page you are looking for does not exist or has been moved.</p>
        <div className="flex gap-4 justify-center">
          <Link href="/login" className="btn-primary">Go to Login</Link>
          <Link href="/" className="btn-secondary">Home Page</Link>
        </div>
      </div>
    </div>
  );
}

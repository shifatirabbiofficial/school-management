'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';

export default function RootPage() {
  const router = useRouter();
  const { isAuthenticated, user, hydrate } = useAuthStore();

  useEffect(() => { hydrate(); }, []);

  useEffect(() => {
    if (isAuthenticated && user) {
      // Route each role to its dashboard
      const roleRoutes: Record<string, string> = {
        admin: '/dashboard/admin',
        teacher: '/dashboard/teacher',
        student: '/dashboard/student',
        parent: '/dashboard/parent',
        staff: '/dashboard/staff',
      };
      router.replace(roleRoutes[user.role] || '/dashboard/admin');
    } else {
      // Redirect to login — public homepage is at /(public) route group
      router.replace('/login');
    }
  }, [isAuthenticated, user]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"/>
        <p className="text-slate-500 text-sm">Loading...</p>
      </div>
    </div>
  );
}

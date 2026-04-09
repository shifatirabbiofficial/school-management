'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/auth.store';
import { useLang } from '@/lib/lang';
import {
  HiOutlineMail, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeOff,
  HiOutlineAcademicCap
} from 'react-icons/hi';

interface LoginForm {
  email: string;
  password: string;
}

const DEMO_ACCOUNTS = [
  { label: 'Admin',   labelBn: 'অ্যাডমিন',   email: 'admin@gmail.com',    pass: 'admin',    color: 'bg-violet-100 text-violet-700' },
  { label: 'Teacher', labelBn: 'শিক্ষক',      email: 'teacher1@gmail.com', pass: 'teacher1', color: 'bg-blue-100 text-blue-700' },
  { label: 'Student', labelBn: 'শিক্ষার্থী',   email: 'student1@gmail.com', pass: 'student1', color: 'bg-green-100 text-green-700' },
];

export default function LoginPage() {
  const { login, isLoading, isAuthenticated, user, hydrate } = useAuthStore();
  const { t, toggleLang, lang } = useLang();
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<LoginForm>();

  useEffect(() => { hydrate(); }, []);
  useEffect(() => {
    if (isAuthenticated && user) {
      const roleRoutes: Record<string, string> = {
        admin: '/dashboard/admin',
        teacher: '/dashboard/teacher',
        student: '/dashboard/student',
        parent: '/dashboard/parent',
        staff: '/dashboard/staff',
      };
      router.replace(roleRoutes[user.role] || '/dashboard/admin');
    }
  }, [isAuthenticated, user]);

  const onSubmit = async ({ email, password }: LoginForm) => {
    try {
      await login(email, password);
      toast.success(t('Login successful!', 'সফলভাবে লগইন হয়েছে!'));
    } catch (err: any) {
      toast.error(err.message || t('Login failed', 'লগইন ব্যর্থ হয়েছে'));
    }
  };

  const fillDemo = (email: string, pass: string) => {
    setValue('email', email);
    setValue('password', pass);
  };

  return (
    <div className="min-h-screen flex">
      {/* ── Left panel ─────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-950 via-primary-800 to-primary-600 flex-col items-center justify-center p-12 relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="absolute top-1/2 left-1/2 w-48 h-48 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2" />

        <div className="relative z-10 text-center text-white">
          {/* Bangladesh flag colors stripe */}
          <div className="flex gap-1 justify-center mb-8">
            <div className="w-8 h-1.5 rounded bg-bangladesh-green" />
            <div className="w-3 h-1.5 rounded bg-bangladesh-red" />
          </div>

          <div className="w-24 h-24 bg-white/10 rounded-3xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/20">
            <HiOutlineAcademicCap className="w-14 h-14 text-white" />
          </div>

          <h1 className="text-4xl font-extrabold mb-2 tracking-tight">
            {t('School ERP', 'স্কুল ম্যানেজমেন্ট')}
          </h1>
          <p className="text-xl font-light text-primary-200 mb-1">
            {process.env.NEXT_PUBLIC_SCHOOL_NAME || 'Dhaka Model High School'}
          </p>
          <p className="text-primary-300 text-sm mb-10">
            {process.env.NEXT_PUBLIC_SCHOOL_NAME_BN || 'ঢাকা মডেল উচ্চ বিদ্যালয়'}
          </p>

          <div className="grid grid-cols-3 gap-4 text-center">
            {[
              { en: 'Students', bn: 'শিক্ষার্থী', num: '1,200+' },
              { en: 'Teachers', bn: 'শিক্ষক',    num: '60+' },
              { en: 'Classes',  bn: 'শ্রেণী',     num: '10' },
            ].map((s) => (
              <div key={s.en} className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
                <div className="text-2xl font-bold">{s.num}</div>
                <div className="text-xs text-primary-200 mt-1">{t(s.en, s.bn)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right panel (form) ─────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 bg-white">
        {/* Lang toggle */}
        <div className="absolute top-6 right-6">
          <button
            onClick={toggleLang}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all"
          >
            {lang === 'en' ? '🇧🇩 বাংলা' : '🇬🇧 English'}
          </button>
        </div>

        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
              <HiOutlineAcademicCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-sm leading-none">School ERP</h1>
              <p className="text-slate-500 text-xs">Bangladesh</p>
            </div>
          </div>

          <h2 className="text-3xl font-extrabold text-slate-900 mb-1">
            {t('Welcome back', 'স্বাগতম')} 👋
          </h2>
          <p className="text-slate-500 text-sm mb-8">
            {t('Sign in to your account to continue', 'আপনার অ্যাকাউন্টে প্রবেশ করুন')}
          </p>

          {/* Demo accounts */}
          <div className="mb-6">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              {t('Quick login (demo)', 'দ্রুত লগইন (ডেমো)')}
            </p>
            <div className="flex gap-2 flex-wrap">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email, acc.pass)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-105 ${acc.color}`}
                >
                  {t(acc.label, acc.labelBn)}
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div>
              <label className="label">{t('Email Address', 'ইমেইল')}</label>
              <div className="relative">
                <HiOutlineMail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  {...register('email', {
                    required: t('Email is required', 'ইমেইল প্রয়োজন'),
                    pattern: { value: /^\S+@\S+$/i, message: t('Invalid email', 'ভুল ইমেইল') },
                  })}
                  type="email"
                  autoComplete="email"
                  placeholder="admin@gmail.com"
                  className={`input pl-11 ${errors.email ? 'input-error' : ''}`}
                />
              </div>
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="label">{t('Password', 'পাসওয়ার্ড')}</label>
              <div className="relative">
                <HiOutlineLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  {...register('password', {
                    required: t('Password is required', 'পাসওয়ার্ড প্রয়োজন'),
                    minLength: { value: 4, message: t('Min 4 characters', 'কমপক্ষে ৪ অক্ষর') },
                  })}
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`input pl-11 pr-11 ${errors.password ? 'input-error' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <HiOutlineEyeOff className="w-5 h-5" /> : <HiOutlineEye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full py-3 text-base"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t('Signing in...', 'লগইন হচ্ছে...')}
                </>
              ) : (
                t('Sign In', 'লগইন করুন')
              )}
            </button>
          </form>

          <p className="text-center text-xs text-slate-400 mt-8">
            {t('Forgot your password? Contact the admin.', 'পাসওয়ার্ড ভুলে গেছেন? অ্যাডমিনকে যোগাযোগ করুন।')}
          </p>
        </div>
      </div>
    </div>
  );
}

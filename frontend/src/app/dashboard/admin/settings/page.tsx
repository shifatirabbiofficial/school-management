'use client';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '@/store/auth.store';
import { useLang } from '@/lib/lang';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  HiOutlineLockClosed, HiOutlineOfficeBuilding, HiOutlineShieldCheck,
  HiOutlineCog, HiOutlineAcademicCap,
} from 'react-icons/hi';

export default function SettingsPage() {
  const { user } = useAuthStore();
  const { t } = useLang();
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'school'|'password'>('school');
  const [schoolSettings, setSchoolSettings] = useState<Record<string,string>>({});
  const [loadingSettings, setLoadingSettings] = useState(true);

  const pwForm = useForm<{ currentPassword: string; newPassword: string; confirmPassword: string }>();
  const schoolForm = useForm<Record<string,string>>();

  useEffect(() => {
    if (user?.role === 'admin') {
      api.get('/settings')
        .then(({ data }) => {
          const flat = data.data.flat || {};
          setSchoolSettings(flat);
          schoolForm.reset(flat);
        })
        .catch(console.error)
        .finally(() => setLoadingSettings(false));
    } else {
      setLoadingSettings(false);
    }
  }, [user]);

  const changePassword = async (form: any) => {
    if (form.newPassword !== form.confirmPassword) {
      toast.error(t('Passwords do not match', 'পাসওয়ার্ড মিলছে না'));
      return;
    }
    setSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success(t('Password changed successfully!', 'পাসওয়ার্ড পরিবর্তন হয়েছে!'));
      pwForm.reset();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('Failed to change password', 'পাসওয়ার্ড পরিবর্তন ব্যর্থ'));
    } finally { setSaving(false); }
  };

  const saveSchoolSettings = async (form: any) => {
    setSaving(true);
    try {
      await api.put('/settings', form);
      toast.success(t('Settings saved!', 'সেটিংস সংরক্ষিত হয়েছে!'));
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('Failed to save', 'সংরক্ষণ ব্যর্থ'));
    } finally { setSaving(false); }
  };

  const TABS = user?.role === 'admin'
    ? [['school','🏫 School Settings','স্কুল সেটিংস'],['password','🔒 Password','পাসওয়ার্ড']] as const
    : [['password','🔒 Password','পাসওয়ার্ড']] as const;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('Settings', 'সেটিংস')}</h1>
        <p className="text-slate-500 text-sm mt-0.5">{t('Manage your account and school settings', 'আপনার অ্যাকাউন্ট ও স্কুল সেটিংস পরিচালনা করুন')}</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {TABS.map(([val, en, bn]) => (
          <button key={val} onClick={() => setTab(val as any)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${tab===val?'bg-white text-slate-900 shadow-sm':'text-slate-500 hover:text-slate-700'}`}>
            {t(en, bn)}
          </button>
        ))}
      </div>

      {/* School Settings Tab */}
      {tab === 'school' && user?.role === 'admin' && (
        <div className="card">
          <h3 className="font-bold text-slate-900 mb-5 flex items-center gap-2">
            <HiOutlineOfficeBuilding className="w-5 h-5 text-primary-600"/>
            {t('School Information', 'স্কুলের তথ্য')}
          </h3>
          {loadingSettings ? (
            <div className="space-y-3">{Array.from({length:5}).map((_,i)=><div key={i} className="h-10 bg-slate-100 animate-pulse rounded-xl"/>)}</div>
          ) : (
            <form onSubmit={schoolForm.handleSubmit(saveSchoolSettings)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">{t('School Name (English)', 'স্কুলের নাম (ইংরেজি)')}</label>
                  <input {...schoolForm.register('school_name')} className="input" placeholder="School Name"/>
                </div>
                <div>
                  <label className="label">{t('School Name (Bangla)', 'স্কুলের নাম (বাংলা)')}</label>
                  <input {...schoolForm.register('school_name_bn')} className="input font-bn" placeholder="স্কুলের নাম"/>
                </div>
              </div>
              <div>
                <label className="label">{t('Address', 'ঠিকানা')}</label>
                <input {...schoolForm.register('school_address')} className="input" placeholder="Dhaka, Bangladesh"/>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">{t('Phone', 'ফোন')}</label>
                  <input {...schoolForm.register('school_phone')} className="input" placeholder="01XXXXXXXXX"/>
                </div>
                <div>
                  <label className="label">{t('Email', 'ইমেইল')}</label>
                  <input {...schoolForm.register('school_email')} type="email" className="input" placeholder="info@school.edu.bd"/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">{t('EIIN Number', 'EIIN নম্বর')}</label>
                  <input {...schoolForm.register('school_eiin')} className="input" placeholder="123456"/>
                </div>
                <div>
                  <label className="label">{t('Current Academic Year', 'বর্তমান শিক্ষাবর্ষ')}</label>
                  <input {...schoolForm.register('academic_year')} type="number" className="input" placeholder="2025"/>
                </div>
              </div>
              <div>
                <label className="label">{t('Logo URL', 'লোগো URL')}</label>
                <input {...schoolForm.register('school_logo')} className="input" placeholder="https://..."/>
              </div>
              <button type="submit" disabled={saving} className="btn-primary w-full">
                {saving
                  ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
                  : t('Save Settings', 'সেটিংস সংরক্ষণ করুন')}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Password Tab */}
      {tab === 'password' && (
        <>
          {/* Profile Card */}
          <div className="card space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-primary-400 to-primary-700 rounded-2xl flex items-center justify-center text-white font-bold text-xl">
                {user?.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-slate-900">{user?.name}</h3>
                <p className="text-slate-500 text-sm">{user?.email}</p>
                <span className="badge bg-primary-100 text-primary-700 mt-1 capitalize text-xs">{user?.role}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                [t('Role','ভূমিকা'), user?.role],
                [t('Phone','ফোন'), user?.phone || '—'],
              ].map(([label, val]) => (
                <div key={label} className="bg-slate-50 rounded-xl p-3">
                  <p className="text-xs text-slate-400">{label}</p>
                  <p className="font-semibold text-slate-800 capitalize text-sm">{val}</p>
                </div>
              ))}
            </div>
            <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-xl text-sm text-blue-700">
              <HiOutlineShieldCheck className="w-5 h-5 shrink-0 mt-0.5"/>
              <p>{t('To update your name or email, contact the system administrator.', 'নাম বা ইমেইল পরিবর্তনের জন্য অ্যাডমিনিস্ট্রেটরের সাথে যোগাযোগ করুন।')}</p>
            </div>
          </div>

          {/* Change Password */}
          <div className="card">
            <h3 className="font-bold text-slate-900 mb-5 flex items-center gap-2">
              <HiOutlineLockClosed className="w-5 h-5 text-primary-600"/>
              {t('Change Password', 'পাসওয়ার্ড পরিবর্তন করুন')}
            </h3>
            <form onSubmit={pwForm.handleSubmit(changePassword)} className="space-y-4">
              <div>
                <label className="label">{t('Current Password *', 'বর্তমান পাসওয়ার্ড *')}</label>
                <input {...pwForm.register('currentPassword', { required: true })}
                  type="password" className="input" placeholder="••••••••"/>
              </div>
              <div>
                <label className="label">{t('New Password *', 'নতুন পাসওয়ার্ড *')}</label>
                <input {...pwForm.register('newPassword', {
                  required: true,
                  minLength: { value: 6, message: t('Min 6 characters', 'কমপক্ষে ৬ অক্ষর') }
                })} type="password" className="input" placeholder="••••••••"/>
                {pwForm.formState.errors.newPassword && (
                  <p className="text-red-500 text-xs mt-1">{pwForm.formState.errors.newPassword.message}</p>
                )}
              </div>
              <div>
                <label className="label">{t('Confirm New Password *', 'নতুন পাসওয়ার্ড নিশ্চিত করুন *')}</label>
                <input {...pwForm.register('confirmPassword', { required: true })}
                  type="password" className="input" placeholder="••••••••"/>
              </div>
              <button type="submit" disabled={saving} className="btn-primary w-full">
                {saving
                  ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
                  : t('Change Password', 'পাসওয়ার্ড পরিবর্তন করুন')}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}

'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useLang } from '@/lib/lang';
import api from '@/lib/api';
import Link from 'next/link';
import {
  HiOutlineUserGroup, HiOutlineUsers, HiOutlineCalendar,
  HiOutlineCurrencyBangladeshi, HiOutlineClipboardList,
  HiOutlineDocumentText, HiOutlineChartBar, HiOutlineBell,
} from 'react-icons/hi';

export default function StaffDashboard() {
  const { user } = useAuthStore();
  const { t } = useLang();
  const [stats, setStats] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/stats'),
      api.get('/notifications'),
    ]).then(([statsRes, notifRes]) => {
      setStats(statsRes.data.data);
      setNotifications((notifRes.data.data?.notifications || []).slice(0, 5));
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const quickLinks = [
    { href: '/dashboard/admin/students',   icon: <HiOutlineUserGroup className="w-6 h-6 text-primary-600"/>, label: t('Students', 'শিক্ষার্থী'), bg: 'bg-primary-50' },
    { href: '/dashboard/admin/teachers',   icon: <HiOutlineUsers className="w-6 h-6 text-blue-600"/>,      label: t('Teachers', 'শিক্ষক'),      bg: 'bg-blue-50' },
    { href: '/dashboard/admin/attendance', icon: <HiOutlineCalendar className="w-6 h-6 text-green-600"/>,   label: t('Attendance', 'উপস্থিতি'), bg: 'bg-green-50' },
    { href: '/dashboard/admin/fees',       icon: <HiOutlineCurrencyBangladeshi className="w-6 h-6 text-orange-500"/>, label: t('Fees', 'ফি'), bg: 'bg-orange-50' },
    { href: '/dashboard/admin/exams',      icon: <HiOutlineDocumentText className="w-6 h-6 text-violet-600"/>, label: t('Exams', 'পরীক্ষা'), bg: 'bg-violet-50' },
    { href: '/dashboard/admin/routine',    icon: <HiOutlineChartBar className="w-6 h-6 text-teal-600"/>,    label: t('Routine', 'রুটিন'),       bg: 'bg-teal-50' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('Welcome', 'স্বাগতম')}, {user?.name} 👋</h1>
        <p className="text-slate-500 text-sm mt-1">{t('Staff Dashboard', 'স্টাফ ড্যাশবোর্ড')}</p>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-3 gap-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="card h-20 animate-pulse bg-slate-100"/>)}</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: <HiOutlineUserGroup className="w-6 h-6 text-primary-600"/>, label: t('Total Students', 'মোট শিক্ষার্থী'), val: stats?.counts?.total_students || 0, bg: 'bg-primary-50' },
            { icon: <HiOutlineUsers className="w-6 h-6 text-blue-600"/>,         label: t('Total Teachers', 'মোট শিক্ষক'),    val: stats?.counts?.total_teachers || 0, bg: 'bg-blue-50' },
            { icon: <HiOutlineCalendar className="w-6 h-6 text-green-600"/>,     label: t("Today's Present", 'আজ উপস্থিত'),  val: stats?.todayAttendance?.present || 0, bg: 'bg-green-50' },
            { icon: <HiOutlineCurrencyBangladeshi className="w-6 h-6 text-orange-500"/>, label: t('Pending Fees', 'বকেয়া ফি'), val: `৳${Number(stats?.feeStats?.total_pending || 0).toLocaleString()}`, bg: 'bg-orange-50' },
          ].map(card => (
            <div key={card.label} className="stat-card">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.bg}`}>{card.icon}</div>
              <div>
                <p className="text-xl font-extrabold text-slate-900">{card.val}</p>
                <p className="text-xs text-slate-500">{card.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Links */}
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-4">{t('Quick Access', 'দ্রুত অ্যাক্সেস')}</h3>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {quickLinks.map(link => (
            <Link key={link.href} href={link.href}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl ${link.bg} hover:opacity-90 transition-all active:scale-95`}>
              {link.icon}
              <span className="text-xs font-semibold text-slate-700 text-center">{link.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Notifications */}
      {notifications.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <HiOutlineBell className="w-5 h-5 text-primary-600"/>
            {t('Recent Notifications', 'সাম্প্রতিক নোটিফিকেশন')}
          </h3>
          <div className="space-y-2">
            {notifications.map(n => (
              <div key={n.id} className={`flex items-start gap-3 p-3 rounded-xl ${n.is_read ? 'bg-slate-50' : 'bg-primary-50 ring-1 ring-primary-100'}`}>
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.is_read ? 'bg-slate-300' : 'bg-primary-500'}`}/>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 text-sm">{n.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{n.message}</p>
                </div>
                <span className="text-xs text-slate-400 shrink-0">{new Date(n.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

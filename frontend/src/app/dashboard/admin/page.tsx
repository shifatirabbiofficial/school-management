'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useLang } from '@/lib/lang';
import api from '@/lib/api';
import Link from 'next/link';
import {
  HiOutlineUserGroup, HiOutlineUsers, HiOutlineViewGrid, HiOutlineBookOpen,
  HiOutlineCollection, HiOutlineTrendingUp, HiOutlineCalendar,
  HiOutlineCurrencyBangladeshi, HiOutlineClipboardList, HiOutlinePencilAlt,
} from 'react-icons/hi';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, ResponsiveContainer, Legend,
} from 'recharts';

interface Stats {
  counts: {
    total_students: number; total_teachers: number; total_classes: number;
    total_sections: number; total_subjects: number; total_staff: number;
    published_exams: number; pending_fees: number; monthly_collection: number;
  };
  studentsPerClass: Array<{ name: string; name_bn: string; count: number }>;
  genderDist: Array<{ gender: string; count: number }>;
  recentUsers: Array<{ name: string; role: string; created_at: string }>;
  todayAttendance: { total: number; present: number; absent: number; late: number };
  feeStats: { total_invoiced: number; total_collected: number; total_pending: number };
}

const GENDER_COLORS = ['#6366f1', '#ec4899', '#94a3b8'];

function StatCard({ icon, label, labelBn, value, color, href, sub }: {
  icon: React.ReactNode; label: string; labelBn: string;
  value: number | string; color: string; href?: string; sub?: string;
}) {
  const { t } = useLang();
  const content = (
    <div className={`stat-card animate-slide-up ${href ? 'hover:shadow-md cursor-pointer transition-shadow' : ''}`}>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${color}`}>{icon}</div>
      <div>
        <p className="text-2xl font-extrabold text-slate-900">{typeof value === 'number' ? value.toLocaleString() : value}</p>
        <p className="text-sm text-slate-500">{t(label, labelBn)}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const { t, isBn } = useLang();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(({ data }) => setStats(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? ['Good Morning','শুভ সকাল'] : hour < 17 ? ['Good Afternoon','শুভ বিকেল'] : ['Good Evening','শুভ সন্ধ্যা'];

  const STAT_CARDS = [
    { icon:<HiOutlineUserGroup className="w-6 h-6 text-primary-600"/>, label:'Total Students', labelBn:'মোট শিক্ষার্থী', value:stats?.counts.total_students??'—', color:'bg-primary-50', href:'/dashboard/admin/students' },
    { icon:<HiOutlineUsers className="w-6 h-6 text-blue-600"/>,         label:'Teachers',       labelBn:'শিক্ষক',         value:stats?.counts.total_teachers??'—', color:'bg-blue-50',    href:'/dashboard/admin/teachers' },
    { icon:<HiOutlineViewGrid className="w-6 h-6 text-violet-600"/>,   label:'Classes',        labelBn:'শ্রেণী',          value:stats?.counts.total_classes??'—',  color:'bg-violet-50', href:'/dashboard/admin/classes' },
    { icon:<HiOutlineCollection className="w-6 h-6 text-teal-600"/>,   label:'Sections',       labelBn:'বিভাগ',          value:stats?.counts.total_sections??'—', color:'bg-teal-50',   href:'/dashboard/admin/sections' },
    { icon:<HiOutlineBookOpen className="w-6 h-6 text-orange-500"/>,   label:'Subjects',       labelBn:'বিষয়',           value:stats?.counts.total_subjects??'—', color:'bg-orange-50', href:'/dashboard/admin/subjects' },
    { icon:<HiOutlinePencilAlt className="w-6 h-6 text-green-600"/>,   label:'Exams Published',labelBn:'প্রকাশিত পরীক্ষা',value:stats?.counts.published_exams??'—',color:'bg-green-50',  href:'/dashboard/admin/exams' },
  ];

  const genderData = (stats?.genderDist||[]).map(g => ({
    name: g.gender==='male'?t('Male','ছেলে'):g.gender==='female'?t('Female','মেয়ে'):t('Other','অন্যান্য'),
    value: g.count,
  }));

  const classChartData = (stats?.studentsPerClass||[]).map(c => ({
    name: isBn?(c.name_bn||c.name):c.name,
    students: c.count,
  }));

  const roleColors: Record<string,string> = {
    admin:'bg-violet-100 text-violet-700', teacher:'bg-blue-100 text-blue-700',
    student:'bg-green-100 text-green-700',
  };

  const att = stats?.todayAttendance;
  const attPct = att?.total ? Math.round((att.present / att.total) * 100) : 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t(greeting[0], greeting[1])}, {user?.name.split(' ')[0]} 👋
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {new Date().toLocaleDateString(isBn?'bn-BD':'en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}
          </p>
        </div>
      </div>

      {/* Stat Cards */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({length:6}).map((_,i)=><div key={i} className="card h-24 animate-pulse bg-slate-100"/>)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {STAT_CARDS.map(c=><StatCard key={c.label} {...c}/>)}
        </div>
      )}

      {/* Middle row: Attendance + Fees */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today's Attendance */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <HiOutlineCalendar className="w-5 h-5 text-primary-500"/>
              {t("Today's Attendance","আজকের উপস্থিতি")}
            </h3>
            <Link href="/dashboard/admin/attendance" className="text-xs text-primary-600 hover:underline">{t('View All','সব দেখুন')}</Link>
          </div>
          {loading ? <div className="h-32 bg-slate-100 animate-pulse rounded-xl"/> : att ? (
            <>
              <div className="text-center mb-3">
                <p className="text-4xl font-extrabold text-slate-900">{attPct}%</p>
                <p className="text-xs text-slate-400 mt-1">{t('Attendance Rate','উপস্থিতির হার')}</p>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 mb-4">
                <div className={`h-2 rounded-full ${attPct>=75?'bg-green-400':attPct>=50?'bg-amber-400':'bg-red-400'}`}
                  style={{width:`${attPct}%`}}/>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-green-50 rounded-xl p-2"><p className="font-bold text-green-700 text-lg">{att.present}</p><p className="text-green-600">{t('Present','উপস্থিত')}</p></div>
                <div className="bg-red-50 rounded-xl p-2"><p className="font-bold text-red-600 text-lg">{att.absent}</p><p className="text-red-500">{t('Absent','অনুপস্থিত')}</p></div>
                <div className="bg-amber-50 rounded-xl p-2"><p className="font-bold text-amber-600 text-lg">{att.late}</p><p className="text-amber-500">{t('Late','দেরি')}</p></div>
              </div>
            </> ) : <p className="text-center text-slate-400 py-8 text-sm">{t('No data','ডেটা নেই')}</p>}
        </div>

        {/* Fee Summary */}
        <div className="card md:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <HiOutlineCurrencyBangladeshi className="w-5 h-5 text-green-600"/>
              {t('Fee Collection','ফি সংগ্রহ')}
            </h3>
            <Link href="/dashboard/admin/fees" className="text-xs text-primary-600 hover:underline">{t('View All','সব দেখুন')}</Link>
          </div>
          {loading ? <div className="h-32 bg-slate-100 animate-pulse rounded-xl"/> : stats?.feeStats ? (
            <div className="grid grid-cols-3 gap-4">
              {[
                {label:t('Total Invoiced','মোট ইনভয়েস'), val:stats.feeStats.total_invoiced, color:'text-slate-800'},
                {label:t('Collected','সংগৃহীত'), val:stats.feeStats.total_collected, color:'text-green-700'},
                {label:t('Pending','বাকি'), val:stats.feeStats.total_pending, color:'text-red-600'},
              ].map(item => (
                <div key={item.label} className="bg-slate-50 rounded-2xl p-4 text-center">
                  <p className={`text-xl font-extrabold ${item.color}`}>৳{Number(item.val).toLocaleString()}</p>
                  <p className="text-xs text-slate-500 mt-1">{item.label}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <h3 className="font-bold text-slate-800 mb-4">{t('Students per Class','শ্রেণী অনুযায়ী শিক্ষার্থী')}</h3>
          {loading ? <div className="h-56 bg-slate-100 animate-pulse rounded-xl"/> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={classChartData} margin={{top:0,right:0,left:-20,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                <XAxis dataKey="name" tick={{fontSize:11}}/>
                <YAxis tick={{fontSize:11}}/>
                <Tooltip contentStyle={{borderRadius:'12px',border:'1px solid #e2e8f0',fontSize:'13px'}}/>
                <Bar dataKey="students" fill="#6366f1" radius={[6,6,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-4">{t('Gender Distribution','লিঙ্গ বিতরণ')}</h3>
          {loading||genderData.length===0 ? (
            <div className="h-56 flex items-center justify-center text-slate-400 text-sm">
              {loading ? <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin"/> : t('No data','ডেটা নেই')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={genderData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value">
                  {genderData.map((_,i)=><Cell key={i} fill={GENDER_COLORS[i%GENDER_COLORS.length]}/>)}
                </Pie>
                <Tooltip contentStyle={{borderRadius:'12px',border:'1px solid #e2e8f0',fontSize:'13px'}}/>
                <Legend iconType="circle" iconSize={10} formatter={val=><span style={{fontSize:12}}>{val}</span>}/>
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-4">{t('Recent Registrations (7 days)','সাম্প্রতিক নিবন্ধন (৭ দিন)')}</h3>
          {loading ? <div className="space-y-2">{Array.from({length:4}).map((_,i)=><div key={i} className="h-10 bg-slate-100 animate-pulse rounded-xl"/>)}</div>
          : !stats?.recentUsers.length ? (
            <p className="text-slate-400 text-sm py-6 text-center">{t('No recent registrations','কোনো সাম্প্রতিক নিবন্ধন নেই')}</p>
          ) : (
            <div className="space-y-2">
              {stats.recentUsers.map((u,i)=>(
                <div key={i} className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl">
                  <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center font-bold text-primary-700 text-sm">{u.name.charAt(0)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 text-sm truncate">{u.name}</p>
                    <span className={`badge text-xs ${roleColors[u.role]||'bg-slate-100 text-slate-600'}`}>{u.role}</span>
                  </div>
                  <span className="text-xs text-slate-400">{new Date(u.created_at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-4">{t('Quick Actions','দ্রুত কার্যক্রম')}</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { href:'/dashboard/admin/students', icon:<HiOutlineUserGroup className="w-6 h-6"/>, label:t('Add Student','শিক্ষার্থী যোগ'), color:'bg-primary-50 text-primary-700 hover:bg-primary-100' },
              { href:'/dashboard/admin/teachers', icon:<HiOutlineUsers className="w-6 h-6"/>,    label:t('Add Teacher','শিক্ষক যোগ'),    color:'bg-blue-50 text-blue-700 hover:bg-blue-100' },
              { href:'/dashboard/admin/exams',    icon:<HiOutlinePencilAlt className="w-6 h-6"/>, label:t('New Exam','নতুন পরীক্ষা'),    color:'bg-green-50 text-green-700 hover:bg-green-100' },
              { href:'/dashboard/admin/fees',     icon:<HiOutlineCurrencyBangladeshi className="w-6 h-6"/>, label:t('Fee Invoice','ফি ইনভয়েস'), color:'bg-orange-50 text-orange-700 hover:bg-orange-100' },
              { href:'/dashboard/admin/assignments',icon:<HiOutlineClipboardList className="w-6 h-6"/>, label:t('Assignment','অ্যাসাইনমেন্ট'), color:'bg-violet-50 text-violet-700 hover:bg-violet-100' },
              { href:'/dashboard/admin/attendance',icon:<HiOutlineCalendar className="w-6 h-6"/>, label:t('Attendance','উপস্থিতি'),      color:'bg-teal-50 text-teal-700 hover:bg-teal-100' },
            ].map(a=>(
              <Link key={a.href} href={a.href}
                className={`flex items-center gap-3 p-4 rounded-2xl font-semibold text-sm transition-all ${a.color}`}>
                {a.icon}<span>{a.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

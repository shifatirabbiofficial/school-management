'use client';
import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import {
  HiOutlineCalendar, HiOutlineCheck, HiOutlineX, HiOutlineClock,
  HiOutlineSave, HiOutlineDocumentReport, HiOutlineRefresh,
} from 'react-icons/hi';
import clsx from 'clsx';

type Status = 'present' | 'absent' | 'late' | 'excused';

const STATUS_CYCLE: Status[] = ['present', 'absent', 'late', 'excused'];
const STATUS_STYLE: Record<Status, string> = {
  present: 'bg-green-100 text-green-700 border-green-300',
  absent:  'bg-red-100 text-red-700 border-red-300',
  late:    'bg-amber-100 text-amber-700 border-amber-300',
  excused: 'bg-blue-100 text-blue-700 border-blue-300',
};
const STATUS_ICON: Record<Status, React.ReactNode> = {
  present: <HiOutlineCheck className="w-4 h-4"/>,
  absent:  <HiOutlineX className="w-4 h-4"/>,
  late:    <HiOutlineClock className="w-4 h-4"/>,
  excused: <HiOutlineCalendar className="w-4 h-4"/>,
};

export default function AttendancePage() {
  const { t, isBn } = useLang();
  const [tab, setTab] = useState<'take' | 'monthly'>('take');
  const [classes, setClasses] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [selClass, setSelClass] = useState('');
  const [selSection, setSelSection] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [students, setStudents] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<Record<number, Status>>({});
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/classes/list').then(({ data }) => setClasses(data.data)).catch(console.error);
  }, []);

  useEffect(() => {
    if (selClass) {
      api.get(`/sections/by-class/${selClass}`).then(({ data }) => setSections(data.data)).catch(console.error);
    } else { setSections([]); setSelSection(''); }
  }, [selClass]);

  const loadAttendance = useCallback(async () => {
    if (!selClass) return;
    setLoading(true);
    try {
      const { data } = await api.get('/attendance', {
        params: { class_id: selClass, section_id: selSection || undefined, date },
      });
      const attData = data.data;
      // API returns { students, summary }
      const stuList = Array.isArray(attData) ? attData : (attData?.students || []);
      setSummary(attData?.summary || {});
      setStudents(stuList);
      const init: Record<number, Status> = {};
      stuList.forEach((s: any) => { init[s.student_id] = s.status || 'present'; });
      setStatuses(init);
    } catch { toast.error(t('Failed to load', 'লোড ব্যর্থ')); }
    finally { setLoading(false); }
  }, [selClass, selSection, date]);

  useEffect(() => { if (selClass && tab === 'take') loadAttendance(); }, [selClass, selSection, date, tab]);

  const loadMonthly = useCallback(async () => {
    if (!selClass) return;
    setLoading(true);
    try {
      const { data } = await api.get('/attendance/monthly', {
        params: { class_id: selClass, section_id: selSection || undefined, month },
      });
      setMonthlyData(Array.isArray(data.data) ? data.data : []);
    } catch { toast.error(t('Failed to load report', 'রিপোর্ট লোড ব্যর্থ')); }
    finally { setLoading(false); }
  }, [selClass, selSection, month]);

  useEffect(() => { if (selClass && tab === 'monthly') loadMonthly(); }, [selClass, selSection, month, tab]);

  const saveAttendance = async () => {
    if (!selClass || !students.length) return;
    setSaving(true);
    try {
      const records = students.map((s: any) => ({
        student_id: s.student_id,
        status: statuses[s.student_id] || 'present',
      }));
      await api.post('/attendance/bulk', {
        class_id: parseInt(selClass),
        section_id: selSection ? parseInt(selSection) : null,
        date, records,
      });
      toast.success(t('Attendance saved!', 'উপস্থিতি সংরক্ষিত!'));
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('Save failed', 'সংরক্ষণ ব্যর্থ'));
    } finally { setSaving(false); }
  };

  const toggle = (id: number) => {
    setStatuses(prev => {
      const cur = prev[id] || 'present';
      return { ...prev, [id]: STATUS_CYCLE[(STATUS_CYCLE.indexOf(cur) + 1) % STATUS_CYCLE.length] };
    });
  };

  const markAll = (st: Status) => {
    const next: Record<number, Status> = {};
    students.forEach((s: any) => { next[s.student_id] = st; });
    setStatuses(next);
  };

  const presentCount = Object.values(statuses).filter(s => s === 'present').length;
  const absentCount  = Object.values(statuses).filter(s => s === 'absent').length;
  const lateCount    = Object.values(statuses).filter(s => s === 'late').length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Attendance', 'উপস্থিতি')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('Daily attendance & monthly reports', 'দৈনিক উপস্থিতি ও মাসিক রিপোর্ট')}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {(['take','monthly'] as const).map(tb => (
          <button key={tb} onClick={() => setTab(tb)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${tab===tb?'bg-white text-slate-900 shadow-sm':'text-slate-500 hover:text-slate-700'}`}>
            {tb==='take' ? t('Take Attendance','উপস্থিতি নিন') : t('Monthly Report','মাসিক রিপোর্ট')}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select value={selClass} onChange={e => { setSelClass(e.target.value); setSelSection(''); }} className="input w-52">
          <option value="">{t('Select Class','শ্রেণী নির্বাচন করুন')}</option>
          {classes.map(c => <option key={c.id} value={c.id}>{isBn?(c.name_bn||c.name):c.name}</option>)}
        </select>
        {sections.length > 0 && (
          <select value={selSection} onChange={e => setSelSection(e.target.value)} className="input w-36">
            <option value="">{t('All Sections','সব বিভাগ')}</option>
            {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        {tab === 'take'
          ? <input type="date" value={date} onChange={e => setDate(e.target.value)} className="input w-44"/>
          : <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="input w-44"/>
        }
        <button onClick={tab==='take'?loadAttendance:loadMonthly} className="btn-secondary">
          <HiOutlineRefresh className="w-4 h-4"/>{t('Refresh','রিফ্রেশ')}
        </button>
        {tab === 'take' && students.length > 0 && (
          <button onClick={saveAttendance} disabled={saving} className="btn-primary ml-auto">
            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> :
              <><HiOutlineSave className="w-4 h-4"/>{t('Save Attendance','উপস্থিতি সংরক্ষণ করুন')}</>}
          </button>
        )}
      </div>

      {/* TAKE ATTENDANCE TAB */}
      {tab === 'take' && (
        <>
          {!selClass ? (
            <div className="card text-center py-16 text-slate-400">
              <HiOutlineCalendar className="w-12 h-12 mx-auto mb-3 opacity-30"/>
              <p>{t('Select a class to take attendance','উপস্থিতি নিতে শ্রেণী নির্বাচন করুন')}</p>
            </div>
          ) : (
            <div className="card">
              {/* Summary row */}
              {students.length > 0 && (
                <div className="flex flex-wrap items-center gap-4 mb-5">
                  <div className="flex gap-3 text-sm font-semibold">
                    <span className="text-green-600">{presentCount} {t('Present','উপস্থিত')}</span>
                    <span className="text-red-500">{absentCount} {t('Absent','অনুপস্থিত')}</span>
                    <span className="text-amber-500">{lateCount} {t('Late','দেরি')}</span>
                    <span className="text-slate-400">/ {students.length} {t('Total','মোট')}</span>
                  </div>
                  <div className="flex gap-2 ml-auto flex-wrap">
                    <span className="text-xs text-slate-400 self-center">{t('Mark all:','সবাইকে:')}</span>
                    {STATUS_CYCLE.map(st => (
                      <button key={st} onClick={() => markAll(st)}
                        className={`btn btn-sm border ${STATUS_STYLE[st]}`}>
                        {STATUS_ICON[st]}<span className="capitalize text-xs">{st}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {Array.from({length:9}).map((_,i)=><div key={i} className="h-14 bg-slate-100 animate-pulse rounded-xl"/>)}
                </div>
              ) : students.length === 0 ? (
                <p className="text-center text-slate-400 py-8 text-sm">{t('No students found','কোনো শিক্ষার্থী পাওয়া যায়নি')}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                  {students.map((s: any) => {
                    const st = statuses[s.student_id] || 'present';
                    return (
                      <button key={s.student_id} onClick={() => toggle(s.student_id)}
                        className={clsx('flex items-center gap-2.5 px-3 py-2.5 rounded-xl border-2 text-left transition-all hover:scale-[1.01]', STATUS_STYLE[st])}>
                        <div className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center shrink-0">{STATUS_ICON[st]}</div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm truncate">{s.name}</p>
                          {s.roll_number && <p className="text-xs opacity-60">#{s.roll_number}</p>}
                        </div>
                        <span className="text-xs font-black uppercase bg-white/40 rounded px-1">{st.charAt(0)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* MONTHLY REPORT TAB */}
      {tab === 'monthly' && (
        <>
          {!selClass ? (
            <div className="card text-center py-16 text-slate-400">
              <HiOutlineDocumentReport className="w-12 h-12 mx-auto mb-3 opacity-30"/>
              <p>{t('Select a class to view monthly report','মাসিক রিপোর্ট দেখতে শ্রেণী নির্বাচন করুন')}</p>
            </div>
          ) : loading ? (
            <div className="card h-48 animate-pulse bg-slate-100"/>
          ) : monthlyData.length === 0 ? (
            <div className="card text-center py-12 text-slate-400 text-sm">
              {t('No attendance records for this month','এই মাসে কোনো উপস্থিতি রেকর্ড নেই')}
            </div>
          ) : (
            <div className="card p-0">
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t('Roll','রোল')}</th>
                      <th>{t('Student','শিক্ষার্থী')}</th>
                      <th className="text-green-600">{t('Present','উপস্থিত')}</th>
                      <th className="text-red-500">{t('Absent','অনুপস্থিত')}</th>
                      <th className="text-amber-500">{t('Late','দেরি')}</th>
                      <th>{t('Total Days','মোট দিন')}</th>
                      <th>{t('% Present','% উপস্থিত')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyData.map((row: any) => {
                      const pct = row.total_days > 0 ? Math.round((row.present / row.total_days) * 100) : 0;
                      return (
                        <tr key={row.student_id}>
                          <td className="font-mono font-bold text-slate-500">{row.roll_number||'—'}</td>
                          <td className="font-semibold">{row.name}</td>
                          <td className="text-green-600 font-bold">{row.present}</td>
                          <td className="text-red-500 font-bold">{row.absent}</td>
                          <td className="text-amber-500 font-bold">{row.late}</td>
                          <td>{row.total_days}</td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-slate-100 rounded-full h-1.5 w-16">
                                <div className={`h-1.5 rounded-full ${pct>=75?'bg-green-400':pct>=50?'bg-amber-400':'bg-red-400'}`}
                                  style={{width:`${pct}%`}}/>
                              </div>
                              <span className={`text-xs font-bold ${pct>=75?'text-green-600':pct>=50?'text-amber-600':'text-red-600'}`}>{pct}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

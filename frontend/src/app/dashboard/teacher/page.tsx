'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useLang } from '@/lib/lang';
import api from '@/lib/api';
import Link from 'next/link';
import {
  HiOutlineUserGroup, HiOutlineCalendar, HiOutlineClipboardList,
  HiOutlineBookOpen, HiOutlineCheck, HiOutlineX, HiOutlineClock,
  HiOutlineSave, HiOutlineChartBar, HiOutlineAcademicCap,
} from 'react-icons/hi';
import clsx from 'clsx';
import toast from 'react-hot-toast';

type AttStatus = 'present' | 'absent' | 'late' | 'excused';
const STATUS_CYCLE: AttStatus[] = ['present', 'absent', 'late', 'excused'];
const STATUS_STYLE: Record<AttStatus, string> = {
  present: 'bg-green-100 text-green-700 border-green-300',
  absent:  'bg-red-100 text-red-700 border-red-300',
  late:    'bg-amber-100 text-amber-700 border-amber-300',
  excused: 'bg-blue-100 text-blue-700 border-blue-300',
};
const STATUS_ICON: Record<AttStatus, React.ReactNode> = {
  present: <HiOutlineCheck className="w-4 h-4"/>,
  absent:  <HiOutlineX className="w-4 h-4"/>,
  late:    <HiOutlineClock className="w-4 h-4"/>,
  excused: <HiOutlineCalendar className="w-4 h-4"/>,
};
const GRADE_COLORS: Record<string,string> = {
  'A+':'bg-emerald-100 text-emerald-700','A':'bg-green-100 text-green-700',
  'A-':'bg-teal-100 text-teal-700','B':'bg-blue-100 text-blue-700',
  'C':'bg-amber-100 text-amber-700','D':'bg-orange-100 text-orange-700','F':'bg-red-100 text-red-700',
};

export default function TeacherDashboard() {
  const { user } = useAuthStore();
  const { t, isBn } = useLang();
  const [tab, setTab] = useState<'attendance'|'subjects'|'results'|'assignments'>('attendance');
  const [classes, setClasses]   = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [mySubjects, setMySubjects] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [exams, setExams]       = useState<any[]>([]);
  const [selExam, setSelExam]   = useState<any>(null);
  const [results, setResults]   = useState<any[]>([]);
  const [loadingResults, setLoadingResults] = useState(false);
  const [attDate, setAttDate]   = useState(new Date().toISOString().split('T')[0]);
  const [attClass, setAttClass] = useState('');
  const [attSection, setAttSection] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<Record<number, AttStatus>>({});
  const [saving, setSaving]     = useState(false);
  const [loadingAtt, setLoadingAtt] = useState(false);

  useEffect(() => {
    api.get('/classes/list').then(({ data }) => setClasses(data.data)).catch(console.error);
    api.get('/assignments', { params: { limit: 10 } }).then(({ data }) => setAssignments(data.data)).catch(console.error);
    // Get teacher's assigned subjects
    api.get('/subjects', { params: { limit: 100 } }).then(({ data }) => setMySubjects(data.data)).catch(console.error);
    api.get('/exams', { params: { limit: 20 } }).then(({ data }) => {
      const published = (data.data || []).filter((e: any) => e.result_published === 1);
      setExams(published);
      if (published.length) setSelExam(published[0]);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    if (attClass) api.get(`/sections/by-class/${attClass}`).then(({ data }) => setSections(data.data)).catch(console.error);
    else setSections([]);
  }, [attClass]);

  useEffect(() => {
    if (!attClass) { setStudents([]); setStatuses({}); return; }
    setLoadingAtt(true);
    Promise.all([
      api.get('/students', { params: { class_id: attClass, section_id: attSection||undefined, limit: 100 } }),
      api.get('/attendance', { params: { class_id: attClass, section_id: attSection||undefined, date: attDate } }),
    ]).then(([stuRes, attRes]) => {
      const stus = stuRes.data.data || [];
      setStudents(stus);
      const existing: Record<number, AttStatus> = {};
      (attRes.data.data || []).forEach((r: any) => { existing[r.student_id] = r.status; });
      const init: Record<number, AttStatus> = {};
      stus.forEach((s: any) => { init[s.id] = existing[s.id] || 'present'; });
      setStatuses(init);
    }).catch(console.error).finally(() => setLoadingAtt(false));
  }, [attClass, attSection, attDate]);

  useEffect(() => {
    if (!selExam) return;
    setLoadingResults(true);
    api.get(`/exams/${selExam.id}/results`)
      .then(({ data }) => setResults(data.data || []))
      .catch(console.error)
      .finally(() => setLoadingResults(false));
  }, [selExam]);

  const saveAttendance = async () => {
    if (!attClass || !students.length) return;
    setSaving(true);
    try {
      const records = students.map(s => ({ student_id: s.id, status: statuses[s.id] || 'present' }));
      await api.post('/attendance/bulk', {
        class_id: parseInt(attClass), section_id: attSection ? parseInt(attSection) : null, date: attDate, records,
      });
      toast.success(t('Attendance saved!', 'উপস্থিতি সংরক্ষিত!'));
    } catch (err: any) { toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ')); }
    finally { setSaving(false); }
  };

  const toggle = (id: number) => setStatuses(prev => ({
    ...prev, [id]: STATUS_CYCLE[(STATUS_CYCLE.indexOf(prev[id]||'present')+1)%STATUS_CYCLE.length]
  }));
  const markAll = (st: AttStatus) => { const n: Record<number,AttStatus>={};students.forEach(s=>{n[s.id]=st;}); setStatuses(n); };

  const presentCount = Object.values(statuses).filter(s=>s==='present').length;
  const absentCount  = Object.values(statuses).filter(s=>s==='absent').length;

  const TABS = [
    { id: 'attendance', label: t('Attendance', 'উপস্থিতি'), icon: <HiOutlineCalendar className="w-4 h-4"/> },
    { id: 'subjects',   label: t('My Subjects', 'আমার বিষয়'), icon: <HiOutlineBookOpen className="w-4 h-4"/> },
    { id: 'results',    label: t('Class Results', 'শ্রেণীর ফলাফল'), icon: <HiOutlineChartBar className="w-4 h-4"/> },
    { id: 'assignments',label: t('Assignments', 'অ্যাসাইনমেন্ট'), icon: <HiOutlineClipboardList className="w-4 h-4"/> },
  ] as const;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Welcome','স্বাগতম')}, {user?.name} 👋</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {new Date().toLocaleDateString(isBn?'bn-BD':'en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="stat-card py-3 px-4">
            <div className="w-9 h-9 bg-green-50 rounded-xl flex items-center justify-center shrink-0"><HiOutlineCheck className="w-5 h-5 text-green-600"/></div>
            <div><p className="text-lg font-extrabold text-slate-900">{presentCount||'—'}</p><p className="text-xs text-slate-500">{t('Present','উপস্থিত')}</p></div>
          </div>
          <div className="stat-card py-3 px-4">
            <div className="w-9 h-9 bg-red-50 rounded-xl flex items-center justify-center shrink-0"><HiOutlineX className="w-5 h-5 text-red-500"/></div>
            <div><p className="text-lg font-extrabold text-slate-900">{absentCount||'—'}</p><p className="text-xs text-slate-500">{t('Absent','অনুপস্থিত')}</p></div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit flex-wrap">
        {TABS.map(tb => (
          <button key={tb.id} onClick={() => setTab(tb.id as any)}
            className={clsx('flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all',
              tab===tb.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700')}>
            {tb.icon}{tb.label}
          </button>
        ))}
      </div>

      {/* ATTENDANCE TAB */}
      {tab === 'attendance' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <h2 className="font-bold text-slate-900">{t('Take Attendance','উপস্থিতি নিন')}</h2>
            {students.length > 0 && (
              <button onClick={saveAttendance} disabled={saving} className="btn-primary">
                {saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:
                  <><HiOutlineSave className="w-4 h-4"/>{t('Save','সংরক্ষণ করুন')}</>}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-3 mb-4">
            <input type="date" value={attDate} onChange={e=>setAttDate(e.target.value)} className="input w-44"/>
            <select value={attClass} onChange={e=>{setAttClass(e.target.value);setAttSection('');}} className="input w-52">
              <option value="">{t('Select Class','শ্রেণী নির্বাচন করুন')}</option>
              {classes.map(c=><option key={c.id} value={c.id}>{isBn?(c.name_bn||c.name):c.name}</option>)}
            </select>
            {sections.length>0&&(
              <select value={attSection} onChange={e=>setAttSection(e.target.value)} className="input w-36">
                <option value="">{t('All Sections','সব বিভাগ')}</option>
                {sections.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            )}
          </div>
          {students.length>0&&(
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="text-xs text-slate-400 self-center">{t('Mark all:','সবাইকে:')}</span>
              {STATUS_CYCLE.map(st=>(
                <button key={st} onClick={()=>markAll(st)} className={clsx('btn btn-sm border text-xs capitalize',STATUS_STYLE[st])}>
                  {STATUS_ICON[st]}{st}
                </button>
              ))}
              <span className="ml-auto text-sm text-slate-600">{presentCount}/{students.length} {t('present','উপস্থিত')}</span>
            </div>
          )}
          {loadingAtt?(
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Array.from({length:9}).map((_,i)=><div key={i} className="h-14 bg-slate-100 animate-pulse rounded-xl"/>)}
            </div>
          ):!attClass?(
            <div className="text-center py-12 text-slate-400">
              <HiOutlineCalendar className="w-12 h-12 mx-auto mb-3 opacity-30"/>
              <p className="text-sm">{t('Select a class to take attendance','শ্রেণী নির্বাচন করুন')}</p>
            </div>
          ):students.length===0?(
            <p className="text-center text-slate-400 py-8 text-sm">{t('No students found','কোনো শিক্ষার্থী নেই')}</p>
          ):(
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 max-h-[500px] overflow-y-auto pr-1">
              {students.map(s=>{
                const st=statuses[s.id]||'present';
                return (
                  <button key={s.id} onClick={()=>toggle(s.id)}
                    className={clsx('flex items-center gap-2.5 px-3 py-2.5 rounded-xl border-2 text-left transition-all hover:scale-[1.01] active:scale-[0.99]',STATUS_STYLE[st])}>
                    <div className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center shrink-0">{STATUS_ICON[st]}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{s.name}</p>
                      {s.roll_number&&<p className="text-xs opacity-60">Roll: {s.roll_number}</p>}
                    </div>
                    <span className="text-xs font-black uppercase bg-white/40 rounded px-1.5">{st.charAt(0)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MY SUBJECTS TAB */}
      {tab === 'subjects' && (
        <div className="card">
          <h2 className="font-bold text-slate-900 mb-4">{t('My Assigned Subjects','আমার নিয়োগকৃত বিষয়')}</h2>
          {mySubjects.length===0?(
            <p className="text-center text-slate-400 py-8">{t('No subjects assigned','কোনো বিষয় নিয়োগ নেই')}</p>
          ):(
            <div className="table-wrapper">
              <table className="table">
                <thead><tr>
                  <th>{t('Subject','বিষয়')}</th><th>{t('Code','কোড')}</th>
                  <th>{t('Class','শ্রেণী')}</th><th>{t('Type','ধরন')}</th>
                  <th>{t('Full Marks','পূর্ণ')}</th><th>{t('Pass','পাস')}</th>
                </tr></thead>
                <tbody>
                  {mySubjects.slice(0,20).map((s:any)=>(
                    <tr key={s.id}>
                      <td><p className="font-semibold">{isBn?(s.name_bn||s.name):s.name}</p></td>
                      <td><span className="badge bg-slate-100 text-slate-600 text-xs">{s.subject_code||'—'}</span></td>
                      <td><span className="badge bg-blue-50 text-blue-700">{isBn?(s.class_name_bn||s.class_name):s.class_name}</span></td>
                      <td><span className={clsx('badge text-xs',s.type==='mandatory'?'bg-blue-50 text-blue-700':s.type==='practical'?'bg-green-50 text-green-700':'bg-amber-50 text-amber-700')}>{s.type}</span></td>
                      <td className="font-semibold">{s.full_marks}</td>
                      <td className="text-slate-500">{s.pass_marks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* CLASS RESULTS TAB */}
      {tab === 'results' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <h2 className="font-bold text-slate-900">{t('Class Results','শ্রেণীর ফলাফল')}</h2>
            {exams.length>0&&(
              <select value={selExam?.id||''} onChange={e=>setSelExam(exams.find(ex=>ex.id===parseInt(e.target.value)))} className="input w-56 py-2 text-sm">
                {exams.map(ex=><option key={ex.id} value={ex.id}>{isBn?(ex.name_bn||ex.name):ex.name}</option>)}
              </select>
            )}
          </div>
          {exams.length===0?(
            <p className="text-center text-slate-400 py-8 text-sm">{t('No published results yet','এখনো কোনো ফলাফল প্রকাশিত হয়নি')}</p>
          ):loadingResults?(
            <div className="h-40 animate-pulse bg-slate-100 rounded-xl"/>
          ):(
            <div className="table-wrapper">
              <table className="table">
                <thead><tr>
                  <th>{t('Rank','র‍্যাংক')}</th><th>{t('Student','শিক্ষার্থী')}</th>
                  <th>{t('Obtained','প্রাপ্ত')}</th><th>{t('%','%')}</th>
                  <th>GPA</th><th>{t('Grade','গ্রেড')}</th><th>{t('Result','ফলাফল')}</th>
                  <th>{t('Marksheet','নম্বরপত্র')}</th>
                </tr></thead>
                <tbody>
                  {results.map((r:any)=>(
                    <tr key={r.student_id}>
                      <td className="font-bold text-slate-600">#{r.rank_in_class}</td>
                      <td><p className="font-semibold">{r.student_name}</p><p className="text-xs text-slate-400">{r.sid||r.roll_number}</p></td>
                      <td className="font-semibold">{r.obtained_marks}/{r.total_marks}</td>
                      <td>{parseFloat(r.percentage).toFixed(1)}%</td>
                      <td className="font-bold">{parseFloat(r.gpa).toFixed(2)}</td>
                      <td><span className={clsx('badge',GRADE_COLORS[r.grade]||'bg-slate-100')}>{r.grade}</span></td>
                      <td><span className={clsx('badge',r.is_passed?'bg-green-50 text-green-700':'bg-red-50 text-red-600')}>{r.is_passed?t('Pass','পাস'):t('Fail','ফেল')}</span></td>
                      <td>
                        <Link href={`/dashboard/admin/marksheet/${selExam?.id}/${r.student_id}`} target="_blank"
                          className="btn btn-sm bg-primary-50 text-primary-700 hover:bg-primary-100 text-xs">🖨️</Link>
                      </td>
                    </tr>
                  ))}
                  {results.length===0&&<tr><td colSpan={8} className="text-center text-slate-400 py-8">{t('No results','কোনো ফলাফল নেই')}</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ASSIGNMENTS TAB */}
      {tab === 'assignments' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">{t('My Assignments','আমার অ্যাসাইনমেন্ট')}</h2>
            <Link href="/dashboard/admin/assignments" className="btn-primary btn-sm">
              <HiOutlineClipboardList className="w-4 h-4"/>{t('Manage All','সব পরিচালনা')}
            </Link>
          </div>
          {assignments.length===0?(
            <div className="card text-center py-12 text-slate-400">
              <HiOutlineClipboardList className="w-12 h-12 mx-auto mb-3 opacity-30"/>
              <p>{t('No assignments yet','এখনো কোনো অ্যাসাইনমেন্ট নেই')}</p>
            </div>
          ):(
            <div className="space-y-3">
              {assignments.slice(0,8).map((a:any)=>{
                const isOverdue=new Date(a.due_date)<new Date();
                return (
                  <div key={a.id} className={clsx('card flex items-center gap-4 py-3',isOverdue&&'border-red-200')}>
                    <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center shrink-0',isOverdue?'bg-red-50':'bg-orange-50')}>
                      <HiOutlineClipboardList className={clsx('w-5 h-5',isOverdue?'text-red-500':'text-orange-500')}/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{isBn?(a.title_bn||a.title):a.title}</p>
                      <p className="text-xs text-slate-400">{a.class_name} • {a.subject_name}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={clsx('text-xs font-semibold',isOverdue?'text-red-600':'text-slate-500')}>{a.due_date?.split('T')[0]}</p>
                      <p className="text-xs text-slate-400">{a.submission_count||0} {t('submitted','জমা')}</p>
                    </div>
                    <Link href="/dashboard/admin/assignments" className="btn btn-sm btn-secondary shrink-0">
                      {t('View','দেখুন')}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useLang } from '@/lib/lang';
import api from '@/lib/api';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  HiOutlineAcademicCap, HiOutlineCalendar, HiOutlineClipboardList,
  HiOutlineDocumentText, HiOutlineChartBar, HiOutlineBookOpen,
  HiOutlineCurrencyBangladeshi, HiOutlineCheck, HiOutlineX, HiOutlineTable,
  HiOutlinePrinter, HiOutlinePaperAirplane,
} from 'react-icons/hi';
import clsx from 'clsx';

const GRADE_COLORS: Record<string, string> = {
  'A+': 'bg-emerald-100 text-emerald-700', 'A':  'bg-green-100 text-green-700',
  'A-': 'bg-teal-100 text-teal-700',       'B':  'bg-blue-100 text-blue-700',
  'C':  'bg-amber-100 text-amber-700',      'D':  'bg-orange-100 text-orange-700',
  'F':  'bg-red-100 text-red-700',
};
const STATUS_STYLE: Record<string,string> = {
  paid:'bg-green-50 text-green-700', pending:'bg-amber-50 text-amber-700',
  overdue:'bg-red-50 text-red-600',  partial:'bg-blue-50 text-blue-700', waived:'bg-slate-100 text-slate-500',
};

export default function StudentDashboard() {
  const { user } = useAuthStore();
  const { t, isBn } = useLang();
  const [tab, setTab] = useState<'results'|'attendance'|'assignments'|'routine'|'fees'>('results');
  const [studentProfile, setStudentProfile] = useState<any>(null);
  const [exams, setExams]         = useState<any[]>([]);
  const [selectedExam, setSelectedExam] = useState<any>(null);
  const [marksheet, setMarksheet] = useState<any>(null);
  const [attSummary, setAttSummary] = useState<any>(null);
  const [attMonthly, setAttMonthly] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [invoices, setInvoices]   = useState<any[]>([]);
  const [routine, setRoutine]     = useState<any[]>([]);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [loading, setLoading]     = useState(true);
  const [submitting, setSubmitting] = useState<number|null>(null);
  const { register, handleSubmit, reset } = useForm<{ submission_text: string }>();
  const [submitModal, setSubmitModal] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const stuRes = await api.get('/students', { params: { limit: 1 } });
        if (!stuRes.data.data?.length) return;
        const stu = stuRes.data.data[0];
        setStudentProfile(stu);
        const [examRes, asnRes, invRes, attRes] = await Promise.all([
          api.get('/exams', { params: { class_id: stu.class_id, limit: 20 } }),
          api.get('/assignments', { params: { class_id: stu.class_id, limit: 20 } }),
          api.get('/fees/invoices', { params: { limit: 10 } }),
          api.get(`/attendance/student/${stu.id}/summary`, { params: { year: new Date().getFullYear() } }),
        ]);
        const published = (examRes.data.data||[]).filter((e:any)=>e.result_published===1);
        setExams(published);
        if (published.length) setSelectedExam(published[0]);
        setAssignments(asnRes.data.data||[]);
        setInvoices(invRes.data.data||[]);
        if (attRes.data.data) {
          setAttSummary(attRes.data.data.summary);
          setAttMonthly(attRes.data.data.monthly||[]);
        }
        // Load routine
        if (stu.class_id) {
          const routRes = await api.get('/routine', { params: { class_id: stu.class_id, section_id: stu.section_id||undefined } });
          setRoutine(routRes.data.data||[]);
        }
      } catch(e){console.error(e);}
      finally { setLoading(false); }
    };
    load();
  }, []);

  useEffect(() => {
    if (!selectedExam || !studentProfile) return;
    setLoadingSheet(true);
    api.get(`/exams/${selectedExam.id}/marksheet/${studentProfile.id}`)
      .then(({ data }) => setMarksheet(data.data))
      .catch(()=>setMarksheet(null))
      .finally(()=>setLoadingSheet(false));
  }, [selectedExam, studentProfile]);

  const submitAssignment = async (form: any) => {
    if (!submitModal) return;
    setSubmitting(submitModal.id);
    try {
      await api.post(`/assignments/${submitModal.id}/submit`, { submission_text: form.submission_text });
      toast.success(t('Assignment submitted!','অ্যাসাইনমেন্ট জমা হয়েছে!'));
      setSubmitModal(null); reset();
    } catch(err:any){ toast.error(err.response?.data?.message||t('Failed','ব্যর্থ')); }
    finally { setSubmitting(null); }
  };

  const pendingFees = invoices.filter(i=>i.status==='pending'||i.status==='overdue');
  const attPct = attSummary?.attendance_pct || 0;

  // Build routine grid: day × period
  const DAYS = [[1,'Monday','সোমবার'],[2,'Tuesday','মঙ্গলবার'],[3,'Wednesday','বুধবার'],[4,'Thursday','বৃহস্পতিবার'],[0,'Sunday','রবিবার']];
  const PERIODS = [1,2,3,4,5,6,7,8];
  const grid: Record<number,Record<number,any>> = {};
  DAYS.forEach(([d])=>{grid[d as number]={};});
  routine.forEach(s=>{if(grid[s.day_of_week])grid[s.day_of_week][s.period_number]=s;});

  const COLORS=['bg-blue-50 text-blue-700','bg-green-50 text-green-700','bg-violet-50 text-violet-700',
    'bg-orange-50 text-orange-700','bg-pink-50 text-pink-700','bg-teal-50 text-teal-700'];
  const subjColors: Record<number,string>={};
  let ci=0;
  routine.forEach(s=>{if(!subjColors[s.subject_id])subjColors[s.subject_id]=COLORS[ci++%COLORS.length];});

  if (loading) return (
    <div className="max-w-5xl mx-auto space-y-4">
      {Array.from({length:4}).map((_,i)=><div key={i} className="card h-24 animate-pulse bg-slate-100"/>)}
    </div>
  );

  const TABS = [
    { id:'results',     label:t('Results','ফলাফল'),           icon:<HiOutlineChartBar className="w-4 h-4"/> },
    { id:'attendance',  label:t('Attendance','উপস্থিতি'),     icon:<HiOutlineCalendar className="w-4 h-4"/> },
    { id:'assignments', label:t('Assignments','অ্যাসাইনমেন্ট'), icon:<HiOutlineClipboardList className="w-4 h-4"/> },
    { id:'routine',     label:t('Routine','রুটিন'),           icon:<HiOutlineTable className="w-4 h-4"/> },
    { id:'fees',        label:t('Fees','ফি'),                 icon:<HiOutlineCurrencyBangladeshi className="w-4 h-4"/> },
  ] as const;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Profile header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Welcome','স্বাগতম')}, {user?.name} 👋</h1>
          <div className="flex flex-wrap gap-2 mt-2">
            {studentProfile?.class_name&&<span className="badge bg-blue-100 text-blue-700">{studentProfile.class_name}{studentProfile.section_name?` — ${studentProfile.section_name}`:''}</span>}
            {studentProfile?.roll_number&&<span className="badge bg-slate-100 text-slate-600">Roll: {studentProfile.roll_number}</span>}
            {studentProfile?.student_id&&<span className="badge bg-primary-100 text-primary-700">ID: {studentProfile.student_id}</span>}
            {pendingFees.length>0&&<span className="badge bg-red-100 text-red-700"><HiOutlineCurrencyBangladeshi className="w-3.5 h-3.5"/>{pendingFees.length} {t('fee(s) due','টি ফি বাকি')}</span>}
          </div>
        </div>
        <div className={clsx('rounded-2xl p-3 text-center min-w-[90px]',attPct>=75?'bg-green-50':'attPct'>=50?'bg-amber-50':'bg-red-50')}>
          <p className={clsx('text-2xl font-extrabold',attPct>=75?'text-green-700':attPct>=50?'text-amber-700':'text-red-700')}>{attPct}%</p>
          <p className="text-xs text-slate-500 mt-0.5">{t('Attendance','উপস্থিতি')}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl flex-wrap">
        {TABS.map(tb=>(
          <button key={tb.id} onClick={()=>setTab(tb.id as any)}
            className={clsx('flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all',
              tab===tb.id?'bg-white text-slate-900 shadow-sm':'text-slate-500 hover:text-slate-700')}>
            {tb.icon}{tb.label}
          </button>
        ))}
      </div>

      {/* RESULTS TAB */}
      {tab==='results'&&(
        <div className="card">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <h2 className="font-bold text-slate-900">{t('My Results','আমার ফলাফল')}</h2>
            <div className="flex gap-2">
              {exams.length>0&&(
                <select value={selectedExam?.id||''} onChange={e=>setSelectedExam(exams.find(ex=>ex.id===parseInt(e.target.value)))} className="input w-52 py-2 text-sm">
                  {exams.map(ex=><option key={ex.id} value={ex.id}>{isBn?(ex.name_bn||ex.name):ex.name}</option>)}
                </select>
              )}
              {selectedExam&&studentProfile&&(
                <Link href={`/dashboard/admin/marksheet/${selectedExam.id}/${studentProfile.id}`} target="_blank"
                  className="btn-secondary btn-sm">
                  <HiOutlinePrinter className="w-4 h-4"/>{t('Print','প্রিন্ট')}
                </Link>
              )}
            </div>
          </div>
          {exams.length===0?(
            <p className="text-center text-slate-400 py-8 text-sm">{t('No published results yet','এখনো কোনো ফলাফল প্রকাশিত হয়নি')}</p>
          ):loadingSheet?(
            <div className="h-48 animate-pulse bg-slate-100 rounded-xl"/>
          ):!marksheet?(
            <p className="text-center text-slate-400 py-6 text-sm">{t('No result data for this exam','এই পরীক্ষার ফলাফল নেই')}</p>
          ):(
            <>
              {marksheet.result&&(
                <>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    {[
                      {label:t('Obtained','প্রাপ্ত'),val:`${marksheet.result.obtained_marks}/${marksheet.result.total_marks}`},
                      {label:t('Percentage','শতাংশ'),val:`${parseFloat(marksheet.result.percentage).toFixed(1)}%`},
                      {label:'GPA',val:parseFloat(marksheet.result.gpa).toFixed(2)},
                      {label:t('Class Rank','র‍্যাংক'),val:`#${marksheet.result.rank_in_class}`},
                    ].map(item=>(
                      <div key={item.label} className="bg-primary-50 rounded-xl p-3 text-center">
                        <p className="text-lg font-extrabold text-primary-700">{item.val}</p>
                        <p className="text-xs text-primary-500 mt-0.5">{item.label}</p>
                      </div>
                    ))}
                  </div>
                  <div className={clsx('flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold mb-4',marksheet.result.is_passed?'bg-green-50 text-green-700':'bg-red-50 text-red-700')}>
                    {marksheet.result.is_passed?<HiOutlineCheck className="w-5 h-5"/>:<HiOutlineX className="w-5 h-5"/>}
                    {marksheet.result.is_passed?t('PASSED — Congratulations!','পাস — অভিনন্দন!'):t('NOT PASSED','পাস করেননি')}
                    <span className={clsx('ml-auto badge',GRADE_COLORS[marksheet.result.grade]||'bg-slate-100 text-slate-600')}>Grade: {marksheet.result.grade}</span>
                  </div>
                </>
              )}
              <div className="table-wrapper">
                <table className="table">
                  <thead><tr>
                    <th>{t('Subject','বিষয়')}</th><th className="text-center">{t('Full','পূর্ণ')}</th>
                    <th className="text-center">{t('Pass','পাস')}</th><th className="text-center">{t('Obtained','প্রাপ্ত')}</th>
                    <th className="text-center">{t('Grade','গ্রেড')}</th><th className="text-center">{t('Result','ফলাফল')}</th>
                  </tr></thead>
                  <tbody>
                    {(marksheet.marks||[]).map((m:any)=>(
                      <tr key={m.subject_id}>
                        <td><p className="font-semibold">{isBn?(m.subject_name_bn||m.subject_name):m.subject_name}</p>{m.subject_code&&<span className="text-xs text-slate-400">{m.subject_code}</span>}</td>
                        <td className="text-center">{m.full_marks}</td>
                        <td className="text-center text-slate-500">{m.pass_marks}</td>
                        <td className="text-center font-bold">{m.is_absent?<span className="text-red-500">{t('AB','অনু')}</span>:m.marks_obtained}</td>
                        <td className="text-center"><span className={clsx('badge text-xs',GRADE_COLORS[m.grade]||'bg-slate-100')}>{m.grade}</span></td>
                        <td className="text-center"><span className={clsx('badge text-xs',m.is_absent||m.marks_obtained<m.pass_marks?'bg-red-50 text-red-600':'bg-green-50 text-green-700')}>{m.is_absent?t('AB','অনু'):m.marks_obtained>=m.pass_marks?t('P','পাস'):t('F','ফেল')}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ATTENDANCE TAB */}
      {tab==='attendance'&&(
        <div className="card">
          <h2 className="font-bold text-slate-900 mb-4">{t('My Attendance','আমার উপস্থিতি')} ({new Date().getFullYear()})</h2>
          {attSummary?(
            <>
              <div className="grid grid-cols-4 gap-3 mb-5">
                {[
                  {label:t('Total Days','মোট দিন'),val:attSummary.total_days,color:'text-slate-800'},
                  {label:t('Present','উপস্থিত'),val:attSummary.present,color:'text-green-700'},
                  {label:t('Absent','অনুপস্থিত'),val:attSummary.absent,color:'text-red-600'},
                  {label:t('Attendance %','উপস্থিতি %'),val:`${attSummary.attendance_pct||0}%`,color:parseFloat(attSummary.attendance_pct||0)>=75?'text-green-700':'text-red-600'},
                ].map(item=>(
                  <div key={item.label} className="bg-slate-50 rounded-xl p-3 text-center">
                    <p className={clsx('text-xl font-extrabold',item.color)}>{item.val}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{item.label}</p>
                  </div>
                ))}
              </div>
              {parseFloat(attSummary.attendance_pct||0)<75&&(
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-4 text-sm text-amber-800">
                  ⚠️ {t('Your attendance is below 75%. This may affect your exam eligibility.','আপনার উপস্থিতি ৭৫%-এর নিচে। এটি পরীক্ষার যোগ্যতাকে প্রভাবিত করতে পারে।')}
                </div>
              )}
              {attMonthly.length>0&&(
                <div className="table-wrapper">
                  <table className="table">
                    <thead><tr>
                      <th>{t('Month','মাস')}</th><th className="text-center">{t('Days','দিন')}</th>
                      <th className="text-center">{t('Present','উপস্থিত')}</th>
                      <th>{t('Attendance %','উপস্থিতি %')}</th>
                    </tr></thead>
                    <tbody>
                      {attMonthly.map((m:any)=>(
                        <tr key={m.month}>
                          <td className="font-semibold">{m.month}</td>
                          <td className="text-center">{m.total}</td>
                          <td className="text-center text-green-700 font-semibold">{m.present}</td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-slate-100 rounded-full h-1.5 w-20">
                                <div className={clsx('h-1.5 rounded-full',parseFloat(m.pct||0)>=75?'bg-green-400':'bg-red-400')} style={{width:`${Math.min(parseFloat(m.pct||0),100)}%`}}/>
                              </div>
                              <span className="text-xs font-bold">{m.pct||0}%</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ):<p className="text-center text-slate-400 py-8">{t('No attendance data','কোনো উপস্থিতি ডেটা নেই')}</p>}
        </div>
      )}

      {/* ASSIGNMENTS TAB */}
      {tab==='assignments'&&(
        <div className="space-y-3">
          <h2 className="font-bold text-slate-900">{t('My Assignments','আমার অ্যাসাইনমেন্ট')}</h2>
          {assignments.length===0?(
            <div className="card text-center py-12 text-slate-400">
              <HiOutlineClipboardList className="w-12 h-12 mx-auto mb-3 opacity-30"/>
              <p>{t('No assignments','কোনো অ্যাসাইনমেন্ট নেই')}</p>
            </div>
          ):assignments.map((a:any)=>{
            const isOverdue=new Date(a.due_date)<new Date();
            return (
              <div key={a.id} className={clsx('card flex items-start gap-4',isOverdue&&'border-red-200 bg-red-50/30')}>
                <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center shrink-0',isOverdue?'bg-red-100':'bg-orange-50')}>
                  <HiOutlineClipboardList className={clsx('w-5 h-5',isOverdue?'text-red-500':'text-orange-500')}/>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800">{isBn?(a.title_bn||a.title):a.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{a.subject_name} • {a.class_name}</p>
                  {a.description&&<p className="text-sm text-slate-500 mt-1 line-clamp-2">{a.description}</p>}
                  <div className="flex items-center gap-3 mt-2">
                    <span className={clsx('badge text-xs',isOverdue?'bg-red-100 text-red-700':'bg-amber-50 text-amber-700')}>
                      {isOverdue?t('Overdue!','বিলম্বিত!'):t('Due','বাকি')}: {a.due_date?.split('T')[0]}
                    </span>
                    {a.total_marks&&<span className="badge bg-slate-100 text-slate-600 text-xs">{a.total_marks} {t('marks','নম্বর')}</span>}
                  </div>
                </div>
                <button onClick={()=>{setSubmitModal(a);reset();}}
                  className="btn btn-sm bg-primary-50 text-primary-700 hover:bg-primary-100 shrink-0">
                  <HiOutlinePaperAirplane className="w-3.5 h-3.5"/>{t('Submit','জমা দিন')}
                </button>
              </div>
            );
          })}

          {/* Submit Modal */}
          {submitModal&&(
            <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setSubmitModal(null)}>
              <div className="modal-box max-w-md">
                <div className="flex items-center justify-between p-5 border-b border-slate-100">
                  <h2 className="font-bold text-slate-900">{t('Submit Assignment','অ্যাসাইনমেন্ট জমা দিন')}</h2>
                  <button onClick={()=>setSubmitModal(null)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500">✕</button>
                </div>
                <div className="p-5">
                  <p className="font-semibold text-slate-800 mb-1">{isBn?(submitModal.title_bn||submitModal.title):submitModal.title}</p>
                  <p className="text-sm text-slate-400 mb-4">{submitModal.subject_name} • Due: {submitModal.due_date?.split('T')[0]}</p>
                  <form onSubmit={handleSubmit(submitAssignment)} className="space-y-4">
                    <div>
                      <label className="label">{t('Your Answer / Submission *','আপনার উত্তর *')}</label>
                      <textarea {...register('submission_text',{required:true})} rows={5}
                        placeholder={t('Write your answer here...','এখানে আপনার উত্তর লিখুন...')}
                        className="input resize-none"/>
                    </div>
                    <div className="flex gap-3">
                      <button type="button" onClick={()=>setSubmitModal(null)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button>
                      <button type="submit" disabled={submitting===submitModal?.id} className="btn-primary flex-1">
                        {submitting===submitModal?.id?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:t('Submit','জমা দিন')}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ROUTINE TAB */}
      {tab==='routine'&&(
        <div className="card p-0 overflow-x-auto">
          {routine.length===0?(
            <div className="text-center py-12 text-slate-400 p-6">
              <HiOutlineTable className="w-12 h-12 mx-auto mb-3 opacity-30"/>
              <p>{t('No routine set for your class','আপনার শ্রেণীর রুটিন নির্ধারিত হয়নি')}</p>
            </div>
          ):(
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase border-b border-r border-slate-200 w-28">{t('Day','দিন')}</th>
                  {PERIODS.map(p=>(
                    <th key={p} className="px-2 py-3 text-center text-xs font-bold text-slate-500 uppercase border-b border-r border-slate-100 min-w-[90px]">{t(`P${p}`,`পি${p}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map(([dayNum,dayEn,dayBn])=>(
                  <tr key={dayNum} className="border-b border-slate-100">
                    <td className="px-4 py-2 font-semibold text-slate-700 bg-slate-50/50 border-r border-slate-200 text-xs">{isBn?dayBn:dayEn}</td>
                    {PERIODS.map(period=>{
                      const slot=grid[dayNum as number]?.[period];
                      return (
                        <td key={period} className="px-1.5 py-1.5 border-r border-slate-50 align-top">
                          {slot?(
                            <div className={clsx('rounded-lg p-2 text-xs',subjColors[slot.subject_id]||COLORS[0])}>
                              <p className="font-bold leading-tight truncate">{isBn?(slot.subject_name_bn||slot.subject_name):slot.subject_name}</p>
                              <p className="opacity-60 truncate mt-0.5">{slot.teacher_name}</p>
                              {slot.start_time&&<p className="opacity-50 mt-0.5">{slot.start_time}</p>}
                            </div>
                          ):(
                            <div className="h-12 rounded-lg border-2 border-dashed border-slate-100 flex items-center justify-center">
                              <span className="text-slate-200">—</span>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* FEES TAB */}
      {tab==='fees'&&(
        <div className="card">
          <h2 className="font-bold text-slate-900 mb-4">{t('My Fee Status','আমার ফি স্ট্যাটাস')}</h2>
          {invoices.length===0?(
            <p className="text-center text-slate-400 py-8">{t('No fee invoices','কোনো ফি ইনভয়েস নেই')}</p>
          ):(
            <div className="table-wrapper">
              <table className="table">
                <thead><tr>
                  <th>{t('Invoice','ইনভয়েস')}</th><th>{t('Fee Type','ফি ধরন')}</th>
                  <th>{t('Amount','পরিমাণ')}</th><th>{t('Due Date','বাকির তারিখ')}</th>
                  <th>{t('Paid','প্রদত্ত')}</th><th>{t('Status','স্ট্যাটাস')}</th>
                </tr></thead>
                <tbody>
                  {invoices.map((inv:any)=>(
                    <tr key={inv.id}>
                      <td className="font-mono font-bold text-primary-600 text-xs">{inv.invoice_no}</td>
                      <td>{inv.fee_name||inv.fee_category||'—'}</td>
                      <td className="font-bold">৳{Number(inv.net_amount).toLocaleString()}</td>
                      <td className="text-xs text-slate-500">{inv.due_date?.split('T')[0]}</td>
                      <td className="text-green-700 font-semibold">৳{Number(inv.paid_amount||0).toLocaleString()}</td>
                      <td><span className={clsx('badge text-xs',STATUS_STYLE[inv.status]||'bg-slate-100 text-slate-600')}>{inv.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pendingFees.length>0&&(
            <div className="mt-4 p-4 bg-red-50 rounded-xl border border-red-200 text-sm text-red-700">
              ⚠️ {t('You have','আপনার')} <strong>{pendingFees.length}</strong> {t('pending fee(s). Please pay at the school office.','টি ফি বাকি। অনুগ্রহ করে স্কুল অফিসে পরিশোধ করুন।')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

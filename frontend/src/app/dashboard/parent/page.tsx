'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useLang } from '@/lib/lang';
import api from '@/lib/api';
import {
  HiOutlineAcademicCap, HiOutlineCalendar, HiOutlineCurrencyBangladeshi,
  HiOutlineClipboardList, HiOutlineChartBar, HiOutlineCheck, HiOutlineX,
  HiOutlineUser,
} from 'react-icons/hi';
import clsx from 'clsx';

const GRADE_COLORS: Record<string, string> = {
  'A+': 'bg-emerald-100 text-emerald-700', 'A': 'bg-green-100 text-green-700',
  'A-': 'bg-teal-100 text-teal-700', 'B': 'bg-blue-100 text-blue-700',
  'C': 'bg-amber-100 text-amber-700', 'D': 'bg-orange-100 text-orange-700',
  'F': 'bg-red-100 text-red-700',
};

export default function ParentDashboard() {
  const { user } = useAuthStore();
  const { t, isBn } = useLang();
  const [children, setChildren] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [exams, setExams] = useState<any[]>([]);
  const [selectedExam, setSelectedExam] = useState<any>(null);
  const [marksheet, setMarksheet] = useState<any>(null);
  const [attendance, setAttendance] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Parents see children linked by guardian_phone matching their phone
    // For now load all students and let admin link — show placeholder
    api.get('/students', { params: { limit: 200 } })
      .then(({ data }) => {
        // In a real system filter by parent user_id linkage
        // For demo show first 3 students
        const kids = data.data.slice(0, 3);
        setChildren(kids);
        if (kids.length) setSelected(kids[0]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected) return;
    Promise.all([
      api.get('/exams', { params: { class_id: selected.class_id, limit: 20 } }),
      api.get('/attendance/monthly', { params: { student_id: selected.id, month: new Date().toISOString().slice(0, 7) } }),
      api.get('/fees/invoices', { params: { student_id: selected.id, limit: 10 } }),
      api.get('/assignments', { params: { class_id: selected.class_id, limit: 10 } }),
    ]).then(([examRes, attRes, invRes, asnRes]) => {
      const published = (examRes.data.data || []).filter((e: any) => e.result_published === 1);
      setExams(published);
      if (published.length) setSelectedExam(published[0]);
      setAttendance(attRes.data.data);
      setInvoices(invRes.data.data || []);
      setAssignments(asnRes.data.data || []);
    }).catch(console.error);
  }, [selected]);

  useEffect(() => {
    if (!selectedExam || !selected) return;
    api.get(`/exams/${selectedExam.id}/marksheet/${selected.id}`)
      .then(({ data }) => setMarksheet(data.data))
      .catch(() => setMarksheet(null));
  }, [selectedExam, selected]);

  const attSummary = attendance?.summary || attendance?.records && {
    present: (attendance.records || []).filter((r: any) => r.status === 'present').length,
    absent: (attendance.records || []).filter((r: any) => r.status === 'absent').length,
    total: (attendance.records || []).length,
  };
  const attPct = attSummary?.total > 0 ? Math.round((attSummary.present / attSummary.total) * 100) : 0;
  const pendingFees = invoices.filter(i => i.status === 'pending' || i.status === 'overdue');

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('Parent Dashboard', 'অভিভাবক ড্যাশবোর্ড')}</h1>
        <p className="text-slate-500 text-sm mt-1">{t("Monitor your child's academic progress", "আপনার সন্তানের একাডেমিক অগ্রগতি পর্যবেক্ষণ করুন")}</p>
      </div>

      {/* Child Selector */}
      {children.length > 1 && (
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3 text-sm">{t('Select Child', 'সন্তান নির্বাচন করুন')}</h3>
          <div className="flex gap-3 flex-wrap">
            {children.map(child => (
              <button key={child.id} onClick={() => setSelected(child)}
                className={clsx('flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all text-sm font-semibold',
                  selected?.id === child.id
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-slate-200 text-slate-600 hover:border-primary-200')}>
                <div className="w-7 h-7 bg-primary-100 rounded-lg flex items-center justify-center text-primary-700 font-bold text-xs">
                  {child.name.charAt(0)}
                </div>
                <span>{isBn ? (child.name_bn || child.name) : child.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {selected && (
        <>
          {/* Child Info Card */}
          <div className="card flex items-center gap-4 flex-wrap">
            <div className="w-14 h-14 bg-gradient-to-br from-primary-400 to-primary-700 rounded-2xl flex items-center justify-center text-white font-bold text-xl">
              {selected.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h2 className="font-extrabold text-slate-900 text-lg">{isBn ? (selected.name_bn || selected.name) : selected.name}</h2>
              <div className="flex flex-wrap gap-2 mt-1">
                {selected.class_name && <span className="badge bg-blue-100 text-blue-700">{selected.class_name}{selected.section_name ? ` — ${selected.section_name}` : ''}</span>}
                {selected.roll_number && <span className="badge bg-slate-100 text-slate-600">Roll: {selected.roll_number}</span>}
                {selected.student_id && <span className="badge bg-primary-100 text-primary-700">ID: {selected.student_id}</span>}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className={clsx('rounded-xl p-3', attPct >= 75 ? 'bg-green-50' : attPct >= 50 ? 'bg-amber-50' : 'bg-red-50')}>
                <p className={clsx('text-xl font-extrabold', attPct >= 75 ? 'text-green-700' : attPct >= 50 ? 'text-amber-700' : 'text-red-700')}>{attPct}%</p>
                <p className="text-xs text-slate-500 mt-0.5">{t('Attendance', 'উপস্থিতি')}</p>
              </div>
              <div className="bg-primary-50 rounded-xl p-3">
                <p className="text-xl font-extrabold text-primary-700">{exams.length}</p>
                <p className="text-xs text-slate-500 mt-0.5">{t('Exams', 'পরীক্ষা')}</p>
              </div>
              <div className={clsx('rounded-xl p-3', pendingFees.length > 0 ? 'bg-red-50' : 'bg-green-50')}>
                <p className={clsx('text-xl font-extrabold', pendingFees.length > 0 ? 'text-red-700' : 'text-green-700')}>{pendingFees.length}</p>
                <p className="text-xs text-slate-500 mt-0.5">{t('Dues', 'বকেয়া')}</p>
              </div>
            </div>
          </div>

          {/* Result Section */}
          {exams.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <HiOutlineChartBar className="w-5 h-5 text-primary-600"/>
                  {t('Academic Results', 'একাডেমিক ফলাফল')}
                </h3>
                <select value={selectedExam?.id || ''} onChange={e => setSelectedExam(exams.find(ex => ex.id === parseInt(e.target.value)))} className="input w-56 py-2 text-sm">
                  {exams.map(ex => <option key={ex.id} value={ex.id}>{isBn ? (ex.name_bn || ex.name) : ex.name}</option>)}
                </select>
              </div>
              {marksheet?.result && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                  {[
                    { label: t('Obtained', 'প্রাপ্ত'), val: `${marksheet.result.obtained_marks}/${marksheet.result.total_marks}` },
                    { label: t('Percentage', 'শতাংশ'), val: `${parseFloat(marksheet.result.percentage).toFixed(1)}%` },
                    { label: 'GPA', val: parseFloat(marksheet.result.gpa).toFixed(2) },
                    { label: t('Class Rank', 'র‍্যাংক'), val: `#${marksheet.result.rank_in_class}` },
                  ].map(item => (
                    <div key={item.label} className="bg-primary-50 rounded-xl p-3 text-center">
                      <p className="text-lg font-extrabold text-primary-700">{item.val}</p>
                      <p className="text-xs text-primary-500 mt-0.5">{item.label}</p>
                    </div>
                  ))}
                </div>
              )}
              {marksheet?.result && (
                <div className={clsx('flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold mb-4',
                  marksheet.result.is_passed ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700')}>
                  {marksheet.result.is_passed ? <HiOutlineCheck className="w-5 h-5"/> : <HiOutlineX className="w-5 h-5"/>}
                  {marksheet.result.is_passed ? t('PASSED', 'উত্তীর্ণ') : t('NOT PASSED', 'অনুত্তীর্ণ')}
                  <span className={clsx('ml-auto badge', GRADE_COLORS[marksheet.result.grade] || 'bg-slate-100 text-slate-600')}>
                    Grade: {marksheet.result.grade}
                  </span>
                </div>
              )}
              {marksheet?.marks?.length > 0 && (
                <div className="table-wrapper">
                  <table className="table">
                    <thead><tr>
                      <th>{t('Subject', 'বিষয়')}</th>
                      <th className="text-center">{t('Full', 'পূর্ণ')}</th>
                      <th className="text-center">{t('Obtained', 'প্রাপ্ত')}</th>
                      <th className="text-center">{t('Grade', 'গ্রেড')}</th>
                      <th className="text-center">{t('Result', 'ফলাফল')}</th>
                    </tr></thead>
                    <tbody>
                      {marksheet.marks.map((m: any) => (
                        <tr key={m.subject_id}>
                          <td className="font-semibold">{isBn ? (m.subject_name_bn || m.subject_name) : m.subject_name}</td>
                          <td className="text-center">{m.full_marks}</td>
                          <td className="text-center font-bold">{m.is_absent ? <span className="text-red-500">{t('AB', 'অনু')}</span> : m.marks_obtained}</td>
                          <td className="text-center"><span className={clsx('badge text-xs', GRADE_COLORS[m.grade] || 'bg-slate-100')}>{m.grade}</span></td>
                          <td className="text-center">
                            <span className={clsx('badge text-xs', m.is_absent || m.marks_obtained < m.pass_marks ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700')}>
                              {m.is_absent ? t('AB', 'অনু') : m.marks_obtained >= m.pass_marks ? t('P', 'পাস') : t('F', 'ফেল')}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {!marksheet && <p className="text-center text-slate-400 py-6 text-sm">{t('No result data for this exam', 'এই পরীক্ষার ফলাফল নেই')}</p>}
            </div>
          )}

          {/* Attendance & Fees Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Monthly Attendance */}
            <div className="card">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                <HiOutlineCalendar className="w-5 h-5 text-blue-600"/>
                {t('This Month Attendance', 'এই মাসের উপস্থিতি')}
              </h3>
              {attSummary ? (
                <>
                  <div className="flex justify-between mb-2 text-sm font-semibold">
                    <span className="text-green-600">{attSummary.present} {t('Present', 'উপস্থিত')}</span>
                    <span className="text-red-500">{attSummary.absent} {t('Absent', 'অনুপস্থিত')}</span>
                    <span className="text-slate-400">{attSummary.total} {t('Days', 'দিন')}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div className={clsx('h-3 rounded-full transition-all', attPct >= 75 ? 'bg-green-400' : attPct >= 50 ? 'bg-amber-400' : 'bg-red-400')}
                      style={{ width: `${attPct}%` }}/>
                  </div>
                  <p className="text-center font-bold text-slate-700 mt-2">{attPct}%</p>
                  {attPct < 75 && (
                    <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2 mt-2 text-center">
                      ⚠️ {t('Attendance below 75% may affect exams', '৭৫% এর নিচে উপস্থিতি পরীক্ষাকে প্রভাবিত করতে পারে')}
                    </p>
                  )}
                </>
              ) : <p className="text-slate-400 text-sm text-center py-4">{t('No data', 'ডেটা নেই')}</p>}
            </div>

            {/* Fee Status */}
            <div className="card">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                <HiOutlineCurrencyBangladeshi className="w-5 h-5 text-green-600"/>
                {t('Fee Status', 'ফি স্ট্যাটাস')}
              </h3>
              {invoices.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-4">{t('No invoices found', 'কোনো ইনভয়েস নেই')}</p>
              ) : (
                <div className="space-y-2">
                  {invoices.slice(0, 5).map(inv => (
                    <div key={inv.id} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl text-sm">
                      <div>
                        <p className="font-semibold text-slate-800">{inv.fee_name || inv.fee_category}</p>
                        <p className="text-xs text-slate-400">{inv.due_date?.split('T')[0]}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-slate-900">৳{Number(inv.net_amount).toLocaleString()}</p>
                        <span className={clsx('badge text-xs', { paid: 'bg-green-50 text-green-700', pending: 'bg-amber-50 text-amber-700', overdue: 'bg-red-50 text-red-600', partial: 'bg-blue-50 text-blue-700' }[inv.status] || 'bg-slate-100 text-slate-600')}>
                          {inv.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Assignments */}
          {assignments.length > 0 && (
            <div className="card">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                <HiOutlineClipboardList className="w-5 h-5 text-orange-500"/>
                {t('Recent Assignments', 'সাম্প্রতিক অ্যাসাইনমেন্ট')}
              </h3>
              <div className="space-y-2">
                {assignments.slice(0, 5).map((a: any) => {
                  const isOverdue = new Date(a.due_date) < new Date();
                  return (
                    <div key={a.id} className={clsx('flex items-center gap-3 p-3 rounded-xl border', isOverdue ? 'border-red-200 bg-red-50/50' : 'border-slate-100 bg-slate-50')}>
                      <div className={clsx('w-8 h-8 rounded-xl flex items-center justify-center shrink-0', isOverdue ? 'bg-red-100' : 'bg-orange-50')}>
                        <HiOutlineClipboardList className={clsx('w-4 h-4', isOverdue ? 'text-red-500' : 'text-orange-500')}/>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800 text-sm truncate">{isBn ? (a.title_bn || a.title) : a.title}</p>
                        <p className="text-xs text-slate-400">{a.subject_name}</p>
                      </div>
                      <div className="text-right text-xs shrink-0">
                        <p className={clsx('font-semibold', isOverdue ? 'text-red-600' : 'text-slate-500')}>{isOverdue ? t('Overdue', 'বিলম্বিত') : t('Due', 'বাকি')}</p>
                        <p className="text-slate-400">{a.due_date?.split('T')[0]}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {loading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="card h-24 animate-pulse bg-slate-100"/>)}
        </div>
      )}
    </div>
  );
}

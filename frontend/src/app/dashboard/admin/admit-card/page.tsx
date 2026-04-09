'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import { HiOutlinePrinter, HiOutlineIdentification, HiOutlineSearch } from 'react-icons/hi';

export default function AdmitCardPage() {
  const { t, isBn } = useLang();
  const [students, setStudents] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [selStudent, setSelStudent] = useState('');
  const [selExam, setSelExam] = useState('');
  const [admitData, setAdmitData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [classes, setClasses] = useState<any[]>([]);
  const [filterClass, setFilterClass] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/classes/list').then(({ data }) => setClasses(data.data)).catch(console.error);
    api.get('/exams', { params: { limit: 50 } }).then(({ data }) => setExams(data.data)).catch(console.error);
  }, []);

  useEffect(() => {
    api.get('/students', { params: { class_id: filterClass || undefined, search: search || undefined, limit: 100 } })
      .then(({ data }) => setStudents(data.data)).catch(console.error);
  }, [filterClass, search]);

  const generate = async () => {
    if (!selStudent || !selExam) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/reports/admit-card/${selStudent}/${selExam}`);
      setAdmitData(data.data);
    } catch { setAdmitData(null); }
    finally { setLoading(false); }
  };

  const school = { name: process.env.NEXT_PUBLIC_SCHOOL_NAME || 'Dhaka Model High School', name_bn: process.env.NEXT_PUBLIC_SCHOOL_NAME_BN || 'ঢাকা মডেল উচ্চ বিদ্যালয়' };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Admit Card Generator', 'প্রবেশপত্র তৈরি')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('Generate exam admit cards for students', 'শিক্ষার্থীদের প্রবেশপত্র তৈরি করুন')}</p>
        </div>
        {admitData && (
          <button onClick={() => window.print()} className="btn-primary print:hidden">
            <HiOutlinePrinter className="w-5 h-5"/>{t('Print', 'প্রিন্ট করুন')}
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="card print:hidden space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">{t('Filter by Class', 'শ্রেণী দিয়ে ফিল্টার করুন')}</label>
            <select value={filterClass} onChange={e => setFilterClass(e.target.value)} className="input">
              <option value="">{t('All Classes', 'সব শ্রেণী')}</option>
              {classes.map(c => <option key={c.id} value={c.id}>{isBn ? (c.name_bn || c.name) : c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">{t('Select Student *', 'শিক্ষার্থী নির্বাচন করুন *')}</label>
            <select value={selStudent} onChange={e => setSelStudent(e.target.value)} className="input">
              <option value="">{t('Select Student', 'শিক্ষার্থী নির্বাচন করুন')}</option>
              {students.map(s => <option key={s.id} value={s.id}>{s.name} — {s.class_name || ''} {s.roll_number ? `(Roll: ${s.roll_number})` : ''}</option>)}
            </select>
          </div>
          <div>
            <label className="label">{t('Select Exam *', 'পরীক্ষা নির্বাচন করুন *')}</label>
            <select value={selExam} onChange={e => setSelExam(e.target.value)} className="input">
              <option value="">{t('Select Exam', 'পরীক্ষা নির্বাচন করুন')}</option>
              {exams.map(e => <option key={e.id} value={e.id}>{isBn ? (e.name_bn || e.name) : e.name} — {e.academic_year}</option>)}
            </select>
          </div>
        </div>
        <button onClick={generate} disabled={!selStudent || !selExam || loading} className="btn-primary">
          {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> :
            <><HiOutlineIdentification className="w-5 h-5"/>{t('Generate Admit Card', 'প্রবেশপত্র তৈরি করুন')}</>}
        </button>
      </div>

      {/* Admit Card Preview */}
      {admitData && (
        <div className="bg-white border-4 border-slate-800 p-6 max-w-2xl mx-auto" id="admit-card">
          {/* Header */}
          <div className="text-center border-b-2 border-slate-400 pb-4 mb-4">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <HiOutlineIdentification className="w-8 h-8 text-primary-600"/>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">
              {isBn ? school.name_bn : school.name}
            </h1>
            <div className="mt-2 bg-slate-800 text-white py-1 px-6 inline-block rounded">
              <h2 className="font-bold text-base">{t('ADMIT CARD', 'প্রবেশপত্র')}</h2>
            </div>
          </div>

          {/* Exam Info */}
          <div className="bg-blue-50 rounded-lg p-3 mb-4 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div><span className="text-slate-500">{t('Exam:', 'পরীক্ষা:')}</span> <strong>{isBn ? (admitData.exam.name_bn || admitData.exam.name) : admitData.exam.name}</strong></div>
              <div><span className="text-slate-500">{t('Year:', 'বছর:')}</span> <strong>{admitData.exam.academic_year}</strong></div>
              <div><span className="text-slate-500">{t('Class:', 'শ্রেণী:')}</span> <strong>{isBn ? (admitData.exam.class_name_bn || admitData.exam.class_name) : admitData.exam.class_name}</strong></div>
              {admitData.exam.start_date && <div><span className="text-slate-500">{t('From:', 'শুরু:')}</span> <strong>{admitData.exam.start_date?.split('T')[0]}</strong></div>}
            </div>
          </div>

          {/* Student Info */}
          <div className="flex gap-4 mb-4">
            <div className="w-20 h-24 border-2 border-slate-300 rounded flex items-center justify-center bg-slate-50 shrink-0">
              {admitData.student.avatar ? (
                <img src={admitData.student.avatar} alt="" className="w-full h-full object-cover rounded"/>
              ) : (
                <span className="text-3xl font-bold text-slate-400">{admitData.student.name.charAt(0)}</span>
              )}
            </div>
            <div className="flex-1 text-sm space-y-1">
              {[
                [t("Student's Name", "শিক্ষার্থীর নাম"), isBn ? (admitData.student.name_bn || admitData.student.name) : admitData.student.name],
                [t('Roll Number', 'রোল নম্বর'), admitData.student.roll_number || '—'],
                [t('Student ID', 'শিক্ষার্থী আইডি'), admitData.student.student_id || '—'],
                [t('Class / Section', 'শ্রেণী / বিভাগ'), `${admitData.student.class_name}${admitData.student.section_name ? ` - ${admitData.student.section_name}` : ''}`],
                [t("Father's Name", 'পিতার নাম'), admitData.student.father_name || '—'],
              ].map(([label, val]) => (
                <div key={label} className="flex gap-2">
                  <span className="text-slate-500 w-32 shrink-0">{label}:</span>
                  <span className="font-semibold text-slate-900">{val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Subject Schedule */}
          {admitData.subjects.length > 0 && (
            <div>
              <h3 className="font-bold text-slate-800 mb-2 text-sm">{t('Examination Schedule', 'পরীক্ষার সময়সূচি')}</h3>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-2 py-1.5 text-left">{t('Subject', 'বিষয়')}</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-center">{t('Date', 'তারিখ')}</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-center">{t('Time', 'সময়')}</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-center">{t('Full Marks', 'পূর্ণ নম্বর')}</th>
                  </tr>
                </thead>
                <tbody>
                  {admitData.subjects.map((s: any) => (
                    <tr key={s.subject_id}>
                      <td className="border border-slate-300 px-2 py-1.5">
                        {isBn ? (s.subject_name_bn || s.subject_name) : s.subject_name}
                        {s.subject_code && <span className="text-slate-400 ml-1">({s.subject_code})</span>}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center">{s.exam_date?.split('T')[0] || '—'}</td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center">
                        {s.start_time ? `${s.start_time} – ${s.end_time}` : '—'}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center">{s.full_marks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Instructions */}
          <div className="mt-4 p-3 bg-amber-50 rounded text-xs text-amber-800">
            <p className="font-bold mb-1">{t('Instructions:', 'নির্দেশনা:')}</p>
            <ul className="space-y-0.5 list-disc pl-4">
              <li>{t('Bring this admit card to every exam hall.', 'প্রতিটি পরীক্ষায় এই প্রবেশপত্র আনতে হবে।')}</li>
              <li>{t('Report 15 minutes before the exam starts.', 'পরীক্ষা শুরুর ১৫ মিনিট আগে হাজির থাকতে হবে।')}</li>
              <li>{t('Mobile phones are not allowed in the exam hall.', 'পরীক্ষা কক্ষে মোবাইল ফোন নিষিদ্ধ।')}</li>
            </ul>
          </div>

          {/* Signatures */}
          <div className="mt-6 grid grid-cols-2 gap-8 text-center text-xs text-slate-500">
            <div className="border-t border-slate-400 pt-2">{t("Student's Signature", 'শিক্ষার্থীর স্বাক্ষর')}</div>
            <div className="border-t border-slate-400 pt-2">{t("Principal's Signature", 'প্রধান শিক্ষকের স্বাক্ষর')}</div>
          </div>
        </div>
      )}

      <style>{`@media print { .print\\:hidden { display: none !important; } body { background: white; } }`}</style>
    </div>
  );
}

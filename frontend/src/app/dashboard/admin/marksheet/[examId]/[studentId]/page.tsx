'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import { HiOutlinePrinter, HiOutlineArrowLeft } from 'react-icons/hi';
import Link from 'next/link';

const GRADE_COLORS: Record<string, string> = {
  'A+':'text-emerald-700','A':'text-green-700','A-':'text-teal-700',
  'B':'text-blue-700','C':'text-amber-700','D':'text-orange-700','F':'text-red-700',
};

export default function MarksheetPage() {
  const params = useParams();
  const { t, isBn } = useLang();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const { examId, studentId } = params as { examId: string; studentId: string };
    api.get(`/reports/marksheet/${examId}/${studentId}`)
      .then(({ data }) => setData(data.data))
      .catch(() => setError('Failed to load marksheet'))
      .finally(() => setLoading(false));
  }, [params]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"/>
    </div>
  );
  if (error) return <div className="min-h-screen flex items-center justify-center text-red-500">{error}</div>;
  if (!data) return null;

  const { school, exam, student, marks, result } = data;

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Print controls - hidden on print */}
      <div className="print:hidden bg-white border-b border-slate-200 px-6 py-3 flex items-center gap-4">
        <Link href="/dashboard/admin/exams" className="flex items-center gap-2 text-slate-600 hover:text-slate-900 text-sm">
          <HiOutlineArrowLeft className="w-4 h-4"/> {t('Back', 'ফিরে যান')}
        </Link>
        <div className="flex-1"/>
        <button onClick={() => window.print()} className="btn-primary btn-sm">
          <HiOutlinePrinter className="w-4 h-4"/> {t('Print / Save PDF', 'প্রিন্ট / PDF সংরক্ষণ')}
        </button>
      </div>

      {/* Marksheet */}
      <div className="max-w-3xl mx-auto my-8 print:my-0">
        <div className="bg-white shadow-lg print:shadow-none" id="marksheet">
          {/* Header */}
          <div className="border-4 border-slate-800 m-4 p-6">
            <div className="text-center border-b-2 border-slate-300 pb-4 mb-4">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-wide">
                {isBn ? school.name_bn : school.name}
              </h1>
              <p className="text-slate-500 text-sm mt-1">{school.address}</p>
              {school.phone && <p className="text-slate-400 text-xs">{school.phone}</p>}
              {school.eiin && <p className="text-slate-400 text-xs">EIIN: {school.eiin}</p>}
              <div className="mt-3 inline-block border-2 border-slate-800 px-8 py-1 rounded">
                <h2 className="font-bold text-lg text-slate-800">
                  {t('MARK SHEET', 'নম্বর পত্র')}
                </h2>
              </div>
              <p className="mt-1 font-semibold text-slate-700">
                {isBn ? (exam.name_bn || exam.name) : exam.name} — {exam.academic_year}
              </p>
            </div>

            {/* Student Info */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm mb-6">
              {[
                [t("Student's Name", "শিক্ষার্থীর নাম"), isBn ? (student.name_bn || student.name) : student.name],
                [t('Class', 'শ্রেণী'), `${student.class_name}${student.section_name ? ` (${student.section_name})` : ''}`],
                [t('Roll Number', 'রোল নম্বর'), student.roll_number || '—'],
                [t('Student ID', 'শিক্ষার্থী আইডি'), student.student_id || '—'],
                [t("Father's Name", 'পিতার নাম'), student.father_name || '—'],
                [t("Mother's Name", 'মাতার নাম'), student.mother_name || '—'],
              ].map(([label, val]) => (
                <div key={label} className="flex gap-2">
                  <span className="font-semibold text-slate-600 w-36 shrink-0">{label}:</span>
                  <span className="text-slate-900">{val}</span>
                </div>
              ))}
            </div>

            {/* Marks Table */}
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 px-3 py-2 text-left">{t('Subject', 'বিষয়')}</th>
                  <th className="border border-slate-400 px-3 py-2 text-center">{t('Code', 'কোড')}</th>
                  <th className="border border-slate-400 px-3 py-2 text-center">{t('Full Marks', 'পূর্ণ নম্বর')}</th>
                  <th className="border border-slate-400 px-3 py-2 text-center">{t('Pass Marks', 'পাস নম্বর')}</th>
                  <th className="border border-slate-400 px-3 py-2 text-center">{t('Obtained', 'প্রাপ্ত নম্বর')}</th>
                  <th className="border border-slate-400 px-3 py-2 text-center">{t('Grade', 'গ্রেড')}</th>
                  <th className="border border-slate-400 px-3 py-2 text-center">GPA</th>
                </tr>
              </thead>
              <tbody>
                {marks.map((m: any) => (
                  <tr key={m.subject_id} className="hover:bg-slate-50">
                    <td className="border border-slate-300 px-3 py-2">
                      {isBn ? (m.subject_name_bn || m.subject_name) : m.subject_name}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-center text-slate-500 text-xs">
                      {m.subject_code || '—'}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-center">{m.full_marks}</td>
                    <td className="border border-slate-300 px-3 py-2 text-center">{m.pass_marks}</td>
                    <td className="border border-slate-300 px-3 py-2 text-center font-bold">
                      {m.is_absent ? <span className="text-red-600">{t('Absent','অনুপস্থিত')}</span> : m.marks_obtained}
                    </td>
                    <td className={`border border-slate-300 px-3 py-2 text-center font-bold ${GRADE_COLORS[m.grade] || ''}`}>
                      {m.grade}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-center">
                      {parseFloat(m.grade_point || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Result Summary */}
            {result && (
              <div className="mt-4 grid grid-cols-2 gap-6">
                <div className="border border-slate-300 rounded p-3 space-y-1 text-sm">
                  {[
                    [t('Total Marks', 'মোট নম্বর'), `${result.obtained_marks} / ${result.total_marks}`],
                    [t('Percentage', 'শতাংশ'), `${parseFloat(result.percentage).toFixed(2)}%`],
                    [t('GPA', 'জিপিএ'), parseFloat(result.gpa).toFixed(2)],
                    [t('Grade', 'গ্রেড'), result.grade],
                    [t('Rank in Class', 'শ্রেণীতে স্থান'), `#${result.rank_in_class}`],
                    [t('Result', 'ফলাফল'), result.is_passed ? t('PASSED ✓', 'উত্তীর্ণ ✓') : t('FAILED ✗', 'অনুত্তীর্ণ ✗')],
                  ].map(([label, val]) => (
                    <div key={label} className="flex justify-between">
                      <span className="text-slate-600">{label}:</span>
                      <span className={`font-bold ${label === t('Result','ফলাফল') ? (result.is_passed ? 'text-green-700' : 'text-red-700') : 'text-slate-900'}`}>
                        {val}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col justify-end space-y-6 text-sm">
                  <div className="border-t border-slate-400 pt-2 text-center">
                    <p className="text-slate-400 text-xs">{t("Class Teacher's Signature", 'শ্রেণী শিক্ষকের স্বাক্ষর')}</p>
                  </div>
                  <div className="border-t border-slate-400 pt-2 text-center">
                    <p className="text-slate-400 text-xs">{t("Principal's Signature", 'প্রধান শিক্ষকের স্বাক্ষর')}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-slate-200 text-center text-xs text-slate-400">
              {t('Generated on', 'তৈরি হয়েছে')} {new Date().toLocaleDateString(isBn ? 'bn-BD' : 'en-US')} •{' '}
              {isBn ? school.name_bn : school.name}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body { background: white; }
          .print\\:hidden { display: none !important; }
          #marksheet { margin: 0; box-shadow: none; }
        }
      `}</style>
    </div>
  );
}

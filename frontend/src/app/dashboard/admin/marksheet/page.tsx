'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import { useRouter } from 'next/navigation';
import { HiOutlineDocumentText, HiOutlineSearch } from 'react-icons/hi';

export default function MarksheetIndexPage() {
  const { t, isBn } = useLang();
  const router = useRouter();
  const [exams, setExams] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [selExam, setSelExam] = useState('');
  const [selStudent, setSelStudent] = useState('');
  const [classes, setClasses] = useState<any[]>([]);
  const [filterClass, setFilterClass] = useState('');

  useEffect(() => {
    api.get('/classes/list').then(({ data }) => setClasses(data.data)).catch(console.error);
    api.get('/exams', { params: { limit: 50 } }).then(({ data }) => {
      setExams((data.data || []).filter((e: any) => e.result_published === 1));
    }).catch(console.error);
  }, []);

  useEffect(() => {
    api.get('/students', { params: { class_id: filterClass || undefined, limit: 200 } })
      .then(({ data }) => setStudents(data.data)).catch(console.error);
  }, [filterClass]);

  const go = () => {
    if (selExam && selStudent) router.push(`/dashboard/admin/marksheet/${selExam}/${selStudent}`);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('Marksheet', 'নম্বরপত্র')}</h1>
        <p className="text-slate-500 text-sm mt-0.5">{t('View and print student marksheets', 'শিক্ষার্থীর নম্বরপত্র দেখুন ও প্রিন্ট করুন')}</p>
      </div>
      <div className="card space-y-4">
        <div>
          <label className="label">{t('Filter by Class', 'শ্রেণী ফিল্টার')}</label>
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
            <option value="">{t('Select Published Exam', 'প্রকাশিত পরীক্ষা নির্বাচন করুন')}</option>
            {exams.map(e => <option key={e.id} value={e.id}>{isBn ? (e.name_bn || e.name) : e.name} — {e.academic_year}</option>)}
          </select>
        </div>
        <button onClick={go} disabled={!selExam || !selStudent} className="btn-primary w-full">
          <HiOutlineDocumentText className="w-5 h-5"/>{t('View Marksheet', 'নম্বরপত্র দেখুন')}
        </button>
        {exams.length === 0 && (
          <p className="text-sm text-amber-600 text-center">{t('No published exams yet. Calculate results first.', 'এখনো কোনো প্রকাশিত পরীক্ষা নেই। আগে ফলাফল গণনা করুন।')}</p>
        )}
      </div>
    </div>
  );
}

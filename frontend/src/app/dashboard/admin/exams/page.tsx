'use client';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Pagination from '@/components/ui/Pagination';
import {
  HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineDocumentText,
  HiOutlineChartBar, HiOutlineCalculator, HiOutlineClipboardList,
  HiOutlineCheckCircle, HiOutlineEye,
} from 'react-icons/hi';

interface Exam {
  id: number; name: string; name_bn: string | null;
  class_id: number; class_name: string; class_name_bn: string | null;
  academic_year: number; exam_type: string;
  start_date: string | null; end_date: string | null;
  result_published: number; is_active: number; subject_count: number;
}
interface ClassOpt { id: number; name: string; name_bn: string | null; }
interface SubjectOpt { id: number; name: string; full_marks: number; pass_marks: number; }

const EXAM_TYPES = [
  ['unit_test','Unit Test','ইউনিট টেস্ট'],
  ['half_yearly','Half Yearly','অর্ধ-বার্ষিক'],
  ['annual','Annual Exam','বার্ষিক পরীক্ষা'],
  ['pre_test','Pre-Test','প্রি-টেস্ট'],
  ['mock','Mock Test','মক টেস্ট'],
  ['other','Other','অন্যান্য'],
];

export default function ExamsPage() {
  const { t, isBn } = useLang();
  const [exams, setExams] = useState<Exam[]>([]);
  const [classes, setClasses] = useState<ClassOpt[]>([]);
  const [subjects, setSubjects] = useState<SubjectOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [calculating, setCalculating] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 10 });
  const [modalOpen, setModalOpen] = useState(false);
  const [marksOpen, setMarksOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [editItem, setEditItem] = useState<Exam | null>(null);
  const [deleteItem, setDeleteItem] = useState<Exam | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [marksData, setMarksData] = useState<Record<string, Record<string, string>>>({});
  const [selectedSubject, setSelectedSubject] = useState('');
  const [results, setResults] = useState<any[]>([]);

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm();
  const watchClass = watch('class_id');

  useEffect(() => {
    api.get('/classes/list').then(({ data }) => setClasses(data.data)).catch(console.error);
  }, []);

  useEffect(() => {
    if (watchClass) {
      api.get(`/subjects/by-class/${watchClass}`).then(({ data }) => setSubjects(data.data)).catch(console.error);
    }
  }, [watchClass]);

  const fetchExams = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/exams', { params: { page, limit: 10 } });
      setExams(data.data); setPagination(data.pagination);
    } catch { toast.error(t('Failed to load exams', 'পরীক্ষা লোড ব্যর্থ')); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { fetchExams(); }, [fetchExams]);

  const openCreate = () => {
    setEditItem(null);
    reset({ name: '', name_bn: '', class_id: '', academic_year: new Date().getFullYear(), exam_type: 'annual', start_date: '', end_date: '' });
    setModalOpen(true);
  };

  const onSubmit = async (form: any) => {
    setSaving(true);
    try {
      const payload = { ...form, academic_year: parseInt(form.academic_year) };
      if (editItem) {
        await api.put(`/exams/${editItem.id}`, payload);
        toast.success(t('Exam updated!', 'পরীক্ষা আপডেট হয়েছে!'));
      } else {
        await api.post('/exams', payload);
        toast.success(t('Exam created!', 'পরীক্ষা তৈরি হয়েছে!'));
      }
      setModalOpen(false); fetchExams();
    } catch (err: any) { toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ')); }
    finally { setSaving(false); }
  };

  const openMarkEntry = async (exam: Exam) => {
    setSelectedExam(exam); setMarksData({}); setSelectedSubject('');
    try {
      const [stuRes, subRes] = await Promise.all([
        api.get('/students', { params: { class_id: exam.class_id, limit: 100 } }),
        api.get(`/subjects/by-class/${exam.class_id}`),
      ]);
      setStudents(stuRes.data.data);
      setSubjects(subRes.data.data);
      if (subRes.data.data.length) setSelectedSubject(subRes.data.data[0].id.toString());
    } catch { toast.error(t('Failed to load data', 'ডেটা লোড ব্যর্থ')); }
    setMarksOpen(true);
  };

  const saveMarks = async () => {
    if (!selectedExam || !selectedSubject) return;
    setSaving(true);
    try {
      const records = students.map(s => ({
        student_id: s.id,
        subject_id: parseInt(selectedSubject),
        marks_obtained: parseFloat(marksData[s.id]?.[selectedSubject] || '0') || 0,
        is_absent: marksData[s.id]?.[selectedSubject] === 'A',
      }));
      await api.post(`/exams/${selectedExam.id}/marks`, { marks: records });
      toast.success(t('Marks saved!', 'নম্বর সংরক্ষিত হয়েছে!'));
    } catch { toast.error(t('Failed to save marks', 'নম্বর সংরক্ষণ ব্যর্থ')); }
    finally { setSaving(false); }
  };

  const calcResults = async (exam: Exam) => {
    setCalculating(exam.id);
    try {
      await api.post(`/exams/${exam.id}/calculate-results`);
      toast.success(t('Results calculated & published!', 'ফলাফল গণনা ও প্রকাশিত হয়েছে!'));
      fetchExams();
    } catch (err: any) { toast.error(err.response?.data?.message || t('Calculation failed', 'গণনা ব্যর্থ')); }
    finally { setCalculating(null); }
  };

  const viewResults = async (exam: Exam) => {
    setSelectedExam(exam);
    try {
      const { data } = await api.get(`/exams/${exam.id}/results`);
      setResults(data.data); setResultsOpen(true);
    } catch { toast.error(t('Failed to load results', 'ফলাফল লোড ব্যর্থ')); }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await api.delete(`/exams/${deleteItem.id}`);
      toast.success(t('Exam deleted!', 'পরীক্ষা মুছে গেছে!'));
      setDeleteItem(null); fetchExams();
    } catch (err: any) { toast.error(err.response?.data?.message || t('Delete failed', 'মুছতে ব্যর্থ')); }
    finally { setDeleting(false); }
  };

  const typeLabel = (type: string) => EXAM_TYPES.find(t => t[0] === type)?.[isBn ? 2 : 1] || type;
  const gradeColor = (g: string) => ({
    'A+':'bg-green-100 text-green-700','A':'bg-blue-100 text-blue-700',
    'A-':'bg-teal-100 text-teal-700','B':'bg-amber-100 text-amber-700',
    'C':'bg-orange-100 text-orange-700','D':'bg-red-100 text-red-600',
    'F':'bg-red-200 text-red-800',
  }[g] || 'bg-slate-100 text-slate-600');

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Exams & Results', 'পরীক্ষা ও ফলাফল')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('Create exams, enter marks, publish results', 'পরীক্ষা তৈরি, নম্বর এন্ট্রি, ফলাফল প্রকাশ')}</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <HiOutlinePlus className="w-5 h-5"/>{t('Create Exam', 'পরীক্ষা তৈরি করুন')}
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({length:5}).map((_,i)=><div key={i} className="card h-20 animate-pulse bg-slate-100"/>)}</div>
      ) : exams.length === 0 ? (
        <div className="card text-center py-16 text-slate-400">
          <HiOutlineDocumentText className="w-12 h-12 mx-auto mb-3 opacity-40"/>
          <p className="font-medium">{t('No exams created yet','কোনো পরীক্ষা তৈরি হয়নি')}</p>
        </div>
      ) : (
        <div className="card p-0">
          <div className="table-wrapper">
            <table className="table">
              <thead><tr>
                <th>{t('Exam','পরীক্ষা')}</th>
                <th>{t('Class','শ্রেণী')}</th>
                <th>{t('Type','ধরন')}</th>
                <th>{t('Year','বছর')}</th>
                <th>{t('Dates','তারিখ')}</th>
                <th>{t('Status','স্ট্যাটাস')}</th>
                <th>{t('Actions','কার্যক্রম')}</th>
              </tr></thead>
              <tbody>
                {exams.map(exam => (
                  <tr key={exam.id}>
                    <td>
                      <p className="font-semibold text-slate-800">{isBn?(exam.name_bn||exam.name):exam.name}</p>
                      <p className="text-xs text-slate-400">{exam.subject_count} {t('subjects','বিষয়')}</p>
                    </td>
                    <td><span className="badge bg-blue-50 text-blue-700">{isBn?(exam.class_name_bn||exam.class_name):exam.class_name}</span></td>
                    <td><span className="badge bg-violet-50 text-violet-700">{typeLabel(exam.exam_type)}</span></td>
                    <td className="font-semibold">{exam.academic_year}</td>
                    <td className="text-xs text-slate-500">
                      {exam.start_date?.split('T')[0]||'—'} → {exam.end_date?.split('T')[0]||'—'}
                    </td>
                    <td>
                      {exam.result_published ? (
                        <span className="badge bg-green-50 text-green-700"><HiOutlineCheckCircle className="w-3 h-3"/>{t('Published','প্রকাশিত')}</span>
                      ) : (
                        <span className="badge bg-amber-50 text-amber-700">{t('Pending','অপেক্ষমান')}</span>
                      )}
                    </td>
                    <td>
                      <div className="flex gap-1 flex-wrap">
                        <button onClick={()=>openMarkEntry(exam)} title={t('Enter Marks','নম্বর এন্ট্রি')}
                          className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-600 transition-colors">
                          <HiOutlineClipboardList className="w-4 h-4"/>
                        </button>
                        <button onClick={()=>calcResults(exam)} disabled={calculating===exam.id}
                          title={t('Calculate Results','ফলাফল গণনা')}
                          className="p-1.5 hover:bg-green-50 rounded-lg text-green-600 transition-colors">
                          {calculating===exam.id?<div className="w-4 h-4 border-2 border-green-300 border-t-green-600 rounded-full animate-spin"/>
                            :<HiOutlineCalculator className="w-4 h-4"/>}
                        </button>
                        {exam.result_published===1 && (
                          <button onClick={()=>viewResults(exam)} title={t('View Results','ফলাফল দেখুন')}
                            className="p-1.5 hover:bg-violet-50 rounded-lg text-violet-600 transition-colors">
                            <HiOutlineChartBar className="w-4 h-4"/>
                          </button>
                        )}
                        <button onClick={()=>{setEditItem(exam);reset({...exam,start_date:exam.start_date?.split('T')[0]||'',end_date:exam.end_date?.split('T')[0]||''});setModalOpen(true);}}
                          className="p-1.5 hover:bg-primary-50 rounded-lg text-primary-600">
                          <HiOutlinePencil className="w-4 h-4"/>
                        </button>
                        <button onClick={()=>setDeleteItem(exam)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500">
                          <HiOutlineTrash className="w-4 h-4"/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4"><Pagination page={page} pages={pagination.pages} total={pagination.total} limit={pagination.limit} onPageChange={setPage}/></div>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={()=>setModalOpen(false)}
        title={editItem?t('Edit Exam','পরীক্ষা সম্পাদনা'):t('Create Exam','পরীক্ষা তৈরি করুন')}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Exam Name *','পরীক্ষার নাম *')}</label>
              <input {...register('name',{required:t('Required','প্রয়োজন')})} className={`input ${errors.name?'input-error':''}`} placeholder="Annual Exam 2024"/>
            </div>
            <div>
              <label className="label">{t('Name (Bangla)','নাম (বাংলা)')}</label>
              <input {...register('name_bn')} className="input font-bn" placeholder="বার্ষিক পরীক্ষা ২০২৪"/>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Class *','শ্রেণী *')}</label>
              <select {...register('class_id',{required:true})} className="input" disabled={!!editItem}>
                <option value="">{t('Select Class','শ্রেণী নির্বাচন করুন')}</option>
                {classes.map(c=><option key={c.id} value={c.id}>{isBn?(c.name_bn||c.name):c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('Exam Type','পরীক্ষার ধরন')}</label>
              <select {...register('exam_type')} className="input">
                {EXAM_TYPES.map(([val,,bn,en])=><option key={val} value={val}>{isBn?bn:en}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">{t('Academic Year','শিক্ষাবর্ষ')}</label>
              <input {...register('academic_year')} type="number" className="input"/>
            </div>
            <div>
              <label className="label">{t('Start Date','শুরুর তারিখ')}</label>
              <input {...register('start_date')} type="date" className="input"/>
            </div>
            <div>
              <label className="label">{t('End Date','শেষ তারিখ')}</label>
              <input {...register('end_date')} type="date" className="input"/>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={()=>setModalOpen(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:
                editItem?t('Update','আপডেট'):t('Create','তৈরি করুন')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Mark Entry Modal */}
      <Modal isOpen={marksOpen} onClose={()=>setMarksOpen(false)}
        title={t('Mark Entry','নম্বর এন্ট্রি')} size="lg">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="label">{t('Select Subject','বিষয় নির্বাচন করুন')}</label>
              <select value={selectedSubject} onChange={e=>setSelectedSubject(e.target.value)} className="input">
                {subjects.map(s=><option key={s.id} value={s.id}>{s.name} (/{s.full_marks})</option>)}
              </select>
            </div>
            <button onClick={saveMarks} disabled={saving} className="btn-primary mt-5">
              {saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:t('Save','সংরক্ষণ করুন')}
            </button>
          </div>
          <div className="table-wrapper max-h-96 overflow-y-auto">
            <table className="table">
              <thead><tr>
                <th>{t('Roll','রোল')}</th><th>{t('Student Name','শিক্ষার্থীর নাম')}</th>
                <th>{t('Marks','নম্বর')}</th><th>{t('Absent','অনুপস্থিত')}</th>
              </tr></thead>
              <tbody>
                {students.map(s=>(
                  <tr key={s.id}>
                    <td className="font-mono font-bold">{s.roll_number||s.id}</td>
                    <td>{s.name}</td>
                    <td>
                      <input type="number" min="0"
                        disabled={marksData[s.id]?.[selectedSubject]==='A'}
                        value={marksData[s.id]?.[selectedSubject]==='A'?'':marksData[s.id]?.[selectedSubject]||''}
                        onChange={e=>setMarksData(prev=>({...prev,[s.id]:{...prev[s.id],[selectedSubject]:e.target.value}}))}
                        className="input w-20 py-1.5 text-center" placeholder="0"/>
                    </td>
                    <td>
                      <input type="checkbox"
                        checked={marksData[s.id]?.[selectedSubject]==='A'}
                        onChange={e=>setMarksData(prev=>({...prev,[s.id]:{...prev[s.id],[selectedSubject]:e.target.checked?'A':''}}))}
                        className="w-4 h-4 accent-red-500"/>
                    </td>
                  </tr>
                ))}
                {students.length===0&&<tr><td colSpan={4} className="text-center text-slate-400 py-8">{t('No students found','কোনো শিক্ষার্থী পাওয়া যায়নি')}</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      {/* Results Modal */}
      <Modal isOpen={resultsOpen} onClose={()=>setResultsOpen(false)}
        title={t('Exam Results','পরীক্ষার ফলাফল')} size="lg">
        <div>
          <p className="text-sm font-semibold text-slate-600 mb-3">
            {selectedExam && (isBn?(selectedExam.name_bn||selectedExam.name):selectedExam.name)}
          </p>
          <div className="table-wrapper max-h-[60vh] overflow-y-auto">
            <table className="table">
              <thead><tr>
                <th>{t('Rank','র‍্যাংক')}</th><th>{t('Student','শিক্ষার্থী')}</th>
                <th>{t('Obtained','প্রাপ্ত')}</th><th>{t('%','%')}</th>
                <th>GPA</th><th>{t('Grade','গ্রেড')}</th><th>{t('Status','স্ট্যাটাস')}</th><th>{t('Marksheet','নম্বরপত্র')}</th>
              </tr></thead>
              <tbody>
                {results.map(r=>(
                  <tr key={r.student_id}>
                    <td className="font-bold text-slate-600">#{r.rank_in_class}</td>
                    <td>
                      <p className="font-semibold">{r.student_name}</p>
                      <p className="text-xs text-slate-400">{r.sid||r.roll_number}</p>
                    </td>
                    <td className="font-semibold">{r.obtained_marks}/{r.total_marks}</td>
                    <td>{parseFloat(r.percentage).toFixed(1)}%</td>
                    <td className="font-bold">{parseFloat(r.gpa).toFixed(2)}</td>
                    <td><span className={`badge ${gradeColor(r.grade)}`}>{r.grade}</span></td>
                    <td><span className={`badge ${r.is_passed?'bg-green-50 text-green-700':'bg-red-50 text-red-600'}`}>
                      {r.is_passed?t('Pass','পাস'):t('Fail','ফেল')}
                    </span></td>
                  </tr>
                ))}
                {results.length===0&&<tr><td colSpan={7} className="text-center text-slate-400 py-8">{t('No results','কোনো ফলাফল নেই')}</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={!!deleteItem} onClose={()=>setDeleteItem(null)} onConfirm={handleDelete}
        loading={deleting} title={t('Delete Exam','পরীক্ষা মুছুন')}
        message={t(`Delete exam "${deleteItem?.name}"? All marks and results will be lost.`,
          `"${deleteItem?.name_bn||deleteItem?.name}" মুছবেন? সব নম্বর ও ফলাফল মুছে যাবে।`)}
        confirmLabel={t('Delete','মুছুন')} cancelLabel={t('Cancel','বাতিল')}/>
    </div>
  );
}

'use client';
import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineCalendar } from 'react-icons/hi';
import clsx from 'clsx';

const DAYS = [
  [0,'Sunday','রবিবার'],[1,'Monday','সোমবার'],[2,'Tuesday','মঙ্গলবার'],
  [3,'Wednesday','বুধবার'],[4,'Thursday','বৃহস্পতিবার'],[5,'Friday','শুক্রবার'],[6,'Saturday','শনিবার'],
];
const PERIODS = [1,2,3,4,5,6,7,8];
const COLORS = ['bg-blue-50 border-blue-200 text-blue-700','bg-green-50 border-green-200 text-green-700',
  'bg-violet-50 border-violet-200 text-violet-700','bg-orange-50 border-orange-200 text-orange-700',
  'bg-pink-50 border-pink-200 text-pink-700','bg-teal-50 border-teal-200 text-teal-700',
  'bg-amber-50 border-amber-200 text-amber-700','bg-red-50 border-red-200 text-red-700'];

interface Slot {
  id: number; class_id: number; section_id: number | null; subject_id: number;
  teacher_id: number; day_of_week: number; period_number: number;
  start_time: string; end_time: string; room_number: string | null;
  subject_name: string; teacher_name: string; class_name: string; section_name: string | null;
}
interface ClassOpt { id: number; name: string; name_bn: string | null; }
interface SectionOpt { id: number; name: string; }
interface SubjectOpt { id: number; name: string; }
interface TeacherOpt { id: number; name: string; }

export default function RoutinePage() {
  const { t, isBn } = useLang();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [classes, setClasses] = useState<ClassOpt[]>([]);
  const [sections, setSections] = useState<SectionOpt[]>([]);
  const [subjects, setSubjects] = useState<SubjectOpt[]>([]);
  const [teachers, setTeachers] = useState<TeacherOpt[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<Slot | null>(null);

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm();
  const watchClass = watch('class_id');
  const watchSubj = watch('subject_id');

  useEffect(() => {
    Promise.all([
      api.get('/classes/list'),
      api.get('/teachers/list'),
    ]).then(([cls, tch]) => {
      setClasses(cls.data.data);
      setTeachers(tch.data.data);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedClass) {
      api.get(`/sections/by-class/${selectedClass}`).then(({ data }) => setSections(data.data)).catch(console.error);
      api.get(`/subjects/by-class/${selectedClass}`).then(({ data }) => setSubjects(data.data)).catch(console.error);
    }
  }, [selectedClass]);

  useEffect(() => {
    if (watchClass) {
      api.get(`/sections/by-class/${watchClass}`).then(({ data }) => setSections(data.data)).catch(console.error);
      api.get(`/subjects/by-class/${watchClass}`).then(({ data }) => setSubjects(data.data)).catch(console.error);
    }
  }, [watchClass]);

  const fetchRoutine = useCallback(async () => {
    if (!selectedClass) return;
    setLoading(true);
    try {
      const { data } = await api.get('/routine', {
        params: { class_id: selectedClass, section_id: selectedSection || undefined },
      });
      setSlots(data.data);
    } catch { toast.error(t('Failed to load routine', 'রুটিন লোড ব্যর্থ')); }
    finally { setLoading(false); }
  }, [selectedClass, selectedSection]);

  useEffect(() => { fetchRoutine(); }, [fetchRoutine]);

  const onSubmit = async (form: any) => {
    setSaving(true);
    try {
      await api.post('/routine', { ...form, academic_year: new Date().getFullYear() });
      toast.success(t('Slot added!', 'স্লট যোগ হয়েছে!')); setModalOpen(false); fetchRoutine();
    } catch (err: any) { toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ')); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await api.delete(`/routine/${deleteItem.id}`);
      toast.success(t('Slot deleted!', 'স্লট মুছে গেছে!')); setDeleteItem(null); fetchRoutine();
    } catch (err: any) { toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ')); }
    finally { setDeleting(false); }
  };

  const openModal = () => {
    reset({ class_id: selectedClass||'', section_id: selectedSection||'', subject_id:'', teacher_id:'',
      day_of_week:'1', period_number:'1', start_time:'08:00', end_time:'08:45', room_number:'' });
    setModalOpen(true);
  };

  // Build grid: day × period
  const grid: Record<number, Record<number, Slot>> = {};
  DAYS.forEach(([d]) => { grid[d as number] = {}; });
  slots.forEach(s => { if (grid[s.day_of_week]) grid[s.day_of_week][s.period_number] = s; });

  const subjectColorMap: Record<number, string> = {};
  let colorIdx = 0;
  slots.forEach(s => { if (!subjectColorMap[s.subject_id]) { subjectColorMap[s.subject_id] = COLORS[colorIdx++ % COLORS.length]; } });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Class Routine', 'শ্রেণী রুটিন')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('Manage weekly class schedule', 'সাপ্তাহিক ক্লাস শিডিউল পরিচালনা করুন')}</p>
        </div>
        <button onClick={openModal} disabled={!selectedClass} className="btn-primary">
          <HiOutlinePlus className="w-5 h-5"/>{t('Add Slot', 'স্লট যোগ করুন')}
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div>
          <label className="label">{t('Class','শ্রেণী')}</label>
          <select value={selectedClass} onChange={e=>{setSelectedClass(e.target.value);setSelectedSection('');}} className="input w-48">
            <option value="">{t('Select Class','শ্রেণী নির্বাচন করুন')}</option>
            {classes.map(c=><option key={c.id} value={c.id}>{isBn?(c.name_bn||c.name):c.name}</option>)}
          </select>
        </div>
        {sections.length > 0 && (
          <div>
            <label className="label">{t('Section','বিভাগ')}</label>
            <select value={selectedSection} onChange={e=>setSelectedSection(e.target.value)} className="input w-36">
              <option value="">{t('All Sections','সব বিভাগ')}</option>
              {sections.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}
      </div>

      {!selectedClass ? (
        <div className="card text-center py-16 text-slate-400">
          <HiOutlineCalendar className="w-12 h-12 mx-auto mb-3 opacity-40"/>
          <p className="font-medium">{t('Select a class to view routine','রুটিন দেখতে একটি শ্রেণী নির্বাচন করুন')}</p>
        </div>
      ) : loading ? (
        <div className="card h-64 animate-pulse bg-slate-100"/>
      ) : (
        <div className="card p-0 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase border-b border-r border-slate-200 w-28">
                  {t('Day / Period','দিন / পিরিয়ড')}
                </th>
                {PERIODS.map(p=>(
                  <th key={p} className="px-3 py-3 text-center text-xs font-bold text-slate-500 uppercase border-b border-r border-slate-100 min-w-[100px]">
                    {t(`P${p}`,`পিরিয়ড ${p}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.filter(([d])=>d!==5&&d!==6).map(([dayNum, dayEn, dayBn])=>(
                <tr key={dayNum} className="border-b border-slate-100">
                  <td className="px-4 py-2 font-semibold text-slate-700 bg-slate-50/50 border-r border-slate-200 text-xs">
                    {isBn?dayBn:dayEn}
                  </td>
                  {PERIODS.map(period=>{
                    const slot = grid[dayNum as number]?.[period];
                    return (
                      <td key={period} className="px-2 py-2 border-r border-slate-50 align-top">
                        {slot ? (
                          <div className={`rounded-lg border p-2 text-xs group relative ${subjectColorMap[slot.subject_id]||COLORS[0]}`}>
                            <p className="font-bold leading-tight truncate">{slot.subject_name}</p>
                            <p className="opacity-70 truncate mt-0.5">{slot.teacher_name}</p>
                            {slot.start_time && <p className="opacity-60 mt-0.5">{slot.start_time}–{slot.end_time}</p>}
                            <button onClick={()=>setDeleteItem(slot)}
                              className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 bg-red-100 rounded text-red-500 hover:bg-red-200">
                              <HiOutlineTrash className="w-3 h-3"/>
                            </button>
                          </div>
                        ) : (
                          <div className="h-14 rounded-lg border-2 border-dashed border-slate-100 flex items-center justify-center">
                            <span className="text-slate-200 text-lg">—</span>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={()=>setModalOpen(false)} title={t('Add Routine Slot','রুটিন স্লট যোগ করুন')}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Class *','শ্রেণী *')}</label>
              <select {...register('class_id',{required:true})} className="input">
                {classes.map(c=><option key={c.id} value={c.id}>{isBn?(c.name_bn||c.name):c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('Section','বিভাগ')}</label>
              <select {...register('section_id')} className="input">
                <option value="">{t('All','সব')}</option>
                {sections.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Subject *','বিষয় *')}</label>
              <select {...register('subject_id',{required:true})} className="input">
                <option value="">{t('Select','নির্বাচন করুন')}</option>
                {subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('Teacher *','শিক্ষক *')}</label>
              <select {...register('teacher_id',{required:true})} className="input">
                <option value="">{t('Select','নির্বাচন করুন')}</option>
                {teachers.map(tc=><option key={tc.id} value={tc.id}>{tc.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Day *','দিন *')}</label>
              <select {...register('day_of_week',{required:true})} className="input">
                {DAYS.filter(([d])=>d!==5&&d!==6).map(([val,en,bn])=><option key={val} value={val}>{isBn?bn:en}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('Period *','পিরিয়ড *')}</label>
              <select {...register('period_number',{required:true})} className="input">
                {PERIODS.map(p=><option key={p} value={p}>{t(`Period ${p}`,`পিরিয়ড ${p}`)}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">{t('Start Time','শুরুর সময়')}</label>
              <input {...register('start_time',{required:true})} type="time" className="input"/>
            </div>
            <div>
              <label className="label">{t('End Time','শেষ সময়')}</label>
              <input {...register('end_time',{required:true})} type="time" className="input"/>
            </div>
            <div>
              <label className="label">{t('Room','কক্ষ')}</label>
              <input {...register('room_number')} className="input" placeholder="101"/>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={()=>setModalOpen(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:t('Add Slot','স্লট যোগ করুন')}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteItem} onClose={()=>setDeleteItem(null)} onConfirm={handleDelete}
        loading={deleting} title={t('Delete Slot','স্লট মুছুন')}
        message={t(`Remove "${deleteItem?.subject_name}" from this slot?`,`এই স্লট থেকে "${deleteItem?.subject_name}" সরাবেন?`)}
        confirmLabel={t('Remove','সরান')} cancelLabel={t('Cancel','বাতিল')}/>
    </div>
  );
}

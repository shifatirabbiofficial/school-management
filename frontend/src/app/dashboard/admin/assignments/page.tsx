'use client';
import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Pagination from '@/components/ui/Pagination';
import { HiOutlinePlus, HiOutlineClipboardList, HiOutlineBookOpen, HiOutlinePencil, HiOutlineTrash, HiOutlineCalendar } from 'react-icons/hi';
import clsx from 'clsx';

export default function AssignmentsPage() {
  const { t, isBn } = useLang();
  const [tab, setTab] = useState<'assignments'|'diary'>('assignments');
  const [assignments, setAssignments] = useState<any[]>([]);
  const [diary, setDiary] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total:0, pages:1, limit:10 });
  const [aModal, setAModal] = useState(false);
  const [dModal, setDModal] = useState(false);
  const [deleteItem, setDeleteItem] = useState<any|null>(null);
  const [deleteType, setDeleteType] = useState<'a'|'d'>('a');
  const { register, handleSubmit, reset, watch } = useForm<any>();
  const watchClass = watch('class_id');

  useEffect(()=>{ api.get('/classes/list').then(({data})=>setClasses(data.data)); api.get('/teachers/list').then(({data})=>setTeachers(data.data)); },[]);
  useEffect(()=>{ if(watchClass) api.get(`/subjects/by-class/${watchClass}`).then(({data})=>setSubjects(data.data)); },[watchClass]);

  const fetchAssignments = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get('/assignments', { params:{page, limit:10} }); setAssignments(data.data); setPagination(data.pagination); }
    catch { toast.error('Failed'); } finally { setLoading(false); }
  },[page]);

  const fetchDiary = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get('/diary'); setDiary(data.data); }
    catch { toast.error('Failed'); } finally { setLoading(false); }
  },[]);

  useEffect(()=>{ if(tab==='assignments') fetchAssignments(); else fetchDiary(); },[tab, fetchAssignments, fetchDiary]);

  const onSubmitA = async (form:any) => {
    setSaving(true);
    try { await api.post('/assignments', form); toast.success(t('Assignment created!','অ্যাসাইনমেন্ট তৈরি!')); setAModal(false); fetchAssignments(); }
    catch(e:any) { toast.error(e.response?.data?.message||'Failed'); } finally { setSaving(false); }
  };
  const onSubmitD = async (form:any) => {
    setSaving(true);
    try { await api.post('/diary', form); toast.success(t('Diary entry created!','ডায়েরি এন্ট্রি তৈরি!')); setDModal(false); fetchDiary(); }
    catch(e:any) { toast.error(e.response?.data?.message||'Failed'); } finally { setSaving(false); }
  };
  const handleDelete = async () => {
    try {
      if(deleteType==='a') await api.delete(`/assignments/${deleteItem?.id}`);
      else await api.delete(`/diary/${deleteItem?.id}`);
      toast.success('Deleted!'); setDeleteItem(null);
      deleteType==='a' ? fetchAssignments() : fetchDiary();
    } catch { toast.error('Failed'); }
  };

  const dueBadge = (due: string) => {
    const d = new Date(due); const now = new Date();
    if(d < now) return 'bg-red-50 text-red-600';
    if((d.getTime()-now.getTime()) < 86400000*2) return 'bg-amber-50 text-amber-600';
    return 'bg-green-50 text-green-700';
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="page-header">
        <div><h1 className="text-2xl font-extrabold text-slate-900">{t('Assignments & Diary','অ্যাসাইনমেন্ট ও ডায়েরি')}</h1><p className="text-slate-500 text-sm">{t('Manage homework and class diary','হোমওয়ার্ক ও ক্লাস ডায়েরি পরিচালনা করুন')}</p></div>
        <button onClick={()=>{ reset({}); if(tab==='assignments') setAModal(true); else setDModal(true); }} className="btn-primary"><HiOutlinePlus className="w-5 h-5"/>{tab==='assignments'?t('New Assignment','নতুন অ্যাসাইনমেন্ট'):t('New Entry','নতুন এন্ট্রি')}</button>
      </div>

      <div className="flex gap-2">
        {(['assignments','diary'] as const).map(v=>(
          <button key={v} onClick={()=>setTab(v)} className={clsx('btn btn-sm',tab===v?'btn-primary':'btn-secondary')}>
            {v==='assignments'?<><HiOutlineClipboardList className="w-4 h-4"/>{t('Assignments','অ্যাসাইনমেন্ট')}</>:<><HiOutlineBookOpen className="w-4 h-4"/>{t('Class Diary','ক্লাস ডায়েরি')}</>}
          </button>
        ))}
      </div>

      {tab==='assignments' && (
        <div className="card p-0">
          {loading ? <div className="p-6 space-y-3">{Array.from({length:4}).map((_,i)=><div key={i} className="h-14 bg-slate-100 animate-pulse rounded-xl"/>)}</div>
          : assignments.length===0 ? <div className="text-center py-16 text-slate-400"><HiOutlineClipboardList className="w-12 h-12 mx-auto mb-3 opacity-40"/><p>{t('No assignments yet','এখনো কোনো অ্যাসাইনমেন্ট নেই')}</p></div>
          : <div className="table-wrapper">
              <table className="table">
                <thead><tr><th>{t('Title','শিরোনাম')}</th><th>{t('Class','শ্রেণী')}</th><th>{t('Subject','বিষয়')}</th><th>{t('Teacher','শিক্ষক')}</th><th>{t('Due Date','নির্ধারিত তারিখ')}</th><th>{t('Submissions','জমা')}</th><th>{t('Actions','কার্যক্রম')}</th></tr></thead>
                <tbody>
                  {assignments.map(a=>(
                    <tr key={a.id}>
                      <td><p className="font-semibold">{isBn?(a.title_bn||a.title):a.title}</p>{a.description&&<p className="text-xs text-slate-400 truncate max-w-xs">{a.description}</p>}</td>
                      <td><span className="badge bg-blue-50 text-blue-700">{a.class_name}</span></td>
                      <td><span className="badge bg-orange-50 text-orange-700 text-xs">{a.subject_name}</span></td>
                      <td className="text-sm text-slate-600">{a.teacher_name}</td>
                      <td><span className={`badge text-xs ${dueBadge(a.due_date)}`}><HiOutlineCalendar className="w-3 h-3 inline mr-1"/>{a.due_date?.split('T')[0]}</span></td>
                      <td><span className="badge bg-slate-100 text-slate-600">{a.submission_count}</span></td>
                      <td><div className="flex gap-1"><button onClick={()=>{setDeleteItem(a);setDeleteType('a');}} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500"><HiOutlineTrash className="w-4 h-4"/></button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>}
          <div className="p-4"><Pagination page={page} pages={pagination.pages} total={pagination.total} limit={pagination.limit} onPageChange={setPage}/></div>
        </div>
      )}

      {tab==='diary' && (
        <div className="space-y-4">
          {loading ? Array.from({length:3}).map((_,i)=><div key={i} className="card h-28 animate-pulse bg-slate-100"/>)
          : diary.length===0 ? <div className="card text-center py-16 text-slate-400"><HiOutlineBookOpen className="w-12 h-12 mx-auto mb-3 opacity-40"/><p>{t('No diary entries yet','এখনো কোনো ডায়েরি এন্ট্রি নেই')}</p></div>
          : diary.map(d=>(
            <div key={d.id} className="card group hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center text-primary-600"><HiOutlineBookOpen className="w-5 h-5"/></div>
                  <div>
                    <p className="font-bold text-slate-900">{d.title}</p>
                    <p className="text-xs text-slate-400">{d.class_name} • {d.teacher_name} • {d.entry_date?.split('T')[0]}</p>
                  </div>
                </div>
                <button onClick={()=>{setDeleteItem(d);setDeleteType('d');}} className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition-all"><HiOutlineTrash className="w-4 h-4"/></button>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{d.content}</p>
              {d.homework && <div className="mt-3 pt-3 border-t border-slate-100"><p className="text-xs font-semibold text-amber-700 mb-1">{t('Homework:','হোমওয়ার্ক:')}</p><p className="text-sm text-slate-600">{d.homework}</p></div>}
            </div>
          ))}
        </div>
      )}

      {/* Assignment Modal */}
      <Modal isOpen={aModal} onClose={()=>setAModal(false)} title={t('Create Assignment','অ্যাসাইনমেন্ট তৈরি করুন')}>
        <form onSubmit={handleSubmit(onSubmitA)} className="space-y-4">
          <div><label className="label">{t('Title (EN) *','শিরোনাম *')}</label><input {...register('title',{required:'Required'})} placeholder="Assignment title" className="input"/></div>
          <div><label className="label">{t('Title (BN)','শিরোনাম (বাংলা)')}</label><input {...register('title_bn')} placeholder="অ্যাসাইনমেন্টের শিরোনাম" className="input font-bn"/></div>
          <div><label className="label">{t('Description','বিবরণ')}</label><textarea {...register('description')} rows={3} className="input resize-none"/></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Class *','শ্রেণী *')}</label><select {...register('class_id',{required:'Required',valueAsNumber:true})} className="input appearance-none"><option value="">{t('Select','নির্বাচন')}</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label">{t('Subject *','বিষয় *')}</label><select {...register('subject_id',{required:'Required',valueAsNumber:true})} className="input appearance-none"><option value="">-</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Teacher *','শিক্ষক *')}</label><select {...register('teacher_id',{required:'Required',valueAsNumber:true})} className="input appearance-none"><option value="">-</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
            <div><label className="label">{t('Due Date *','নির্ধারিত তারিখ *')}</label><input {...register('due_date',{required:'Required'})} type="date" className="input"/></div>
          </div>
          <div><label className="label">{t('Total Marks','মোট নম্বর')}</label><input {...register('total_marks',{valueAsNumber:true})} type="number" placeholder="Optional" className="input w-32"/></div>
          <div className="flex gap-3"><button type="button" onClick={()=>setAModal(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button><button type="submit" disabled={saving} className="btn-primary flex-1">{saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:t('Create','তৈরি করুন')}</button></div>
        </form>
      </Modal>

      {/* Diary Modal */}
      <Modal isOpen={dModal} onClose={()=>setDModal(false)} title={t('New Diary Entry','নতুন ডায়েরি এন্ট্রি')}>
        <form onSubmit={handleSubmit(onSubmitD)} className="space-y-4">
          <div><label className="label">{t('Title *','শিরোনাম *')}</label><input {...register('title',{required:'Required'})} placeholder="Today's lesson..." className="input"/></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Class *','শ্রেণী *')}</label><select {...register('class_id',{required:'Required',valueAsNumber:true})} className="input appearance-none"><option value="">-</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label">{t('Date','তারিখ')}</label><input {...register('entry_date')} type="date" defaultValue={new Date().toISOString().split('T')[0]} className="input"/></div>
          </div>
          <div><label className="label">{t('Content *','বিষয়বস্তু *')}</label><textarea {...register('content',{required:'Required'})} rows={4} placeholder="Write today's class notes..." className="input resize-none"/></div>
          <div><label className="label">{t('Homework','হোমওয়ার্ক')}</label><textarea {...register('homework')} rows={2} placeholder="Optional homework for students..." className="input resize-none"/></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Teacher','শিক্ষক')}</label><select {...register('teacher_id',{valueAsNumber:true})} className="input appearance-none"><option value="">-</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
            <div><label className="label">{t('Subject','বিষয়')}</label><select {...register('subject_id',{valueAsNumber:true})} className="input appearance-none"><option value="">-</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          </div>
          <div className="flex gap-3"><button type="button" onClick={()=>setDModal(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button><button type="submit" disabled={saving} className="btn-primary flex-1">{saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:t('Create','তৈরি করুন')}</button></div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteItem} onClose={()=>setDeleteItem(null)} onConfirm={handleDelete} title={t('Confirm Delete','মুছুন')} message={t(`Delete "${deleteItem?.title}"?`,`"${deleteItem?.title}" মুছবেন?`)} confirmLabel={t('Delete','মুছুন')} cancelLabel={t('Cancel','বাতিল')}/>
    </div>
  );
}

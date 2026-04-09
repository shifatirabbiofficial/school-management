'use client';
import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Pagination from '@/components/ui/Pagination';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineSearch, HiOutlineUser, HiOutlineMail, HiOutlinePhone, HiOutlineBriefcase, HiOutlineEye } from 'react-icons/hi';
import Link from 'next/link';

interface Teacher { id:number; user_id:number; employee_id:string|null; name:string; name_bn:string|null; email:string; phone:string|null; designation:string|null; department:string|null; qualification:string|null; experience_years:number; joining_date:string|null; is_active:number; subject_count:number; }

export default function TeachersPage() {
  const { t, isBn } = useLang();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total:0, pages:1, limit:10 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Teacher|null>(null);
  const [deleteItem, setDeleteItem] = useState<Teacher|null>(null);
  const { register, handleSubmit, reset, formState:{errors} } = useForm<any>();

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/teachers', { params: { page, limit:10, search: search||undefined } });
      setTeachers(data.data); setPagination(data.pagination);
    } catch { toast.error('Failed to load teachers'); } finally { setLoading(false); }
  }, [page, search]);

  useEffect(()=>{ fetch(); },[fetch]);

  const openCreate = () => { setEditItem(null); reset({}); setModalOpen(true); };
  const openEdit = (t: Teacher) => { setEditItem(t); reset({ name:t.name, name_bn:t.name_bn||'', email:t.email, phone:t.phone||'', employee_id:t.employee_id||'', designation:t.designation||'', designation_bn:'', department:t.department||'', qualification:t.qualification||'', experience_years:t.experience_years||0, joining_date:t.joining_date?.split('T')[0]||'', is_active: t.is_active===1 }); setModalOpen(true); };

  const onSubmit = async (form: any) => {
    setSaving(true);
    try {
      if (editItem) { await api.put(`/teachers/${editItem.id}`, form); toast.success(t('Teacher updated!','শিক্ষক আপডেট!')); }
      else { await api.post('/teachers', form); toast.success(t('Teacher created!','শিক্ষক তৈরি!')); }
      setModalOpen(false); fetch();
    } catch(e:any) { toast.error(e.response?.data?.message||'Failed'); } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if(!deleteItem) return; setDeleting(true);
    try { await api.delete(`/teachers/${deleteItem.id}`); toast.success('Deleted!'); setDeleteItem(null); fetch(); }
    catch(e:any) { toast.error(e.response?.data?.message||'Failed'); } finally { setDeleting(false); }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Teachers','শিক্ষকগণ')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('Manage teaching staff','শিক্ষকদের পরিচালনা করুন')}</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><HiOutlinePlus className="w-5 h-5"/>{t('Add Teacher','শিক্ষক যোগ করুন')}</button>
      </div>
      <div className="relative w-80">
        <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"/>
        <input type="text" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder={t('Search teachers...','শিক্ষক খুঁজুন...')} className="input pl-10"/>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{Array.from({length:6}).map((_,i)=><div key={i} className="card h-40 animate-pulse bg-slate-100"/>)}</div>
      ) : teachers.length === 0 ? (
        <div className="card text-center py-16 text-slate-400"><HiOutlineUser className="w-12 h-12 mx-auto mb-3 opacity-40"/><p>{t('No teachers found','কোনো শিক্ষক নেই')}</p></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {teachers.map(tc=>(
            <div key={tc.id} className="card hover:shadow-md transition-shadow group">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-700 font-bold text-lg">{tc.name.charAt(0)}</div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link href={`/dashboard/admin/teachers/${tc.id}`} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"><HiOutlineEye className="w-4 h-4"/></Link>
                  <button onClick={()=>openEdit(tc)} className="p-1.5 hover:bg-primary-50 rounded-lg text-primary-600"><HiOutlinePencil className="w-4 h-4"/></button>
                  <button onClick={()=>setDeleteItem(tc)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500"><HiOutlineTrash className="w-4 h-4"/></button>
                </div>
              </div>
              <h3 className="font-bold text-slate-900">{isBn?(tc.name_bn||tc.name):tc.name}</h3>
              {tc.employee_id && <p className="text-xs text-slate-400 mb-2">{tc.employee_id}</p>}
              <div className="space-y-1 text-xs text-slate-500 mt-2">
                {tc.designation && <div className="flex items-center gap-1.5"><HiOutlineBriefcase className="w-3.5 h-3.5"/>{tc.designation}</div>}
                {tc.department && <div className="flex items-center gap-1.5"><HiOutlineBriefcase className="w-3.5 h-3.5"/>{tc.department}</div>}
                <div className="flex items-center gap-1.5"><HiOutlineMail className="w-3.5 h-3.5"/>{tc.email}</div>
                {tc.phone && <div className="flex items-center gap-1.5"><HiOutlinePhone className="w-3.5 h-3.5"/>{tc.phone}</div>}
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">{tc.subject_count} {t('subjects','বিষয়')}</span>
                <span className={`badge text-xs ${tc.is_active?'bg-green-50 text-green-700':'bg-red-50 text-red-600'}`}>{tc.is_active?t('Active','সক্রিয়'):t('Inactive','নিষ্ক্রিয়')}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={page} pages={pagination.pages} total={pagination.total} limit={pagination.limit} onPageChange={setPage}/>

      <Modal isOpen={modalOpen} onClose={()=>setModalOpen(false)} title={editItem?t('Edit Teacher','শিক্ষক সম্পাদনা'):t('Add New Teacher','নতুন শিক্ষক যোগ করুন')} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Full Name (EN) *','পুরো নাম (ইং) *')}</label><input {...register('name',{required:'Required'})} placeholder="e.g. Abdul Karim" className={`input ${errors.name?'input-error':''}`}/></div>
            <div><label className="label">{t('Full Name (BN)','পুরো নাম (বাংলা)')}</label><input {...register('name_bn')} placeholder="যেমন: আব্দুল করিম" className="input font-bn"/></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Email *','ইমেইল *')}</label><input {...register('email',{required:'Required'})} type="email" disabled={!!editItem} className={`input ${errors.email?'input-error':''}`}/></div>
            <div><label className="label">{t('Phone','ফোন')}</label><input {...register('phone')} placeholder="01XXXXXXXXX" className="input"/></div>
          </div>
          {!editItem && <div><label className="label">{t('Password (default: teacher123)','পাসওয়ার্ড (ডিফল্ট: teacher123)')}</label><input {...register('password')} type="password" placeholder="teacher123" className="input"/></div>}
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Employee ID','কর্মচারী আইডি')}</label><input {...register('employee_id')} placeholder="TCH-001" className="input"/></div>
            <div><label className="label">{t('Experience (yrs)','অভিজ্ঞতা (বছর)')}</label><input {...register('experience_years')} type="number" defaultValue={0} className="input"/></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Designation','পদবী')}</label><input {...register('designation')} placeholder="Assistant Teacher" className="input"/></div>
            <div><label className="label">{t('Department','বিভাগ')}</label><input {...register('department')} placeholder="Science" className="input"/></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Qualification','যোগ্যতা')}</label><input {...register('qualification')} placeholder="B.Ed, M.Sc" className="input"/></div>
            <div><label className="label">{t('Joining Date','যোগদানের তারিখ')}</label><input {...register('joining_date')} type="date" className="input"/></div>
          </div>
          {editItem && <div className="flex items-center gap-2"><input type="checkbox" {...register('is_active')} id="t_active" className="w-4 h-4 accent-primary-600"/><label htmlFor="t_active" className="text-sm text-slate-600">{t('Active','সক্রিয়')}</label></div>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={()=>setModalOpen(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:editItem?t('Update','আপডেট'):t('Create','তৈরি করুন')}</button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog isOpen={!!deleteItem} onClose={()=>setDeleteItem(null)} onConfirm={handleDelete} loading={deleting} title={t('Delete Teacher','শিক্ষক মুছুন')} message={t(`Delete "${deleteItem?.name}"? This cannot be undone.`,`"${deleteItem?.name_bn||deleteItem?.name}" মুছবেন?`)} confirmLabel={t('Delete','মুছুন')} cancelLabel={t('Cancel','বাতিল')}/>
    </div>
  );
}

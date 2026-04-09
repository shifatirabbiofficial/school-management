'use client';
import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Pagination from '@/components/ui/Pagination';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineSearch, HiOutlineUserGroup, HiOutlineFilter, HiOutlineEye, HiOutlineArrowNarrowRight, HiOutlineDownload } from 'react-icons/hi';
import Link from 'next/link';

interface Student { id:number; student_id:string|null; roll_number:string|null; name:string; name_bn:string|null; email:string; phone:string|null; gender:string|null; blood_group:string|null; class_id:number|null; section_id:number|null; class_name:string|null; section_name:string|null; father_name:string|null; father_phone:string|null; is_active:number; }
interface Opt { id:number; name:string; name_bn:string|null; }

export default function StudentsPage() {
  const { t, isBn } = useLang();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Opt[]>([]);
  const [sections, setSections] = useState<Opt[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterSection, setFilterSection] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total:0, pages:1, limit:12 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Student|null>(null);
  const [deleteItem, setDeleteItem] = useState<Student|null>(null);
  const [activeTab, setActiveTab] = useState<'basic'|'guardian'>('basic');
  const { register, handleSubmit, reset, watch, setValue, formState:{errors} } = useForm<any>();
  const watchClass = watch('class_id');

  useEffect(()=>{ api.get('/classes/list').then(({data})=>setClasses(data.data)).catch(console.error); },[]);
  useEffect(()=>{
    if(watchClass) api.get(`/sections/by-class/${watchClass}`).then(({data})=>setSections(data.data)).catch(()=>setSections([]));
    else setSections([]);
  },[watchClass]);
  useEffect(()=>{
    if(filterClass) api.get(`/sections/by-class/${filterClass}`).then(({data})=>setSections(data.data));
  },[filterClass]);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/students', { params: { page, limit:12, search:search||undefined, class_id:filterClass||undefined, section_id:filterSection||undefined }});
      setStudents(data.data); setPagination(data.pagination);
    } catch { toast.error('Failed to load'); } finally { setLoading(false); }
  },[page, search, filterClass, filterSection]);

  useEffect(()=>{ fetch(); },[fetch]);

  const openCreate = () => { setEditItem(null); reset({}); setActiveTab('basic'); setModalOpen(true); };
  const openEdit = (s: Student) => {
    setEditItem(s);
    reset({ name:s.name, name_bn:s.name_bn||'', email:s.email, phone:s.phone||'', student_id:s.student_id||'', roll_number:s.roll_number||'', class_id:s.class_id||'', section_id:s.section_id||'', gender:s.gender||'', blood_group:s.blood_group||'', father_name:s.father_name||'', father_phone:s.father_phone||'', is_active:s.is_active===1 });
    setActiveTab('basic'); setModalOpen(true);
  };

  const onSubmit = async (form: any) => {
    setSaving(true);
    try {
      if (editItem) { await api.put(`/students/${editItem.id}`, form); toast.success(t('Updated!','আপডেট!')); }
      else { await api.post('/students', form); toast.success(t('Created!','তৈরি!')); }
      setModalOpen(false); fetch();
    } catch(e:any) { toast.error(e.response?.data?.message||'Failed'); } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if(!deleteItem) return; setDeleting(true);
    try { await api.delete(`/students/${deleteItem.id}`); toast.success('Deleted!'); setDeleteItem(null); fetch(); }
    catch(e:any) { toast.error(e.response?.data?.message||'Failed'); } finally { setDeleting(false); }
  };

  const genderBadge: Record<string,string> = { male:'bg-blue-50 text-blue-700', female:'bg-pink-50 text-pink-700', other:'bg-slate-50 text-slate-600' };
  const bloodColors: Record<string,string> = { 'A+':'bg-red-50 text-red-700','A-':'bg-red-100 text-red-800','B+':'bg-orange-50 text-orange-700','B-':'bg-orange-100 text-orange-800','O+':'bg-green-50 text-green-700','O-':'bg-green-100 text-green-800','AB+':'bg-purple-50 text-purple-700','AB-':'bg-purple-100 text-purple-800' };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Students','শিক্ষার্থীগণ')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('Manage student records','শিক্ষার্থীদের তথ্য পরিচালনা করুন')}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={async () => {
            const { data } = await api.get('/students/export', { params: { class_id: filterClass||undefined, section_id: filterSection||undefined } });
            const rows = data.data;
            if (!rows?.length) return;
            const headers = ['student_id','roll_number','name','name_bn','email','phone','gender','blood_group','date_of_birth','class_name','section_name','father_name','father_phone','mother_name','mother_phone'];
            const csv = [headers.join(','), ...rows.map((r: any) => headers.map(h => JSON.stringify(r[h]||'')).join(','))].join('\n');
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'students.csv'; a.click();
          }} className="btn-secondary">
            <HiOutlineDownload className="w-4 h-4"/>{t('Export CSV','CSV রপ্তানি')}
          </button>
          <button onClick={openCreate} className="btn-primary"><HiOutlinePlus className="w-5 h-5"/>{t('Add Student','শিক্ষার্থী যোগ করুন')}</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative"><HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"/><input type="text" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder={t('Search students...','শিক্ষার্থী খুঁজুন...')} className="input pl-10 w-64"/></div>
        <select value={filterClass} onChange={e=>{setFilterClass(e.target.value);setFilterSection('');setPage(1);}} className="input w-44 appearance-none">
          <option value="">{t('All Classes','সব শ্রেণী')}</option>
          {classes.map(c=><option key={c.id} value={c.id}>{isBn?(c.name_bn||c.name):c.name}</option>)}
        </select>
        {sections.length>0 && <select value={filterSection} onChange={e=>{setFilterSection(e.target.value);setPage(1);}} className="input w-36 appearance-none">
          <option value="">{t('All Sections','সব বিভাগ')}</option>
          {sections.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select>}
      </div>

      <div className="card p-0">
        {loading ? <div className="p-6 space-y-3">{Array.from({length:6}).map((_,i)=><div key={i} className="h-12 bg-slate-100 animate-pulse rounded-xl"/>)}</div>
        : students.length===0 ? <div className="text-center py-16 text-slate-400"><HiOutlineUserGroup className="w-12 h-12 mx-auto mb-3 opacity-40"/><p>{t('No students found','কোনো শিক্ষার্থী নেই')}</p></div>
        : <div className="table-wrapper">
            <table className="table">
              <thead><tr>
                <th>{t('Student','শিক্ষার্থী')}</th>
                <th>{t('Roll','রোল')}</th>
                <th>{t('Class / Section','শ্রেণী / বিভাগ')}</th>
                <th>{t('Gender','লিঙ্গ')}</th>
                <th>{t('Blood','রক্ত')}</th>
                <th>{t('Father / Phone','পিতা / ফোন')}</th>
                <th>{t('Status','স্ট্যাটাস')}</th>
                <th>{t('Actions','কার্যক্রম')}</th>
              </tr></thead>
              <tbody>
                {students.map(s=>(
                  <tr key={s.id}>
                    <td><div className="flex items-center gap-2"><div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center text-primary-700 font-bold text-sm">{s.name.charAt(0)}</div><div><p className="font-semibold text-slate-800">{isBn?(s.name_bn||s.name):s.name}</p><p className="text-xs text-slate-400">{s.email}</p></div></div></td>
                    <td><span className="font-mono text-sm">{s.roll_number||'—'}</span></td>
                    <td><div className="space-y-0.5"><span className="badge bg-blue-50 text-blue-700 text-xs">{s.class_name||'—'}</span>{s.section_name&&<span className="badge bg-slate-100 text-slate-600 text-xs ml-1">{s.section_name}</span>}</div></td>
                    <td>{s.gender?<span className={`badge text-xs ${genderBadge[s.gender]||'bg-slate-100 text-slate-600'}`}>{s.gender}</span>:'—'}</td>
                    <td>{s.blood_group?<span className={`badge text-xs ${bloodColors[s.blood_group]||'bg-slate-100'}`}>{s.blood_group}</span>:'—'}</td>
                    <td><p className="text-sm">{s.father_name||'—'}</p><p className="text-xs text-slate-400">{s.father_phone||''}</p></td>
                    <td><span className={`badge ${s.is_active?'bg-green-50 text-green-700':'bg-red-50 text-red-600'}`}>{s.is_active?t('Active','সক্রিয়'):t('Inactive','নিষ্ক্রিয়')}</span></td>
                    <td><div className="flex gap-1"><Link href={`/dashboard/admin/students/${s.id}`} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"><HiOutlineEye className="w-4 h-4"/></Link><button onClick={()=>openEdit(s)} className="p-1.5 hover:bg-primary-50 rounded-lg text-primary-600"><HiOutlinePencil className="w-4 h-4"/></button><button onClick={()=>setDeleteItem(s)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500"><HiOutlineTrash className="w-4 h-4"/></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
        <div className="p-4"><Pagination page={page} pages={pagination.pages} total={pagination.total} limit={pagination.limit} onPageChange={setPage}/></div>
      </div>

      <Modal isOpen={modalOpen} onClose={()=>setModalOpen(false)} title={editItem?t('Edit Student','শিক্ষার্থী সম্পাদনা'):t('Add New Student','নতুন শিক্ষার্থী যোগ করুন')} size="lg">
        <div className="flex gap-2 mb-4">
          {(['basic','guardian'] as const).map(tab=>(
            <button key={tab} onClick={()=>setActiveTab(tab)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab===tab?'bg-primary-600 text-white':'bg-slate-100 text-slate-600'}`}>
              {tab==='basic'?t('Basic Info','মৌলিক তথ্য'):t('Guardian Info','অভিভাবকের তথ্য')}
            </button>
          ))}
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {activeTab==='basic' && <>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">{t('Full Name (EN) *','পুরো নাম *')}</label><input {...register('name',{required:'Required'})} placeholder="Name" className={`input ${errors.name?'input-error':''}`}/></div>
              <div><label className="label">{t('Full Name (BN)','পুরো নাম (বাংলা)')}</label><input {...register('name_bn')} placeholder="নাম" className="input font-bn"/></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">{t('Email *','ইমেইল *')}</label><input {...register('email',{required:'Required'})} type="email" disabled={!!editItem} className={`input ${errors.email?'input-error':''}`}/></div>
              <div><label className="label">{t('Phone','ফোন')}</label><input {...register('phone')} placeholder="01XXXXXXXXX" className="input"/></div>
            </div>
            {!editItem && <div><label className="label">{t('Password (default: student123)','পাসওয়ার্ড')}</label><input {...register('password')} type="password" placeholder="student123" className="input"/></div>}
            <div className="grid grid-cols-3 gap-4">
              <div><label className="label">{t('Student ID','শিক্ষার্থী আইডি')}</label><input {...register('student_id')} placeholder="STU-001" className="input"/></div>
              <div><label className="label">{t('Roll No','রোল নং')}</label><input {...register('roll_number')} placeholder="01" className="input"/></div>
              <div><label className="label">{t('Date of Birth','জন্ম তারিখ')}</label><input {...register('date_of_birth')} type="date" className="input"/></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div><label className="label">{t('Class','শ্রেণী')}</label><select {...register('class_id')} className="input appearance-none"><option value="">{t('Select','নির্বাচন')}</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div><label className="label">{t('Section','বিভাগ')}</label><select {...register('section_id')} className="input appearance-none"><option value="">{t('Select','নির্বাচন')}</option>{sections.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div><label className="label">{t('Gender','লিঙ্গ')}</label><select {...register('gender')} className="input appearance-none"><option value="">-</option><option value="male">{t('Male','ছেলে')}</option><option value="female">{t('Female','মেয়ে')}</option><option value="other">Other</option></select></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">{t('Blood Group','রক্তের গ্রুপ')}</label><select {...register('blood_group')} className="input appearance-none"><option value="">-</option>{['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(b=><option key={b} value={b}>{b}</option>)}</select></div>
              <div><label className="label">{t('Religion','ধর্ম')}</label><input {...register('religion')} placeholder="Islam / Hindu / Christian..." className="input"/></div>
            </div>
          </>}
          {activeTab==='guardian' && <>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">{t("Father's Name (EN)","পিতার নাম (ইং)")}</label><input {...register('father_name')} className="input"/></div>
              <div><label className="label">{t("Father's Name (BN)","পিতার নাম (বাংলা)")}</label><input {...register('father_name_bn')} className="input font-bn"/></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">{t("Father's Phone","পিতার ফোন")}</label><input {...register('father_phone')} placeholder="01XXXXXXXXX" className="input"/></div>
              <div><label className="label">{t("Father's Occupation","পিতার পেশা")}</label><input {...register('father_occupation')} className="input"/></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">{t("Mother's Name (EN)","মাতার নাম (ইং)")}</label><input {...register('mother_name')} className="input"/></div>
              <div><label className="label">{t("Mother's Name (BN)","মাতার নাম (বাংলা)")}</label><input {...register('mother_name_bn')} className="input font-bn"/></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">{t("Mother's Phone","মাতার ফোন")}</label><input {...register('mother_phone')} placeholder="01XXXXXXXXX" className="input"/></div>
              <div><label className="label">{t("Mother's Occupation","মাতার পেশা")}</label><input {...register('mother_occupation')} className="input"/></div>
            </div>
            <div><label className="label">{t('Local Address','স্থানীয় ঠিকানা')}</label><textarea {...register('local_address')} rows={2} className="input resize-none"/></div>
            <div><label className="label">{t('Permanent Address','স্থায়ী ঠিকানা')}</label><textarea {...register('permanent_address')} rows={2} className="input resize-none"/></div>
          </>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={()=>setModalOpen(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:editItem?t('Update','আপডেট'):t('Create','তৈরি করুন')}</button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog isOpen={!!deleteItem} onClose={()=>setDeleteItem(null)} onConfirm={handleDelete} loading={deleting} title={t('Delete Student','শিক্ষার্থী মুছুন')} message={t(`Delete "${deleteItem?.name}"?`,`"${deleteItem?.name_bn||deleteItem?.name}" মুছবেন?`)} confirmLabel={t('Delete','মুছুন')} cancelLabel={t('Cancel','বাতিল')}/>
    </div>
  );
}

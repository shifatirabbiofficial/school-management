'use client';
import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Pagination from '@/components/ui/Pagination';
import {
  HiOutlinePlus, HiOutlinePencil, HiOutlineTrash,
  HiOutlineSearch, HiOutlineBookOpen, HiOutlineFilter,
  HiOutlineTag, HiOutlineUser,
} from 'react-icons/hi';

interface Subject {
  id: number;
  class_id: number;
  name: string;
  name_bn: string | null;
  subject_code: string | null;
  type: 'mandatory' | 'optional' | 'practical';
  full_marks: number;
  pass_marks: number;
  is_active: number;
  class_name: string;
  class_name_bn: string | null;
  teacher_count: number;
}

interface ClassOption { id: number; name: string; name_bn: string | null; }

interface SubjectForm {
  class_id: string;
  name: string;
  name_bn: string;
  subject_code: string;
  type: string;
  full_marks: string;
  pass_marks: string;
  is_active: boolean;
}

const TYPE_LABELS: Record<string, [string, string]> = {
  mandatory: ['Mandatory', 'বাধ্যতামূলক'],
  optional:  ['Optional', 'ঐচ্ছিক'],
  practical: ['Practical', 'ব্যবহারিক'],
};

const TYPE_COLORS: Record<string, string> = {
  mandatory: 'bg-blue-50 text-blue-700',
  optional:  'bg-amber-50 text-amber-700',
  practical: 'bg-green-50 text-green-700',
};

export default function SubjectsPage() {
  const { t, isBn } = useLang();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 15 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Subject | null>(null);
  const [deleteItem, setDeleteItem] = useState<Subject | null>(null);

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<SubjectForm>();

  useEffect(() => {
    api.get('/classes/list').then(({ data }) => setClasses(data.data)).catch(console.error);
  }, []);

  const fetchSubjects = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/subjects', {
        params: { page, limit: 15, class_id: filterClass || undefined, search: search || undefined },
      });
      setSubjects(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error(t('Failed to load subjects', 'বিষয় লোড করা যায়নি'));
    } finally {
      setLoading(false);
    }
  }, [page, filterClass, search]);

  useEffect(() => { fetchSubjects(); }, [fetchSubjects]);

  const openCreate = () => {
    setEditItem(null);
    reset({ class_id: '', name: '', name_bn: '', subject_code: '', type: 'mandatory', full_marks: '100', pass_marks: '33', is_active: true });
    setModalOpen(true);
  };

  const openEdit = (sub: Subject) => {
    setEditItem(sub);
    reset({
      class_id: sub.class_id.toString(),
      name: sub.name,
      name_bn: sub.name_bn || '',
      subject_code: sub.subject_code || '',
      type: sub.type,
      full_marks: sub.full_marks.toString(),
      pass_marks: sub.pass_marks.toString(),
      is_active: sub.is_active === 1,
    });
    setModalOpen(true);
  };

  const onSubmit = async (form: SubjectForm) => {
    setSaving(true);
    try {
      const payload = {
        class_id: parseInt(form.class_id),
        name: form.name,
        name_bn: form.name_bn || null,
        subject_code: form.subject_code || null,
        type: form.type,
        full_marks: parseInt(form.full_marks) || 100,
        pass_marks: parseInt(form.pass_marks) || 33,
        is_active: form.is_active ? 1 : 0,
      };

      if (editItem) {
        await api.put(`/subjects/${editItem.id}`, payload);
        toast.success(t('Subject updated!', 'বিষয় আপডেট হয়েছে!'));
      } else {
        await api.post('/subjects', payload);
        toast.success(t('Subject created!', 'বিষয় তৈরি হয়েছে!'));
      }
      setModalOpen(false);
      fetchSubjects();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('Failed to save', 'সংরক্ষণ ব্যর্থ'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await api.delete(`/subjects/${deleteItem.id}`);
      toast.success(t('Subject deleted!', 'বিষয় মুছে গেছে!'));
      setDeleteItem(null);
      fetchSubjects();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('Delete failed', 'মুছতে ব্যর্থ'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Subjects', 'বিষয়সমূহ')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('Manage class subjects and assignments', 'শ্রেণীর বিষয় পরিচালনা করুন')}
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <HiOutlinePlus className="w-5 h-5" />
          {t('Add Subject', 'বিষয় যোগ করুন')}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={t('Search subjects...', 'বিষয় খুঁজুন...')}
            className="input pl-10 w-64"
          />
        </div>
        <div className="relative">
          <HiOutlineFilter className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <select
            value={filterClass}
            onChange={(e) => { setFilterClass(e.target.value); setPage(1); }}
            className="input pl-10 w-52 appearance-none"
          >
            <option value="">{t('All Classes', 'সব শ্রেণী')}</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{isBn ? (c.name_bn || c.name) : c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="card space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 bg-slate-100 animate-pulse rounded-xl" />
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <div className="card text-center py-16 text-slate-400">
          <HiOutlineBookOpen className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="font-medium">{t('No subjects found', 'কোনো বিষয় পাওয়া যায়নি')}</p>
        </div>
      ) : (
        <div className="card p-0">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('Subject', 'বিষয়')}</th>
                  <th>{t('Code', 'কোড')}</th>
                  <th>{t('Class', 'শ্রেণী')}</th>
                  <th>{t('Type', 'ধরন')}</th>
                  <th>{t('Full Marks', 'পূর্ণ নম্বর')}</th>
                  <th>{t('Pass Marks', 'পাস নম্বর')}</th>
                  <th>{t('Teachers', 'শিক্ষক')}</th>
                  <th>{t('Status', 'স্ট্যাটাস')}</th>
                  <th>{t('Actions', 'কার্যক্রম')}</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((sub) => (
                  <tr key={sub.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-orange-50 rounded-lg flex items-center justify-center text-orange-600">
                          <HiOutlineBookOpen className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{isBn ? (sub.name_bn || sub.name) : sub.name}</p>
                          {sub.name_bn && !isBn && <p className="text-xs text-slate-400 font-bn">{sub.name_bn}</p>}
                        </div>
                      </div>
                    </td>
                    <td>
                      {sub.subject_code ? (
                        <span className="badge bg-slate-100 text-slate-600">
                          <HiOutlineTag className="w-3 h-3" />
                          {sub.subject_code}
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      <span className="badge bg-blue-50 text-blue-700">
                        {isBn ? (sub.class_name_bn || sub.class_name) : sub.class_name}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${TYPE_COLORS[sub.type]}`}>
                        {t(...TYPE_LABELS[sub.type])}
                      </span>
                    </td>
                    <td className="font-semibold">{sub.full_marks}</td>
                    <td className="text-slate-500">{sub.pass_marks}</td>
                    <td>
                      <span className="flex items-center gap-1 text-slate-500 text-xs">
                        <HiOutlineUser className="w-3.5 h-3.5" />
                        {sub.teacher_count}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${sub.is_active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                        {sub.is_active ? t('Active', 'সক্রিয়') : t('Inactive', 'নিষ্ক্রিয়')}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <button
                          onClick={() => openEdit(sub)}
                          className="p-1.5 hover:bg-primary-50 rounded-lg text-primary-600"
                        >
                          <HiOutlinePencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteItem(sub)}
                          className="p-1.5 hover:bg-red-50 rounded-lg text-red-500"
                        >
                          <HiOutlineTrash className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4">
            <Pagination
              page={page}
              pages={pagination.pages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editItem ? t('Edit Subject', 'বিষয় সম্পাদনা') : t('Add New Subject', 'নতুন বিষয় যোগ করুন')}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">{t('Class *', 'শ্রেণী *')}</label>
            <select
              {...register('class_id', { required: t('Class required', 'শ্রেণী প্রয়োজন') })}
              className={`input ${errors.class_id ? 'input-error' : ''}`}
              disabled={!!editItem}
            >
              <option value="">{t('Select Class', 'শ্রেণী নির্বাচন করুন')}</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{isBn ? (c.name_bn || c.name) : c.name}</option>
              ))}
            </select>
            {errors.class_id && <p className="text-red-500 text-xs mt-1">{errors.class_id.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Subject Name (EN) *', 'বিষয়ের নাম (ইং) *')}</label>
              <input
                {...register('name', { required: t('Required', 'প্রয়োজন') })}
                placeholder="e.g. Mathematics"
                className={`input ${errors.name ? 'input-error' : ''}`}
              />
            </div>
            <div>
              <label className="label">{t('Subject Name (BN)', 'বিষয়ের নাম (বাংলা)')}</label>
              <input
                {...register('name_bn')}
                placeholder="যেমন: গণিত"
                className="input font-bn"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Subject Code', 'বিষয় কোড')}</label>
              <input
                {...register('subject_code')}
                placeholder="e.g. MAT"
                className="input uppercase"
              />
            </div>
            <div>
              <label className="label">{t('Type', 'ধরন')}</label>
              <select {...register('type')} className="input">
                <option value="mandatory">{t('Mandatory', 'বাধ্যতামূলক')}</option>
                <option value="optional">{t('Optional', 'ঐচ্ছিক')}</option>
                <option value="practical">{t('Practical', 'ব্যবহারিক')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Full Marks', 'পূর্ণ নম্বর')}</label>
              <input
                {...register('full_marks', { min: { value: 1, message: 'Min 1' } })}
                type="number"
                defaultValue={100}
                className="input"
              />
            </div>
            <div>
              <label className="label">{t('Pass Marks', 'পাস নম্বর')}</label>
              <input
                {...register('pass_marks', { min: { value: 1, message: 'Min 1' } })}
                type="number"
                defaultValue={33}
                className="input"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" {...register('is_active')} id="sub_active" className="w-4 h-4 accent-primary-600" />
            <label htmlFor="sub_active" className="text-sm text-slate-600">{t('Active', 'সক্রিয়')}</label>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">
              {t('Cancel', 'বাতিল')}
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> :
                editItem ? t('Update', 'আপডেট') : t('Create', 'তৈরি করুন')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={t('Delete Subject', 'বিষয় মুছুন')}
        message={t(
          `Delete "${deleteItem?.name}" from ${deleteItem?.class_name}?`,
          `"${deleteItem?.class_name_bn || deleteItem?.class_name}" থেকে "${deleteItem?.name_bn || deleteItem?.name}" মুছবেন?`
        )}
        confirmLabel={t('Delete', 'মুছুন')}
        cancelLabel={t('Cancel', 'বাতিল')}
      />
    </div>
  );
}

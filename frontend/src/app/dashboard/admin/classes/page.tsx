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
  HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineSearch,
  HiOutlineViewGrid, HiOutlineUsers, HiOutlineBookOpen, HiOutlineCollection,
} from 'react-icons/hi';

interface ClassItem {
  id: number;
  name: string;
  name_bn: string | null;
  numeric_level: number | null;
  description: string | null;
  is_active: number;
  section_count: number;
  subject_count: number;
  student_count: number;
}

interface ClassForm {
  name: string;
  name_bn: string;
  numeric_level: string;
  description: string;
  is_active: boolean;
}

export default function ClassesPage() {
  const { t, isBn } = useLang();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 12 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ClassItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<ClassItem | null>(null);

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ClassForm>();

  const fetchClasses = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/classes', {
        params: { page, limit: 12, search: search || undefined },
      });
      setClasses(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error(t('Failed to load classes', 'শ্রেণী লোড করা যায়নি'));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchClasses(); }, [fetchClasses]);

  const openCreate = () => {
    setEditItem(null);
    reset({ name: '', name_bn: '', numeric_level: '', description: '', is_active: true });
    setModalOpen(true);
  };

  const openEdit = (cls: ClassItem) => {
    setEditItem(cls);
    reset({
      name: cls.name,
      name_bn: cls.name_bn || '',
      numeric_level: cls.numeric_level?.toString() || '',
      description: cls.description || '',
      is_active: cls.is_active === 1,
    });
    setModalOpen(true);
  };

  const onSubmit = async (form: ClassForm) => {
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        name_bn: form.name_bn || null,
        numeric_level: form.numeric_level ? parseInt(form.numeric_level) : null,
        description: form.description || null,
        is_active: form.is_active ? 1 : 0,
      };

      if (editItem) {
        await api.put(`/classes/${editItem.id}`, payload);
        toast.success(t('Class updated!', 'শ্রেণী আপডেট হয়েছে!'));
      } else {
        await api.post('/classes', payload);
        toast.success(t('Class created!', 'শ্রেণী তৈরি হয়েছে!'));
      }
      setModalOpen(false);
      fetchClasses();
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
      await api.delete(`/classes/${deleteItem.id}`);
      toast.success(t('Class deleted!', 'শ্রেণী মুছে গেছে!'));
      setDeleteItem(null);
      fetchClasses();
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
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Classes', 'শ্রেণী')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('Manage school classes', 'স্কুলের শ্রেণী পরিচালনা করুন')}
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <HiOutlinePlus className="w-5 h-5" />
          {t('Add Class', 'শ্রেণী যোগ করুন')}
        </button>
      </div>

      {/* Search */}
      <div className="relative w-full sm:w-80">
        <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder={t('Search classes...', 'শ্রেণী খুঁজুন...')}
          className="input pl-10"
        />
      </div>

      {/* Cards grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card h-36 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : classes.length === 0 ? (
        <div className="card text-center py-16 text-slate-400">
          <HiOutlineViewGrid className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="font-medium">{t('No classes found', 'কোনো শ্রেণী পাওয়া যায়নি')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {classes.map((cls) => (
            <div key={cls.id} className="card hover:shadow-md transition-shadow group">
              {/* Top */}
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center text-primary-700 font-bold text-lg">
                  {cls.numeric_level || cls.name.charAt(cls.name.length - 1)}
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => openEdit(cls)}
                    className="p-1.5 hover:bg-primary-50 rounded-lg text-primary-600 transition-colors"
                  >
                    <HiOutlinePencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteItem(cls)}
                    className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition-colors"
                  >
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="font-bold text-slate-900">{isBn ? (cls.name_bn || cls.name) : cls.name}</h3>
              {cls.name_bn && !isBn && <p className="text-xs text-slate-400 mb-3">{cls.name_bn}</p>}

              <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-base font-bold text-slate-800">{cls.section_count}</p>
                  <p className="text-xs text-slate-400">{t('Sections', 'বিভাগ')}</p>
                </div>
                <div>
                  <p className="text-base font-bold text-slate-800">{cls.subject_count}</p>
                  <p className="text-xs text-slate-400">{t('Subjects', 'বিষয়')}</p>
                </div>
                <div>
                  <p className="text-base font-bold text-slate-800">{cls.student_count}</p>
                  <p className="text-xs text-slate-400">{t('Students', 'শিক্ষার্থী')}</p>
                </div>
              </div>

              {cls.is_active === 0 && (
                <span className="mt-2 badge bg-red-100 text-red-600 text-xs">
                  {t('Inactive', 'নিষ্ক্রিয়')}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        pages={pagination.pages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={setPage}
      />

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editItem ? t('Edit Class', 'শ্রেণী সম্পাদনা') : t('Add New Class', 'নতুন শ্রেণী যোগ করুন')}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Class Name (English) *', 'শ্রেণীর নাম (ইংরেজি) *')}</label>
              <input
                {...register('name', { required: t('Required', 'প্রয়োজন') })}
                placeholder="e.g. Class 6"
                className={`input ${errors.name ? 'input-error' : ''}`}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label">{t('Class Name (Bangla)', 'শ্রেণীর নাম (বাংলা)')}</label>
              <input
                {...register('name_bn')}
                placeholder="যেমন: শ্রেণী ৬"
                className="input font-bn"
              />
            </div>
          </div>

          <div>
            <label className="label">{t('Numeric Level', 'সংখ্যাসূচক স্তর')}</label>
            <input
              {...register('numeric_level', {
                min: { value: 1, message: t('Min 1', 'কমপক্ষে ১') },
                max: { value: 20, message: t('Max 20', 'সর্বোচ্চ ২০') },
              })}
              type="number"
              placeholder="e.g. 6"
              className="input"
            />
            <p className="text-xs text-slate-400 mt-1">{t('Used for sorting (1-20)', 'সাজানোর জন্য ব্যবহৃত (১-২০)')}</p>
          </div>

          <div>
            <label className="label">{t('Description', 'বিবরণ')}</label>
            <textarea
              {...register('description')}
              rows={2}
              placeholder={t('Optional description...', 'ঐচ্ছিক বিবরণ...')}
              className="input resize-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" {...register('is_active')} id="is_active" className="w-4 h-4 accent-primary-600" />
            <label htmlFor="is_active" className="text-sm text-slate-600">
              {t('Active', 'সক্রিয়')}
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">
              {t('Cancel', 'বাতিল')}
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : editItem ? t('Update', 'আপডেট করুন') : t('Create', 'তৈরি করুন')}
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
        title={t('Delete Class', 'শ্রেণী মুছুন')}
        message={t(
          `Are you sure you want to delete "${deleteItem?.name}"? This cannot be undone.`,
          `আপনি কি "${deleteItem?.name_bn || deleteItem?.name}" মুছে ফেলতে চান? এটি পূর্বাবস্থায় ফেরানো যাবে না।`
        )}
        confirmLabel={t('Delete', 'মুছুন')}
        cancelLabel={t('Cancel', 'বাতিল')}
      />
    </div>
  );
}

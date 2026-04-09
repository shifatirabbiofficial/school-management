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
  HiOutlineSearch, HiOutlineCollection, HiOutlineFilter,
} from 'react-icons/hi';

interface Section {
  id: number;
  class_id: number;
  name: string;
  name_bn: string | null;
  capacity: number;
  room_number: string | null;
  is_active: number;
  class_name: string;
  class_name_bn: string | null;
  student_count: number;
}

interface ClassOption { id: number; name: string; name_bn: string | null; }

interface SectionForm {
  class_id: string;
  name: string;
  name_bn: string;
  capacity: string;
  room_number: string;
  is_active: boolean;
}

export default function SectionsPage() {
  const { t, isBn } = useLang();
  const [sections, setSections] = useState<Section[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 15 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Section | null>(null);
  const [deleteItem, setDeleteItem] = useState<Section | null>(null);

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<SectionForm>();

  // Fetch class list for dropdown
  useEffect(() => {
    api.get('/classes/list').then(({ data }) => setClasses(data.data)).catch(console.error);
  }, []);

  const fetchSections = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/sections', {
        params: { page, limit: 15, class_id: filterClass || undefined },
      });
      setSections(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error(t('Failed to load sections', 'বিভাগ লোড করা যায়নি'));
    } finally {
      setLoading(false);
    }
  }, [page, filterClass]);

  useEffect(() => { fetchSections(); }, [fetchSections]);

  const openCreate = () => {
    setEditItem(null);
    reset({ class_id: '', name: '', name_bn: '', capacity: '40', room_number: '', is_active: true });
    setModalOpen(true);
  };

  const openEdit = (sec: Section) => {
    setEditItem(sec);
    reset({
      class_id: sec.class_id.toString(),
      name: sec.name,
      name_bn: sec.name_bn || '',
      capacity: sec.capacity.toString(),
      room_number: sec.room_number || '',
      is_active: sec.is_active === 1,
    });
    setModalOpen(true);
  };

  const onSubmit = async (form: SectionForm) => {
    setSaving(true);
    try {
      const payload = {
        class_id: parseInt(form.class_id),
        name: form.name,
        name_bn: form.name_bn || null,
        capacity: parseInt(form.capacity) || 40,
        room_number: form.room_number || null,
        is_active: form.is_active ? 1 : 0,
      };

      if (editItem) {
        await api.put(`/sections/${editItem.id}`, payload);
        toast.success(t('Section updated!', 'বিভাগ আপডেট হয়েছে!'));
      } else {
        await api.post('/sections', payload);
        toast.success(t('Section created!', 'বিভাগ তৈরি হয়েছে!'));
      }
      setModalOpen(false);
      fetchSections();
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
      await api.delete(`/sections/${deleteItem.id}`);
      toast.success(t('Section deleted!', 'বিভাগ মুছে গেছে!'));
      setDeleteItem(null);
      fetchSections();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('Delete failed', 'মুছতে ব্যর্থ'));
    } finally {
      setDeleting(false);
    }
  };

  const filteredSections = search
    ? sections.filter(s =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.class_name.toLowerCase().includes(search.toLowerCase()))
    : sections;

  const usedPct = (sec: Section) => Math.round((sec.student_count / sec.capacity) * 100);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Sections', 'বিভাগসমূহ')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('Manage class sections', 'শ্রেণীর বিভাগ পরিচালনা করুন')}
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <HiOutlinePlus className="w-5 h-5" />
          {t('Add Section', 'বিভাগ যোগ করুন')}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Search sections...', 'বিভাগ খুঁজুন...')}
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
              <option key={c.id} value={c.id}>
                {isBn ? (c.name_bn || c.name) : c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="card space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 bg-slate-100 animate-pulse rounded-xl" />
          ))}
        </div>
      ) : filteredSections.length === 0 ? (
        <div className="card text-center py-16 text-slate-400">
          <HiOutlineCollection className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="font-medium">{t('No sections found', 'কোনো বিভাগ পাওয়া যায়নি')}</p>
        </div>
      ) : (
        <div className="card p-0">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('Section', 'বিভাগ')}</th>
                  <th>{t('Class', 'শ্রেণী')}</th>
                  <th>{t('Capacity', 'ধারণক্ষমতা')}</th>
                  <th>{t('Occupancy', 'দখল')}</th>
                  <th>{t('Room', 'কক্ষ')}</th>
                  <th>{t('Status', 'স্ট্যাটাস')}</th>
                  <th>{t('Actions', 'কার্যক্রম')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredSections.map((sec) => {
                  const pct = usedPct(sec);
                  return (
                    <tr key={sec.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center text-primary-700 font-bold text-sm">
                            {sec.name}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">{sec.name}</p>
                            {sec.name_bn && <p className="text-xs text-slate-400 font-bn">{sec.name_bn}</p>}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-blue-50 text-blue-700">
                          {isBn ? (sec.class_name_bn || sec.class_name) : sec.class_name}
                        </span>
                      </td>
                      <td>{sec.capacity}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-100 rounded-full h-1.5 w-20">
                            <div
                              className={`h-1.5 rounded-full ${pct > 90 ? 'bg-red-400' : pct > 70 ? 'bg-amber-400' : 'bg-green-400'}`}
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-500">{sec.student_count}/{sec.capacity}</span>
                        </div>
                      </td>
                      <td className="text-slate-500">{sec.room_number || '—'}</td>
                      <td>
                        <span className={`badge ${sec.is_active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                          {sec.is_active ? t('Active', 'সক্রিয়') : t('Inactive', 'নিষ্ক্রিয়')}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-1">
                          <button
                            onClick={() => openEdit(sec)}
                            className="p-1.5 hover:bg-primary-50 rounded-lg text-primary-600 transition-colors"
                          >
                            <HiOutlinePencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteItem(sec)}
                            className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition-colors"
                          >
                            <HiOutlineTrash className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editItem ? t('Edit Section', 'বিভাগ সম্পাদনা') : t('Add New Section', 'নতুন বিভাগ যোগ করুন')}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">{t('Class *', 'শ্রেণী *')}</label>
            <select
              {...register('class_id', { required: t('Class is required', 'শ্রেণী প্রয়োজন') })}
              className={`input ${errors.class_id ? 'input-error' : ''}`}
              disabled={!!editItem}
            >
              <option value="">{t('Select Class', 'শ্রেণী নির্বাচন করুন')}</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>
                  {isBn ? (c.name_bn || c.name) : c.name}
                </option>
              ))}
            </select>
            {errors.class_id && <p className="text-red-500 text-xs mt-1">{errors.class_id.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Section Name (EN) *', 'বিভাগের নাম (ইং) *')}</label>
              <input
                {...register('name', { required: t('Required', 'প্রয়োজন') })}
                placeholder="e.g. A"
                className={`input ${errors.name ? 'input-error' : ''}`}
              />
            </div>
            <div>
              <label className="label">{t('Section Name (BN)', 'বিভাগের নাম (বাংলা)')}</label>
              <input
                {...register('name_bn')}
                placeholder="যেমন: এ"
                className="input font-bn"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Capacity', 'ধারণক্ষমতা')}</label>
              <input
                {...register('capacity', { min: { value: 1, message: 'Min 1' } })}
                type="number"
                defaultValue={40}
                className="input"
              />
            </div>
            <div>
              <label className="label">{t('Room Number', 'কক্ষ নম্বর')}</label>
              <input
                {...register('room_number')}
                placeholder="e.g. 101"
                className="input"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" {...register('is_active')} id="sec_active" className="w-4 h-4 accent-primary-600" />
            <label htmlFor="sec_active" className="text-sm text-slate-600">{t('Active', 'সক্রিয়')}</label>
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

      {/* Confirm Delete */}
      <ConfirmDialog
        isOpen={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={t('Delete Section', 'বিভাগ মুছুন')}
        message={t(
          `Delete section "${deleteItem?.name}" from ${deleteItem?.class_name}?`,
          `"${deleteItem?.class_name_bn || deleteItem?.class_name}" থেকে "${deleteItem?.name_bn || deleteItem?.name}" বিভাগটি মুছবেন?`
        )}
        confirmLabel={t('Delete', 'মুছুন')}
        cancelLabel={t('Cancel', 'বাতিল')}
      />
    </div>
  );
}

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

const TYPE_COLORS: Record<string,string> = {
  public:  'bg-red-100 text-red-700',
  school:  'bg-blue-100 text-blue-700',
  exam:    'bg-violet-100 text-violet-700',
  event:   'bg-green-100 text-green-700',
};

export default function CalendarPage() {
  const { t, isBn } = useLang();
  const [holidays, setHolidays] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [year, setYear]         = useState(new Date().getFullYear());
  const [filterType, setFilterType] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<any>(null);
  const { register, handleSubmit, reset } = useForm<any>();

  const fetchHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/holidays', { params: { academic_year: year, type: filterType||undefined } });
      setHolidays(data.data || []);
    } catch { toast.error(t('Failed to load', 'লোড ব্যর্থ')); }
    finally { setLoading(false); }
  }, [year, filterType]);

  useEffect(() => { fetchHolidays(); }, [fetchHolidays]);

  const onSubmit = async (form: any) => {
    setSaving(true);
    try {
      await api.post('/holidays', { ...form, academic_year: year });
      toast.success(t('Holiday added!', 'ছুটি যোগ হয়েছে!'));
      setModalOpen(false); reset(); fetchHolidays();
    } catch (err: any) { toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ')); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await api.delete(`/holidays/${deleteItem.id}`);
      toast.success(t('Deleted!', 'মুছে গেছে!')); setDeleteItem(null); fetchHolidays();
    } catch { toast.error(t('Failed', 'ব্যর্থ')); }
    finally { setDeleting(false); }
  };

  const grouped: Record<string,any[]> = {};
  holidays.forEach(h => {
    const month = h.start_date.slice(0, 7);
    if (!grouped[month]) grouped[month] = [];
    grouped[month].push(h);
  });

  const today = new Date().toISOString().split('T')[0];
  const upcoming = holidays.filter(h => h.start_date >= today).slice(0, 5);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Academic Calendar', 'একাডেমিক ক্যালেন্ডার')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('Manage holidays and school events', 'ছুটি ও স্কুলের ইভেন্ট পরিচালনা করুন')}</p>
        </div>
        <button onClick={() => { reset({ type: 'school', academic_year: year }); setModalOpen(true); }} className="btn-primary">
          <HiOutlinePlus className="w-5 h-5"/>{t('Add Holiday', 'ছুটি যোগ করুন')}
        </button>
      </div>

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">{t('Upcoming Holidays', 'আসন্ন ছুটি')}</h3>
          <div className="flex flex-wrap gap-2">
            {upcoming.map(h => (
              <div key={h.id} className={clsx('px-3 py-2 rounded-xl text-xs font-semibold', TYPE_COLORS[h.type]||'bg-slate-100 text-slate-600')}>
                <p>{isBn ? (h.title_bn||h.title) : h.title}</p>
                <p className="opacity-70 mt-0.5">{h.start_date}{h.end_date&&h.end_date!==h.start_date?` → ${h.end_date}`:''}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <select value={year} onChange={e=>setYear(parseInt(e.target.value))} className="input w-32">
          {[2024,2025,2026].map(y=><option key={y} value={y}>{y}</option>)}
        </select>
        <div className="flex gap-1">
          {['','public','school','exam','event'].map(type=>(
            <button key={type} onClick={()=>setFilterType(type)}
              className={clsx('btn btn-sm',filterType===type?'btn-primary':'btn-secondary')}>
              {type||t('All','সব')}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar by month */}
      {loading ? (
        <div className="space-y-3">{Array.from({length:4}).map((_,i)=><div key={i} className="h-20 bg-slate-100 animate-pulse rounded-xl"/>)}</div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="card text-center py-12 text-slate-400">
          <HiOutlineCalendar className="w-12 h-12 mx-auto mb-3 opacity-30"/>
          <p>{t('No holidays for this period', 'এই সময়ের জন্য কোনো ছুটি নেই')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).sort().map(([month, items]) => (
            <div key={month} className="card">
              <h3 className="font-bold text-slate-800 mb-3 text-sm uppercase tracking-wide">
                {new Date(month + '-01').toLocaleDateString(isBn?'bn-BD':'en-US', { year:'numeric', month:'long' })}
              </h3>
              <div className="space-y-2">
                {items.map(h => (
                  <div key={h.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl group">
                    <div className={clsx('w-2 h-2 rounded-full shrink-0', {public:'bg-red-400',school:'bg-blue-400',exam:'bg-violet-400',event:'bg-green-400'}[h.type]||'bg-slate-400')}/>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 text-sm">{isBn?(h.title_bn||h.title):h.title}</p>
                      {h.title_bn&&!isBn&&<p className="text-xs text-slate-400 font-bn">{h.title_bn}</p>}
                      <p className="text-xs text-slate-400 mt-0.5">
                        {h.start_date}{h.end_date&&h.end_date!==h.start_date?` – ${h.end_date}`:''}
                      </p>
                    </div>
                    <span className={clsx('badge text-xs capitalize',TYPE_COLORS[h.type]||'bg-slate-100 text-slate-600')}>{h.type}</span>
                    <button onClick={()=>setDeleteItem(h)} className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition-all">
                      <HiOutlineTrash className="w-4 h-4"/>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      <Modal isOpen={modalOpen} onClose={()=>setModalOpen(false)} title={t('Add Holiday / Event', 'ছুটি / ইভেন্ট যোগ করুন')}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Title (EN) *', 'শিরোনাম (ইং) *')}</label>
              <input {...register('title', { required: true })} className="input" placeholder="Eid ul-Fitr"/>
            </div>
            <div>
              <label className="label">{t('Title (BN)', 'শিরোনাম (বাংলা)')}</label>
              <input {...register('title_bn')} className="input font-bn" placeholder="ঈদুল ফিতর"/>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Start Date *', 'শুরুর তারিখ *')}</label>
              <input {...register('start_date', { required: true })} type="date" className="input"/>
            </div>
            <div>
              <label className="label">{t('End Date', 'শেষ তারিখ')}</label>
              <input {...register('end_date')} type="date" className="input"/>
            </div>
          </div>
          <div>
            <label className="label">{t('Type', 'ধরন')}</label>
            <select {...register('type')} className="input">
              <option value="public">{t('Public Holiday', 'সরকারি ছুটি')}</option>
              <option value="school">{t('School Holiday', 'বিদ্যালয় ছুটি')}</option>
              <option value="exam">{t('Exam Period', 'পরীক্ষার সময়কাল')}</option>
              <option value="event">{t('School Event', 'বিদ্যালয় অনুষ্ঠান')}</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={()=>setModalOpen(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:t('Add','যোগ করুন')}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteItem} onClose={()=>setDeleteItem(null)} onConfirm={handleDelete}
        loading={deleting} title={t('Delete Holiday','ছুটি মুছুন')}
        message={t(`Delete "${deleteItem?.title}"?`,`"${deleteItem?.title_bn||deleteItem?.title}" মুছবেন?`)}
        confirmLabel={t('Delete','মুছুন')} cancelLabel={t('Cancel','বাতিল')}/>
    </div>
  );
}

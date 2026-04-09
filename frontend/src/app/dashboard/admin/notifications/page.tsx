'use client';
import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import Modal from '@/components/ui/Modal';
import { HiOutlineBell, HiOutlineCheck, HiOutlinePlus, HiOutlineTrash, HiOutlineCheckCircle, HiOutlineInformationCircle, HiOutlineExclamationCircle } from 'react-icons/hi';
import clsx from 'clsx';

const TYPE_STYLES: Record<string, string> = {
  info:    'border-l-blue-400 bg-blue-50',
  success: 'border-l-green-400 bg-green-50',
  warning: 'border-l-amber-400 bg-amber-50',
  error:   'border-l-red-400 bg-red-50',
};
const TYPE_ICONS: Record<string, React.ReactNode> = {
  info:    <HiOutlineInformationCircle className="w-5 h-5 text-blue-500"/>,
  success: <HiOutlineCheckCircle className="w-5 h-5 text-green-500"/>,
  warning: <HiOutlineExclamationCircle className="w-5 h-5 text-amber-500"/>,
  error:   <HiOutlineExclamationCircle className="w-5 h-5 text-red-500"/>,
};

export default function NotificationsPage() {
  const { t } = useLang();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const { register, handleSubmit, reset } = useForm();

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.data.notifications || []);
      setUnread(data.data.unread || 0);
    } catch { toast.error(t('Failed to load', 'লোড ব্যর্থ')); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  const markRead = async (id: number) => {
    await api.put(`/notifications/${id}/read`);
    fetchNotifications();
  };

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    toast.success(t('All marked as read', 'সব পড়া হয়েছে'));
    fetchNotifications();
  };

  const deleteNotif = async (id: number) => {
    await api.delete(`/notifications/${id}`);
    toast.success(t('Deleted', 'মুছে গেছে'));
    fetchNotifications();
  };

  const sendNotification = async (form: any) => {
    setSaving(true);
    try {
      await api.post('/notifications', form);
      toast.success(t('Notification sent!', 'নোটিফিকেশন পাঠানো হয়েছে!'));
      setModalOpen(false); reset(); fetchNotifications();
    } catch (err: any) { toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ')); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <div className="relative">
            <HiOutlineBell className="w-7 h-7 text-slate-700"/>
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{t('Notifications', 'নোটিফিকেশন')}</h1>
            <p className="text-slate-500 text-sm">{unread} {t('unread', 'অপঠিত')}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {unread > 0 && (
            <button onClick={markAllRead} className="btn-secondary">
              <HiOutlineCheck className="w-4 h-4"/>{t('Mark All Read', 'সব পড়া হয়েছে')}
            </button>
          )}
          <button onClick={() => { reset({ type: 'info' }); setModalOpen(true); }} className="btn-primary">
            <HiOutlinePlus className="w-5 h-5"/>{t('Send Notification', 'নোটিফিকেশন পাঠান')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-16 bg-slate-100 animate-pulse rounded-xl"/>)}
        </div>
      ) : notifications.length === 0 ? (
        <div className="card text-center py-16 text-slate-400">
          <HiOutlineBell className="w-12 h-12 mx-auto mb-3 opacity-30"/>
          <p className="font-medium">{t('No notifications', 'কোনো নোটিফিকেশন নেই')}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => (
            <div key={n.id}
              className={clsx('flex items-start gap-3 p-4 rounded-xl border-l-4 transition-all', TYPE_STYLES[n.type] || TYPE_STYLES.info, !n.is_read && 'ring-1 ring-primary-100')}>
              <div className="shrink-0 mt-0.5">{TYPE_ICONS[n.type] || TYPE_ICONS.info}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={clsx('font-semibold text-slate-900 text-sm', !n.is_read && 'font-bold')}>{n.title}</p>
                  <span className="text-xs text-slate-400 shrink-0">
                    {new Date(n.created_at).toLocaleDateString('en-BD', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
                <p className="text-slate-600 text-sm mt-0.5">{n.message}</p>
                {n.user_id === null && (
                  <span className="badge bg-primary-50 text-primary-600 text-xs mt-1">{t('Broadcast', 'সবার জন্য')}</span>
                )}
              </div>
              <div className="flex gap-1 shrink-0">
                {!n.is_read && (
                  <button onClick={() => markRead(n.id)} title={t('Mark as read', 'পড়া হয়েছে')}
                    className="p-1.5 hover:bg-green-100 rounded-lg text-green-600">
                    <HiOutlineCheck className="w-4 h-4"/>
                  </button>
                )}
                <button onClick={() => deleteNotif(n.id)} title={t('Delete', 'মুছুন')}
                  className="p-1.5 hover:bg-red-100 rounded-lg text-red-500">
                  <HiOutlineTrash className="w-4 h-4"/>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Send Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={t('Send Notification', 'নোটিফিকেশন পাঠান')}>
        <form onSubmit={handleSubmit(sendNotification)} className="space-y-4">
          <div>
            <label className="label">{t('Title *', 'শিরোনাম *')}</label>
            <input {...register('title', { required: true })} className="input" placeholder={t('Notification title', 'নোটিফিকেশনের শিরোনাম')}/>
          </div>
          <div>
            <label className="label">{t('Message *', 'বার্তা *')}</label>
            <textarea {...register('message', { required: true })} rows={3} className="input resize-none" placeholder={t('Write message...', 'বার্তা লিখুন...')}/>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Type', 'ধরন')}</label>
              <select {...register('type')} className="input">
                <option value="info">ℹ️ Info</option>
                <option value="success">✅ Success</option>
                <option value="warning">⚠️ Warning</option>
                <option value="error">❌ Error</option>
              </select>
            </div>
            <div>
              <label className="label">{t('Target', 'লক্ষ্য')}</label>
              <select {...register('user_id')} className="input">
                <option value="">{t('All Users (Broadcast)', 'সব ব্যবহারকারী')}</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">{t('Cancel', 'বাতিল')}</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : t('Send', 'পাঠান')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

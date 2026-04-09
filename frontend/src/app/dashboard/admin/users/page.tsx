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
  HiOutlineSearch, HiOutlineFilter, HiOutlineUsers,
  HiOutlineLockClosed, HiOutlineCheck, HiOutlineX,
} from 'react-icons/hi';
import clsx from 'clsx';

const ROLE_COLORS: Record<string, string> = {
  admin:   'bg-violet-100 text-violet-700',
  teacher: 'bg-blue-100 text-blue-700',
  student: 'bg-green-100 text-green-700',
  parent:  'bg-orange-100 text-orange-700',
  staff:   'bg-slate-100 text-slate-600',
};

export default function UsersPage() {
  const { t } = useLang();
  const [users, setUsers]           = useState<any[]>([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [page, setPage]             = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 15 });
  const [pwModal, setPwModal]       = useState(false);
  const [pwUser, setPwUser]         = useState<any>(null);
  const [savingPw, setSavingPw]     = useState(false);
  const [toggleUser, setToggleUser] = useState<any>(null);
  const [toggling, setToggling]     = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<{
    new_password: string; confirm: string;
  }>();

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users', {
        params: { page, limit: 15, search: search || undefined, role: filterRole || undefined },
      });
      setUsers(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error(t('Failed to load users', 'ব্যবহারকারী লোড ব্যর্থ'));
    } finally { setLoading(false); }
  }, [page, search, filterRole]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const openResetPw = (u: any) => { setPwUser(u); reset({}); setPwModal(true); };

  const handleResetPw = async (form: any) => {
    if (form.new_password !== form.confirm) {
      toast.error(t('Passwords do not match', 'পাসওয়ার্ড মিলছে না'));
      return;
    }
    setSavingPw(true);
    try {
      await api.put(`/users/${pwUser.id}/reset-password`, { new_password: form.new_password });
      toast.success(t('Password reset successfully!', 'পাসওয়ার্ড রিসেট হয়েছে!'));
      setPwModal(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ'));
    } finally { setSavingPw(false); }
  };

  const handleToggle = async () => {
    if (!toggleUser) return;
    setToggling(true);
    try {
      const { data } = await api.put(`/users/${toggleUser.id}/toggle-active`);
      toast.success(data.message);
      setToggleUser(null);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ'));
    } finally { setToggling(false); }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t('User Management', 'ব্যবহারকারী ব্যবস্থাপনা')}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('Manage all system users, reset passwords, toggle access', 'সব ব্যবহারকারী পরিচালনা করুন')}
          </p>
        </div>
        <span className="badge bg-slate-100 text-slate-600 text-sm px-3 py-1.5">
          {pagination.total} {t('total users', 'মোট ব্যবহারকারী')}
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"/>
          <input
            type="text" value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder={t('Search name or email...', 'নাম বা ইমেইল খুঁজুন...')}
            className="input pl-10 w-72"
          />
        </div>
        <div className="relative">
          <HiOutlineFilter className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"/>
          <select
            value={filterRole}
            onChange={e => { setFilterRole(e.target.value); setPage(1); }}
            className="input pl-10 w-44 appearance-none"
          >
            <option value="">{t('All Roles', 'সব ভূমিকা')}</option>
            {['admin', 'teacher', 'student', 'parent', 'staff'].map(r => (
              <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Role summary badges */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(ROLE_COLORS).map(([role, color]) => {
          const count = users.filter(u => u.role === role).length;
          if (!count && filterRole && filterRole !== role) return null;
          return (
            <button key={role} onClick={() => { setFilterRole(filterRole === role ? '' : role); setPage(1); }}
              className={clsx('badge text-xs px-3 py-1 cursor-pointer transition-all capitalize',
                filterRole === role ? color + ' ring-2 ring-offset-1 ring-primary-400' : 'bg-slate-100 text-slate-500 hover:bg-slate-200')}>
              {role}
            </button>
          );
        })}
      </div>

      {/* Users Table */}
      <div className="card p-0">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>{t('User', 'ব্যবহারকারী')}</th>
                <th>{t('Email', 'ইমেইল')}</th>
                <th>{t('Role', 'ভূমিকা')}</th>
                <th>{t('Phone', 'ফোন')}</th>
                <th>{t('Status', 'স্ট্যাটাস')}</th>
                <th>{t('Joined', 'যোগদান')}</th>
                <th>{t('Actions', 'কার্যক্রম')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7}>
                      <div className="h-10 bg-slate-100 animate-pulse rounded-xl"/>
                    </td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-14 text-slate-400">
                    <HiOutlineUsers className="w-10 h-10 mx-auto mb-3 opacity-30"/>
                    {t('No users found', 'কোনো ব্যবহারকারী পাওয়া যায়নি')}
                  </td>
                </tr>
              ) : users.map(u => (
                <tr key={u.id}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className={clsx('w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0',
                        ROLE_COLORS[u.role]?.replace('text-', 'text-').split(' ')[0] || 'bg-primary-100',
                        'text-primary-700')}>
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">{u.name}</p>
                        {u.name_bn && <p className="text-xs text-slate-400 font-bn">{u.name_bn}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="text-slate-500 text-sm">{u.email}</td>
                  <td>
                    <span className={clsx('badge text-xs capitalize', ROLE_COLORS[u.role] || 'bg-slate-100 text-slate-600')}>
                      {u.role}
                    </span>
                  </td>
                  <td className="text-slate-500 text-sm">{u.phone || '—'}</td>
                  <td>
                    <span className={clsx('badge text-xs flex w-fit items-center gap-1',
                      u.is_active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600')}>
                      {u.is_active
                        ? <><HiOutlineCheck className="w-3 h-3"/>{t('Active', 'সক্রিয়')}</>
                        : <><HiOutlineX className="w-3 h-3"/>{t('Inactive', 'নিষ্ক্রিয়')}</>}
                    </span>
                  </td>
                  <td className="text-xs text-slate-400">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <button onClick={() => openResetPw(u)}
                        title={t('Reset Password', 'পাসওয়ার্ড রিসেট')}
                        className="p-1.5 hover:bg-amber-50 rounded-lg text-amber-600 transition-colors">
                        <HiOutlineLockClosed className="w-4 h-4"/>
                      </button>
                      <button onClick={() => setToggleUser(u)}
                        title={u.is_active ? t('Deactivate', 'নিষ্ক্রিয় করুন') : t('Activate', 'সক্রিয় করুন')}
                        className={clsx('p-1.5 rounded-lg transition-colors',
                          u.is_active
                            ? 'hover:bg-red-50 text-red-500'
                            : 'hover:bg-green-50 text-green-600')}>
                        {u.is_active
                          ? <HiOutlineX className="w-4 h-4"/>
                          : <HiOutlineCheck className="w-4 h-4"/>}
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

      {/* Reset Password Modal */}
      <Modal isOpen={pwModal} onClose={() => setPwModal(false)} size="sm"
        title={t('Reset Password', 'পাসওয়ার্ড রিসেট করুন')}>
        <div className="mb-4 p-3 bg-slate-50 rounded-xl">
          <p className="font-semibold text-slate-800 text-sm">{pwUser?.name}</p>
          <p className="text-slate-500 text-xs">{pwUser?.email}</p>
          <span className={clsx('badge text-xs mt-1 capitalize', ROLE_COLORS[pwUser?.role] || 'bg-slate-100 text-slate-600')}>
            {pwUser?.role}
          </span>
        </div>
        <form onSubmit={handleSubmit(handleResetPw)} className="space-y-4">
          <div>
            <label className="label">{t('New Password *', 'নতুন পাসওয়ার্ড *')}</label>
            <input
              {...register('new_password', {
                required: t('Required', 'প্রয়োজন'),
                minLength: { value: 4, message: t('Min 4 characters', 'কমপক্ষে ৪ অক্ষর') },
              })}
              type="password"
              className={`input ${errors.new_password ? 'input-error' : ''}`}
              placeholder="••••••••"
            />
            {errors.new_password && (
              <p className="text-red-500 text-xs mt-1">{errors.new_password.message}</p>
            )}
          </div>
          <div>
            <label className="label">{t('Confirm Password *', 'পাসওয়ার্ড নিশ্চিত করুন *')}</label>
            <input
              {...register('confirm', { required: t('Required', 'প্রয়োজন') })}
              type="password"
              className="input"
              placeholder="••••••••"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setPwModal(false)} className="btn-secondary flex-1">
              {t('Cancel', 'বাতিল')}
            </button>
            <button type="submit" disabled={savingPw} className="btn-primary flex-1">
              {savingPw
                ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
                : <><HiOutlineLockClosed className="w-4 h-4"/>{t('Reset Password', 'রিসেট করুন')}</>}
            </button>
          </div>
        </form>
      </Modal>

      {/* Toggle Active Confirm */}
      <ConfirmDialog
        isOpen={!!toggleUser}
        onClose={() => setToggleUser(null)}
        onConfirm={handleToggle}
        loading={toggling}
        variant={toggleUser?.is_active ? 'danger' : 'info'}
        title={toggleUser?.is_active
          ? t('Deactivate User', 'ব্যবহারকারী নিষ্ক্রিয় করুন')
          : t('Activate User', 'ব্যবহারকারী সক্রিয় করুন')}
        message={toggleUser?.is_active
          ? t(`Deactivate "${toggleUser?.name}"? They will not be able to login.`,
              `"${toggleUser?.name}" নিষ্ক্রিয় করবেন? তারা লগইন করতে পারবেন না।`)
          : t(`Activate "${toggleUser?.name}"? They will be able to login again.`,
              `"${toggleUser?.name}" সক্রিয় করবেন? তারা আবার লগইন করতে পারবেন।`)}
        confirmLabel={toggleUser?.is_active ? t('Deactivate', 'নিষ্ক্রিয় করুন') : t('Activate', 'সক্রিয় করুন')}
        cancelLabel={t('Cancel', 'বাতিল')}
      />
    </div>
  );
}

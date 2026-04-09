'use client';
import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import {
  HiOutlinePlus, HiOutlineCurrencyBangladeshi, HiOutlineDocumentText,
  HiOutlineCheck, HiOutlineClock, HiOutlineExclamation, HiOutlineSearch,
  HiOutlineFilter, HiOutlineCash,
} from 'react-icons/hi';

interface Invoice {
  id: number; invoice_no: string; student_id: number;
  amount: number; discount: number; fine: number; net_amount: number;
  due_date: string; month_year: string | null; status: string;
  student_name: string; student_name_bn: string | null;
  class_name: string; fee_name: string; paid_amount: number;
}
interface Summary { total_invoiced: number; total_collected: number; total_pending: number; total_overdue: number; }
interface Category { id: number; name: string; name_bn: string | null; }
interface Structure { id: number; category_id: number; amount: number; class_id: number | null; frequency: string; academic_year: number; category_name: string; class_name: string | null; }
interface ClassOpt { id: number; name: string; name_bn: string | null; }

const STATUS_STYLES: Record<string, string> = {
  paid: 'bg-green-50 text-green-700', pending: 'bg-amber-50 text-amber-700',
  partial: 'bg-blue-50 text-blue-700', overdue: 'bg-red-50 text-red-600', waived: 'bg-slate-100 text-slate-500',
};
const PAYMENT_METHODS = ['cash','bank','bkash','nagad','rocket','cheque','online'];

export default function FeesPage() {
  const { t, isBn } = useLang();
  const [tab, setTab] = useState<'invoices'|'structures'|'categories'>('invoices');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [structures, setStructures] = useState<Structure[]>([]);
  const [classes, setClasses] = useState<ClassOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 15 });
  const [filterStatus, setFilterStatus] = useState('');
  const [invoiceModal, setInvoiceModal] = useState(false);
  const [payModal, setPayModal] = useState(false);
  const [catModal, setCatModal] = useState(false);
  const [structModal, setStructModal] = useState(false);
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [students, setStudents] = useState<any[]>([]);

  const invForm = useForm();
  const payForm = useForm();
  const catForm = useForm();
  const structForm = useForm();

  useEffect(() => {
    api.get('/classes/list').then(({ data }) => setClasses(data.data)).catch(console.error);
    api.get('/fees/categories').then(({ data }) => setCategories(data.data)).catch(console.error);
    api.get('/students', { params: { limit: 200 } }).then(({ data }) => setStudents(data.data)).catch(console.error);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, sumRes, strRes] = await Promise.all([
        api.get('/fees/invoices', { params: { page, limit: 15, status: filterStatus || undefined } }),
        api.get('/fees/summary'),
        api.get('/fees/structures'),
      ]);
      setInvoices(invRes.data.data); setPagination(invRes.data.pagination);
      setSummary(sumRes.data.data); setStructures(strRes.data.data);
    } catch { toast.error(t('Failed to load fee data', 'ফি ডেটা লোড ব্যর্থ')); }
    finally { setLoading(false); }
  }, [page, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const createInvoice = async (form: any) => {
    setSaving(true);
    try {
      const struct = structures.find(s => s.id === parseInt(form.fee_structure_id));
      await api.post('/fees/invoices', {
        ...form, amount: struct?.amount || parseFloat(form.amount),
        net_amount: struct?.amount || parseFloat(form.amount),
      });
      toast.success(t('Invoice created!', 'ইনভয়েস তৈরি হয়েছে!')); setInvoiceModal(false); fetchData();
    } catch (err: any) { toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ')); }
    finally { setSaving(false); }
  };

  const recordPayment = async (form: any) => {
    if (!payingInvoice) return;
    setSaving(true);
    try {
      await api.post(`/fees/invoices/${payingInvoice.id}/pay`, form);
      toast.success(t('Payment recorded!', 'পেমেন্ট রেকর্ড হয়েছে!')); setPayModal(false); fetchData();
    } catch (err: any) { toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ')); }
    finally { setSaving(false); }
  };

  const createCategory = async (form: any) => {
    setSaving(true);
    try {
      await api.post('/fees/categories', form);
      toast.success(t('Category created!', 'ক্যাটাগরি তৈরি হয়েছে!')); setCatModal(false);
      const { data } = await api.get('/fees/categories'); setCategories(data.data);
    } catch (err: any) { toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ')); }
    finally { setSaving(false); }
  };

  const createStructure = async (form: any) => {
    setSaving(true);
    try {
      await api.post('/fees/structures', { ...form, amount: parseFloat(form.amount), academic_year: parseInt(form.academic_year) });
      toast.success(t('Fee structure created!', 'ফি স্ট্রাকচার তৈরি হয়েছে!')); setStructModal(false); fetchData();
    } catch (err: any) { toast.error(err.response?.data?.message || t('Failed', 'ব্যর্থ')); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Fees Management', 'ফি ব্যবস্থাপনা')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('Track payments, invoices, fee structures', 'পেমেন্ট, ইনভয়েস, ফি স্ট্রাকচার ট্র্যাক করুন')}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={()=>setCatModal(true)} className="btn-secondary">{t('+ Category', '+ ক্যাটাগরি')}</button>
          <button onClick={()=>setStructModal(true)} className="btn-secondary">{t('+ Structure', '+ স্ট্রাকচার')}</button>
          <button onClick={()=>setInvoiceModal(true)} className="btn-primary"><HiOutlinePlus className="w-5 h-5"/>{t('New Invoice', 'নতুন ইনভয়েস')}</button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: t('Total Invoiced','মোট ইনভয়েস'), val: summary?.total_invoiced||0, color:'bg-blue-50', icon:<HiOutlineDocumentText className="w-6 h-6 text-blue-600"/> },
          { label: t('Collected','সংগৃহীত'), val: summary?.total_collected||0, color:'bg-green-50', icon:<HiOutlineCheck className="w-6 h-6 text-green-600"/> },
          { label: t('Pending','বাকি'), val: summary?.total_pending||0, color:'bg-amber-50', icon:<HiOutlineClock className="w-6 h-6 text-amber-600"/> },
          { label: t('Overdue','মেয়াদোত্তীর্ণ'), val: summary?.total_overdue||0, color:'bg-red-50', icon:<HiOutlineExclamation className="w-6 h-6 text-red-500"/> },
        ].map(c=>(
          <div key={c.label} className="stat-card">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${c.color}`}>{c.icon}</div>
            <div>
              <p className="text-lg font-extrabold text-slate-900">৳{Number(c.val).toLocaleString()}</p>
              <p className="text-xs text-slate-500">{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {(['invoices','structures'] as const).map(tb=>(
          <button key={tb} onClick={()=>setTab(tb)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${tab===tb?'bg-white text-slate-900 shadow-sm':'text-slate-500 hover:text-slate-700'}`}>
            {tb==='invoices'?t('Invoices','ইনভয়েস'):t('Fee Structures','ফি স্ট্রাকচার')}
          </button>
        ))}
      </div>

      {tab === 'invoices' && (
        <>
          <div className="flex gap-3">
            <select value={filterStatus} onChange={e=>{setFilterStatus(e.target.value);setPage(1);}} className="input w-48">
              <option value="">{t('All Status','সব স্ট্যাটাস')}</option>
              {['paid','pending','partial','overdue','waived'].map(s=><option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="card p-0">
            <div className="table-wrapper">
              <table className="table">
                <thead><tr>
                  <th>{t('Invoice#','ইনভয়েস#')}</th><th>{t('Student','শিক্ষার্থী')}</th>
                  <th>{t('Fee Type','ফি ধরন')}</th><th>{t('Amount','পরিমাণ')}</th>
                  <th>{t('Due','বাকি')}</th><th>{t('Status','স্ট্যাটাস')}</th><th>{t('Action','কার্যক্রম')}</th>
                </tr></thead>
                <tbody>
                  {loading?<tr><td colSpan={7} className="text-center py-8"><div className="w-6 h-6 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"/></td></tr>:
                    invoices.map(inv=>(
                      <tr key={inv.id}>
                        <td className="font-mono font-bold text-primary-600">{inv.invoice_no}</td>
                        <td>
                          <p className="font-semibold">{isBn?(inv.student_name_bn||inv.student_name):inv.student_name}</p>
                          <p className="text-xs text-slate-400">{inv.class_name}</p>
                        </td>
                        <td className="text-slate-600">{inv.fee_name}</td>
                        <td>
                          <p className="font-bold">৳{Number(inv.net_amount).toLocaleString()}</p>
                          {inv.discount>0&&<p className="text-xs text-green-600">-৳{Number(inv.discount).toLocaleString()} {t('discount','ছাড়')}</p>}
                        </td>
                        <td className="text-xs text-slate-500">{inv.due_date?.split('T')[0]}</td>
                        <td><span className={`badge ${STATUS_STYLES[inv.status]||'bg-slate-100 text-slate-600'}`}>{inv.status}</span></td>
                        <td>
                          {inv.status !== 'paid' && inv.status !== 'waived' && (
                            <button onClick={()=>{setPayingInvoice(inv);payForm.reset({amount_paid:inv.net_amount-(inv.paid_amount||0),payment_method:'cash',payment_date:new Date().toISOString().split('T')[0]});setPayModal(true);}}
                              className="btn btn-sm bg-green-50 text-green-700 hover:bg-green-100">
                              <HiOutlineCash className="w-3.5 h-3.5"/>{t('Pay','পেমেন্ট')}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <div className="p-4"><Pagination page={page} pages={pagination.pages} total={pagination.total} limit={pagination.limit} onPageChange={setPage}/></div>
          </div>
        </>
      )}

      {tab === 'structures' && (
        <div className="card p-0">
          <div className="table-wrapper">
            <table className="table">
              <thead><tr>
                <th>{t('Category','ক্যাটাগরি')}</th><th>{t('Class','শ্রেণী')}</th>
                <th>{t('Amount','পরিমাণ')}</th><th>{t('Frequency','ফ্রিকোয়েন্সি')}</th><th>{t('Year','বছর')}</th>
              </tr></thead>
              <tbody>
                {structures.map(s=>(
                  <tr key={s.id}>
                    <td className="font-semibold">{s.category_name}</td>
                    <td>{s.class_name||t('All Classes','সব শ্রেণী')}</td>
                    <td className="font-bold text-green-700">৳{Number(s.amount).toLocaleString()}</td>
                    <td><span className="badge bg-blue-50 text-blue-700">{s.frequency}</span></td>
                    <td>{s.academic_year}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      <Modal isOpen={invoiceModal} onClose={()=>setInvoiceModal(false)} title={t('Create Invoice','ইনভয়েস তৈরি করুন')}>
        <form onSubmit={invForm.handleSubmit(createInvoice)} className="space-y-4">
          <div>
            <label className="label">{t('Student *','শিক্ষার্থী *')}</label>
            <select {...invForm.register('student_id',{required:true})} className="input">
              <option value="">{t('Select Student','শিক্ষার্থী নির্বাচন করুন')}</option>
              {students.map(s=><option key={s.id} value={s.id}>{s.name} — {s.class_name||''}</option>)}
            </select>
          </div>
          <div>
            <label className="label">{t('Fee Structure *','ফি স্ট্রাকচার *')}</label>
            <select {...invForm.register('fee_structure_id',{required:true})} className="input">
              <option value="">{t('Select Structure','স্ট্রাকচার নির্বাচন করুন')}</option>
              {structures.map(s=><option key={s.id} value={s.id}>{s.category_name} — ৳{Number(s.amount).toLocaleString()}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Amount (৳) *','পরিমাণ (৳) *')}</label>
              <input {...invForm.register('amount',{required:true})} type="number" step="0.01" className="input"/>
            </div>
            <div>
              <label className="label">{t('Due Date *','বাকির তারিখ *')}</label>
              <input {...invForm.register('due_date',{required:true})} type="date" className="input"/>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Discount (৳)','ছাড়')}</label>
              <input {...invForm.register('discount')} type="number" step="0.01" defaultValue="0" className="input"/>
            </div>
            <div>
              <label className="label">{t('Month (YYYY-MM)','মাস')}</label>
              <input {...invForm.register('month_year')} type="month" className="input"/>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={()=>setInvoiceModal(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:t('Create','তৈরি করুন')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Payment Modal */}
      <Modal isOpen={payModal} onClose={()=>setPayModal(false)} title={t('Record Payment','পেমেন্ট রেকর্ড করুন')}>
        <form onSubmit={payForm.handleSubmit(recordPayment)} className="space-y-4">
          <div className="bg-slate-50 rounded-xl p-4 text-sm">
            <p className="font-semibold">{payingInvoice?.invoice_no}</p>
            <p className="text-slate-500">{payingInvoice?.student_name} — {payingInvoice?.fee_name}</p>
            <p className="text-lg font-bold text-slate-900 mt-1">৳{Number(payingInvoice?.net_amount||0).toLocaleString()}</p>
          </div>
          <div>
            <label className="label">{t('Amount Paid (৳) *','প্রদেয় পরিমাণ *')}</label>
            <input {...payForm.register('amount_paid',{required:true})} type="number" step="0.01" className="input"/>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('Payment Method','পেমেন্ট পদ্ধতি')}</label>
              <select {...payForm.register('payment_method')} className="input">
                {PAYMENT_METHODS.map(m=><option key={m} value={m}>{m.toUpperCase()}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('Payment Date','পেমেন্টের তারিখ')}</label>
              <input {...payForm.register('payment_date',{required:true})} type="date" className="input"/>
            </div>
          </div>
          <div>
            <label className="label">{t('Transaction ID','ট্রানজেকশন আইডি')}</label>
            <input {...payForm.register('transaction_id')} className="input" placeholder="Optional"/>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={()=>setPayModal(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving?<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>:t('Record Payment','পেমেন্ট রেকর্ড করুন')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal isOpen={catModal} onClose={()=>setCatModal(false)} title={t('Add Fee Category','ফি ক্যাটাগরি যোগ করুন')} size="sm">
        <form onSubmit={catForm.handleSubmit(createCategory)} className="space-y-4">
          <div><label className="label">{t('Category Name *','ক্যাটাগরির নাম *')}</label><input {...catForm.register('name',{required:true})} className="input" placeholder="Tuition Fee"/></div>
          <div><label className="label">{t('Name (Bangla)','নাম (বাংলা)')}</label><input {...catForm.register('name_bn')} className="input font-bn" placeholder="বেতন"/></div>
          <div className="flex gap-3"><button type="button" onClick={()=>setCatModal(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button><button type="submit" disabled={saving} className="btn-primary flex-1">{t('Create','তৈরি করুন')}</button></div>
        </form>
      </Modal>

      {/* Structure Modal */}
      <Modal isOpen={structModal} onClose={()=>setStructModal(false)} title={t('Add Fee Structure','ফি স্ট্রাকচার যোগ করুন')}>
        <form onSubmit={structForm.handleSubmit(createStructure)} className="space-y-4">
          <div><label className="label">{t('Category *','ক্যাটাগরি *')}</label>
            <select {...structForm.register('category_id',{required:true})} className="input">
              <option value="">{t('Select','নির্বাচন করুন')}</option>
              {categories.map(c=><option key={c.id} value={c.id}>{isBn?(c.name_bn||c.name):c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Class','শ্রেণী')}</label>
              <select {...structForm.register('class_id')} className="input">
                <option value="">{t('All Classes','সব শ্রেণী')}</option>
                {classes.map(c=><option key={c.id} value={c.id}>{isBn?(c.name_bn||c.name):c.name}</option>)}
              </select>
            </div>
            <div><label className="label">{t('Amount (৳) *','পরিমাণ *')}</label><input {...structForm.register('amount',{required:true})} type="number" step="0.01" className="input"/></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">{t('Frequency','ফ্রিকোয়েন্সি')}</label>
              <select {...structForm.register('frequency')} className="input">
                {['monthly','quarterly','half_yearly','yearly','one_time'].map(f=><option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div><label className="label">{t('Academic Year','শিক্ষাবর্ষ')}</label><input {...structForm.register('academic_year',{required:true})} type="number" defaultValue={new Date().getFullYear()} className="input"/></div>
          </div>
          <div className="flex gap-3"><button type="button" onClick={()=>setStructModal(false)} className="btn-secondary flex-1">{t('Cancel','বাতিল')}</button><button type="submit" disabled={saving} className="btn-primary flex-1">{t('Create','তৈরি করুন')}</button></div>
        </form>
      </Modal>
    </div>
  );
}

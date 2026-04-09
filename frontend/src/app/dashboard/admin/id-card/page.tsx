'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import { HiOutlinePrinter, HiOutlineIdentification, HiOutlineAcademicCap } from 'react-icons/hi';

export default function IdCardPage() {
  const { t, isBn } = useLang();
  const [type, setType] = useState<'student' | 'teacher'>('student');
  const [students, setStudents] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [selId, setSelId] = useState('');
  const [cardData, setCardData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [filterClass, setFilterClass] = useState('');
  const [classes, setClasses] = useState<any[]>([]);

  const school = {
    name: process.env.NEXT_PUBLIC_SCHOOL_NAME || 'Dhaka Model High School',
    name_bn: process.env.NEXT_PUBLIC_SCHOOL_NAME_BN || 'ঢাকা মডেল উচ্চ বিদ্যালয়',
  };

  useEffect(() => {
    api.get('/classes/list').then(({ data }) => setClasses(data.data)).catch(console.error);
    api.get('/teachers', { params: { limit: 200 } }).then(({ data }) => setTeachers(data.data)).catch(console.error);
  }, []);

  useEffect(() => {
    api.get('/students', { params: { class_id: filterClass || undefined, limit: 200 } })
      .then(({ data }) => setStudents(data.data)).catch(console.error);
  }, [filterClass]);

  const generate = async () => {
    if (!selId) return;
    setLoading(true);
    try {
      const url = type === 'student' ? `/reports/id-card/${selId}` : `/reports/id-card/teacher/${selId}`;
      const { data } = await api.get(url);
      setCardData(data.data);
    } catch { setCardData(null); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('ID Card Generator', 'আইডি কার্ড তৈরি')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('Generate ID cards for students and teachers', 'শিক্ষার্থী ও শিক্ষকদের আইডি কার্ড তৈরি করুন')}</p>
        </div>
        {cardData && (
          <button onClick={() => window.print()} className="btn-primary print:hidden">
            <HiOutlinePrinter className="w-5 h-5"/>{t('Print', 'প্রিন্ট করুন')}
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="card print:hidden space-y-4">
        <div className="flex gap-2">
          {(['student', 'teacher'] as const).map(tp => (
            <button key={tp} onClick={() => { setType(tp); setSelId(''); setCardData(null); }}
              className={`btn btn-sm ${type === tp ? 'btn-primary' : 'btn-secondary'}`}>
              {tp === 'student' ? t('Student', 'শিক্ষার্থী') : t('Teacher', 'শিক্ষক')}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {type === 'student' && (
            <div>
              <label className="label">{t('Filter by Class', 'শ্রেণী ফিল্টার')}</label>
              <select value={filterClass} onChange={e => setFilterClass(e.target.value)} className="input">
                <option value="">{t('All Classes', 'সব শ্রেণী')}</option>
                {classes.map(c => <option key={c.id} value={c.id}>{isBn ? (c.name_bn || c.name) : c.name}</option>)}
              </select>
            </div>
          )}
          <div className="md:col-span-2">
            <label className="label">{type === 'student' ? t('Select Student *', 'শিক্ষার্থী নির্বাচন করুন *') : t('Select Teacher *', 'শিক্ষক নির্বাচন করুন *')}</label>
            <select value={selId} onChange={e => setSelId(e.target.value)} className="input">
              <option value="">{t('Select', 'নির্বাচন করুন')}</option>
              {type === 'student'
                ? students.map(s => <option key={s.id} value={s.id}>{s.name} — {s.class_name || ''}</option>)
                : teachers.map(tc => <option key={tc.id} value={tc.id}>{tc.name} — {tc.designation || ''}</option>)}
            </select>
          </div>
        </div>
        <button onClick={generate} disabled={!selId || loading} className="btn-primary">
          {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> :
            <><HiOutlineIdentification className="w-5 h-5"/>{t('Generate ID Card', 'আইডি কার্ড তৈরি করুন')}</>}
        </button>
      </div>

      {/* ID Card Preview */}
      {cardData && (
        <div className="flex justify-center" id="id-card">
          <div className="w-72 rounded-2xl overflow-hidden shadow-xl border-2 border-slate-200">
            {/* Card Header */}
            <div className="bg-gradient-to-r from-primary-700 to-primary-500 text-white text-center py-4 px-4">
              <HiOutlineAcademicCap className="w-8 h-8 mx-auto mb-1"/>
              <h2 className="font-extrabold text-sm leading-tight">
                {isBn ? school.name_bn : school.name}
              </h2>
              <p className="text-primary-200 text-xs mt-0.5">
                {type === 'student' ? t('Student ID Card', 'শিক্ষার্থী পরিচয়পত্র') : t('Staff ID Card', 'কর্মী পরিচয়পত্র')}
              </p>
            </div>

            {/* Card Body */}
            <div className="bg-white p-5 text-center">
              {/* Photo */}
              <div className="w-20 h-20 rounded-full border-4 border-primary-200 mx-auto mb-3 flex items-center justify-center bg-primary-50 overflow-hidden">
                {cardData.avatar ? (
                  <img src={cardData.avatar} alt="" className="w-full h-full object-cover"/>
                ) : (
                  <span className="text-3xl font-bold text-primary-400">{cardData.name.charAt(0)}</span>
                )}
              </div>

              <h3 className="font-extrabold text-slate-900 text-base">
                {isBn ? (cardData.name_bn || cardData.name) : cardData.name}
              </h3>

              {type === 'student' ? (
                <>
                  <p className="text-primary-600 font-semibold text-sm">{cardData.class_name}{cardData.section_name ? ` — ${cardData.section_name}` : ''}</p>
                  <div className="mt-3 space-y-1.5 text-left bg-slate-50 rounded-xl p-3 text-xs">
                    {[
                      [t('ID', 'আইডি'), cardData.student_id],
                      [t('Roll', 'রোল'), cardData.roll_number],
                      [t('Blood', 'রক্ত'), cardData.blood_group],
                      [t('Phone', 'ফোন'), cardData.father_phone || cardData.phone],
                    ].filter(([,v]) => v).map(([l, v]) => (
                      <div key={l} className="flex justify-between">
                        <span className="text-slate-400">{l}:</span>
                        <span className="font-semibold text-slate-700">{v}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-primary-600 font-semibold text-sm">{cardData.designation}</p>
                  <p className="text-slate-500 text-xs">{cardData.department}</p>
                  <div className="mt-3 space-y-1.5 text-left bg-slate-50 rounded-xl p-3 text-xs">
                    {[
                      [t('ID', 'আইডি'), cardData.employee_id],
                      [t('Phone', 'ফোন'), cardData.phone],
                      [t('Email', 'ইমেইল'), cardData.email],
                    ].filter(([,v]) => v).map(([l, v]) => (
                      <div key={l} className="flex justify-between">
                        <span className="text-slate-400">{l}:</span>
                        <span className="font-semibold text-slate-700 truncate ml-2">{v}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Card Footer */}
            <div className="bg-gradient-to-r from-primary-700 to-primary-500 text-center py-2 px-4">
              <p className="text-primary-100 text-xs">
                {isBn ? school.name_bn : school.name} • {new Date().getFullYear()}
              </p>
            </div>
          </div>
        </div>
      )}

      <style>{`@media print { .print\\:hidden { display: none !important; } body { background: white; } #id-card { margin: 0 auto; } }`}</style>
    </div>
  );
}

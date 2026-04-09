'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import Link from 'next/link';
import {
  HiOutlineArrowLeft, HiOutlineMail, HiOutlinePhone,
  HiOutlineOfficeBuilding, HiOutlineAcademicCap, HiOutlineCalendar,
  HiOutlineCurrencyBangladeshi, HiOutlineBookOpen,
} from 'react-icons/hi';

export default function TeacherProfilePage() {
  const params = useParams();
  const { t, isBn } = useLang();
  const [teacher, setTeacher] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/teachers/${params.id}`)
      .then(({ data }) => setTeacher(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"/></div>;
  if (!teacher) return <div className="text-center py-16 text-slate-400">{t('Teacher not found', 'শিক্ষক পাওয়া যায়নি')}</div>;

  const Field = ({ label, value, icon }: { label: string; value?: string | null; icon?: React.ReactNode }) => (
    <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
      {icon && <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shrink-0 text-slate-500">{icon}</div>}
      <div>
        <p className="text-xs text-slate-400">{label}</p>
        <p className="font-semibold text-slate-800">{value || '—'}</p>
      </div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/admin/teachers" className="p-2 hover:bg-slate-100 rounded-xl text-slate-600">
          <HiOutlineArrowLeft className="w-5 h-5"/>
        </Link>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('Teacher Profile', 'শিক্ষকের প্রোফাইল')}</h1>
      </div>

      {/* Header Card */}
      <div className="card">
        <div className="flex items-start gap-5 flex-wrap">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-primary-600 rounded-2xl flex items-center justify-center text-white font-bold text-3xl shrink-0">
            {teacher.name.charAt(0)}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-extrabold text-slate-900">{isBn ? (teacher.name_bn || teacher.name) : teacher.name}</h2>
            {teacher.name_bn && !isBn && <p className="text-slate-500 font-bn">{teacher.name_bn}</p>}
            <p className="text-slate-600 font-medium mt-1">{teacher.designation}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {teacher.employee_id && <span className="badge bg-slate-100 text-slate-700">{teacher.employee_id}</span>}
              {teacher.department && <span className="badge bg-blue-100 text-blue-700">{teacher.department}</span>}
              <span className={`badge ${teacher.is_active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                {teacher.is_active ? t('Active', 'সক্রিয়') : t('Inactive', 'নিষ্ক্রিয়')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Info Grid */}
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-4 pb-3 border-b border-slate-100">📋 {t('Contact & Professional Info', 'যোগাযোগ ও পেশাদার তথ্য')}</h3>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Email', 'ইমেইল')} value={teacher.email} icon={<HiOutlineMail className="w-4 h-4"/>}/>
          <Field label={t('Phone', 'ফোন')} value={teacher.phone} icon={<HiOutlinePhone className="w-4 h-4"/>}/>
          <Field label={t('Designation', 'পদবী')} value={teacher.designation} icon={<HiOutlineOfficeBuilding className="w-4 h-4"/>}/>
          <Field label={t('Department', 'বিভাগ')} value={teacher.department} icon={<HiOutlineAcademicCap className="w-4 h-4"/>}/>
          <Field label={t('Qualification', 'যোগ্যতা')} value={teacher.qualification} icon={<HiOutlineBookOpen className="w-4 h-4"/>}/>
          <Field label={t('Experience', 'অভিজ্ঞতা')} value={teacher.experience_years ? `${teacher.experience_years} ${t('years', 'বছর')}` : null} icon={<HiOutlineCalendar className="w-4 h-4"/>}/>
          <Field label={t('Joining Date', 'যোগদানের তারিখ')} value={teacher.joining_date?.split('T')[0]} icon={<HiOutlineCalendar className="w-4 h-4"/>}/>
          <Field label={t('Salary', 'বেতন')} value={teacher.salary ? `৳ ${Number(teacher.salary).toLocaleString()}` : null} icon={<HiOutlineCurrencyBangladeshi className="w-4 h-4"/>}/>
        </div>
      </div>

      {/* Assigned Subjects */}
      {teacher.subjects?.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-4 pb-3 border-b border-slate-100">📚 {t('Assigned Subjects', 'নিয়োগকৃত বিষয়')}</h3>
          <div className="flex flex-wrap gap-2">
            {teacher.subjects.map((s: any) => (
              <span key={s.subject_id} className="badge bg-primary-50 text-primary-700">
                {isBn ? (s.subject_name_bn || s.subject_name) : s.subject_name}
                {s.class_name && <span className="ml-1 text-primary-400">({s.class_name})</span>}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ID Card Link */}
      <Link href="/dashboard/admin/id-card" className="card flex items-center gap-3 hover:shadow-md transition-shadow cursor-pointer">
        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
          <HiOutlineAcademicCap className="w-5 h-5 text-blue-600"/>
        </div>
        <div>
          <p className="font-semibold text-slate-800">{t('Generate ID Card', 'আইডি কার্ড তৈরি করুন')}</p>
          <p className="text-xs text-slate-400">{t('Click to generate and print', 'ক্লিক করে তৈরি ও প্রিন্ট করুন')}</p>
        </div>
      </Link>
    </div>
  );
}

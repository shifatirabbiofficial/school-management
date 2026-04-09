'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useLang } from '@/lib/lang';
import Link from 'next/link';
import {
  HiOutlineArrowLeft, HiOutlineUser, HiOutlinePhone, HiOutlineMail,
  HiOutlineCalendar, HiOutlineHeart, HiOutlineHome, HiOutlineAcademicCap,
  HiOutlinePencil,
} from 'react-icons/hi';

export default function StudentProfilePage() {
  const params = useParams();
  const { t, isBn } = useLang();
  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/students/${params.id}`)
      .then(({ data }) => setStudent(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"/></div>;
  if (!student) return <div className="text-center py-16 text-slate-400">{t('Student not found', 'শিক্ষার্থী পাওয়া যায়নি')}</div>;

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="card">
      <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 pb-3 border-b border-slate-100">
        {title}
      </h3>
      <div className="grid grid-cols-2 gap-4">{children}</div>
    </div>
  );
  const Field = ({ label, value }: { label: string; value?: string | null }) => (
    <div>
      <p className="text-xs text-slate-400 mb-0.5">{label}</p>
      <p className="font-semibold text-slate-800">{value || '—'}</p>
    </div>
  );

  const bloodColors: Record<string, string> = {
    'A+':'bg-red-100 text-red-700','B+':'bg-orange-100 text-orange-700',
    'O+':'bg-green-100 text-green-700','AB+':'bg-purple-100 text-purple-700',
    'A-':'bg-red-200 text-red-800','B-':'bg-orange-200 text-orange-800',
    'O-':'bg-green-200 text-green-800','AB-':'bg-purple-200 text-purple-800',
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/admin/students" className="p-2 hover:bg-slate-100 rounded-xl text-slate-600">
          <HiOutlineArrowLeft className="w-5 h-5"/>
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('Student Profile', 'শিক্ষার্থীর প্রোফাইল')}</h1>
        </div>
      </div>

      {/* Profile Card */}
      <div className="card">
        <div className="flex items-start gap-5 flex-wrap">
          <div className="w-20 h-20 bg-gradient-to-br from-primary-400 to-primary-700 rounded-2xl flex items-center justify-center text-white font-bold text-3xl shrink-0">
            {student.name.charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">{isBn ? (student.name_bn || student.name) : student.name}</h2>
                {student.name_bn && !isBn && <p className="text-slate-500 font-bn">{student.name_bn}</p>}
              </div>
              <Link href={`/dashboard/admin/students`} className="btn-secondary btn-sm">
                <HiOutlinePencil className="w-4 h-4"/>{t('Edit', 'সম্পাদনা')}
              </Link>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {student.class_name && <span className="badge bg-blue-100 text-blue-700"><HiOutlineAcademicCap className="w-3.5 h-3.5"/>{student.class_name}{student.section_name ? ` — ${student.section_name}` : ''}</span>}
              {student.roll_number && <span className="badge bg-slate-100 text-slate-700">Roll: {student.roll_number}</span>}
              {student.student_id && <span className="badge bg-primary-100 text-primary-700">ID: {student.student_id}</span>}
              {student.blood_group && <span className={`badge ${bloodColors[student.blood_group] || 'bg-slate-100'}`}><HiOutlineHeart className="w-3.5 h-3.5"/>{student.blood_group}</span>}
              {student.gender && <span className="badge bg-slate-100 text-slate-600 capitalize">{student.gender}</span>}
              <span className={`badge ${student.is_active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                {student.is_active ? t('Active', 'সক্রিয়') : t('Inactive', 'নিষ্ক্রিয়')}
              </span>
            </div>
            <div className="flex flex-wrap gap-4 mt-3 text-sm text-slate-500">
              {student.email && <span className="flex items-center gap-1.5"><HiOutlineMail className="w-4 h-4"/>{student.email}</span>}
              {student.phone && <span className="flex items-center gap-1.5"><HiOutlinePhone className="w-4 h-4"/>{student.phone}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Personal Info */}
      <Section title={`🎓 ${t('Personal Information', 'ব্যক্তিগত তথ্য')}`}>
        <Field label={t('Date of Birth', 'জন্ম তারিখ')} value={student.date_of_birth?.split('T')[0]}/>
        <Field label={t('Religion', 'ধর্ম')} value={student.religion}/>
        <Field label={t('Nationality', 'জাতীয়তা')} value={student.nationality}/>
        <Field label={t('Birth Certificate No', 'জন্ম সনদ নং')} value={student.birth_certificate_no}/>
        <Field label={t('Admission Date', 'ভর্তির তারিখ')} value={student.admission_date?.split('T')[0]}/>
        <Field label={t('Academic Year', 'শিক্ষাবর্ষ')} value={student.academic_year?.toString()}/>
      </Section>

      {/* Guardian Info */}
      <Section title={`👨‍👩‍👧 ${t("Guardian Information", "অভিভাবকের তথ্য")}`}>
        <Field label={t("Father's Name (EN)", "পিতার নাম (ইং)")} value={student.father_name}/>
        <Field label={t("Father's Name (BN)", "পিতার নাম (বাংলা)")} value={student.father_name_bn}/>
        <Field label={t("Father's Phone", "পিতার ফোন")} value={student.father_phone}/>
        <Field label={t("Father's Occupation", "পিতার পেশা")} value={student.father_occupation}/>
        <Field label={t("Mother's Name (EN)", "মাতার নাম (ইং)")} value={student.mother_name}/>
        <Field label={t("Mother's Name (BN)", "মাতার নাম (বাংলা)")} value={student.mother_name_bn}/>
        <Field label={t("Mother's Phone", "মাতার ফোন")} value={student.mother_phone}/>
        <Field label={t("Mother's Occupation", "মাতার পেশা")} value={student.mother_occupation}/>
      </Section>

      {/* Address */}
      <Section title={`🏠 ${t('Address', 'ঠিকানা')}`}>
        <div className="col-span-2">
          <Field label={t('Local Address', 'স্থানীয় ঠিকানা')} value={student.local_address}/>
        </div>
        <div className="col-span-2">
          <Field label={t('Permanent Address', 'স্থায়ী ঠিকানা')} value={student.permanent_address}/>
        </div>
      </Section>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-4">
        <Link href={`/dashboard/admin/marksheet`}
          className="card text-center hover:shadow-md transition-shadow cursor-pointer">
          <HiOutlineAcademicCap className="w-8 h-8 text-primary-600 mx-auto mb-2"/>
          <p className="font-semibold text-slate-800 text-sm">{t('View Marksheet', 'নম্বরপত্র')}</p>
        </Link>
        <Link href={`/dashboard/admin/admit-card`}
          className="card text-center hover:shadow-md transition-shadow cursor-pointer">
          <HiOutlineCalendar className="w-8 h-8 text-blue-600 mx-auto mb-2"/>
          <p className="font-semibold text-slate-800 text-sm">{t('Admit Card', 'প্রবেশপত্র')}</p>
        </Link>
        <Link href={`/dashboard/admin/id-card`}
          className="card text-center hover:shadow-md transition-shadow cursor-pointer">
          <HiOutlineUser className="w-8 h-8 text-green-600 mx-auto mb-2"/>
          <p className="font-semibold text-slate-800 text-sm">{t('ID Card', 'আইডি কার্ড')}</p>
        </Link>
      </div>
    </div>
  );
}

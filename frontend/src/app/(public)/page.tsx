import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Dhaka Model High School | School Management System',
  description: 'Leading school in Bangladesh with modern education and management. Admission open.',
  keywords: 'school bangladesh, dhaka school, admission 2025, বিদ্যালয়',
};

export default function HomePage() {
  const stats = [
    { en: 'Students', bn: 'শিক্ষার্থী', num: '1,200+' },
    { en: 'Teachers',  bn: 'শিক্ষক',   num: '65+' },
    { en: 'Years',     bn: 'বছর',       num: '25+' },
    { en: 'Pass Rate', bn: 'পাসের হার', num: '98%' },
  ];

  const features = [
    { icon: '📚', en: 'Modern Curriculum', bn: 'আধুনিক পাঠ্যক্রম', desc: 'Aligned with Bangladesh National Curriculum standards.' },
    { icon: '🏆', en: 'Academic Excellence', bn: 'একাডেমিক উৎকর্ষতা', desc: 'Consistently high results in SSC and JSC examinations.' },
    { icon: '🖥️', en: 'Digital Learning', bn: 'ডিজিটাল শিক্ষা', desc: 'Smart classrooms and computer labs for every student.' },
    { icon: '⚽', en: 'Sports & Culture', bn: 'খেলাধুলা ও সংস্কৃতি', desc: 'Football, cricket, debate, and cultural programs.' },
    { icon: '🔒', en: 'Safe Environment', bn: 'নিরাপদ পরিবেশ', desc: 'Secure campus with CCTV and trained security staff.' },
    { icon: '📱', en: 'Parent Portal', bn: 'অভিভাবক পোর্টাল', desc: 'Monitor your child\'s progress anytime, anywhere.' },
  ];

  const notices = [
    { date: '2025-01-15', en: 'Annual Prize Giving Ceremony 2025', bn: 'বার্ষিক পুরস্কার বিতরণী অনুষ্ঠান ২০২৫' },
    { date: '2025-01-10', en: 'Half-Yearly Exam Schedule Published', bn: 'অর্ধ-বার্ষিক পরীক্ষার সময়সূচি প্রকাশিত' },
    { date: '2025-01-05', en: 'Admission Open for Class 1 – Class 9', bn: 'শ্রেণী ১ থেকে ৯ এ ভর্তি চলছে' },
    { date: '2024-12-20', en: 'Winter Break: Dec 25 – Jan 2', bn: 'শীতকালীন ছুটি: ২৫ ডিসেম্বর – ২ জানুয়ারি' },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center text-white font-bold text-sm">D</div>
              <div>
                <p className="font-extrabold text-slate-900 text-sm leading-tight">Dhaka Model High School</p>
                <p className="text-xs text-slate-400">ঢাকা মডেল উচ্চ বিদ্যালয়</p>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a href="#about" className="hover:text-primary-600">About</a>
              <a href="#notices" className="hover:text-primary-600">Notices</a>
              <a href="#admission" className="hover:text-primary-600">Admission</a>
              <a href="#contact" className="hover:text-primary-600">Contact</a>
            </div>
            <Link href="/login" className="btn-primary btn-sm">
              🔐 Portal Login
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary-950 via-primary-800 to-primary-600 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full -translate-y-1/2 translate-x-1/2"/>
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-white rounded-full translate-y-1/2 -translate-x-1/3"/>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
          <div className="flex items-center justify-center gap-1 mb-4">
            <div className="w-8 h-1.5 rounded-full bg-green-400"/>
            <div className="w-3 h-1.5 rounded-full bg-red-400"/>
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight mb-3">
            Dhaka Model High School
          </h1>
          <p className="text-2xl font-light text-primary-200 mb-6">ঢাকা মডেল উচ্চ বিদ্যালয়</p>
          <p className="text-lg text-primary-100 max-w-2xl mx-auto mb-10">
            Nurturing young minds for over 25 years. A tradition of academic excellence, discipline, and character building in the heart of Dhaka.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <a href="#admission" className="btn bg-white text-primary-700 hover:bg-primary-50 font-bold px-8 py-3 text-base">
              Apply for Admission
            </a>
            <Link href="/login" className="btn border-2 border-white/60 text-white hover:bg-white/10 px-8 py-3 text-base">
              Student / Parent Login
            </Link>
          </div>
        </div>

        {/* Stats bar */}
        <div className="relative border-t border-white/10 bg-black/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              {stats.map(s => (
                <div key={s.en}>
                  <p className="text-3xl font-extrabold text-white">{s.num}</p>
                  <p className="text-primary-200 text-sm">{s.en} / {s.bn}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Notices & Features */}
      <section id="notices" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Notices */}
          <div className="lg:col-span-1">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-6">📢 Notice Board</h2>
            <div className="space-y-3">
              {notices.map(n => (
                <div key={n.date} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-primary-200 transition-colors">
                  <p className="text-xs text-primary-600 font-semibold mb-1">{n.date}</p>
                  <p className="font-semibold text-slate-800 text-sm">{n.en}</p>
                  <p className="text-xs text-slate-500 mt-0.5 font-bn">{n.bn}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Features */}
          <div id="about" className="lg:col-span-2">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-6">Why Choose Us?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {features.map(f => (
                <div key={f.en} className="p-5 rounded-2xl border border-slate-100 bg-white hover:shadow-md transition-shadow">
                  <div className="text-3xl mb-3">{f.icon}</div>
                  <h3 className="font-bold text-slate-900">{f.en}</h3>
                  <p className="text-xs text-primary-600 font-bn mb-2">{f.bn}</p>
                  <p className="text-sm text-slate-500">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Admission Section */}
      <section id="admission" className="bg-primary-50 border-y border-primary-100 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-extrabold text-slate-900 mb-4">🎓 Admission 2025</h2>
          <p className="text-slate-600 mb-8 text-lg">
            Enroll your child in one of Dhaka's leading schools. Admissions are now open for Classes 1 through 9.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            {['Class 1', 'Class 6', 'Class 7', 'Class 9'].map(cls => (
              <div key={cls} className="bg-white rounded-2xl p-4 text-center shadow-sm border border-primary-100">
                <p className="font-extrabold text-primary-700 text-xl">{cls}</p>
                <p className="text-xs text-slate-400 mt-1">Seats Available</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-4 justify-center">
            <div className="bg-white rounded-2xl px-6 py-4 text-left shadow-sm border border-primary-100 text-sm">
              <p className="font-bold text-slate-800 mb-2">📋 Requirements</p>
              <ul className="text-slate-600 space-y-1">
                <li>• Birth Certificate</li>
                <li>• Previous Class Result</li>
                <li>• 4 Passport Photos</li>
                <li>• Parent NID Copy</li>
              </ul>
            </div>
            <div className="bg-white rounded-2xl px-6 py-4 text-left shadow-sm border border-primary-100 text-sm">
              <p className="font-bold text-slate-800 mb-2">📅 Timeline</p>
              <ul className="text-slate-600 space-y-1">
                <li>• Form Distribution: Jan 5</li>
                <li>• Last Date: Jan 30</li>
                <li>• Admission Test: Feb 8</li>
                <li>• Result: Feb 12</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-2xl font-extrabold text-slate-900 mb-8 text-center">📍 Contact Us</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          {[
            { icon: '📍', label: 'Address', val: 'Mirpur, Dhaka-1216, Bangladesh' },
            { icon: '📞', label: 'Phone', val: '01700-000000' },
            { icon: '✉️', label: 'Email', val: 'info@dhakamodelis.edu.bd' },
          ].map(c => (
            <div key={c.label} className="p-6 bg-slate-50 rounded-2xl">
              <div className="text-3xl mb-3">{c.icon}</div>
              <p className="font-bold text-slate-800">{c.label}</p>
              <p className="text-slate-600 text-sm mt-1">{c.val}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 text-center py-8 text-sm">
        <p className="font-semibold text-white mb-1">Dhaka Model High School</p>
        <p className="font-bn text-slate-300">ঢাকা মডেল উচ্চ বিদ্যালয়</p>
        <p className="mt-3">© {new Date().getFullYear()} All rights reserved.</p>
        <Link href="/login" className="mt-3 inline-block text-primary-400 hover:text-primary-300 hover:underline">
          Staff / Student Portal →
        </Link>
      </footer>
    </div>
  );
}

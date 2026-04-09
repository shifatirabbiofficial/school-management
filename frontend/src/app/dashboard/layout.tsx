'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { useLang } from '@/lib/lang';
import {
  HiOutlineAcademicCap, HiOutlineHome, HiOutlineUsers, HiOutlineUserGroup,
  HiOutlineBookOpen, HiOutlineCollection, HiOutlineViewGrid, HiOutlineCog,
  HiOutlineLogout, HiOutlineMenuAlt2, HiOutlineX, HiOutlineBell,
  HiOutlineChevronDown, HiOutlineChevronRight, HiOutlineLibrary,
  HiOutlineCalendar, HiOutlineClipboardList, HiOutlineCurrencyBangladeshi,
  HiOutlinePencilAlt, HiOutlineTable, HiOutlineIdentification, HiOutlineDocumentText,
  HiOutlineBookmark,
} from 'react-icons/hi';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import api from '@/lib/api';

interface NavItem {
  href?: string;
  label: string; labelBn: string;
  icon: React.ReactNode;
  roles: string[];
  children?: NavItem[];
}

const NAV: NavItem[] = [
  { href:'/dashboard/admin',              label:'Dashboard',     labelBn:'ড্যাশবোর্ড',      icon:<HiOutlineHome className="w-5 h-5"/>,                    roles:['admin'] },
  { label:'Academic', labelBn:'একাডেমিক',  icon:<HiOutlineLibrary className="w-5 h-5"/>,       roles:['admin'],
    children:[
      { href:'/dashboard/admin/classes',  label:'Classes',       labelBn:'শ্রেণী',             icon:<HiOutlineViewGrid className="w-4 h-4"/>,   roles:['admin'] },
      { href:'/dashboard/admin/sections', label:'Sections',      labelBn:'বিভাগ',             icon:<HiOutlineCollection className="w-4 h-4"/>, roles:['admin'] },
      { href:'/dashboard/admin/subjects', label:'Subjects',      labelBn:'বিষয়',             icon:<HiOutlineBookOpen className="w-4 h-4"/>,   roles:['admin'] },
    ]
  },
  { href:'/dashboard/admin/teachers',     label:'Teachers',      labelBn:'শিক্ষকগণ',          icon:<HiOutlineUsers className="w-5 h-5"/>,                   roles:['admin'] },
  { href:'/dashboard/admin/students',     label:'Students',      labelBn:'শিক্ষার্থীগণ',       icon:<HiOutlineUserGroup className="w-5 h-5"/>,               roles:['admin'] },
  { href:'/dashboard/admin/attendance',   label:'Attendance',    labelBn:'উপস্থিতি',          icon:<HiOutlineCalendar className="w-5 h-5"/>,                roles:['admin'] },
  { href:'/dashboard/admin/exams',        label:'Exams',         labelBn:'পরীক্ষা',            icon:<HiOutlinePencilAlt className="w-5 h-5"/>,               roles:['admin'] },
  { href:'/dashboard/admin/fees',         label:'Fees',          labelBn:'ফি',                icon:<HiOutlineCurrencyBangladeshi className="w-5 h-5"/>,      roles:['admin'] },
  { href:'/dashboard/admin/assignments',  label:'Assignments',   labelBn:'অ্যাসাইনমেন্ট',     icon:<HiOutlineClipboardList className="w-5 h-5"/>,           roles:['admin'] },
  { href:'/dashboard/admin/routine',      label:'Routine',       labelBn:'রুটিন',              icon:<HiOutlineTable className="w-5 h-5"/>,                   roles:['admin'] },
  { label:'Reports & Cards', labelBn:'রিপোর্ট ও কার্ড', icon:<HiOutlineDocumentText className="w-5 h-5"/>, roles:['admin'],
    children:[
      { href:'/dashboard/admin/marksheet',  label:'Marksheet',   labelBn:'নম্বরপত্র',   icon:<HiOutlineDocumentText className="w-4 h-4"/>, roles:['admin'] },
      { href:'/dashboard/admin/admit-card',      label:'Admit Card',  labelBn:'প্রবেশপত্র', icon:<HiOutlineBookmark className="w-4 h-4"/>,    roles:['admin'] },
      { href:'/dashboard/admin/id-card',         label:'ID Card',     labelBn:'আইডি কার্ড', icon:<HiOutlineIdentification className="w-4 h-4"/>, roles:['admin'] },
    ]
  },
  { href:'/dashboard/admin/calendar',      label:'Calendar',      labelBn:'ক্যালেন্ডার',      icon:<HiOutlineCalendar className="w-5 h-5"/>,                 roles:['admin'] },
  { href:'/dashboard/admin/notifications', label:'Notifications', labelBn:'নোটিফিকেশন',      icon:<HiOutlineBell className="w-5 h-5"/>,                    roles:['admin'] },
  { href:'/dashboard/admin/users',         label:'All Users',     labelBn:'সব ব্যবহারকারী',   icon:<HiOutlineShieldCheck className="w-5 h-5"/>,              roles:['admin'] },
  { href:'/dashboard/admin/settings',     label:'Settings',      labelBn:'সেটিংস',           icon:<HiOutlineCog className="w-5 h-5"/>,                     roles:['admin'] },
  // TEACHER
  { href:'/dashboard/teacher',            label:'Dashboard',     labelBn:'ড্যাশবোর্ড',        icon:<HiOutlineHome className="w-5 h-5"/>,                   roles:['teacher'] },
  { href:'/dashboard/admin/students',     label:'Students',      labelBn:'শিক্ষার্থীগণ',       icon:<HiOutlineUserGroup className="w-5 h-5"/>,               roles:['teacher'] },
  { href:'/dashboard/admin/attendance',   label:'Attendance',    labelBn:'উপস্থিতি',          icon:<HiOutlineCalendar className="w-5 h-5"/>,                roles:['teacher'] },
  { href:'/dashboard/admin/assignments',  label:'Assignments',   labelBn:'অ্যাসাইনমেন্ট',     icon:<HiOutlineClipboardList className="w-5 h-5"/>,           roles:['teacher'] },
  { href:'/dashboard/admin/routine',      label:'Routine',       labelBn:'রুটিন',              icon:<HiOutlineTable className="w-5 h-5"/>,                   roles:['teacher'] },
  { href:'/dashboard/admin/settings',     label:'Settings',      labelBn:'সেটিংস',            icon:<HiOutlineCog className="w-5 h-5"/>,                     roles:['teacher'] },
  // STUDENT
  { href:'/dashboard/student',            label:'Dashboard',     labelBn:'ড্যাশবোর্ড',        icon:<HiOutlineHome className="w-5 h-5"/>,                   roles:['student'] },
  { href:'/dashboard/admin/routine',      label:'Routine',       labelBn:'রুটিন',              icon:<HiOutlineTable className="w-5 h-5"/>,                   roles:['student'] },
  { href:'/dashboard/admin/settings',     label:'Settings',      labelBn:'সেটিংস',            icon:<HiOutlineCog className="w-5 h-5"/>,                     roles:['student'] },
  // PARENT
  { href:'/dashboard/parent',            label:'Dashboard',     labelBn:'ড্যাশবোর্ড',        icon:<HiOutlineHome className="w-5 h-5"/>,                   roles:['parent'] },
  { href:'/dashboard/admin/settings',    label:'Settings',      labelBn:'সেটিংস',            icon:<HiOutlineCog className="w-5 h-5"/>,                     roles:['parent'] },
  // STAFF
  { href:'/dashboard/staff',             label:'Dashboard',     labelBn:'ড্যাশবোর্ড',        icon:<HiOutlineHome className="w-5 h-5"/>,                   roles:['staff'] },
  { href:'/dashboard/admin/students',    label:'Students',      labelBn:'শিক্ষার্থীগণ',       icon:<HiOutlineUserGroup className="w-5 h-5"/>,               roles:['staff'] },
  { href:'/dashboard/admin/attendance',  label:'Attendance',    labelBn:'উপস্থিতি',          icon:<HiOutlineCalendar className="w-5 h-5"/>,                roles:['staff'] },
  { href:'/dashboard/admin/fees',        label:'Fees',          labelBn:'ফি',                icon:<HiOutlineCurrencyBangladeshi className="w-5 h-5"/>,      roles:['staff'] },
  { href:'/dashboard/admin/settings',    label:'Settings',      labelBn:'সেটিংস',            icon:<HiOutlineCog className="w-5 h-5"/>,                     roles:['staff'] },
];

function NavLink({ item, depth = 0 }: { item: NavItem; depth?: number }) {
  const pathname = usePathname();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const hasChildren = !!item.children?.length;
  const isActive = item.href
    ? pathname === item.href || (item.href !== '/dashboard/admin' && pathname.startsWith(item.href + '/'))
    : false;

  useEffect(() => {
    if (hasChildren && item.children?.some(c => c.href && pathname.startsWith(c.href.replace('/0/0','')))) setOpen(true);
  }, [pathname]);

  if (hasChildren) {
    return (
      <div>
        <button onClick={() => setOpen(!open)} className={clsx('nav-link w-full', isActive && 'active')}>
          {item.icon}
          <span className="flex-1 text-left">{t(item.label, item.labelBn)}</span>
          {open ? <HiOutlineChevronDown className="w-4 h-4"/> : <HiOutlineChevronRight className="w-4 h-4"/>}
        </button>
        {open && (
          <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-primary-100 pl-2">
            {item.children!.map(child => <NavLink key={child.href || child.label} item={child} depth={depth + 1}/>)}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link href={item.href!} className={clsx('nav-link', depth > 0 && 'pl-6 text-xs py-2', isActive && 'active')}>
      {item.icon}
      <span>{t(item.label, item.labelBn)}</span>
    </Link>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, hydrate, isAuthenticated } = useAuthStore();
  const { t, toggleLang, lang } = useLang();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => { hydrate(); }, []);
  useEffect(() => { if (!isAuthenticated) router.replace('/login'); }, [isAuthenticated]);
  useEffect(() => {
    if (isAuthenticated) {
      api.get('/notifications').then(({ data }) => setUnread(data.data.unread || 0)).catch(() => {});
    }
  }, [isAuthenticated]);

  const handleLogout = async () => {
    await logout();
    toast.success(t('Logged out', 'লগআউট হয়েছে'));
    router.replace('/login');
  };

  const visibleNav = NAV.filter(item => user && item.roles.includes(user.role));

  const ROLE_COLORS: Record<string, string> = {
    admin:'bg-violet-100 text-violet-700', teacher:'bg-blue-100 text-blue-700',
    student:'bg-green-100 text-green-700', parent:'bg-orange-100 text-orange-700', staff:'bg-slate-100 text-slate-700',
  };
  const ROLE_LABELS: Record<string, [string, string]> = {
    admin:['Admin','অ্যাডমিন'], teacher:['Teacher','শিক্ষক'],
    student:['Student','শিক্ষার্থী'], parent:['Parent','অভিভাবক'], staff:['Staff','স্টাফ'],
  };

  const Sidebar = () => (
    <aside className="h-full flex flex-col bg-white border-r border-slate-100 w-[260px] shrink-0">
      <div className="p-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shrink-0">
            <HiOutlineAcademicCap className="w-5 h-5 text-white"/>
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-sm leading-tight truncate">{t('School ERP','স্কুল ম্যানেজমেন্ট')}</p>
            <p className="text-xs text-slate-400">Bangladesh</p>
          </div>
        </div>
      </div>

      {user && (
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-primary-100 rounded-xl flex items-center justify-center shrink-0 font-bold text-primary-700 text-sm">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-800 text-sm truncate">{user.name}</p>
              <span className={clsx('badge text-xs', ROLE_COLORS[user.role])}>
                {t(...(ROLE_LABELS[user.role] || [user.role, user.role]))}
              </span>
            </div>
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {visibleNav.map(item => <NavLink key={item.href || item.label} item={item}/>)}
      </nav>

      <div className="p-3 border-t border-slate-100 space-y-1">
        <button onClick={toggleLang} className="nav-link w-full text-left">
          <span className="text-base">{lang === 'en' ? '🇧🇩' : '🇬🇧'}</span>
          <span>{lang === 'en' ? 'বাংলা' : 'English'}</span>
        </button>
        <button onClick={handleLogout} className="nav-link w-full text-left text-red-500 hover:bg-red-50 hover:text-red-600">
          <HiOutlineLogout className="w-5 h-5"/>
          <span>{t('Logout','লগআউট')}</span>
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <div className="hidden md:flex"><Sidebar/></div>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)}/>
          <div className="relative z-50"><Sidebar/></div>
          <button onClick={() => setSidebarOpen(false)} className="absolute top-4 left-[268px] z-50 bg-white rounded-xl p-2 shadow-lg">
            <HiOutlineX className="w-5 h-5 text-slate-600"/>
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 bg-white border-b border-slate-100 flex items-center px-4 gap-4 shrink-0">
          <button className="md:hidden p-2 rounded-lg hover:bg-slate-100" onClick={() => setSidebarOpen(true)}>
            <HiOutlineMenuAlt2 className="w-5 h-5 text-slate-600"/>
          </button>
          <div className="flex-1"/>
          <Link href="/dashboard/admin/notifications" className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-600">
            <HiOutlineBell className="w-5 h-5"/>
            {unread > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold leading-none">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>
          <div className="w-8 h-8 bg-primary-100 rounded-xl flex items-center justify-center font-bold text-primary-700 text-sm">
            {user?.name.charAt(0).toUpperCase()}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6 animate-fade-in">{children}</main>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Briefcase,
  Calendar,
  TrendingUp,
  FileText,
  LayoutGrid,
  LogOut,
  Plus,
  Building2,
  Bell,
  PlusCircle,
  FolderPlus,
  Upload,
  ChevronDown
} from 'lucide-react';
import { authClient } from '@/lib/auth/client';
import ApplicationModal from '../applications/application-modal';
import DocumentModal from '../documents/document-modal';

interface AppLayoutProps {
  user: {
    name: string;
    email: string;
  };
  children: React.ReactNode;
}

export default function AppLayout({ user, children }: AppLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Client-side lazy sync for user details
  useEffect(() => {
    if (typeof document !== 'undefined' && !document.cookie.includes('user_synced=true')) {
      fetch('/api/auth/sync')
        .then((res) => {
          if (res.ok) {
            console.log('User synced to local mirror successfully.');
          }
        })
        .catch((err) => console.error('Failed to run client-side sync:', err));
    }
  }, []);

  const handleSignOut = async () => {
    setIsLoggingOut(true);
    await authClient.signOut();
    router.push('/auth/signin');
  };

  // Re-aligned links matching dashboard.png mockup
  const navLinks = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
    { name: 'Applications', href: '/applications', icon: Briefcase },
    { name: 'Calendar', href: '/calendar', icon: Calendar },
    { name: 'Companies', href: '/companies', icon: Building2 },
    { name: 'Reminders', href: '/reminders', icon: Bell },
    { name: 'Documents', href: '/documents', icon: FileText },
    { name: 'Analytics', href: '/stats', icon: TrendingUp },
  ];

  return (
    <div className="min-h-screen lg:h-screen bg-zinc-50 flex flex-col lg:flex-row lg:overflow-hidden font-sans">
      {/* 1. Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-[240px] border-r border-zinc-150 bg-white shrink-0 h-full relative z-30 justify-between select-none">
        <div>
          {/* Logo Section */}
          <div className="h-16 flex items-center px-6 gap-2.5">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
              <Briefcase className="w-4.5 h-4.5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-zinc-900">ApplyTrackr</span>
          </div>

          {/* Navigation Links with green active indicator */}
          <nav className="py-2 space-y-[2px]">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href || pathname.startsWith(link.href + '/');
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`flex items-center gap-3 px-6 py-2.5 text-sm font-semibold transition-all duration-150 border-l-4 ${isActive
                    ? 'bg-emerald-50/50 text-emerald-700 border-emerald-600'
                    : 'text-zinc-500 border-transparent hover:text-zinc-900 hover:bg-zinc-50/60'
                    }`}
                >
                  <Icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-emerald-700' : 'text-zinc-400'}`} />
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Quick Actions Panel from dashboard.png */}
          <div className="px-6 py-4 border-t border-zinc-100 mt-4 space-y-3">
            <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest leading-none">
              Quick Actions
            </h4>
            <div className="space-y-1">
              {/* Add Application */}
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="w-full flex items-center gap-2.5 py-1.5 text-left text-xs font-semibold text-zinc-600 hover:text-emerald-700 transition-colors cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-emerald-600" />
                <span>Add Application</span>
              </button>

              {/* Add Company */}
              <button
                disabled
                className="w-full flex items-center gap-2.5 py-1.5 text-left text-xs font-semibold text-zinc-400 cursor-not-allowed opacity-60"
                title="Wired in Phase 2"
              >
                <FolderPlus className="w-4 h-4 text-zinc-400" />
                <span>Add Company</span>
              </button>

              {/* Upload Resume */}
              <button
                onClick={() => setIsUploadOpen(true)}
                className="w-full flex items-center gap-2.5 py-1.5 text-left text-xs font-semibold text-zinc-600 hover:text-emerald-700 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-emerald-600" />
                <span>Upload Resume</span>
              </button>
            </div>
          </div>
        </div>

        {/* User profile footer - matching mockup profile card */}
        <div className="p-4 border-t border-zinc-100 bg-white">
          <div className="flex items-center justify-between gap-2.5 px-2">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center text-sm font-bold border border-emerald-500/20 shrink-0 shadow-sm">
                {user.name ? user.name[0].toUpperCase() : 'U'}
              </div>
              <div className="text-left overflow-hidden">
                <p className="text-xs font-bold text-zinc-900 truncate leading-tight">{user.name}</p>
                <p className="text-[10px] text-zinc-400 truncate mt-0.5 leading-tight">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={handleSignOut}
                disabled={isLoggingOut}
                className="p-1.5 border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300 rounded-lg text-zinc-500 hover:text-zinc-700 transition-colors disabled:opacity-50 cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0 select-none cursor-pointer" />
            </div>
          </div>
        </div>
      </aside>

      {/* 2. Mobile App Bar (Top Header) */}
      <header className="lg:hidden h-14 border-b border-zinc-100 bg-white px-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-600 text-white shadow-md">
            <Briefcase className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-zinc-900">ApplyTrackr</span>
        </div>
        <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold shadow-sm">
          {user.name ? user.name[0].toUpperCase() : 'U'}
        </div>
      </header>

      {/* 3. Main Workspace Container */}
      <div className="flex-1 overflow-y-auto min-h-0 relative bg-zinc-50">
        <main className="p-4 md:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1600px] w-full mx-auto select-text">
          {children}
        </main>
      </div>

      {/* 4. Mobile Bottom Nav Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-zinc-100 flex items-center justify-around px-2 z-40 shadow-[0_-4px_16px_rgba(0,0,0,0.03)] select-none">
        {/* Nav 1: Dashboard */}
        <Link
          href="/dashboard"
          className={`flex flex-col items-center justify-center flex-1 py-1 gap-1 text-[10px] font-semibold transition-colors ${pathname === '/dashboard' ? 'text-emerald-600' : 'text-zinc-400 hover:text-zinc-600'
            }`}
        >
          <LayoutGrid className="w-4.5 h-4.5" />
          <span>Home</span>
        </Link>

        {/* Nav 2: Applications */}
        <Link
          href="/applications"
          className={`flex flex-col items-center justify-center flex-1 py-1 gap-1 text-[10px] font-semibold transition-colors ${pathname === '/applications' || pathname.startsWith('/applications/')
            ? 'text-emerald-600'
            : 'text-zinc-400 hover:text-zinc-600'
            }`}
        >
          <Briefcase className="w-4.5 h-4.5" />
          <span>Jobs</span>
        </Link>

        {/* FAB: Add Application */}
        <div className="flex-1 flex items-center justify-center relative -mt-6">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center border-4 border-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-700 active:scale-95 transition-all cursor-pointer animate-none"
            aria-label="Add Job Application"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        {/* Nav 4: Calendar */}
        <Link
          href="/calendar"
          className={`flex flex-col items-center justify-center flex-1 py-1 gap-1 text-[10px] font-semibold transition-colors ${pathname === '/calendar' ? 'text-emerald-600' : 'text-zinc-400 hover:text-zinc-600'
            }`}
        >
          <Calendar className="w-4.5 h-4.5" />
          <span>Calendar</span>
        </Link>

        {/* Nav 5: Stats */}
        <Link
          href="/stats"
          className={`flex flex-col items-center justify-center flex-1 py-1 gap-1 text-[10px] font-semibold transition-colors ${pathname === '/stats' ? 'text-emerald-600' : 'text-zinc-400 hover:text-zinc-600'
            }`}
        >
          <TrendingUp className="w-4.5 h-4.5" />
          <span>Stats</span>
        </Link>
      </nav>

      {/* 5. Global Add Modal Window */}
      {isAddModalOpen && (
        <ApplicationModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
        />
      )}

      {isUploadOpen && (
        <DocumentModal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          onSuccess={() => {
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

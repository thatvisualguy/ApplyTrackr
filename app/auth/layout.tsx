import { auth } from '@/lib/auth/server';
import { redirect } from 'next/navigation';
import { MarketingSlider } from '@/components/auth/marketing-slider';
import { Lock, LayoutGrid, TrendingUp, Laptop, Briefcase } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Server-side session check. If authenticated, redirect to /dashboard.
  const { data } = await auth.getSession();
  if (data) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen lg:h-screen bg-white flex flex-col font-sans lg:overflow-hidden">
      {/* Main Split Container */}
      <div className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-80px)] lg:overflow-hidden min-h-[calc(100vh-80px)]">
        {/* Left Side: Forms */}
        <div className="flex-1 flex flex-col justify-center px-6 py-12 sm:px-8 lg:px-16 lg:py-12 max-w-xl lg:max-w-none mx-auto lg:mx-0 w-full lg:h-full lg:overflow-y-auto relative">
          {/* Logo (Top Left on Web, Center on Mobile) */}
          <div className="lg:absolute lg:top-8 lg:left-16 flex items-center justify-center lg:justify-start gap-2.5 mb-8 lg:mb-0">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
              <Briefcase className="w-4.5 h-4.5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-zinc-900">ApplyTrackr</span>
          </div>

          <div className="w-full max-w-[380px] mx-auto flex-1 flex flex-col justify-center py-8">
            {children}
          </div>
        </div>

        {/* Right Side: Marketing Panel */}
        <div className="hidden lg:flex lg:w-[45%] xl:w-[40%] bg-zinc-50 border-l border-zinc-100 flex-col items-center justify-center shrink-0 lg:h-full lg:overflow-hidden">
          <MarketingSlider />
        </div>
      </div>

      {/* Web Footer (4 Column Trust-Bar) */}
      <footer className="w-full bg-white border-t border-zinc-100 h-20 px-8 hidden md:flex items-center shrink-0">
        <div className="w-full max-w-7xl mx-auto grid grid-cols-4 gap-6">
          <div className="flex gap-3">
            <div className="p-2 bg-zinc-50 rounded-lg text-zinc-500 shrink-0 h-9 w-9 flex items-center justify-center">
              <Lock className="w-4.5 h-4.5" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-zinc-800">Secure & Private</h4>
              <p className="text-[11px] text-zinc-500 mt-0.5 leading-normal">Your data is fully encrypted and never shared with third parties.</p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="p-2 bg-zinc-50 rounded-lg text-zinc-500 shrink-0 h-9 w-9 flex items-center justify-center">
              <LayoutGrid className="w-4.5 h-4.5" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-zinc-800">All-in-One Workspace</h4>
              <p className="text-[11px] text-zinc-500 mt-0.5 leading-normal">Manage applications, notes, events, and documents in one hub.</p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="p-2 bg-zinc-50 rounded-lg text-zinc-500 shrink-0 h-9 w-9 flex items-center justify-center">
              <TrendingUp className="w-4.5 h-4.5" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-zinc-800">Track & Improve</h4>
              <p className="text-[11px] text-zinc-500 mt-0.5 leading-normal">Access deep analytics and insights to boost your response rate.</p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="p-2 bg-zinc-50 rounded-lg text-zinc-500 shrink-0 h-9 w-9 flex items-center justify-center">
              <Laptop className="w-4.5 h-4.5" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-zinc-800">Accessible Everywhere</h4>
              <p className="text-[11px] text-zinc-500 mt-0.5 leading-normal">Seamless experience on desktop and mobile viewports.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

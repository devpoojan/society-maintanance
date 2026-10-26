'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Building2, LogOut, User } from 'lucide-react';

interface AppNavbarProps {
  societyName?: string;
}

export function AppNavbar({ societyName }: AppNavbarProps) {
  const { user, logout } = useAuth();
  const locale = useLocale();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push(`/${locale}/login`);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 leading-none">
              {societyName || (locale === 'gu' ? 'સોસાયટી મેનેજમેન્ટ' : 'Society Management')}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {user?.role === 'ADMIN'
                ? locale === 'gu'
                  ? 'એડમિન પોર્ટલ'
                  : 'Admin Portal'
                : locale === 'gu'
                ? 'મેમ્બર પોર્ટલ'
                : 'Member Portal'}
            </p>
          </div>
        </div>

        {/* Right tools */}
        <div className="flex items-center space-x-3">
          <LanguageSwitcher />

          {user && (
            <div className="hidden sm:flex items-center space-x-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                <User className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-900 leading-tight">{user.fullName}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0">
                    {user.role}
                  </Badge>
                </div>
              </div>
            </div>
          )}

          <Button
            onClick={handleLogout}
            variant="ghost"
            size="sm"
            className="text-slate-600 hover:text-red-600 hover:bg-red-50 text-xs gap-1.5"
            title={locale === 'gu' ? 'સાઇન આઉટ' : 'Sign Out'}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{locale === 'gu' ? 'સાઇન આઉટ' : 'Sign Out'}</span>
          </Button>
        </div>
      </div>
    </header>
  );
}

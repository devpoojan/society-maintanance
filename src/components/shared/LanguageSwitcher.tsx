'use client';

import { useLocale } from 'next-intl';
import { useRouter, usePathname } from '@/i18n/routing';
import { Languages } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const handleLocaleChange = (newLocale: 'en' | 'gu') => {
    if (newLocale === locale) return;
    router.replace(pathname, { locale: newLocale });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex items-center justify-center rounded-md border border-border px-3 py-1.5 text-xs font-medium bg-card text-foreground hover:bg-muted/50 gap-1.5 shadow-xs cursor-pointer h-9 transition-colors">
        <Languages className="w-3.5 h-3.5 text-muted-foreground" />
        <span>{locale === 'gu' ? 'ગુજરાતી' : 'English'}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem
          onClick={() => handleLocaleChange('en')}
          className={`text-xs cursor-pointer ${locale === 'en' ? 'font-semibold text-primary' : ''}`}
        >
          English
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => handleLocaleChange('gu')}
          className={`text-xs cursor-pointer ${locale === 'gu' ? 'font-semibold text-primary' : ''}`}
        >
          ગુજરાતી
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

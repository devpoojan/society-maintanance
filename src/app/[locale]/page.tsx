import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, ShieldCheck, Wallet, Receipt, Users, ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <HomeContent />;
}

function HomeContent() {
  const t = useTranslations('common');
  const tNav = useTranslations('nav');
  const tAuth = useTranslations('auth');
  const tDash = useTranslations('dashboard');

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/10 selection:text-primary">
      {/* Top Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-foreground tracking-tight leading-tight">
                {t('appName')}
              </h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                {t('appTagline')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/login">
              <Button size="sm" className="font-medium gap-1.5 shadow-sm">
                <span>{tNav('login')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 flex flex-col justify-center">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <Badge variant="outline" className="px-3 py-1 text-xs font-medium border-primary/20 bg-primary/5 text-primary">
            PWA Enabled & Bilingual (EN / GU)
          </Badge>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground">
            {t('appName')}
          </h2>

          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            {t('appTagline')} — Designed for residential societies with transparent maintenance billing, immutable financial ledger tracking, and instant PDF receipts.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link href="/login">
              <Button size="lg" className="px-8 shadow-md font-medium text-base gap-2">
                <span>{tNav('login')}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/admin/dashboard">
              <Button size="lg" variant="outline" className="px-6 font-medium text-base border-border bg-card hover:bg-muted/50">
                <span>Admin Dashboard</span>
              </Button>
            </Link>
            <Link href="/member/dashboard">
              <Button size="lg" variant="outline" className="px-6 font-medium text-base border-border bg-card hover:bg-muted/50">
                <span>Member Dashboard</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-16 md:mt-24">
          <Card className="border border-border shadow-xs hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-primary flex items-center justify-center mb-2">
                <Wallet className="w-5 h-5" />
              </div>
              <CardTitle className="text-base font-semibold">{tDash('overview')}</CardTitle>
              <CardDescription className="text-xs">
                Accurate ledger with integer paise accuracy and zero floating-point discrepancies.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border border-border shadow-xs hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="w-10 h-10 rounded-lg bg-green-50 text-green-600 flex items-center justify-center mb-2">
                <Receipt className="w-5 h-5" />
              </div>
              <CardTitle className="text-base font-semibold">{tNav('bills')}</CardTitle>
              <CardDescription className="text-xs">
                Category-based automatic monthly billing with idempotent scheduled job triggers.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border border-border shadow-xs hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-2">
                <Users className="w-5 h-5" />
              </div>
              <CardTitle className="text-base font-semibold">{tNav('members')}</CardTitle>
              <CardDescription className="text-xs">
                Owner-only portal with personal maintenance timeline and one-click receipt downloads.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border border-border shadow-xs hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center mb-2">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <CardTitle className="text-base font-semibold">Security & Audit</CardTitle>
              <CardDescription className="text-xs">
                Compensating reversal entries, immutable audit logs, and strict role authorization.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} {t('appName')}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Asia/Kolkata</span>
            <span>•</span>
            <span>Single Society Edition</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

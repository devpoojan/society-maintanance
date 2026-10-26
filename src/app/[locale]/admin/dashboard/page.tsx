'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { AppNavbar } from '@/components/layout/AppNavbar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/formatting/currency';
import {
  Wallet,
  TrendingUp,
  Receipt,
  AlertCircle,
  FileText,
  CreditCard,
  PlusCircle,
  RefreshCw,
  Building,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { toast } from 'sonner';

interface AdminDashboardData {
  societyName: string;
  currentPeriod: string;
  metrics: {
    availableBalancePaise: number;
    totalFlats: number;
    overdueFlatsCount: number;
    billedThisMonthPaise: number;
    collectedThisMonthPaise: number;
    expensesThisMonthPaise: number;
    totalOutstandingPaise: number;
    advanceBalancePaise: number;
  };
  trendData: Array<{
    month: string;
    period: string;
    collectedRupees: number;
    expensesRupees: number;
  }>;
  expenseCategoriesData: Array<{
    name: string;
    amountRupees: number;
  }>;
  recentPayments: Array<{
    id: string;
    flatNumber: string;
    blockName?: string;
    payerName: string;
    amountPaise: number;
    paymentMode: string;
    paymentDate: string;
    receiptNumber: string;
    status: string;
  }>;
}

const PIE_COLORS = ['#2563EB', '#0D9488', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#64748B'];

export default function AdminDashboardPage() {
  const locale = useLocale();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingBills, setGeneratingBills] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/dashboard/admin');
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        toast.error(json.error || 'Failed to load dashboard.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error loading dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleGenerateBills = async () => {
    if (!data?.currentPeriod) return;
    try {
      setGeneratingBills(true);
      const res = await fetch('/api/billing/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ billingPeriod: data.currentPeriod }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message || 'Bills generated successfully.');
        await fetchDashboardData();
      } else {
        toast.error(json.error || 'Failed to generate bills.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error triggering billing run.');
    } finally {
      setGeneratingBills(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 text-blue-600 animate-spin mx-auto mb-2" />
          <p className="text-slate-600 text-sm font-medium">
            {locale === 'gu' ? 'ડેશબોર્ડ લોડ થઈ રહ્યું છે...' : 'Loading dashboard...'}
          </p>
        </div>
      </div>
    );
  }

  const metrics = data?.metrics;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AppNavbar societyName={data?.societyName} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Header & Actions Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {locale === 'gu' ? 'નાણાકીય વિહંગાવલોકન' : 'Financial Dashboard'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {locale === 'gu' ? 'બિલિંગ મહિનો:' : 'Active Billing Period:'}{' '}
              <span className="font-semibold text-slate-800">{data?.currentPeriod}</span> &bull;{' '}
              {metrics?.totalFlats} {locale === 'gu' ? 'સક્રિય ફ્લેટ્સ' : 'Active Flats'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={handleGenerateBills}
              disabled={generatingBills}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${generatingBills ? 'animate-spin' : ''}`} />
              {generatingBills
                ? locale === 'gu'
                  ? 'બિલ બની રહ્યા છે...'
                  : 'Generating Bills...'
                : locale === 'gu'
                ? 'આ મહિનાના બિલ બનાવો'
                : 'Generate Monthly Bills'}
            </Button>
            <Button
              onClick={fetchDashboardData}
              variant="outline"
              size="sm"
              className="text-xs text-slate-700 border-slate-200"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              {locale === 'gu' ? 'રીફ્રેશ' : 'Refresh'}
            </Button>
          </div>
        </div>

        {/* Primary KPI Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Card 1: Available Cash Balance */}
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50/60 to-white shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-blue-900">
                {locale === 'gu' ? 'હાજર સિલક રકમ' : 'Available Balance'}
              </CardTitle>
              <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <Wallet className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-blue-700">
                {formatCurrency(metrics?.availableBalancePaise || 0)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {locale === 'gu' ? 'રોકડ + બેંક કુલ ઉપલબ્ધ ભંડોળ' : 'Combined Cash & Bank liquidity'}
              </p>
            </CardContent>
          </Card>

          {/* Card 2: Collected This Month */}
          <Card className="border-slate-200 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-slate-700">
                {locale === 'gu' ? 'ચાલુ મહિનાની વસૂલાત' : 'Collected This Month'}
              </CardTitle>
              <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                <TrendingUp className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-slate-900">
                {formatCurrency(metrics?.collectedThisMonthPaise || 0)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {locale === 'gu' ? 'ચાલુ મહિનામાં પ્રાપ્ત થયેલ આવક' : 'Cash collected in current month'}
              </p>
            </CardContent>
          </Card>

          {/* Card 3: Total Outstanding Dues */}
          <Card className="border-amber-200 bg-amber-50/30 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-amber-900">
                {locale === 'gu' ? 'કુલ બાકી રકમ' : 'Total Outstanding Dues'}
              </CardTitle>
              <div className="w-9 h-9 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs">
                <AlertCircle className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-amber-700">
                {formatCurrency(metrics?.totalOutstandingPaise || 0)}
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <Badge variant="outline" className="text-amber-800 bg-amber-100 text-[10px] px-1.5 py-0 border-amber-300">
                  {metrics?.overdueFlatsCount} {locale === 'gu' ? 'બાકી ફ્લેટ' : 'Overdue Flats'}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Card 4: Billed This Month */}
          <Card className="border-slate-200 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-slate-700">
                {locale === 'gu' ? 'ચાલુ મહિને જનરેટ કરેલ બિલ' : 'Billed This Month'}
              </CardTitle>
              <div className="w-9 h-9 rounded-lg bg-slate-700 text-white flex items-center justify-center shadow-xs">
                <Receipt className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-slate-900">
                {formatCurrency(metrics?.billedThisMonthPaise || 0)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {locale === 'gu' ? 'નિયમિત માસિક મેન્ટેનન્સ રકમ' : 'Regular billed maintenance'}
              </p>
            </CardContent>
          </Card>

          {/* Card 5: Expenses This Month */}
          <Card className="border-slate-200 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-slate-700">
                {locale === 'gu' ? 'ચાલુ મહિનાનો ખર્ચ' : 'Expenses This Month'}
              </CardTitle>
              <div className="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center shadow-xs">
                <CreditCard className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-slate-900">
                {formatCurrency(metrics?.expensesThisMonthPaise || 0)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {locale === 'gu' ? 'વેન્ડર, બિલ અને પગાર ચૂકવણી' : 'Vendor payouts & utility bills'}
              </p>
            </CardContent>
          </Card>

          {/* Card 6: Advance Maintenance Balances */}
          <Card className="border-slate-200 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-slate-700">
                {locale === 'gu' ? 'કુલ એડવાન્સ રકમ' : 'Advance Balances'}
              </CardTitle>
              <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                <FileText className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-slate-900">
                {formatCurrency(metrics?.advanceBalancePaise || 0)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {locale === 'gu' ? 'સભ્યો પાસે જમા એડવાન્સ ક્રેડિટ' : 'Unapplied advance maintenance credit'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trend Bar Chart */}
          <Card className="lg:col-span-2 border-slate-200 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-bold text-slate-900">
                {locale === 'gu' ? 'છેલ્લા ૬ મહિનાનો રોકડ પ્રવાહ (વસૂલાત vs ખર્ચ)' : '6-Month Cash Flow Trend'}
              </CardTitle>
              <CardDescription className="text-xs">
                {locale === 'gu' ? 'માસિક આવક અને ખર્ચની તુલના' : 'Monthly comparison of collections and expense disbursements (in ₹)'}
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.trendData || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                    contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #E2E8F0' }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="collectedRupees" name={locale === 'gu' ? 'વસૂલાત (₹)' : 'Collections (₹)'} fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expensesRupees" name={locale === 'gu' ? 'ખર્ચ (₹)' : 'Expenses (₹)'} fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Expense Categories Breakdown */}
          <Card className="border-slate-200 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-bold text-slate-900">
                {locale === 'gu' ? 'ખર્ચ કેટેગરી વિભાજન' : 'Expense Breakdown'}
              </CardTitle>
              <CardDescription className="text-xs">
                {locale === 'gu' ? 'ચાલુ મહિના મુજબ કેટેગરીવાર ખર્ચ' : 'Current month distribution'}
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72 flex flex-col justify-center items-center">
              {data?.expenseCategoriesData && data.expenseCategoriesData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.expenseCategoriesData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="amountRupees"
                      nameKey="name"
                    >
                      {data.expenseCategoriesData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                      contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #E2E8F0' }}
                    />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-xs text-slate-400">
                  {locale === 'gu' ? 'ચાલુ મહિને કોઈ ખર્ચ નોંધાયેલ નથી' : 'No expenses recorded this month'}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions Feed */}
        <Card className="border-slate-200 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">
                {locale === 'gu' ? 'તાજેતરની ચુકવણીઓ' : 'Recent Payments'}
              </CardTitle>
              <CardDescription className="text-xs">
                {locale === 'gu' ? 'છેલ્લે પુષ્ટિ થયેલ મેન્ટેનન્સ ચુકવણીઓ' : 'Latest confirmed payments and issued receipts'}
              </CardDescription>
            </div>
            <Link
              href={`/${locale}/admin/dashboard`}
              className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
            >
              {locale === 'gu' ? 'બધા જુઓ' : 'View All'} &rarr;
            </Link>
          </CardHeader>
          <CardContent>
            {data?.recentPayments && data.recentPayments.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase font-semibold">
                      <th className="py-2.5 px-3">Flat</th>
                      <th className="py-2.5 px-3">Payer</th>
                      <th className="py-2.5 px-3">Receipt No</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Mode</th>
                      <th className="py-2.5 px-3 text-right">Amount</th>
                      <th className="py-2.5 px-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentPayments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {p.flatNumber} {p.blockName ? `(${p.blockName})` : ''}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{p.payerName}</td>
                        <td className="py-2.5 px-3 font-mono text-blue-600">{p.receiptNumber}</td>
                        <td className="py-2.5 px-3 text-slate-500">{p.paymentDate}</td>
                        <td className="py-2.5 px-3">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            {p.paymentMode}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900">
                          {formatCurrency(p.amountPaise)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <Link
                            href={`/${locale}/receipts/${p.receiptNumber}`}
                            target="_blank"
                            className="text-blue-600 hover:text-blue-800 font-medium inline-flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" />
                            {locale === 'gu' ? 'રસીદ' : 'Receipt'}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-center py-8 text-xs text-slate-400">
                {locale === 'gu' ? 'કોઈ તાજેતરની ચુકવણી નથી' : 'No recent payments found'}
              </p>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

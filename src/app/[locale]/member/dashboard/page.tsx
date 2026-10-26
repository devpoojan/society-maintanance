'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { AppNavbar } from '@/components/layout/AppNavbar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatCurrency } from '@/lib/formatting/currency';
import {
  Wallet,
  Calendar,
  CreditCard,
  FileText,
  AlertCircle,
  Home,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';

interface MemberDashboardData {
  ownedFlats: Array<{ id: string; flatNumber: string; blockName?: string }>;
  activeFlat: {
    id: string;
    flatNumber: string;
    blockName?: string;
    categoryName?: string;
    ownerName?: string;
  } | null;
  metrics: {
    outstandingDuesPaise: number;
    advanceBalancePaise: number;
    lastPaymentDate: string | null;
    lastPaymentAmountPaise: number;
  };
  bills: Array<{
    id: string;
    billingPeriod: string;
    baseAmountPaise: number;
    penaltyAmountPaise: number;
    totalAmountPaise: number;
    paidAmountPaise: number;
    outstandingAmountPaise: number;
    dueDate: string;
    status: string;
  }>;
  specialCharges: Array<{
    id: string;
    chargeTitle: string;
    amountPaise: number;
    paidAmountPaise: number;
    outstandingAmountPaise: number;
    dueDate: string;
    status: string;
  }>;
  payments: Array<{
    id: string;
    amountPaise: number;
    paymentMode: string;
    paymentDate: string;
    receiptNumber: string;
    status: string;
  }>;
}

export default function MemberDashboardPage() {
  const locale = useLocale();
  const [data, setData] = useState<MemberDashboardData | null>(null);
  const [selectedFlatId, setSelectedFlatId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMemberData = async (flatId?: string) => {
    try {
      setLoading(true);
      const url = flatId
        ? `/api/dashboard/member?flatId=${encodeURIComponent(flatId)}`
        : '/api/dashboard/member';
      const res = await fetch(url);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
        if (!selectedFlatId && json.data.activeFlat) {
          setSelectedFlatId(json.data.activeFlat.id);
        }
      } else {
        toast.error(json.error || 'Failed to load member dashboard.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error loading dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMemberData();
  }, []);

  const handleFlatChange = (fId: string) => {
    setSelectedFlatId(fId);
    fetchMemberData(fId);
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 text-blue-600 animate-spin mx-auto mb-2" />
          <p className="text-slate-600 text-sm font-medium">
            {locale === 'gu' ? 'મેમ્બર ડેશબોર્ડ લોડ થઈ રહ્યું છે...' : 'Loading Member Dashboard...'}
          </p>
        </div>
      </div>
    );
  }

  const activeFlat = data?.activeFlat;
  const metrics = data?.metrics;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AppNavbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome & Multi-flat Switcher Header */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                <Home className="w-5 h-5" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">
                {locale === 'gu' ? 'સ્વાગત છે,' : 'Welcome,'} {activeFlat?.ownerName || 'Resident'}
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-1 pl-9">
              {locale === 'gu' ? 'ફ્લેટ નંબર:' : 'Flat:'}{' '}
              <span className="font-semibold text-slate-800">
                {activeFlat?.flatNumber} {activeFlat?.blockName ? `(Wing ${activeFlat.blockName})` : ''}
              </span>{' '}
              &bull; {activeFlat?.categoryName || 'Standard'}
            </p>
          </div>

          {/* Multi-flat switcher if owner has > 1 flat */}
          {data?.ownedFlats && data.ownedFlats.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">
                {locale === 'gu' ? 'ફ્લેટ પસંદ કરો:' : 'Select Flat:'}
              </span>
              <select
                value={selectedFlatId || ''}
                onChange={(e) => handleFlatChange(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {data.ownedFlats.map((f) => (
                  <option key={f.id} value={f.id}>
                    Flat {f.flatNumber} {f.blockName ? `(Wing ${f.blockName})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Member KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {/* Card 1: Outstanding Due */}
          <Card className={`border shadow-xs ${metrics?.outstandingDuesPaise ? 'border-amber-300 bg-amber-50/40' : 'border-emerald-200 bg-emerald-50/30'}`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                {locale === 'gu' ? 'કુલ બાકી રકમ' : 'Outstanding Balance'}
              </CardTitle>
              {metrics?.outstandingDuesPaise ? (
                <AlertCircle className="w-4 h-4 text-amber-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold font-mono ${metrics?.outstandingDuesPaise ? 'text-amber-700' : 'text-emerald-700'}`}>
                {formatCurrency(metrics?.outstandingDuesPaise || 0)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {metrics?.outstandingDuesPaise
                  ? locale === 'gu'
                    ? 'મેન્ટેનન્સ અને અન્ય બાકી લેણાં'
                    : 'Unpaid bills & extra charges'
                  : locale === 'gu'
                  ? 'કોઈ બાકી લેણાં નથી!'
                  : 'All dues are fully settled!'}
              </p>
            </CardContent>
          </Card>

          {/* Card 2: Advance Credit Balance */}
          <Card className="border-slate-200 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                {locale === 'gu' ? 'એડવાન્સ જમા રકમ' : 'Advance Credit'}
              </CardTitle>
              <Wallet className="w-4 h-4 text-indigo-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-indigo-700">
                {formatCurrency(metrics?.advanceBalancePaise || 0)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {locale === 'gu' ? 'ભવિષ્યના બિલ સામે જમા રકમ' : 'Available for upcoming bills'}
              </p>
            </CardContent>
          </Card>

          {/* Card 3: Last Payment Details */}
          <Card className="border-slate-200 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                {locale === 'gu' ? 'છેલ્લી ચુકવણી' : 'Last Payment'}
              </CardTitle>
              <Calendar className="w-4 h-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-slate-900">
                {metrics?.lastPaymentAmountPaise ? formatCurrency(metrics.lastPaymentAmountPaise) : '₹0.00'}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {metrics?.lastPaymentDate
                  ? `${locale === 'gu' ? 'તારીખ:' : 'Paid on:'} ${metrics.lastPaymentDate}`
                  : locale === 'gu'
                  ? 'હજી કોઈ ચુકવણી નોંધાયેલ નથી'
                  : 'No payment recorded yet'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Interactive Tabs for Bills, Payments & Special Charges */}
        <Tabs defaultValue="bills" className="space-y-4">
          <TabsList className="bg-white border border-slate-200 p-1">
            <TabsTrigger value="bills" className="text-xs font-medium gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {locale === 'gu' ? 'મેન્ટેનન્સ બિલો' : 'Monthly Bills'}
            </TabsTrigger>
            <TabsTrigger value="payments" className="text-xs font-medium gap-1.5">
              <CreditCard className="w-3.5 h-3.5" />
              {locale === 'gu' ? 'ચુકવણી ઇતિહાસ' : 'Payment History'}
            </TabsTrigger>
            <TabsTrigger value="charges" className="text-xs font-medium gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              {locale === 'gu' ? 'વિશેષ ચાર્જ' : 'Special Charges'}
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Bills Timeline */}
          <TabsContent value="bills">
            <Card className="border-slate-200 shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold text-slate-900">
                  {locale === 'gu' ? 'મેન્ટેનન્સ બિલિંગ સમયરેખા' : 'Maintenance Bills Timeline'}
                </CardTitle>
                <CardDescription className="text-xs">
                  {locale === 'gu' ? 'તમારા ફ્લેટના તમામ માસિક બિલોની વિગત' : 'History of generated maintenance bills and dues'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data?.bills && data.bills.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 uppercase font-semibold">
                          <th className="py-2.5 px-3">Period</th>
                          <th className="py-2.5 px-3 text-right">Base Maintenance</th>
                          <th className="py-2.5 px-3 text-right">Late Penalty</th>
                          <th className="py-2.5 px-3 text-right">Total Bill</th>
                          <th className="py-2.5 px-3 text-right">Outstanding</th>
                          <th className="py-2.5 px-3">Due Date</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.bills.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3 px-3 font-semibold text-slate-900 font-mono">
                              {b.billingPeriod}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-slate-700">
                              {formatCurrency(b.baseAmountPaise)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-rose-600">
                              {b.penaltyAmountPaise > 0 ? formatCurrency(b.penaltyAmountPaise) : '-'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                              {formatCurrency(b.totalAmountPaise)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-bold text-amber-700">
                              {formatCurrency(b.outstandingAmountPaise)}
                            </td>
                            <td className="py-3 px-3 text-slate-500">{b.dueDate}</td>
                            <td className="py-3 px-3 text-center">
                              <Badge
                                variant={
                                  b.status === 'PAID'
                                    ? 'secondary'
                                    : b.status === 'OVERDUE'
                                    ? 'destructive'
                                    : 'outline'
                                }
                                className="text-[10px] px-2 py-0.5"
                              >
                                {b.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-center py-8 text-xs text-slate-400">
                    {locale === 'gu' ? 'કોઈ બિલ મળ્યું નથી' : 'No bills found for this flat'}
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: Payment History */}
          <TabsContent value="payments">
            <Card className="border-slate-200 shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold text-slate-900">
                  {locale === 'gu' ? 'ચુકવણી ઇતિહાસ અને રસીદો' : 'Payment History & Receipts'}
                </CardTitle>
                <CardDescription className="text-xs">
                  {locale === 'gu' ? 'તમારા ફ્લેટ દ્વારા કરવામાં આવેલી તમામ ચુકવણીઓ' : 'Confirmed payments and viewable PDF receipts'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data?.payments && data.payments.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 uppercase font-semibold">
                          <th className="py-2.5 px-3">Receipt Number</th>
                          <th className="py-2.5 px-3">Payment Date</th>
                          <th className="py-2.5 px-3">Mode</th>
                          <th className="py-2.5 px-3 text-right">Amount Paid</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                          <th className="py-2.5 px-3 text-center">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.payments.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3 px-3 font-mono font-semibold text-blue-600">
                              {p.receiptNumber}
                            </td>
                            <td className="py-3 px-3 text-slate-600">{p.paymentDate}</td>
                            <td className="py-3 px-3">
                              <Badge variant="outline" className="text-[10px]">
                                {p.paymentMode}
                              </Badge>
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                              {formatCurrency(p.amountPaise)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <Badge
                                variant={p.status === 'POSTED' ? 'secondary' : 'destructive'}
                                className="text-[10px]"
                              >
                                {p.status}
                              </Badge>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <Link
                                href={`/${locale}/receipts/${p.receiptNumber}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-semibold"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                {locale === 'gu' ? 'રસીદ જુઓ' : 'View Receipt'}
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-center py-8 text-xs text-slate-400">
                    {locale === 'gu' ? 'કોઈ ચુકવણી નોંધાયેલ નથી' : 'No payments recorded yet'}
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: Special Charges */}
          <TabsContent value="charges">
            <Card className="border-slate-200 shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold text-slate-900">
                  {locale === 'gu' ? 'વિશેષ ચાર્જ અને વધારાની આકારણી' : 'Special Charges & Assessments'}
                </CardTitle>
                <CardDescription className="text-xs">
                  {locale === 'gu' ? 'લિફ્ટ રીપેર, કલર કામ અથવા તહેવાર ફંડ' : 'One-time society maintenance or repair funds'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data?.specialCharges && data.specialCharges.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 uppercase font-semibold">
                          <th className="py-2.5 px-3">Charge Title</th>
                          <th className="py-2.5 px-3 text-right">Assessed Amount</th>
                          <th className="py-2.5 px-3 text-right">Paid</th>
                          <th className="py-2.5 px-3 text-right">Outstanding</th>
                          <th className="py-2.5 px-3">Due Date</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.specialCharges.map((sc) => (
                          <tr key={sc.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3 px-3 font-semibold text-slate-900">
                              {sc.chargeTitle}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-slate-700">
                              {formatCurrency(sc.amountPaise)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-emerald-600">
                              {formatCurrency(sc.paidAmountPaise)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-bold text-amber-700">
                              {formatCurrency(sc.outstandingAmountPaise)}
                            </td>
                            <td className="py-3 px-3 text-slate-500">{sc.dueDate}</td>
                            <td className="py-3 px-3 text-center">
                              <Badge
                                variant={sc.status === 'PAID' ? 'secondary' : 'outline'}
                                className="text-[10px]"
                              >
                                {sc.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-center py-8 text-xs text-slate-400">
                    {locale === 'gu' ? 'કોઈ વિશેષ ચાર્જ નથી' : 'No special charges assessed for this flat'}
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

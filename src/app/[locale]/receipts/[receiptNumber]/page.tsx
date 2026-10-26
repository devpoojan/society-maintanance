'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/formatting/currency';
import { formatAmountInWords } from '@/lib/formatting/words';
import { Printer, ArrowLeft, AlertTriangle } from 'lucide-react';
import { ReceiptRecord } from '@/types/payment';

interface ReceiptData {
  receipt: ReceiptRecord;
  society: {
    societyName: string;
    address?: string;
    city?: string;
    pincode?: string;
    contactNumber?: string;
    logoUrl?: string;
  } | null;
}

export default function ReceiptPrintPage() {
  const params = useParams();
  const router = useRouter();
  const locale = useLocale();
  const receiptNumber = params.receiptNumber as string;

  const [data, setData] = useState<ReceiptData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchReceipt() {
      try {
        const res = await fetch(`/api/receipts/${encodeURIComponent(receiptNumber)}`);
        const json = await res.json();
        if (!json.success) {
          setError(json.error || 'Failed to load receipt.');
        } else {
          setData(json);
        }
      } catch (err: any) {
        setError(err.message || 'Error loading receipt.');
      } finally {
        setLoading(false);
      }
    }
    fetchReceipt();
  }, [receiptNumber]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600 font-medium">
          {locale === 'gu' ? 'રસીદ લોડ થઈ રહી છે...' : 'Loading receipt...'}
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-6 rounded-lg shadow-sm max-w-md w-full text-center">
          <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800 mb-2">
            {locale === 'gu' ? 'રસીદ મળી નથી' : 'Receipt Not Found'}
          </h2>
          <p className="text-sm text-slate-600 mb-4">{error || 'Receipt does not exist or access denied.'}</p>
          <Button onClick={() => router.back()} variant="outline" className="w-full">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {locale === 'gu' ? 'પાછા જાઓ' : 'Go Back'}
          </Button>
        </div>
      </div>
    );
  }

  const { receipt, society } = data;
  const isCancelled = receipt.status === 'CANCELLED';

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 print:p-0 print:bg-white">
      {/* Top action toolbar (hidden on print) */}
      <div className="max-w-3xl mx-auto mb-4 flex items-center justify-between no-print">
        <Button onClick={() => router.back()} variant="outline" size="sm">
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          {locale === 'gu' ? 'પાછા જાઓ' : 'Back'}
        </Button>
        <Button onClick={() => window.print()} className="bg-blue-600 hover:bg-blue-700 text-white" size="sm">
          <Printer className="h-4 w-4 mr-1.5" />
          {locale === 'gu' ? 'પ્રિન્ટ / PDF તરીકે સાચવો' : 'Print / Save as PDF'}
        </Button>
      </div>

      {/* A4 Printable Receipt Card */}
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-lg shadow-sm print:shadow-none print:border-none p-8 relative">
        {/* Watermark if Cancelled */}
        {isCancelled && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 z-10">
            <span className="text-7xl font-extrabold text-red-600 transform -rotate-30 tracking-widest border-8 border-red-600 px-8 py-4 rounded-xl">
              CANCELLED
            </span>
          </div>
        )}

        {/* Header */}
        <div className="border-b border-slate-300 pb-6 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                {society?.societyName || 'Residential Society'}
              </h1>
              {society?.address && (
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  {society.address}
                  {society.city ? `, ${society.city}` : ''}
                  {society.pincode ? ` - ${society.pincode}` : ''}
                </p>
              )}
              {society?.contactNumber && (
                <p className="text-xs text-slate-500 mt-0.5">Phone: {society.contactNumber}</p>
              )}
            </div>
            <div className="text-right">
              <span className="inline-block bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold px-2.5 py-1 rounded">
                {locale === 'gu' ? 'મેન્ટેનન્સ રસીદ' : 'MAINTENANCE RECEIPT'}
              </span>
              <p className="text-sm font-mono font-bold text-slate-800 mt-2">{receipt.receiptNumber}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {locale === 'gu' ? 'તારીખ' : 'Date'}: {receipt.paymentDate}
              </p>
            </div>
          </div>
        </div>

        {/* Member & Flat Metadata */}
        <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border border-slate-200 mb-6 text-sm">
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
              {locale === 'gu' ? 'ફ્લેટ / વિંગ' : 'Flat / Wing'}
            </p>
            <p className="text-base font-bold text-slate-900 mt-0.5">
              {receipt.flatNumber} {receipt.blockName ? `(Wing ${receipt.blockName})` : ''}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
              {locale === 'gu' ? 'ચુકવનારનું નામ' : 'Received With Thanks From'}
            </p>
            <p className="text-base font-bold text-slate-900 mt-0.5">{receipt.payerName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
              {locale === 'gu' ? 'ચુકવણી પદ્ધતિ' : 'Payment Mode'}
            </p>
            <p className="font-medium text-slate-800 mt-0.5">
              {receipt.paymentMode} {receipt.referenceNumber ? `(${receipt.referenceNumber})` : ''}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
              {locale === 'gu' ? 'સ્થિતિ' : 'Receipt Status'}
            </p>
            <p
              className={`font-semibold mt-0.5 ${
                isCancelled ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {isCancelled ? 'CANCELLED / REVERSED' : 'CONFIRMED'}
            </p>
          </div>
        </div>

        {/* Allocations Table */}
        <div className="mb-6">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-300 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-2.5 px-2">#</th>
                <th className="py-2.5 px-2">{locale === 'gu' ? 'વિગત' : 'Description'}</th>
                <th className="py-2.5 px-2">{locale === 'gu' ? 'પ્રકાર' : 'Type'}</th>
                <th className="py-2.5 px-2 text-right">{locale === 'gu' ? 'રકમ' : 'Amount'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {receipt.allocationsSummary.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 px-2 text-slate-400 text-xs">{idx + 1}</td>
                  <td className="py-3 px-2 text-slate-800 font-medium">{item.description}</td>
                  <td className="py-3 px-2 text-slate-500 text-xs uppercase">{item.targetType}</td>
                  <td className="py-3 px-2 text-right font-mono font-semibold text-slate-900">
                    {formatCurrency(item.amountPaise)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-800 font-bold text-base">
                <td colSpan={3} className="py-3 px-2 text-slate-900 text-right">
                  {locale === 'gu' ? 'કુલ ચૂકવેલ રકમ:' : 'Total Amount Received:'}
                </td>
                <td className="py-3 px-2 text-right text-blue-700 font-mono text-lg">
                  {formatCurrency(receipt.amountPaise)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Amount in words */}
        <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-md mb-8 text-xs text-slate-700">
          <span className="font-semibold text-slate-900 mr-1.5">
            {locale === 'gu' ? 'શબ્દોમાં રકમ:' : 'Amount in Words:'}
          </span>
          <span className="italic">{formatAmountInWords(receipt.amountPaise, locale)}</span>
        </div>

        {/* Signatures & Footer */}
        <div className="pt-8 border-t border-slate-200 flex justify-between items-end text-xs text-slate-500">
          <div>
            <p>This is a computer generated receipt.</p>
            <p className="mt-0.5">Society Management System</p>
          </div>
          <div className="text-center">
            <div className="border-b border-slate-400 w-44 mb-1.5 pb-8"></div>
            <p className="font-medium text-slate-700">
              {locale === 'gu' ? 'અધિકૃત સહી' : 'Authorized Signatory'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

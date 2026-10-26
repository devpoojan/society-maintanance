'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import {
  Building2,
  Layers,
  Users,
  Wallet,
  Calendar,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Download,
  Upload,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { formatCurrency, toPaise } from '@/lib/formatting/currency';

interface CategoryItem {
  id: string;
  name: string;
  monthlyAmountRupees: number;
}

interface FlatItem {
  blockName?: string;
  flatNumber: string;
  categoryName: string;
  ownerName: string;
  ownerMobile: string;
  ownerEmail?: string;
  openingDueRupees?: number;
}

export default function SetupWizardPage() {
  const t = useTranslations('common');
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1: Society Info
  const [societyName, setSocietyName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  // Step 2: Structure
  const [wingsEnabled, setWingsEnabled] = useState(true);
  const [blocks, setBlocks] = useState<string[]>(['A', 'B']);
  const [newBlockInput, setNewBlockInput] = useState('');
  const [categories, setCategories] = useState<CategoryItem[]>([
    { id: '1', name: '1 BHK', monthlyAmountRupees: 800 },
    { id: '2', name: '2 BHK', monthlyAmountRupees: 1200 },
    { id: '3', name: '3 BHK', monthlyAmountRupees: 1600 },
  ]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatAmount, setNewCatAmount] = useState('');

  // Step 3: Flats & Members
  const [flats, setFlats] = useState<FlatItem[]>([
    { blockName: 'A', flatNumber: '101', categoryName: '2 BHK', ownerName: 'Ramesh Patel', ownerMobile: '9876543210', openingDueRupees: 0 },
    { blockName: 'A', flatNumber: '102', categoryName: '2 BHK', ownerName: 'Pooja Shah', ownerMobile: '9825012345', openingDueRupees: 1200 },
    { blockName: 'B', flatNumber: '201', categoryName: '3 BHK', ownerName: 'Suresh Mehta', ownerMobile: '9909012345', openingDueRupees: 0 },
  ]);
  const [manualFlat, setManualFlat] = useState<FlatItem>({
    blockName: 'A',
    flatNumber: '',
    categoryName: '2 BHK',
    ownerName: '',
    ownerMobile: '',
    openingDueRupees: 0,
  });
  const [importingFile, setImportingFile] = useState(false);

  // Step 4: Opening Balances
  const [openingDate, setOpeningDate] = useState(new Date().toISOString().split('T')[0]);
  const [openingCash, setOpeningCash] = useState('25000');
  const [openingBank, setOpeningBank] = useState('150000');

  // Step 5: Billing Settings
  const [billingDay, setBillingDay] = useState(1);
  const [dueDay, setDueDay] = useState(10);
  const [latePenaltyEnabled, setLatePenaltyEnabled] = useState(true);
  const [penaltyType, setPenaltyType] = useState<'FIXED' | 'PERCENTAGE'>('FIXED');
  const [penaltyValue, setPenaltyValue] = useState(100);
  const [gracePeriodDays, setGracePeriodDays] = useState(5);

  // Check setup status on load
  useEffect(() => {
    async function checkSetup() {
      try {
        const res = await fetch('/api/society/config');
        if (res.ok) {
          const data = await res.json();
          if (data.isSetupCompleted) {
            router.push('/admin/dashboard');
          }
        }
      } catch (e) {
        console.error(e);
      }
    }
    checkSetup();
  }, [router]);

  // Step validations
  const validateStep = (currentStep: number): boolean => {
    setErrorMsg(null);
    if (currentStep === 1) {
      if (!societyName.trim()) {
        setErrorMsg('Society name is required');
        return false;
      }
    }
    if (currentStep === 2) {
      if (wingsEnabled && blocks.length === 0) {
        setErrorMsg('Please add at least one wing/block, or disable wings.');
        return false;
      }
      if (categories.length === 0) {
        setErrorMsg('Please configure at least one maintenance category.');
        return false;
      }
    }
    if (currentStep === 3) {
      if (flats.length === 0) {
        setErrorMsg('Please add at least one flat with owner details.');
        return false;
      }
    }
    if (currentStep === 4) {
      if (!openingDate) {
        setErrorMsg('Opening financial date is required.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((prev) => Math.min(prev + 1, 6));
    }
  };

  const handleBack = () => {
    setErrorMsg(null);
    setStep((prev) => Math.max(prev - 1, 1));
  };

  // Add block
  const handleAddBlock = () => {
    const trimmed = newBlockInput.trim().toUpperCase();
    if (trimmed && !blocks.includes(trimmed)) {
      setBlocks([...blocks, trimmed]);
      setNewBlockInput('');
    }
  };

  const handleRemoveBlock = (blockToRemove: string) => {
    setBlocks(blocks.filter((b) => b !== blockToRemove));
  };

  // Add category
  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    const amount = Number(newCatAmount) || 0;
    setCategories([
      ...categories,
      { id: Date.now().toString(), name: newCatName.trim(), monthlyAmountRupees: amount },
    ]);
    setNewCatName('');
    setNewCatAmount('');
  };

  const handleRemoveCategory = (id: string) => {
    setCategories(categories.filter((c) => c.id !== id));
  };

  // Add Flat Manually
  const handleAddFlatManual = () => {
    if (!manualFlat.flatNumber.trim() || !manualFlat.ownerName.trim() || !manualFlat.ownerMobile.trim()) {
      setErrorMsg('Flat number, owner name, and owner mobile number are required.');
      return;
    }
    setFlats([...flats, { ...manualFlat }]);
    setManualFlat({
      blockName: blocks[0] || '',
      flatNumber: '',
      categoryName: categories[0]?.name || '2 BHK',
      ownerName: '',
      ownerMobile: '',
      openingDueRupees: 0,
    });
    setErrorMsg(null);
  };

  // Excel Upload Handler
  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportingFile(true);
    setErrorMsg(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('wingsEnabled', String(wingsEnabled));
    formData.append('categories', JSON.stringify(categories.map((c) => c.name)));

    try {
      const res = await fetch('/api/flats/import-preview', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to parse Excel file');
      } else {
        const importedFlats: FlatItem[] = data.rows
          .filter((r: any) => r.isValid)
          .map((r: any) => ({
            blockName: r.blockName,
            flatNumber: r.flatNumber,
            categoryName: r.categoryName,
            ownerName: r.ownerName,
            ownerMobile: r.ownerMobile,
            ownerEmail: r.ownerEmail,
            openingDueRupees: r.openingDueRupees,
          }));

        if (importedFlats.length > 0) {
          setFlats(importedFlats);
        }
        if (data.invalidCount > 0) {
          setErrorMsg(`Imported ${data.validCount} valid flats. Skipped ${data.invalidCount} rows with errors.`);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error uploading file');
    } finally {
      setImportingFile(false);
    }
  };

  // Final Confirmation & Activation
  const handleActivateSociety = async () => {
    setSubmitting(true);
    setErrorMsg(null);

    const payload = {
      societyInfo: {
        name: societyName,
        address,
        city,
        state: stateName,
        pincode,
        contactNumber,
        contactEmail,
      },
      structure: {
        wingsEnabled,
        blocks: wingsEnabled ? blocks : [],
        categories: categories.map((c) => ({ name: c.name, monthlyAmountRupees: c.monthlyAmountRupees })),
      },
      flats,
      financial: {
        openingDate,
        openingCashRupees: Number(openingCash) || 0,
        openingBankRupees: Number(openingBank) || 0,
      },
      billing: {
        billingDay,
        dueDay,
        latePenalty: {
          enabled: latePenaltyEnabled,
          type: penaltyType,
          value: Number(penaltyValue) || 0,
          gracePeriodDays,
        },
      },
    };

    try {
      const res = await fetch('/api/society/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        router.push('/admin/dashboard');
      } else {
        setErrorMsg(data.error || 'Failed to complete setup');
      }
    } catch (e: any) {
      setErrorMsg(e.message || 'Connection error');
    } finally {
      setSubmitting(false);
    }
  };

  const totalOpeningAvailablePaise = toPaise((Number(openingCash) || 0) + (Number(openingBank) || 0));
  const totalOpeningDuesPaise = toPaise(flats.reduce((acc, f) => acc + (f.openingDueRupees || 0), 0));

  const stepTitles = [
    'Society Info',
    'Structure & Rates',
    'Flats & Owners',
    'Opening Funds',
    'Billing Settings',
    'Review & Activate',
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Wizard Header */}
      <header className="border-b border-border bg-card sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground">First-Time Society Setup Wizard</h1>
              <p className="text-xs text-muted-foreground">Step {step} of 6 — {stepTitles[step - 1]}</p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>
      </header>

      {/* Main Wizard Content */}
      <main className="max-w-4xl w-full mx-auto px-4 py-8 flex-1">
        {/* Step Indicator */}
        <div className="mb-8 grid grid-cols-6 gap-2">
          {stepTitles.map((title, idx) => {
            const stepNum = idx + 1;
            const isDone = stepNum < step;
            const isCurrent = stepNum === step;
            return (
              <div key={title} className="flex flex-col gap-1.5">
                <div
                  className={`h-2 rounded-full transition-colors ${
                    isDone ? 'bg-primary' : isCurrent ? 'bg-primary/80 ring-2 ring-primary/20' : 'bg-muted'
                  }`}
                />
                <span className="text-[11px] font-medium text-muted-foreground hidden sm:block truncate">
                  {stepNum}. {title}
                </span>
              </div>
            );
          })}
        </div>

        {errorMsg && (
          <div className="mb-6 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: Society Info */}
        {step === 1 && (
          <Card className="border-border shadow-xs bg-card">
            <CardHeader>
              <CardTitle className="text-lg">Step 1: Society Information</CardTitle>
              <CardDescription className="text-xs">
                Enter official society identity and contact details for dashboard and PDF receipts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="societyName" className="text-xs font-semibold">
                  Society Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="societyName"
                  placeholder="e.g. Gokuldham Co-Operative Housing Society"
                  value={societyName}
                  onChange={(e) => setSocietyName(e.target.value)}
                  className="text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="address" className="text-xs font-semibold">Address</Label>
                <Input
                  id="address"
                  placeholder="e.g. Near SG Highway, Bodakdev"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="city" className="text-xs font-semibold">City</Label>
                  <Input
                    id="city"
                    placeholder="Ahmedabad"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="state" className="text-xs font-semibold">State</Label>
                  <Input
                    id="state"
                    placeholder="Gujarat"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pincode" className="text-xs font-semibold">PIN Code</Label>
                  <Input
                    id="pincode"
                    placeholder="380054"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="contactNumber" className="text-xs font-semibold">Contact Phone</Label>
                  <Input
                    id="contactNumber"
                    placeholder="+91 98765 43210"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contactEmail" className="text-xs font-semibold">Contact Email</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    placeholder="office@society.com"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="text-sm"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 2: Structure & Categories */}
        {step === 2 && (
          <Card className="border-border shadow-xs bg-card">
            <CardHeader>
              <CardTitle className="text-lg">Step 2: Wings & Maintenance Categories</CardTitle>
              <CardDescription className="text-xs">
                Configure your blocks or wings and define monthly maintenance amounts per category.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Wings Toggle */}
              <div className="p-4 rounded-lg border border-border bg-muted/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Block / Wing Structure</h3>
                    <p className="text-xs text-muted-foreground">Does your society have multiple wings or blocks (e.g. Wing A, Wing B)?</p>
                  </div>
                  <Button
                    type="button"
                    variant={wingsEnabled ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setWingsEnabled(!wingsEnabled)}
                  >
                    {wingsEnabled ? 'Wings Enabled' : 'No Wings (Flat numbers only)'}
                  </Button>
                </div>

                {wingsEnabled && (
                  <div className="pt-3 border-t border-border">
                    <Label className="text-xs font-semibold">Wings / Blocks:</Label>
                    <div className="flex flex-wrap gap-2 my-2">
                      {blocks.map((block) => (
                        <Badge key={block} variant="secondary" className="px-2.5 py-1 text-xs gap-1.5 font-medium">
                          Block {block}
                          <button
                            type="button"
                            onClick={() => handleRemoveBlock(block)}
                            className="hover:text-destructive text-muted-foreground"
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                    </div>
                    <div className="flex gap-2 max-w-xs mt-2">
                      <Input
                        placeholder="e.g. C"
                        value={newBlockInput}
                        onChange={(e) => setNewBlockInput(e.target.value)}
                        className="h-8 text-xs uppercase"
                      />
                      <Button type="button" size="sm" onClick={handleAddBlock} className="h-8 gap-1 text-xs">
                        <Plus className="w-3.5 h-3.5" /> Add
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Maintenance Categories */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Maintenance Categories & Rates</h3>
                <div className="space-y-2">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between p-3 rounded-md border border-border bg-card"
                    >
                      <div>
                        <span className="font-semibold text-sm text-foreground">{cat.name}</span>
                        <p className="text-xs text-muted-foreground">₹{cat.monthlyAmountRupees.toLocaleString('en-IN')} / month</p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveCategory(cat.id)}
                        className="text-destructive hover:bg-destructive/10 h-8 px-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Input
                    placeholder="Category Name (e.g. Shop)"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="h-9 text-xs flex-1 min-w-[140px]"
                  />
                  <Input
                    type="number"
                    placeholder="Monthly Amount (₹)"
                    value={newCatAmount}
                    onChange={(e) => setNewCatAmount(e.target.value)}
                    className="h-9 text-xs w-36"
                  />
                  <Button type="button" size="sm" onClick={handleAddCategory} className="h-9 text-xs gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add Category
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 3: Flats & Owners */}
        {step === 3 && (
          <Card className="border-border shadow-xs bg-card">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="text-lg">Step 3: Flats and Member Registration</CardTitle>
                <CardDescription className="text-xs">
                  Register all flats, assign owners and categories, and record any previous pending dues.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <a href="/api/flats/template" download>
                  <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                    <Download className="w-3.5 h-3.5" /> Template
                  </Button>
                </a>
                <label className="cursor-pointer inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-medium shadow-xs transition-colors">
                  {importingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Import Excel</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    className="hidden"
                    onChange={handleExcelUpload}
                    disabled={importingFile}
                  />
                </label>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Manual Flat Entry Form */}
              <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-3">
                <h4 className="text-xs font-semibold text-foreground">Add Flat Manually</h4>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {wingsEnabled && (
                    <div className="space-y-1">
                      <Label className="text-[11px]">Wing</Label>
                      <select
                        value={manualFlat.blockName}
                        onChange={(e) => setManualFlat({ ...manualFlat, blockName: e.target.value })}
                        className="w-full h-8 text-xs rounded-md border border-input bg-background px-2"
                      >
                        {blocks.map((b) => (
                          <option key={b} value={b}>Block {b}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="space-y-1">
                    <Label className="text-[11px]">Flat No *</Label>
                    <Input
                      placeholder="101"
                      value={manualFlat.flatNumber}
                      onChange={(e) => setManualFlat({ ...manualFlat, flatNumber: e.target.value })}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Category</Label>
                    <select
                      value={manualFlat.categoryName}
                      onChange={(e) => setManualFlat({ ...manualFlat, categoryName: e.target.value })}
                      className="w-full h-8 text-xs rounded-md border border-input bg-background px-2"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Owner Name *</Label>
                    <Input
                      placeholder="Full Name"
                      value={manualFlat.ownerName}
                      onChange={(e) => setManualFlat({ ...manualFlat, ownerName: e.target.value })}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Mobile *</Label>
                    <Input
                      placeholder="9876543210"
                      value={manualFlat.ownerMobile}
                      onChange={(e) => setManualFlat({ ...manualFlat, ownerMobile: e.target.value })}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Prev Dues (₹)</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={manualFlat.openingDueRupees || ''}
                      onChange={(e) => setManualFlat({ ...manualFlat, openingDueRupees: Number(e.target.value) || 0 })}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
                <Button type="button" size="sm" onClick={handleAddFlatManual} className="h-8 text-xs gap-1 mt-2">
                  <Plus className="w-3.5 h-3.5" /> Add Flat to Register
                </Button>
              </div>

              {/* Registered Flats Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold text-foreground">Registered Flats ({flats.length})</h4>
                  <span className="text-xs text-muted-foreground">Total Pending Dues: {formatCurrency(totalOpeningDuesPaise)}</span>
                </div>
                <div className="border border-border rounded-lg overflow-x-auto max-h-72">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/50 border-b border-border text-muted-foreground sticky top-0">
                      <tr>
                        <th className="p-2.5">Flat</th>
                        <th className="p-2.5">Category</th>
                        <th className="p-2.5">Owner</th>
                        <th className="p-2.5">Mobile</th>
                        <th className="p-2.5 text-right">Opening Dues</th>
                        <th className="p-2.5 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {flats.map((f, i) => (
                        <tr key={i} className="hover:bg-muted/20">
                          <td className="p-2.5 font-medium">{f.blockName ? `${f.blockName}-${f.flatNumber}` : f.flatNumber}</td>
                          <td className="p-2.5"><Badge variant="outline" className="text-[10px]">{f.categoryName}</Badge></td>
                          <td className="p-2.5">{f.ownerName}</td>
                          <td className="p-2.5 text-muted-foreground">{f.ownerMobile}</td>
                          <td className="p-2.5 text-right font-medium">₹{(f.openingDueRupees || 0).toLocaleString('en-IN')}</td>
                          <td className="p-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => setFlats(flats.filter((_, idx) => idx !== i))}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="w-3.5 h-3.5 mx-auto" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 4: Opening Funds */}
        {step === 4 && (
          <Card className="border-border shadow-xs bg-card">
            <CardHeader>
              <CardTitle className="text-lg">Step 4: Opening Financial Balances</CardTitle>
              <CardDescription className="text-xs">
                Establish the society opening available funds as of the handover or launch date.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="openingDate" className="text-xs font-semibold">Opening Date</Label>
                  <Input
                    id="openingDate"
                    type="date"
                    value={openingDate}
                    onChange={(e) => setOpeningDate(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="openingCash" className="text-xs font-semibold">Opening Cash in Hand (₹)</Label>
                  <Input
                    id="openingCash"
                    type="number"
                    value={openingCash}
                    onChange={(e) => setOpeningCash(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="openingBank" className="text-xs font-semibold">Opening Bank Balance (₹)</Label>
                  <Input
                    id="openingBank"
                    type="number"
                    value={openingBank}
                    onChange={(e) => setOpeningBank(e.target.value)}
                    className="text-sm"
                  />
                </div>
              </div>

              {/* Balance Summary Box */}
              <div className="p-5 rounded-xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-foreground">Combined Available Opening Balance</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Opening Cash (₹{Number(openingCash || 0).toLocaleString('en-IN')}) + Opening Bank (₹{Number(openingBank || 0).toLocaleString('en-IN')})
                  </p>
                </div>
                <span className="text-2xl font-bold text-primary">
                  {formatCurrency(totalOpeningAvailablePaise)}
                </span>
              </div>

              <div className="p-4 rounded-lg border border-border bg-muted/30 text-xs text-muted-foreground space-y-1">
                <p className="font-semibold text-foreground">Accounting Note:</p>
                <p>Opening dues of {formatCurrency(totalOpeningDuesPaise)} from members are receivables and do not inflate the initial available cash.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 5: Billing Settings */}
        {step === 5 && (
          <Card className="border-border shadow-xs bg-card">
            <CardHeader>
              <CardTitle className="text-lg">Step 5: Maintenance Billing & Late Penalties</CardTitle>
              <CardDescription className="text-xs">
                Configure the monthly billing schedule and optional overdue late penalty rules.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Monthly Billing Day (Day of Month)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={28}
                    value={billingDay}
                    onChange={(e) => setBillingDay(Number(e.target.value))}
                    className="text-sm"
                  />
                  <p className="text-[11px] text-muted-foreground">e.g. 1st of every month</p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Payment Due Day (Day of Month)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={28}
                    value={dueDay}
                    onChange={(e) => setDueDay(Number(e.target.value))}
                    className="text-sm"
                  />
                  <p className="text-[11px] text-muted-foreground">e.g. 10th of every month</p>
                </div>
              </div>

              <Separator />

              {/* Late Penalty Configuration */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">Late Payment Penalties</h4>
                    <p className="text-xs text-muted-foreground">Automatically assess late charges after the due date and grace period.</p>
                  </div>
                  <Button
                    type="button"
                    variant={latePenaltyEnabled ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLatePenaltyEnabled(!latePenaltyEnabled)}
                  >
                    {latePenaltyEnabled ? 'Penalties Enabled' : 'Penalties Disabled'}
                  </Button>
                </div>

                {latePenaltyEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Penalty Type</Label>
                      <select
                        value={penaltyType}
                        onChange={(e) => setPenaltyType(e.target.value as any)}
                        className="w-full h-9 text-xs rounded-md border border-input bg-background px-3"
                      >
                        <option value="FIXED">Fixed Amount (₹)</option>
                        <option value="PERCENTAGE">Percentage (%)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">
                        {penaltyType === 'FIXED' ? 'Penalty Amount (₹)' : 'Penalty Rate (%)'}
                      </Label>
                      <Input
                        type="number"
                        value={penaltyValue}
                        onChange={(e) => setPenaltyValue(Number(e.target.value))}
                        className="text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Grace Period (Days)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={30}
                        value={gracePeriodDays}
                        onChange={(e) => setGracePeriodDays(Number(e.target.value))}
                        className="text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 6: Review & Activate */}
        {step === 6 && (
          <Card className="border-border shadow-xs bg-card">
            <CardHeader>
              <CardTitle className="text-lg">Step 6: Review and Activate Society</CardTitle>
              <CardDescription className="text-xs">
                Verify your configuration before establishing the official ledger and opening records.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-2">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Society Details</h4>
                  <p className="text-base font-bold text-foreground">{societyName}</p>
                  <p className="text-xs text-muted-foreground">{address}, {city} {pincode}</p>
                  <p className="text-xs text-muted-foreground">Wings: {wingsEnabled ? blocks.join(', ') : 'None'}</p>
                </div>

                <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-2">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Financial Baseline</h4>
                  <p className="text-sm font-semibold text-foreground">Available Opening Balance: {formatCurrency(totalOpeningAvailablePaise)}</p>
                  <p className="text-xs text-muted-foreground">Cash: ₹{Number(openingCash).toLocaleString('en-IN')} | Bank: ₹{Number(openingBank).toLocaleString('en-IN')}</p>
                  <p className="text-xs text-muted-foreground">Opening Receivables (Dues): {formatCurrency(totalOpeningDuesPaise)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-1.5">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Flats & Categories</h4>
                  <p className="text-sm font-semibold text-foreground">{flats.length} Registered Flats</p>
                  <p className="text-xs text-muted-foreground">{categories.map((c) => `${c.name} (₹${c.monthlyAmountRupees})`).join(', ')}</p>
                </div>

                <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-1.5">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Billing Rules</h4>
                  <p className="text-xs text-foreground">Bill generated: {billingDay}th of month | Due: {dueDay}th of month</p>
                  <p className="text-xs text-muted-foreground">
                    Late penalty: {latePenaltyEnabled ? `${penaltyType === 'FIXED' ? `₹${penaltyValue}` : `${penaltyValue}%`} with ${gracePeriodDays} days grace` : 'Disabled'}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-lg border border-amber-500/20 bg-amber-500/5 text-amber-700 dark:text-amber-400 text-xs flex items-start gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Activation creates immutable opening records:</p>
                  <p>Once activated, the opening cash and ledger balances are committed and cannot be silently altered. Setup mode will be permanently closed.</p>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={handleBack} disabled={submitting}>
                <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
              </Button>
              <Button
                type="button"
                onClick={handleActivateSociety}
                disabled={submitting}
                className="bg-primary text-primary-foreground font-semibold px-6 shadow-sm gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Activating Society...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm & Activate Society</span>
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* Wizard Navigation Bar (Steps 1-5) */}
        {step < 6 && (
          <div className="flex items-center justify-between mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
              disabled={step === 1}
              className="gap-1.5 text-xs font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Previous
            </Button>
            <Button
              type="button"
              onClick={handleNext}
              className="gap-1.5 text-xs font-semibold px-5 shadow-xs"
            >
              Next <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}

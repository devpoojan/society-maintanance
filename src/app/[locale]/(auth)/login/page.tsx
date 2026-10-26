'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, LoginFormData } from '@/lib/auth/validation';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Building2, Phone, Lock, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';

export default function LoginPage() {
  const t = useTranslations('common');
  const tAuth = useTranslations('auth');
  const { login } = useAuth();
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      mobile: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setAuthError(null);
    setIsSubmitting(true);

    try {
      const res = await login(data.mobile, data.password);
      if (res.success) {
        // Fetch session to determine role redirect
        const meRes = await fetch('/api/auth/me');
        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData.user?.role === 'ADMIN') {
            router.push('/admin/dashboard');
          } else {
            router.push('/member/dashboard');
          }
        } else {
          router.push('/');
        }
      } else {
        if (res.error === 'ACCOUNT_DISABLED') {
          setAuthError(tAuth('accountDisabled'));
        } else {
          setAuthError(tAuth('invalidCredentials'));
        }
      }
    } catch {
      setAuthError(tAuth('invalidCredentials'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background px-4 py-8">
      {/* Top Bar with Language Switcher */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
            <Building2 className="w-4 h-4" />
          </div>
          <span className="font-semibold text-sm text-foreground">{t('appName')}</span>
        </div>
        <LanguageSwitcher />
      </div>

      {/* Login Card */}
      <div className="max-w-md w-full mx-auto my-auto">
        <Card className="border border-border shadow-sm bg-card">
          <CardHeader className="space-y-1 pb-6 text-center">
            <CardTitle className="text-xl font-bold tracking-tight text-foreground">
              {tAuth('title')}
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              {tAuth('subtitle')}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {authError && (
              <div className="mb-5 p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Mobile Number Field */}
              <div className="space-y-1.5">
                <Label htmlFor="mobile" className="text-xs font-medium text-foreground">
                  {tAuth('mobileNumber')}
                </Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
                    <Phone className="w-4 h-4" />
                  </div>
                  <Input
                    id="mobile"
                    type="tel"
                    placeholder={tAuth('mobilePlaceholder')}
                    className="pl-9 text-sm border-border bg-background focus-visible:ring-1 focus-visible:ring-primary"
                    disabled={isSubmitting}
                    {...register('mobile')}
                  />
                </div>
                {errors.mobile && (
                  <p className="text-destructive text-xs mt-1">{errors.mobile.message}</p>
                )}
              </div>

              {/* Password Field */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs font-medium text-foreground">
                    {tAuth('password')}
                  </Label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
                    <Lock className="w-4 h-4" />
                  </div>
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={tAuth('passwordPlaceholder')}
                    className="pl-9 pr-10 text-sm border-border bg-background focus-visible:ring-1 focus-visible:ring-primary"
                    disabled={isSubmitting}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-destructive text-xs mt-1">{errors.password.message}</p>
                )}
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 font-medium text-sm h-10 shadow-xs"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{tAuth('signingIn')}</span>
                  </span>
                ) : (
                  tAuth('signIn')
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="pt-2 pb-6 border-t border-border flex flex-col gap-2 text-center text-xs text-muted-foreground">
            <span className="font-medium text-foreground/80">{tAuth('forgotPasswordPrompt')}</span>
            <span>{tAuth('contactAdmin')}</span>
          </CardFooter>
        </Card>
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-muted-foreground mt-8">
        <span>© {new Date().getFullYear()} {t('appName')}. Single Society Edition.</span>
      </div>
    </div>
  );
}

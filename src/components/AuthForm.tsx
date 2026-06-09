import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardPlus,
  LogIn,
  Loader2,
  CheckCircle,
  Eye,
  EyeOff,
  AlertCircle,
  Lock,
  Info,
  Zap,
  ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { AuthFormData, AuthFormErrors } from '@/types';

const DEMO_CREDENTIALS: AuthFormData = {
  fullName: 'Dr. Sarah Mitchell',
  staffId: 'MF-0042-2024',
  department: 'ER',
  email: 'sarah.mitchell@mediflow.com',
  password: 'demo123',
};

interface AuthFormProps {
  onSubmit: (data: AuthFormData) => Promise<boolean>;
}

export function AuthForm({ onSubmit }: AuthFormProps) {
  const navigate = useNavigate();
  const [form, setForm] = useState<AuthFormData>({
    fullName: '',
    staffId: '',
    department: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<AuthFormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');

  function validate(data: AuthFormData): AuthFormErrors {
    const errs: AuthFormErrors = {};
    if (!data.fullName.trim()) errs.fullName = 'Full name is required';
    if (!data.staffId.trim()) errs.staffId = 'Staff ID is required';
    if (!data.department) errs.department = 'Please select a department';
    if (!data.email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
      errs.email = 'Enter a valid email address';
    if (!data.password) errs.password = 'Password is required';
    else if (data.password.length < 6) errs.password = 'Password must be at least 6 characters';
    return errs;
  }

  function fillDemo() {
    setForm(DEMO_CREDENTIALS);
    setErrors({});
    setTouched({});
  }

  function handleChange(field: keyof AuthFormData, value: string) {
    const updated = { ...form, [field]: value };
    setForm(updated);
    if (touched[field]) {
      setErrors(validate(updated));
    }
  }

  function handleBlur(field: keyof AuthFormData) {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors(validate(form));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const allTouched = Object.fromEntries(
      Object.keys(form).map((k) => [k, true])
    ) as Record<string, boolean>;
    setTouched(allTouched);

    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setStatus('loading');
    const success = await onSubmit(form);
    if (success) {
      setStatus('success');
    } else {
      setStatus('idle');
    }
  }

  return (
    <div className="clinical-mesh flex min-h-screen flex-col items-center justify-center p-4">
      <div className="mb-4 w-full max-w-[480px]">
        <button
          type="button"
          onClick={() => navigate('/queue')}
          className="flex items-center gap-1.5 text-sm font-medium text-on-surface-variant transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Continue to public site
        </button>
      </div>
      <div className="w-full max-w-[480px] rounded-lg border border-outline-variant bg-white p-6 shadow-md">
        <header className="mb-8 text-center">
          <p className="mb-2 font-mono text-xs uppercase tracking-widest text-secondary">Admin Access</p>
          <div className="mb-4 flex justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded bg-primary">
              <ClipboardPlus className="h-6 w-6 text-on-primary" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-primary">Staff Access</h1>
          <p className="mt-1 text-sm text-on-surface-variant">Authorized Clinical Personnel Only</p>
        </header>

        {/* Demo access banner */}
        <div className="mb-6 rounded-lg border border-secondary-container bg-secondary-container/30 p-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-secondary" />
              <span className="text-xs font-semibold text-secondary">Demo Access</span>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="flex items-center gap-1 rounded-md bg-secondary px-3 py-1 text-xs font-bold text-on-primary transition-opacity hover:opacity-80"
            >
              <Zap className="h-3 w-3" /> Quick Fill
            </button>
          </div>
          <p className="font-mono text-xs text-on-surface-variant">
            ID: <span className="font-bold text-on-surface">MF-0042-2024</span> &nbsp;·&nbsp;
            Pass: <span className="font-bold text-on-surface">demo123</span>
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Field
            label="Full Name"
            id="fullName"
            value={form.fullName}
            error={touched.fullName ? errors.fullName : undefined}
            onChange={(v) => handleChange('fullName', v)}
            onBlur={() => handleBlur('fullName')}
            placeholder="Dr. Jane Smith"
          />

          <Field
            label="Staff ID"
            id="staffId"
            value={form.staffId}
            error={touched.staffId ? errors.staffId : undefined}
            onChange={(v) => handleChange('staffId', v)}
            onBlur={() => handleBlur('staffId')}
            placeholder="e.g. MF-0042-2024"
            mono
          />

          <div className="space-y-1">
            <Label htmlFor="department">Department</Label>
            <select
              id="department"
              value={form.department}
              onChange={(e) => handleChange('department', e.target.value)}
              onBlur={() => handleBlur('department')}
              className={`h-10 w-full rounded-lg border px-4 text-sm transition-colors focus:border-secondary-container focus:ring-1 focus:ring-secondary-container focus:outline-none ${touched.department && errors.department
                  ? 'border-error text-error'
                  : 'border-outline'
                }`}
            >
              <option value="">Select Assignment</option>
              <option value="ER">Emergency Department (ER)</option>
              <option value="ICU">Intensive Care Unit (ICU)</option>
              <option value="General">General Practice</option>
            </select>
            {touched.department && errors.department && (
              <ErrorMessage message={errors.department} />
            )}
          </div>

          <Field
            label="Staff Email"
            id="email"
            type="email"
            value={form.email}
            error={touched.email ? errors.email : undefined}
            onChange={(v) => handleChange('email', v)}
            onBlur={() => handleBlur('email')}
            placeholder="staff.name@mediflow.com"
          />

          <div className="space-y-1">
            <Label htmlFor="password">Secure Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                onBlur={() => handleBlur('password')}
                placeholder="••••••••"
                className={
                  touched.password && errors.password ? 'border-error pr-10' : 'pr-10'
                }
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 flex items-center px-3 text-outline hover:text-on-surface"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {touched.password && errors.password && <ErrorMessage message={errors.password} />}
          </div>

          <div className="pt-4">
            <Button
              type="submit"
              className="h-12 w-full text-base"
              disabled={status === 'loading' || status === 'success'}
            >
              {status === 'loading' ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Authenticating...
                </>
              ) : status === 'success' ? (
                <>
                  <CheckCircle className="h-5 w-5" />
                  Success
                </>
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  Login
                </>
              )}
            </Button>
          </div>
        </form>

        <footer className="mt-8 border-t border-outline-variant pt-6 text-center">
          <button
            type="button"
            className="mx-auto flex items-center gap-1 font-mono text-sm text-on-surface-variant transition-colors hover:text-primary"
          >
            <Lock className="h-4 w-4" />
            Security Policies & Protocols
          </button>
        </footer>
      </div>

      <div className="mt-6 flex w-full max-w-[480px] items-center gap-2 rounded-lg border border-outline-variant bg-surface-container px-4 py-3">
        <Info className="h-5 w-5 shrink-0 text-secondary" />
        <p className="text-sm text-on-surface-variant">
          System activity is monitored and logged for compliance (HIPAA).
        </p>
      </div>
    </div>
  );
}

function Field({
  label,
  id,
  value,
  error,
  onChange,
  onBlur,
  placeholder,
  type = 'text',
  mono,
}: {
  label: string;
  id: string;
  value: string;
  error?: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  placeholder?: string;
  type?: string;
  mono?: boolean;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        className={`${error ? 'border-error' : ''} ${mono ? 'font-mono' : ''}`}
      />
      {error && <ErrorMessage message={error} />}
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="mt-1 flex items-center gap-1 text-error">
      <AlertCircle className="h-4 w-4" />
      <span className="font-mono text-xs">{message}</span>
    </div>
  );
}

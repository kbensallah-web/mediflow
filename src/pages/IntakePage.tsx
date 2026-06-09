import { useState } from 'react';
import { UserPlus, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useMedFlow } from '@/context/MedFlowContext';
import type { Patient } from '@/types';

const GENDER_TO_API: Record<Patient['gender'], string> = { M: 'Male', F: 'Female', NB: 'Other' };

export function IntakePage() {
  const { submitIntake, state } = useMedFlow();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [form, setForm] = useState({
    name: '',
    age: '',
    gender: 'M' as Patient['gender'],
    arrivalMode: 'Walk-In',
    chiefComplaint: '',
    heartRate: '',
    spo2: '',
    bloodPressure: '',
    respRate: '',
    temperature: '',
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;

    setStatus('loading');

    // Split "120/80" into systolic / diastolic
    const [sbpStr, dbpStr] = form.bloodPressure.split('/');
    const sbp = parseInt(sbpStr) || null;
    const dbp = parseInt(dbpStr) || null;

    try {
      await submitIntake({
        name: form.name,
        age: parseInt(form.age) || 30,
        gender: GENDER_TO_API[form.gender],
        arrival_mode: form.arrivalMode,
        chief_complaint: form.chiefComplaint || undefined,
        hr: form.heartRate ? parseInt(form.heartRate) : null,
        sbp,
        dbp,
        spo2: form.spo2 ? parseInt(form.spo2) : null,
        rr: form.respRate ? parseInt(form.respRate) : null,
        temperature: form.temperature ? parseFloat(form.temperature) : null,
        cc_flags: {},
      });
      setStatus('success');
      setForm({
        name: '', age: '', gender: 'M', arrivalMode: 'Walk-In', chiefComplaint: '',
        heartRate: '', spo2: '', bloodPressure: '', respRate: '', temperature: '',
      });
      setTimeout(() => setStatus('idle'), 2000);
    } catch (err) {
      console.error('intake failed:', err);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 md:px-8">
      <h2 className="mb-2 text-2xl font-semibold">Patient Intake & Triage</h2>
      <p className="mb-6 text-sm text-on-surface-variant">
        Register new arrivals into the ER waiting queue
      </p>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-outline-variant bg-white p-6 shadow-sm"
      >
        <div className="space-y-1">
          <Label htmlFor="name">Patient Name</Label>
          <Input
            id="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Last, First"
            required
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-1">
            <Label htmlFor="age">Age</Label>
            <Input
              id="age"
              type="number"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
              placeholder="30"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="gender">Gender</Label>
            <select
              id="gender"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as Patient['gender'] })}
              className="h-10 w-full rounded-lg border border-outline px-4 text-sm"
            >
              <option value="M">M</option>
              <option value="F">F</option>
              <option value="NB">NB</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="arrivalMode">Arrival Mode</Label>
            <select
              id="arrivalMode"
              value={form.arrivalMode}
              onChange={(e) => setForm({ ...form, arrivalMode: e.target.value })}
              className="h-10 w-full rounded-lg border border-outline px-4 text-sm"
            >
              <option value="Walk-In">Walk-In</option>
              <option value="Ambulance">Ambulance</option>
              <option value="Transfer">Transfer</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="cc">Chief Complaint</Label>
          <Input
            id="cc"
            value={form.chiefComplaint}
            onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })}
            placeholder="e.g. Chest pain, shortness of breath"
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-1">
            <Label htmlFor="hr">Heart Rate</Label>
            <Input
              id="hr"
              type="number"
              value={form.heartRate}
              onChange={(e) => setForm({ ...form, heartRate: e.target.value })}
              placeholder="75"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="spo2">SpO2 %</Label>
            <Input
              id="spo2"
              type="number"
              value={form.spo2}
              onChange={(e) => setForm({ ...form, spo2: e.target.value })}
              placeholder="98"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="bp">Blood Pressure</Label>
            <Input
              id="bp"
              value={form.bloodPressure}
              onChange={(e) => setForm({ ...form, bloodPressure: e.target.value })}
              placeholder="120/80"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label htmlFor="rr">Resp. Rate</Label>
            <Input
              id="rr"
              type="number"
              value={form.respRate}
              onChange={(e) => setForm({ ...form, respRate: e.target.value })}
              placeholder="16"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="temp">Temperature °C</Label>
            <Input
              id="temp"
              type="number"
              step="0.1"
              value={form.temperature}
              onChange={(e) => setForm({ ...form, temperature: e.target.value })}
              placeholder="37.0"
            />
          </div>
        </div>

        <p className="flex items-center gap-1.5 text-xs text-on-surface-variant">
          <span className={`h-1.5 w-1.5 rounded-full ${state.live ? 'bg-emerald-500' : 'bg-amber-400'}`} />
          {state.live
            ? 'AI triage model will classify severity on submit'
            : 'Offline demo mode — backend not connected'}
        </p>

        <Button type="submit" className="w-full" disabled={status === 'loading'}>
          {status === 'loading' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing AI Triage...
            </>
          ) : status === 'success' ? (
            <>
              <CheckCircle className="h-4 w-4" />
              Patient Triaged &amp; Queued
            </>
          ) : status === 'error' ? (
            <>
              <AlertCircle className="h-4 w-4" />
              Failed — try again
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              Run AI Triage &amp; Add to Queue
            </>
          )}
        </Button>
      </form>
    </main>
  );
}

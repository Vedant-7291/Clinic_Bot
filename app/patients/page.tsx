'use client';

import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import Image from 'next/image';
import {
  Filter, CheckCircle, Clock, User, Search, Loader2, Plus, X, Trash2, AlertTriangle,
  Users, CalendarCheck,
} from 'lucide-react';
import { DEPARTMENTS, SERVICE_CATALOG, getServiceByDepartment } from '@/lib/departments';

const photoMaxBytes = 2 * 1024 * 1024;
const allowedPhotoTypes = ['image/jpeg', 'image/png', 'image/webp'];

interface Appointment {
  _id: string;
  patientName: string;
  phoneNumber: string;
  patientType: 'New Patient' | 'Returning Patient';
  department: string;
  preferredDate: string;
  preferredTime: string;
  symptoms: string;
  photoDataUrl: string;
  photoUrl?: string;
  patientCode: string;
  history: string;
  sex: string;
  age: string;
  knownCaseOf: string;
  sensitiveTo: string;
  pastPersonalHistory: string;
  remarks: string;
  temperature: string;
  bloodPressure: string;
  weight: string;
  rbs: string;
  spo2: string;
  investigationFindings: string;
  hasInsurance: 'Yes' | 'No';
  status: 'Confirmed' | 'Completed' | 'Cancelled';
  price: number;
}

interface PatientFormData {
  patientName: string;
  phoneNumber: string;
  patientType: 'New Patient' | 'Returning Patient';
  department: string;
  preferredDate: string;
  preferredTime: string;
  symptoms: string;
  photoDataUrl: string;
  patientCode: string;
  history: string;
  sex: string;
  age: string;
  knownCaseOf: string;
  sensitiveTo: string;
  pastPersonalHistory: string;
  remarks: string;
  temperature: string;
  bloodPressure: string;
  weight: string;
  rbs: string;
  spo2: string;
  investigationFindings: string;
  hasInsurance: 'Yes' | 'No';
}

interface Patient {
  id: string;
  name: string;
  photoUrl: string;
  patientCode: string;
  service: string;
  category: string;
  date: string;
  time: string;
  phoneNumber: string;
  history: string;
  sex: string;
  age: string;
  knownCaseOf: string;
  sensitiveTo: string;
  pastPersonalHistory: string;
  temperature: string;
  bloodPressure: string;
  weight: string;
  rbs: string;
  spo2: string;
  symptoms: string;
  investigationFindings: string;
  remarks: string;
  status: 'attended' | 'pending';
  price: number;
}

const categories = ['All', ...SERVICE_CATALOG.map(s => s.category)];

function emptyPatientForm(): PatientFormData {
  const today = new Date();
  return {
    patientName: '', phoneNumber: '', patientType: 'New Patient',
    department: DEPARTMENTS[0].label,
    preferredDate: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
    preferredTime: `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`,
    symptoms: '', photoDataUrl: '', patientCode: '', history: '', sex: '', age: '',
    knownCaseOf: '', sensitiveTo: '', pastPersonalHistory: '', remarks: '',
    temperature: '', bloodPressure: '', weight: '', rbs: '', spo2: '',
    investigationFindings: '', hasInsurance: 'No',
  };
}

function toPatient(a: Appointment): Patient {
  const service = SERVICE_CATALOG.find(s => s.category === a.department);
  return {
    id: a._id, name: a.patientName,
    photoUrl: a.photoUrl ?? '',
    patientCode: a.patientCode ?? '',
    service: service?.name ?? `${a.department} Consultation`,
    category: a.department, date: a.preferredDate, time: a.preferredTime,
    phoneNumber: a.phoneNumber ?? '',
    history: a.history ?? '',
    sex: a.sex ?? '',
    age: a.age ?? '',
    knownCaseOf: a.knownCaseOf ?? '',
    sensitiveTo: a.sensitiveTo ?? '',
    pastPersonalHistory: a.pastPersonalHistory ?? '',
    temperature: a.temperature ?? '',
    bloodPressure: a.bloodPressure ?? '',
    weight: a.weight ?? '',
    rbs: a.rbs ?? '',
    spo2: a.spo2 ?? '',
    symptoms: a.symptoms ?? '',
    investigationFindings: a.investigationFindings ?? '',
    remarks: a.remarks ?? '',
    status: a.status === 'Completed' ? 'attended' : 'pending',
    price: a.price ?? service?.price ?? 0,
  };
}

export default function PatientManagementPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'attended' | 'pending'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [formData, setFormData] = useState<PatientFormData>(emptyPatientForm);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isReadingPhoto, setIsReadingPhoto] = useState(false);
  const [deletingPatientId, setDeletingPatientId] = useState<string | null>(null);
  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadPatients() {
      try {
        setIsLoading(true);
        const res = await fetch('/api/appointments', { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to load patients');
        const data: Appointment[] = await res.json();
        if (!cancelled) setPatients(data.map(toPatient));
      } catch (err) {
        if (!cancelled) setError('Could not load patients. Please try again.');
        console.error(err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    loadPatients();
    return () => { cancelled = true; };
  }, []);

  async function handleAddPatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(''); setIsSaving(true);
    try {
      const response = await fetch('/api/appointments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, price: getServiceByDepartment(formData.department)?.price ?? 0 }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not add patient. Please try again.');
      setPatients(cur => [toPatient(result as Appointment), ...cur]);
      setShowAddPatient(false); setFormData(emptyPatientForm());
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not add patient. Please try again.');
    } finally { setIsSaving(false); }
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    if (!allowedPhotoTypes.includes(file.type)) {
      setFormError('Choose a JPG, PNG, or WebP photo.');
      event.currentTarget.value = '';
      return;
    }
    if (file.size > photoMaxBytes) {
      setFormError('Photo must be 2 MB or smaller.');
      event.currentTarget.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const photoDataUrl = reader.result;
      if (typeof photoDataUrl === 'string') {
        setFormData(current => ({ ...current, photoDataUrl }));
        setFormError('');
      } else {
        setFormError('Could not read the selected photo. Please try another file.');
      }
      setIsReadingPhoto(false);
    };
    reader.onerror = () => {
      setFormError('Could not read the selected photo. Please try another file.');
      setIsReadingPhoto(false);
    };
    setIsReadingPhoto(true);
    reader.readAsDataURL(file);
  }

  async function confirmDeletePatient() {
    if (!patientToDelete) return;
    const patient = patientToDelete;
    setDeleteError(''); setDeletingPatientId(patient.id);
    try {
      const response = await fetch(`/api/appointments/${encodeURIComponent(patient.id)}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not delete this patient. Please try again.');
      setPatients(cur => cur.filter(e => e.id !== patient.id));
      setPatientToDelete(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete this patient. Please try again.');
    } finally { setDeletingPatientId(null); }
  }

  const filteredPatients = patients.filter(p => {
    const q = searchQuery.toLowerCase();
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
    const matchesSearch = p.name.toLowerCase().includes(q) || p.service.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    return matchesStatus && matchesCategory && matchesSearch;
  });

  const totalPatients = patients.length;
  const attendedCount = patients.filter(p => p.status === 'attended').length;
  const pendingCount = patients.filter(p => p.status === 'pending').length;

  const kpis = [
    { label: 'Total Patients', value: totalPatients, icon: Users, tint: 'bg-indigo-50 text-indigo-600 ring-indigo-600/10' },
    { label: 'Attended', value: attendedCount, icon: CheckCircle, tint: 'bg-emerald-50 text-emerald-600 ring-emerald-600/10' },
    { label: 'Pending', value: pendingCount, icon: Clock, tint: 'bg-amber-50 text-amber-600 ring-amber-600/10' },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900">Patient Management</h1>
          <p className="mt-1 text-sm text-slate-500">Track and manage patient appointments by department</p>
        </div>
        <button type="button" onClick={() => { setFormError(''); setShowAddPatient(true); }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
          <Plus className="h-4 w-4" /> Add Patient
        </button>
      </div>

      {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      {/* Delete Confirm */}
      {patientToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-sm"
          onMouseDown={e => { if (e.target === e.currentTarget && !deletingPatientId) { setPatientToDelete(null); setDeleteError(''); } }}>
          <div role="alertdialog" aria-modal="true" className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="p-6 sm:p-7">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-rose-600/10">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Delete patient appointment?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                This will permanently delete the appointment for <span className="font-semibold text-slate-900">{patientToDelete.name}</span>. This action cannot be undone.
              </p>
              {deleteError && <div role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">{deleteError}</div>}
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end sm:px-7">
              <button type="button" disabled={!!deletingPatientId}
                onClick={() => { setPatientToDelete(null); setDeleteError(''); }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50">Cancel</button>
              <button type="button" disabled={!!deletingPatientId} onClick={confirmDeletePatient}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60">
                {deletingPatientId ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                {deletingPatientId ? 'Deleting...' : 'Delete appointment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Patient Modal */}
      {showAddPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-sm"
          onMouseDown={e => { if (e.target === e.currentTarget && !isSaving) setShowAddPatient(false); }}>
          <div role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Add Patient</h2>
                <p className="mt-0.5 text-sm text-slate-500">Enter patient and appointment details.</p>
              </div>
              <button type="button" disabled={isSaving} onClick={() => setShowAddPatient(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleAddPatient} className="space-y-4 p-5">
              {formError && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">{formError}</div>}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">Patient photo
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-indigo-700" />
                  <span className="mt-1 block text-xs font-normal text-slate-500">JPG, PNG, or WebP; maximum 2 MB.</span>
                  {formData.photoDataUrl && <Image src={formData.photoDataUrl} alt="Patient photo preview" width={80} height={80} unoptimized className="mt-3 h-20 w-20 rounded-xl object-cover ring-1 ring-slate-200" />}
                </label>
                <label className="text-sm font-medium text-slate-700">Visit date *
                  <input required type="date" value={formData.preferredDate}
                    onChange={e => setFormData({ ...formData, preferredDate: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700">Visit time *
                  <input required type="time" value={formData.preferredTime}
                    onChange={e => setFormData({ ...formData, preferredTime: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700">Patient code
                  <input maxLength={60} value={formData.patientCode}
                    onChange={e => setFormData({ ...formData, patientCode: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700">Patient name *
                  <input required maxLength={120} autoComplete="name" value={formData.patientName}
                    onChange={e => setFormData({ ...formData, patientName: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700">Department name *
                  <select required value={formData.department}
                    onChange={e => setFormData({ ...formData, department: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10">
                    {DEPARTMENTS.map(d => <option key={d.id} value={d.label}>{d.label}</option>)}
                  </select>
                </label>
                <label className="text-sm font-medium text-slate-700">History
                  <textarea maxLength={2000} rows={2} value={formData.history}
                    onChange={e => setFormData({ ...formData, history: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700">Sex
                  <select value={formData.sex}
                    onChange={e => setFormData({ ...formData, sex: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10">
                    <option value="">Select sex</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-slate-700">Age
                  <input type="number" min="0" max="130" step="1" value={formData.age}
                    onChange={e => setFormData({ ...formData, age: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700">Phone number *
                  <input required type="tel" inputMode="numeric" pattern="[0-9]{10}" minLength={10} maxLength={10} autoComplete="tel"
                    placeholder="10-digit number" value={formData.phoneNumber}
                    onChange={e => setFormData({ ...formData, phoneNumber: e.target.value.replace(/\D/g, '') })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                  <span className="mt-1 block text-xs font-normal text-slate-500">Enter exactly 10 digits.</span>
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">Known case of
                  <textarea maxLength={2000} rows={2} value={formData.knownCaseOf}
                    onChange={e => setFormData({ ...formData, knownCaseOf: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">Sensitive to
                  <textarea maxLength={2000} rows={2} value={formData.sensitiveTo}
                    onChange={e => setFormData({ ...formData, sensitiveTo: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">Past/personal history
                  <textarea maxLength={2000} rows={2} value={formData.pastPersonalHistory}
                    onChange={e => setFormData({ ...formData, pastPersonalHistory: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <div className="sm:col-span-2">
                  <h3 className="text-sm font-semibold text-slate-800">Examination & appearance</h3>
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="text-sm font-medium text-slate-700">Temperature (°C)
                      <input type="number" step="0.1" value={formData.temperature}
                        onChange={e => setFormData({ ...formData, temperature: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                    </label>
                    <label className="text-sm font-medium text-slate-700">BP (mmHg)
                      <input maxLength={20} placeholder="e.g. 120/80" value={formData.bloodPressure}
                        onChange={e => setFormData({ ...formData, bloodPressure: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                    </label>
                    <label className="text-sm font-medium text-slate-700">Weight (kg)
                      <input type="number" min="0" step="0.1" value={formData.weight}
                        onChange={e => setFormData({ ...formData, weight: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                    </label>
                    <label className="text-sm font-medium text-slate-700">RBS (mg/dL)
                      <input type="number" min="0" step="1" value={formData.rbs}
                        onChange={e => setFormData({ ...formData, rbs: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                    </label>
                    <label className="text-sm font-medium text-slate-700">SpO2 (%)
                      <input type="number" min="0" max="100" step="1" value={formData.spo2}
                        onChange={e => setFormData({ ...formData, spo2: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                    </label>
                  </div>
                </div>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">Complaint & on examination *
                  <textarea required maxLength={1000} rows={3} value={formData.symptoms}
                    onChange={e => setFormData({ ...formData, symptoms: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">Investigation findings
                  <textarea maxLength={3000} rows={3} value={formData.investigationFindings}
                    onChange={e => setFormData({ ...formData, investigationFindings: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">Remarks
                  <textarea maxLength={2000} rows={2} value={formData.remarks}
                    onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10" />
                </label>
                <label className="text-sm font-medium text-slate-700">Patient type *
                  <select required value={formData.patientType}
                    onChange={e => setFormData({ ...formData, patientType: e.target.value as PatientFormData['patientType'] })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10">
                    <option>New Patient</option><option>Returning Patient</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-slate-700">Insurance *
                  <select required value={formData.hasInsurance}
                    onChange={e => setFormData({ ...formData, hasInsurance: e.target.value as PatientFormData['hasInsurance'] })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10">
                    <option value="No">No insurance</option><option value="Yes">Insured</option>
                  </select>
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" disabled={isSaving} onClick={() => setShowAddPatient(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={isSaving || isReadingPhoto}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60">
                  {(isSaving || isReadingPhoto) && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isReadingPhoto ? 'Reading photo...' : isSaving ? 'Saving...' : 'Save Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {kpis.map(kpi => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 shadow-sm">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${kpi.tint}`}><Icon size={18} /></div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{kpi.label}</p>
                  <p className="text-2xl font-semibold text-slate-900">{kpi.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Category pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {categories.map(c => (
          <button key={c} onClick={() => setActiveCategory(c)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${c === activeCategory
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
            {c}
          </button>
        ))}
      </div>

      {/* Table section */}
      <div className="mt-2">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Patient Appointments</h2>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search patients..." value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-48 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm text-slate-700 placeholder:text-slate-400 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 md:w-64" />
            </div>
            <div className="relative">
              <button onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
                <Filter className="h-4 w-4" /> Filter
                {statusFilter !== 'all' && <span className="h-2 w-2 rounded-full bg-indigo-500" />}
              </button>
              {showFilterDropdown && (
                <div className="absolute right-0 z-10 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  {[
                    { key: 'all' as const, label: 'All Patients', icon: null },
                    { key: 'attended' as const, label: 'Attended', icon: <CheckCircle className="h-4 w-4 text-emerald-500" /> },
                    { key: 'pending' as const, label: 'Pending', icon: <Clock className="h-4 w-4 text-amber-500" /> },
                  ].map(opt => (
                    <button key={opt.key} onClick={() => { setStatusFilter(opt.key); setShowFilterDropdown(false); }}
                      className={`flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-50 ${statusFilter === opt.key ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-slate-700'}`}>
                      {opt.icon}{opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70 shadow-sm">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading patients...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-max text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="w-16 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">#</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Photo</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Patient</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Patient code</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Department</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Visit date</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Visit time</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Sex / Age</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Phone</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">History</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Known case of</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Sensitive to</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Past / personal history</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Temp (°C)</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">BP (mmHg)</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Weight (kg)</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">RBS (mg/dL)</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">SpO2 (%)</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Complaint & examination</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Investigation findings</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Remarks</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPatients.map((p, i) => (
                    <tr key={p.id} className="transition hover:bg-slate-50/60">
                      <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                      <td className="px-4 py-3">
                        {p.photoUrl ? (
                          <Image src={p.photoUrl} alt={`${p.name} photo`} width={40} height={40}
                            unoptimized className="h-10 w-10 rounded-full object-cover" />
                        ) : <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-600 ring-1 ring-indigo-600/10">
                            {p.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                          </div>
                          <span className="truncate font-medium text-slate-900">{p.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.patientCode || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{p.category || '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{p.date}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{p.time}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{[p.sex, p.age && `${p.age} yrs`].filter(Boolean).join(' / ') || '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{p.phoneNumber || '—'}</td>
                      <td title={p.history} className="max-w-[180px] truncate px-4 py-3 text-slate-600">{p.history || '—'}</td>
                      <td title={p.knownCaseOf} className="max-w-[180px] truncate px-4 py-3 text-slate-600">{p.knownCaseOf || '—'}</td>
                      <td title={p.sensitiveTo} className="max-w-[180px] truncate px-4 py-3 text-slate-600">{p.sensitiveTo || '—'}</td>
                      <td title={p.pastPersonalHistory} className="max-w-[180px] truncate px-4 py-3 text-slate-600">{p.pastPersonalHistory || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{p.temperature || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{p.bloodPressure || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{p.weight || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{p.rbs || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{p.spo2 || '—'}</td>
                      <td title={p.symptoms} className="max-w-[220px] truncate px-4 py-3 text-slate-600">{p.symptoms || '—'}</td>
                      <td title={p.investigationFindings} className="max-w-[220px] truncate px-4 py-3 text-slate-600">{p.investigationFindings || '—'}</td>
                      <td title={p.remarks} className="max-w-[180px] truncate px-4 py-3 text-slate-600">{p.remarks || '—'}</td>
                      <td className="px-4 py-3">
                        {p.status === 'attended' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20">
                            <CheckCircle className="h-3.5 w-3.5" /> Attended
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-600/20">
                            <Clock className="h-3.5 w-3.5" /> Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button type="button" title="Delete appointment" disabled={deletingPatientId === p.id}
                          onClick={() => { setDeleteError(''); setPatientToDelete(p); }}
                          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50">
                          {deletingPatientId === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredPatients.length === 0 && (
                <div className="py-12 text-center text-slate-500">No patients found with the current filters.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
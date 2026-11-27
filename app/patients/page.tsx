'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  Filter,
  CheckCircle,
  Clock,
  User,
  Search,
  Loader2,
  Plus,
  X,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { DEPARTMENTS, SERVICE_CATALOG, getServiceByDepartment } from '@/lib/departments';

// ============================================
// Services still mirror the department list the WhatsApp bot offers.
// Patients, however, now come straight from MongoDB via /api/appointments
// (populated by the WhatsApp webhook and/or manual entries) instead of a
// hardcoded array.
// ============================================
interface Appointment {
  _id: string;
  patientName: string;
  phoneNumber: string;
  patientType: 'New Patient' | 'Returning Patient';
  department: string;
  preferredDate: string;
  preferredTime: string;
  symptoms: string;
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
  hasInsurance: 'Yes' | 'No';
}

interface Patient {
  id: string;
  name: string;
  service: string;
  category: string;
  date: string;
  time: string;
  status: 'attended' | 'pending';
  price: number;
}

const categories = ['All', ...SERVICE_CATALOG.map((s) => s.category)];
const timeSlots = [
  'Morning (9 AM - 12 PM)',
  'Afternoon (12 PM - 4 PM)',
  'Evening (4 PM - 7 PM)',
];

function emptyPatientForm(): PatientFormData {
  const today = new Date();
  return {
    patientName: '',
    phoneNumber: '',
    patientType: 'New Patient',
    department: DEPARTMENTS[0].label,
    preferredDate: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
    preferredTime: timeSlots[0],
    symptoms: '',
    hasInsurance: 'No',
  };
}

function toPatient(a: Appointment): Patient {
  const service = SERVICE_CATALOG.find((s) => s.category === a.department);
  return {
    id: a._id,
    name: a.patientName,
    service: service?.name ?? `${a.department} Consultation`,
    category: a.department,
    date: a.preferredDate,
    time: a.preferredTime,
    // "Cancelled" appointments are treated as pending until removed/rebooked,
    // since there's no separate "attended" concept in the booking flow.
    status: a.status === 'Completed' ? 'attended' : 'pending',
    price: a.price ?? service?.price ?? 0,
  };
}

export default function PricePage() {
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
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAddPatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    setIsSaving(true);

    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          price: getServiceByDepartment(formData.department)?.price ?? 0,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? 'Could not add patient. Please try again.');
      }

      const appointment = result as Appointment;
      setPatients((current) => [toPatient(appointment), ...current]);
      setShowAddPatient(false);
      setFormData(emptyPatientForm());
    } catch (err) {
      console.error('Failed to add patient:', err);
      setFormError(err instanceof Error ? err.message : 'Could not add patient. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDeletePatient() {
    if (!patientToDelete) return;

    const patient = patientToDelete;
    setDeleteError('');
    setDeletingPatientId(patient.id);
    try {
      const response = await fetch(`/api/appointments/${encodeURIComponent(patient.id)}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Could not delete this patient. Please try again.');
      }
      setPatients((current) => current.filter((entry) => entry.id !== patient.id));
      setPatientToDelete(null);
    } catch (err) {
      console.error('Failed to delete patient:', err);
      setDeleteError(err instanceof Error ? err.message : 'Could not delete this patient. Please try again.');
    } finally {
      setDeletingPatientId(null);
    }
  }

  const filteredPatients = patients.filter((patient) => {
    const matchesStatus = statusFilter === 'all' || patient.status === statusFilter;
    const matchesCategory = activeCategory === 'All' || patient.category === activeCategory;
    const matchesSearch =
      patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.service.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesCategory && matchesSearch;
  });

  const getStatusIcon = (status: string) =>
    status === 'attended' ? (
      <CheckCircle className="w-4 h-4 text-green-500" />
    ) : (
      <Clock className="w-4 h-4 text-yellow-500" />
    );

  const getStatusBadge = (status: string) =>
    status === 'attended' ? (
      <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-700 rounded-full">
        Attended
      </span>
    ) : (
      <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-700 rounded-full">
        Pending
      </span>
    );

  const totalPatients = patients.length;
  const attendedCount = patients.filter((p) => p.status === 'attended').length;
  const pendingCount = patients.filter((p) => p.status === 'pending').length;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-[#0A1628]">Patient Management</h1>
          <p className="text-gray-500 text-sm mt-1">
            Track and manage patient appointments by department
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setShowAddPatient(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0A1628] text-white rounded-lg hover:bg-[#1A3A5C] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Patient
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>
      )}

      {patientToDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0A1628]/55 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deletingPatientId) {
              setPatientToDelete(null);
              setDeleteError('');
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-patient-title"
            aria-describedby="delete-patient-description"
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="p-6 sm:p-7">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h2 id="delete-patient-title" className="text-xl font-bold text-[#0A1628]">
                Delete patient appointment?
              </h2>
              <p id="delete-patient-description" className="mt-2 text-sm leading-6 text-gray-600">
                This will permanently delete the appointment for{' '}
                <span className="font-semibold text-[#0A1628]">{patientToDelete.name}</span>.
                This action cannot be undone.
              </p>
              {deleteError && (
                <div role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {deleteError}
                </div>
              )}
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4 sm:flex-row sm:justify-end sm:px-7">
              <button
                type="button"
                disabled={Boolean(deletingPatientId)}
                onClick={() => {
                  setPatientToDelete(null);
                  setDeleteError('');
                }}
                className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingPatientId)}
                onClick={confirmDeletePatient}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deletingPatientId ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                {deletingPatientId ? 'Deleting...' : 'Delete appointment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddPatient && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) setShowAddPatient(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-patient-title"
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex items-center justify-between z-10">
              <div>
                <h2 id="add-patient-title" className="text-xl font-bold text-[#0A1628]">
                  Add Patient
                </h2>
                <p className="text-sm text-gray-500 mt-1">Enter patient and appointment details.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPatient(false)}
                disabled={isSaving}
                aria-label="Close form"
                className="p-2 hover:bg-gray-100 rounded-lg disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddPatient} className="p-5 space-y-4">
              {formError && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-sm font-medium text-gray-700">
                  Patient name *
                  <input
                    required
                    maxLength={120}
                    autoComplete="name"
                    value={formData.patientName}
                    onChange={(event) => setFormData({ ...formData, patientName: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal focus:outline-none focus:ring-2 focus:ring-[#0A1628]"
                  />
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Phone number *
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]{10}"
                    minLength={10}
                    maxLength={10}
                    autoComplete="tel"
                    placeholder="10-digit number"
                    title="Enter exactly 10 digits"
                    value={formData.phoneNumber}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        phoneNumber: event.target.value.replace(/\D/g, ''),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal focus:outline-none focus:ring-2 focus:ring-[#0A1628]"
                  />
                  <span className="mt-1 block text-xs font-normal text-gray-500">
                    Enter exactly 10 digits.
                  </span>
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Patient type *
                  <select
                    required
                    value={formData.patientType}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        patientType: event.target.value as PatientFormData['patientType'],
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal focus:outline-none focus:ring-2 focus:ring-[#0A1628]"
                  >
                    <option>New Patient</option>
                    <option>Returning Patient</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Department *
                  <select
                    required
                    value={formData.department}
                    onChange={(event) => setFormData({ ...formData, department: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal focus:outline-none focus:ring-2 focus:ring-[#0A1628]"
                  >
                    {DEPARTMENTS.map((department) => (
                      <option key={department.id} value={department.label}>{department.label}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Appointment date *
                  <input
                    required
                    type="date"
                    value={formData.preferredDate}
                    onChange={(event) => setFormData({ ...formData, preferredDate: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal focus:outline-none focus:ring-2 focus:ring-[#0A1628]"
                  />
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Appointment time *
                  <select
                    required
                    value={formData.preferredTime}
                    onChange={(event) => setFormData({ ...formData, preferredTime: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal focus:outline-none focus:ring-2 focus:ring-[#0A1628]"
                  >
                    {timeSlots.map((time) => <option key={time}>{time}</option>)}
                  </select>
                </label>
                <label className="text-sm font-medium text-gray-700 sm:col-span-2">
                  Reason for visit / symptoms *
                  <textarea
                    required
                    maxLength={1000}
                    rows={3}
                    value={formData.symptoms}
                    onChange={(event) => setFormData({ ...formData, symptoms: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal focus:outline-none focus:ring-2 focus:ring-[#0A1628]"
                  />
                </label>
                <label className="text-sm font-medium text-gray-700">
                  Insurance *
                  <select
                    required
                    value={formData.hasInsurance}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        hasInsurance: event.target.value as PatientFormData['hasInsurance'],
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal focus:outline-none focus:ring-2 focus:ring-[#0A1628]"
                  >
                    <option value="No">No insurance</option>
                    <option value="Yes">Insured</option>
                  </select>
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setShowAddPatient(false)}
                  className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0A1628] text-white hover:bg-[#1A3A5C] disabled:opacity-60"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSaving ? 'Saving...' : 'Save Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card p-4 bg-[#0A1628] text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#94A3B8]">Total Patients</p>
              <p className="text-2xl font-bold">{totalPatients}</p>
            </div>
            <div className="w-10 h-10 bg-[#1A3A5C] rounded-lg flex items-center justify-center">
              <User className="w-5 h-5 text-[#3B82F6]" />
            </div>
          </div>
        </div>
        <div className="card p-4 bg-green-50 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700">Attended</p>
              <p className="text-2xl font-bold text-green-800">{attendedCount}</p>
            </div>
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>
        <div className="card p-4 bg-yellow-50 border border-yellow-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-yellow-700">Pending</p>
              <p className="text-2xl font-bold text-yellow-800">{pendingCount}</p>
            </div>
            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setActiveCategory(category)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              category === activeCategory
                ? 'bg-[#0A1628] text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-[#0A1628]">Patient Appointments</h2>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search patients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A1628] focus:border-transparent w-48 md:w-64"
              />
            </div>

            <div className="relative">
              <button
                onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                <Filter className="w-4 h-4" />
                Filter
                {statusFilter !== 'all' && (
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                )}
              </button>

              {showFilterDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                  <button
                    onClick={() => {
                      setStatusFilter('all');
                      setShowFilterDropdown(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                      statusFilter === 'all' ? 'bg-blue-50 text-[#0A1628] font-medium' : 'text-gray-700'
                    }`}
                  >
                    All Patients
                  </button>
                  <button
                    onClick={() => {
                      setStatusFilter('attended');
                      setShowFilterDropdown(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                      statusFilter === 'attended' ? 'bg-blue-50 text-[#0A1628] font-medium' : 'text-gray-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      Attended
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      setStatusFilter('pending');
                      setShowFilterDropdown(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                      statusFilter === 'pending' ? 'bg-blue-50 text-[#0A1628] font-medium' : 'text-gray-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-yellow-500" />
                      Pending
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-gray-500 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading patients...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#0A1628] text-white">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold w-16">#</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold w-[200px]">
                      Patient Name
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Service</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold w-[120px]">Date</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold w-[110px]">Time</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold w-[130px]">Status</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold w-[90px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredPatients.map((patient, index) => (
                    <tr key={patient.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-sm text-gray-500">{index + 1}</td>
                      <td className="px-4 py-3 text-sm font-medium text-[#0A1628]">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-[#0A1628] text-white rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0">
                            {patient.name
                              .split(' ')
                              .map((n) => n[0])
                              .join('')}
                          </div>
                          <span className="truncate">{patient.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 truncate max-w-[200px]">
                        {patient.service}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 whitespace-nowrap">
                        {patient.date}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 whitespace-nowrap">
                        {patient.time}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(patient.status)}
                          {getStatusBadge(patient.status)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          title={`Delete ${patient.name}'s appointment`}
                          aria-label={`Delete ${patient.name}'s appointment`}
                          disabled={deletingPatientId === patient.id}
                          onClick={() => {
                            setDeleteError('');
                            setPatientToDelete(patient);
                          }}
                          className="inline-flex items-center justify-center p-2 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {deletingPatientId === patient.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredPatients.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No patients found with the current filters.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

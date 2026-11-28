'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import PatientRegistrationForm, { type PatientRegistrationData } from '@/components/PatientRegistrationForm';
import { getServiceByDepartment } from '@/lib/departments';
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CheckCircle,
  Clock3,
  Loader2,
  Plus,
  UserRound,
  Users,
} from 'lucide-react';

interface Appointment {
  _id: string;
  patientName: string;
  phoneNumber: string;
  department: string;
  preferredDate: string;
  preferredTime: string;
  status: 'Confirmed' | 'Completed' | 'Cancelled';
  photoUrl?: string;
  createdAt?: string;
}

function isAppointment(value: unknown): value is Appointment {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const appointment = value as Record<string, unknown>;
  return (
    typeof appointment._id === 'string' &&
    typeof appointment.patientName === 'string' &&
    typeof appointment.phoneNumber === 'string' &&
    typeof appointment.department === 'string' &&
    typeof appointment.preferredDate === 'string' &&
    typeof appointment.preferredTime === 'string' &&
    ['Confirmed', 'Completed', 'Cancelled'].includes(String(appointment.status)) &&
    (appointment.photoUrl === undefined || typeof appointment.photoUrl === 'string') &&
    (appointment.createdAt === undefined || typeof appointment.createdAt === 'string')
  );
}

function getLocalDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getInitials(name: string) {
  return name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
}

function statusStyle(status: Appointment['status']) {
  if (status === 'Completed') return 'bg-emerald-50 text-emerald-700 ring-emerald-600/20';
  if (status === 'Cancelled') return 'bg-rose-50 text-rose-700 ring-rose-600/20';
  return 'bg-amber-50 text-amber-700 ring-amber-600/20';
}

export default function ReceptionistDashboard() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const today = getLocalDate();

  useEffect(() => {
    let cancelled = false;

    async function loadAppointments() {
      try {
        const response = await fetch('/api/appointments', { cache: 'no-store' });
        const result: unknown = await response.json();
        if (!response.ok) {
          const message = result && typeof result === 'object' && 'error' in result
            ? result.error
            : 'Could not load appointments.';
          throw new Error(typeof message === 'string' ? message : 'Could not load appointments.');
        }
        if (!Array.isArray(result) || !result.every(isAppointment)) {
          throw new Error('Received an invalid appointments response.');
        }
        if (!cancelled) setAppointments(result);
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load appointments.');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadAppointments();
    return () => {
      cancelled = true;
    };
  }, []);

  async function addPatient(data: PatientRegistrationData) {
    const response = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        symptoms: data.symptoms.trim() || 'Not provided',
        price: getServiceByDepartment(data.department)?.price ?? 0,
      }),
    });
    const result: unknown = await response.json();
    if (!response.ok) {
      const message = result && typeof result === 'object' && 'error' in result
        ? result.error
        : 'Could not add patient.';
      throw new Error(typeof message === 'string' ? message : 'Could not add patient.');
    }
    if (!isAppointment(result)) throw new Error('Received an invalid patient response.');
    setAppointments(current => [result, ...current]);
  }

  const todayAppointments = appointments
    .filter(appointment => appointment.preferredDate === today)
    .sort((first, second) => first.preferredTime.localeCompare(second.preferredTime));
  const waitingToday = todayAppointments.filter(appointment => appointment.status === 'Confirmed').length;
  const completedToday = todayAppointments.filter(appointment => appointment.status === 'Completed').length;
  const stats = [
    {
      label: 'Registered patients',
      value: appointments.length,
      icon: Users,
      tint: 'bg-indigo-50 text-indigo-600 ring-indigo-600/10',
    },
    {
      label: "Today's appointments",
      value: todayAppointments.length,
      icon: CalendarDays,
      tint: 'bg-sky-50 text-sky-600 ring-sky-600/10',
    },
    {
      label: 'Waiting today',
      value: waitingToday,
      icon: Clock3,
      tint: 'bg-amber-50 text-amber-600 ring-amber-600/10',
    },
    {
      label: 'Completed today',
      value: completedToday,
      icon: CheckCircle,
      tint: 'bg-emerald-50 text-emerald-600 ring-emerald-600/10',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
            Front desk
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Receptionist dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Today&apos;s schedule and patient records at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/receptionist/visits"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <CalendarCheck className="h-4 w-4" />
            Scheduled visits
          </Link>
          <button
            type="button"
            onClick={() => setIsAddPatientOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add patient
          </button>
        </div>
      </header>

      {isAddPatientOpen && (
        <PatientRegistrationForm
          onClose={() => setIsAddPatientOpen(false)}
          onCreate={addPatient}
        />
      )}

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section aria-label="Clinic reception statistics" className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(stat => {
          const Icon = stat.icon;
          return (
            <article key={stat.label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{stat.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">
                    {isLoading ? '—' : stat.value}
                  </p>
                </div>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${stat.tint}`}>
                  <Icon className="h-5 w-5" />
                </span>
              </div>
            </article>
          );
        })}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_0.9fr]">
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
          <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Today&apos;s appointments</h2>
              <p className="mt-0.5 text-xs text-slate-500">Sorted by scheduled time</p>
            </div>
            <Link href="/receptionist/visits" className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </header>

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading appointments...
            </div>
          ) : todayAppointments.length ? (
            <div className="divide-y divide-slate-100">
              {todayAppointments.slice(0, 8).map(appointment => (
                <Link
                  key={appointment._id}
                  href={`/receptionist/patients/${encodeURIComponent(appointment._id)}`}
                  className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                >
                  {appointment.photoUrl ? (
                    <Image
                      src={appointment.photoUrl}
                      alt=""
                      width={40}
                      height={40}
                      unoptimized
                      className="h-10 w-10 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xs font-semibold text-indigo-600">
                      {getInitials(appointment.patientName)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{appointment.patientName}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {appointment.department} <span className="px-1 text-slate-300">·</span> {appointment.phoneNumber}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-slate-700">{appointment.preferredTime}</p>
                    <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${statusStyle(appointment.status)}`}>
                      {appointment.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-5 py-12 text-center">
              <CalendarDays className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">No appointments scheduled today</p>
              <p className="mt-1 text-xs text-slate-500">New and upcoming visits will appear here.</p>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
          <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Recently registered</h2>
              <p className="mt-0.5 text-xs text-slate-500">Latest patient records</p>
            </div>
            <Link href="/receptionist/patients" className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              All patients <ArrowRight className="h-4 w-4" />
            </Link>
          </header>

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading patients...
            </div>
          ) : appointments.length ? (
            <div className="divide-y divide-slate-100">
              {appointments.slice(0, 6).map(appointment => (
                <Link
                  key={appointment._id}
                  href={`/receptionist/patients/${encodeURIComponent(appointment._id)}`}
                  className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                    <UserRound className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">{appointment.patientName}</span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">
                      {appointment.phoneNumber} <span className="px-1 text-slate-300">·</span> {appointment.department}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-300" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-5 py-12 text-center">
              <Users className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">No patient records yet</p>
              <Link href="/receptionist/patients" className="mt-2 inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                Register a patient
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

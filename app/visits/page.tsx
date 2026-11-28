'use client';

import { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  CircleDot,
  Search,
  ChevronLeft,
  ChevronRight,
  Phone,
  ShieldCheck,
  ShieldOff,
  MessageCircle,
  Stethoscope,
  Loader2,
  CalendarX2,
} from 'lucide-react';

interface Appointment {
  _id: string;
  patientName: string;
  phoneNumber: string;
  patientType: 'New Patient' | 'Returning Patient';
  department: string;
  assignedDoctor: string | null;
  preferredDate: string;
  preferredTime: string;
  symptoms: string;
  hasInsurance: 'Yes' | 'No';
  status: 'Confirmed' | 'Completed' | 'Cancelled';
}

function statusStyle(status: Appointment['status']) {
  switch (status) {
    case 'Confirmed':
      return 'bg-indigo-50 text-indigo-700 ring-indigo-600/20';
    case 'Completed':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-600/20';
    case 'Cancelled':
      return 'bg-rose-50 text-rose-700 ring-rose-600/20';
  }
}

function statusIcon(status: Appointment['status']) {
  switch (status) {
    case 'Confirmed':
      return <CircleDot size={13} />;
    case 'Completed':
      return <CheckCircle2 size={13} />;
    case 'Cancelled':
      return <XCircle size={13} />;
  }
}

function initials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function VisitsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  async function loadAppointments() {
    try {
      setIsLoading(true);
      const res = await fetch('/api/appointments', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load appointments');
      const data: Appointment[] = await res.json();
      setAppointments(data);
    } catch (err) {
      setError('Could not load appointments. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, []);

  async function updateStatus(id: string, status: Appointment['status']) {
    setAppointments((prev) =>
      prev.map((a) => (a._id === id ? { ...a, status } : a))
    );
    try {
      await fetch(`/api/appointments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
    } catch (err) {
      console.error(err);
      loadAppointments();
    }
  }

  const filteredAppointments = appointments.filter((appt) => {
    const matchesSearch =
      appt.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appt.phoneNumber.replace(/\s/g, '').includes(searchTerm.replace(/\s/g, ''));
    const matchesStatus = statusFilter === 'all' || appt.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filteredAppointments.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedAppointments = filteredAppointments.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900">
            Appointments
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <MessageCircle size={14} className="text-emerald-600" />
            Bookings confirmed through the WhatsApp assistant
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Search & filter */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={17}
          />
          <input
            type="text"
            placeholder="Search by patient name or phone..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 shadow-sm transition focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
        >
          <option value="all">All Status</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-white py-16 text-slate-500 ring-1 ring-slate-200/70">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading appointments...
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedAppointments.map((appt) => (
            <div
              key={appt._id}
              className="rounded-2xl bg-white p-5 ring-1 ring-slate-200/70 shadow-sm transition hover:shadow-md"
            >
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                {/* Left: patient info */}
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-600 ring-1 ring-indigo-600/10">
                    {initials(appt.patientName)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">
                        {appt.patientName}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${
                          appt.patientType === 'New Patient'
                            ? 'bg-sky-50 text-sky-700 ring-sky-600/20'
                            : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                        }`}
                      >
                        {appt.patientType}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                      <span className="flex items-center gap-1">
                        <Phone size={12} /> {appt.phoneNumber}
                      </span>
                      <span className="h-1 w-1 rounded-full bg-slate-300" />
                      <span className="flex items-center gap-1 font-medium text-indigo-600">
                        <Stethoscope size={12} /> {appt.department}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {appt.assignedDoctor ? (
                        <>
                          Assigned to{' '}
                          <span className="font-medium text-slate-700">
                            {appt.assignedDoctor}
                          </span>
                        </>
                      ) : (
                        <span className="font-medium text-amber-600">
                          Doctor not yet assigned
                        </span>
                      )}
                    </p>
                    <p className="mt-2 max-w-md text-sm text-slate-600">
                      <span className="text-slate-400">Reason for visit:</span>{' '}
                      {appt.symptoms}
                    </p>
                  </div>
                </div>

                {/* Right: meta + status */}
                <div className="flex flex-wrap items-center gap-3 md:flex-col md:items-end">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200/70">
                      <Calendar size={13} className="text-slate-400" />
                      {appt.preferredDate}
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200/70">
                      <Clock size={13} className="text-slate-400" />
                      {appt.preferredTime}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${statusStyle(
                        appt.status
                      )}`}
                    >
                      {statusIcon(appt.status)}
                      <select
                        value={appt.status}
                        onChange={(e) =>
                          updateStatus(
                            appt._id,
                            e.target.value as Appointment['status']
                          )
                        }
                        className="cursor-pointer border-0 bg-transparent p-0 text-xs font-medium focus:outline-none focus:ring-0"
                        aria-label="Update appointment status"
                      >
                        <option value="Confirmed">Confirmed</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                    {appt.hasInsurance === 'Yes' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20">
                        <ShieldCheck size={12} /> Insured
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-500/20">
                        <ShieldOff size={12} /> No insurance
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {paginatedAppointments.length === 0 && (
            <div className="rounded-2xl bg-white py-16 text-center ring-1 ring-slate-200/70">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <CalendarX2 size={26} />
              </div>
              <p className="font-medium text-slate-700">No appointments found</p>
              <p className="text-sm text-slate-500">
                Try adjusting your search or filters.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      {filteredAppointments.length > itemsPerPage && (
        <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200/70 sm:flex-row">
          <p className="text-sm text-slate-500">
            Showing{' '}
            <span className="font-medium text-slate-700">
              {startIndex + 1}–
              {Math.min(startIndex + itemsPerPage, filteredAppointments.length)}
            </span>{' '}
            of{' '}
            <span className="font-medium text-slate-700">
              {filteredAppointments.length}
            </span>{' '}
            appointments
          </p>
          <div className="flex gap-1.5">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                onClick={() => setCurrentPage(i + 1)}
                className={`min-w-[34px] rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  currentPage === i + 1
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
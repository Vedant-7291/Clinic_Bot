import Link from 'next/link';
import { CalendarCheck, UserRound } from 'lucide-react';

export default function ReceptionistDashboard() {
  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-8">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#3B82F6]">
          Receptionist dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#0A1628]">Front desk</h1>
        <p className="mt-2 text-gray-500">
          Manage patient records and the clinic&apos;s scheduled visits.
        </p>
      </header>
      <div className="grid gap-5 sm:grid-cols-2">
        <Link href="/visits" className="card group p-6">
          <CalendarCheck className="mb-4 text-[#1A3A5C]" size={28} />
          <h2 className="text-lg font-semibold text-[#0A1628]">Scheduled visits</h2>
          <p className="mt-2 text-sm text-gray-500">Review and update appointment status.</p>
          <span className="mt-5 inline-block text-sm font-semibold text-[#1A3A5C] group-hover:underline">
            Open visits
          </span>
        </Link>
        <Link href="/patients" className="card group p-6">
          <UserRound className="mb-4 text-[#1A3A5C]" size={28} />
          <h2 className="text-lg font-semibold text-[#0A1628]">Patients</h2>
          <p className="mt-2 text-sm text-gray-500">Find patient records and register walk-ins.</p>
          <span className="mt-5 inline-block text-sm font-semibold text-[#1A3A5C] group-hover:underline">
            Open patients
          </span>
        </Link>
      </div>
    </div>
  );
}

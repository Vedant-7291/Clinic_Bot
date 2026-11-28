import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Types } from 'mongoose';
import { ArrowLeft, CalendarDays, Phone, UserRound } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import Appointment from '@/models/Appointments';

function Detail({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3.5">
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</dt>
      <dd className="mt-1.5 break-words text-sm font-medium leading-5 text-slate-900">{value || '—'}</dd>
    </div>
  );
}

export default async function ReceptionistPatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) notFound();

  await connectDB();
  const patient = await Appointment.findById(id).select('-photoDataUrl').lean();
  if (!patient) notFound();

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
      <Link
        href="/receptionist/patients"
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-sky-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to patient records
      </Link>

      <article className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/70">
        <header className="flex flex-col gap-4 bg-gradient-to-br from-white to-sky-50 p-5 sm:flex-row sm:items-center sm:p-7">
          {patient.photoUrl ? (
            <Image
              src={patient.photoUrl}
              alt={`${patient.patientName} photo`}
              width={76}
              height={76}
              unoptimized
              className="h-[76px] w-[76px] shrink-0 rounded-2xl object-cover ring-4 ring-white shadow-sm"
            />
          ) : (
            <span className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 ring-4 ring-white shadow-sm">
              <UserRound className="h-9 w-9" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-700">Patient record</p>
            <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-slate-900">
              {patient.patientName}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              <span>{patient.patientCode || 'No patient code'}</span>
              <span>{patient.department}</span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                {patient.phoneNumber}
              </span>
            </div>
          </div>
          <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${
            patient.status === 'Completed'
              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
              : patient.status === 'Cancelled'
                ? 'bg-rose-50 text-rose-700 ring-rose-600/20'
                : 'bg-amber-50 text-amber-700 ring-amber-600/20'
          }`}>
            {patient.status}
          </span>
        </header>

        <div className="grid gap-5 border-t border-slate-100 bg-slate-50/60 p-4 sm:p-6 md:grid-cols-2">
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
            <div className="mb-4 flex items-center gap-2.5">
              <CalendarDays className="h-5 w-5 text-sky-700" />
              <h2 className="font-semibold text-slate-900">Appointment</h2>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              <Detail label="Visit date" value={patient.preferredDate} />
              <Detail label="Visit time" value={patient.preferredTime} />
              <Detail label="Patient type" value={patient.patientType} />
              <Detail label="Assigned doctor" value={patient.assignedDoctor} />
            </dl>
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
            <div className="mb-4 flex items-center gap-2.5">
              <UserRound className="h-5 w-5 text-sky-700" />
              <h2 className="font-semibold text-slate-900">Patient information</h2>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              <Detail label="Phone number" value={patient.phoneNumber} />
              <Detail label="Patient code" value={patient.patientCode} />
              <Detail label="Sex" value={patient.sex} />
              <Detail label="Age" value={patient.age} />
            </dl>
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 md:col-span-2">
            <h2 className="mb-4 font-semibold text-slate-900">Visit notes and history</h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              <Detail label="Symptoms / reason for visit" value={patient.symptoms} />
              <Detail label="History" value={patient.history} />
              <Detail label="Known case of" value={patient.knownCaseOf} />
              <Detail label="Sensitive to" value={patient.sensitiveTo} />
              <Detail label="Past / personal history" value={patient.pastPersonalHistory} />
              <Detail label="Remarks" value={patient.remarks} />
            </dl>
          </section>
        </div>
      </article>
    </div>
  );
}

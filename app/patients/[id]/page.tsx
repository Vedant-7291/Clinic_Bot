import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Types } from 'mongoose';
import { ArrowLeft, CalendarDays, Clock, UserRound } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import Appointment from '@/models/Appointments';

function Detail({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-slate-900">{value || '—'}</dd>
    </div>
  );
}

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) notFound();

  await connectDB();
  const patient = await Appointment.findById(id).select('-photoDataUrl').lean();
  if (!patient) notFound();

  const statusClass = patient.status === 'Completed'
    ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
    : patient.status === 'Cancelled'
      ? 'bg-rose-50 text-rose-700 ring-rose-600/20'
      : 'bg-amber-50 text-amber-700 ring-amber-600/20';

  return (
    <main className="mx-auto max-w-5xl p-6 lg:p-8">
      <Link href="/patients" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600">
        <ArrowLeft className="h-4 w-4" /> Back to patients
      </Link>

      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
        <div className="flex flex-col gap-5 border-b border-slate-200 p-6 sm:flex-row sm:items-center">
          {patient.photoUrl ? (
            <Image src={patient.photoUrl} alt={`${patient.patientName} photo`} width={72} height={72}
              unoptimized className="h-18 w-18 rounded-full object-cover" />
          ) : (
            <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <UserRound className="h-8 w-8" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{patient.patientName}</h1>
            <p className="mt-1 text-sm text-slate-500">{patient.patientCode || 'Patient'} · {patient.department}</p>
          </div>
          <span className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ${statusClass}`}>
            {patient.status}
          </span>
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-3">
          <section className="sm:col-span-2 lg:col-span-3">
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
              <CalendarDays className="h-4 w-4 text-indigo-500" /> Appointment
            </h2>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Detail label="Department" value={patient.department} />
              <Detail label="Patient code" value={patient.patientCode} />
              <Detail label="Patient type" value={patient.patientType} />
              <Detail label="Assigned doctor" value={patient.assignedDoctor} />
              <Detail label="Date" value={patient.preferredDate} />
              <Detail label="Time" value={patient.preferredTime} />
              <Detail label="Insurance" value={patient.hasInsurance} />
              <Detail label="Price" value={patient.price} />
            </dl>
          </section>

          <section className="sm:col-span-2 lg:col-span-3">
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-indigo-500" /> Patient information
            </h2>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Detail label="Phone" value={patient.phoneNumber} />
              <Detail label="Sex" value={patient.sex} />
              <Detail label="Age" value={patient.age} />
              <Detail label="Symptoms / complaint" value={patient.symptoms} />
              <Detail label="History" value={patient.history} />
              <Detail label="Known case of" value={patient.knownCaseOf} />
              <Detail label="Sensitive to" value={patient.sensitiveTo} />
              <Detail label="Past / personal history" value={patient.pastPersonalHistory} />
              <Detail label="Temperature (°C)" value={patient.temperature} />
              <Detail label="Blood pressure (mmHg)" value={patient.bloodPressure} />
              <Detail label="Weight (kg)" value={patient.weight} />
              <Detail label="RBS (mg/dL)" value={patient.rbs} />
              <Detail label="SpO2 (%)" value={patient.spo2} />
              <Detail label="Investigation findings" value={patient.investigationFindings} />
              <Detail label="Remarks" value={patient.remarks} />
            </dl>
          </section>
        </div>
      </section>
    </main>
  );
}

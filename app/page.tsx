'use client';

import {
  TrendingUp,
  Users,
  CalendarCheck,
  XCircle,
  IndianRupee,
  Activity,
  PieChart as PieChartIcon,
  Star,
  Timer,
  ArrowDownRight,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const monthlyData = [
  { month: 'Jan', revenue: 45000, appointments: 120 },
  { month: 'Feb', revenue: 52000, appointments: 135 },
  { month: 'Mar', revenue: 48000, appointments: 125 },
  { month: 'Apr', revenue: 61000, appointments: 150 },
  { month: 'May', revenue: 58000, appointments: 140 },
  { month: 'Jun', revenue: 67000, appointments: 165 },
];

const patientData = [
  { name: 'Cardiology', value: 35 },
  { name: 'Neurology', value: 25 },
  { name: 'Pediatrics', value: 20 },
  { name: 'Orthopedics', value: 15 },
  { name: 'Others', value: 5 },
];

// Light-friendly indigo / sky / emerald family
const COLORS = ['#4F6BED', '#60A5FA', '#34D399', '#FBBF24', '#CBD5E1'];

const statsCards = [
  {
    title: 'Total Revenue',
    value: '₹264,000',
    change: '+12.5%',
    icon: IndianRupee,
    tint: 'bg-indigo-50 text-indigo-600 ring-indigo-600/10',
  },
  {
    title: 'New Patients',
    value: '1,247',
    change: '+8.3%',
    icon: Users,
    tint: 'bg-emerald-50 text-emerald-600 ring-emerald-600/10',
  },
  {
    title: 'Total Appointments',
    value: '835',
    change: '+5.7%',
    icon: CalendarCheck,
    tint: 'bg-sky-50 text-sky-600 ring-sky-600/10',
  },
  {
    title: 'Cancellations',
    value: '42',
    change: '-2.1%',
    icon: XCircle,
    tint: 'bg-rose-50 text-rose-600 ring-rose-600/10',
  },
];

const tooltipStyle = {
  backgroundColor: 'white',
  border: '1px solid #E2E8F0',
  borderRadius: '12px',
  boxShadow: '0 8px 24px -6px rgba(15, 23, 42, 0.12)',
  fontSize: '12px',
  padding: '8px 12px',
} as const;

export default function StatisticsPage() {
  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900">
          Statistics
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Overview of your clinic&apos;s performance metrics
        </p>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statsCards.map((stat) => {
          const Icon = stat.icon;
          const isPositive = stat.change.startsWith('+');
          return (
            <div
              key={stat.title}
              className="rounded-2xl bg-white p-5 ring-1 ring-slate-200/70 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    {stat.title}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                    {stat.value}
                  </p>
                  <span
                    className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${
                      isPositive ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {stat.change} from last month
                  </span>
                </div>
                <div
                  className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ring-1 ${stat.tint}`}
                >
                  <Icon size={20} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Line chart */}
        <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200/70 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Revenue &amp; Appointments
            </h2>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="h-0.5 w-3 rounded-full bg-indigo-500" />
                <span className="text-slate-500">Revenue</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-0.5 w-3 rounded-full bg-sky-400" />
                <span className="text-slate-500">Appointments</span>
              </div>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis
                  dataKey="month"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: '#E2E8F0' }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="revenue"
                  stroke="#4F6BED"
                  strokeWidth={2.5}
                  dot={{ fill: '#4F6BED', r: 3 }}
                  activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="appointments"
                  stroke="#38BDF8"
                  strokeWidth={2.5}
                  dot={{ fill: '#38BDF8', r: 3 }}
                  activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie chart */}
        <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200/70 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-600/10">
              <PieChartIcon size={18} />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Patient Distribution
            </h2>
          </div>
          <div className="flex h-80 items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={patientData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="#fff"
                  strokeWidth={2}
                >
                  {patientData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  verticalAlign="bottom"
                  height={40}
                  iconType="circle"
                  formatter={(value) => (
                    <span className="text-sm text-slate-600">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom mini-cards */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200/70 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-600/10">
              <Star size={18} />
            </div>
            <h3 className="font-semibold text-slate-900">Patient Satisfaction</h3>
          </div>
          <div className="flex items-end gap-1.5">
            <span className="text-3xl font-semibold tracking-tight text-slate-900">4.8</span>
            <span className="mb-1 text-sm text-slate-400">/ 5.0</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">Based on 847 reviews</p>
        </div>

        <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200/70 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-600/10">
              <Timer size={18} />
            </div>
            <h3 className="font-semibold text-slate-900">Average Wait Time</h3>
          </div>
          <div className="flex items-end gap-1.5">
            <span className="text-3xl font-semibold tracking-tight text-slate-900">12</span>
            <span className="mb-1 text-sm text-slate-400">minutes</span>
          </div>
          <p className="mt-1 inline-flex items-center gap-1 text-sm text-emerald-600">
            <ArrowDownRight size={14} /> 8% from last month
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200/70 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-600/10">
              <Activity size={18} />
            </div>
            <h3 className="font-semibold text-slate-900">Appointment Rate</h3>
          </div>
          <div className="flex items-end gap-1.5">
            <span className="text-3xl font-semibold tracking-tight text-slate-900">94%</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Appointments kept vs scheduled
          </p>
        </div>
      </div>
    </div>
  );
}
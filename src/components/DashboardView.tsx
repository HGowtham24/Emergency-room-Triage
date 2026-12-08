import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { PatientRecord, QueuedPatient, SEVERITY_META, SeverityLevel } from '../types/triage';
import { SeverityLabel } from './SeverityLabel';

interface DashboardViewProps {
  allPatients: PatientRecord[];
  waitingQueue: QueuedPatient[];
  treatedPatients: PatientRecord[];
  nextPatient: PatientRecord | null;
  onTreatNext: () => void;
  onNavigate: (page: 'register' | 'queue' | 'records' | 'history') => void;
}

export function DashboardView({
  allPatients,
  waitingQueue,
  treatedPatients,
  nextPatient,
  onTreatNext,
  onNavigate,
}: DashboardViewProps) {
  const waitingBySeverity: Record<SeverityLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const totalBySeverity: Record<SeverityLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };

  for (const p of allPatients) {
    totalBySeverity[p.severity] += 1;
    if (p.status === 'Waiting') {
      waitingBySeverity[p.severity] += 1;
    }
  }

  const maxWaiting = Math.max(1, ...Object.values(waitingBySeverity));

  return (
    <div className="space-y-8">
      {/* KPI Summary Strip */}
      <section aria-label="Triage Summary Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Registered</p>
          <p className="mt-2 text-3xl font-display font-semibold text-slate-900 font-mono tabular-nums">
            {allPatients.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">All recorded visits</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Currently Waiting</p>
          <p className="mt-2 text-3xl font-display font-semibold text-slate-900 font-mono tabular-nums">
            {waitingQueue.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active in Min-Heap queue</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Patients Treated</p>
          <p className="mt-2 text-3xl font-display font-semibold text-slate-900 font-mono tabular-nums">
            {treatedPatients.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Completed triage care</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Critical Waiting</p>
          <p className="mt-2 text-3xl font-display font-semibold text-red-700 font-mono tabular-nums">
            {waitingBySeverity[1]}
          </p>
          <p className="mt-1 text-xs text-slate-500">Priority 1 (Red)</p>
        </div>
      </section>

      {/* Primary Split: Next Patient Anchor + Severity Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-display font-semibold text-slate-900">
                  Next Patient for Treatment
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Top of Min-Heap without dequeueing until marked treated
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('queue')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View Full Queue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {nextPatient ? (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                      <span>{nextPatient.patientId}</span>
                      <span aria-hidden="true">·</span>
                      <span>Arrival #{nextPatient.arrivalOrder}</span>
                      <span aria-hidden="true">·</span>
                      <span>{nextPatient.arrivalTime}</span>
                    </div>
                    <h3 className="mt-1 text-2xl font-display font-semibold text-slate-900">
                      {nextPatient.name}
                    </h3>
                  </div>
                  <div className="text-sm">
                    <SeverityLabel severity={nextPatient.severity} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-3 border-y border-slate-100 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 block">Age &amp; Gender</span>
                    <span className="font-medium text-slate-900 font-mono tabular-nums">
                      {nextPatient.age} yrs
                    </span>{' '}
                    <span className="text-slate-600">/ {nextPatient.gender}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-xs text-slate-500 block">Heap Priority Key</span>
                    <span className="font-mono text-xs text-slate-800 tabular-nums">
                      ({nextPatient.severity}, {nextPatient.arrivalOrder}, &apos;{nextPatient.patientId}&apos;)
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-xs text-slate-500 block">Reported Symptoms / Problem</span>
                  <p className="mt-1 text-sm text-slate-800 leading-relaxed">{nextPatient.symptoms}</p>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-slate-700">No patients currently waiting</p>
                <p className="mt-1 text-xs text-slate-500">
                  Register a new patient to populate the Min-Heap priority queue.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            {nextPatient ? (
              <button
                type="button"
                onClick={onTreatNext}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark Next Patient as Treated</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Register Patient</span>
              </button>
            )}
            <span className="text-xs text-slate-500">
              Severity assigned by authorized medical staff only
            </span>
          </div>
        </section>

        {/* Severity Breakdown */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-display font-semibold text-slate-900">
              Severity Distribution
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 pb-4 border-b border-slate-100">
              Waiting vs. total registered patients across triage levels
            </p>

            <div className="mt-5 space-y-4">
              {([1, 2, 3, 4] as SeverityLevel[]).map((level) => {
                const meta = SEVERITY_META[level];
                const waitingCount = waitingBySeverity[level];
                const totalCount = totalBySeverity[level];
                const widthPct = Math.round((waitingCount / maxWaiting) * 100);
                return (
                  <div key={level} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <SeverityLabel severity={level} />
                      <span className="font-mono tabular-nums text-slate-600">
                        <strong className="text-slate-900">{waitingCount}</strong> waiting · {totalCount} total
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${meta.barClass} transition-all duration-200`}
                        style={{ width: `${waitingCount === 0 ? 0 : Math.max(8, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Min-Heap ordering rule</span>
            <span className="font-mono text-slate-700">(priority, arrival_order, id)</span>
          </div>
        </section>
      </div>

      {/* Live Queue Snapshot */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900">
              Current Priority Waiting Order
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ordered strictly by lowest severity number first, then earliest arrival order
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Add Patient
          </button>
        </div>

        {waitingQueue.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            The waiting queue is empty.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Pos</th>
                  <th className="py-2.5 px-4">Patient ID</th>
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4">Severity</th>
                  <th className="py-2.5 px-4">Arrival Order</th>
                  <th className="py-2.5 px-4">Heap Tuple</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {waitingQueue.slice(0, 6).map((p, idx) => (
                  <tr key={p.patientId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500">
                      #{idx + 1}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums font-medium text-slate-900">
                      {p.patientId}
                    </td>
                    <td className="py-2.5 px-4 text-slate-900 font-medium">{p.name}</td>
                    <td className="py-2.5 px-4 text-xs">
                      <SeverityLabel severity={p.severity} />
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                      #{p.arrivalOrder}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-500">
                      {p.heapTuple}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

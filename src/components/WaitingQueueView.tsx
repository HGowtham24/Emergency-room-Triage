import { CheckCircle2 } from 'lucide-react';
import { PatientRecord, QueuedPatient } from '../types/triage';
import { SeverityLabel } from './SeverityLabel';

interface WaitingQueueViewProps {
  waitingQueue: QueuedPatient[];
  nextPatient: PatientRecord | null;
  onTreatNext: () => void;
  onTreatSpecific: (patientId: string) => void;
}

export function WaitingQueueView({
  waitingQueue,
  nextPatient,
  onTreatNext,
  onTreatSpecific,
}: WaitingQueueViewProps) {
  return (
    <div className="space-y-6">
      {/* Next Patient Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Next Patient in Min-Heap (Peek Without Removal)
            </p>
            {nextPatient ? (
              <div className="mt-1.5 space-y-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-display font-semibold text-slate-900">
                    {nextPatient.name}
                  </h2>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {nextPatient.patientId}
                  </span>
                  <span className="text-xs">
                    <SeverityLabel severity={nextPatient.severity} />
                  </span>
                </div>
                <p className="text-sm text-slate-600">{nextPatient.symptoms}</p>
              </div>
            ) : (
              <p className="mt-1.5 text-sm text-slate-600">
                Waiting queue is empty. No patients awaiting triage.
              </p>
            )}
          </div>

          {nextPatient && (
            <button
              type="button"
              onClick={onTreatNext}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Treat Next Patient</span>
            </button>
          )}
        </div>
      </section>

      {/* Queue Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900">
              Priority Waiting List ({waitingQueue.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sorted by tuple (priority_number, arrival_order, patient_id)
            </p>
          </div>
        </div>

        {waitingQueue.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No waiting patients in the queue.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Queue Rank</th>
                  <th className="py-3 px-4">Patient ID</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Symptoms</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Arrival Order</th>
                  <th className="py-3 px-4">Heap Tuple</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {waitingQueue.map((p, index) => (
                  <tr key={p.patientId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-700">
                      #{index + 1}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900">
                      {p.patientId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{p.name}</div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {p.age}y · {p.gender}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={p.symptoms}>
                      {p.symptoms}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <SeverityLabel severity={p.severity} />
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                      #{p.arrivalOrder}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500">
                      {p.heapTuple}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onTreatSpecific(p.patientId)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Mark Treated
                      </button>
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

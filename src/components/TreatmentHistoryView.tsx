import { PatientRecord } from '../types/triage';
import { SeverityLabel } from './SeverityLabel';

interface TreatmentHistoryViewProps {
  treatedPatients: PatientRecord[];
}

export function TreatmentHistoryView({ treatedPatients }: TreatmentHistoryViewProps) {
  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900">
              Completed Treatment History ({treatedPatients.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Archived records ordered by most recent treatment timestamp
            </p>
          </div>
        </div>

        {treatedPatients.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No patients have been marked as treated yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Patient ID</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Symptoms</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Arrival Time</th>
                  <th className="py-3 px-4">Treated Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {treatedPatients.map((p) => (
                  <tr key={p.patientId} className="hover:bg-slate-50/70 transition-colors">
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
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                      {p.arrivalTime}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-medium text-emerald-700">
                      {p.treatedTime}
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

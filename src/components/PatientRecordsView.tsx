import { FormEvent, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Gender, PatientRecord, SeverityLevel } from '../types/triage';
import { SeverityLabel } from './SeverityLabel';

interface PatientRecordsViewProps {
  patients: PatientRecord[];
  onUpdateDetails: (
    patientId: string,
    updates: { name: string; age: number; gender: Gender; symptoms: string },
  ) => void;
  onReassessSeverity: (patientId: string, newSeverity: SeverityLevel) => void;
  onTreatSpecific: (patientId: string) => void;
}

export function PatientRecordsView({
  patients,
  onUpdateDetails,
  onReassessSeverity,
  onTreatSpecific,
}: PatientRecordsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Waiting' | 'Treated'>('All');
  const [selectedId, setSelectedId] = useState<string>(patients[0]?.patientId ?? '');
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return patients.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.patientId.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.symptoms.toLowerCase().includes(q)
      );
    });
  }, [patients, searchQuery, statusFilter]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.patientId === selectedId) ?? filtered[0] ?? null,
    [patients, selectedId, filtered],
  );

  const [editName, setEditName] = useState('');
  const [editAge, setEditAge] = useState('');
  const [editGender, setEditGender] = useState<Gender>('Male');
  const [editSymptoms, setEditSymptoms] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const startEditing = (p: PatientRecord) => {
    setSelectedId(p.patientId);
    setEditingId(p.patientId);
    setEditName(p.name);
    setEditAge(String(p.age));
    setEditGender(p.gender);
    setEditSymptoms(p.symptoms);
    setNotice(null);
  };

  const handleSaveDetails = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    const numericAge = Number(editAge);
    if (!editName.trim() || !editSymptoms.trim() || !Number.isInteger(numericAge) || numericAge < 0 || numericAge > 130) {
      setNotice('Please provide valid name, symptoms, and age (0–130).');
      return;
    }
    onUpdateDetails(selectedPatient.patientId, {
      name: editName.trim(),
      age: numericAge,
      gender: editGender,
      symptoms: editSymptoms.trim(),
    });
    setEditingId(null);
    setNotice(`Updated patient record for ${selectedPatient.patientId}.`);
  };

  return (
    <div className="space-y-6">
      {/* Search & Status Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Patient ID or Name..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(['All', 'Waiting', 'Treated'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Records Table + Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold text-slate-900">
              Patient Directory ({filtered.length})
            </h2>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No matching patient records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">ID</th>
                    <th className="py-2.5 px-4">Name</th>
                    <th className="py-2.5 px-4">Severity</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((p) => {
                    const isSelected = selectedPatient?.patientId === p.patientId;
                    return (
                      <tr
                        key={p.patientId}
                        onClick={() => {
                          setSelectedId(p.patientId);
                          setEditingId(null);
                          setNotice(null);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-slate-100/80' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-mono tabular-nums font-medium text-slate-900">
                          {p.patientId}
                        </td>
                        <td className="py-2.5 px-4 text-slate-900">{p.name}</td>
                        <td className="py-2.5 px-4 text-xs">
                          <SeverityLabel severity={p.severity} compact />
                        </td>
                        <td className="py-2.5 px-4 text-xs font-medium text-slate-600">
                          {p.status}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Patient Detail & Reassessment Panel */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          {selectedPatient ? (
            <>
              <div className="pb-4 border-b border-slate-100 flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {selectedPatient.patientId} · Arrival #{selectedPatient.arrivalOrder}
                  </span>
                  <h3 className="mt-1 text-lg font-display font-semibold text-slate-900">
                    {selectedPatient.name}
                  </h3>
                </div>
                <span className="text-xs font-medium text-slate-700">
                  {selectedPatient.status}
                </span>
              </div>

              {notice && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800">
                  {notice}
                </div>
              )}

              {editingId === selectedPatient.patientId ? (
                <form onSubmit={handleSaveDetails} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Age</label>
                      <input
                        type="number"
                        min={0}
                        max={130}
                        value={editAge}
                        onChange={(e) => setEditAge(e.target.value)}
                        className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
                      <select
                        value={editGender}
                        onChange={(e) => setEditGender(e.target.value as Gender)}
                        className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Symptoms</label>
                    <textarea
                      rows={3}
                      value={editSymptoms}
                      onChange={(e) => setEditSymptoms(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="submit"
                      className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-4 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4 text-sm">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Age / Gender</span>
                      <span className="font-medium text-slate-900">
                        {selectedPatient.age} yrs · {selectedPatient.gender}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Arrival Time</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {selectedPatient.arrivalTime}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-xs text-slate-500 block">Medical Problem / Symptoms</span>
                    <p className="mt-1 text-slate-800 leading-relaxed">
                      {selectedPatient.symptoms}
                    </p>
                  </div>

                  <div>
                    <span className="text-xs text-slate-500 block mb-1.5">Current Severity</span>
                    <SeverityLabel severity={selectedPatient.severity} />
                  </div>

                  {selectedPatient.status === 'Waiting' ? (
                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <span className="text-xs font-medium text-slate-700 block">
                        Reassess Severity (Authorized Staff)
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {([1, 2, 3, 4] as SeverityLevel[]).map((level) => (
                          <button
                            key={level}
                            type="button"
                            onClick={() => {
                              onReassessSeverity(selectedPatient.patientId, level);
                              setNotice(
                                `Reassigned ${selectedPatient.patientId} to Severity ${level}. Queue resynchronized.`,
                              );
                            }}
                            className={`px-3 py-2 text-xs rounded-lg border text-left transition-colors cursor-pointer ${
                              selectedPatient.severity === level
                                ? 'border-slate-900 bg-slate-50 font-semibold'
                                : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <SeverityLabel severity={level} compact />
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => startEditing(selectedPatient)}
                          className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
                        >
                          Edit Patient Info
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onTreatSpecific(selectedPatient.patientId);
                            setNotice(`${selectedPatient.patientId} marked as Treated.`);
                          }}
                          className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                        >
                          Mark as Treated
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                      Treated at{' '}
                      <span className="font-mono tabular-nums text-slate-900">
                        {selectedPatient.treatedTime}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500">Select a patient record to inspect details.</p>
          )}
        </section>
      </div>
    </div>
  );
}

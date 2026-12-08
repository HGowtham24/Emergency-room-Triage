import { FormEvent, useState } from 'react';
import { Gender, SeverityLevel } from '../types/triage';
import { SeverityLabel } from './SeverityLabel';

interface RegisterPatientViewProps {
  onRegister: (input: {
    patientId: string;
    name: string;
    age: number;
    gender: Gender;
    symptoms: string;
    arrivalTime: string;
    severity: SeverityLevel;
  }) => { ok: boolean; message: string };
}

function getDefaultDateTimeLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(
    now.getHours(),
  )}:${pad(now.getMinutes())}`;
}

export function RegisterPatientView({ onRegister }: RegisterPatientViewProps) {
  const [patientId, setPatientId] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('32');
  const [gender, setGender] = useState<Gender>('Male');
  const [symptoms, setSymptoms] = useState('');
  const [arrivalLocal, setArrivalLocal] = useState(getDefaultDateTimeLocal);
  const [severity, setSeverity] = useState<SeverityLevel>(2);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericAge = Number(age);
    if (!Number.isInteger(numericAge) || numericAge < 0 || numericAge > 130) {
      setFeedback({ type: 'error', text: 'Age must be a whole number between 0 and 130.' });
      return;
    }

    const formattedArrival = arrivalLocal ? `${arrivalLocal.replace('T', ' ')}:00` : '';
    const result = onRegister({
      patientId,
      name,
      age: numericAge,
      gender,
      symptoms,
      arrivalTime: formattedArrival,
      severity,
    });

    if (result.ok) {
      setFeedback({ type: 'success', text: result.message });
      setPatientId('');
      setName('');
      setAge('32');
      setGender('Male');
      setSymptoms('');
      setArrivalLocal(getDefaultDateTimeLocal());
      setSeverity(2);
    } else {
      setFeedback({ type: 'error', text: result.message });
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-5 py-4 text-sm text-amber-900">
        <p className="font-medium">Authorized Medical Staff Assignment</p>
        <p className="mt-1 text-xs text-amber-800 leading-relaxed">
          This academic demonstration does not automatically diagnose conditions. Severity levels
          (1 = Critical through 4 = Low) must be evaluated and selected by authorized staff.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-lg font-display font-semibold text-slate-900">
            Patient Intake Form
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            New patients are persisted and immediately inserted into the Min-Heap waiting queue
          </p>
        </div>

        {feedback && (
          <div
            role="status"
            className={`rounded-lg px-4 py-3 text-sm border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="patient-id" className="block text-xs font-medium text-slate-700 mb-1.5">
              Patient ID (Unique)
            </label>
            <input
              id="patient-id"
              type="text"
              required
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              placeholder="e.g. ER-107"
              className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
            />
          </div>

          <div>
            <label htmlFor="patient-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Patient Full Name
            </label>
            <input
              id="patient-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
            />
          </div>

          <div>
            <label htmlFor="patient-age" className="block text-xs font-medium text-slate-700 mb-1.5">
              Age (Years)
            </label>
            <input
              id="patient-age"
              type="number"
              min={0}
              max={130}
              required
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
            />
          </div>

          <div>
            <label htmlFor="patient-gender" className="block text-xs font-medium text-slate-700 mb-1.5">
              Gender
            </label>
            <select
              id="patient-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="arrival-time" className="block text-xs font-medium text-slate-700 mb-1.5">
              Arrival Date &amp; Time
            </label>
            <input
              id="arrival-time"
              type="datetime-local"
              required
              value={arrivalLocal}
              onChange={(e) => setArrivalLocal(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              Staff-Assigned Severity Level
            </span>
            <div className="grid grid-cols-2 gap-2">
              {([1, 2, 3, 4] as SeverityLevel[]).map((level) => {
                const active = severity === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSeverity(level)}
                    className={`px-3 py-2 text-xs rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-slate-900 bg-slate-50 font-semibold'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <SeverityLabel severity={level} compact />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="symptoms" className="block text-xs font-medium text-slate-700 mb-1.5">
            Medical Problem / Symptoms
          </label>
          <textarea
            id="symptoms"
            rows={3}
            required
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="Describe primary complaint or observed symptoms..."
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
          />
        </div>

        <div className="pt-2 flex items-center justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Register &amp; Enqueue Patient
          </button>
        </div>
      </form>
    </div>
  );
}

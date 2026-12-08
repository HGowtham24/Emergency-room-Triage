/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ClipboardList,
  History,
  LayoutDashboard,
  ListOrdered,
  Menu,
  RotateCcw,
  UserPlus,
  X,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { PatientRecordsView } from './components/PatientRecordsView';
import { RegisterPatientView } from './components/RegisterPatientView';
import { TreatmentHistoryView } from './components/TreatmentHistoryView';
import { WaitingQueueView } from './components/WaitingQueueView';
import { Gender, PatientRecord, SEVERITY_META, SeverityLevel } from './types/triage';
import { INITIAL_SAMPLE_PATIENTS, TriageMinHeap } from './utils/minHeap';

type NavPage = 'dashboard' | 'register' | 'queue' | 'records' | 'history';

const STORAGE_KEY = 'er_triage_patients_v1';

function formatTimestampNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours(),
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function loadInitialPatients(): PatientRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SAMPLE_PATIENTS;
    const parsed = JSON.parse(raw) as PatientRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_SAMPLE_PATIENTS;
  } catch {
    return INITIAL_SAMPLE_PATIENTS;
  }
}

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'register', label: 'Register Patient', icon: UserPlus },
  { id: 'queue', label: 'Waiting Queue', icon: ListOrdered },
  { id: 'records', label: 'Patient Records', icon: ClipboardList },
  { id: 'history', label: 'Treatment History', icon: History },
];

const PAGE_TITLES: Record<NavPage, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Emergency Room Triage Dashboard',
    subtitle: 'Academic Min-Heap priority queue ordered by severity and arrival sequence',
  },
  register: {
    title: 'Register New Patient',
    subtitle: 'Intake registration with staff-assigned severity classification',
  },
  queue: {
    title: 'Priority Waiting Queue',
    subtitle: 'Waiting patients ordered by (priority_number, arrival_order, patient_id)',
  },
  records: {
    title: 'Patient Records & Reassessment',
    subtitle: 'Search records, update details, and reassess triage severity',
  },
  history: {
    title: 'Treatment History',
    subtitle: 'Completed emergency room triage encounters and timestamps',
  },
};

export default function App() {
  const [patients, setPatients] = useState<PatientRecord[]>(loadInitialPatients);
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
    } catch {
      // Ignore storage quota issues
    }
  }, [patients]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const triageHeap = useMemo(() => {
    const waiting = patients.filter((p) => p.status === 'Waiting');
    return new TriageMinHeap(waiting);
  }, [patients]);

  const waitingQueue = useMemo(() => triageHeap.getOrderedQueue(), [triageHeap]);
  const nextPatient = useMemo(() => triageHeap.peekNext(), [triageHeap]);
  const treatedPatients = useMemo(
    () =>
      patients
        .filter((p) => p.status === 'Treated')
        .sort((a, b) => (b.treatedTime ?? '').localeCompare(a.treatedTime ?? '')),
    [patients],
  );

  const handleRegisterPatient = (input: {
    patientId: string;
    name: string;
    age: number;
    gender: Gender;
    symptoms: string;
    arrivalTime: string;
    severity: SeverityLevel;
  }): { ok: boolean; message: string } => {
    const cleanId = input.patientId.trim();
    const cleanName = input.name.trim();
    const cleanSymptoms = input.symptoms.trim();

    if (!cleanId || cleanId.includes(' ')) {
      return { ok: false, message: 'Patient ID is required and cannot contain spaces.' };
    }
    if (!cleanName || !cleanSymptoms) {
      return { ok: false, message: 'Patient name and symptoms are required.' };
    }
    if (patients.some((p) => p.patientId.toLowerCase() === cleanId.toLowerCase())) {
      return {
        ok: false,
        message: `Patient ID "${cleanId}" is already registered. Please enter a unique ID.`,
      };
    }

    const nextArrivalOrder =
      patients.reduce((max, p) => Math.max(max, p.arrivalOrder), 0) + 1;
    const nowStr = formatTimestampNow();

    const newRecord: PatientRecord = {
      patientId: cleanId,
      name: cleanName,
      age: input.age,
      gender: input.gender,
      symptoms: cleanSymptoms,
      arrivalTime: input.arrivalTime || nowStr,
      arrivalOrder: nextArrivalOrder,
      severity: input.severity,
      status: 'Waiting',
      treatedTime: null,
      updatedAt: nowStr,
    };

    setPatients((prev) => [...prev, newRecord]);
    setToast(`Registered ${cleanName} (${cleanId}) at Arrival #${nextArrivalOrder}.`);
    return {
      ok: true,
      message: `Patient ${cleanName} (${cleanId}) added to the Priority Queue as Severity ${input.severity} (${SEVERITY_META[input.severity].label}).`,
    };
  };

  const handleTreatNext = () => {
    if (!nextPatient) return;
    const nowStr = formatTimestampNow();
    setPatients((prev) =>
      prev.map((p) =>
        p.patientId === nextPatient.patientId
          ? { ...p, status: 'Treated', treatedTime: nowStr, updatedAt: nowStr }
          : p,
      ),
    );
    setToast(`Marked ${nextPatient.name} (${nextPatient.patientId}) as Treated.`);
  };

  const handleTreatSpecific = (patientId: string) => {
    const target = patients.find((p) => p.patientId === patientId);
    if (!target || target.status !== 'Waiting') return;
    const nowStr = formatTimestampNow();
    setPatients((prev) =>
      prev.map((p) =>
        p.patientId === patientId
          ? { ...p, status: 'Treated', treatedTime: nowStr, updatedAt: nowStr }
          : p,
      ),
    );
    setToast(`Marked ${target.name} (${target.patientId}) as Treated.`);
  };

  const handleUpdateDetails = (
    patientId: string,
    updates: { name: string; age: number; gender: Gender; symptoms: string },
  ) => {
    const nowStr = formatTimestampNow();
    setPatients((prev) =>
      prev.map((p) =>
        p.patientId === patientId ? { ...p, ...updates, updatedAt: nowStr } : p,
      ),
    );
    setToast(`Updated details for ${patientId}.`);
  };

  const handleReassessSeverity = (patientId: string, newSeverity: SeverityLevel) => {
    const nowStr = formatTimestampNow();
    setPatients((prev) =>
      prev.map((p) =>
        p.patientId === patientId && p.status === 'Waiting'
          ? { ...p, severity: newSeverity, updatedAt: nowStr }
          : p,
      ),
    );
    setToast(`Reassessed ${patientId} to Severity ${newSeverity} (${SEVERITY_META[newSeverity].label}).`);
  };

  const handleResetDemo = () => {
    setPatients(INITIAL_SAMPLE_PATIENTS);
    setToast('Restored initial academic sample patient dataset.');
  };

  const currentMeta = PAGE_TITLES[activePage];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/30 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-red-600 shrink-0" />
              <span className="font-display font-semibold text-base tracking-tight text-slate-900 whitespace-nowrap">
                ER Triage Queue
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-slate-500 hover:text-slate-900"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav aria-label="Primary Sidebar Navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActivePage(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white font-medium'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'queue' && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isActive ? 'text-slate-300' : 'text-slate-400'
                      }`}
                    >
                      {waitingQueue.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Severity Legend */}
          <div className="pt-5 border-t border-slate-100 space-y-2.5">
            <p className="text-xs font-medium text-slate-500">Severity Scale</p>
            <ul className="space-y-1.5 text-xs">
              {([1, 2, 3, 4] as SeverityLevel[]).map((level) => {
                const meta = SEVERITY_META[level];
                return (
                  <li key={level} className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: meta.dotHex }}
                        aria-hidden="true"
                      />
                      <span>
                        {level} = {meta.label}
                      </span>
                    </span>
                    <span className="text-slate-400">{meta.colorName}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="p-5 border-t border-slate-100 space-y-3">
          <button
            type="button"
            onClick={handleResetDemo}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample Data</span>
          </button>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Academic demo only. Severity is assigned by authorized medical staff.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-display font-semibold text-slate-900 truncate">
                {currentMeta.title}
              </h1>
              <p className="text-xs text-slate-500 truncate">{currentMeta.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('register')}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Register Patient
          </button>
        </header>

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto">
          {toast && (
            <div
              role="status"
              className="mb-6 rounded-lg bg-slate-900 text-white px-4 py-3 text-sm flex items-center justify-between gap-4"
            >
              <span>{toast}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {activePage === 'dashboard' && (
            <DashboardView
              allPatients={patients}
              waitingQueue={waitingQueue}
              treatedPatients={treatedPatients}
              nextPatient={nextPatient}
              onTreatNext={handleTreatNext}
              onNavigate={(p) => setActivePage(p)}
            />
          )}

          {activePage === 'register' && (
            <RegisterPatientView onRegister={handleRegisterPatient} />
          )}

          {activePage === 'queue' && (
            <WaitingQueueView
              waitingQueue={waitingQueue}
              nextPatient={nextPatient}
              onTreatNext={handleTreatNext}
              onTreatSpecific={handleTreatSpecific}
            />
          )}

          {activePage === 'records' && (
            <PatientRecordsView
              patients={patients}
              onUpdateDetails={handleUpdateDetails}
              onReassessSeverity={handleReassessSeverity}
              onTreatSpecific={handleTreatSpecific}
            />
          )}

          {activePage === 'history' && (
            <TreatmentHistoryView treatedPatients={treatedPatients} />
          )}
        </main>
      </div>
    </div>
  );
}

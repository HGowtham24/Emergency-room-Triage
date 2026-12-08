export type SeverityLevel = 1 | 2 | 3 | 4;

export type Gender = 'Male' | 'Female' | 'Other';

export type PatientStatus = 'Waiting' | 'Treated';

export interface PatientRecord {
  patientId: string;
  name: string;
  age: number;
  gender: Gender;
  symptoms: string;
  arrivalTime: string;
  arrivalOrder: number;
  severity: SeverityLevel;
  status: PatientStatus;
  treatedTime: string | null;
  updatedAt: string;
}

export interface QueuedPatient extends PatientRecord {
  heapTuple: string;
}

export const SEVERITY_META: Record<
  SeverityLevel,
  {
    label: string;
    colorName: string;
    textClass: string;
    bgSoftClass: string;
    borderClass: string;
    dotHex: string;
    barClass: string;
  }
> = {
  1: {
    label: 'Critical',
    colorName: 'Red',
    textClass: 'text-red-700',
    bgSoftClass: 'bg-red-50',
    borderClass: 'border-red-200',
    dotHex: '#DC2626',
    barClass: 'bg-red-600',
  },
  2: {
    label: 'High',
    colorName: 'Orange',
    textClass: 'text-orange-700',
    bgSoftClass: 'bg-orange-50',
    borderClass: 'border-orange-200',
    dotHex: '#EA580C',
    barClass: 'bg-orange-500',
  },
  3: {
    label: 'Medium',
    colorName: 'Yellow',
    textClass: 'text-amber-700',
    bgSoftClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    dotHex: '#CA8A04',
    barClass: 'bg-amber-500',
  },
  4: {
    label: 'Low',
    colorName: 'Green',
    textClass: 'text-emerald-700',
    bgSoftClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    dotHex: '#16A34A',
    barClass: 'bg-emerald-600',
  },
};

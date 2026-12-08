import { PatientRecord, QueuedPatient, SeverityLevel } from '../types/triage';

interface HeapTuple {
  priority: SeverityLevel;
  arrivalOrder: number;
  patientId: string;
}

function compareTuples(a: HeapTuple, b: HeapTuple): number {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }
  if (a.arrivalOrder !== b.arrivalOrder) {
    return a.arrivalOrder - b.arrivalOrder;
  }
  return a.patientId.localeCompare(b.patientId);
}

/**
 * Min-Heap Priority Queue matching Python's heapq behavior for
 * (priority_number, arrival_order, patient_id) tuples.
 */
export class TriageMinHeap {
  private heap: HeapTuple[] = [];
  private patientMap = new Map<string, PatientRecord>();

  constructor(waitingPatients: PatientRecord[] = []) {
    this.rebuild(waitingPatients);
  }

  rebuild(waitingPatients: PatientRecord[]): void {
    this.heap = [];
    this.patientMap.clear();
    for (const patient of waitingPatients) {
      if (patient.status === 'Waiting') {
        this.push(patient);
      }
    }
  }

  push(patient: PatientRecord): void {
    this.patientMap.set(patient.patientId, patient);
    this.heap.push({
      priority: patient.severity,
      arrivalOrder: patient.arrivalOrder,
      patientId: patient.patientId,
    });
    this.siftUp(this.heap.length - 1);
  }

  peekNext(): PatientRecord | null {
    if (this.heap.length === 0) return null;
    const top = this.heap[0];
    return this.patientMap.get(top.patientId) ?? null;
  }

  popNext(): PatientRecord | null {
    if (this.heap.length === 0) return null;
    const top = this.heap[0];
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.siftDown(0);
    }
    const patient = this.patientMap.get(top.patientId) ?? null;
    this.patientMap.delete(top.patientId);
    return patient;
  }

  getOrderedQueue(): QueuedPatient[] {
    const clone = new TriageMinHeap(Array.from(this.patientMap.values()));
    const ordered: QueuedPatient[] = [];
    while (clone.size() > 0) {
      const next = clone.popNext();
      if (next) {
        ordered.push({
          ...next,
          heapTuple: `(${next.severity}, ${next.arrivalOrder}, '${next.patientId}')`,
        });
      }
    }
    return ordered;
  }

  size(): number {
    return this.heap.length;
  }

  private siftUp(index: number): void {
    let idx = index;
    while (idx > 0) {
      const parentIdx = Math.floor((idx - 1) / 2);
      if (compareTuples(this.heap[idx], this.heap[parentIdx]) < 0) {
        [this.heap[idx], this.heap[parentIdx]] = [this.heap[parentIdx], this.heap[idx]];
        idx = parentIdx;
      } else {
        break;
      }
    }
  }

  private siftDown(index: number): void {
    let idx = index;
    const length = this.heap.length;
    while (true) {
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      let smallest = idx;

      if (left < length && compareTuples(this.heap[left], this.heap[smallest]) < 0) {
        smallest = left;
      }
      if (right < length && compareTuples(this.heap[right], this.heap[smallest]) < 0) {
        smallest = right;
      }
      if (smallest !== idx) {
        [this.heap[idx], this.heap[smallest]] = [this.heap[smallest], this.heap[idx]];
        idx = smallest;
      } else {
        break;
      }
    }
  }
}

export const INITIAL_SAMPLE_PATIENTS: PatientRecord[] = [
  {
    patientId: 'ER-101',
    name: 'Rohan Mehta',
    age: 54,
    gender: 'Male',
    symptoms: 'Mild ankle sprain after slipping on stairs',
    arrivalTime: '2026-12-07 09:05:00',
    arrivalOrder: 1,
    severity: 4,
    status: 'Waiting',
    treatedTime: null,
    updatedAt: '2026-12-07 09:05:00',
  },
  {
    patientId: 'ER-102',
    name: 'Ananya Nair',
    age: 36,
    gender: 'Female',
    symptoms: 'High fever (103 F) with persistent chills and dizziness',
    arrivalTime: '2026-12-07 09:12:00',
    arrivalOrder: 2,
    severity: 2,
    status: 'Waiting',
    treatedTime: null,
    updatedAt: '2026-12-07 09:12:00',
  },
  {
    patientId: 'ER-103',
    name: 'Vikram Patel',
    age: 67,
    gender: 'Male',
    symptoms: 'Acute chest pain radiating to left arm and shortness of breath',
    arrivalTime: '2026-12-07 09:18:00',
    arrivalOrder: 3,
    severity: 1,
    status: 'Waiting',
    treatedTime: null,
    updatedAt: '2026-12-07 09:18:00',
  },
  {
    patientId: 'ER-104',
    name: 'Priya Deshmukh',
    age: 29,
    gender: 'Female',
    symptoms: 'Moderate forearm laceration requiring sutures',
    arrivalTime: '2026-12-07 09:24:00',
    arrivalOrder: 4,
    severity: 3,
    status: 'Waiting',
    treatedTime: null,
    updatedAt: '2026-12-07 09:24:00',
  },
  {
    patientId: 'ER-105',
    name: 'Kabir Verma',
    age: 45,
    gender: 'Male',
    symptoms: 'Severe allergic reaction with facial swelling and wheezing',
    arrivalTime: '2026-12-07 09:30:00',
    arrivalOrder: 5,
    severity: 1,
    status: 'Waiting',
    treatedTime: null,
    updatedAt: '2026-12-07 09:30:00',
  },
  {
    patientId: 'ER-106',
    name: 'Meera Iyer',
    age: 41,
    gender: 'Female',
    symptoms: 'Suspected wrist fracture with localized swelling',
    arrivalTime: '2026-12-07 09:36:00',
    arrivalOrder: 6,
    severity: 2,
    status: 'Waiting',
    treatedTime: null,
    updatedAt: '2026-12-07 09:36:00',
  },
  {
    patientId: 'ER-100',
    name: 'Suresh Kulkarni',
    age: 61,
    gender: 'Male',
    symptoms: 'Sudden vertigo and hypertensive spike stabilized in bay 2',
    arrivalTime: '2026-12-07 08:40:00',
    arrivalOrder: 0,
    severity: 2,
    status: 'Treated',
    treatedTime: '2026-12-07 09:02:00',
    updatedAt: '2026-12-07 09:02:00',
  },
];

import heapq
from typing import Any, Dict, List, Optional, Tuple


SEVERITY_LABELS: Dict[int, str] = {
    1: "Critical",
    2: "High",
    3: "Medium",
    4: "Low",
}

SEVERITY_COLORS: Dict[int, str] = {
    1: "Red",
    2: "Orange",
    3: "Yellow",
    4: "Green",
}


class TriagePriorityQueue:
    """
    Min-heap priority queue built with Python's `heapq` module.

    Each heap entry is a 3-element tuple:
        (priority_number, arrival_order, patient_id)

    Because Python compares tuples element by element:
      1. Lower `priority_number` (1=Critical < 2=High < 3=Medium < 4=Low) comes first.
      2. If two patients share the same severity, lower `arrival_order` comes first.
      3. `patient_id` uniquely identifies the record.
    """

    def __init__(self) -> None:
        self._heap: List[Tuple[int, int, str]] = []
        self._patient_map: Dict[str, Dict[str, Any]] = {}

    def clear(self) -> None:
        """Remove all items from the in-memory heap and lookup dictionary."""
        self._heap.clear()
        self._patient_map.clear()

    def is_empty(self) -> bool:
        """Return True when no patients are waiting in the queue."""
        return len(self._heap) == 0

    def size(self) -> int:
        """Return the number of waiting patients currently in the heap."""
        return len(self._heap)

    def push_patient(self, patient: Dict[str, Any]) -> None:
        """Insert a waiting patient into the min heap."""
        patient_id = str(patient["patient_id"])
        priority = int(patient["severity"])
        arrival_order = int(patient["arrival_order"])

        self._patient_map[patient_id] = dict(patient)
        heapq.heappush(self._heap, (priority, arrival_order, patient_id))

    def rebuild_from_patients(self, waiting_patients: List[Dict[str, Any]]) -> None:
        """
        Rebuild the entire min heap from the latest SQLite waiting records.
        This guarantees synchronization after registration, treatment, or reassessment.
        """
        self.clear()
        for patient in waiting_patients:
            self.push_patient(patient)

    def peek_next(self) -> Optional[Dict[str, Any]]:
        """
        Return the highest-priority patient WITHOUT removing them from the queue.
        Returns None if the queue is empty.
        """
        if not self._heap:
            return None
        _, _, patient_id = self._heap[0]
        return self._patient_map.get(patient_id)

    def pop_next(self) -> Optional[Dict[str, Any]]:
        """
        Remove and return the highest-priority patient from the queue.
        Returns None safely if the queue is empty.
        """
        if not self._heap:
            return None
        _, _, patient_id = heapq.heappop(self._heap)
        return self._patient_map.pop(patient_id, None)

    def get_ordered_waiting_list(self) -> List[Dict[str, Any]]:
        """
        Return all waiting patients in exact min-heap priority order
        without mutating the live queue.
        """
        ordered: List[Dict[str, Any]] = []
        temp_heap = list(self._heap)

        while temp_heap:
            priority, arrival_order, patient_id = heapq.heappop(temp_heap)
            patient_data = self._patient_map.get(patient_id)
            if patient_data is not None:
                entry = dict(patient_data)
                entry["heap_tuple"] = f"({priority}, {arrival_order}, '{patient_id}')"
                ordered.append(entry)

        return ordered

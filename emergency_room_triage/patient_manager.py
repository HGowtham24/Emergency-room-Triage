from datetime import datetime
from typing import Any, Dict, List, Optional

from database import (
    fetch_all_patients,
    fetch_patient_by_id,
    fetch_treated_patients,
    fetch_waiting_patients,
    get_next_arrival_order,
    initialize_database,
    insert_patient,
    mark_patient_treated,
    search_patients,
    update_patient_details,
    update_patient_severity,
)
from priority_queue import SEVERITY_COLORS, SEVERITY_LABELS, TriagePriorityQueue


VALID_GENDERS = ("Male", "Female", "Other")
VALID_SEVERITIES = (1, 2, 3, 4)


def validate_patient_fields(
    patient_id: str,
    name: str,
    age: int,
    gender: str,
    symptoms: str,
    severity: int,
) -> Dict[str, Any]:
    """Validate and normalize patient registration inputs."""
    clean_id = patient_id.strip()
    clean_name = name.strip()
    clean_symptoms = symptoms.strip()

    if not clean_id:
        raise ValueError("Patient ID is required.")
    if " " in clean_id:
        raise ValueError("Patient ID cannot contain spaces (e.g., use ER-101).")
    if not clean_name:
        raise ValueError("Patient name is required.")
    if not isinstance(age, int) or age < 0 or age > 130:
        raise ValueError("Age must be a whole number between 0 and 130.")
    if gender not in VALID_GENDERS:
        raise ValueError("Please select a valid gender.")
    if not clean_symptoms:
        raise ValueError("Medical problem or symptoms description is required.")
    if severity not in VALID_SEVERITIES:
        raise ValueError("Severity must be 1 (Critical), 2 (High), 3 (Medium), or 4 (Low).")

    return {
        "patient_id": clean_id,
        "name": clean_name,
        "age": age,
        "gender": gender,
        "symptoms": clean_symptoms,
        "severity": severity,
    }


class PatientManager:
    """
    Coordinates input validation, SQLite persistence, and the heapq priority queue.
    """

    def __init__(self) -> None:
        initialize_database()
        self.queue = TriagePriorityQueue()
        self.sync_queue()

    def sync_queue(self) -> None:
        """Synchronize the in-memory heapq queue with all Waiting patients in SQLite."""
        waiting_patients = fetch_waiting_patients()
        self.queue.rebuild_from_patients(waiting_patients)

    def register_patient(
        self,
        patient_id: str,
        name: str,
        age: int,
        gender: str,
        symptoms: str,
        arrival_time: str,
        severity: int,
    ) -> Dict[str, Any]:
        """Validate, save to SQLite, and enqueue a newly registered patient."""
        cleaned = validate_patient_fields(
            patient_id=patient_id,
            name=name,
            age=age,
            gender=gender,
            symptoms=symptoms,
            severity=severity,
        )

        if fetch_patient_by_id(cleaned["patient_id"]) is not None:
            raise ValueError(
                f"Patient ID '{cleaned['patient_id']}' is already registered. Please use a unique ID."
            )

        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        arrival_order = get_next_arrival_order()

        insert_patient(
            patient_id=cleaned["patient_id"],
            name=cleaned["name"],
            age=cleaned["age"],
            gender=cleaned["gender"],
            symptoms=cleaned["symptoms"],
            arrival_time=arrival_time,
            arrival_order=arrival_order,
            severity=cleaned["severity"],
            updated_at=now_str,
        )

        self.sync_queue()
        saved = fetch_patient_by_id(cleaned["patient_id"])
        assert saved is not None
        return saved

    def get_next_patient(self) -> Optional[Dict[str, Any]]:
        """Peek at the next patient due for treatment without removing them."""
        self.sync_queue()
        return self.queue.peek_next()

    def treat_next_patient(self) -> Optional[Dict[str, Any]]:
        """Pop the highest-priority patient from the heap and mark them Treated in SQLite."""
        self.sync_queue()
        next_patient = self.queue.pop_next()
        if next_patient is None:
            return None

        treated_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        updated = mark_patient_treated(next_patient["patient_id"], treated_time)
        if not updated:
            self.sync_queue()
            raise RuntimeError("Could not mark patient as treated. Please refresh and try again.")

        self.sync_queue()
        return fetch_patient_by_id(next_patient["patient_id"])

    def treat_specific_patient(self, patient_id: str) -> Optional[Dict[str, Any]]:
        """Mark a specific waiting patient as treated and resynchronize the queue."""
        patient = fetch_patient_by_id(patient_id)
        if patient is None:
            raise ValueError(f"Patient '{patient_id}' was not found.")
        if patient["status"] != "Waiting":
            raise ValueError(f"Patient '{patient_id}' has already been treated.")

        treated_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        if not mark_patient_treated(patient_id, treated_time):
            raise RuntimeError(f"Unable to mark patient '{patient_id}' as treated.")

        self.sync_queue()
        return fetch_patient_by_id(patient_id)

    def reassess_severity(self, patient_id: str, new_severity: int) -> Dict[str, Any]:
        """Allow authorized medical staff to update a waiting patient's severity."""
        if new_severity not in VALID_SEVERITIES:
            raise ValueError("Severity must be 1 (Critical), 2 (High), 3 (Medium), or 4 (Low).")

        patient = fetch_patient_by_id(patient_id)
        if patient is None:
            raise ValueError(f"Patient '{patient_id}' was not found.")
        if patient["status"] != "Waiting":
            raise ValueError("Only patients with status 'Waiting' can have severity reassessed.")

        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        update_patient_severity(patient_id, new_severity, now_str)
        self.sync_queue()

        updated = fetch_patient_by_id(patient_id)
        assert updated is not None
        return updated

    def update_patient_info(
        self,
        patient_id: str,
        name: str,
        age: int,
        gender: str,
        symptoms: str,
    ) -> Dict[str, Any]:
        """Update demographic or symptom details for an existing patient."""
        existing = fetch_patient_by_id(patient_id)
        if existing is None:
            raise ValueError(f"Patient '{patient_id}' was not found.")

        cleaned = validate_patient_fields(
            patient_id=patient_id,
            name=name,
            age=age,
            gender=gender,
            symptoms=symptoms,
            severity=int(existing["severity"]),
        )

        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        update_patient_details(
            patient_id=cleaned["patient_id"],
            name=cleaned["name"],
            age=cleaned["age"],
            gender=cleaned["gender"],
            symptoms=cleaned["symptoms"],
            updated_at=now_str,
        )
        self.sync_queue()

        updated = fetch_patient_by_id(patient_id)
        assert updated is not None
        return updated

    def get_waiting_queue(self) -> List[Dict[str, Any]]:
        """Return waiting patients in exact heapq priority order."""
        self.sync_queue()
        return self.queue.get_ordered_waiting_list()

    def get_all_patients(self) -> List[Dict[str, Any]]:
        """Return all registered patients."""
        return fetch_all_patients()

    def search_patient_records(self, query: str) -> List[Dict[str, Any]]:
        """Search patients by Patient ID or Name."""
        if not query.strip():
            return fetch_all_patients()
        return search_patients(query)

    def get_patient_by_id(self, patient_id: str) -> Optional[Dict[str, Any]]:
        """Return a single patient record by ID."""
        return fetch_patient_by_id(patient_id)

    def get_treatment_history(self) -> List[Dict[str, Any]]:
        """Return all treated patients sorted by treated_time descending."""
        return fetch_treated_patients()

    def get_dashboard_statistics(self) -> Dict[str, Any]:
        """Compute summary counts, severity breakdowns, and the next patient."""
        all_patients = fetch_all_patients()
        waiting_list = self.get_waiting_queue()
        treated_list = fetch_treated_patients()

        waiting_by_severity = {level: 0 for level in VALID_SEVERITIES}
        total_by_severity = {level: 0 for level in VALID_SEVERITIES}

        for patient in all_patients:
            sev = int(patient["severity"])
            total_by_severity[sev] = total_by_severity.get(sev, 0) + 1
            if patient["status"] == "Waiting":
                waiting_by_severity[sev] = waiting_by_severity.get(sev, 0) + 1

        return {
            "total_patients": len(all_patients),
            "waiting_count": len(waiting_list),
            "treated_count": len(treated_list),
            "waiting_by_severity": waiting_by_severity,
            "total_by_severity": total_by_severity,
            "next_patient": self.queue.peek_next(),
            "severity_labels": SEVERITY_LABELS,
            "severity_colors": SEVERITY_COLORS,
        }

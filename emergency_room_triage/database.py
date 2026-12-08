import os
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional


# Store the SQLite database inside the dedicated `database/` folder next to this file.
# Using Path(__file__).resolve().parent ensures only ONE `patients.db` is created
# regardless of which directory Streamlit is launched from.
BASE_DIR = Path(__file__).resolve().parent
DB_DIR = BASE_DIR / "database"
DB_PATH = DB_DIR / "patients.db"


def get_connection() -> sqlite3.Connection:
    """Create the database directory if needed and return a SQLite connection."""
    os.makedirs(DB_DIR, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def initialize_database() -> None:
    """Create the patients table automatically if it does not already exist."""
    try:
        with get_connection() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS patients (
                    patient_id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    age INTEGER NOT NULL CHECK (age >= 0 AND age <= 130),
                    gender TEXT NOT NULL,
                    symptoms TEXT NOT NULL,
                    arrival_time TEXT NOT NULL,
                    arrival_order INTEGER NOT NULL,
                    severity INTEGER NOT NULL CHECK (severity IN (1, 2, 3, 4)),
                    status TEXT NOT NULL DEFAULT 'Waiting' CHECK (status IN ('Waiting', 'Treated')),
                    treated_time TEXT,
                    updated_at TEXT NOT NULL
                )
                """
            )
            conn.commit()
    except sqlite3.Error as exc:
        raise RuntimeError(f"Failed to initialize SQLite database: {exc}") from exc


def get_next_arrival_order() -> int:
    """Return the next sequential integer arrival_order for tie-breaking."""
    try:
        with get_connection() as conn:
            cursor = conn.execute("SELECT COALESCE(MAX(arrival_order), 0) AS max_order FROM patients")
            row = cursor.fetchone()
            return int(row["max_order"]) + 1
    except sqlite3.Error as exc:
        raise RuntimeError(f"Failed to compute next arrival order: {exc}") from exc


def insert_patient(
    patient_id: str,
    name: str,
    age: int,
    gender: str,
    symptoms: str,
    arrival_time: str,
    arrival_order: int,
    severity: int,
    updated_at: str,
) -> None:
    """Insert a new waiting patient into SQLite, preventing duplicate IDs."""
    try:
        with get_connection() as conn:
            conn.execute(
                """
                INSERT INTO patients (
                    patient_id, name, age, gender, symptoms,
                    arrival_time, arrival_order, severity, status, treated_time, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Waiting', NULL, ?)
                """,
                (
                    patient_id,
                    name,
                    age,
                    gender,
                    symptoms,
                    arrival_time,
                    arrival_order,
                    severity,
                    updated_at,
                ),
            )
            conn.commit()
    except sqlite3.IntegrityError as exc:
        raise ValueError(f"Patient ID '{patient_id}' already exists.") from exc
    except sqlite3.Error as exc:
        raise RuntimeError(f"Database error while inserting patient: {exc}") from exc


def fetch_all_patients() -> List[Dict[str, Any]]:
    """Return all registered patients ordered by arrival_order ascending."""
    try:
        with get_connection() as conn:
            rows = conn.execute(
                "SELECT * FROM patients ORDER BY arrival_order ASC"
            ).fetchall()
            return [dict(row) for row in rows]
    except sqlite3.Error as exc:
        raise RuntimeError(f"Database error while fetching patients: {exc}") from exc


def fetch_waiting_patients() -> List[Dict[str, Any]]:
    """Return all patients with status 'Waiting'."""
    try:
        with get_connection() as conn:
            rows = conn.execute(
                "SELECT * FROM patients WHERE status = 'Waiting' ORDER BY severity ASC, arrival_order ASC"
            ).fetchall()
            return [dict(row) for row in rows]
    except sqlite3.Error as exc:
        raise RuntimeError(f"Database error while fetching waiting patients: {exc}") from exc


def fetch_treated_patients() -> List[Dict[str, Any]]:
    """Return all patients with status 'Treated', most recently treated first."""
    try:
        with get_connection() as conn:
            rows = conn.execute(
                "SELECT * FROM patients WHERE status = 'Treated' ORDER BY treated_time DESC, arrival_order ASC"
            ).fetchall()
            return [dict(row) for row in rows]
    except sqlite3.Error as exc:
        raise RuntimeError(f"Database error while fetching treatment history: {exc}") from exc


def fetch_patient_by_id(patient_id: str) -> Optional[Dict[str, Any]]:
    """Fetch a single patient record by exact Patient ID."""
    try:
        with get_connection() as conn:
            row = conn.execute(
                "SELECT * FROM patients WHERE patient_id = ?",
                (patient_id,),
            ).fetchone()
            return dict(row) if row else None
    except sqlite3.Error as exc:
        raise RuntimeError(f"Database error while fetching patient '{patient_id}': {exc}") from exc


def search_patients(query: str) -> List[Dict[str, Any]]:
    """Search patients by partial Patient ID or Name (case-insensitive)."""
    pattern = f"%{query.strip()}%"
    try:
        with get_connection() as conn:
            rows = conn.execute(
                """
                SELECT * FROM patients
                WHERE patient_id LIKE ? COLLATE NOCASE
                   OR name LIKE ? COLLATE NOCASE
                ORDER BY arrival_order ASC
                """,
                (pattern, pattern),
            ).fetchall()
            return [dict(row) for row in rows]
    except sqlite3.Error as exc:
        raise RuntimeError(f"Database error while searching patients: {exc}") from exc


def update_patient_details(
    patient_id: str,
    name: str,
    age: int,
    gender: str,
    symptoms: str,
    updated_at: str,
) -> bool:
    """Update editable demographic and symptom fields for a patient."""
    try:
        with get_connection() as conn:
            cursor = conn.execute(
                """
                UPDATE patients
                SET name = ?, age = ?, gender = ?, symptoms = ?, updated_at = ?
                WHERE patient_id = ?
                """,
                (name, age, gender, symptoms, updated_at, patient_id),
            )
            conn.commit()
            return cursor.rowcount > 0
    except sqlite3.Error as exc:
        raise RuntimeError(f"Database error while updating patient details: {exc}") from exc


def update_patient_severity(patient_id: str, new_severity: int, updated_at: str) -> bool:
    """Update the severity level assigned by authorized medical staff."""
    try:
        with get_connection() as conn:
            cursor = conn.execute(
                """
                UPDATE patients
                SET severity = ?, updated_at = ?
                WHERE patient_id = ? AND status = 'Waiting'
                """,
                (new_severity, updated_at, patient_id),
            )
            conn.commit()
            return cursor.rowcount > 0
    except sqlite3.Error as exc:
        raise RuntimeError(f"Database error while updating severity: {exc}") from exc


def mark_patient_treated(patient_id: str, treated_time: str) -> bool:
    """Mark a waiting patient as treated and record the treatment timestamp."""
    try:
        with get_connection() as conn:
            cursor = conn.execute(
                """
                UPDATE patients
                SET status = 'Treated', treated_time = ?, updated_at = ?
                WHERE patient_id = ? AND status = 'Waiting'
                """,
                (treated_time, treated_time, patient_id),
            )
            conn.commit()
            return cursor.rowcount > 0
    except sqlite3.Error as exc:
        raise RuntimeError(f"Database error while marking patient as treated: {exc}") from exc

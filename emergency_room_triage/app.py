from datetime import datetime
from typing import Any, Dict, List

import pandas as pd
import streamlit as st

from database import DB_PATH
from patient_manager import PatientManager, VALID_GENDERS
from priority_queue import SEVERITY_COLORS, SEVERITY_LABELS


st.set_page_config(
    page_title="Emergency Room Triage – Priority Queue",
    page_icon="🏥",
    layout="wide",
)

SEVERITY_HEX = {
    1: "#DC2626",  # Red
    2: "#EA580C",  # Orange
    3: "#CA8A04",  # Yellow
    4: "#16A34A",  # Green
}


def format_severity_badge(severity: int) -> str:
    """Return an HTML badge string for clear visual severity labeling."""
    label = SEVERITY_LABELS.get(severity, "Unknown")
    color_name = SEVERITY_COLORS.get(severity, "Gray")
    hex_color = SEVERITY_HEX.get(severity, "#475569")
    return (
        f"<span style='background-color:{hex_color}; color:white; "
        f"padding:3px 10px; border-radius:6px; font-weight:600; font-size:0.85rem;'>"
        f"{severity} - {label} ({color_name})</span>"
    )


def style_severity_cell(val: str) -> str:
    """Apply background and text colors to Pandas DataFrame severity cells."""
    if "Critical" in str(val):
        return "background-color: #FEE2E2; color: #991B1B; font-weight: 700;"
    if "High" in str(val):
        return "background-color: #FFEDD5; color: #9A3412; font-weight: 700;"
    if "Medium" in str(val):
        return "background-color: #FEF9C3; color: #854D0E; font-weight: 700;"
    if "Low" in str(val):
        return "background-color: #DCFCE7; color: #166534; font-weight: 700;"
    return ""


def get_manager() -> PatientManager:
    """Initialize and cache PatientManager in Streamlit session state."""
    if "patient_manager" not in st.session_state:
        st.session_state["patient_manager"] = PatientManager()
    manager: PatientManager = st.session_state["patient_manager"]
    manager.sync_queue()
    return manager


def patients_to_dataframe(patients: List[Dict[str, Any]], include_tuple: bool = False) -> pd.DataFrame:
    """Convert a list of patient dictionaries into a formatted Pandas DataFrame."""
    rows = []
    for index, p in enumerate(patients, start=1):
        sev = int(p["severity"])
        row = {
            "Queue Pos": index if include_tuple else None,
            "Patient ID": p["patient_id"],
            "Name": p["name"],
            "Age": p["age"],
            "Gender": p["gender"],
            "Symptoms": p["symptoms"],
            "Severity": f"{sev} - {SEVERITY_LABELS[sev]} ({SEVERITY_COLORS[sev]})",
            "Arrival Time": p["arrival_time"],
            "Arrival Order": p["arrival_order"],
            "Status": p["status"],
        }
        if include_tuple:
            row["Heap Tuple (priority, arrival, id)"] = p.get(
                "heap_tuple",
                f"({sev}, {p['arrival_order']}, '{p['patient_id']}')",
            )
        if p.get("treated_time"):
            row["Treated Time"] = p["treated_time"]
        if not include_tuple:
            row.pop("Queue Pos", None)
        rows.append(row)
    return pd.DataFrame(rows)


def render_dashboard(manager: PatientManager) -> None:
    """Render the main ER Triage Dashboard page."""
    st.title("Emergency Room Triage Dashboard")
    st.caption(
        "Academic Demonstration: Patients are ordered using a Python heapq Min-Heap by "
        "(Severity Priority, Arrival Order, Patient ID). Severity must be assigned by authorized medical staff."
    )

    stats = manager.get_dashboard_statistics()

    col1, col2, col3, col4 = st.columns(4)
    col1.metric("Total Registered Patients", stats["total_patients"])
    col2.metric("Currently Waiting", stats["waiting_count"])
    col3.metric("Patients Treated", stats["treated_count"])
    col4.metric("Critical Waiting", stats["waiting_by_severity"][1])

    st.divider()

    left_col, right_col = st.columns([1.15, 1])

    with left_col:
        st.subheader("Next Patient to Receive Treatment")
        next_patient = stats["next_patient"]
        if next_patient is None:
            st.info("No patients are currently waiting in the triage queue.")
        else:
            sev = int(next_patient["severity"])
            with st.container(border=True):
                st.markdown(format_severity_badge(sev), unsafe_allow_html=True)
                st.markdown(f"### {next_patient['name']} (`{next_patient['patient_id']}`)")
                st.write(
                    f"**Age / Gender:** {next_patient['age']} yrs / {next_patient['gender']}  \n"
                    f"**Symptoms:** {next_patient['symptoms']}  \n"
                    f"**Arrival Time:** {next_patient['arrival_time']} (Arrival Order #{next_patient['arrival_order']})"
                )
                if st.button("Mark Next Patient as Treated", type="primary", use_container_width=True):
                    try:
                        treated = manager.treat_next_patient()
                        if treated:
                            st.success(
                                f"{treated['name']} ({treated['patient_id']}) marked as Treated at {treated['treated_time']}."
                            )
                            st.rerun()
                    except Exception as exc:
                        st.error(str(exc))

    with right_col:
        st.subheader("Severity-Wise Waiting Counts")
        severity_df = pd.DataFrame(
            [
                {
                    "Severity Level": f"{level} - {SEVERITY_LABELS[level]} ({SEVERITY_COLORS[level]})",
                    "Waiting": stats["waiting_by_severity"][level],
                    "Total Registered": stats["total_by_severity"][level],
                }
                for level in (1, 2, 3, 4)
            ]
        )
        st.dataframe(
            severity_df.style.map(style_severity_cell, subset=["Severity Level"]),
            use_container_width=True,
            hide_index=True,
        )
        chart_df = pd.DataFrame(
            {
                "Waiting Patients": [
                    stats["waiting_by_severity"][1],
                    stats["waiting_by_severity"][2],
                    stats["waiting_by_severity"][3],
                    stats["waiting_by_severity"][4],
                ]
            },
            index=["1-Critical", "2-High", "3-Medium", "4-Low"],
        )
        st.bar_chart(chart_df)

    st.divider()
    st.subheader("Live Priority Queue Preview")
    waiting = manager.get_waiting_queue()
    if waiting:
        df = patients_to_dataframe(waiting, include_tuple=True)
        st.dataframe(
            df.style.map(style_severity_cell, subset=["Severity"]),
            use_container_width=True,
            hide_index=True,
        )
    else:
        st.write("Waiting queue is empty.")


def render_register_patient(manager: PatientManager) -> None:
    """Render the Patient Registration page."""
    st.title("Register New Emergency Patient")
    st.warning(
        "Authorized Medical Staff Only: Severity levels must be evaluated and assigned by "
        "authorized clinical personnel. This system does not perform medical diagnosis."
    )

    with st.form("register_patient_form", clear_on_submit=True):
        c1, c2 = st.columns(2)
        with c1:
            patient_id = st.text_input("Patient ID (Unique)*", placeholder="e.g., ER-101")
            name = st.text_input("Patient Full Name*", placeholder="e.g., Aarav Sharma")
            age = st.number_input("Age*", min_value=0, max_value=130, value=30, step=1)
            gender = st.selectbox("Gender*", options=VALID_GENDERS)

        with c2:
            arrival_date = st.date_input("Arrival Date*", value=datetime.now().date())
            arrival_clock = st.time_input("Arrival Time*", value=datetime.now().time().replace(microsecond=0))
            severity = st.selectbox(
                "Staff-Assigned Severity Level*",
                options=[1, 2, 3, 4],
                format_func=lambda s: f"{s} = {SEVERITY_LABELS[s]} ({SEVERITY_COLORS[s]})",
            )
            symptoms = st.text_area(
                "Medical Problem / Symptoms*",
                placeholder="Describe primary complaint or observed symptoms...",
                height=100,
            )

        submitted = st.form_submit_button("Register & Add to Priority Queue", type="primary")
        if submitted:
            arrival_dt_str = f"{arrival_date.strftime('%Y-%m-%d')} {arrival_clock.strftime('%H:%M:%S')}"
            try:
                saved = manager.register_patient(
                    patient_id=patient_id,
                    name=name,
                    age=int(age),
                    gender=gender,
                    symptoms=symptoms,
                    arrival_time=arrival_dt_str,
                    severity=int(severity),
                )
                st.success(
                    f"Patient {saved['name']} ({saved['patient_id']}) registered with Severity "
                    f"{saved['severity']} ({SEVERITY_LABELS[saved['severity']]}) and Arrival Order #{saved['arrival_order']}."
                )
            except ValueError as err:
                st.error(f"Validation Error: {err}")
            except Exception as exc:
                st.error(f"Unexpected Error: {exc}")


def render_waiting_queue(manager: PatientManager) -> None:
    """Render the Priority Waiting Queue page."""
    st.title("Emergency Waiting Queue (Min-Heap Order)")
    st.write(
        "Patients are sorted by `(priority_number, arrival_order, patient_id)`. "
        "Lower priority numbers are treated first; equal severities follow arrival order."
    )

    waiting = manager.get_waiting_queue()
    if not waiting:
        st.info("The waiting queue is currently empty. Register a patient to begin triage.")
        return

    next_patient = manager.get_next_patient()
    if next_patient:
        sev = int(next_patient["severity"])
        with st.container(border=True):
            col_info, col_action = st.columns([3, 1])
            with col_info:
                st.markdown(f"**Next Up:** {next_patient['name']} (`{next_patient['patient_id']}`)")
                st.markdown(format_severity_badge(sev), unsafe_allow_html=True)
                st.caption(
                    f"Symptoms: {next_patient['symptoms']} | Arrival Order: #{next_patient['arrival_order']}"
                )
            with col_action:
                if st.button("Treat Next Patient", type="primary", use_container_width=True):
                    treated = manager.treat_next_patient()
                    if treated:
                        st.success(f"Treated {treated['name']} ({treated['patient_id']}).")
                        st.rerun()

    st.subheader(f"Waiting List ({len(waiting)} Patients)")
    df = patients_to_dataframe(waiting, include_tuple=True)
    st.dataframe(
        df.style.map(style_severity_cell, subset=["Severity"]),
        use_container_width=True,
        hide_index=True,
    )


def render_patient_records(manager: PatientManager) -> None:
    """Render the Patient Management (search, view, edit, reassess severity) page."""
    st.title("Patient Records & Reassessment")

    col_search, col_filter = st.columns([2, 1])
    with col_search:
        search_query = st.text_input(
            "Search by Patient ID or Name",
            placeholder="Type patient ID (e.g., ER-101) or patient name...",
        )
    with col_filter:
        status_filter = st.selectbox("Filter by Status", options=["All", "Waiting", "Treated"])

    records = manager.search_patient_records(search_query)
    if status_filter != "All":
        records = [r for r in records if r["status"] == status_filter]

    if not records:
        st.info("No matching patient records found.")
        return

    df = patients_to_dataframe(records, include_tuple=False)
    st.dataframe(
        df.style.map(style_severity_cell, subset=["Severity"]),
        use_container_width=True,
        hide_index=True,
    )

    st.divider()
    st.subheader("View, Update Details, or Reassess Severity")
    selected_id = st.selectbox(
        "Select a Patient Record",
        options=[r["patient_id"] for r in records],
        format_func=lambda pid: next(
            (f"{r['patient_id']} — {r['name']} ({r['status']})" for r in records if r["patient_id"] == pid),
            pid,
        ),
    )

    patient = manager.get_patient_by_id(selected_id)
    if patient is None:
        return

    tab_details, tab_reassess = st.tabs(["Edit Patient Details", "Reassess Severity / Status"])

    with tab_details:
        with st.form("edit_patient_form"):
            c1, c2 = st.columns(2)
            with c1:
                edit_name = st.text_input("Full Name", value=patient["name"])
                edit_age = st.number_input("Age", min_value=0, max_value=130, value=int(patient["age"]), step=1)
                edit_gender = st.selectbox(
                    "Gender",
                    options=VALID_GENDERS,
                    index=VALID_GENDERS.index(patient["gender"]) if patient["gender"] in VALID_GENDERS else 0,
                )
            with c2:
                edit_symptoms = st.text_area("Medical Problem / Symptoms", value=patient["symptoms"], height=125)

            if st.form_submit_button("Save Updated Details", type="primary"):
                try:
                    updated = manager.update_patient_info(
                        patient_id=patient["patient_id"],
                        name=edit_name,
                        age=int(edit_age),
                        gender=edit_gender,
                        symptoms=edit_symptoms,
                    )
                    st.success(f"Updated record for {updated['name']} ({updated['patient_id']}).")
                    st.rerun()
                except ValueError as err:
                    st.error(str(err))

    with tab_reassess:
        st.markdown(format_severity_badge(int(patient["severity"])), unsafe_allow_html=True)
        st.write(f"**Current Status:** {patient['status']}")
        if patient["status"] == "Waiting":
            new_severity = st.selectbox(
                "Assign Updated Severity (Authorized Staff)",
                options=[1, 2, 3, 4],
                index=int(patient["severity"]) - 1,
                format_func=lambda s: f"{s} = {SEVERITY_LABELS[s]} ({SEVERITY_COLORS[s]})",
            )
            col_a, col_b = st.columns(2)
            with col_a:
                if st.button("Update Severity in Queue", type="primary", use_container_width=True):
                    try:
                        updated = manager.reassess_severity(patient["patient_id"], int(new_severity))
                        st.success(
                            f"Severity updated to {updated['severity']} ({SEVERITY_LABELS[updated['severity']]}). "
                            "Priority queue resynchronized."
                        )
                        st.rerun()
                    except ValueError as err:
                        st.error(str(err))
            with col_b:
                if st.button("Mark This Patient as Treated", use_container_width=True):
                    try:
                        treated = manager.treat_specific_patient(patient["patient_id"])
                        if treated:
                            st.success(f"{treated['name']} marked as Treated.")
                            st.rerun()
                    except ValueError as err:
                        st.error(str(err))
        else:
            st.info(f"This patient was treated on {patient['treated_time']}. Treated records are archived.")


def render_treatment_history(manager: PatientManager) -> None:
    """Render the Treatment History page."""
    st.title("Treatment History")
    treated = manager.get_treatment_history()

    if not treated:
        st.info("No patients have been marked as treated yet.")
        return

    st.metric("Total Treated Patients", len(treated))
    df = patients_to_dataframe(treated, include_tuple=False)
    st.dataframe(
        df.style.map(style_severity_cell, subset=["Severity"]),
        use_container_width=True,
        hide_index=True,
    )


def main() -> None:
    manager = get_manager()

    with st.sidebar:
        st.header("ER Triage System")
        st.caption("Priority Queue by Severity (`heapq`)")
        page = st.radio(
            "Navigation",
            options=[
                "Dashboard",
                "Register Patient",
                "Waiting Queue",
                "Patient Records",
                "Treatment History",
            ],
        )
        st.divider()
        st.markdown("**Severity Legend**")
        st.markdown(
            "- 🔴 **1 = Critical** (Red)\n"
            "- 🟠 **2 = High** (Orange)\n"
            "- 🟡 **3 = Medium** (Yellow)\n"
            "- 🟢 **4 = Low** (Green)"
        )
        st.divider()
        st.caption(f"SQLite Database:\n`{DB_PATH}`")

    if page == "Dashboard":
        render_dashboard(manager)
    elif page == "Register Patient":
        render_register_patient(manager)
    elif page == "Waiting Queue":
        render_waiting_queue(manager)
    elif page == "Patient Records":
        render_patient_records(manager)
    elif page == "Treatment History":
        render_treatment_history(manager)


if __name__ == "__main__":
    main()

# Emergency Room Triage – Priority Queue by Severity

A beginner-friendly academic mini-project demonstrating how an Emergency Room triage workflow prioritizes patients by medical severity rather than arrival time alone, using Python's `heapq` min-heap, SQLite, Pandas, and Streamlit.

> **Disclaimer:** This is an academic demonstration project, not a real clinical decision-making system. Severity levels are assigned by authorized medical staff.

## Project Structure

```text
emergency_room_triage/
├── app.py                # Streamlit UI and navigation pages
├── database.py           # SQLite database initialization and CRUD queries
├── priority_queue.py     # Min-heap priority queue using heapq
├── patient_manager.py    # Input validation and synchronization logic
├── requirements.txt      # Python dependencies
├── README.md             # Project documentation
└── database/
    └── patients.db       # Created automatically on first run
```

## Quick Start

```bash
cd emergency_room_triage
python -m venv venv
# Windows: venv\Scripts\activate | macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
streamlit run app.py
```

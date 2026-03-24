# Technical Design — Strength Tracking Web App

## 1. Architecture Overview

This is a single-user web application with:

- Frontend + Backend unified under a modern web stack
- PostgreSQL database
- Cloud deployment
- Progressive Web App (PWA) support

Architecture:

Client (Browser / Mobile PWA)
        |
Next.js App (Frontend + API routes)
        |
PostgreSQL Database (via Supabase)

---

## 2. Tech Stack

### Frontend

- Next.js (App Router)
- TypeScript
- TailwindCSS
- Recharts (for data visualization)
- React Hook Form (form handling)

### Backend

- Supabase (PostgreSQL + Auth optional later)
- Server Actions or API routes in Next.js

### Deployment

- Vercel (Frontend)
- Supabase Cloud (Database)

---

## 3. Database Schema

### 3.1 Exercise

Fields:

- id (UUID, PK)
- name (string)
- category (enum: weightlifting | gym | gymnastics)
- created_at (timestamp)

---

### 3.2 Session

Fields:

- id (UUID, PK)
- exercise_id (FK → Exercise)
- date (date)
- comment (text, nullable)
- created_at (timestamp)

---

### 3.3 Set

Fields:

- id (UUID, PK)
- session_id (FK → Session)
- reps (integer)
- weight (float, nullable)
- created_at (timestamp)

Rules:
- If weight is null → gymnastics set
- If weight is not null → weighted set

---

### 3.4 PR_Log (Recommended)

Fields:

- id (UUID, PK)
- exercise_id (FK → Exercise)
- session_id (FK → Session)
- rm_value (float)
- detected_at (timestamp)

Purpose:
- Preserve PR history even if formula changes later

---

## 4. Business Logic

### 4.1 1RM Calculation

Per Set:

1RM = weight × (1 + reps / 30)

Only applied if weight != null

---

### 4.2 Session Daily Max

For weighted exercises:

Daily Max = max(estimated 1RM across sets)

For gymnastics:

Daily Metric = total reps

---

### 4.3 PR Detection

On session save:

1. Calculate daily max
2. Retrieve historical max
3. If daily max > historical max:
   - Create PR_Log entry

---

### 4.4 Volume Calculation

Per Session:

Volume = sum(weight × reps)

Aggregations:

- Weekly volume
- Monthly volume
- Per exercise aggregation

---

## 5. Charts

Per Exercise:

- X axis → session date
- Y axis → daily max 1RM
- Highlight PR sessions
- Optional moving average smoothing
- Raw points always visible

Dashboard Charts:

- Monthly volume (bar chart)
- Sessions per month
- PR frequency

---

## 6. Data Editing Considerations

When editing a session:

- Recalculate daily max
- Recalculate PR logic
- Update PR_Log accordingly

Important:
PR recalculation must be deterministic.

---

## 7. CSV Export

Export includes:

- Exercise name
- Date
- Reps
- Weight
- Estimated 1RM (if applicable)
- Session comment

Export endpoint:

/api/export

Format: CSV

---

## 8. Formula Flexibility

The 1RM formula must be abstracted into a single function.

Future support:
- Epley
- Brzycki
- Lombardi

Changing formula must trigger:
- Recalculation of historical data (optional toggle)

---

## 9. Performance Expectations

- Session save < 200ms
- Dashboard load < 1s
- Graph rendering smooth up to 1000 sessions per exercise

---

## 10. Future Technical Extensions

- Auth layer (Supabase Auth)
- Multi-user architecture
- Analytics engine
- ML-based trend detection
- Training balance analysis
- API for mobile native app
# Project Scope — Strength Tracking Web App

## 1. Vision

This project is a personal web application to track strength training progress across different types of exercises (weightlifting, gym-based strength, and bodyweight movements).

The primary goal is to:

- Log training sessions
- Automatically calculate estimated 1RM
- Detect new PRs
- Visualize long-term strength progression
- Track training volume over time

This is a personal project (single-user for now), designed to be clean, fast, and motivating to use after training sessions.

---

## 2. Core Philosophy

- Minimal friction when logging sessions
- Accurate strength progression tracking
- Honest data (volume weeks should appear as such)
- Clean visual feedback (progress curves + PR detection)
- Database structured for future analytics expansion

---

## 3. Main Features (MVP)

### 3.1 Exercise Management

- Create custom exercises
- Categorize exercises:
  - Weightlifting
  - Gym strength
  - Gymnastics (bodyweight)
- Edit exercises
- Delete exercises

---

### 3.2 Session Logging

For each exercise:

- Add session by date
- Add multiple sets per session
- Each set contains:
  - Reps
  - Weight (nullable for gymnastics)
- Optional session comment
- Edit sessions
- Delete sessions

---

### 3.3 Strength Calculation

For weighted exercises:

- Estimated 1RM is calculated per set using:
  
  `1RM = weight × (1 + reps / 30)`  (Epley formula)

- Daily 1RM = maximum estimated 1RM among all sets of that session

For gymnastics exercises:

- No 1RM calculation
- Track total reps per session

---

### 3.4 PR Detection

- Automatically detect when a session's daily 1RM exceeds historical maximum
- Mark session as PR
- Display visual feedback (badge/star)
- Maintain historical PR log

---

### 3.5 Progress Visualization

Per exercise:

- Line chart of daily max 1RM over time
- Highlight PR sessions
- Optional smoothed curve (moving average)
- Raw data points always visible

---

### 3.6 Volume Tracking

- Volume per session:
  `sum(weight × reps)`
- Monthly and weekly aggregation
- Dashboard view with:
  - Total monthly volume
  - Sessions this month
  - Most trained exercise
  - Exercises not trained recently

---

### 3.7 Dashboard

Main screen includes:

- Latest PRs
- Monthly volume summary
- List of all exercises
- Quick access to add session

---

### 3.8 Data Control

- Edit sessions
- Delete sessions
- Export full dataset to CSV
- Ability to change 1RM formula in the future

---

## 4. Non-Goals (For Now)

- No multi-user support
- No bodyweight normalization
- No exercise comparison ratios
- No advanced fatigue modeling
- No wearable integrations

---

## 5. Future Expansion Possibilities

- Smart training insights
- Automatic detection of stagnation
- Suggestions based on inactivity
- Training balance analytics
- Fatigue tracking
- Multi-device authentication

---

## 6. Success Criteria

The app succeeds if:

- Logging a session takes less than 30 seconds
- PRs are clearly visible and motivating
- Strength progression is visually intuitive
- Volume tracking reveals training patterns
- The app is used consistently
# Software Requirements Specification (SRS)
## Quiz Proctor Assignment System

**Version:** 1.0  
**Date:** February 8, 2026  
**Project URL:** https://quiz-proctor-system.onrender.com/

---

## 1. Introduction

### 1.1 Purpose
This document specifies the software requirements for the Quiz Proctor Assignment System, a web-based application that automates the assignment of Teaching Assistants (TAs) as proctors for quizzes in educational institutions.

### 1.2 Scope
The system manages quiz scheduling, TA availability, proctor assignments, days off tracking, and workload balancing to ensure fair and conflict-free quiz proctoring.

### 1.3 Definitions
| Term | Definition |
|------|------------|
| **TA** | Teaching Assistant who can be assigned as a proctor |
| **Proctor** | A TA assigned to supervise a quiz session |
| **Quiz** | An examination event requiring proctoring |
| **Location** | Physical venue where a quiz takes place |

---

## 2. System Overview

### 2.1 System Architecture
```
┌─────────────────────────────────────────────────────┐
│                  Web Application                     │
├─────────────┬─────────────┬─────────────────────────┤
│ Quiz Mgmt   │ TA Mgmt     │ Assignment Engine       │
├─────────────┴─────────────┴─────────────────────────┤
│                   Data Storage                       │
└─────────────────────────────────────────────────────┘
```

### 2.2 System Modules
1. **Quiz Management** – Create, edit, delete quizzes
2. **TA Schedule Management** – Manage TA availability
3. **Proctor Assignment** – Assign TAs to quizzes
4. **Days Off Management** – Track TA unavailability
5. **Load Balancing** – Ensure fair workload distribution
6. **Reporting** – Summaries and analytics

---

## 3. User Roles & Permissions

### 3.1 Administrator
| Permission | Description |
|------------|-------------|
| Quiz Management | Add, edit, delete quizzes |
| View All Schedules | Access all TA schedules |
| Assign Proctors | Assign any TA to any quiz |
| Manage All Days Off | Approve/reject TA requests |
| Balance Loads | Redistribute assignments |
| View Reports | Access all summaries |

### 3.2 TA/Proctor
| Permission | Description |
|------------|-------------|
| View Schedule | View personal schedule |
| Edit Own Schedule | Update personal availability |
| View Assignments | See assigned quizzes |
| Request Days Off | Submit leave requests |
| View Own Summary | Personal assignment count |

---

## 4. Functional Requirements

### 4.1 Quiz Management

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-Q01 | System shall allow adding quizzes with course name, date, time, and duration | High |
| FR-Q02 | System shall support multiple locations per quiz | High |
| FR-Q03 | System shall display all quizzes in a list view | High |
| FR-Q04 | System shall allow editing existing quiz details | High |
| FR-Q05 | System shall allow deleting quizzes | Medium |
| FR-Q06 | System shall track quiz status (upcoming, in-progress, completed, cancelled) | Medium |
| FR-Q07 | System shall validate that quiz date is not in the past | High |
| FR-Q08 | System shall specify minimum proctors required per location | Medium |

### 4.2 TA Schedule Management

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-S01 | System shall allow TAs to upload their availability schedule | High |
| FR-S02 | System shall display TA schedules in a readable format | High |
| FR-S03 | TAs shall be able to edit their own schedules | High |
| FR-S04 | System shall support weekly recurring schedules | Medium |
| FR-S05 | System shall detect schedule conflicts when updating | High |
| FR-S06 | Administrators shall view all TA schedules | High |

### 4.3 Days Off Management

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-D01 | TAs shall be able to request days off | High |
| FR-D02 | System shall display all days off for each TA | High |
| FR-D03 | System shall prevent assignment of TAs on their days off | High |
| FR-D04 | Administrators shall manage (approve/edit/delete) days off | Medium |
| FR-D05 | System shall allow bulk days off entry (date ranges) | Low |

### 4.4 Proctor Assignment

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-A01 | System shall allow manual assignment of proctors to quizzes | High |
| FR-A02 | System shall provide AI-based proctor suggestions | High |
| FR-A03 | System shall only suggest available TAs (not on leave, not scheduled) | High |
| FR-A04 | System shall prevent double-booking TAs for overlapping quizzes | High |
| FR-A05 | System shall allow reassignment of proctors | Medium |
| FR-A06 | System shall notify TAs when assigned to a quiz | Medium |

### 4.5 Load Balancing

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-L01 | System shall track total assignments per proctor | High |
| FR-L02 | System shall display assignment balance metrics | High |
| FR-L03 | System shall provide tools to redistribute workload | Medium |
| FR-L04 | AI suggestions shall consider current workload balance | High |
| FR-L05 | System shall allow setting maximum assignments per TA | Low |

### 4.6 Reporting & Summary

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-R01 | System shall display proctor assignment summary | High |
| FR-R02 | System shall show total assignments per TA | High |
| FR-R03 | System shall visualize workload distribution | Medium |
| FR-R04 | System shall allow exporting schedules (PDF/Excel) | Low |

---

## 5. Non-Functional Requirements

### 5.1 Usability
| ID | Requirement |
|----|-------------|
| NFR-U01 | Interface shall be intuitive with clear navigation |
| NFR-U02 | System shall provide confirmation for destructive actions |
| NFR-U03 | System shall display meaningful error messages |

### 5.2 Performance
| ID | Requirement |
|----|-------------|
| NFR-P01 | Pages shall load within 3 seconds |
| NFR-P02 | System shall handle 50+ concurrent users |
| NFR-P03 | AI suggestions shall generate within 5 seconds |

### 5.3 Reliability
| ID | Requirement |
|----|-------------|
| NFR-R01 | System shall be available 99% uptime |
| NFR-R02 | Data shall be backed up daily |
| NFR-R03 | System shall handle errors gracefully |

### 5.4 Security
| ID | Requirement |
|----|-------------|
| NFR-S01 | System shall require user authentication |
| NFR-S02 | Passwords shall be encrypted |
| NFR-S03 | Users shall only access permitted features |
| NFR-S04 | Session shall timeout after 30 minutes of inactivity |

---

## 6. System Interfaces

### 6.1 User Interface Pages

| Page | URL | Description |
|------|-----|-------------|
| Add Quiz | `/index.html` | Main page for creating quizzes |
| Manage TA Schedules | `/ta-schedule.html` | Upload/edit TA schedules |
| View Schedule | `/view-schedule.html` | View complete proctoring schedule |
| View Quizzes | `/view-quizzes.html` | List quizzes and assign proctors |
| Manage Days Off | `/manage-days-off.html` | Track TA leave requests |
| Manage Proctors | `/manage-proctors.html` | Select proctors for quizzes |
| Proctor Summary | `/proctor-summary.html` | Assignment statistics dashboard |

---

## 7. Data Requirements

### 7.1 Data Entities

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│    Quiz     │     │     TA      │     │  Assignment │
├─────────────┤     ├─────────────┤     ├─────────────┤
│ id          │     │ id          │     │ id          │
│ course_name │     │ name        │     │ quiz_id     │
│ date        │────▶│ email       │◀────│ ta_id       │
│ time        │     │ schedule    │     │ location    │
│ duration    │     │ max_load    │     │ status      │
│ locations[] │     └─────────────┘     └─────────────┘
│ status      │            │
│ min_proctors│            ▼
└─────────────┘     ┌─────────────┐
                    │  Days Off   │
                    ├─────────────┤
                    │ id          │
                    │ ta_id       │
                    │ date        │
                    │ reason      │
                    └─────────────┘
```

### 7.2 Data Validation Rules
- Quiz date must be present or future
- Quiz time must be valid 24-hour format
- TA schedule must not have overlapping entries
- Days off date must be present or future
- Location name must be unique within a quiz

---

## 8. Constraints & Assumptions

### 8.1 Constraints
- Web-based application (browser access required)
- Internet connection required
- Modern browser support (Chrome, Firefox, Safari, Edge)

### 8.2 Assumptions
- TAs have unique identifiers
- Quizzes have fixed durations
- One TA can proctor only one quiz at a time
- Administrators manage the master data

---

## 9. Future Enhancements

| Feature | Description |
|---------|-------------|
| Mobile App | Native mobile application for TAs |
| Email Notifications | Automated assignment notifications |
| Calendar Integration | Sync with Google/Outlook calendars |
| Historical Analytics | Track patterns over semesters |
| TA Preferences | Consider location/time preferences |

---

## 10. Appendix

### 10.1 Glossary
- **Workload Balance**: Equal distribution of proctoring duties
- **Conflict**: Overlapping assignments or unavailability
- **AI Suggestions**: Algorithm-based proctor recommendations

### 10.2 References
- Project URL: https://quiz-proctor-system.onrender.com/

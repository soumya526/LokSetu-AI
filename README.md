<p align="center">
  <img src="public/loksetu-banner.png" width="100%" alt="LokSetu AI Banner">
</p>

# LokSetu AI
<p align="center">
  <a href="https://lok-setu-ai-three.vercel.app">
    <strong>🚀 View Live Demo</strong>
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Deployed-success" />
  <img src="https://img.shields.io/badge/Frontend-React-blue" />
  <img src="https://img.shields.io/badge/Build-Vite-purple" />
  <img src="https://img.shields.io/badge/Track-Web2-orange" />
</p>

## Application Screenshots

### 1. Landing Page
<p align="center">
  <img src="screenshots/01-home.png" width="90%" alt="Landing Page">
</p>

### 2. Citizen Dashboard
<p align="center">
  <img src="screenshots/02-citizendashboard.png" width="90%" alt="Citizen Dashboard">
</p>

### 3. Application Tracking
<p align="center">
  <img src="screenshots/03-applcationtracking.png" width="90%" alt="Application Tracking">
</p>

### 4. AI Assistant
<p align="center">
  <img src="screenshots/04-aiassistant.png" width="90%" alt="AI Assistant">
</p>

### 5. Officer Dashboard
<p align="center">
  <img src="screenshots/05-officerdashboard.png" width="90%" alt="Officer Dashboard">
</p>

### 6. Public Transparency Dashboard
<p align="center">
  <img src="screenshots/06-transparencydashboard.png" width="90%" alt="Transparency Dashboard">
</p>

### 7. Grievance Management
<p align="center">
  <img src="screenshots/07-grievances.png" width="90%" alt="Grievance Management">
</p>

### Every Application Deserves Accountability.

LokSetu AI is a citizen-centric public service accountability platform designed to make government service workflows more transparent, accessible, and understandable.

It helps citizens apply for services, track application progress, understand delays, and prepare grievances when applications exceed their expected timelines.

Rather than simply digitising applications, LokSetu AI focuses on what happens **after an application is submitted**.

> Making public service delivery more transparent, one application at a time.

---

## The Problem

Citizens applying for government services often face challenges such as:

- Limited clarity about application progress.
- Uncertainty regarding expected processing timelines.
- Repeated office visits and follow-ups.
- Difficulty understanding delays and the next steps.
- Lack of accessible guidance when an application gets stuck.

The problem is not just delayed service. It is the lack of transparency and accountability during the waiting period.

## Our Solution

LokSetu AI introduces an accountability layer around public service applications.

The platform connects three perspectives:

1. **Citizen Portal:** Apply for services, track applications, understand delays, and prepare grievances.
2. **Officer Dashboard:** Simulate application processing and status updates.
3. **Public Accountability Dashboard:** Display aggregate application statistics and activity for transparency.

## Key Features

### 1. Citizen Dashboard
- Overview of submitted applications.
- Application status and progress tracking.
- Quick access to important services.
- Notifications and relevant updates.

### 2. Application Tracking
- Search applications using application ID or service name.
- Filter applications based on their status.
- Identify applications that exceed configured timelines.
- Understand why an application has been flagged as overdue.

### 3. Accountability Engine
- Rule-based application deadline evaluation.
- Detection of overdue applications.
- Clear explanations of application status.
- Identification of cases requiring further review.

The engine flags potential delays; it does not automatically conclude that misconduct has occurred.

### 4. Service Application and Draft Saving
- Service application interface.
- Save application drafts locally.
- Resume incomplete applications.

### 5. AI Assistance
- Guided assistance for citizens.
- Help understanding service requirements.
- Guidance regarding application progress and grievances.

**Current implementation:** The assistant uses predefined, rule-based responses. Live Gemini API integration is planned for a future version.

### 6. Grievance Management
- Prepare grievance drafts.
- Associate grievances with applications.
- Save grievance information locally.

### 7. Officer Dashboard
- Simulated officer-side application management.
- Update application processing stages.
- Maintain an activity history for application status changes.

### 8. Public Accountability Dashboard
- Aggregate application statistics.
- Overview of application statuses.
- Display simulated processing activity.
- No personal citizen information is displayed in aggregate statistics.

---

## Application Workflow

```text
        CITIZEN
           |
           v
   Apply for a Service
           |
           v
   Track Application
           |
           v
   Accountability Engine
           |
           v
   Check Timeline & Status
           |
      +----+----+
      |         |
      v         v
   On Track   Overdue
      |         |
      |         v
      |    Explain Delay
      |         |
      |         v
      |    Raise Grievance
      |         |
      +----+----+
           |
           v
    Officer Dashboard
           |
           v
    Status Updates
           |
           v
  Public Transparency
      Dashboard
```

---

## Technology Stack

### Implemented Prototype

| Component | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Programming Language | JavaScript |
| Styling | CSS |
| Routing | React Router |
| Icons | Lucide React |
| Local Data Storage | Browser LocalStorage |
| Version Control | Git and GitHub |

### Proposed Future Technology Stack

| Component | Proposed Technology |
|---|---|
| Backend | Supabase and Edge Functions |
| Database | PostgreSQL |
| AI Integration | Google Gemini API |
| Authentication | Supabase Auth |
| API Communication | REST APIs |
| Offline Capabilities | IndexedDB and PWA |
| Deployment | Vercel |

*The proposed stack represents the planned architecture, not features already integrated into the current prototype.*

---

## Getting Started

Follow these instructions to run the project locally.

### Prerequisites

- Node.js
- npm
- Git

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/soumya526/LokSetu-AI.git
```

**2. Navigate to the project directory**

```bash
cd LokSetu-AI
```

**3. Install dependencies**

```bash
npm install
```

**4. Start the development server**

```bash
npm run dev
```

**5. Open the application**

Visit the local URL displayed in your terminal, usually:

```text
http://localhost:5173/
```

---

## Important Limitations

LokSetu AI is currently a functional hackathon prototype.

- All application records and citizen information are fictional demonstration data.
- No real government database or API is connected.
- Officer-side processing is simulated.
- Application deadlines are illustrative and configurable, not verified official service deadlines.
- Local browser storage is used instead of a secure production database.
- The AI assistant does not currently use a live LLM API.
- Full Odia-language support and voice-based interaction have not yet been implemented.

The prototype demonstrates the proposed workflow and accountability approach rather than a production-ready government integration.

---

## Future Scope

Potential future enhancements include:

- Integration with authorised government service APIs.
- Live Google Gemini API integration for multilingual citizen assistance.
- Complete Odia-language support.
- Voice-based assistance for citizens with limited digital literacy.
- Secure backend infrastructure and database integration.
- Real-time notifications and application updates.
- Verified service-specific deadlines and escalation rules.
- Progressive Web App capabilities for improved accessibility and offline usage.

---

## Project Vision

We believe citizens should not have to repeatedly visit offices or struggle to understand what is happening to their applications.

LokSetu AI aims to make public service workflows more transparent by connecting application tracking, delay awareness, citizen assistance, and accountability in one platform.

**Not just digitising applications, but making their progress more transparent and accountable.**

---

## Repository

GitHub: https://github.com/soumya526/LokSetu-AI

**Project:** LokSetu AI  
**Domain:** Governance / Public Service Delivery  
**Track:** Web2
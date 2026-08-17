# Health Companion AI

Role & Objective: Build a modern, responsive, and trustworthy frontend UI for a Disease Detection & Medical AI Assistant system using React, Tailwind CSS, and Lucide icons. The design should feel clean, empathetic, clinical yet accessible (like modern healthtech apps such as Forward or One Medical).

1. Key Pages & Layout

Dashboard / Home:

A clean hero section with a quick prompt/upload widget to start a diagnostic check.

Recent assessments list (showing date, detected condition, severity badge, and status).

Quick action cards: "Upload Medical Scan / Image", "Symptom Checker", "Consult Doctor".

Diagnostic / Analysis Page (Core Workflow):

Step 1: Input Selection: Tabs for Image Analysis (X-ray, MRI, Skin Scan) and Symptom Text Input (multi-select symptoms + description area).

Step 2: Interactive Upload Dropzone: Drag-and-drop file uploader with image preview, clear format specifications, and sample images for testing.

Step 3: Loading / Processing State: An animated skeleton loader with pulsing status messages (e.g., "Analyzing medical scan...", "Cross-referencing symptom markers...").

Step 4: Results Dashboard:

Primary Diagnostic Prediction: Condition name, confidence score percentage (visual gauge/progress bar), and severity indicator (Low / Moderate / High / Critical with color codes).

Key Findings & Markers: Bulleted breakdown of detected abnormalities or symptom highlights.

Recommended Next Steps: Actionable medical guidance (e.g., "Schedule follow-up with a Dermatologist", "Rest and monitor temperature").

Medical Disclaimer: Visible warning that this is an AI tool and not a replacement for professional diagnosis.

Action Buttons: "Export PDF Report", "Share with Healthcare Provider", "Start New Assessment".

Patient Assessment History Page:

Filterable table/grid of previous detections by date, category, or severity level.

2. Backend API Integration Setup

Direct Lovable to prepare clean state management and mock API hooks that can easily connect to my backend:

Create a dedicated api.js / useDiagnostics hook configured for REST endpoints.

Include environment variable support (VITE_API_BASE_URL).

Define API payload interfaces for sending standard JSON (symptoms text) and multipart/form-data (image uploads).

Handle error states visually (e.g., connection errors, unsupported image formats, server timeouts).

3. Design System & UI/UX Guidelines

Color Palette: Slate/Zinc dark grey body text, clean white background, soft medical teal/blue primary accents (#0EA5E9 / #0D9488), soft red/amber for warning levels.

Typography: Crisp sans-serif (Inter or Plus Jakarta Sans).

Components: Use Shadcn UI elements (Dialogs, Tabs, Cards, Badges, Tooltips, Progress bars, Alert boxes).

Responsiveness: Fully mobile-friendly with a collapsible sidebar/navigation bar.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2c7e56d3-9fb9-4515-8837-b2c886620e88).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

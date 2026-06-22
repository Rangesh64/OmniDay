# Cadence — Premium Reminder & Scheduling System

## Original Problem Statement
> I want to make an app that helps people to schedule their work and reminds them — like they schedule something 5 days later and the app reminds them about that: birthdays, important events, travel dates, meetings, goals they have set. It should look very professional and attractive. Also recurring habits like "drink 4L water every day", steps, shower, savings — all customisable. Make the webpage very aesthetic and attractive (premium + aesthetic).

## Stack
- Backend: FastAPI + Motor (MongoDB), JWT auth (httpOnly cookie + Bearer fallback), bcrypt
- AI: Claude Sonnet 4.5 via emergentintegrations (EMERGENT_LLM_KEY) for natural-language reminder parsing
- Frontend: React 19 + React Router 7 + Tailwind + Shadcn + Sonner toasts
- Design: Luxury dark mode (#09090B), Cabinet Grotesk / Manrope / JetBrains Mono, rust (#D94825) accents

## What's Implemented (2026-02)
- Beautiful landing page (hero + categories marquee + features grid + AI showcase + CTA)
- JWT auth: register, login, /me, logout (admin seeded: `admin@reminder.app / Admin@1234`)
- Event CRUD: title, description, category (birthday/meeting/travel/goal/task/habit/custom), starts_at, recurrence (none/daily/weekly/monthly/yearly), remind_before_minutes
- Timeline view grouped by day with relative labels (Today/Tomorrow/Yesterday), overdue badges, edit/delete actions, hover lift
- AI command bar: "drink 4L water every day at 9am" → parsed into structured event, opens prefilled modal
- Habit tracker with 28-day heatmap and current streak counter
- Sidebar filters by category, today, upcoming
- In-app toast reminders + browser Notification API (Push button)
- Sonner-powered toast notifications

## User Personas
- Busy professional juggling birthdays, meetings, travel
- Habit-builder tracking daily water/steps/savings
- Forgetful organiser who prefers natural-language entry

## Prioritised Backlog
- P1: Email reminders via Resend (needs RESEND_API_KEY)
- P1: Background scheduler (cron) for off-tab reminders (current reminders fire only when tab is open)
- P2: Web Push (service worker + VAPID) for true off-tab push
- P2: Recurring event next-occurrence rollover (right now recurrence is metadata only)
- P2: Calendar (month) view + drag-reschedule
- P3: Friend/group reminders (shared birthdays)
- P3: ICS export / Google Calendar sync

## Next Action Items
- Add Resend integration once user provides RESEND_API_KEY
- Implement background reminder scheduler (APScheduler) for off-tab firing
- Add password reset & email verification

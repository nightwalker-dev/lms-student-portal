<div align="center">

# LMS Student & Instructor Portal (Frontend)

**A modern Next.js + TypeScript Learning Management System frontend with role-based dashboards (Student, Instructor, Admin), course materials, attendance, grades, polls, and certificates.**

[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](app/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](tsconfig.json)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](app/globals.css)
[![Tag](https://img.shields.io/badge/%23everythingaddyourself-Live-2563EB?style=for-the-badge)](https://github.com/nightwalker-dev/lms-student-portal)

</div>

---

## What's Included

This repository contains the **clean frontend & UI layer** (brand logos and backend/infra folders stripped for clean open-source sharing):

- **Student Portal (`app/app/`, `components/student/`):** Unified dashboard, courses, assignments, attendance, grades, learning plan, live polls, notifications, and verifiable certificates.
- **Instructor & Admin Views (`app/teach/`, `app/admin/`, `components/admin/`):** Course material management, cohorts/enrollments, announcements, calendar, and certificate issuance UI.
- **Auth & Security UI (`app/login/`, `components/auth/`, `components/security/`):** Login experience, role-gated layout shell, and Turnstile widget support.

---

## Where to Put API Keys & Connect a Backend

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Add your own backend/auth keys in `.env.local` (never commit `.env.local`—it is ignored by `.gitignore`).

---

## Run Locally

```bash
npm install
npm run dev
```

Open **http://localhost:3000** in your browser.

---

<div align="center">

**Tags & Hashtags:**
`#everythingaddyourself` `#lms` `#nextjs` `#typescript` `#tailwindcss` `#studentportal` `#edtech` `#frontend` `#opensource`

</div>

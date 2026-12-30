# TODO_OWNER.md — Owner-Supplied Content & Configuration

Items flagged here are intentionally rendered with clean empty states in TTSP (per PRD §1.1 & AGENTS.md Rule #1) until supplied by Tech Titans Pakistan.

1. ~~**Official Logo Files**~~: Done — supplied logo saved in `public/brand/tech-titans-logo.png` and `app/icon.png` (optional: supply SVG vector if needed for print certificates).
2. **8 Course Details**: Supply descriptions, durations (weeks), fee display (if applicable), syllabi/module lists, and certificate completion criteria for:
   - Cybersecurity
   - AI Automation
   - Graphic Designing
   - Video Editing
   - CHRMP
   - CODP (Certified OD Professional)
   - Certified International Recruitment Professional
   - Certified Marketing Professional
3. **Google OAuth Credentials**: Enable Google provider in Supabase Dashboard (`Authentication -> Providers -> Google`) and add `http://localhost:3000/auth/callback` and your production callback URL to Redirect URLs.
4. **Supabase Service Role Key**: Add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` (and Vercel Production env) for privileged admin actions (inviting users, changing roles, approving pending students, issuing certificates).
5. **Super Admin Email**: Seed Hassan Raza's official Gmail in `invitations` with role `super_admin` so his first Google sign-in automatically activates `super_admin`.
6. **Grading Policy & Certificate Branding**: Supply grade bands, pass marks, attendance threshold (default 75%), and Hassan Raza's signature asset / accreditation logos for PDF certificates.
7. **Transactional Email**: Add `RESEND_API_KEY` and verify sender domain for invite/grade/certificate emails.

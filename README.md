# Rokto — Blood Donation Network

**Connecting donors, people in need of blood, and a community of volunteers across Bangladesh.**

Rokto is a full-stack blood donation coordination platform designed to make finding donors, requesting blood, and managing donation commitments simpler. It combines a public donor directory with secure, role-based dashboards and educational assistance, while respecting donor consent and protecting sensitive information.

## Live links

- [Live website](https://rokto-client.vercel.app/)
- [Backend API health status](https://rokto-server.onrender.com/health)
- [Frontend repository](https://github.com/Afia611/rokto-client)
- [Backend repository](https://github.com/Afia611/rokto-server)

## Key features

### Public website

- Responsive landing page, blood group shortcuts, donor registration and search, and a contact form.
- Browse pending donation requests; sign in to access full request details.
- Search donors by blood group, district and upazila, with an availability filter and no results displayed before submitting the form.
- Save the current page of donor search results as a PDF through the browser's print dialog.
- Share pending requests using privacy-conscious public links.

### Authentication and profiles

- Email/password registration and login with Better Auth, password confirmation, and ImgBB profile picture uploads.
- New accounts default to the active donor role; email verification is not required for the demo.
- Protected routes, cookie-based sessions and JWT-authenticated backend requests.
- Profile editing for name, avatar, blood group and location, with email remaining read-only.
- Donor-controlled directory consent and availability settings.

### Role-based dashboards

| Feature | Donor | Volunteer | Admin |
| --- | --- | --- | --- |
| Personal profile | Yes | Yes | Yes |
| Create and manage own requests | Yes | — | — |
| View and manage donation commitments | Yes | — | — |
| View all donation requests | — | Yes | Yes |
| Update permitted request statuses | Own requests | All requests | All requests |
| Edit/delete all requests | — | — | Yes |
| User management and role changes | — | — | Yes |
| Funding statistics and analytics | — | Yes | Yes |
| Contact message inbox | — | — | Yes |

- Responsive sidebar navigation and role-specific dashboard home pages.
- Donors can view their latest three requests, manage their own requests with status filters and pagination, and accept pending requests from others when permitted.
- Request lifecycle: `pending` → `inprogress` → `done` or `canceled`.
- Matching request suggestions by registered blood group and location; calendar downloads for active donation commitments.
- Administrators manage users, including blocking, unblocking and promotion to volunteer or admin.
- Volunteers can review all donation requests and update permitted statuses, but cannot edit or delete requests.
- Daily, weekly and monthly request analytics for administrators and volunteers.

### Additional integrations

- **Community funding:** SSLCommerz sandbox checkout, server-verified contributions, paginated funding history and dashboard totals.
- **Rokto Guide:** English/Bangla Google Gemini-powered blood donation education chatbot, with suggested questions and a clearly labeled FAQ fallback when AI is unavailable.
- **Bangladesh geography:** district and upazila selectors based on the assignment's Bangladesh GeoCode dataset, with backward-compatible location names.

## Technology stack and npm packages

| Area | Technologies and packages |
| --- | --- |
| Frontend | `next`, `react`, `react-dom`, `typescript` |
| Styling and UI | `tailwindcss`, `@tailwindcss/turbopack`, `shadcn`, `radix-ui`, `lucide-react`, `class-variance-authority`, `cn`, `tw-animate-css` |
| Typography | `@fontsource-variable/fraunces`, `@fontsource-variable/manrope` |
| Authentication and database | `better-auth`, `mongodb`, `server-only` |
| Forms and validation | `react-hook-form`, `@hookform/resolvers`, `zod` |
| Notifications | `sonner` |
| Geography | Bundled Bangladesh GeoCode data; `@bangladeshi/bangladesh-address` remains in the package manifest |
| Development | `eslint`, `eslint-config-next`, TypeScript type packages |
| External services | ImgBB, Google Gemini (via backend), SSLCommerz sandbox (via backend) |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas |

## Local setup

Prerequisites: Node.js 20.19 or later (use a supported LTS release), npm, MongoDB Atlas access, and the companion backend.

```bash
git clone https://github.com/Afia611/rokto-client.git
cd rokto-client
npm ci
```

Create `.env.local` using `.env.example` as a template:

```dotenv
MONGODB_URI=your_mongodb_connection_string
MONGODB_DB_NAME=blood_donation
BETTER_AUTH_SECRET=your_random_secret_at_least_32_characters
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000
IMGBB_API_KEY=your_imgbb_key
ROKTO_CONTACT_PHONE=
```

Generate a strong random Better Auth secret with a trusted local generator, for example `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Keep that secret stable across deployments using the same authentication database. Set `ROKTO_CONTACT_PHONE` to a number you have permission to publish.

Run the companion backend, then start the frontend:

```bash
npm run dev
```

Open <http://localhost:3000>.

### Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript types |

## Deployment and security

The Next.js app is deployed on Vercel. Set `BETTER_AUTH_URL` to the exact production frontend origin and `NEXT_PUBLIC_API_URL` to the Render backend origin. The backend's `BETTER_AUTH_URL` and CORS allowlist must match the frontend origin. Both applications must use the same MongoDB database.

MongoDB credentials, Better Auth secret and ImgBB API key are server-only environment variables. Only the browser-safe API base URL uses the `NEXT_PUBLIC_` prefix. Authentication uses cookies and short-lived JWTs, and the backend independently checks permissions and account status. Do not commit `.env.local`, tokens or credentials.

## Data and responsible use

Geographic data: [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode). See `GEOCODE-LICENSE.txt` for attribution and license terms.

Rokto is a demonstration project, not an emergency service or medical diagnosis tool. Blood donation eligibility and compatibility must be assessed by qualified healthcare professionals. Funding is simulated through SSLCommerz sandbox; no real money is collected. Use fictional data for testing and avoid entering sensitive patient records.

## Developer

**Afia Zahin** · [GitHub](https://github.com/Afia611)

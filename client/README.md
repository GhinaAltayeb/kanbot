# Kanbot client

Kanbot is a single-user sprint planning app with an AI teammate. This directory
contains the React frontend; the API is provided by `../server` and should not be
modified as part of frontend work.

## Stack

- React 19, TypeScript (strict), and Vite
- React Router for navigation and TanStack Query for server state
- React Hook Form and Zod for forms and validation
- shadcn/ui Nova preset with Radix primitives
- Tailwind CSS 4, Geist, and lucide-react
- dnd-kit, react-markdown, and date-fns for later product features

Authentication state is held in a Zustand store, while server data belongs in
TanStack Query. AI chat state will live in context and filters in the URL.

## Run locally

1. Start the backend from `../server` using its README instructions. It serves
   the API at `http://localhost:4000/api`.
2. Install client dependencies with `npm install`.
3. Configure `VITE_API_URL=http://localhost:4000/api` in `.env`.
4. Run `npm run dev`.

The client has login and registration flows, session restoration, protected
routes, and a temporary authenticated workspace landing page while the
subsequent implementation days add project and sprint screens.

## Design direction

The interface uses a restrained developer-tool style: warm off-white
backgrounds, charcoal text, slate borders, and indigo actions. Geist is the
primary font; lucide-react is the only icon library. The Nova shadcn preset is
configured on Radix primitives. Design tokens use shadcn CSS-variable names,
with additional semantic and spacing tokens. The light theme is the default;
dark token overrides are defined for future use.

Text token pairs were checked against WCAG AA contrast using sRGB relative
luminance. The tested light-theme pairs range from 4.59:1 to 16.79:1; dark-theme
pairs range from 5.82:1 to 18.96:1.

## Current scope

Day 1 implements authentication, API error handling, route guards, base UI
primitives, and the app shell entry point. Project management, backlog, sprint
workflows, and AI features are scheduled for later days in
`../docs/IMPLEMENTATION-PLAN.en.md`.

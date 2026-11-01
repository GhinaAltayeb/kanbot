# Kanbot project rules

## Product direction

- Product: a single-user agile planning assistant for backlog, sprint planning, and sprint tracking.
- Frontend-only build for v1; backend is a contract and must not be changed.
- English-only UI.
- Design tokens approved. Work one day at a time from the plan.

## Required stack and constraints

- Framework: React 19 + TypeScript + Vite.
- Routing: React Router.
- Server state: TanStack Query only.
- Auth state: Zustand store; token stored in localStorage. AuthProvider handles session lifecycle and router integration.
- AI chat state: context-based chat state; message history kept in UI state and reset on project switch.
- Filters: kept in the URL query string when appropriate.
- Use Zustand only for auth client state; server state remains in TanStack Query.
- UI library: shadcn/ui + Tailwind.
- Icon library: lucide-react only.
- Font: Geist.
- Theme: light by default with CSS variables and tokens designed for future dark mode.
- Use Radix base primitives for shadcn setup.
- Preserve the icon library in components.json as lucide; do not switch it.
- Do not read the remaining wireframes (02, 06, 07, 08, 09, 10, 11) until the day that specifically requires them.

## Design tokens (starter spec)

### Color tokens

All text must meet WCAG AA contrast (4.5:1; 3:1 for large text). Verify token pairs and adjust them before building components.

```css
:root {
  --background: oklch(0.98 0.008 90);
  --foreground: oklch(0.22 0.02 240);
  --card: oklch(0.99 0.006 90);
  --card-foreground: oklch(0.22 0.02 240);
  --popover: oklch(0.99 0.006 90);
  --popover-foreground: oklch(0.22 0.02 240);
  --primary: oklch(0.53 0.18 260);
  --primary-foreground: oklch(0.985 0.006 260);
  --secondary: oklch(0.95 0.01 90);
  --secondary-foreground: oklch(0.22 0.02 240);
  --muted: oklch(0.95 0.009 90);
  --muted-foreground: oklch(0.46 0.02 240);
  --accent: oklch(0.95 0.01 90);
  --accent-foreground: oklch(0.22 0.02 240);
  --destructive: oklch(0.53 0.18 25);
  --destructive-foreground: oklch(0.98 0.006 25);
  --border: oklch(0.84 0.02 90);
  --input: oklch(0.84 0.02 90);
  --ring: oklch(0.62 0.08 260);
  --success: oklch(0.48 0.15 150);
  --warning: oklch(0.5 0.14 75);
  --high-priority: oklch(0.52 0.14 45);
  --background-subtle: oklch(0.96 0.009 90);
  --primary-soft: oklch(0.93 0.08 260);
  --danger-soft: oklch(0.96 0.08 25);
  --shadow: oklch(0.78 0.02 90 / 0.18);
}
```

Custom tokens are additive on top of the shadcn baseline, not replacements. `--primary-soft`, `--background-subtle`, `--success`, `--warning`, and `--high-priority` are supplemental to the required shadcn variables.

### Typography

- Font family: `Geist`, `Inter`, `system-ui`, sans-serif.
- Base body: 14px / 1.5.
- Heading scale:
  - h1: 32px / 40
  - h2: 24px / 32
  - h3: 18px / 24
  - h4: 16px / 22
  - body: 14px / 20
  - caption: 12px / 16
- Weight: 400 regular, 500 medium, 600 semibold, 700 bold.

### Radius

- 10px for compact controls
- 12px for cards and panels
- 9999px for pills / chips / avatars

### Spacing scale

- 4, 8, 12, 16, 20, 24, 32, 40, 48
- Use 8px base rhythm for internal layout and control spacing.

### Surface and component patterns

- App shell background: warm off-white.
- Cards and panels: white or very light neutral surfaces with subtle borders.
- Sidebar and page sections: low-contrast neutral surfaces with minimal shadow.
- Action buttons: indigo primary, neutral secondary, danger destructive.

### Priority badges

Priority must use text and an icon, never color alone.

- `urgent`: red text + `AlertTriangle` icon
- `high`: orange text + `ChevronUp` or `ArrowUp` icon
- `medium`: slate text + `Minus` icon
- `low`: muted slate text + `ArrowDown` icon

Use compact badge styling with border or chip treatment, never just a colored dot.

### Type badges

Type must use text and an icon, never color alone.

- `story`: `BookOpen` icon + `Story`
- `task`: `CheckSquare` icon + `Task`
- `bug`: `Bug` icon + `Bug`

### Status badges / board columns

- `todo`: neutral slate styling
- `in_progress`: indigo tinted with subtle background
- `in_review`: soft amber or warm neutral
- `done`: green / success styling

## Visual direction

- Style: minimal, developer-tool aesthetic; crisp, structured, not playful.
- Purpose: clarity over ornament.
- Light default theme with CSS variables for future dark mode.
- Keep borders visible, corners soft, and whitespace generous enough for scanning lists.

## Implementation notes for Day 1+

- Base components should be low-ceremony: Button, Input, Dialog, EmptyState, Spinner, Toast.
- Preserve a consistent neutral palette and indigo accent; use variable names instead of hardcoded values.
- Keep iconography consistent: lucide-react only.
- Avoid extra styling frameworks beyond Tailwind and shadcn patterns.
- Use the Kanbot wireframes as content and layout references only; not as a final visual design.

## Working rules

- Never modify kanbot/server. Treat it as the contract.
- Types come from client/src/types/api.ts, never hand-edited.
- Follow the folder structure and state rules in plan §3.
- Server data lives only in TanStack Query. API calls only in src/api/\*.
- Forms: react-hook-form + zod. Drag and drop: dnd-kit.
- TypeScript strict, no `any` without a comment explaining why.
- Work on one day at a time. After each task: run lint and build, fix errors, list each acceptance criterion with pass/fail, then stop and wait for my review.
- No design drift: use only tokens from this spec. If something is missing, ask
  me before adding a new token, and record it here once approved.
- Use CSS variables so future theme work is straightforward.
- If a dark mode is added later, only swap token values, not layout or component structure.

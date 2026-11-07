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

## Design tokens

### Color tokens

These are the approved light-theme values defined in `client/src/App.css`, which is loaded through `client/src/index.css` from `client/src/main.tsx`. Keep token names stable and use these values unless a later task explicitly approves a palette change. All text/background pairs must meet WCAG AA contrast (4.5:1; 3:1 for large text). Non-text controls and indicators must meet 3:1 against adjacent surfaces.

```css
:root {
  --background: oklch(0.977 0.003 286.4);
  --foreground: oklch(0.309 0.035 272.8);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.309 0.035 272.8);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.309 0.035 272.8);
  --primary: oklch(0.537 0.159 278.0);
  --primary-foreground: oklch(1 0 0);
  --secondary: oklch(0.956 0.007 277.2);
  --secondary-foreground: oklch(0.309 0.035 272.8);
  --muted: oklch(0.956 0.007 277.2);
  --muted-foreground: oklch(0.502 0.035 270.6);
  --accent: oklch(0.956 0.007 277.2);
  --accent-foreground: oklch(0.309 0.035 272.8);
  --destructive: oklch(0.467 0.115 22.6);
  --destructive-foreground: oklch(1 0 0);
  --border: oklch(0.922 0.010 273.3);
  --input: oklch(0.639 0.032 272.8);
  --ring: oklch(0.537 0.159 278.0);
  --success: oklch(0.591 0.087 155.6);
  --warning: oklch(0.493 0.102 61.8);
  --high-priority: oklch(0.493 0.102 61.8);
  --background-subtle: oklch(0.956 0.007 277.2);
  --primary-soft: oklch(0.977 0.008 278.6);
  --danger-soft: oklch(0.956 0.014 17.4);
  --shadow: oklch(0.35 0.01 270 / 0.12);
  --primary-faint: oklch(0.977 0.008 278.6);

  --status-todo: oklch(0.662 0.030 265.3);
  --status-todo-surface: oklch(0.956 0.007 277.2);
  --status-todo-foreground: oklch(0.374 0.035 271.6);
  --status-progress: oklch(0.599 0.148 277.4);
  --status-progress-surface: oklch(0.956 0.007 277.2);
  --status-progress-foreground: oklch(0.374 0.035 271.6);
  --status-review: oklch(0.674 0.117 72.9);
  --status-review-surface: oklch(0.956 0.007 277.2);
  --status-review-foreground: oklch(0.374 0.035 271.6);
  --status-done: oklch(0.591 0.087 155.6);
  --status-done-surface: oklch(0.956 0.007 277.2);
  --status-done-foreground: oklch(0.374 0.035 271.6);

  --type-story: oklch(0.642 0.128 278.6);
  --type-story-surface: oklch(0.957 0.015 277.9);
  --type-story-foreground: oklch(0.425 0.125 276.9);
  --type-task: oklch(0.666 0.074 185.2);
  --type-task-surface: oklch(0.955 0.012 184.1);
  --type-task-foreground: oklch(0.486 0.064 183.8);
  --type-bug: oklch(0.694 0.093 19.7);
  --type-bug-surface: oklch(0.956 0.014 17.4);
  --type-bug-foreground: oklch(0.467 0.115 22.6);

  --priority-urgent: oklch(0.467 0.115 22.6);
  --priority-urgent-surface: oklch(0.956 0.014 17.4);
  --priority-urgent-foreground: oklch(0.467 0.115 22.6);
  --priority-high: oklch(0.493 0.102 61.8);
  --priority-high-surface: oklch(0.963 0.018 70.2);
  --priority-high-foreground: oklch(0.493 0.102 61.8);

  --avatar-teal: oklch(0.537 0.063 185.5);
  --avatar-orange: oklch(0.543 0.088 51.9);
  --avatar-rose: oklch(0.562 0.099 9.7);
  --avatar-violet: oklch(0.524 0.085 305.7);
  --avatar-green: oklch(0.551 0.057 152.9);

  --chart-1: oklch(0.537 0.159 278.0);
  --chart-2: oklch(0.591 0.087 155.6);
  --chart-3: oklch(0.674 0.117 72.9);
  --chart-4: oklch(0.493 0.102 61.8);
  --chart-5: oklch(0.467 0.115 22.6);
  --sidebar: oklch(0.965 0.005 275.0);
  --sidebar-foreground: oklch(0.309 0.035 272.8);
  --sidebar-primary: oklch(0.537 0.159 278.0);
  --sidebar-primary-foreground: oklch(1 0 0);
  --sidebar-accent: oklch(0.933 0.018 279.1);
  --sidebar-accent-foreground: oklch(0.425 0.125 276.9);
  --sidebar-border: oklch(0.922 0.010 273.3);
  --sidebar-ring: oklch(0.537 0.159 278.0);
}
```

`--primary-soft`, `--primary-faint`, `--background-subtle`, `--success`, `--warning`, `--high-priority`, and `--danger-soft` are supplemental to the shadcn variables. The semantic tokens are declared together in one block in `client/src/App.css` and mapped in its `@theme inline` block. The `.dark` block is not part of this token update and must remain unchanged.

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

Priority must use text and an icon, never color alone. Color is reserved for Urgent and High. Medium and Low use `--muted` and `--muted-foreground`.

- `urgent`: red text + `AlertTriangle` icon
- `high`: orange text + `ChevronUp` or `ArrowUp` icon
- `medium`: muted text + `Minus` icon
- `low`: muted text + `ArrowDown` icon

Use compact badge styling with border or chip treatment, never just a colored dot.

### Type badges

Type must use text and an icon, never color alone.

- `story`: `BookOpen` icon + `Story`
- `task`: `CheckSquare` icon + `Task`
- `bug`: `Bug` icon + `Bug`

### Status identity

All four board column headers use the same neutral status surface and foreground. Status identity comes from the dot and text label: To Do uses `--status-todo`, In Progress uses `--status-progress`, In Review uses `--status-review`, and Done uses `--status-done`. Status must always include text or an icon; color is never the only signal. Board cards do not show a status badge because their board column already identifies status. Use the Done status color for progress fill over a light neutral track.

## Visual direction

- Style: minimal, developer-tool aesthetic; crisp, structured, not playful.
- Purpose: clarity over ornament.
- Light default theme with CSS variables for future dark mode.
- Keep borders visible, corners soft, and whitespace generous enough for scanning lists.
- Keep the palette calm; use priority color only for Urgent and High.
- Type, priority, and status indicators always include text or an icon; never rely on color alone.
- Do not add hover transforms to draggable rows or cards; use non-transform hover feedback.
- Do not add a density toggle or dependencies for visual effects.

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


## Refactoring and performance rules
- Refactors must not change behavior or UI. Existing requirement IDs must keep passing.
- Reuse before creating: search the codebase for an existing component, hook or
  helper before writing a new one.
- Extract shared code only when the same logic appears three or more times (or
  twice and clearly will grow). Don't abstract early.
- Measure before optimizing. Report numbers before and after.
- No new dependencies without asking me.
- One concern per change. Run lint and build, then stop for review.


## Design rules (refresh)
- Visual refresh only: no behavior, layout structure or requirement changes.
- All colors come from CSS variables. No hardcoded hex or oklch values in components.
- Motion: CSS transitions only, 150-200 ms, on transform, opacity and color.
  Respect prefers-reduced-motion. No hover transforms on draggable items.
- Type, priority and status always show text or an icon, never color alone.
- Contrast: AA minimum for every text pair. Verify before adding a new pair.
- No new dependencies for styling or animation.
   # Kanbot

   Kanbot is a single-user agile planning assistant for backlog, sprint planning, and sprint tracking with an AI assistant.
   Screenshot: add here

   ## 1. How to run

   Backend steps from the plan:

   ```bash
   cd kanbot/server
   npm install
   cp .env.example .env
   npm run seed
   npm run dev
   # optional: npm run smoke
   ```

   The backend serves the API at `http://localhost:4000/api` and the server `.env.example` keeps the AI in mock mode when `AI_API_KEY` is empty.

   Client steps:

   ```bash
   cd kanbot/client
   npm install
   ```

   There is no `client/.env.example` in this repository. The active client environment file is `client/.env` and it currently contains:

   ```env
   VITE_API_URL=http://localhost:4000/api
   ```

   If you create a local client environment file, keep the same variable:

   ```env
   VITE_API_URL=http://localhost:4000/api
   ```

   Then start the app:

   ```bash
   npm run dev
   ```

   Demo account:

   - Email: `demo@kanbot.dev`
   - Password: `password123`

   This account is described in `docs/IMPLEMENTATION-PLAN.en.md` and is created after `npm run seed` in the server.

   Mock AI mode:

   - The backend defaults to a built-in mock assistant when `AI_API_KEY` is empty.
   - The app reads the AI mode from the server and shows a small `Mock AI` badge in the assistant drawer when the mode is mock.

   Lint, build and test commands:

   ```bash
   cd kanbot/client
   npm run lint
   npm run build
   npm test
   ```

   Validation run from this repo:

   - `npm install`: passed
   - `npm run lint`: passed
   - `npm run build`: passed
   - `npm test`: failed with `Missing script: "test"`

   There is no `test` script in `client/package.json`.

   Error screen smoke test:

   - Temporarily throw an error while rendering a routed page, then reload the app.
   - Confirm the friendly error screen appears and its reload and projects actions work.
   - Remove the temporary throw after testing.

   ## 2. Stack and why

   - React 19 + TypeScript + Vite: this gives the app a fast single-page frontend with a typed codebase and a standard Vite build pipeline. (edit: add your own reasoning)
   - React Router: the app uses route guards and route-level layout boundaries to separate guest and private pages. (edit: add your own reasoning)
   - TanStack Query: server data is kept in query state so loading, error, refetch, and invalidation behavior lives in one place. (edit: add your own reasoning)
   - Zustand: the token and auth session live in a small client store separate from server cache state. (edit: add your own reasoning)
   - react-hook-form + zod: form validation and field errors are handled as a typed schema-driven flow. (edit: add your own reasoning)
   - dnd-kit: the backlog and board rely on accessible drag-and-drop for reorder and status moves. (edit: add your own reasoning)
   - react-markdown: the AI drawer renders assistant replies as Markdown without raw HTML. (edit: add your own reasoning)
   - date-fns: the app uses consistent date formatting and sprint date calculations in the client. (edit: add your own reasoning)
   - shadcn/ui + Tailwind: this aligns the frontend with a small design-system pattern and consistent utility styling. (edit: add your own reasoning)
   - lucide-react: the interface uses a single icon set for badges, actions, and status indicators. (edit: add your own reasoning)
   - Geist: the app is configured to use Geist as the default font family in the CSS theme. (edit: add your own reasoning)

   ## 3. Design choices and why

   Direction:

   - The app follows a minimal, developer-tool aesthetic: light surfaces, visible borders, indigo actions, and restrained spacing. (edit: add your own reasoning)
   - The design is intentionally calm and structural rather than playful, with the goal of focusing attention on backlog, board, and sprint data. (edit: add your own reasoning)

   Tokens and sizing:

   - Colors are defined as CSS variables in `client/src/App.css` and mapped into Tailwind tokens in `client/src/index.css`. The palette keeps a warm off-white background, a purple primary accent, neutral surfaces, and semantic status/type/priority colors. (edit: add your own reasoning)
   - Radius uses a compact control radius of 10px, card/panel radius of 12px, and pill-style radius of 9999px. (edit: add your own reasoning)
   - Spacing follows the 4/8/12/16/20/24/32/40/48 scale, with an 8px rhythm for layout and controls. (edit: add your own reasoning)
   - Typography uses Geist, Inter, and system-ui as the font stack, with body text at 14px/1.5 and heading sizes from 32px to 16px as defined in the project tokens. (edit: add your own reasoning)

   Accessibility decisions:

   - `AGENTS.md` requires WCAG AA for text and 3:1 for non-text controls and indicators; large text follows 3:1 and normal text follows 4.5:1. (edit: add your own reasoning)
   - Priority, type, and status indicators use visible text and/or icons instead of color alone. (edit: add your own reasoning)
   - The client uses semantic elements and dialog patterns, and drag-and-drop has an accessibility path and keyboard instructions in the backlog UI. (edit: add your own reasoning)

   ## 4. Architecture

   Folder structure in `client/src`:

   ```text
   src/
   ├── main.tsx
   ├── router.tsx
   ├── types/api.ts
   ├── api/
   │   ├── client.ts
   │   ├── auth.ts
   │   ├── projects.ts
   │   ├── todos.ts
   │   ├── sprints.ts
   │   └── ai.ts
   ├── hooks/
   ├── features/
   │   ├── auth/
   │   ├── projects/
   │   ├── backlog/
   │   ├── board/
   │   ├── sprints/
   │   ├── todos/
   │   └── ai/
   ├── components/
   ├── schemas/
   ├── lib/
   └── App.css
   ```

   State rules:

   - Server data lives in TanStack Query only. The Zustand auth store keeps the token and user state, and the token is stored in `localStorage`. (edit: add your own reasoning)
   - `AuthProvider` handles session restoration and redirects for expired or unauthenticated sessions. (edit: add your own reasoning)
   - UI-only state such as dialog visibility, chat text, and local filters stays in components or small stores instead of the server cache. (edit: add your own reasoning)
   - Query keys used by the app include `['projects']`, `['project', id]`, `['todos', projectId, filters]`, `['board', sprintId]`, `['sprints', projectId]`, `['sprint', sprintId]`, and `['ai-status']`. (edit: add your own reasoning)

   API layer:

   - `src/api/client.ts` is the shared request layer. It sets the base URL from `VITE_API_URL`, injects the token when present, throws `ApiError` for non-2xx responses, and exposes `fieldErrors()` for form-level validation mapping. (edit: add your own reasoning)
   - Unauthorized responses trigger the registered callback in `AuthProvider`, which clears the session and redirects to `/login?redirect=...`. (edit: add your own reasoning)
   - Network failures produce an `ApiError` with code `NETWORK_ERROR` and the message `Cannot reach the server. Is it running?`. (edit: add your own reasoning)

   Optimistic updates and rollback:

   - The backlog and board drag-and-drop flows use optimistic cache updates and rollback. They cancel queries, snapshot the previous state, update the cache immediately, and restore the snapshot if the move fails. (edit: add your own reasoning)
   - The move requests use `POST /todos/:id/move` with the target `sprintId`, `status`, and `position` values, and the server renumbers `order` for the target list. (edit: add your own reasoning)
   - After a mutation, the app invalidates the related query keys so the server state and client cache align again. (edit: add your own reasoning)

   Error handling:

   - Form errors are surfaced under the relevant fields with `fieldErrors()`, and API errors are converted to consistent messages and codes in `ApiError`. (edit: add your own reasoning)
   - Toasts and inline retry actions are used for mutation and fetch failures in the main features. (edit: add your own reasoning)

   ## 5. Requirements status

   Status labels: Done = code exists, Partial = partially implemented, Not done = not present in the client code, Needs manual check = code is present but behavior needs direct validation.

   | ID | Status | Note |
   |---|---|---|
   | AUTH-1 | Done | Register flow and validation are in the auth store and `RegisterPage`. |
   | AUTH-2 | Done | Login flow is in `LoginPage` and `auth-store.ts`. |
   | AUTH-3 | Done | Session restore is handled by `AuthProvider` and the API client. |
   | AUTH-4 | Done | Logout is implemented in the auth store and app shell. |
   | AUTH-5 | Done | Guest and protected routes are defined in `GuestRoute.tsx` and `ProtectedRoute.tsx`. |
   | AUTH-6 | Done | `401` handling is wired in `api/client.ts` and `AuthProvider.tsx`. |
   | PRJ-1 | Done | Projects list and empty state are in `ProjectsPage.tsx`. |
   | PRJ-2 | Done | Project creation form and project creation flow are in `ProjectFormDialog.tsx` and `useProjects.ts`. |
   | PRJ-3 | Done | Project edit flow and edit dialog are in the project feature files. |
   | PRJ-4 | Done | Delete flow with confirmation is implemented in `ProjectsPage.tsx`. |
   | PRJ-5 | Done | Project switcher and route-aware navigation appear in the app shell and project routes. |
   | BL-1 | Done | Backlog list and empty state are in `BacklogPage.tsx` and its components. |
   | BL-2 | Done | Quick create is in `QuickCreateTodo.tsx`. |
   | BL-3 | Done | Todo details modal and form are in `TodoDetailsDialog.tsx` and related hooks. |
   | BL-4 | Done | Todo deletion is implemented in `TodoDeleteDialog.tsx` and the backlog/board flows. |
   | BL-5 | Done | Drag-and-drop reorder and rollback logic are implemented in backlog DnD hooks. |
   | BL-6 | Done | Search/filter UI is in `BacklogFilters.tsx` and `useBacklogFilters.ts`. |
   | BL-7 | Done | Move between backlog and sprint flows appear in the backlog and todo detail features. |
   | SPR-1 | Done | Sprint creation is implemented in `SprintFormDialog.tsx` and sprint hooks. |
   | SPR-2 | Done | Planned sprint edit/delete flow is in sprint feature components and hooks. |
   | SPR-3 | Done | Start sprint flow appears in `StartSprintDialog.tsx` and sprint hooks. |
   | SPR-4 | Done | Active sprint board flow is in `BoardPage.tsx` and `ActiveSprintBoard.tsx`. |
   | SPR-5 | Done | Card drag-and-drop move logic is in board DnD hooks and board components. |
   | SPR-6 | Done | Complete sprint flow is in `CompleteSprintDialog.tsx` and sprint completion hooks. |
   | SPR-7 | Done | Sprint history and details pages are in the sprint pages and summary components. |
   | AI-1 | Done | Assistant drawer and chat state are in `AiAssistantDrawer.tsx` and `ai-chat-store.ts`. |
   | AI-2 | Done | Generate-todos dialog and bulk-save flow are in `GenerateTodosDialog.tsx` and AI hooks. |
   | AI-3 | Done | Plan-sprint dialog is in `PlanSprintDialog.tsx`. |
   | AI-4 | Done | Sprint summary generation and display are in `SprintSummarySection.tsx` and AI hooks. |
   | AI-5 | Done | AI mode badge, loading, and retry/error behavior appear in the AI components. |
   | NFR-1 | Needs manual check | Package scripts pass lint and build, but strictness and `any` usage would need a full code review. |
   | NFR-2 | Needs manual check | Loading, empty, and error states are implemented in multiple feature components, but direct UX validation is still manual. |
   | NFR-3 | Needs manual check | Toasts and confirmations are present, but manual UX review is still needed across all actions. |
   | NFR-4 | Needs manual check | Responsive layout is not fully validated from code alone. |
   | NFR-5 | Needs manual check | Semantic and accessibility patterns are present, but keyboard and contrast validation require manual check. |
   | NFR-6 | Needs manual check | Query invalidation and optimistic updates are implemented, but performance behavior should be checked in browser. |
   | NFR-7 | Needs manual check | Only the JWT is stored client-side and the AI content is rendered as Markdown, but security review is still manual. |
   | NFR-8 | Needs manual check | The folder structure and API layer follow the plan, but code quality review still needs direct inspection. |
   | NFR-9 | Needs manual check | UI is in English and date formatting is present, but a full review of all strings and date output is still manual. |

   ## 6. Enhancements

   - AI chat state and project-scoped conversation reset: `client/src/features/ai/ai-chat-store.ts`, `client/src/features/ai/components/AiAssistantDrawer.tsx`
   - Generated project avatars: `client/src/features/projects/pages/ProjectsPage.tsx`
   - Empty/loading/error states across the app: `client/src/components/EmptyState.tsx`, `client/src/components/RetryErrorState.tsx`, `client/src/components/Spinner.tsx`
   - DnD accessibility announcements and screen-reader instructions: `client/src/features/backlog/hooks/useBacklogDnd.ts`, `client/src/features/board/hooks/useSprintBoardDnd.ts`
   - Mock AI badge and status handling: `client/src/features/ai/components/AiAssistantDrawer.tsx`, `client/src/features/ai/hooks/useAi.ts`

   ## 7. Known issues and trade-offs

   - There are no source `TODO` or `FIXME` markers in `client/src` that are clearly actionable.
   - AI chat state is intentionally scoped to the active project and resets when the project changes; this is a product trade-off enforced in `ai-chat-store.ts`.
   - The app depends on the backend API contract and exposes a clear network error path when the server is unavailable; recovery is handled by the user via retry actions.

   Please tell me the issues you know about so I can fold them into this README.

   ## 8. Demo

   Demo link: add here

   Flow covered:

   1. Register
   2. Create a project
   3. Generate todos with AI
   4. Plan a sprint with AI
   5. Start sprint
   6. Move cards
   7. Complete sprint
   8. Review AI summary

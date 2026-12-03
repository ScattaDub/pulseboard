# Phase 2. App Router skeleton and authentication

**Phase goal:** a route structure for both "sites" (the root domain and tenant sites), a UI kit, sign-up and sign-in, server-side session handling, and a decision on cookies across subdomains.

**Phase outcome:** a user can sign up, sign in and sign out; server code gets the session; a protected page is not reachable without signing in.

---

### PB-2.1 · Route and layout skeleton
`feature` · 🎓 · ~2.5 h · 🟥 Must · depends on: PB-1.2, PB-0.6

**Why.** The structure of `app/` defines what renders where. Mistakes here are expensive to fix later.

**Study.** Next.js docs: Route Groups, Dynamic Routes, Layouts (multiple root layouts), `not-found.tsx`, `error.tsx`, `loading.tsx`, `PageProps`/`LayoutProps` (typed helpers). Architecture doc, section 3.

**Steps.**
1. `app/(root)/layout.tsx` (the root domain's root layout) and placeholder pages: `/`, `/sign-in`, `/sign-up`, `/onboarding`, `/me/companies`.
2. `app/[tenant]/layout.tsx` (the second root layout), `(public)/page.tsx`, `(public)/b/[board]/page.tsx`, `(public)/b/[board]/i/[ideaId]/page.tsx`, `(public)/roadmap/page.tsx`, `admin/layout.tsx`, `admin/page.tsx`.
3. Render `await params` on every page to see the routing.
4. `not-found.tsx` and `error.tsx` for both sites.
5. No proxy yet: open `/acme/b/ideas` directly and check that the params arrive.

**Acceptance criteria.**
- [ ] All routes open; `params` are typed via `PageProps<'/[tenant]/b/[board]'>`.
- [ ] `/sign-in` does not fall into `[tenant]`.
- [ ] No `'use client'` in layouts and pages.

**Review focus.** Group structure, no unnecessary Client Components, correct handling of async `params`.

**Common mistakes.** A shared `app/layout.tsx` in addition to the two root layouts. Accessing `params` synchronously.

---

### PB-2.2 · UI kit and base design
`setup` · 🧱 · ~1 h · 🟥 Must · depends on: PB-2.1

> **2-month plan:** Delegate it entirely.

**Why.** So that markup does not distract from here on.

**Study.** shadcn/ui with Tailwind v4: initialization, theme CSS variables.

**Steps.**
1. `shadcn init`, components: button, input, textarea, label, form elements, dialog, dropdown-menu, select, badge, card, skeleton, sonner (toasts), tabs, table.
2. A theme via CSS variables: later the tenant's brand color overrides a single variable (PB-4.9).
3. Base shell components: the root site header, the tenant site header, the admin sidebar.

**Acceptance criteria.**
- [ ] The components are used in the placeholder pages.
- [ ] The accent color changes via a single CSS variable.

---

### PB-2.3 · Better Auth: integration
`feature` · 🤝 · ~2.5 h · 🟥 Must · depends on: PB-1.6, PB-2.1

**Why.** Identity (sign-up, passwords, sessions) is better left to a proven library, with our own logic built on top (ADR-003).

**Study.** Better Auth docs (for the installed version): Installation, Next.js integration, MongoDB adapter (passing `client` for transactions on a replica set), Email & Password, Session management, `additionalFields`. Look at the organization plugin too, to understand what we deliberately chose not to use.

**Steps.**
1. Install `better-auth` and `@better-auth/mongo-adapter`.
2. `apps/web/src/server/auth.ts`: a Better Auth instance with the MongoDB adapter, the shared `MongoClient` from `@pb/db`, email and password. An extra user field `isPlatformAdmin` (cannot be set from the client).
3. Route Handler `app/api/auth/[...all]/route.ts`.
4. `apps/web/src/lib/auth-client.ts` for the client.
5. Sign up a user via the API and look in Compass: which collections appeared, what type `_id` has, which indexes the adapter created. Record this in `docs/03-architecture.md`, section 6.1.
6. Update the seed (PB-1.9): users are created through the Better Auth API, not by inserting into the collection.

**Acceptance criteria.**
- [ ] Sign-up and sign-in work via the API.
- [ ] The architecture document lists the actual collection names and the type of the user `_id`.
- [ ] The seed creates users with working passwords.
- [ ] `isPlatformAdmin` cannot be set during sign-up.

**Review focus.** One `MongoClient` per app, secrets from env, no direct writes to Better Auth collections.

**Common mistakes.** A second `MongoClient` for auth. Assuming the type of `_id` without checking.

---

### PB-2.4 · Sign-up and sign-in forms
`feature` · 🤝 · ~1.5 h · 🟥 Must · depends on: PB-2.3, PB-2.2

> **2-month plan:** Claude does the form markup. You handle validation, error handling, `returnTo` and open redirect protection.

**Why.** The first complete user scenario.

**Study.** Better Auth client methods (`signUp.email`, `signIn.email`, `signOut`), `useTransition`, `useRouter` from `next/navigation`.

**Steps.**
1. `/sign-up` and `/sign-in` pages: a Server Component page and a Client Component form.
2. Validation with a Zod schema from `packages/shared` (shared by client and server).
3. Clear errors: "email taken", "wrong password", without revealing on sign-in whether the email exists.
4. A `returnTo` parameter: after sign-in, go back to where the user came from. Only relative paths and the stack's own domains are allowed (open redirect protection).
5. Sign-out in the header.

**Acceptance criteria.**
- [ ] Sign-up, sign-in and sign-out work from the UI.
- [ ] `returnTo=https://evil.com` is ignored.
- [ ] Pending state and errors are visible to the user.

**Review focus.** Open redirects, information leaks in errors, schema reuse.

---

### PB-2.5 · Server-side session
`feature` · 🎓 · ~1.5 h · 🟥 Must · depends on: PB-2.3

**Why.** Almost every server function starts with "who is this". The answer must be consistent, fast and cheap.

**Study.** React `cache()` (per-request memoization in Server Components). Better Auth: `auth.api.getSession({ headers: await headers() })`. Next.js: `headers()`, `redirect()`.

**Steps.**
1. `server/session.ts`: `getSession()` wrapped in `cache()`, `requireSession()` redirecting to `/sign-in?returnTo=...`.
2. Use it in the header (show the name) and on `/me/companies` (requires sign-in).
3. Check that within one render with several `getSession()` calls the session is read once (log it).

**Acceptance criteria.**
- [ ] `/me/companies` without a session redirects to sign-in and back.
- [ ] The session is read once per request.

**Review focus.** Use of `cache()`, no session reads in Client Components, understanding that `cache()` only works within a single request.

---

### PB-2.6 · proxy.ts: optimistic route protection
`feature` · 🎓 · ~1 h · 🟥 Must · depends on: PB-2.5

**Why.** A fast redirect to sign-in before rendering. The real check stays on the server: the proxy only filters out the obvious.

**Study.** Next.js docs: Proxy (formerly Middleware): `matcher`, `NextResponse.rewrite/redirect/next`, modifying request headers. Better Auth: the recommendation to check only for the presence of the session cookie in the proxy (the session cookie helper).

**Steps.**
1. `src/proxy.ts`: for `/me/*` and `*/admin/*` without a session cookie → redirect to sign-in.
2. A `matcher` that excludes static files, `_next`, images.
3. Explain in a comment why there is no database query here and why `requireSession()` on the page is still mandatory.

**Acceptance criteria.**
- [ ] Without a cookie, the redirect happens before rendering.
- [ ] With a fake cookie, the proxy lets the request through, but the page still sends the user to sign-in (server-side check).

**Review focus.** The proxy does not touch the database, the matcher leaves static files alone, no false sense of security.

---

### PB-2.7 · Spike: session across subdomains and the local domain
`spike` · 🎓 · ~1.5 h · 🟥 Must · depends on: PB-2.5

**Why.** Tenant sites live on subdomains. A user signs in once on the root domain and must stay signed in on `acme.<root>`. How to do this locally is not obvious and should be settled before phase 3.

**Study.** The cookie `Domain` attribute and how browsers treat `localhost` and `*.localhost`. Better Auth: cookie configuration for subdomains (`advanced.crossSubDomainCookies`). Local domain options: `*.localhost` (Chrome and Firefox resolve it to 127.0.0.1), `/etc/hosts` entries for `*.pulseboard.test`, services like `lvh.me`.

**Steps.**
1. Try 2–3 options: where the rewrite works, and where the root domain's session cookie is visible on a subdomain.
2. Pick an option for the stack and for Playwright (phase 10).
3. Write ADR-011: options, decision, consequences (including for T8: a session on the parent domain does not equal permissions in a tenant).
4. Set `ROOT_DOMAIN` in `.env.example`.

**Acceptance criteria.**
- [ ] After signing in on the root domain, the session is visible on `acme.<root>`.
- [ ] ADR-011 is written and its row in the architecture doc's ADR log is filled in.

**Review focus.** A well-justified choice, understanding the risks of a parent-domain cookie.

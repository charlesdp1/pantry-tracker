# Coding standards

## Types

### Every `any` or assertion is a leak

An `any` or an `as` switches the type checker off for every value that flows through it. Write the
type you mean: a known shape gets a named type; an unknown one gets `unknown` and is narrowed (a
shared Zod schema at the client/server seam); a library value gets the library's exported type, not
a cast. `as const` and `satisfies` are fine. An assertion survives review only at a boundary where a
third-party type is genuinely wrong.

### Shared Zod schemas are the API contract

Schemas in `src/shared/schemas/` validate requests and responses on both sides of the API.

## Comments

Comment only what the code can't say: a non-obvious constraint, a trade-off, or a workaround. Never
describe what the code does or where something lives.

## Frontend

### Keep behavior inside its feature

Feature code lives in `src/client/features/<feature>/`. Share a module only when several features
need it. Application-owned component files are PascalCase; hook files are camelCase with a `use`
prefix.

### Ionic components first

Build the interface from Ionic React components and style them through Ionic's CSS variables and
utility classes; write plain CSS only for what Ionic does not cover. A component's CSS sits next
to it under the same name (`ItemRow.css`) and is imported by it; `src/client/styles.css` holds only
the theme and app-wide rules.

### Each value lives in one state system

Server records live in TanStack Query, form drafts in TanStack Form, transient interactions in React
state. Do not persist Items in localStorage.

### No hand-written memoization

The React Compiler memoizes components, so do not write `useMemo` or `useCallback`.

### French interface, language-neutral data

User-facing text is French and written directly in components. Stored values (dates as
`YYYY-MM-DD`, error codes) never depend on presentation.

## Backend

Hono routes in `src/server/routes/` handle HTTP and validation and call the repository directly;
add an application layer only when a use case coordinates several steps. Every Worker change
respects the [CPU budget](docs/adr/0001-cloudflare-free-tier.md#consequences).

## Tests

Test API behavior through routes against local D1 and R2, and pure rules (such as expiration status)
directly. No UI tests for now.

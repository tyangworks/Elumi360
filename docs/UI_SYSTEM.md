# UI System

TASK-007 establishes the reusable Elumi360 presentation foundation. UI work is
mobile-first, semantic, keyboard accessible, and composed from shared patterns
rather than page-specific visual systems.

## Tokens and theme

`src/app/globals.css` owns the semantic CSS variables used by Tailwind:

- `background`, `foreground`, `surface`, and `surface-muted` for page and card
  surfaces;
- `border` and `muted` for supporting content;
- `accent` and `accent-strong` for primary actions;
- `danger`, `success`, and `focus` for status and interaction feedback.

The default light theme is the product baseline. A dark system preference has
compatible surface/text values, but dark mode is not a separate product
workflow. Focus-visible outlines use the focus token, and text selection uses
the accent token.

## Shared primitives

Reusable primitives live in `src/components/ui`:

- `Button` supports `default`, `outline`, and `ghost` variants and native
  button attributes;
- `Input` preserves native input behavior and provides the shared field style;
- `Label` provides the shared label style and should be associated with a
  control using `htmlFor`;
- `Card`, `Badge`, and `Skeleton` provide common display surfaces and loading
  presentation.

`src/components/shared/status.tsx` provides `LoadingState`, `EmptyState`, and
`ErrorState`. Loading content is marked busy, errors use an alert, and retry is
an explicit button action. Skeleton visuals are decorative (`aria-hidden`) and
must be paired with an accessible loading label or state.

## Application shell

`src/components/shared/app-shell.tsx` provides the semantic header, primary
navigation, main content region, and footer. Public routes expose Home, Sign
in, and Create account navigation. Authenticated account routes expose Home
and Account navigation. `AuthShell` and the account layout compose `AppShell`
instead of creating independent page chrome.

Keep route files in `src/app` lightweight. Use `src/components/shared` for
cross-domain shell/status patterns and keep domain-specific forms in their
own module.

## Responsive and accessibility baseline

Validate at 375px mobile, 768px tablet, and 1440px desktop. Layouts must not
create horizontal overflow. Use semantic landmarks (`header`, `nav`, `main`,
`footer`), visible focus, native controls, associated labels, and sufficient
text/status contrast. Keyboard users must be able to reach and activate every
navigation and form action.

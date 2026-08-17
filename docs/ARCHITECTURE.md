# Architecture

Elumi360 is a Modular Monolith: one Next.js App Router application, one repository, and one deployment unit. V1 does not use microservices.

Domain modules belong in `src/modules`. Shared UI belongs in `src/components`, and cross-domain technical capabilities belong in `src/lib`. Route files in `src/app` should remain lightweight and must not accumulate complex business logic.

Future domain flow is generally:

```text
UI → Action / Controller → Domain Service → Repository → Database
```

This is a guideline, not a reason to add abstractions that simple functionality does not need.

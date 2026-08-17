# Testing

The repository uses Vitest and React Testing Library for unit/component tests, and Playwright for end-to-end tests.

Test layers:

- Unit: isolated technical and domain behavior
- Integration: boundaries between application pieces
- E2E: browser-visible journeys and HTTP behavior

Run unit tests with `npm test`.

For local Windows browser E2E tests, start the development server in one terminal:

```bash
npm run dev:e2e
```

Then run the browser tests in a second terminal:

```bash
npm run test:e2e
```

Local Playwright tests assume `http://127.0.0.1:3100` is already running and do not manage the server lifecycle. Stop the local server with `Ctrl+C` when finished.

GitHub Actions is the authoritative automated E2E gate. CI builds the application and uses Playwright's Linux `webServer` lifecycle through `npm run test:e2e:ci` and `npm run start:e2e`.

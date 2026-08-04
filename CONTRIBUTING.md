# Contributing

## Prerequisites

- Node.js 20.19 or later
- npm 10 or later

## Development

1. Install locked dependencies with `npm ci`.
2. Run the application with `npm run dev`.
3. Before opening a pull request, run `npm run verify`.

`npm run verify` checks formatting, linting, TypeScript, unit tests, and the
production build. Use `npm run test:coverage` when changing application logic.

## Pull Requests

- Keep each pull request focused and include tests for changed behavior.
- Do not commit `.env` files, credentials, recording output, or generated build
  artifacts.
- Describe user-visible changes and browser-specific media behavior in the pull
  request description.

## Reporting Bugs

Include reproduction steps, browser and operating-system versions, expected and
actual behavior, and any relevant console errors. Do not include recordings or
credentials unless explicitly requested through a secure channel.

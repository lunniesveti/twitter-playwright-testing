# Twitter / X — Playwright Automation

End-to-end browser automation for **X (formerly Twitter)** built with [Playwright](https://playwright.dev/). The suite logs in and automates the direct-messaging flow, then verifies message count and content.

## Overview

This project demonstrates automating a real, JavaScript-heavy web app. The test logs into X, clears the inbox, sends a message, and asserts on the resulting message count and content — a full round-trip of a messaging workflow driven entirely through the browser.

## Features

- Automated login flow
- Inbox clearing and direct-message sending
- Assertions on message count and content
- Per-test timeout tuning and step-by-step console logging

## Tech Stack

- **Framework:** Playwright Test (`@playwright/test`)
- **Language:** JavaScript (Node.js)

## Project Structure

```
Twitter_Playwright_Testing/
├── x_messaging.test.js   # Login + messaging test scenario
├── package.json          # Scripts and dependencies
└── test-results/         # Generated artifacts (gitignored)
```

## Getting Started

```bash
npm install
npx playwright install

npx playwright test              # run headless
npx playwright test --headed     # run with a visible browser
```

> **Note:** The test drives a live X account. Do **not** commit real credentials — move any username/password into environment variables or a local, gitignored config before running.

## Notes

`node_modules/` and `test-results/` are excluded from version control. Run `npm install` and `npx playwright install` after cloning.

## Status

Completed test-automation exercise.

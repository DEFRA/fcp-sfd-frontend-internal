---
applyTo: "src/routes/**/*.js"
---

# Route instructions

Routes are being moved to controllers one page at a time. `business-name-change-routes.js` and `business-name-check-routes.js` are the reference. Use the controller pattern for any route you add or change. Controller rules live in `controllers.instructions.md`.

## Route shape

- A route holds only `method`, `path`, `options.pre` (guards) and a top-level `handler` pointing at a controller function, for example `handler: businessNameChangeController.view`. It has no inline logic.
- Validate params via the pre-handlers (`validateCrn` / `validateSbi` in `src/routes/pre-handlers.js`).
- Do not use the `validate.payload` option. Payloads are validated in the submit service, so the `pre` guards always run first.

## Routes not yet moved to controllers

- These still have inline handlers. They validate payloads via Joi schemas from the engine (`schemas.<domain>.<field>`), with a `failAction` that re-renders the view with formatted errors and a `BAD_REQUEST` status.
- Keep handlers thin: fetch data and orchestrate via services, not inline in the route.

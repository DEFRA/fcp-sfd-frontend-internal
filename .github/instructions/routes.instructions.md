---
applyTo: "src/routes/**/*.js"
---

# Route instructions

Routes are being moved to controllers one page at a time. `business-name-change-routes.js` and `business-name-check-routes.js` are the reference. Use the controller pattern for any route you add or change.

## Controller pattern

- A route holds only `method`, `path` and `options.pre` (guards), plus `handler` pointing at a controller function. It has no inline logic.
- Each page has a controller in `src/controllers/{domain}/` exporting one object with `view` (GET) and `submit` (POST), for example `handler: businessNameChangeController.view`.
- Controllers read the request, call one service and choose the response: `h.view()` (with `constants.statusCodes.BAD_REQUEST` when there are errors) or `h.redirect()`. They are the only layer that uses `h`.
- Each page has `view-…-service.js` and `submit-…-service.js` services that take plain inputs (`yar`, `sbi`/`crn`, `email`, `payload`) and return page data. They are the layer that calls presenters.
- Do not use the route `validate.payload` option. Hapi checks the payload before running `pre` handlers, so a failed check skips guards such as `validateSbi`. Validate in the submit service with `validatePayload(schema, payload)` from `src/utils/validate-payload.js`. Save the returned `value` (trimmed), and return `{ ...pageData, errors }` flat so the view can read it.

## All routes

- Destructure request properties at the start of a handler when they are used, and reference the destructured variables consistently rather than accessing the same properties through `request` inline:

  ```js
  const { params, yar, auth, payload } = request
  const { sbi } = params
  const email = auth.credentials?.email
  ```

- Validate params via the pre-handlers (`validateCrn` / `validateSbi` in `src/routes/pre-handlers.js`).
- Routes not yet moved to controllers validate payloads via Joi schemas from the engine (`schemas.<domain>.<field>`), with a `failAction` that re-renders the view with formatted errors and a `BAD_REQUEST` status.
- Keep handlers thin — fetch data and orchestrate via services, not inline in the route.

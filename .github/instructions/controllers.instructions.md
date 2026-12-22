---
applyTo: "src/controllers/**/*.js"
---

# Controller instructions

Skinny routes, skinny controllers. A route says what the endpoint is and which handler runs it. A controller decides where the user goes next. `business-name-change-controller.js` and `business-name-check-controller.js` are the reference.

## Shape

- One controller per page in `src/controllers/{domain}/{domain}-{field}-{change|check}-controller.js`, matching its route file.
- Export one object with `view` (GET) and `submit` (POST), for example `export const businessNameChangeController = { view, submit }`. Declare each as a `const` arrow function above the export.
- Controllers are the only layer that uses Hapi's `h` toolkit. Return `h.view()` or `h.redirect()`. Use `constants.statusCodes.BAD_REQUEST` (not `400`) when re-rendering with errors.
- A controller reads the request, calls one service and chooses the response. It may use `if`s to choose between a view and a redirect, but holds no other logic.

## Reading the request

Destructure request properties at the start of the function, and use the destructured variables rather than reaching into `request` again:

```js
const { params, yar, auth, payload } = request
const { sbi } = params
const email = auth.credentials?.email
```

Pass only these plain values to services, never `request` or `h`.

## Services the controller calls

- Each page has `view-{domain}-{field}-{change|check}-service.js` and `submit-{domain}-{field}-{change|check}-service.js` in `src/services/{domain}/`. They take plain inputs (`yar`, `sbi`/`crn`, `email`, `payload`) and return page data. They are the layer that calls presenters.
- Where a page's existing `update-…` service already does the whole job of `submit` (for example `updateBusinessNameChangeService`), do not wrap it in a new service. Rename it to `submit-{domain}-{field}-{change|check}-service.js` (for example `submitBusinessNameCheckService`) when you convert the page, so `submit` always calls a `submit-…` service.

## Validation

- Validate form payloads in the submit service with `validatePayload(schema, payload)` from `src/utils/validate-payload.js`, not with the route's `validate` option. Hapi validates the payload before `pre` handlers run, so route validation would let a bad payload skip guards such as `validateSbi`.
- Save the returned `value` (it is trimmed), not the raw payload.
- When there are errors, return `{ ...pageData, errors }` as one flat object. The views read `pageTitle`, `errors.<field>` and so on from the top level.

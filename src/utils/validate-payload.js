/**
 * Validates a form payload against a Joi schema inside a service, instead of in the route's `validate` option
 *
 * We validate in the service rather than the route for two reasons:
 * - Hapi checks the payload *before* it runs the route's `pre` handlers. When validation fails, the route's
 *   `failAction` ends the request with `takeover()`, so guards such as `validateSbi` never run. Validating
 *   in the service means the guards always run first.
 * - The submit service can be unit tested with plain inputs and outputs, without faking Hapi's `h` toolkit.
 *
 * Hapi's `validate` option also did two jobs for us that this helper now does, so every page gets them the
 * same way:
 * - it reported every error, not only the first (`abortEarly: false`)
 * - it replaced the payload with the cleaned value (for example, with spaces trimmed). Callers must save
 *   `value`, not the raw payload
 *
 * This is generic, so it is a candidate to move into `@defra/fcp-sfd-frontend-engine` once the pattern is agreed.
 *
 * @module validatePayload
 */

import { utils } from '@defra/fcp-sfd-frontend-engine'

/**
 * @param {object} schema - The Joi schema to validate against, usually from the engine's `schemas`
 * @param {object} payload - The form payload submitted by the user
 *
 * @returns {{ value: object, errors: object|null }} `value` is the cleaned payload. `errors` is keyed by field
 * name in the `{ text }` form the views expect, or `null` when the payload is valid
 */
export const validatePayload = (schema, payload) => {
  const { error, value } = schema.validate(payload, { abortEarly: false })

  if (!error) {
    return { value, errors: null }
  }

  return { value, errors: utils.formatValidationErrors(error.details) }
}

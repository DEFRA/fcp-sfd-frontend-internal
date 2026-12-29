/**
 * Validates the customer postcode search. Spaces are ignored when checking the length, so "M1 1AA" and "m11aa" both
 * pass. The DAL ignores case and spaces, so the postcode is passed on as the user typed it (trimmed).
 *
 * An empty postcode is allowed so an empty search can clear the results.
 *
 * @module customerPostcodeSearchSchema
 */

import Joi from 'joi'

const MIN_LENGTH = 5
const ERROR_MESSAGE = 'Postcode must be 5 characters or more'

const postcode = Joi.string()
  .trim()
  .allow('')
  .custom((value, helpers) => {
    if (value && value.replace(/\s/g, '').length < MIN_LENGTH) {
      return helpers.error('string.min')
    }

    return value
  })
  .messages({
    'string.min': ERROR_MESSAGE
  })

export const customerPostcodeSearchPayloadSchema = Joi.object({
  postcode
})

export const customerPostcodeSearchQuerySchema = Joi.object({
  postcode,
  // As on the overview pages, a page that isn't a whole number of 1 or more shows the first page rather than an error
  page: Joi.number().integer().min(1).default(1).failover(1)
})

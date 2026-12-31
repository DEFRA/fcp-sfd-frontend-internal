/**
 * Joi schemas for the "search for a customer by postcode" page.
 *
 * - `customerPostcodeSearchPayloadSchema` checks the form when it is submitted (POST).
 * - `customerPostcodeSearchQuerySchema` checks the URL query string (GET), which also has the results page number.
 *
 * Postcode rules:
 * - Spaces at the start and end are removed.
 * - It must have at least 5 characters, not counting spaces. For example "M1 1AA" and "m11aa" are both fine, but
 *   "M1 1A" is too short.
 * - It can be empty. An empty search clears the results.
 * - The format is not checked, so this does not prove it is a real postcode. It only stops very short searches.
 *
 * We do not change the case or remove the spaces in the middle. The DAL ignores both, so we send the postcode as it
 * was typed (with the spaces at each end removed).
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

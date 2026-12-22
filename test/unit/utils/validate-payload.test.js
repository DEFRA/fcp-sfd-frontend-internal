// Test framework dependencies
import { describe, test, expect } from 'vitest'
import Joi from 'joi'

// Thing under test
import { validatePayload } from '../../../src/utils/validate-payload.js'

describe('validatePayload', () => {
  const schema = Joi.object({
    first: Joi.string().trim().required().messages({ 'string.empty': 'Enter first name' }),
    last: Joi.string().trim().required().messages({ 'string.empty': 'Enter last name' })
  })

  describe('when the payload is valid', () => {
    describe('and the names have spaces around them', () => {
      test('returns the cleaned value and no errors', () => {
        const result = validatePayload(schema, { first: '  Alfred ', last: 'Waldron  ' })

        expect(result).toEqual({ value: { first: 'Alfred', last: 'Waldron' }, errors: null })
      })
    })
  })

  describe('when more than one field is invalid', () => {
    describe('and both names are empty', () => {
      test('returns an error for every invalid field, keyed by field name', () => {
        const result = validatePayload(schema, { first: '', last: '' })

        expect(result.errors).toEqual({
          first: { text: 'Enter first name' },
          last: { text: 'Enter last name' }
        })
      })
    })
  })
})

// Test framework dependencies
import { describe, test, expect } from 'vitest'

// Thing under test
import {
  customerPostcodeSearchPayloadSchema,
  customerPostcodeSearchQuerySchema
} from '../../../../src/schemas/search/customer-postcode-search-schema.js'

describe('customer postcode search schema', () => {
  describe('payload schema', () => {
    describe('when the postcode is a full postcode with a space', () => {
      test('it passes validation', () => {
        const { error, value } = customerPostcodeSearchPayloadSchema.validate({ postcode: 'CH7 9EW' })

        expect(error).toBeUndefined()
        expect(value).toEqual({ postcode: 'CH7 9EW' })
      })
    })

    describe('when the postcode is lowercase with no space', () => {
      test('it passes validation', () => {
        const { error } = customerPostcodeSearchPayloadSchema.validate({ postcode: 'ch79ew' })

        expect(error).toBeUndefined()
      })
    })

    describe('when the postcode is 5 characters', () => {
      test('it passes validation', () => {
        const { error } = customerPostcodeSearchPayloadSchema.validate({ postcode: 'M11AA' })

        expect(error).toBeUndefined()
      })
    })

    describe('when the postcode is 5 characters once the space is removed', () => {
      test('it passes validation', () => {
        const { error } = customerPostcodeSearchPayloadSchema.validate({ postcode: 'M1 1AA' })

        expect(error).toBeUndefined()
      })
    })

    describe('when the postcode has spaces around it', () => {
      test('it trims the postcode', () => {
        const { value } = customerPostcodeSearchPayloadSchema.validate({ postcode: '  CH7 9EW  ' })

        expect(value).toEqual({ postcode: 'CH7 9EW' })
      })
    })

    describe('when the postcode is fewer than 5 characters', () => {
      test('it fails validation with the minimum length message', () => {
        const { error } = customerPostcodeSearchPayloadSchema.validate({ postcode: 'TN26' })

        expect(error.details[0]).toEqual(expect.objectContaining({
          message: 'Postcode must be 5 characters or more',
          path: ['postcode']
        }))
      })
    })

    describe('when the postcode is fewer than 5 characters once the space is removed', () => {
      test('it fails validation with the minimum length message', () => {
        const { error } = customerPostcodeSearchPayloadSchema.validate({ postcode: 'AB 1' })

        expect(error.details[0].message).toEqual('Postcode must be 5 characters or more')
      })
    })

    describe('when the postcode is only spaces', () => {
      test('it passes validation as an empty search', () => {
        const { error, value } = customerPostcodeSearchPayloadSchema.validate({ postcode: '   ' })

        expect(error).toBeUndefined()
        expect(value).toEqual({ postcode: '' })
      })
    })
  })

  describe('query schema', () => {
    describe('when no page is given', () => {
      test('it defaults the page to 1', () => {
        const { error, value } = customerPostcodeSearchQuerySchema.validate({ postcode: 'CH7 9EW' })

        expect(error).toBeUndefined()
        expect(value).toEqual({ postcode: 'CH7 9EW', page: 1 })
      })
    })

    describe('when a page is given', () => {
      test('it converts the page to a number', () => {
        const { value } = customerPostcodeSearchQuerySchema.validate({ postcode: 'CH7 9EW', page: '3' })

        expect(value.page).toEqual(3)
      })
    })

    describe('when the page is 0', () => {
      test('it uses page 1', () => {
        const { error, value } = customerPostcodeSearchQuerySchema.validate({ postcode: 'CH7 9EW', page: '0' })

        expect(error).toBeUndefined()
        expect(value.page).toEqual(1)
      })
    })

    describe('when the page is not a number', () => {
      test('it uses page 1', () => {
        const { error, value } = customerPostcodeSearchQuerySchema.validate({ postcode: 'CH7 9EW', page: 'abc' })

        expect(error).toBeUndefined()
        expect(value.page).toEqual(1)
      })
    })

    describe('when the page is invalid and the postcode is too short', () => {
      test('it still fails validation on the postcode', () => {
        const { error } = customerPostcodeSearchQuerySchema.validate({ postcode: 'CH7', page: 'abc' })

        expect(error.details[0].path).toEqual(['postcode'])
      })
    })
  })
})

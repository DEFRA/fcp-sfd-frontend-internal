// Test framework dependencies
import { describe, test, expect } from 'vitest'

// Things the routes are wired to
import { businessNameCheckController } from '../../../../src/controllers/business/business-name-check-controller.js'
import { validateSbi } from '../../../../src/routes/pre-handlers.js'

// Thing under test
import { businessNameCheckRoutes } from '../../../../src/routes/business/business-name-check-routes.js'

const [getBusinessNameCheck, postBusinessNameCheck] = businessNameCheckRoutes

describe('business name check routes', () => {
  describe('GET /business/{sbi}/name-check', () => {
    describe('when the SBI in the path needs checking', () => {
      test('guards the route with the validateSbi pre-handler', () => {
        expect(getBusinessNameCheck.options.pre).toContain(validateSbi)
      })
    })

    describe('when the page is requested', () => {
      test('is handled by the controller view', () => {
        expect(getBusinessNameCheck.handler).toBe(businessNameCheckController.view)
      })
    })
  })

  describe('POST /business/{sbi}/name-check', () => {
    describe('when the SBI in the path needs checking', () => {
      test('guards the route with the validateSbi pre-handler', () => {
        expect(postBusinessNameCheck.options.pre).toContain(validateSbi)
      })
    })

    describe('when the form is submitted', () => {
      test('is handled by the controller submit', () => {
        expect(postBusinessNameCheck.handler).toBe(businessNameCheckController.submit)
      })
    })
  })
})

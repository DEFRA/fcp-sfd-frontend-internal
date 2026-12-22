// Test framework dependencies
import { describe, test, expect } from 'vitest'

// Things the routes are wired to. Nothing is mocked: these tests only check that each route points at the
// right guard and controller function. Behaviour is covered by the controller, service and integration tests.
import { businessNameChangeController } from '../../../../src/controllers/business/business-name-change-controller.js'
import { validateSbi } from '../../../../src/routes/pre-handlers.js'

// Thing under test
import { businessNameChangeRoutes } from '../../../../src/routes/business/business-name-change-routes.js'

const [getBusinessNameChange, postBusinessNameChange] = businessNameChangeRoutes

describe('business name change routes', () => {
  describe('GET /business/{sbi}/name-change', () => {
    describe('when the SBI in the path needs checking', () => {
      test('guards the route with the validateSbi pre-handler', () => {
        expect(getBusinessNameChange.options.pre).toContain(validateSbi)
      })
    })

    describe('when the page is requested', () => {
      test('is handled by the controller view', () => {
        expect(getBusinessNameChange.handler).toBe(businessNameChangeController.view)
      })
    })
  })

  describe('POST /business/{sbi}/name-change', () => {
    describe('when the SBI in the path needs checking', () => {
      test('guards the route with the validateSbi pre-handler', () => {
        expect(postBusinessNameChange.options.pre).toContain(validateSbi)
      })
    })

    describe('when the form is submitted', () => {
      test('is handled by the controller submit', () => {
        expect(postBusinessNameChange.handler).toBe(businessNameChangeController.submit)
      })
    })
  })
})

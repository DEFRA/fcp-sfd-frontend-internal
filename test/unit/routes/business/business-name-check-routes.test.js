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
    test('should have the correct method and path configured', () => {
      expect(getBusinessNameCheck.method).toBe('GET')
      expect(getBusinessNameCheck.path).toBe('/business/{sbi}/name-check')
    })

    test('is guarded by validateSbi', () => {
      expect(getBusinessNameCheck.options.pre).toContain(validateSbi)
    })

    test('is handled by the controller view', () => {
      expect(getBusinessNameCheck.handler).toBe(businessNameCheckController.view)
    })
  })

  describe('POST /business/{sbi}/name-check', () => {
    test('should have the correct method and path configured', () => {
      expect(postBusinessNameCheck.method).toBe('POST')
      expect(postBusinessNameCheck.path).toBe('/business/{sbi}/name-check')
    })

    test('is guarded by validateSbi', () => {
      expect(postBusinessNameCheck.options.pre).toContain(validateSbi)
    })

    test('is handled by the controller submit', () => {
      expect(postBusinessNameCheck.handler).toBe(businessNameCheckController.submit)
    })
  })
})

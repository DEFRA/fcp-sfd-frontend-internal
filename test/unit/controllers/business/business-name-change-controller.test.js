// Test framework dependencies
import { describe, test, expect, beforeEach, vi } from 'vitest'

// Engine constants used by the controller under test
import { constants } from '@defra/fcp-sfd-frontend-engine'

// Things we need to mock
import { viewBusinessNameChangeService } from '../../../../src/services/business/view-business-name-change-service.js'
import { submitBusinessNameChangeService } from '../../../../src/services/business/submit-business-name-change-service.js'

// Thing under test
import { businessNameChangeController } from '../../../../src/controllers/business/business-name-change-controller.js'

// Mocks. Controller tests only check what the controller does with the request and the service result.
// What the services do is covered by their own tests.
vi.mock('../../../../src/services/business/view-business-name-change-service.js', () => ({
  viewBusinessNameChangeService: vi.fn()
}))

vi.mock('../../../../src/services/business/submit-business-name-change-service.js', () => ({
  submitBusinessNameChangeService: vi.fn()
}))

describe('business name change controller', () => {
  let request
  let h
  let code

  beforeEach(() => {
    vi.clearAllMocks()

    request = {
      params: { sbi: '876543210' },
      yar: {},
      auth: { credentials: { email: 'test.user@defra.gov.uk' } },
      payload: { businessName: 'New Farm Ltd' }
    }

    code = vi.fn()

    h = {
      view: vi.fn().mockReturnValue({ code }),
      redirect: vi.fn()
    }
  })

  describe('view', () => {
    describe('when the page is requested', () => {
      describe('and the service returns the page data', () => {
        test('renders the page with the page data from the service', async () => {
          const pageData = { pageTitle: 'What is the business name?' }
          viewBusinessNameChangeService.mockResolvedValue(pageData)

          await businessNameChangeController.view(request, h)

          expect(viewBusinessNameChangeService).toHaveBeenCalledWith(request.yar, '876543210', 'test.user@defra.gov.uk')
          expect(h.view).toHaveBeenCalledWith('business/business-name-change', pageData)
        })
      })
    })
  })

  describe('submit', () => {
    describe('when the form is submitted', () => {
      describe('and the payload is passed on', () => {
        test('passes the submitted payload to the service', async () => {
          submitBusinessNameChangeService.mockResolvedValue({})

          await businessNameChangeController.submit(request, h)

          expect(submitBusinessNameChangeService).toHaveBeenCalledWith(request.yar, '876543210', 'test.user@defra.gov.uk', request.payload)
        })
      })
    })

    describe('when the service returns no errors', () => {
      beforeEach(() => {
        submitBusinessNameChangeService.mockResolvedValue({})
      })

      describe('and the name is valid', () => {
        test('redirects to the check page', async () => {
          await businessNameChangeController.submit(request, h)

          expect(h.redirect).toHaveBeenCalledWith('/business/876543210/name-check')
          expect(h.view).not.toHaveBeenCalled()
        })
      })
    })

    describe('when the service returns errors', () => {
      const pageData = {
        pageTitle: 'What is the business name?',
        errors: { businessName: { text: 'Enter business name' } }
      }

      beforeEach(() => {
        submitBusinessNameChangeService.mockResolvedValue(pageData)
      })

      describe('and the name is not valid', () => {
        test('renders the page again with a 400 status', async () => {
          await businessNameChangeController.submit(request, h)

          expect(h.view).toHaveBeenCalledWith('business/business-name-change', pageData)
          expect(code).toHaveBeenCalledWith(constants.statusCodes.BAD_REQUEST)
          expect(h.redirect).not.toHaveBeenCalled()
        })
      })
    })
  })
})

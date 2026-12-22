// Test framework dependencies
import { describe, test, expect, beforeEach, vi } from 'vitest'

// Things we need to mock
import { viewBusinessNameCheckService } from '../../../../src/services/business/view-business-name-check-service.js'
import { updateBusinessNameChangeService } from '../../../../src/services/business/update-business-name-change-service.js'

// Thing under test
import { businessNameCheckController } from '../../../../src/controllers/business/business-name-check-controller.js'

// Mocks
vi.mock('../../../../src/services/business/view-business-name-check-service.js', () => ({
  viewBusinessNameCheckService: vi.fn()
}))

vi.mock('../../../../src/services/business/update-business-name-change-service.js', () => ({
  updateBusinessNameChangeService: vi.fn()
}))

describe('business name check controller', () => {
  let request
  let h

  beforeEach(() => {
    vi.clearAllMocks()

    request = {
      params: { sbi: '876543210' },
      yar: {},
      auth: { credentials: { email: 'test.user@defra.gov.uk' } }
    }

    h = {
      view: vi.fn(),
      redirect: vi.fn()
    }
  })

  describe('view', () => {
    describe('when the page is requested', () => {
      describe('and the service returns the page data', () => {
        test('renders the page with the page data from the service', async () => {
          const pageData = { pageTitle: 'Check the business name is correct before submitting' }
          viewBusinessNameCheckService.mockResolvedValue(pageData)

          await businessNameCheckController.view(request, h)

          expect(viewBusinessNameCheckService).toHaveBeenCalledWith(request.yar, '876543210', 'test.user@defra.gov.uk')
          expect(h.view).toHaveBeenCalledWith('business/business-name-check', pageData)
        })
      })
    })
  })

  describe('submit', () => {
    describe('when the user confirms the name change', () => {
      describe('and the name change is saved', () => {
        test('saves the name change and redirects to the business details page', async () => {
          await businessNameCheckController.submit(request, h)

          expect(updateBusinessNameChangeService).toHaveBeenCalledWith(request.yar, '876543210', 'test.user@defra.gov.uk')
          expect(h.redirect).toHaveBeenCalledWith('/business/876543210/details')
        })
      })
    })

    describe('when saving the name change fails', () => {
      beforeEach(() => {
        updateBusinessNameChangeService.mockRejectedValue(new Error('DAL error'))
      })

      describe('and the error is thrown', () => {
        test('throws the error so the error page is shown, and does not redirect', async () => {
          await expect(businessNameCheckController.submit(request, h)).rejects.toThrow('DAL error')
          expect(h.redirect).not.toHaveBeenCalled()
        })
      })
    })
  })
})

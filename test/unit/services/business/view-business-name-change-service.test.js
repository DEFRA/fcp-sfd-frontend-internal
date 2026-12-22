// Test framework dependencies
import { describe, test, expect, beforeEach, vi } from 'vitest'

// Things we need to mock
import { fetchBusinessChangeService } from '../../../../src/services/business/fetch-business-change-service.js'
import { businessNameChangePresenter } from '../../../../src/presenters/business/business-name-change-presenter.js'

// Thing under test
import { viewBusinessNameChangeService } from '../../../../src/services/business/view-business-name-change-service.js'

// Mocks
vi.mock('../../../../src/services/business/fetch-business-change-service.js', () => ({
  fetchBusinessChangeService: vi.fn()
}))

vi.mock('../../../../src/presenters/business/business-name-change-presenter.js', () => ({
  businessNameChangePresenter: vi.fn()
}))

describe('viewBusinessNameChangeService', () => {
  const yar = {}
  const businessDetails = { sbi: '876543210', businessName: 'Old Farm Ltd' }
  const pageData = { pageTitle: 'What is the business name?' }

  beforeEach(() => {
    vi.clearAllMocks()

    fetchBusinessChangeService.mockResolvedValue(businessDetails)
    businessNameChangePresenter.mockReturnValue(pageData)
  })

  describe('when the page data is requested', () => {
    describe('and the business details are fetched', () => {
      test('includes any unsaved name change held in the session', async () => {
        await viewBusinessNameChangeService(yar, '876543210', 'test.user@defra.gov.uk')

        expect(fetchBusinessChangeService).toHaveBeenCalledWith(yar, '876543210', 'test.user@defra.gov.uk', 'changeBusinessName')
      })
    })

    describe('and the business details are presented', () => {
      test('returns the presented page data', async () => {
        const result = await viewBusinessNameChangeService(yar, '876543210', 'test.user@defra.gov.uk')

        expect(businessNameChangePresenter).toHaveBeenCalledWith(businessDetails)
        expect(result).toEqual(pageData)
      })
    })
  })
})

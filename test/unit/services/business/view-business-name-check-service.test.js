// Test framework dependencies
import { describe, test, expect, beforeEach, vi } from 'vitest'

// Things we need to mock
import { fetchBusinessChangeService } from '../../../../src/services/business/fetch-business-change-service.js'
import { businessNameCheckPresenter } from '../../../../src/presenters/business/business-name-check-presenter.js'

// Thing under test
import { viewBusinessNameCheckService } from '../../../../src/services/business/view-business-name-check-service.js'

// Mocks
vi.mock('../../../../src/services/business/fetch-business-change-service.js', () => ({
  fetchBusinessChangeService: vi.fn()
}))

vi.mock('../../../../src/presenters/business/business-name-check-presenter.js', () => ({
  businessNameCheckPresenter: vi.fn()
}))

describe('viewBusinessNameCheckService', () => {
  const yar = {}
  const businessNameChange = { sbi: '876543210', changeBusinessName: 'New Farm Ltd' }
  const pageData = { pageTitle: 'Check the business name is correct before submitting' }

  beforeEach(() => {
    vi.clearAllMocks()

    fetchBusinessChangeService.mockResolvedValue(businessNameChange)
    businessNameCheckPresenter.mockReturnValue(pageData)
  })

  describe('when the page data is requested', () => {
    describe('and the user has a pending name change', () => {
      test('fetches the pending name change and returns the presented page data', async () => {
        const result = await viewBusinessNameCheckService(yar, '876543210', 'test.user@defra.gov.uk')

        expect(fetchBusinessChangeService).toHaveBeenCalledWith(yar, '876543210', 'test.user@defra.gov.uk', 'changeBusinessName')
        expect(businessNameCheckPresenter).toHaveBeenCalledWith(businessNameChange)
        expect(result).toEqual(pageData)
      })
    })
  })
})

// Test framework dependencies
import { describe, test, expect, beforeEach, vi } from 'vitest'

// Things we need to mock
import { fetchBusinessChangeService } from '../../../../src/services/business/fetch-business-change-service.js'
import { businessNameChangePresenter } from '../../../../src/presenters/business/business-name-change-presenter.js'
import { setSessionData } from '../../../../src/utils/session/set-session-data.js'

// Thing under test
import { submitBusinessNameChangeService } from '../../../../src/services/business/submit-business-name-change-service.js'

// Mocks. The engine schema and validatePayload are deliberately real, so these tests prove the actual
// validation rules (including trimming) are applied.
vi.mock('../../../../src/services/business/fetch-business-change-service.js', () => ({
  fetchBusinessChangeService: vi.fn()
}))

vi.mock('../../../../src/presenters/business/business-name-change-presenter.js', () => ({
  businessNameChangePresenter: vi.fn()
}))

vi.mock('../../../../src/utils/session/set-session-data.js', () => ({
  setSessionData: vi.fn()
}))

describe('submitBusinessNameChangeService', () => {
  const yar = {}
  const businessDetails = { sbi: '876543210', businessName: 'Old Farm Ltd' }
  const pageData = { pageTitle: 'What is the business name?', businessName: '' }

  beforeEach(() => {
    vi.clearAllMocks()

    fetchBusinessChangeService.mockResolvedValue(businessDetails)
    businessNameChangePresenter.mockReturnValue(pageData)
  })

  describe('when the business name is valid', () => {
    describe('and it has spaces around it', () => {
      test('saves the trimmed name to the session', async () => {
        await submitBusinessNameChangeService(yar, '876543210', 'test.user@defra.gov.uk', { businessName: '  New Farm Ltd  ' })

        expect(setSessionData).toHaveBeenCalledWith(yar, 'businessDetailsUpdate', 'changeBusinessName', 'New Farm Ltd')
      })
    })

    describe('and the name has been saved', () => {
      test('returns no errors and does not fetch the business details', async () => {
        const result = await submitBusinessNameChangeService(yar, '876543210', 'test.user@defra.gov.uk', { businessName: 'New Farm Ltd' })

        expect(result).toEqual({})
        expect(fetchBusinessChangeService).not.toHaveBeenCalled()
      })
    })
  })

  describe('when the business name is empty', () => {
    describe('and the session is checked', () => {
      test('does not save anything to the session', async () => {
        await submitBusinessNameChangeService(yar, '876543210', 'test.user@defra.gov.uk', { businessName: '' })

        expect(setSessionData).not.toHaveBeenCalled()
      })
    })

    describe('and the page is presented again', () => {
      test('presents the page with what the user typed', async () => {
        await submitBusinessNameChangeService(yar, '876543210', 'test.user@defra.gov.uk', { businessName: '' })

        expect(fetchBusinessChangeService).toHaveBeenCalledWith(yar, '876543210', 'test.user@defra.gov.uk', 'changeBusinessName')
        expect(businessNameChangePresenter).toHaveBeenCalledWith(businessDetails, '')
      })
    })

    describe('and the result is returned to the controller', () => {
      test('returns the page data and errors as one flat object, ready for the view', async () => {
        const result = await submitBusinessNameChangeService(yar, '876543210', 'test.user@defra.gov.uk', { businessName: '' })

        expect(result).toEqual({
          ...pageData,
          errors: { businessName: { text: 'Enter business name' } }
        })
      })
    })
  })
})

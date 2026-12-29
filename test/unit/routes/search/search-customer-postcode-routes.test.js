// Test framework dependencies
import { describe, test, expect, vi, beforeEach } from 'vitest'

// Things we need to mock
import { fetchCustomerPostcodeSearchService } from '../../../../src/services/search/fetch-customer-postcode-search-service.js'
import { searchCustomerPostcodePresenter } from '../../../../src/presenters/search/search-customer-postcode-presenter.js'

// Test helpers
import { constants } from '@defra/fcp-sfd-frontend-engine'
import {
  customerPostcodeSearchPayloadSchema,
  customerPostcodeSearchQuerySchema
} from '../../../../src/schemas/search/customer-postcode-search-schema.js'

// Thing under test
import { searchCustomerPostcodeRoutes } from '../../../../src/routes/search/search-customer-postcode-routes.js'
const [getSearchCustomerPostcode, postSearchCustomerPostcode] = searchCustomerPostcodeRoutes

const { mockFormatValidationErrors } = vi.hoisted(() => ({
  mockFormatValidationErrors: vi.fn()
}))

vi.mock('@defra/fcp-sfd-frontend-engine', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    utils: {
      formatValidationErrors: mockFormatValidationErrors
    }
  }
})

// Mocks
vi.mock('../../../../src/services/search/fetch-customer-postcode-search-service.js', () => ({
  fetchCustomerPostcodeSearchService: vi.fn()
}))

vi.mock('../../../../src/presenters/search/search-customer-postcode-presenter.js', () => ({
  searchCustomerPostcodePresenter: vi.fn()
}))

describe('search customer postcode routes', () => {
  let request
  let h
  let responseStub

  beforeEach(() => {
    vi.clearAllMocks()

    responseStub = {
      code: vi.fn().mockReturnThis(),
      takeover: vi.fn().mockReturnThis()
    }

    request = {
      auth: {
        credentials: {
          email: 'test@example.com'
        }
      },
      query: {},
      payload: {}
    }

    h = {
      view: vi.fn(() => responseStub),
      redirect: vi.fn()
    }
  })

  describe('GET /search-customer-postcode', () => {
    test('should have the correct method and path configured', () => {
      expect(getSearchCustomerPostcode.method).toBe('GET')
      expect(getSearchCustomerPostcode.path).toBe('/search-customer-postcode')
    })

    test('validates the query against the customer postcode search query schema', () => {
      expect(getSearchCustomerPostcode.options.validate.query).toBe(customerPostcodeSearchQuerySchema)
    })

    test('failAction renders the search page with a bad request status', () => {
      const result = getSearchCustomerPostcode.options.validate.failAction(request, h)

      expect(h.view).toHaveBeenCalledWith('search/search-customer-postcode')
      expect(responseStub.code).toHaveBeenCalledWith(constants.statusCodes.BAD_REQUEST)
      expect(responseStub.takeover).toHaveBeenCalled()
      expect(result).toBe(responseStub)
    })

    describe('when no postcode is in the query', () => {
      beforeEach(() => {
        request.query = { page: 1 }
      })

      test('it renders the search page without searching', async () => {
        await getSearchCustomerPostcode.handler(request, h)

        expect(h.view).toHaveBeenCalledWith('search/search-customer-postcode')
        expect(fetchCustomerPostcodeSearchService).not.toHaveBeenCalled()
        expect(searchCustomerPostcodePresenter).not.toHaveBeenCalled()
      })
    })

    describe('when a postcode is in the query', () => {
      const searchResults = { customers: [], totalResults: 0 }
      const pageData = { resultText: '0 results for "CH7 9EW"', pagination: { numberOfPages: 0 } }

      beforeEach(() => {
        request.query = { postcode: 'CH7 9EW', page: 2 }
        fetchCustomerPostcodeSearchService.mockResolvedValue(searchResults)
        searchCustomerPostcodePresenter.mockReturnValue(pageData)
      })

      test('it fetches the requested page of results and presents them', async () => {
        await getSearchCustomerPostcode.handler(request, h)

        expect(fetchCustomerPostcodeSearchService).toHaveBeenCalledWith('CH7 9EW', 2, 'test@example.com')
        expect(searchCustomerPostcodePresenter).toHaveBeenCalledWith(searchResults, 'CH7 9EW', 2)
        expect(h.view).toHaveBeenCalledWith('search/search-customer-postcode', pageData)
      })
    })

    describe('when the page in the query is past the last page of results', () => {
      beforeEach(() => {
        request.query = { postcode: 'BD23 5QJ', page: 999 }
        fetchCustomerPostcodeSearchService.mockResolvedValue({ customers: [], totalResults: 17 })
        searchCustomerPostcodePresenter.mockReturnValue({ pagination: { numberOfPages: 2 } })
      })

      test('it redirects to the last page of results', async () => {
        await getSearchCustomerPostcode.handler(request, h)

        expect(h.redirect).toHaveBeenCalledWith('/search-customer-postcode?postcode=BD23%205QJ&page=2')
        expect(h.view).not.toHaveBeenCalled()
      })
    })
  })

  describe('POST /search-customer-postcode', () => {
    test('should have the correct method and path configured', () => {
      expect(postSearchCustomerPostcode.method).toBe('POST')
      expect(postSearchCustomerPostcode.path).toBe('/search-customer-postcode')
    })

    test('validates the payload against the customer postcode search payload schema', () => {
      expect(postSearchCustomerPostcode.options.validate.payload).toBe(customerPostcodeSearchPayloadSchema)
    })

    describe('when validation fails', () => {
      const validationError = {
        details: [
          {
            message: 'Postcode must be 5 characters or more',
            path: ['postcode'],
            type: 'string.min'
          }
        ]
      }

      beforeEach(() => {
        request.payload = { postcode: 'TN26' }
        mockFormatValidationErrors.mockReturnValue({
          postcode: {
            text: 'Postcode must be 5 characters or more'
          }
        })
      })

      test('it renders the view with formatted errors and bad request status', () => {
        const result = postSearchCustomerPostcode.options.validate.failAction(request, h, validationError)

        expect(mockFormatValidationErrors).toHaveBeenCalledWith(validationError.details)
        expect(h.view).toHaveBeenCalledWith('search/search-customer-postcode', {
          postcode: 'TN26',
          errors: {
            postcode: {
              text: 'Postcode must be 5 characters or more'
            }
          },
          showClear: true,
          clearSearchLink: '/search-customer-postcode'
        })
        expect(responseStub.code).toHaveBeenCalledWith(constants.statusCodes.BAD_REQUEST)
        expect(responseStub.takeover).toHaveBeenCalled()
        expect(result).toBe(responseStub)
      })
    })

    describe('when the submitted postcode is empty', () => {
      beforeEach(() => {
        request.payload = { postcode: '' }
      })

      test('it redirects back to /search-customer-postcode to clear the results', async () => {
        await postSearchCustomerPostcode.handler(request, h)

        expect(h.redirect).toHaveBeenCalledWith('/search-customer-postcode')
      })
    })

    describe('when a valid postcode is submitted', () => {
      beforeEach(() => {
        request.payload = { postcode: 'CH7 9EW' }
      })

      test('it redirects with the encoded postcode as a query param', async () => {
        await postSearchCustomerPostcode.handler(request, h)

        expect(h.redirect).toHaveBeenCalledWith('/search-customer-postcode?postcode=CH7%209EW')
      })
    })
  })
})

// Test framework dependencies
import { describe, test, expect, beforeEach, vi } from 'vitest'

// Things we need to mock
import { customerSearch } from '../../../../src/dal/queries/customer-search.js'

// Mock dependencies
const mockMapCustomerSearch = vi.fn()
const mockDalConnector = { query: vi.fn() }

// Mock imports
vi.mock('../../../../src/dal/connector.js', () => ({
  getDalConnector: vi.fn(() => mockDalConnector)
}))

vi.mock('../../../../src/mappers/customer-search-mapper.js', () => ({
  mapCustomerSearch: mockMapCustomerSearch
}))

// Thing under test
const { fetchCustomerPostcodeSearchService } = await import('../../../../src/services/search/fetch-customer-postcode-search-service.js')

describe('fetchCustomerPostcodeSearchService', () => {
  const postcode = 'BD23 5QJ'
  const page = 2
  const email = 'test.user@defra.gov.uk'

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('when the DAL returns data', () => {
    const dalData = { customerSearch: { results: [], pageInfo: { totalElements: 0 } } }
    const mappedData = { customers: [{ crn: '1100000001' }], totalResults: 1 }

    beforeEach(() => {
      mockDalConnector.query.mockResolvedValue({ data: dalData, statusCode: 200 })
      mockMapCustomerSearch.mockReturnValue(mappedData)
    })

    test('it searches by customer postcode for the requested page of 10 results', async () => {
      await fetchCustomerPostcodeSearchService(postcode, page, email)

      expect(mockDalConnector.query).toHaveBeenCalledWith(
        customerSearch,
        { searchString: postcode, searchType: 'CUSTOMER_POSTCODE', pagination: { page: 2, perPage: 10 } },
        email
      )
    })

    test('it returns the mapped data', async () => {
      const result = await fetchCustomerPostcodeSearchService(postcode, page, email)

      expect(mockMapCustomerSearch).toHaveBeenCalledWith(dalData)
      expect(result).toEqual(mappedData)
    })
  })

  describe('when KITS rejects the search with a Bad Request', () => {
    beforeEach(() => {
      mockDalConnector.query.mockResolvedValue({
        data: null,
        statusCode: 400,
        errors: [{ message: 'Bad Request', statusCode: 400, extensions: { code: 'BAD REQUEST' } }]
      })
    })

    test('it returns no results', async () => {
      const result = await fetchCustomerPostcodeSearchService(postcode, page, email)

      expect(result).toEqual({ customers: [], totalResults: 0 })
      expect(mockMapCustomerSearch).not.toHaveBeenCalled()
    })
  })

  describe('when the DAL returns a different 400 error', () => {
    beforeEach(() => {
      mockDalConnector.query.mockResolvedValue({
        data: null,
        statusCode: 400,
        errors: [{ message: 'Validation failed', statusCode: 400, extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } }]
      })
    })

    test('it throws an error', async () => {
      await expect(fetchCustomerPostcodeSearchService(postcode, page, email)).rejects.toThrowError('Failed to search customers by postcode')
    })
  })

  describe('when the DAL returns another error', () => {
    beforeEach(() => {
      mockDalConnector.query.mockResolvedValue({
        data: null,
        statusCode: 500,
        errors: [{ message: 'Error connecting to DAL' }]
      })
    })

    test('it throws an error', async () => {
      await expect(fetchCustomerPostcodeSearchService(postcode, page, email)).rejects.toThrowError('Failed to search customers by postcode')
    })
  })
})

import { constants } from 'node:http2'
import { vi, beforeAll, beforeEach, afterAll, describe, test, expect } from 'vitest'
import '../../../../mocks/setup-server-mocks.js'
import { customerSearch } from '../../../../../src/dal/queries/customer-search.js'

const { HTTP_STATUS_OK, HTTP_STATUS_BAD_REQUEST, HTTP_STATUS_FOUND } = constants

const mockDalConnector = { query: vi.fn() }

vi.mock('../../../../../src/dal/connector.js', () => ({
  initDalConnector: vi.fn(),
  getDalConnector: vi.fn(() => mockDalConnector)
}))

const { createServer } = await import('../../../../../src/server.js')

// Matches the selection set in the customerSearch query: GraphQL returns every requested field, null when empty
const buildDalResponse = (names, totalElements, page = 1) => ({
  data: {
    customerSearch: {
      results: names.map((fullName, index) => ({
        crn: `${9876543210 + index}`,
        fullName,
        address: {
          buildingNumberRange: null,
          buildingName: null,
          flatName: null,
          street: null,
          city: 'LEEDS',
          county: null,
          postalCode: 'BD23 5QJ',
          country: null,
          dependentLocality: null,
          doubleDependentLocality: null,
          line1: 'Ivy Lodge Farm',
          line2: null,
          line3: null,
          line4: null,
          line5: null,
          uprn: null
        }
      })),
      pageInfo: {
        number: page,
        size: 10,
        totalPages: Math.ceil(totalElements / 10),
        totalElements
      }
    }
  },
  statusCode: HTTP_STATUS_OK,
  errors: null
})

describe('search customer postcode routes', () => {
  const credentials = { sessionId: 'session-id', email: 'test.user@defra.gov.uk' }
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterAll(async () => {
    if (server) {
      await server.stop()
    }
  })

  describe('GET /search-customer-postcode', () => {
    describe('when a postcode is searched', () => {
      beforeEach(() => {
        mockDalConnector.query.mockResolvedValue(buildDalResponse(['Alan Smith', 'Amy Roberts'], 12))
      })

      test('it shows the results, linked to each customer, with pagination', async () => {
        const response = await server.inject({
          url: '/search-customer-postcode?postcode=bd23%205qj',
          auth: { strategy: 'session', credentials }
        })

        expect(response.statusCode).toBe(HTTP_STATUS_OK)
        expect(response.payload).toMatch(/<title>\s*Search by customer postcode \| Farm and Land Service\s*<\/title>/)
        expect(response.payload).toContain('<meta name="description" content="Search for a customer by customer postcode.">')
        expect(response.payload).toContain('12 results for &quot;bd23 5qj&quot;')
        expect(response.payload).toContain('href="/customer/9876543210"')
        expect(response.payload).toContain('Amy Roberts')
        expect(response.payload).toContain('href="/search-customer-postcode?page=2&amp;postcode=bd23+5qj"')
        expect(mockDalConnector.query).toHaveBeenCalledWith(
          customerSearch,
          { searchString: 'bd23 5qj', searchType: 'CUSTOMER_POSTCODE', pagination: { page: 1, perPage: 10 } },
          'test.user@defra.gov.uk'
        )
      })
    })

    describe('when page 2 is requested', () => {
      beforeEach(() => {
        mockDalConnector.query.mockResolvedValue(buildDalResponse(['Zoe Young', 'Zachary Moss'], 12, 2))
      })

      test('it fetches page 2 and links back to page 1', async () => {
        const response = await server.inject({
          url: '/search-customer-postcode?postcode=bd23%205qj&page=2',
          auth: { strategy: 'session', credentials }
        })

        expect(response.statusCode).toBe(HTTP_STATUS_OK)
        expect(response.payload).toContain('Zoe Young')
        expect(response.payload).toContain('href="/search-customer-postcode?page=1&amp;postcode=bd23+5qj"')
        expect(mockDalConnector.query.mock.calls[0][1].pagination).toEqual({ page: 2, perPage: 10 })
      })
    })

    describe('when the page is 0', () => {
      beforeEach(() => {
        mockDalConnector.query.mockResolvedValue(buildDalResponse(['Alan Smith', 'Amy Roberts'], 12))
      })

      test('it shows page 1 of the results', async () => {
        const response = await server.inject({
          url: '/search-customer-postcode?postcode=bd23%205qj&page=0',
          auth: { strategy: 'session', credentials }
        })

        expect(response.statusCode).toBe(HTTP_STATUS_OK)
        expect(response.payload).toContain('Alan Smith')
        expect(mockDalConnector.query.mock.calls[0][1].pagination).toEqual({ page: 1, perPage: 10 })
      })
    })

    describe('when the page is not a number', () => {
      beforeEach(() => {
        mockDalConnector.query.mockResolvedValue(buildDalResponse(['Alan Smith', 'Amy Roberts'], 12))
      })

      test('it shows page 1 of the results', async () => {
        const response = await server.inject({
          url: '/search-customer-postcode?postcode=bd23%205qj&page=abc',
          auth: { strategy: 'session', credentials }
        })

        expect(response.statusCode).toBe(HTTP_STATUS_OK)
        expect(response.payload).toContain('Alan Smith')
        expect(mockDalConnector.query.mock.calls[0][1].pagination).toEqual({ page: 1, perPage: 10 })
      })
    })

    describe('when KITS rejects the postcode', () => {
      beforeEach(() => {
        mockDalConnector.query.mockResolvedValue({
          data: null,
          statusCode: HTTP_STATUS_BAD_REQUEST,
          errors: [{ message: 'Bad Request', statusCode: HTTP_STATUS_BAD_REQUEST, extensions: { code: 'BAD REQUEST' } }]
        })
      })

      test('it shows 0 results', async () => {
        const response = await server.inject({
          url: '/search-customer-postcode?postcode=WS15%201',
          auth: { strategy: 'session', credentials }
        })

        expect(response.statusCode).toBe(HTTP_STATUS_OK)
        expect(response.payload).toContain('0 results for &quot;WS15 1&quot;')
      })
    })
  })

  describe('POST /search-customer-postcode', () => {
    const postWithCrumb = async (postcode) => {
      const getResponse = await server.inject({
        url: '/search-customer-postcode',
        auth: { strategy: 'session', credentials }
      })
      const crumb = getResponse.payload.match(/name="crumb" value="([^"]+)"/)[1]

      return server.inject({
        method: 'POST',
        url: '/search-customer-postcode',
        payload: { crumb, postcode },
        headers: { cookie: `crumb=${crumb}` },
        auth: { strategy: 'session', credentials }
      })
    }

    describe('when the postcode is fewer than 5 characters', () => {
      test('it shows the error', async () => {
        const response = await postWithCrumb('TN26')

        expect(response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
        expect(response.payload).toContain('Postcode must be 5 characters or more')
        expect(response.payload).toMatch(/<title>\s*Error: Search by customer postcode \| Farm and Land Service\s*<\/title>/)
        expect(mockDalConnector.query).not.toHaveBeenCalled()
      })
    })

    describe('when a valid postcode is submitted', () => {
      test('it redirects to the first page of results', async () => {
        const response = await postWithCrumb(' CH7 9EW ')

        expect(response.statusCode).toBe(HTTP_STATUS_FOUND)
        expect(response.headers.location).toBe('/search-customer-postcode?postcode=CH7%209EW')
      })
    })
  })
})

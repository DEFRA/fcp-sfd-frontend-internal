import { constants } from 'node:http2'
import { vi, beforeAll, afterAll, describe, test, expect } from 'vitest'
import { SCOPE } from '../../../../../src/constants/scope/business-details.js'
import { SEARCH_SBI } from '../../../../../src/constants/search-links.js'
import '../../../../mocks/setup-server-mocks.js'

const {
  HTTP_STATUS_OK,
  HTTP_STATUS_FOUND,
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_FORBIDDEN
} = constants

vi.mock('../../../../../src/services/business/fetch-business-change-service.js', () => ({
  fetchBusinessChangeService: vi.fn()
}))

const { fetchBusinessChangeService } = await import('../../../../../src/services/business/fetch-business-change-service.js')
const { createServer } = await import('../../../../../src/server.js')

describe('business name change route', () => {
  const sbi = '106705779'
  const path = `/business/${sbi}/name-change`
  const auth = {
    strategy: 'session',
    credentials: {
      sessionId: 'session-id',
      scope: SCOPE
    }
  }
  let server

  beforeAll(async () => {
    vi.clearAllMocks()

    fetchBusinessChangeService.mockResolvedValue({
      sbi,
      businessName: 'Herberts Lawn Mowing',
      email: null
    })

    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    if (server) {
      await server.stop()
    }
  })

  // The crumb (CSRF) cookie is issued on a GET and must be echoed back on the POST.
  const getCrumb = async () => {
    const response = await server.inject({ url: path, auth })

    const setCookies = [].concat(response.headers['set-cookie'] ?? [])
    const crumbCookie = setCookies.find((cookie) => cookie.startsWith('crumb='))
    const crumbValue = crumbCookie.split(';')[0].split('=')[1]

    return { crumbValue, cookie: `crumb=${crumbValue}` }
  }

  describe('GET /business/{sbi}/name-change', () => {
    test('returns 200 and renders the business name change view when authenticated', async () => {
      const response = await server.inject({ url: path, auth })

      expect(response.statusCode).toBe(HTTP_STATUS_OK)
      expect(response.request.response.source.template).toBe('business/business-name-change')
    })
  })

  describe('POST /business/{sbi}/name-change', () => {
    test('is rejected with 403 when the CSRF crumb is missing', async () => {
      const response = await server.inject({
        method: 'POST',
        url: path,
        payload: { businessName: 'New Farm Ltd' },
        auth
      })

      expect(response.statusCode).toBe(HTTP_STATUS_FORBIDDEN)
    })

    describe('when the business name is valid', () => {
      test('redirects to the check page', async () => {
        const { crumbValue, cookie } = await getCrumb()

        const response = await server.inject({
          method: 'POST',
          url: path,
          headers: { cookie },
          auth,
          payload: { businessName: 'New Farm Ltd', crumb: crumbValue }
        })

        expect(response.statusCode).toBe(HTTP_STATUS_FOUND)
        expect(response.headers.location).toBe(`/business/${sbi}/name-check`)
      })
    })

    // Checks the page data and errors reach the view at the top level. If they were nested under another key,
    // the page would render without its title, the user's input or the inline error.
    describe('when the business name is empty', () => {
      test('renders the page again with a 400 status, the page title and the inline error', async () => {
        const { crumbValue, cookie } = await getCrumb()

        const response = await server.inject({
          method: 'POST',
          url: path,
          headers: { cookie },
          auth,
          payload: { businessName: '', crumb: crumbValue }
        })

        const { context } = response.request.response.source

        expect(response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
        expect(context.pageTitle).toBeDefined()
        expect(context.errors.businessName.text).toBe('Enter business name')
        expect(response.payload).toContain('Enter business name')
      })
    })

    // Payload validation now happens in the service, after the `pre` handlers. Before this change, Hapi checked
    // the payload first and its `failAction` rendered the page without `validateSbi` ever running.
    describe('when both the SBI and the business name are invalid', () => {
      test('the validateSbi guard runs first and redirects to the SBI search', async () => {
        const { crumbValue, cookie } = await getCrumb()

        const response = await server.inject({
          method: 'POST',
          url: '/business/not-an-sbi/name-change',
          headers: { cookie },
          auth,
          payload: { businessName: '', crumb: crumbValue }
        })

        expect(response.statusCode).toBe(HTTP_STATUS_FOUND)
        expect(response.headers.location).toBe(SEARCH_SBI)
      })
    })
  })
})

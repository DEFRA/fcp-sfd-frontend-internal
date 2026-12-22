import { constants } from 'node:http2'
import { vi, beforeAll, afterAll, describe, test, expect } from 'vitest'
import { SCOPE } from '../../../../../src/constants/scope/business-details.js'
import '../../../../mocks/setup-server-mocks.js'

const { HTTP_STATUS_OK, HTTP_STATUS_FOUND, HTTP_STATUS_FORBIDDEN } = constants

vi.mock('../../../../../src/services/business/fetch-business-change-service.js', () => ({
  fetchBusinessChangeService: vi.fn()
}))

vi.mock('../../../../../src/services/business/update-business-name-change-service.js', () => ({
  updateBusinessNameChangeService: vi.fn()
}))

const { fetchBusinessChangeService } = await import('../../../../../src/services/business/fetch-business-change-service.js')
const { updateBusinessNameChangeService } = await import('../../../../../src/services/business/update-business-name-change-service.js')
const { createServer } = await import('../../../../../src/server.js')

describe('business name check route', () => {
  const sbi = '106705779'
  const path = `/business/${sbi}/name-check`
  const auth = {
    strategy: 'session',
    credentials: {
      sessionId: 'session-id',
      email: 'test.user@defra.gov.uk',
      scope: SCOPE
    }
  }
  let server

  beforeAll(async () => {
    vi.clearAllMocks()

    fetchBusinessChangeService.mockResolvedValue({
      sbi,
      businessName: 'Herberts Lawn Mowing',
      changeBusinessName: 'New Farm Ltd'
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

  describe('GET /business/{sbi}/name-check', () => {
    test('returns 200 and renders the business name check view when authenticated', async () => {
      const response = await server.inject({
        url: path,
        auth
      })

      expect(response.statusCode).toBe(HTTP_STATUS_OK)
      expect(response.request.response.source.template).toBe('business/business-name-check')
    })
  })

  describe('POST /business/{sbi}/name-check', () => {
    test('is rejected with 403 when the CSRF crumb is missing', async () => {
      const response = await server.inject({
        method: 'POST',
        url: path,
        payload: {},
        auth
      })

      expect(response.statusCode).toBe(HTTP_STATUS_FORBIDDEN)
      expect(updateBusinessNameChangeService).not.toHaveBeenCalled()
    })

    // This is the step that saves the change to the DAL, so check the whole request path reaches the update
    // service and sends the user back to the business details page.
    describe('when the request has a valid crumb', () => {
      test('saves the name change and redirects to the business details page', async () => {
        const { crumbValue, cookie } = await getCrumb()

        const response = await server.inject({
          method: 'POST',
          url: path,
          headers: { cookie },
          auth,
          payload: { crumb: crumbValue }
        })

        expect(response.statusCode).toBe(HTTP_STATUS_FOUND)
        expect(response.headers.location).toBe(`/business/${sbi}/details`)
        expect(updateBusinessNameChangeService).toHaveBeenCalledWith(expect.any(Object), sbi, 'test.user@defra.gov.uk')
      })
    })
  })
})

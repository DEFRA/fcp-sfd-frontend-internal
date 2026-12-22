import { constants } from 'node:http2'
import { beforeAll, beforeEach, afterAll, describe, test, expect } from 'vitest'
import '../../../../mocks/setup-server-mocks.js'
// Importing this file fakes the DAL connector (see the comments inside it for why and how)
import { getCrumb, mockDalQuery, signedInAuth } from '../../../../mocks/setup-dal-connector-mock.js'
import { dalData } from '../../../../mocks/mock-business-details.js'

const { HTTP_STATUS_OK, HTTP_STATUS_FOUND, HTTP_STATUS_FORBIDDEN } = constants

// `createServer` is imported after the mocks above so the server is built with the fake DAL connector
const { createServer } = await import('../../../../../src/server.js')

describe('business name check route', () => {
  const sbi = dalData.business.sbi
  const path = `/business/${sbi}/name-check`
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    if (server) {
      await server.stop()
    }
  })

  beforeEach(() => {
    mockDalQuery.mockReset()
    mockDalQuery.mockResolvedValue({ data: dalData })
  })

  describe('GET /business/{sbi}/name-check', () => {
    describe('when the user is signed in', () => {
      describe('and the page is requested', () => {
        test('returns 200 and renders the business name check view', async () => {
          const response = await server.inject({ url: path, auth: signedInAuth })

          expect(response.statusCode).toBe(HTTP_STATUS_OK)
          expect(response.request.response.source.template).toBe('business/business-name-check')
        })
      })
    })
  })

  describe('POST /business/{sbi}/name-check', () => {
    describe('when the CSRF crumb is missing', () => {
      describe('and the user is signed in', () => {
        test('is rejected with 403', async () => {
          const response = await server.inject({
            method: 'POST',
            url: path,
            payload: {},
            auth: signedInAuth
          })

          expect(response.statusCode).toBe(HTTP_STATUS_FORBIDDEN)
        })
      })
    })

    // The user has not typed a new name in this test (the session is empty), so there is nothing to save.
    // The update service stops early, but the user must still be sent back to the details page.
    // The full "type a name, check it, save it" journey is in `business-name-journey-routes.test.js`.
    describe('when the request has a valid crumb', () => {
      describe('and there is no pending name change', () => {
        test('redirects to the business details page without writing to the DAL', async () => {
          const { crumbValue, cookie } = await getCrumb(server, path)
          mockDalQuery.mockClear()

          const response = await server.inject({
            method: 'POST',
            url: path,
            headers: { cookie },
            auth: signedInAuth,
            payload: { crumb: crumbValue }
          })

          expect(response.statusCode).toBe(HTTP_STATUS_FOUND)
          expect(response.headers.location).toBe(`/business/${sbi}/details`)

          // Only the read (a query) happened. A write (a mutation) would add a second call.
          expect(mockDalQuery).toHaveBeenCalledTimes(1)
        })
      })
    })
  })
})

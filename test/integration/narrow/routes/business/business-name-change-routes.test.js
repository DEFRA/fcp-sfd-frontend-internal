import { constants } from 'node:http2'
import { beforeAll, beforeEach, afterAll, describe, test, expect } from 'vitest'
import { SEARCH_SBI } from '../../../../../src/constants/search-links.js'
import '../../../../mocks/setup-server-mocks.js'
// Importing this file fakes the DAL connector (see the comments inside it for why and how)
import { getCrumb, mockDalQuery, signedInAuth } from '../../../../mocks/setup-dal-connector-mock.js'
import { dalData } from '../../../../mocks/mock-business-details.js'

const {
  HTTP_STATUS_OK,
  HTTP_STATUS_FOUND,
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_FORBIDDEN
} = constants

// `createServer` is imported after the mocks above so the server is built with the fake DAL connector
const { createServer } = await import('../../../../../src/server.js')

describe('business name change route', () => {
  // This SBI matches the fake DAL response (`dalData`), so the page can show the business it "found"
  const sbi = dalData.business.sbi
  const path = `/business/${sbi}/name-change`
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
    // Clear what earlier tests recorded, then make the fake DAL answer every call with the same business.
    // Our real fetch service, mapper and presenter then turn that raw response into page data.
    mockDalQuery.mockReset()
    mockDalQuery.mockResolvedValue({ data: dalData })
  })

  describe('GET /business/{sbi}/name-change', () => {
    describe('when the user is signed in', () => {
      describe('and the page is requested', () => {
        test('returns 200 and renders the business name change view', async () => {
          const response = await server.inject({ url: path, auth: signedInAuth })

          expect(response.statusCode).toBe(HTTP_STATUS_OK)
          expect(response.request.response.source.template).toBe('business/business-name-change')
        })
      })

      // Proves the whole chain works: DAL response -> engine mapper -> presenter -> template.
      // A mocked service could never catch a mismatch between those pieces.
      describe('and the DAL returns the business', () => {
        test('shows the business name from the DAL in the form', async () => {
          const response = await server.inject({ url: path, auth: signedInAuth })

          expect(response.payload).toContain('HENLEY, RE')
        })
      })

      describe('and the DAL is asked for the business', () => {
        test('sends the SBI and the signed-in caseworker email', async () => {
          await server.inject({ url: path, auth: signedInAuth })

          expect(mockDalQuery).toHaveBeenCalledWith(expect.any(String), { sbi }, 'test.user@defra.gov.uk')
        })
      })
    })
  })

  describe('POST /business/{sbi}/name-change', () => {
    describe('when the CSRF crumb is missing', () => {
      describe('and the user is signed in', () => {
        test('is rejected with 403', async () => {
          const response = await server.inject({
            method: 'POST',
            url: path,
            payload: { businessName: 'New Farm Ltd' },
            auth: signedInAuth
          })

          expect(response.statusCode).toBe(HTTP_STATUS_FORBIDDEN)
        })
      })
    })

    describe('when the business name is valid', () => {
      describe('and the request has a valid crumb', () => {
        test('redirects to the check page', async () => {
          const { crumbValue, cookie } = await getCrumb(server, path)

          const response = await server.inject({
            method: 'POST',
            url: path,
            headers: { cookie },
            auth: signedInAuth,
            payload: { businessName: 'New Farm Ltd', crumb: crumbValue }
          })

          expect(response.statusCode).toBe(HTTP_STATUS_FOUND)
          expect(response.headers.location).toBe(`/business/${sbi}/name-check`)
        })
      })
    })

    // Checks the page data and errors reach the view at the top level. If they were nested under another key,
    // the page would render without its title, the user's input or the inline error.
    describe('when the business name is empty', () => {
      describe('and the request has a valid crumb', () => {
        test('renders the page again with a 400 status, the page title and the inline error', async () => {
          const { crumbValue, cookie } = await getCrumb(server, path)

          const response = await server.inject({
            method: 'POST',
            url: path,
            headers: { cookie },
            auth: signedInAuth,
            payload: { businessName: '', crumb: crumbValue }
          })

          const { context } = response.request.response.source

          expect(response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
          expect(context.pageTitle).toBeDefined()
          expect(context.errors.businessName.text).toBe('Enter business name')
          expect(response.payload).toContain('Enter business name')
        })
      })
    })

    // Payload validation happens in the service, after the `pre` handlers. Before the controller refactor, Hapi
    // checked the payload first and its `failAction` rendered the page without `validateSbi` ever running.
    describe('when both the SBI and the business name are invalid', () => {
      describe('and the request has a valid crumb', () => {
        test('the validateSbi guard runs first and redirects to the SBI search', async () => {
          const { crumbValue, cookie } = await getCrumb(server, path)

          const response = await server.inject({
            method: 'POST',
            url: '/business/not-an-sbi/name-change',
            headers: { cookie },
            auth: signedInAuth,
            payload: { businessName: '', crumb: crumbValue }
          })

          expect(response.statusCode).toBe(HTTP_STATUS_FOUND)
          expect(response.headers.location).toBe(SEARCH_SBI)
        })
      })
    })
  })
})

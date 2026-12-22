import { constants } from 'node:http2'
import { beforeAll, beforeEach, afterAll, describe, test, expect } from 'vitest'
import '../../../../mocks/setup-server-mocks.js'
// Importing this file fakes the DAL connector (see the comments inside it for why and how)
import { addCookies, getCrumb, mockDalQuery, signedInAuth } from '../../../../mocks/setup-dal-connector-mock.js'
import { dalData } from '../../../../mocks/mock-business-details.js'

const { HTTP_STATUS_OK, HTTP_STATUS_FOUND } = constants

const { createServer } = await import('../../../../../src/server.js')

// A "journey" test follows one user through several pages in a row, like a real browser would.
// The pages hand data to each other through the session, so no single-page test can prove they fit together:
//
//   1. POST the change page   -> saves the typed name in the session
//   2. GET the check page     -> reads that name back from the session and shows it
//   3. POST the check page    -> sends the name to the DAL as a mutation
describe('business name journey', () => {
  const sbi = dalData.business.sbi
  const changePath = `/business/${sbi}/name-change`
  const checkPath = `/business/${sbi}/name-check`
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

  describe('POST /business/{sbi}/name-change → GET and POST /business/{sbi}/name-check', () => {
    describe('when the name has spaces around it', () => {
      // The checks on steps 1 and 2 make sure each page handed over to the next. The outcome under test is step 3.
      test('saves the trimmed name to the DAL', async () => {
        // `server.inject()` is not a browser, so we carry the cookies from one request to the next ourselves
        const { crumbValue, cookie: firstCookies } = await getCrumb(server, changePath)

        // Step 1: submit the change page
        const changeResponse = await server.inject({
          method: 'POST',
          url: changePath,
          headers: { cookie: firstCookies },
          auth: signedInAuth,
          payload: { businessName: '  New Farm Ltd  ', crumb: crumbValue }
        })

        expect(changeResponse.statusCode).toBe(HTTP_STATUS_FOUND)
        expect(changeResponse.headers.location).toBe(checkPath)

        // The first response is where the server creates the session cookie, so we must send it back from now on
        const cookie = addCookies(firstCookies, changeResponse)

        // Step 2: the check page shows the name, already trimmed
        const checkResponse = await server.inject({ url: checkPath, headers: { cookie }, auth: signedInAuth })

        expect(checkResponse.statusCode).toBe(HTTP_STATUS_OK)
        expect(checkResponse.payload).toContain('New Farm Ltd')
        expect(checkResponse.payload).not.toContain('  New Farm Ltd  ')

        // Step 3: confirm. `mockClear` forgets the DAL reads so far, so we can look only at what confirming does
        mockDalQuery.mockClear()

        const confirmResponse = await server.inject({
          method: 'POST',
          url: checkPath,
          headers: { cookie },
          auth: signedInAuth,
          payload: { crumb: crumbValue }
        })

        expect(confirmResponse.statusCode).toBe(HTTP_STATUS_FOUND)
        expect(confirmResponse.headers.location).toBe(`/business/${sbi}/details`)

        // The DAL write. The name must be the trimmed one, and the caseworker's email must be sent
        // so the DAL knows who made the change.
        expect(mockDalQuery).toHaveBeenCalledWith(
          expect.stringContaining('mutation'),
          { input: { name: 'New Farm Ltd', sbi } },
          'test.user@defra.gov.uk'
        )
      })
    })
  })
})

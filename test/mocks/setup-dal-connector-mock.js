/**
 * Shared helpers for narrow integration tests that need to fake the DAL, and nothing else of ours.
 *
 * WHY THIS FILE EXISTS
 * A narrow integration test starts our real Hapi server and sends it requests with `server.inject()`.
 * We only fake things that live OUTSIDE our service, because we cannot control them in a test:
 * the DAL (a separate service), Entra sign-in and Redis.
 *
 * Our own code should run for real. In the past these tests faked `fetchBusinessChangeService`, which is OUR
 * code. That meant its logic, the engine mapper that turns the DAL response into page data, the presenter and
 * the saving of the name were never exercised together. Now we fake only the DAL connector, which is the
 * single door every service uses to talk to the DAL, so everything on our side of that door runs for real.
 *
 *   request -> route -> controller -> services -> mappers -> [ DAL connector ]  <- the only thing faked
 *                                       |  presenters, views, session all run for real
 *
 * HOW TO USE IT
 * 1. Import this file at the top of your test (like `setup-server-mocks.js`). This is what applies the mock.
 * 2. In a `beforeEach`, set what the DAL should answer with. By default it returns `dalData`.
 * 3. After a request, check `mockDalQuery` to see what our code asked the DAL to do.
 *
 * `vi.mock` calls inside an imported file work because Vitest applies them before the modules that need
 * them are loaded. That is also how `setup-server-mocks.js` fakes Redis and OIDC.
 *
 * @module setupDalConnectorMock
 */

import { vi } from 'vitest'

import { SCOPE } from '../../src/constants/scope/business-details.js'

// The fake `query()` function. Every DAL read (a query) and every DAL write (a mutation) goes through it.
// `vi.hoisted` is needed because `vi.mock` below is moved to the top of the file by Vitest, so anything it
// uses must also be created before the imports run.
const { mockDalQuery } = vi.hoisted(() => ({ mockDalQuery: vi.fn() }))

// Replaces the real connector (which makes HTTP calls to the DAL) with a fake one.
// - `initDalConnector` is called once when the server starts, so it must exist but has nothing to do.
// - `getDalConnector` is what services call to get the connector, so we hand them our fake `query`.
vi.mock('../../src/dal/connector.js', () => ({
  initDalConnector: vi.fn(),
  getDalConnector: () => ({ query: mockDalQuery })
}))

// Signed-in caseworker used by the tests. `strategy: 'session'` tells Hapi to skip the real sign-in and trust
// these credentials. The email matters: our code passes it to the DAL, so tests can check it arrives there.
const signedInAuth = {
  strategy: 'session',
  credentials: {
    sessionId: 'session-id',
    email: 'test.user@defra.gov.uk',
    scope: SCOPE
  }
}

/**
 * Joins the cookies a response asks the browser to store into one `cookie` header value.
 *
 * The server uses cookies for two things we need to copy by hand, because `server.inject()` is not a browser:
 * - the `crumb` cookie, used to block forged form posts (CSRF). It must be sent back on every POST
 * - the session cookie, which lets the server find what we saved earlier (for example a name typed on the
 *   change page when we reach the check page)
 *
 * @param {string} existingCookies - The cookie header built so far, or an empty string
 * @param {object} response - A response from `server.inject()`
 *
 * @returns {string} A cookie header with the new cookies added, replacing any with the same name
 */
const addCookies = (existingCookies, response) => {
  const cookies = new Map(
    existingCookies
      .split('; ')
      .filter(Boolean)
      .map((cookie) => [cookie.split('=')[0], cookie])
  )

  // A response can set many cookies. Each looks like `name=value; Path=/; HttpOnly`, and we only want `name=value`
  for (const setCookie of [].concat(response.headers['set-cookie'] ?? [])) {
    const nameAndValue = setCookie.split(';')[0]

    cookies.set(nameAndValue.split('=')[0], nameAndValue)
  }

  return [...cookies.values()].join('; ')
}

/**
 * Makes a GET request to get a CSRF `crumb` cookie, ready to be used on a POST.
 *
 * @param {object} server - The running Hapi server
 * @param {string} url - A GET page on the server that sets the crumb cookie
 * @param {object} auth - The signed-in user to send the request as
 *
 * @returns {Promise<{ crumbValue: string, cookie: string }>} `crumbValue` goes in the POST payload as `crumb`.
 * `cookie` goes in the POST `cookie` header. It also holds the session cookie if one was set.
 */
const getCrumb = async (server, url, auth = signedInAuth) => {
  const response = await server.inject({ url, auth })
  const cookie = addCookies('', response)
  const crumbValue = cookie.split('; ').find((item) => item.startsWith('crumb=')).split('=')[1]

  return { crumbValue, cookie }
}

export { addCookies, getCrumb, mockDalQuery, signedInAuth }

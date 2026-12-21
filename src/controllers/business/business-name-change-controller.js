/**
 * Handles requests for the `/business/{sbi}/name-change` page
 *
 * How the layers split the work:
 * - Route: the method, path and guards (`pre` handlers). It has no logic, so the list of endpoints is easy to read
 * - Controller (this file): reads what it needs from the request, calls one service, then chooses the response:
 *   render the view (with the right status code) or redirect. It is the only layer that uses Hapi's `h` toolkit
 * - Service: does the work for the page (fetching, validating, saving to the session, building page data with
 *   a presenter) using plain inputs and outputs, so it can be unit tested without Hapi
 *
 * The functions are called `view` and `submit` (not `get`/`post` or `viewBusinessNameChange`) because the
 * controller name already says which page they belong to, and they describe what the user is doing.
 *
 * @module businessNameChangeController
 */

import { constants } from '@defra/fcp-sfd-frontend-engine'
import { viewBusinessNameChangeService } from '../../services/business/view-business-name-change-service.js'
import { submitBusinessNameChangeService } from '../../services/business/submit-business-name-change-service.js'

const submit = async (request, h) => {
  const { params, yar, auth, payload } = request
  const { sbi } = params
  const email = auth.credentials?.email

  const pageData = await submitBusinessNameChangeService(yar, sbi, email, payload)

  // This is a normal handler, not a `failAction`, so `takeover()` is not needed to end the request
  if (pageData.errors) {
    return h.view('business/business-name-change', pageData).code(constants.statusCodes.BAD_REQUEST)
  }

  return h.redirect(`/business/${sbi}/name-check`)
}

const view = async (request, h) => {
  const { params, yar, auth } = request
  const { sbi } = params
  const email = auth.credentials?.email

  const pageData = await viewBusinessNameChangeService(yar, sbi, email)

  return h.view('business/business-name-change', pageData)
}

export const businessNameChangeController = {
  submit,
  view
}

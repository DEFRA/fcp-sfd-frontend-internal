/**
 * Handles requests for the `/business/{sbi}/name-check` page
 *
 * See `business-name-change-controller.js` for how the work is split between routes, controllers and services.
 *
 * @module businessNameCheckController
 */

import { viewBusinessNameCheckService } from '../../services/business/view-business-name-check-service.js'
import { updateBusinessNameChangeService } from '../../services/business/update-business-name-change-service.js'

const view = async (request, h) => {
  const { params, yar, auth } = request
  const { sbi } = params
  const email = auth.credentials?.email

  const pageData = await viewBusinessNameCheckService(yar, sbi, email)

  return h.view('business/business-name-check', pageData)
}

// A check page's submit calls an `update-…` service rather than a `submit-…` one. The verb says what happens to
// the data: `update-…` writes the change held in the session to the DAL, clears the session and shows the
// success banner. See `controllers.instructions.md`.
const submit = async (request, h) => {
  const { params, yar, auth } = request
  const { sbi } = params
  const email = auth.credentials?.email

  await updateBusinessNameChangeService(yar, sbi, email)

  return h.redirect(`/business/${sbi}/details`)
}

export const businessNameCheckController = {
  view,
  submit
}

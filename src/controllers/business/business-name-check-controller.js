/**
 * Handles requests for the `/business/{sbi}/name-check` page
 *
 * See `business-name-change-controller.js` for how the work is split between routes, controllers and services.
 *
 * @module businessNameCheckController
 */

import { viewBusinessNameCheckService } from '../../services/business/view-business-name-check-service.js'
import { updateBusinessNameChangeService } from '../../services/business/update-business-name-change-service.js'

// The existing update service already does everything this page's submit needs (it saves the name held in
// the session to the DAL), so we call it directly instead of wrapping it in a `submit` service.
const submit = async (request, h) => {
  const { params, yar, auth } = request
  const { sbi } = params
  const email = auth.credentials?.email

  await updateBusinessNameChangeService(yar, sbi, email)

  return h.redirect(`/business/${sbi}/details`)
}

const view = async (request, h) => {
  const { params, yar, auth } = request
  const { sbi } = params
  const email = auth.credentials?.email

  const pageData = await viewBusinessNameCheckService(yar, sbi, email)

  return h.view('business/business-name-check', pageData)
}

export const businessNameCheckController = {
  submit,
  view
}

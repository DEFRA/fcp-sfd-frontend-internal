/**
 * Handles requests for the `/business/{sbi}/name-check` page
 *
 * See `business-name-change-controller.js` for how the work is split between routes, controllers and services.
 *
 * @module businessNameCheckController
 */

import { viewBusinessNameCheckService } from '../../services/business/view-business-name-check-service.js'
import { submitBusinessNameCheckService } from '../../services/business/submit-business-name-check-service.js'

const view = async (request, h) => {
  const { params, yar, auth } = request
  const { sbi } = params
  const email = auth.credentials?.email

  const pageData = await viewBusinessNameCheckService(yar, sbi, email)

  return h.view('business/business-name-check', pageData)
}

const submit = async (request, h) => {
  const { params, yar, auth } = request
  const { sbi } = params
  const email = auth.credentials?.email

  await submitBusinessNameCheckService(yar, sbi, email)

  return h.redirect(`/business/${sbi}/details`)
}

export const businessNameCheckController = {
  view,
  submit
}

/**
 * Handles the form submitted from the `/business/{sbi}/name-change` page
 *
 * When the name is valid, it is saved to the session so the check page can show it before it is sent to the
 * DAL. When it is not valid, the service returns the page data and errors, so the controller can render the
 * page again.
 *
 * The result is a flat object (`{ ...pageData, errors }`) so the controller can pass it straight to
 * `h.view()`. The views read `pageTitle`, `errors.businessName` and so on from the top level, so the page
 * data must not be nested under another key.
 *
 * @module submitBusinessNameChangeService
 */

import { schemas } from '@defra/fcp-sfd-frontend-engine'
import { fetchBusinessChangeService } from './fetch-business-change-service.js'
import { businessNameChangePresenter } from '../../presenters/business/business-name-change-presenter.js'
import { setSessionData } from '../../utils/session/set-session-data.js'
import { validatePayload } from '../../utils/validate-payload.js'

/**
 * @param {object} yar - The session the valid name is saved to
 * @param {string} sbi - The SBI of the business being changed, already checked by the `validateSbi` pre-handler
 * @param {string} email - The signed-in caseworker's email, sent to the DAL to identify who is acting
 * @param {object} payload - The submitted form, in the form `{ businessName }`
 *
 * @returns {Promise<object>} An empty object when the name is valid. Otherwise the page data with an `errors` property
 */
export const submitBusinessNameChangeService = async (yar, sbi, email, payload) => {
  const { value, errors } = validatePayload(schemas.business.details.name, payload)

  if (!errors) {
    // Save the cleaned value, not the raw payload, so spaces around the name are not saved to the DAL
    setSessionData(yar, 'businessDetailsUpdate', 'changeBusinessName', value.businessName)

    return {}
  }

  const businessDetails = await fetchBusinessChangeService(yar, sbi, email, 'changeBusinessName')

  // Use the raw payload here so the user sees exactly what they typed next to the error
  const pageData = businessNameChangePresenter(businessDetails, payload.businessName)

  return { ...pageData, errors }
}

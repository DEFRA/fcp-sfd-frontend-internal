/**
 * Gets the page data for the `/business/{sbi}/name-change` page
 *
 * Each page has a `view` service that returns ready-to-render page data. Its controller then only has
 * to pass it to `h.view()` and never needs to know about the DAL, the session or presenters.
 *
 * @module viewBusinessNameChangeService
 */

import { fetchBusinessChangeService } from './fetch-business-change-service.js'
import { businessNameChangePresenter } from '../../presenters/business/business-name-change-presenter.js'

/**
 * @param {object} yar - The session, which may already hold a name the user entered but has not saved
 * @param {string} sbi - The SBI of the business being changed, already checked by the `validateSbi` pre-handler
 * @param {string} email - The signed-in caseworker's email, sent to the DAL to identify who is acting
 *
 * @returns {Promise<object>} The page data for the view
 */
export const viewBusinessNameChangeService = async (yar, sbi, email) => {
  const businessDetails = await fetchBusinessChangeService(yar, sbi, email, 'changeBusinessName')
  const pageData = businessNameChangePresenter(businessDetails)

  return pageData
}

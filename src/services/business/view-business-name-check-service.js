/**
 * Gets the page data for the `/business/{sbi}/name-check` page, showing the new name the user entered
 *
 * @module viewBusinessNameCheckService
 */

import { fetchBusinessChangeService } from './fetch-business-change-service.js'
import { businessNameCheckPresenter } from '../../presenters/business/business-name-check-presenter.js'

/**
 * @param {object} yar - The session holding the new name the user entered on the change page
 * @param {string} sbi - The SBI of the business being changed, already checked by the `validateSbi` pre-handler
 * @param {string} email - The signed-in caseworker's email, sent to the DAL to identify who is acting
 *
 * @returns {Promise<object>} The page data for the view
 */
export const viewBusinessNameCheckService = async (yar, sbi, email) => {
  const businessNameChange = await fetchBusinessChangeService(yar, sbi, email, 'changeBusinessName')
  const pageData = businessNameCheckPresenter(businessNameChange)

  return pageData
}

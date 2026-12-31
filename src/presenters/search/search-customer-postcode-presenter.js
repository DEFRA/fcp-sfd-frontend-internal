/**
 * Formats data ready for presenting in the `/search-customer-postcode` page
 *
 * @module searchCustomerPostcodePresenter
 */

import { formatAddressLines } from '../base-presenter.js'
import { paginationPresenter } from '../pagination-presenter.js'
import { SEARCH_CUSTOMER_POSTCODE } from '../../constants/search-links.js'
import { CUSTOMER_SEARCH_PAGE_SIZE } from '../../constants/pagination.js'

/**
 * @param {{ customers: object[], totalResults: number }} data - The customers found by the search
 * @param {string} postcode - The postcode the user searched for
 * @param {number} page - The page of results being shown
 *
 * @returns {object} The page data for the view
 */
const searchCustomerPostcodePresenter = (data, postcode, page) => {
  const customers = data?.customers ?? []
  const totalResults = data?.totalResults ?? 0

  return {
    postcode,
    clearSearchLink: SEARCH_CUSTOMER_POSTCODE,
    showClear: true,
    showResults: true,
    resultText: formatResultText(totalResults, postcode),
    customers: customers.map(formatCustomer),
    pagination: paginationPresenter(
      totalResults,
      page,
      SEARCH_CUSTOMER_POSTCODE,
      customers.length,
      'results',
      CUSTOMER_SEARCH_PAGE_SIZE,
      { postcode }
    )
  }
}

const formatResultText = (totalResults, postcode) => {
  const label = totalResults === 1 ? 'result' : 'results'

  return `${totalResults} ${label} for "${postcode}"`
}

const formatCustomer = (customer) => {
  const { addressLines, postcode } = formatAddressLines(customer.address)

  return {
    customerName: customer.customerName || '',
    crn: customer.crn,
    link: `/customer/${customer.crn}`,
    address: addressLines,
    postcode
  }
}

export {
  searchCustomerPostcodePresenter
}

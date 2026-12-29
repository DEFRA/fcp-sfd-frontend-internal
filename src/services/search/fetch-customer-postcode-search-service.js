/**
 * Searches for customers by postcode by querying the DAL, mapping the response and returning the mapped payload
 *
 * @module fetchCustomerPostcodeSearchService
 */

import { customerSearch } from '../../dal/queries/customer-search.js'
import { getDalConnector } from '../../dal/connector.js'
import { mapCustomerSearch } from '../../mappers/customer-search-mapper.js'
import { CUSTOMER_SEARCH_PAGE_SIZE } from '../../constants/pagination.js'

// KITS rejects some search strings, for example partial postcodes, with a "Bad Request" rather than returning no
// results. Other 400s (such as GraphQL validation errors) use a different code, so they still throw.
const KITS_BAD_REQUEST_CODE = 'BAD REQUEST'

/**
 * @param {string} postcode - The postcode the user searched for
 * @param {number} page - The page of results to fetch
 * @param {string} email - The internal user's email address (sent to the DAL in the request headers)
 *
 * @returns {Promise<{ customers: object[], totalResults: number }>} The customers on the page and the total found
 *
 * @throws {Error} If the DAL returns an error other than KITS rejecting the search
 */
const fetchCustomerPostcodeSearchService = async (postcode, page, email) => {
  const dalConnector = getDalConnector()
  const dalResponse = await dalConnector.query(customerSearch, {
    searchString: postcode,
    searchType: 'CUSTOMER_POSTCODE',
    pagination: { page, perPage: CUSTOMER_SEARCH_PAGE_SIZE }
  }, email)

  if (dalResponse.data) {
    return mapCustomerSearch(dalResponse.data)
  }

  if (dalResponse?.errors?.[0]?.extensions?.code === KITS_BAD_REQUEST_CODE) {
    return { customers: [], totalResults: 0 }
  }

  throw new Error('Failed to search customers by postcode')
}

export {
  fetchCustomerPostcodeSearchService
}

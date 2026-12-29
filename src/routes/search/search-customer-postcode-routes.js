import { utils, constants } from '@defra/fcp-sfd-frontend-engine'

import { SEARCH_CUSTOMER_POSTCODE, SEARCH_CUSTOMER_POSTCODE_VIEW } from '../../constants/search-links.js'
import {
  customerPostcodeSearchPayloadSchema,
  customerPostcodeSearchQuerySchema
} from '../../schemas/search/customer-postcode-search-schema.js'
import { fetchCustomerPostcodeSearchService } from '../../services/search/fetch-customer-postcode-search-service.js'
import { searchCustomerPostcodePresenter } from '../../presenters/search/search-customer-postcode-presenter.js'
import { CUSTOMER_SEARCH_PAGE_SIZE } from '../../constants/pagination.js'

const getSearchCustomerPostcode = {
  method: 'GET',
  path: SEARCH_CUSTOMER_POSTCODE,
  options: {
    validate: {
      query: customerPostcodeSearchQuerySchema,
      failAction: (_request, h) => h.view(SEARCH_CUSTOMER_POSTCODE_VIEW).code(constants.statusCodes.BAD_REQUEST).takeover()
    }
  },
  handler: async (request, h) => {
    const { query, auth } = request

    // Route validation has already trimmed the postcode and defaulted the page to 1
    const { postcode, page } = query

    if (!postcode) {
      return h.view(SEARCH_CUSTOMER_POSTCODE_VIEW)
    }

    const email = auth.credentials?.email
    const searchResults = await fetchCustomerPostcodeSearchService(postcode, page, email)

    // A page past the end (for example from an edited URL) goes to the last page, as the overview pages do
    const lastPage = Math.ceil(searchResults.totalResults / CUSTOMER_SEARCH_PAGE_SIZE)

    if (page > lastPage && lastPage > 0) {
      return h.redirect(`${SEARCH_CUSTOMER_POSTCODE}?postcode=${encodeURIComponent(postcode)}&page=${lastPage}`)
    }

    const pageData = searchCustomerPostcodePresenter(searchResults, postcode, page)

    return h.view(SEARCH_CUSTOMER_POSTCODE_VIEW, pageData)
  }
}

const postSearchCustomerPostcode = {
  method: 'POST',
  path: SEARCH_CUSTOMER_POSTCODE,
  options: {
    validate: {
      payload: customerPostcodeSearchPayloadSchema,
      failAction: (request, h, err) => {
        const { payload } = request
        const errors = utils.formatValidationErrors(err.details || [])
        const pageData = { ...payload, errors, showClear: true, clearSearchLink: SEARCH_CUSTOMER_POSTCODE }

        return h.view(SEARCH_CUSTOMER_POSTCODE_VIEW, pageData).code(constants.statusCodes.BAD_REQUEST).takeover()
      }
    }
  },
  handler: async (request, h) => {
    const { payload } = request
    const { postcode } = payload

    // An empty search clears the results
    if (!postcode) {
      return h.redirect(SEARCH_CUSTOMER_POSTCODE)
    }

    // A new search always starts on the first page of results
    return h.redirect(`${SEARCH_CUSTOMER_POSTCODE}?postcode=${encodeURIComponent(postcode)}`)
  }
}

export const searchCustomerPostcodeRoutes = [
  getSearchCustomerPostcode,
  postSearchCustomerPostcode
]

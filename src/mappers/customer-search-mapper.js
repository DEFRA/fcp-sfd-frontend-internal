/**
 * Maps the raw customer search data from the DAL to a more usable format
 *
 * @module customerSearchMapper
 */

import { mappers } from '@defra/fcp-sfd-frontend-engine'

/**
 * @param {object} value - The data from the DAL
 *
 * @returns {{ customers: object[], totalResults: number }} The customers on this page and the total across all pages
 */
export const mapCustomerSearch = (value) => {
  const results = value?.customerSearch?.results ?? []

  return {
    customers: results.map((result) => ({
      crn: result.crn,
      customerName: result.fullName,
      address: mappers.address(result.address ?? {})
    })),
    totalResults: value?.customerSearch?.pageInfo?.totalElements ?? 0
  }
}

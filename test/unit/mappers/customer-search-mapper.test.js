// Test framework dependencies
import { describe, test, expect, beforeEach } from 'vitest'

// Thing under test
import { mapCustomerSearch } from '../../../src/mappers/customer-search-mapper.js'

describe('customerSearchMapper', () => {
  let dalData

  beforeEach(() => {
    dalData = {
      customerSearch: {
        results: [
          {
            crn: '9876543211',
            fullName: 'Alan Smith',
            address: {
              line1: 'Ivy Lodge Farm',
              line2: 'Lesser Lane',
              city: 'LEEDS',
              postalCode: 'BD23 5QJ',
              country: 'United Kingdom'
            }
          }
        ],
        pageInfo: { number: 0, size: 10, totalPages: 3, totalElements: 21 }
      }
    }
  })

  describe('when the DAL returns results', () => {
    test('it maps each customer with their name, CRN and address', () => {
      const result = mapCustomerSearch(dalData)

      expect(result.customers).toEqual([
        {
          crn: '9876543211',
          customerName: 'Alan Smith',
          address: expect.objectContaining({
            manual: expect.objectContaining({ line1: 'Ivy Lodge Farm', line2: 'Lesser Lane' }),
            city: 'LEEDS',
            postcode: 'BD23 5QJ',
            country: 'United Kingdom'
          })
        }
      ])
    })

    test('it returns the total number of results across all pages', () => {
      const result = mapCustomerSearch(dalData)

      expect(result.totalResults).toEqual(21)
    })
  })

  describe('when the DAL returns no results', () => {
    beforeEach(() => {
      dalData.customerSearch.results = []
      dalData.customerSearch.pageInfo.totalElements = 0
    })

    test('it returns no customers and a total of 0', () => {
      const result = mapCustomerSearch(dalData)

      expect(result).toEqual({ customers: [], totalResults: 0 })
    })
  })
})

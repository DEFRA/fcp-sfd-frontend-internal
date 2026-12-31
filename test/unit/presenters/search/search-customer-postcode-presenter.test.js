// Test framework dependencies
import { describe, test, expect, beforeEach } from 'vitest'

// Thing under test
import { searchCustomerPostcodePresenter } from '../../../../src/presenters/search/search-customer-postcode-presenter.js'

const buildCustomer = (crn, customerName) => ({
  crn,
  customerName,
  address: {
    lookup: {},
    manual: { line1: 'Ivy Lodge Farm', line2: 'Lesser Lane' },
    city: 'LEEDS',
    postcode: 'BD23 5QJ',
    country: 'United Kingdom'
  }
})

describe('searchCustomerPostcodePresenter', () => {
  const postcode = 'bd23 5qj'
  let data

  describe('when there are no results', () => {
    beforeEach(() => {
      data = { customers: [], totalResults: 0 }
    })

    test('it shows "0 results" for the postcode', () => {
      const result = searchCustomerPostcodePresenter(data, postcode, 1)

      expect(result).toMatchObject({
        postcode,
        resultText: '0 results for "bd23 5qj"',
        customers: [],
        showResults: true,
        showClear: true,
        clearSearchLink: '/search-customer-postcode'
      })
    })

    test('it does not return a pagination component', () => {
      const result = searchCustomerPostcodePresenter(data, postcode, 1)

      expect(result.pagination.component).toBeUndefined()
    })
  })

  describe('when there is 1 result', () => {
    beforeEach(() => {
      data = { customers: [buildCustomer('9876543211', 'Alan Smith')], totalResults: 1 }
    })

    test('it shows "1 result" for the postcode', () => {
      const result = searchCustomerPostcodePresenter(data, postcode, 1)

      expect(result.resultText).toEqual('1 result for "bd23 5qj"')
    })

    test('it formats the customer with a link to their overview', () => {
      const result = searchCustomerPostcodePresenter(data, postcode, 1)

      expect(result.customers).toEqual([
        {
          customerName: 'Alan Smith',
          crn: '9876543211',
          link: '/customer/9876543211',
          address: 'Ivy Lodge Farm, Lesser Lane, LEEDS, United Kingdom',
          postcode: 'BD23 5QJ'
        }
      ])
    })
  })

  describe('when there is more than one page of results', () => {
    beforeEach(() => {
      const customers = []
      for (let i = 0; i < 10; i++) {
        customers.push(buildCustomer(`${9876543220 + i}`, `Customer ${i}`))
      }

      data = { customers, totalResults: 21 }
    })

    test('it shows the total number of results, not the number on the page', () => {
      const result = searchCustomerPostcodePresenter(data, postcode, 2)

      expect(result.resultText).toEqual('21 results for "bd23 5qj"')
    })

    test('it returns pagination of 10 per page that keeps the postcode in the links', () => {
      const result = searchCustomerPostcodePresenter(data, postcode, 2)

      expect(result.pagination).toMatchObject({
        currentPageNumber: 2,
        numberOfPages: 3,
        component: {
          previous: { href: '/search-customer-postcode?page=1&postcode=bd23+5qj' },
          next: { href: '/search-customer-postcode?page=3&postcode=bd23+5qj' }
        }
      })
    })
  })
})

export const customerSearch = `
  query CustomerSearch($searchString: String!, $searchType: CustomerSearchFieldType!, $pagination: Pagination) {
  customerSearch(searchString: $searchString, searchType: $searchType, pagination: $pagination) {
    results {
      crn
      fullName
      address {
        buildingNumberRange
        buildingName
        flatName
        street
        city
        county
        postalCode
        country
        dependentLocality
        doubleDependentLocality
        line1
        line2
        line3
        line4
        line5
        uprn
      }
    }
    pageInfo {
      number
      size
      totalPages
      totalElements
    }
  }
}
`

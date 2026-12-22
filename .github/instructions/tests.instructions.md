---
applyTo: "test/**/*.test.js"
---

# Test instructions

## One case per describe

- Never use `test.each`, `it.each`, `describe.each` or any other table-driven syntax.
- Write each case out as its own nested `describe()` block containing its own `test()`. Favour verbosity and readability over brevity.
- Name each case's `describe()` after the case, for example `and the legal status is "Private limited company"`.

Don't:

```js
describe('when the legal status requires a company registration number', () => {
  test.each([
    ['Community interest company', '102102'],
    ['Private limited company', '102109']
  ])('shows the company registration number for %s', (_, legalStatusCode) => {
    data.legalStatusCode = Number(legalStatusCode)

    const result = businessDetailsPresenter(data)

    expect(result.legalStatusRegistrationNumber.value).toEqual('12345678')
  })
})
```

Do:

```js
describe('when the legal status requires a company registration number', () => {
  describe('and the legal status is "Community interest company"', () => {
    test('shows the company registration number', () => {
      data.legalStatusCode = 102102

      const result = businessDetailsPresenter(data)

      expect(result.legalStatusRegistrationNumber.value).toEqual('12345678')
    })
  })

  describe('and the legal status is "Private limited company"', () => {
    test('shows the company registration number', () => {
      data.legalStatusCode = 102109

      const result = businessDetailsPresenter(data)

      expect(result.legalStatusRegistrationNumber.value).toEqual('12345678')
    })
  })
})
```

## Naming and nesting

- The top-level `describe()` names the thing under test, for example `business name change routes` or `submitBusinessNameChangeService`.
- In route tests, the next level is the method and path, for example `GET /business/{sbi}/name-change`. In controller tests, it's the function, for example `view` or `submit`.
- Only add a `when…` or `and…` `describe()` for a real condition that changes the outcome, for example `when the business name is empty`. Put tests for the normal case straight under the route or function. Don't add a `describe()` that restates the action or the test, such as `when the page is requested` or `and the payload is passed on`.
- A condition can hold more than one `test()` when it has more than one outcome.
- Name each `test()` after one outcome, in the present tense, for example `redirects to the check page`. Don't start with `should` or `it`, and don't chain outcomes with `then`: split them into separate tests.

Don't:

```js
describe('submit', () => {
  describe('when the form is submitted', () => {
    describe('and the payload is passed on', () => {
      test('passes the submitted payload to the service', async () => { ... })
    })
  })

  describe('when the service returns no errors', () => {
    describe('and the name is valid', () => {
      test('should save the name and then redirect to the check page', async () => { ... })
    })
  })
})
```

Do:

```js
describe('submit', () => {
  test('passes the submitted payload to the service', async () => { ... })

  describe('when the service returns no errors', () => {
    test('saves the name', async () => { ... })

    test('redirects to the check page', async () => { ... })
  })
})
```

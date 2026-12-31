import { businessNameChangeController } from '../../controllers/business/business-name-change-controller.js'
import { validateSbi } from '../pre-handlers.js'

const getBusinessNameChange = {
  method: 'GET',
  path: '/business/{sbi}/name-change',
  options: {
    pre: [validateSbi]
  },
  handler: businessNameChangeController.view
}

// There is no `validate` option on purpose. Hapi checks the payload before running the `pre` handlers, so a
// failed check would skip `validateSbi`. `submitBusinessNameChangeService` checks the payload instead, against
// `schemas.business.details.name`.
const postBusinessNameChange = {
  method: 'POST',
  path: '/business/{sbi}/name-change',
  options: {
    pre: [validateSbi]
  },
  handler: businessNameChangeController.submit
}

export const businessNameChangeRoutes = [
  getBusinessNameChange,
  postBusinessNameChange
]

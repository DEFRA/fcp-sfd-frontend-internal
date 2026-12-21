import { businessNameCheckController } from '../../controllers/business/business-name-check-controller.js'
import { validateSbi } from '../pre-handlers.js'

const getBusinessNameCheck = {
  method: 'GET',
  path: '/business/{sbi}/name-check',
  options: {
    pre: [validateSbi]
  },
  handler: businessNameCheckController.view
}

const postBusinessNameCheck = {
  method: 'POST',
  path: '/business/{sbi}/name-check',
  options: {
    pre: [validateSbi]
  },
  handler: businessNameCheckController.submit
}

export const businessNameCheckRoutes = [
  getBusinessNameCheck,
  postBusinessNameCheck
]

import express from 'express'
import { signup, signin } from '../controllers/user.controllers.js'
import { validateBody } from '../middleware/validate.js'
import {
  signinRequestSchema,
  signupRequestSchema
} from '../lib/schemas.js'

const router = express.Router()

router.post('/signup', validateBody(signupRequestSchema), signup)
router.post('/signin', validateBody(signinRequestSchema), signin)

export default router

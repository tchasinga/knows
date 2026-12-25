import express from 'express'
import {
  createBook,
  getAllBooks,
  getBookById,
  deleteBook,
  getBookforUser
} from '../controllers/book.controllers.js'
import protect from '../middleware/protectrouter.js'
import { validateBody, validateQuery } from '../middleware/validate.js'
import {
  bookListQuerySchema,
  createBookRequestSchema
} from '../../shared/index.js'

const router = express.Router()

router.post('/', protect, validateBody(createBookRequestSchema), createBook)
router.get('/all', protect, validateQuery(bookListQuerySchema), getAllBooks)
router.get('/users/data', protect, getBookforUser)
router.get('/:id', protect, getBookById)
router.delete('/delete/:id', protect, deleteBook)

export default router

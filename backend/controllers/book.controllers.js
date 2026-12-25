import Book from '../models/books.models.js'
import cloudinary from '../db/cloudinary.js'
import { sendError, sendSuccess } from '../lib/http.js'

export const createBook = async (req, res) => {
  try {
    const { title, caption, image, rating } = req.body

    if (!req.user || !req.user._id) {
      return sendError(res, 401, 'UNAUTHENTICATED', 'Not authenticated')
    }

    const result = await cloudinary.uploader.upload(image, {
      folder: 'books',
      width: 500,
      crop: 'scale'
    })

    const newBook = await Book.createBook({
      title,
      caption,
      image: result.secure_url,
      rating,
      userId: req.user._id
    })

    return sendSuccess(res, 201, {
      message: 'Book created successfully',
      book: newBook
    })
  } catch (error) {
    return sendError(res, 500, 'INTERNAL', error.message || 'Internal server error')
  }
}

export const getAllBooks = async (req, res) => {
  try {
    const page = req.query.page
    const limit = req.query.limit
    const skip = (page - 1) * limit

    const books = await Book.findBooks({ skip, limit })
    const totalBooks = await Book.countBooks()
    const totalPages = Math.ceil(totalBooks / limit) || 0

    return sendSuccess(res, 200, {
      message: 'Books fetched successfully',
      books,
      currentPage: page,
      limit,
      totalBooks,
      totalPages
    })
  } catch (error) {
    return sendError(res, 500, 'INTERNAL', error.message || 'Internal server error')
  }
}

export const getBookById = async (req, res) => {
  try {
    const book = await Book.findBookById(req.params.id, {
      populateUserName: true
    })
    if (!book) {
      return sendError(res, 404, 'NOT_FOUND', 'Book not found')
    }
    return sendSuccess(res, 200, { book })
  } catch (error) {
    return sendError(res, 500, 'INTERNAL', error.message || 'Internal server error')
  }
}

export const deleteBook = async (req, res) => {
  try {
    const book = await Book.findBookById(req.params.id)
    if (!book) {
      return sendError(res, 404, 'NOT_FOUND', 'Book not found')
    }

    if (book.user.toString() !== req.user._id.toString()) {
      return sendError(res, 401, 'FORBIDDEN', 'Not authorized to delete this book')
    }

    if (book.image && book.image.includes('cloudinary')) {
      try {
        const publicId = book.image.split('/').pop().split('.')[0]
        await cloudinary.uploader.destroy(`books/${publicId}`)
      } catch (error) {
        console.error('Error deleting image from Cloudinary:', error)
      }
    }

    await Book.deleteBookById(book._id)
    return sendSuccess(res, 200, { message: 'Book deleted successfully' })
  } catch (error) {
    return sendError(res, 500, 'INTERNAL', error.message || 'Internal server error')
  }
}

export const getBookforUser = async (req, res) => {
  try {
    if (!req.user?._id) {
      return sendError(res, 401, 'UNAUTHENTICATED', 'Unauthorized')
    }

    const books = await Book.findBooksByUserId(req.user._id)

    return sendSuccess(res, 200, { books })
  } catch (error) {
    console.error('Error fetching user books:', error)
    return sendError(res, 500, 'INTERNAL', 'Failed to fetch user books')
  }
}

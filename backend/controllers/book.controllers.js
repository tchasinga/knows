import Book from '../models/books.models.js'
import cloudinary from '../db/cloudinary.js'

export const createBook = async (req, res) => {
  try {
    const { title, caption, image, rating } = req.body
    const numericRating = Number(rating)

    if (!title || !caption || !image || rating === undefined || rating === '') {
      return res.status(400).json({ message: 'All fields are required' })
    }

    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'Not authenticated' })
    }

    if (Number.isNaN(numericRating) || numericRating < 0 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 0 and 5' })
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
      rating: numericRating,
      userId: req.user._id
    })

    res
      .status(201)
      .json({ message: 'Book created successfully', book: newBook })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getAllBooks = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 3
    const skip = (page - 1) * limit

    const books = await Book.findBooks({ skip, limit })
    const totalBooks = await Book.countBooks()
    const totalPages = Math.ceil(totalBooks / limit)

    if (!books || books.length === 0) {
      return res.status(404).json({ message: 'No books found' })
    }

    res.status(200).json({
      message: 'Books fetched successfully',
      books,
      currentPage: page,
      limit,
      totalBooks,
      totalPages
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getBookById = async (req, res) => {
  try {
    const book = await Book.findBookById(req.params.id, {
      populateUserName: true
    })
    if (!book) {
      return res.status(404).json({ message: 'Book not found' })
    }
    res.status(200).json(book)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const deleteBook = async (req, res) => {
  try {
    const book = await Book.findBookById(req.params.id)
    if (!book) {
      return res.status(404).json({ message: 'Book not found' })
    }

    if (book.user.toString() !== req.user._id.toString()) {
      return res
        .status(401)
        .json({ message: 'Not authorized to delete this book' })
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
    res.status(200).json({ message: 'Book deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getBookforUser = async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ message: 'Unauthorized' })
    }

    const books = await Book.findBooksByUserId(req.user._id)

    res.status(200).json({ success: true, books })
  } catch (error) {
    console.error('Error fetching user books:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user books',
      error: error.message
    })
  }
}

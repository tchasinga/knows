import User from '../models/user.models.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { loadEnv } from '../lib/env.js'
import { sendError, sendSuccess } from '../lib/http.js'

const env = loadEnv()

function toUserResponse (user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    profilepic: user.profilepic,
    gender: user.gender,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  }
}

export const signup = async (req, res) => {
  try {
    const { name, email, password, profilepic, gender } = req.body

    const existingUser = await User.findUserByEmail(email)
    if (existingUser) {
      return sendError(res, 409, 'CONFLICT', 'User already exists')
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    if (!hashedPassword) {
      return sendError(res, 500, 'INTERNAL', 'Error hashing password')
    }

    const boyProfilePic = `https://avatar.iran.liara.run/public/boy?username=${name}`
    const girlProfilePic = `https://avatar.iran.liara.run/public/girl?username=${name}`

    const profilePicture =
      profilepic ||
      (gender === 'male' ? boyProfilePic : girlProfilePic)

    const newUser = await User.createUser({
      profilepic: profilePicture,
      name,
      email,
      password: hashedPassword,
      gender
    })

    const token = jwt.sign({ id: newUser._id }, env.jwtSecret, {
      expiresIn: '3d'
    })

    return sendSuccess(res, 201, {
      token,
      user: toUserResponse(newUser),
      message: 'User created successfully'
    })
  } catch (error) {
    console.error('Error during signup:', error)

    if (error.code === '23505') {
      return sendError(res, 409, 'CONFLICT', 'User already exists')
    }

    if (error.code === '23514') {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Gender must be male or female')
    }

    return sendError(res, 500, 'INTERNAL', 'Internal server error')
  }
}

export const signin = async (req, res) => {
  try {
    const { email, password } = req.body

    const user = await User.findUserByEmail(email)
    if (!user) {
      return sendError(res, 401, 'UNAUTHENTICATED', 'Invalid email or password')
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return sendError(res, 401, 'UNAUTHENTICATED', 'Invalid email or password')
    }

    const token = jwt.sign({ id: user._id }, env.jwtSecret, {
      expiresIn: '3d'
    })

    return sendSuccess(res, 200, {
      token,
      user: toUserResponse(user),
      message: 'User signed in successfully'
    })
  } catch (error) {
    console.error('Error during signin:', error)
    return sendError(res, 500, 'INTERNAL', 'Internal server error')
  }
}

import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import pool from '../db/pool.js'
import { cookieOptions } from '../config/cookie.js'
import { allowedOrigins } from '../config/cors.js'

export async function registration(req, res, next) {
  const { username, email, password } = req.body
  const emailFormat = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/ // regex expression
  try {
    if (typeof username !== 'string' || username.trim() === '') {
      return res.status(400).json('Username is empty or missing')
    }
    if (typeof email !== 'string' || email.trim() === '') {
      return res.status(400).json('Email is empty or missing')
    }
    if (typeof password !== 'string' || password.trim() === '') {
      return res.status(400).json('password is empty or missing')
    }
    if (!emailFormat.test(email.trim())) {
      return res.status(400).json('Invalid Email Format')
    }
    const validEmail = email.toLowerCase().trim()
    const emailCheck = await pool.query(
      `
        select email
        from users
        where email = $1
        `,
      [validEmail],
    )
    if (emailCheck.rowCount > 0) {
      return res.status(409).json('Email already exists')
    }
    const passwordHash = await bcrypt.hash(password, 10)
    const query = `
        insert into users(username,email,password_hash)
        values ($1,$2,$3)
        returning user_id
        `
    const result = await pool.query(query, [username, validEmail, passwordHash])
    res.status(201).json({
      msg: 'User is created successfully',
      userId: result.rows[0].user_id,
    })
  } catch (e) {
    next(e)
  }
}

export async function login(req, res, next) {
  const { email, password } = req.body
  const emailFormat = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/ // regex expression
  try {
    if (typeof email !== 'string' || email.trim() === '') {
      return res.status(400).json('Email is empty or missing')
    }
    if (typeof password !== 'string' || password.trim() === '') {
      return res.status(400).json('password is empty or missing')
    }
    if (!emailFormat.test(email.trim())) {
      return res.status(400).json('Invalid Email Format')
    }
    const validEmail = email.toLowerCase().trim()
    const result = await pool.query(
      `
        select user_id,password_hash,email
        from users
        where email = $1
        `,
      [validEmail],
    )
    if (
      result.rowCount === 0 ||
      !(await bcrypt.compare(password, result.rows[0].password_hash))
    ) {
      return res.status(401).json('Invalid email or password')
    }
    const payload = { user_id: result.rows[0].user_id }
    const options = { expiresIn: '24h' }
    const secret = process.env.JWT_SECRET
    const token = jwt.sign(payload, secret, options)
    res.cookie('token', token, cookieOptions)
    res.status(200).json({
      msg: 'User can login successfully',
      userId: result.rows[0].user_id,
    })
  } catch (e) {
    next(e)
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    const result = await pool.query(
      'select user_id, username, email, created_at from users where user_id = $1',
      [req.user.user_id],
    )
    if (result.rowCount === 0) {
      return res.status(404).json('User does not exist')
    }
    const user = result.rows[0]
    return res.status(200).json({
      userId: user.user_id,
      username: user.username,
      email: user.email,
      created_at: user.created_at,
    })
  } catch (e) {
    next(e)
  }
}

export async function updateCurrentUser(req, res, next) {
  const { username, email } = req.body
  try {
    if (
      typeof username !== 'string' ||
      username.trim() === '' ||
      typeof email !== 'string' ||
      email.trim() === ''
    ) {
      return res.status(400).json('Username and email are required')
    }
    const emailFormat = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
    if (!emailFormat.test(email.trim())) {
      return res.status(400).json('Invalid Email Format')
    }
    const validEmail = email.toLowerCase().trim()
    const duplicate = await pool.query(
      'select user_id from users where email = $1 and user_id != $2',
      [validEmail, req.user.user_id],
    )
    if (duplicate.rowCount > 0) {
      return res.status(409).json('Email already exists')
    }
    const result = await pool.query(
      `update users set username = $1, email = $2, updated_at = current_timestamp
       where user_id = $3
       returning user_id, username, email, created_at`,
      [username.trim(), validEmail, req.user.user_id],
    )
    const user = result.rows[0]
    return res.status(200).json({
      msg: 'Profile updated successfully',
      userId: user.user_id,
      username: user.username,
      email: user.email,
      created_at: user.created_at,
    })
  } catch (e) {
    next(e)
  }
}

export async function logout(req, res, next) {
  try {
    const origin = req.get('origin')
    if (!origin || !allowedOrigins.includes(origin)) {
      return res.status(403).json({ msg: 'Forbidden: Invalid origin' })
    }
    res.clearCookie('token', cookieOptions)
    res.set('Cache-Control', 'no-store')
    return res.status(200).json({
      msg: 'User logged out successfully',
    })
  } catch (e) {
    next(e)
  }
}

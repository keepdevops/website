'use client'

import { FormEvent, useState } from 'react'
import { requestPasswordReset } from '@/lib/api-client'

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setStatusMessage('')
    setLoading(true)

    try {
      const response = await requestPasswordReset(email)
      setStatusMessage(response?.message ?? 'If the email exists in our system, a password reset link has been sent.')
      setEmail('')
    } catch (err: any) {
      const detail = err?.response?.data?.detail ?? 'Unable to process your request. Please try again later.'
      setError(detail)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 w-full max-w-md">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
        />
      </div>

      {statusMessage && (
        <div className="rounded-md bg-green-50 dark:bg-green-900/20 p-4 text-sm text-green-800 dark:text-green-200">
          {statusMessage}
        </div>
      )}

      {error && (
        <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-4 text-sm text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Sending reset link...' : 'Send reset link'}
      </button>

      {process.env.NODE_ENV === 'development' && (
        <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          <p>Debug: Check backend logs for password reset email status.</p>
        </div>
      )}
    </form>
  )
}


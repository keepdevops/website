'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { loginUser } from '@/lib/api-client'
import TwoFactorVerify from './TwoFactorVerify'

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [requires2FA, setRequires2FA] = useState(false)
  const [userId, setUserId] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await loginUser(email, password)
      console.log('✅ Login successful:', result)
      
      // Force navigation
      console.log('🔄 Redirecting to dashboard...')
      window.location.href = '/dashboard'
      
    } catch (err: any) {
      console.error('❌ Login error:', err)
      
      // Check if 2FA is required
      if (err.response?.status === 403 && err.response?.data?.detail === '2FA verification required') {
        const userIdFromHeader = err.response?.headers?.['x-user-id']
        if (userIdFromHeader) {
          setUserId(userIdFromHeader)
          setRequires2FA(true)
        } else {
          setError('2FA required but user ID not found')
        }
      } else {
        setError(err.response?.data?.detail || 'Login failed. Please check your credentials.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handle2FAVerified = () => {
    console.log('✅ 2FA verified, redirecting...')
    window.location.href = '/dashboard'
  }

  if (requires2FA && userId) {
    return (
      <TwoFactorVerify 
        onVerified={handle2FAVerified}
        onCancel={() => {
          setRequires2FA(false)
          setUserId('')
        }}
      />
    )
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
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Password
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
        />
      </div>

      {error && (
        <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                {error}
              </h3>
            </div>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Logging in...' : 'Log in'}
      </button>

      <div className="text-center text-sm">
        <Link href="/forgot-password" className="font-medium text-blue-600 hover:text-blue-500">
          Forgot your password?
        </Link>
      </div>

      {/* Debug info in development */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          <p>Debug: Check browser console for login status</p>
        </div>
      )}
    </form>
  )
}

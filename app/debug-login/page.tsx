'use client'

import { useState } from 'react'

export default function DebugLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<any>(null)

  const testBackendHealth = async () => {
    try {
      const response = await fetch('http://localhost:8000/health')
      const data = await response.json()
      setResult({ type: 'health', data, status: response.status })
    } catch (err: any) {
      setError({ type: 'health', message: err.message })
    }
  }

  const testLogin = async () => {
    setResult(null)
    setError(null)
    
    console.log('🔍 Testing login with:', { email })
    
    try {
      const response = await fetch('http://localhost:8000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      
      console.log('📡 Response status:', response.status)
      
      const data = await response.json()
      console.log('📡 Response data:', data)
      
      if (data.access_token) {
        localStorage.setItem('access_token', data.access_token)
        setResult({ type: 'login', success: true, data, status: response.status })
        console.log('✅ Token saved to localStorage')
        
        // Test redirect
        setTimeout(() => {
          console.log('🔄 Redirecting to dashboard...')
          window.location.href = '/dashboard'
        }, 1000)
      } else {
        setResult({ type: 'login', success: false, data, status: response.status })
      }
    } catch (err: any) {
      console.error('❌ Error:', err)
      setError({ type: 'login', message: err.message })
    }
  }

  const testCheckToken = () => {
    const token = localStorage.getItem('access_token')
    setResult({ type: 'token', token, hasToken: !!token })
  }

  const testGetUser = async () => {
    try {
      const token = localStorage.getItem('access_token')
      const response = await fetch('http://localhost:8000/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      const data = await response.json()
      setResult({ type: 'user', data, status: response.status })
    } catch (err: any) {
      setError({ type: 'user', message: err.message })
    }
  }

  const manualRedirect = () => {
    console.log('🔄 Manual redirect to dashboard...')
    window.location.href = '/dashboard'
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          🔍 Login Debug Tool
        </h1>

        {/* Backend Health Test */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            1. Test Backend Health
          </h2>
          <button
            onClick={testBackendHealth}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Test Backend (http://localhost:8000/health)
          </button>
        </div>

        {/* Login Test */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            2. Test Login
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                placeholder="your@email.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                placeholder="password"
              />
            </div>
            <button
              onClick={testLogin}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              Test Login (POST /api/auth/login)
            </button>
          </div>
        </div>

        {/* Check Token */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            3. Check Saved Token
          </h2>
          <button
            onClick={testCheckToken}
            className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
          >
            Check localStorage Token
          </button>
        </div>

        {/* Get Current User */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            4. Test Get User (with token)
          </h2>
          <button
            onClick={testGetUser}
            className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700"
          >
            Test GET /api/auth/me
          </button>
        </div>

        {/* Manual Redirect */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            5. Manual Redirect
          </h2>
          <button
            onClick={manualRedirect}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Redirect to /dashboard
          </button>
        </div>

        {/* Results */}
        {result && (
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-green-900 dark:text-green-100 mb-2">
              ✅ Result
            </h3>
            <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-auto">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-red-900 dark:text-red-100 mb-2">
              ❌ Error
            </h3>
            <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-auto">
              {JSON.stringify(error, null, 2)}
            </pre>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2">
            📝 Instructions
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700 dark:text-gray-300">
            <li>Test Backend Health - should return "healthy"</li>
            <li>Enter your email and password</li>
            <li>Test Login - should return access_token</li>
            <li>Check Token - verify it was saved</li>
            <li>Test Get User - verify token works</li>
            <li>Manual Redirect - go to dashboard</li>
          </ol>
          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
            Open browser console (F12) to see detailed logs.
          </p>
        </div>
      </div>
    </div>
  )
}




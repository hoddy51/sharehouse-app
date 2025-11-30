'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignupPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name,
        },
      },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push('/home')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-rose-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">🏠 シェアハウス</h1>
          <p className="text-gray-600 mt-2">家事ポイントアプリ</p>
        </div>

        <form onSubmit={handleSignup} className="bg-white rounded-3xl p-8 shadow-lg">
          <h2 className="text-xl font-bold text-gray-800 mb-6 text-center">新規登録</h2>

          {error && (
            <div className="bg-red-100 text-red-600 p-3 rounded-xl mb-4 text-sm">
              {error}
            </div>
          )}

          <div className="mb-4">
            <label className="block text-sm font-bold text-gray-600 mb-2">
              ニックネーム
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-4 rounded-xl border-2 border-gray-100 focus:border-amber-300 focus:outline-none"
              placeholder="例：たかし"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-bold text-gray-600 mb-2">
              メールアドレス
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-4 rounded-xl border-2 border-gray-100 focus:border-amber-300 focus:outline-none"
              placeholder="email@example.com"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-bold text-gray-600 mb-2">
              パスワード（6文字以上）
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-4 rounded-xl border-2 border-gray-100 focus:border-amber-300 focus:outline-none"
              placeholder="••••••••"
              minLength={6}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-gradient-to-r from-amber-400 to-orange-500 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50"
          >
            {loading ? '登録中...' : '登録する'}
          </button>

          <p className="text-center mt-6 text-gray-600">
            すでにアカウントがある方は{' '}
            <Link href="/login" className="text-amber-600 font-bold hover:underline">
              ログイン
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
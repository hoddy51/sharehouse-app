'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Home, Plus, UserPlus, Copy, Check, ArrowLeft, Settings, Gift } from 'lucide-react'

export default function HousePage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [house, setHouse] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'create' | 'join'>('create')
  const [houseName, setHouseName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)
  const router = useRouter()

  useEffect(() => {
    checkUser()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      router.push('/login')
      return
    }
    
    setUser(user)
    
    const { data: profileData } = await supabase
      .from('profiles')
      .select('*, houses(*)')
      .eq('id', user.id)
      .single()
    
    if (profileData) {
      setProfile(profileData)
      if (profileData.houses) {
        setHouse(profileData.houses)
      }
    }
    
    setLoading(false)
  }

  const createHouse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!houseName.trim()) return
    
    setSubmitting(true)
    setError('')

    const { data: newHouse, error: createError } = await supabase
      .from('houses')
      .insert({ name: houseName.trim() })
      .select()
      .single()

    if (createError) {
      setError('作成に失敗しました')
      setSubmitting(false)
      return
    }

    await supabase
      .from('profiles')
      .update({ house_id: newHouse.id })
      .eq('id', user.id)

    await supabase.from('housework_tasks').insert([
      { house_id: newHouse.id, name: 'ゴミ出し', points: 30, icon: 'Trash2' },
      { house_id: newHouse.id, name: '床掃除', points: 50, icon: 'SprayCan' },
      { house_id: newHouse.id, name: '排水溝掃除', points: 50, icon: 'ShowerHead' },
      { house_id: newHouse.id, name: '料理', points: 40, icon: 'ChefHat' },
    ])

    await supabase.from('rewards').insert([
      { house_id: newHouse.id, name: 'お風呂優先権', points: 300, emoji: '🛁', description: '1週間、好きな時間にお風呂独占' },
      { house_id: newHouse.id, name: '週末映画決定権', points: 500, emoji: '🎬', description: '週末の映画鑑賞会で作品を選べる' },
      { house_id: newHouse.id, name: '掃除免除チケット', points: 1000, emoji: '🎫', description: '1回分の掃除当番をスキップ' },
    ])

    router.push('/home')
  }

  const joinHouse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteCode.trim()) return
    
    setSubmitting(true)
    setError('')

    const { data: foundHouse, error: findError } = await supabase
      .from('houses')
      .select()
      .eq('invite_code', inviteCode.trim().toUpperCase())
      .single()

    if (findError || !foundHouse) {
      setError('招待コードが見つかりません')
      setSubmitting(false)
      return
    }

    await supabase
      .from('profiles')
      .update({ house_id: foundHouse.id })
      .eq('id', user.id)

    router.push('/home')
  }

  const copyInviteCode = () => {
    if (house?.invite_code) {
      navigator.clipboard.writeText(house.invite_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-rose-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin text-4xl mb-4">🏠</div>
          <p className="text-gray-600">読み込み中...</p>
        </div>
      </div>
    )
  }

  // すでにシェアハウスに参加している場合
  if (house) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-rose-50">
        <header className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-white px-5 pt-8 pb-5 rounded-b-3xl shadow-lg">
          <Link href="/home" className="flex items-center gap-2 text-amber-100 mb-3">
            <ArrowLeft size={20} />
            <span className="text-sm">戻る</span>
          </Link>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Home size={24} />
            シェアハウス設定
          </h1>
        </header>

        <main className="px-4 py-5 space-y-4">
          {/* ハウス情報 */}
          <div className="bg-white rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-gray-800 mb-4">🏠 {house.name}</h2>
            
            <div className="bg-gray-50 rounded-2xl p-4 mb-4">
              <p className="text-xs font-bold text-gray-600 mb-2">招待コード</p>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black text-amber-600 tracking-wider">
                  {house.invite_code}
                </span>
                <button
                  onClick={copyInviteCode}
                  className="p-2 rounded-lg bg-amber-100 text-amber-600 hover:bg-amber-200 transition-all"
                >
                  {copied ? <Check size={20} /> : <Copy size={20} />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                このコードを共有して、ハウスメイトを招待しよう！
              </p>
            </div>
          </div>

          {/* 管理メニュー */}
          <div className="bg-white rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-gray-800 mb-4">⚙️ 管理メニュー</h2>
            
            <div className="space-y-3">
              <Link
                href="/tasks"
                className="flex items-center gap-4 p-4 bg-emerald-50 rounded-2xl hover:bg-emerald-100 transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white">
                  <Settings size={24} />
                </div>
                <div>
                  <p className="font-bold text-gray-800">家事タスク管理</p>
                  <p className="text-xs text-gray-500">タスクの追加・編集・削除</p>
                </div>
              </Link>

              <Link
                href="/rewards"
                className="flex items-center gap-4 p-4 bg-purple-50 rounded-2xl hover:bg-purple-100 transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-400 to-indigo-500 flex items-center justify-center text-white">
                  <Gift size={24} />
                </div>
                <div>
                  <p className="font-bold text-gray-800">リワード管理</p>
                  <p className="text-xs text-gray-500">リワードの追加・編集・削除</p>
                </div>
              </Link>
            </div>
          </div>
        </main>
      </div>
    )
  }

  // シェアハウス未参加の場合
  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-rose-50">
      <header className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-white px-5 pt-8 pb-5 rounded-b-3xl shadow-lg">
        <Link href="/home" className="flex items-center gap-2 text-amber-100 mb-3">
          <ArrowLeft size={20} />
          <span className="text-sm">戻る</span>
        </Link>
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Home size={24} />
          シェアハウス設定
        </h1>
        <p className="text-amber-100 text-sm mt-1">作成または参加してください</p>
      </header>

      <main className="px-4 py-5">
        {/* タブ */}
        <div className="flex bg-white rounded-2xl p-1 shadow-sm mb-4">
          <button
            onClick={() => setTab('create')}
            className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
              tab === 'create'
                ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-md'
                : 'text-gray-500'
            }`}
          >
            <Plus size={18} />
            新規作成
          </button>
          <button
            onClick={() => setTab('join')}
            className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
              tab === 'join'
                ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-md'
                : 'text-gray-500'
            }`}
          >
            <UserPlus size={18} />
            参加する
          </button>
        </div>

        {error && (
          <div className="bg-red-100 text-red-600 p-3 rounded-xl mb-4 text-sm">
            {error}
          </div>
        )}

        {tab === 'create' && (
          <form onSubmit={createHouse} className="bg-white rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-gray-800 mb-4">🏠 シェアハウスを作成</h2>
            
            <div className="mb-4">
              <label className="block text-sm font-bold text-gray-600 mb-2">
                シェアハウスの名前
              </label>
              <input
                type="text"
                value={houseName}
                onChange={(e) => setHouseName(e.target.value)}
                className="w-full p-4 rounded-xl border-2 border-gray-100 focus:border-amber-300 focus:outline-none"
                placeholder="例：さくらハウス"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !houseName.trim()}
              className={`w-full py-4 rounded-xl font-bold text-base transition-all ${
                submitting || !houseName.trim()
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg active:scale-95'
              }`}
            >
              {submitting ? '作成中...' : '作成する'}
            </button>
          </form>
        )}

        {tab === 'join' && (
          <form onSubmit={joinHouse} className="bg-white rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-gray-800 mb-4">🔑 招待コードで参加</h2>
            
            <div className="mb-4">
              <label className="block text-sm font-bold text-gray-600 mb-2">
                招待コード
              </label>
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                className="w-full p-4 rounded-xl border-2 border-gray-100 focus:border-amber-300 focus:outline-none text-center text-2xl font-black tracking-wider"
                placeholder="ABCD1234"
                maxLength={8}
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !inviteCode.trim()}
              className={`w-full py-4 rounded-xl font-bold text-base transition-all ${
                submitting || !inviteCode.trim()
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg active:scale-95'
              }`}
            >
              {submitting ? '参加中...' : '参加する'}
            </button>
          </form>
        )}
      </main>
    </div>
  )
}
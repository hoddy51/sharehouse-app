'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import { Gift } from 'lucide-react'

type Reward = {
  id: string
  name: string
  points: number
  emoji: string
  description: string
}

export default function RewardPage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [balance, setBalance] = useState(0)
  const [rewards, setRewards] = useState<Reward[]>([])
  const [loading, setLoading] = useState(true)
  const [exchanging, setExchanging] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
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
    
    // プロフィール取得
    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    
    if (profileData) {
      setProfile(profileData)
      
      // ポイント残高取得
      const { data: balanceData } = await supabase
        .from('point_balances')
        .select('balance')
        .eq('user_id', user.id)
        .single()
      
      if (balanceData) {
        setBalance(balanceData.balance)
      }

      // リワード取得
      if (profileData.house_id) {
        const { data: rewardsData } = await supabase
          .from('rewards')
          .select('*')
          .eq('house_id', profileData.house_id)
        
        if (rewardsData) {
          setRewards(rewardsData)
        }
      }
    }
    
    setLoading(false)
  }

  const showSuccessAnimation = (message: string) => {
    setSuccessMessage(message)
    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 2000)
  }

  const exchangeReward = async (reward: Reward) => {
    if (balance < reward.points || !profile?.house_id) return
    
    setExchanging(true)

    // ポイント減算
    await supabase.rpc('deduct_points', {
      target_user_id: user.id,
      amount: reward.points
    })

    // タイムラインに記録
    await supabase.from('timeline_events').insert({
      house_id: profile.house_id,
      event_type: 'reward',
      from_user_id: user.id,
      points: reward.points,
      reward_name: reward.name,
    })

    // 残高を更新
    setBalance(prev => prev - reward.points)

    showSuccessAnimation(`${reward.emoji} ${reward.name}をゲット！`)
    setExchanging(false)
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-rose-50">
      {/* Success Animation */}
      {showSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
          <div className="bg-white rounded-3xl px-6 py-5 shadow-2xl mx-4 animate-pulse">
            <p className="text-xl font-bold text-center bg-gradient-to-r from-amber-500 to-rose-500 bg-clip-text text-transparent">
              {successMessage}
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-gradient-to-r from-purple-400 via-indigo-400 to-purple-500 text-white px-5 pt-8 pb-5 rounded-b-3xl shadow-lg">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Gift size={24} />
          リワード交換所
        </h1>
        <p className="text-purple-100 text-sm mt-1">ポイントで特典をゲット！</p>
        <div className="bg-white/20 backdrop-blur rounded-2xl p-4 mt-4">
          <p className="text-purple-100 text-xs mb-1">あなたの所持ポイント</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black">{balance.toLocaleString()}</span>
            <span className="text-lg">pt</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-4 py-5 pb-24">
        {!profile?.house_id ? (
          <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
            <p className="text-gray-600 mb-4">まだシェアハウスに参加していません</p>
            <p className="text-sm text-gray-500">
              シェアハウスに参加するとリワードが使えます
            </p>
          </div>
        ) : rewards.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
            <p className="text-gray-600">リワードが登録されていません</p>
          </div>
        ) : (
          <div className="space-y-3">
            {rewards.map(reward => {
              const canAfford = balance >= reward.points
              return (
                <div
                  key={reward.id}
                  className={`bg-white rounded-2xl p-4 shadow-sm border-2 transition-all ${
                    canAfford ? 'border-purple-100' : 'border-gray-100 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 ${
                      canAfford
                        ? 'bg-gradient-to-br from-purple-100 to-indigo-100'
                        : 'bg-gray-100'
                    }`}>
                      {reward.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-800 text-sm">{reward.name}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{reward.description}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`font-black text-base ${canAfford ? 'text-purple-600' : 'text-gray-400'}`}>
                          {reward.points.toLocaleString()}pt
                        </span>
                        {!canAfford && (
                          <span className="text-xs text-gray-400">
                            (あと{(reward.points - balance).toLocaleString()}pt)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => exchangeReward(reward)}
                    disabled={!canAfford || exchanging}
                    className={`w-full mt-3 py-2.5 rounded-xl font-bold text-sm transition-all ${
                      canAfford && !exchanging
                        ? 'bg-gradient-to-r from-purple-400 to-indigo-500 text-white shadow-md active:scale-95'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {exchanging ? '交換中...' : canAfford ? '交換する ✨' : 'ポイントが足りません'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}
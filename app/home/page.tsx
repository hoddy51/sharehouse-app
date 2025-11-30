'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import Link from 'next/link'
import { Heart, CheckCircle, Star, Clock, Sparkles, LogOut, Settings } from 'lucide-react'

type TimelineEvent = {
  id: string
  event_type: 'thanks' | 'housework' | 'reward'
  points: number
  message: string | null
  task_name: string | null
  reward_name: string | null
  created_at: string
  from_user: { name: string } | null
  to_user: { name: string } | null
}

export default function HomePage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [balance, setBalance] = useState(500)
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])
  const [loading, setLoading] = useState(true)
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
    }

    // ポイント残高取得
    const { data: balanceData } = await supabase
      .from('point_balances')
      .select('balance')
      .eq('user_id', user.id)
      .single()
    
    if (balanceData) {
      setBalance(balanceData.balance)
    }

    // タイムライン取得
    if (profileData?.house_id) {
      const { data: timelineData } = await supabase
        .from('timeline_events')
        .select(`
          *,
          from_user:profiles!timeline_events_from_user_id_fkey(name),
          to_user:profiles!timeline_events_to_user_id_fkey(name)
        `)
        .eq('house_id', profileData.house_id)
        .order('created_at', { ascending: false })
        .limit(20)
      
      if (timelineData) {
        setTimeline(timelineData)
      }
    }
    
    setLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    
    if (hours < 1) return 'たった今'
    if (hours < 24) return `${hours}時間前`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}日前`
    return date.toLocaleDateString('ja-JP')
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
      {/* Header */}
      <header className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-white px-5 pt-8 pb-5 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-amber-100 text-xs">こんにちは 👋</p>
            <h1 className="text-xl font-bold">{profile?.name || 'ゲスト'}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link 
              href="/house"
              className="w-10 h-10 rounded-full bg-white/20 backdrop-blur flex items-center justify-center"
            >
              <Settings size={18} />
            </Link>
            <button 
              onClick={handleLogout}
              className="w-10 h-10 rounded-full bg-white/20 backdrop-blur flex items-center justify-center"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
        <div className="bg-white/20 backdrop-blur rounded-2xl p-4">
          <p className="text-amber-100 text-xs mb-1">あなたの貢献ポイント</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black">{balance.toLocaleString()}</span>
            <span className="text-lg">pt</span>
            <Sparkles className="ml-2" size={20} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-4 py-5 pb-24">
        <h2 className="text-base font-bold text-gray-700 flex items-center gap-2 mb-4">
          <span className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white text-xs">📝</span>
          みんなの善行ログ
        </h2>

        {!profile?.house_id ? (
          <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
            <p className="text-gray-600 mb-4">まだシェアハウスに参加していません</p>
            <Link
              href="/house"
              className="inline-block px-6 py-3 bg-gradient-to-r from-amber-400 to-orange-500 text-white font-bold rounded-xl shadow-lg"
            >
              🏠 シェアハウスを設定する
            </Link>
          </div>
        ) : timeline.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
            <p className="text-gray-600">まだ善行ログがありません</p>
            <p className="text-sm text-gray-500 mt-2">
              「アクション」タブから家事を報告しよう！
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {timeline.map((item) => (
              <div 
                key={item.id} 
                className={`bg-white rounded-2xl p-4 shadow-sm border transition-all hover:shadow-md ${
                  item.event_type === 'thanks' ? 'border-amber-100' :
                  item.event_type === 'housework' ? 'border-emerald-100' :
                  'border-purple-100'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white flex-shrink-0 ${
                    item.event_type === 'thanks' ? 'bg-gradient-to-br from-pink-400 to-rose-500' :
                    item.event_type === 'housework' ? 'bg-gradient-to-br from-emerald-400 to-teal-500' :
                    'bg-gradient-to-br from-purple-400 to-indigo-500'
                  }`}>
                    {item.event_type === 'thanks' && <Heart size={20} />}
                    {item.event_type === 'housework' && <CheckCircle size={20} />}
                    {item.event_type === 'reward' && <Star size={20} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    {item.event_type === 'thanks' && (
                      <>
                        <p className="text-gray-800 text-sm">
                          <span className="font-bold text-rose-600">{item.from_user?.name}</span>
                          <span className="text-gray-500"> が </span>
                          <span className="font-bold text-amber-600">{item.to_user?.name}</span>
                          <span className="text-gray-500"> に </span>
                          <span className="font-bold text-emerald-600">{item.points}pt</span>
                          <span className="text-gray-500"> 送りました</span>
                        </p>
                        {item.message && (
                          <p className="mt-2 text-gray-600 bg-amber-50 rounded-lg px-3 py-2 text-sm">
                            「{item.message}」
                          </p>
                        )}
                      </>
                    )}
                    {item.event_type === 'housework' && (
                      <>
                        <p className="text-gray-800 text-sm">
                          <span className="font-bold text-teal-600">{item.from_user?.name}</span>
                          <span className="text-gray-500"> が </span>
                          <span className="font-bold text-gray-700">「{item.task_name}」</span>
                          <span className="text-gray-500"> を完了</span>
                        </p>
                        <p className="mt-2">
                          <span className="inline-block bg-emerald-100 text-emerald-700 font-bold px-3 py-1 rounded-full text-sm">
                            +{item.points}pt ✨
                          </span>
                        </p>
                      </>
                    )}
                    {item.event_type === 'reward' && (
                      <p className="text-gray-800 text-sm">
                        <span className="font-bold text-purple-600">{item.from_user?.name}</span>
                        <span className="text-gray-500"> が </span>
                        <span className="font-bold text-indigo-600">「{item.reward_name}」</span>
                        <span className="text-gray-500"> をゲット！🎉</span>
                      </p>
                    )}
                    <p className="mt-2 text-xs text-gray-400 flex items-center gap-1">
                      <Clock size={12} /> {formatTime(item.created_at)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}
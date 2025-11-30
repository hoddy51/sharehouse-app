'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import { Send, CheckCircle, Sparkles, Trash2, SprayCan, ShowerHead, ChefHat } from 'lucide-react'

type Profile = {
  id: string
  name: string
  avatar: string
}

type Task = {
  id: string
  name: string
  points: number
  icon: string
}

const iconMap: { [key: string]: any } = {
  Trash2: Trash2,
  SprayCan: SprayCan,
  ShowerHead: ShowerHead,
  ChefHat: ChefHat,
  CheckCircle: CheckCircle,
}

export default function ActionPage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [housemates, setHousemates] = useState<Profile[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [actionTab, setActionTab] = useState<'thanks' | 'housework'>('thanks')
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null)
  const [selectedPoints, setSelectedPoints] = useState(10)
  const [thanksMessage, setThanksMessage] = useState('')
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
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
      
      if (profileData.house_id) {
        // ハウスメイト取得
        const { data: housematesData } = await supabase
          .from('profiles')
          .select('id, name, avatar')
          .eq('house_id', profileData.house_id)
          .neq('id', user.id)
        
        if (housematesData) {
          setHousemates(housematesData)
        }

        // タスク取得
        const { data: tasksData } = await supabase
          .from('housework_tasks')
          .select('*')
          .eq('house_id', profileData.house_id)
        
        if (tasksData) {
          setTasks(tasksData)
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

  const sendThanks = async () => {
    if (!selectedUser || !thanksMessage || !profile?.house_id) return
    
    setSending(true)

    // ポイント減算
    await supabase.rpc('deduct_points', {
      target_user_id: user.id,
      amount: selectedPoints
    })

    // ポイント加算
    await supabase.rpc('add_points', {
      target_user_id: selectedUser.id,
      amount: selectedPoints
    })

    // タイムラインに記録
    await supabase.from('timeline_events').insert({
      house_id: profile.house_id,
      event_type: 'thanks',
      from_user_id: user.id,
      to_user_id: selectedUser.id,
      points: selectedPoints,
      message: thanksMessage,
    })

    showSuccessAnimation(`${selectedUser.name}さんに${selectedPoints}pt送りました！ 💝`)
    setSelectedUser(null)
    setThanksMessage('')
    setSelectedPoints(10)
    setSending(false)
  }

  const reportHousework = async () => {
    if (!selectedTask || !profile?.house_id) return
    
    setSending(true)

    // ポイント加算
    await supabase.rpc('add_points', {
      target_user_id: user.id,
      amount: selectedTask.points
    })

    // タイムラインに記録
    await supabase.from('timeline_events').insert({
      house_id: profile.house_id,
      event_type: 'housework',
      from_user_id: user.id,
      points: selectedTask.points,
      task_name: selectedTask.name,
    })

    showSuccessAnimation(`${selectedTask.name}完了！ +${selectedTask.points}pt ✨`)
    setSelectedTask(null)
    setSending(false)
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
      <header className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-white px-5 pt-8 pb-5 rounded-b-3xl shadow-lg">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Sparkles size={24} />
          アクション
        </h1>
        <p className="text-amber-100 text-sm mt-1">ポイントを送る・もらう</p>
      </header>

      {/* Main Content */}
      <main className="px-4 py-5 pb-24">
        {!profile?.house_id ? (
          <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
            <p className="text-gray-600 mb-4">まだシェアハウスに参加していません</p>
            <p className="text-sm text-gray-500">
              シェアハウスに参加するとアクションが使えます
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Sub Tabs */}
            <div className="flex bg-white rounded-2xl p-1 shadow-sm">
              <button
                onClick={() => setActionTab('thanks')}
                className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs transition-all ${
                  actionTab === 'thanks'
                    ? 'bg-gradient-to-r from-rose-400 to-pink-500 text-white shadow-md'
                    : 'text-gray-500'
                }`}
              >
                💝 ありがとうを送る
              </button>
              <button
                onClick={() => setActionTab('housework')}
                className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs transition-all ${
                  actionTab === 'housework'
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-white shadow-md'
                    : 'text-gray-500'
                }`}
              >
                ✨ 家事をやった
              </button>
            </div>

            {/* Thanks Form */}
            {actionTab === 'thanks' && (
              <div className="bg-white rounded-3xl p-5 shadow-sm space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-2">誰に送る？</label>
                  {housemates.length === 0 ? (
                    <p className="text-sm text-gray-500">まだハウスメイトがいません</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {housemates.map(mate => (
                        <button
                          key={mate.id}
                          onClick={() => setSelectedUser(mate)}
                          className={`p-3 rounded-xl border-2 transition-all ${
                            selectedUser?.id === mate.id
                              ? 'border-rose-400 bg-rose-50 shadow-md'
                              : 'border-gray-100 bg-gray-50'
                          }`}
                        >
                          <div className="text-2xl mb-1">{mate.avatar || '🧑'}</div>
                          <div className="text-xs font-bold text-gray-700">{mate.name}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-2">何ポイント？</label>
                  <div className="flex gap-2">
                    {[10, 50, 100].map(pts => (
                      <button
                        key={pts}
                        onClick={() => setSelectedPoints(pts)}
                        className={`flex-1 py-3 rounded-xl font-black text-base transition-all ${
                          selectedPoints === pts
                            ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {pts}pt
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-2">メッセージ</label>
                  <textarea
                    value={thanksMessage}
                    onChange={(e) => setThanksMessage(e.target.value)}
                    placeholder="感謝の気持ちを伝えよう..."
                    className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-rose-300 focus:outline-none resize-none h-20 text-sm text-gray-700"
                  />
                </div>

                <button
                  onClick={sendThanks}
                  disabled={!selectedUser || !thanksMessage || sending}
                  className={`w-full py-3 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-all ${
                    selectedUser && thanksMessage && !sending
                      ? 'bg-gradient-to-r from-rose-400 to-pink-500 text-white shadow-lg active:scale-95'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  <Send size={18} />
                  {sending ? '送信中...' : 'ありがとうを送る'}
                </button>
              </div>
            )}

            {/* Housework Form */}
            {actionTab === 'housework' && (
              <div className="bg-white rounded-3xl p-5 shadow-sm space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-2">何をやった？</label>
                  {tasks.length === 0 ? (
                    <p className="text-sm text-gray-500">タスクが登録されていません</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {tasks.map(task => {
                        const Icon = iconMap[task.icon] || CheckCircle
                        return (
                          <button
                            key={task.id}
                            onClick={() => setSelectedTask(task)}
                            className={`p-4 rounded-xl border-2 transition-all ${
                              selectedTask?.id === task.id
                                ? 'border-emerald-400 bg-emerald-50 shadow-md'
                                : 'border-gray-100 bg-gray-50'
                            }`}
                          >
                            <div className={`w-10 h-10 rounded-lg mx-auto mb-2 flex items-center justify-center ${
                              selectedTask?.id === task.id
                                ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white'
                                : 'bg-gray-200 text-gray-500'
                            }`}>
                              <Icon size={20} />
                            </div>
                            <div className="text-xs font-bold text-gray-700">{task.name}</div>
                            <div className="text-xs text-emerald-600 font-bold mt-1">+{task.points}pt</div>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                <button
                  onClick={reportHousework}
                  disabled={!selectedTask || sending}
                  className={`w-full py-3 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-all ${
                    selectedTask && !sending
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-white shadow-lg active:scale-95'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  <CheckCircle size={18} />
                  {sending ? '報告中...' : '完了を報告する'}
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2, Edit2, Check, X } from 'lucide-react'

type Reward = {
  id: string
  name: string
  points: number
  emoji: string
  description: string
}

const emojis = ['🛁', '🎬', '🎫', '🍕', '🎮', '📺', '🛋️', '🍦', '☕', '🎁']

export default function RewardsPage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [rewards, setRewards] = useState<Reward[]>([])
  const [loading, setLoading] = useState(true)
  const [newName, setNewName] = useState('')
  const [newPoints, setNewPoints] = useState(300)
  const [newEmoji, setNewEmoji] = useState('🎁')
  const [newDescription, setNewDescription] = useState('')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editPoints, setEditPoints] = useState(0)
  const [editEmoji, setEditEmoji] = useState('')
  const [editDescription, setEditDescription] = useState('')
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
      .select('*')
      .eq('id', user.id)
      .single()
    
    if (profileData) {
      setProfile(profileData)
      
      if (profileData.house_id) {
        const { data: rewardsData } = await supabase
          .from('rewards')
          .select('*')
          .eq('house_id', profileData.house_id)
          .order('points', { ascending: true })
        
        if (rewardsData) {
          setRewards(rewardsData)
        }
      }
    }
    
    setLoading(false)
  }

  const addReward = async () => {
    if (!newName.trim() || !profile?.house_id) return
    
    setAdding(true)

    const { data, error } = await supabase
      .from('rewards')
      .insert({
        house_id: profile.house_id,
        name: newName.trim(),
        points: newPoints,
        emoji: newEmoji,
        description: newDescription.trim()
      })
      .select()
      .single()

    if (data) {
      setRewards([...rewards, data].sort((a, b) => a.points - b.points))
      setNewName('')
      setNewPoints(300)
      setNewEmoji('🎁')
      setNewDescription('')
    }
    
    setAdding(false)
  }

  const startEdit = (reward: Reward) => {
    setEditingId(reward.id)
    setEditName(reward.name)
    setEditPoints(reward.points)
    setEditEmoji(reward.emoji)
    setEditDescription(reward.description || '')
  }

  const cancelEdit = () => {
    setEditingId(null)
  }

  const saveEdit = async (id: string) => {
    if (!editName.trim()) return

    await supabase
      .from('rewards')
      .update({ 
        name: editName.trim(), 
        points: editPoints,
        emoji: editEmoji,
        description: editDescription.trim()
      })
      .eq('id', id)

    setRewards(rewards.map(r => 
      r.id === id ? { ...r, name: editName.trim(), points: editPoints, emoji: editEmoji, description: editDescription.trim() } : r
    ).sort((a, b) => a.points - b.points))
    
    setEditingId(null)
  }

  const deleteReward = async (id: string) => {
    if (!confirm('このリワードを削除しますか？')) return

    await supabase
      .from('rewards')
      .delete()
      .eq('id', id)

    setRewards(rewards.filter(r => r.id !== id))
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
      <header className="bg-gradient-to-r from-purple-400 to-indigo-500 text-white px-5 pt-8 pb-5 rounded-b-3xl shadow-lg">
        <Link href="/home" className="flex items-center gap-2 text-purple-100 mb-3">
          <ArrowLeft size={20} />
          <span className="text-sm">戻る</span>
        </Link>
        <h1 className="text-xl font-bold">🎁 リワード管理</h1>
        <p className="text-purple-100 text-sm mt-1">リワードの追加・編集・削除</p>
      </header>

      <main className="px-4 py-5">
        {/* 新規追加フォーム */}
        <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
          <h2 className="font-bold text-gray-700 mb-3">➕ 新しいリワードを追加</h2>
          
          {/* 絵文字選択 */}
          <div className="mb-3">
            <p className="text-xs text-gray-500 mb-2">絵文字を選択</p>
            <div className="flex flex-wrap gap-2">
              {emojis.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => setNewEmoji(emoji)}
                  className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center transition-all ${
                    newEmoji === emoji 
                      ? 'bg-purple-100 ring-2 ring-purple-400' 
                      : 'bg-gray-100'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="リワード名"
              className="flex-1 p-3 rounded-xl border-2 border-gray-100 focus:border-purple-300 focus:outline-none text-sm"
            />
            <input
              type="number"
              value={newPoints}
              onChange={(e) => setNewPoints(Number(e.target.value))}
              className="w-20 p-3 rounded-xl border-2 border-gray-100 focus:border-purple-300 focus:outline-none text-sm text-center"
            />
            <span className="flex items-center text-gray-500 text-sm">pt</span>
          </div>

          <input
            type="text"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="説明（任意）"
            className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-purple-300 focus:outline-none text-sm mb-3"
          />

          <button
            onClick={addReward}
            disabled={!newName.trim() || adding}
            className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
              newName.trim() && !adding
                ? 'bg-gradient-to-r from-purple-400 to-indigo-500 text-white'
                : 'bg-gray-200 text-gray-400'
            }`}
          >
            <Plus size={18} />
            {adding ? '追加中...' : '追加する'}
          </button>
        </div>

        {/* リワード一覧 */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <h2 className="font-bold text-gray-700 mb-3">📋 リワード一覧</h2>
          
          {rewards.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-4">リワードがありません</p>
          ) : (
            <div className="space-y-2">
              {rewards.map(reward => (
                <div key={reward.id} className="p-3 bg-gray-50 rounded-xl">
                  {editingId === reward.id ? (
                    <div className="space-y-2">
                      {/* 絵文字選択 */}
                      <div className="flex flex-wrap gap-1">
                        {emojis.map(emoji => (
                          <button
                            key={emoji}
                            onClick={() => setEditEmoji(emoji)}
                            className={`w-8 h-8 rounded text-lg flex items-center justify-center ${
                              editEmoji === emoji 
                                ? 'bg-purple-100 ring-2 ring-purple-400' 
                                : 'bg-gray-100'
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 p-2 rounded-lg border-2 border-purple-300 focus:outline-none text-sm"
                        />
                        <input
                          type="number"
                          value={editPoints}
                          onChange={(e) => setEditPoints(Number(e.target.value))}
                          className="w-16 p-2 rounded-lg border-2 border-purple-300 focus:outline-none text-sm text-center"
                        />
                      </div>
                      <input
                        type="text"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="説明"
                        className="w-full p-2 rounded-lg border-2 border-purple-300 focus:outline-none text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveEdit(reward.id)}
                          className="flex-1 p-2 rounded-lg bg-purple-500 text-white font-bold flex items-center justify-center gap-1"
                        >
                          <Check size={16} /> 保存
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="flex-1 p-2 rounded-lg bg-gray-300 text-gray-600 font-bold flex items-center justify-center gap-1"
                        >
                          <X size={16} /> キャンセル
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{reward.emoji}</span>
                      <div className="flex-1">
                        <p className="font-medium text-gray-700">{reward.name}</p>
                        {reward.description && (
                          <p className="text-xs text-gray-500">{reward.description}</p>
                        )}
                      </div>
                      <span className="text-purple-600 font-bold">{reward.points}pt</span>
                      <button
                        onClick={() => startEdit(reward)}
                        className="p-2 rounded-lg bg-amber-100 text-amber-600"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => deleteReward(reward.id)}
                        className="p-2 rounded-lg bg-red-100 text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
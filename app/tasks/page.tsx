'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2, Edit2, Check, X } from 'lucide-react'

type Task = {
  id: string
  name: string
  points: number
  icon: string
}

export default function TasksPage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [newTaskName, setNewTaskName] = useState('')
  const [newTaskPoints, setNewTaskPoints] = useState(30)
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editPoints, setEditPoints] = useState(0)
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
        const { data: tasksData } = await supabase
          .from('housework_tasks')
          .select('*')
          .eq('house_id', profileData.house_id)
          .order('created_at', { ascending: true })
        
        if (tasksData) {
          setTasks(tasksData)
        }
      }
    }
    
    setLoading(false)
  }

  const addTask = async () => {
    if (!newTaskName.trim() || !profile?.house_id) return
    
    setAdding(true)

    const { data, error } = await supabase
      .from('housework_tasks')
      .insert({
        house_id: profile.house_id,
        name: newTaskName.trim(),
        points: newTaskPoints,
        icon: 'CheckCircle'
      })
      .select()
      .single()

    if (data) {
      setTasks([...tasks, data])
      setNewTaskName('')
      setNewTaskPoints(30)
    }
    
    setAdding(false)
  }

  const startEdit = (task: Task) => {
    setEditingId(task.id)
    setEditName(task.name)
    setEditPoints(task.points)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditName('')
    setEditPoints(0)
  }

  const saveEdit = async (id: string) => {
    if (!editName.trim()) return

    await supabase
      .from('housework_tasks')
      .update({ name: editName.trim(), points: editPoints })
      .eq('id', id)

    setTasks(tasks.map(t => 
      t.id === id ? { ...t, name: editName.trim(), points: editPoints } : t
    ))
    
    setEditingId(null)
  }

  const deleteTask = async (id: string) => {
    if (!confirm('このタスクを削除しますか？')) return

    await supabase
      .from('housework_tasks')
      .delete()
      .eq('id', id)

    setTasks(tasks.filter(t => t.id !== id))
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
      <header className="bg-gradient-to-r from-emerald-400 to-teal-500 text-white px-5 pt-8 pb-5 rounded-b-3xl shadow-lg">
        <Link href="/home" className="flex items-center gap-2 text-emerald-100 mb-3">
          <ArrowLeft size={20} />
          <span className="text-sm">戻る</span>
        </Link>
        <h1 className="text-xl font-bold">✨ 家事タスク管理</h1>
        <p className="text-emerald-100 text-sm mt-1">タスクの追加・編集・削除</p>
      </header>

      <main className="px-4 py-5">
        {/* 新規追加フォーム */}
        <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
          <h2 className="font-bold text-gray-700 mb-3">➕ 新しいタスクを追加</h2>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={newTaskName}
              onChange={(e) => setNewTaskName(e.target.value)}
              placeholder="タスク名"
              className="flex-1 p-3 rounded-xl border-2 border-gray-100 focus:border-emerald-300 focus:outline-none text-sm"
            />
            <input
              type="number"
              value={newTaskPoints}
              onChange={(e) => setNewTaskPoints(Number(e.target.value))}
              className="w-20 p-3 rounded-xl border-2 border-gray-100 focus:border-emerald-300 focus:outline-none text-sm text-center"
            />
            <span className="flex items-center text-gray-500 text-sm">pt</span>
          </div>
          <button
            onClick={addTask}
            disabled={!newTaskName.trim() || adding}
            className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
              newTaskName.trim() && !adding
                ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-white'
                : 'bg-gray-200 text-gray-400'
            }`}
          >
            <Plus size={18} />
            {adding ? '追加中...' : '追加する'}
          </button>
        </div>

        {/* タスク一覧 */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <h2 className="font-bold text-gray-700 mb-3">📋 タスク一覧</h2>
          
          {tasks.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-4">タスクがありません</p>
          ) : (
            <div className="space-y-2">
              {tasks.map(task => (
                <div key={task.id} className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl">
                  {editingId === task.id ? (
                    <>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 p-2 rounded-lg border-2 border-emerald-300 focus:outline-none text-sm"
                      />
                      <input
                        type="number"
                        value={editPoints}
                        onChange={(e) => setEditPoints(Number(e.target.value))}
                        className="w-16 p-2 rounded-lg border-2 border-emerald-300 focus:outline-none text-sm text-center"
                      />
                      <button
                        onClick={() => saveEdit(task.id)}
                        className="p-2 rounded-lg bg-emerald-500 text-white"
                      >
                        <Check size={16} />
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="p-2 rounded-lg bg-gray-300 text-gray-600"
                      >
                        <X size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="flex-1 font-medium text-gray-700">{task.name}</span>
                      <span className="text-emerald-600 font-bold">{task.points}pt</span>
                      <button
                        onClick={() => startEdit(task)}
                        className="p-2 rounded-lg bg-amber-100 text-amber-600"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => deleteTask(task.id)}
                        className="p-2 rounded-lg bg-red-100 text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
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
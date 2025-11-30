'use client'

import { Home, Sparkles, Gift } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function BottomNav() {
  const pathname = usePathname()

  const tabs = [
    { href: '/home', icon: Home, label: 'ホーム' },
    { href: '/action', icon: Sparkles, label: 'アクション' },
    { href: '/reward', icon: Gift, label: 'リワード' },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 shadow-lg rounded-t-2xl">
      <div className="flex justify-around py-2">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href
          const Icon = tab.icon
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center py-2 px-5 rounded-xl transition-all ${
                isActive ? 'text-amber-500' : 'text-gray-400'
              }`}
            >
              <div className={`p-2 rounded-lg transition-all ${isActive ? 'bg-amber-100' : ''}`}>
                <Icon size={22} />
              </div>
              <span className="text-xs font-bold mt-0.5">{tab.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
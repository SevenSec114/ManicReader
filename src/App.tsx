import { refreshChartTheme } from './highcharts'
import { useEffect, useState } from 'react'
import { Daily } from './components/Daily'
import { Period } from './components/Period'

type Theme = 'auto' | 'light' | 'dark'
type Tab = 'Daily' | 'Period'

export default function App() {
  const [tab, setTab] = useState<Tab>('Daily')
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('theme') as Theme) ?? 'auto')

  useEffect(() => {
    localStorage.setItem('theme', theme)
    const dark =
      theme === 'dark' ||
      (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.classList.toggle('dark', dark)
    refreshChartTheme()
  }, [theme])

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 dark:bg-[#141414] dark:text-gray-100">
      <header className="flex items-center justify-between bg-[#3874c8] px-4 py-1.5 text-white shadow">
        <span className="text-xl font-bold">ManicRead</span>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'auto' : 'light')}
            title={`Theme: ${theme}`}
            className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
          >
            {theme === 'dark' ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : theme === 'light' ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" />
              </svg>
            )}
          </button>
          <nav className="relative flex rounded-lg bg-white/15 p-0.5 text-sm">
            <span
              className={`absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] rounded-lg bg-white transition-all duration-200 ${tab === 'Daily' ? 'left-0.5' : 'left-[calc(50%+1px)]'
                }`}
            />
            {(['Daily', 'Period'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`relative z-10 w-20 rounded-lg py-1 text-center cursor-pointer transition-colors ${tab === t ? 'text-[#3874c8] font-medium' : 'text-white hover:bg-white/10'
                  }`}
              >
                {t}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col p-4">
        {tab === 'Daily' ? <Daily /> : <Period />}
      </main>
    </div>
  )
}

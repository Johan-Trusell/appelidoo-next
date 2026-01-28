'use client'

import { useState, useEffect } from 'react'
import { Rocket, Key, Loader2, CheckCircle, XCircle, Code, Sparkles } from 'lucide-react'

interface Project {
  id: string
  name: string
  description: string
  status: string
  code?: string
  spec?: any
  evaluation?: any
  iterations?: number
  totalCost?: number
}

interface BuildMessage {
  type: string
  phase?: string
  message?: string
  spec?: any
  code?: string
  lines?: number
  iteration?: number
  passed?: number
  total?: number
  allPassed?: boolean
  results?: any[]
  cost?: number
  totalCost?: string
  error?: string
  stack?: string
}

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [newProjectName, setNewProjectName] = useState('')
  const [newProjectDesc, setNewProjectDesc] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [isBuilding, setIsBuilding] = useState(false)
  const [buildMessages, setBuildMessages] = useState<BuildMessage[]>([])
  const [currentCode, setCurrentCode] = useState('')

  // Load API key from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('openai_api_key')
    if (saved) setApiKey(saved)
  }, [])

  // Save API key
  const saveApiKey = (key: string) => {
    setApiKey(key)
    if (key) localStorage.setItem('openai_api_key', key)
    else localStorage.removeItem('openai_api_key')
  }

  // Load projects
  useEffect(() => {
    fetch('/api/projects')
      .then(r => r.json())
      .then(setProjects)
      .catch(console.error)
  }, [])

  // Create project
  const createProject = async () => {
    if (!newProjectName.trim()) return
    setIsCreating(true)

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newProjectName,
          description: newProjectDesc
        })
      })
      const project = await res.json()
      setProjects(prev => [project, ...prev])
      setSelectedProject(project)
      setNewProjectName('')
      setNewProjectDesc('')
    } catch (e) {
      console.error(e)
    } finally {
      setIsCreating(false)
    }
  }

  // Build project
  const buildProject = async () => {
    if (!selectedProject || !apiKey || isBuilding) return
    setIsBuilding(true)
    setBuildMessages([])
    setCurrentCode('')

    try {
      const res = await fetch('/api/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: selectedProject.id,
          openaiApiKey: apiKey
        })
      })

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()

      while (reader) {
        const { done, value } = await reader.read()
        if (done) break

        const text = decoder.decode(value)
        const lines = text.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data: BuildMessage = JSON.parse(line.slice(6))
              setBuildMessages(prev => [...prev, data])

              if (data.code) {
                setCurrentCode(data.code)
              }

              if (data.type === 'complete' || data.type === 'error') {
                // Refresh project
                const updated = await fetch('/api/projects').then(r => r.json())
                setProjects(updated)
                const p = updated.find((p: Project) => p.id === selectedProject.id)
                if (p) setSelectedProject(p)
              }
            } catch (e) {}
          }
        }
      }
    } catch (e: any) {
      setBuildMessages(prev => [...prev, { type: 'error', error: e.message }])
    } finally {
      setIsBuilding(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-800 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="text-amber-400" />
            Appelidoo
          </h1>
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-slate-400" />
            <input
              type="password"
              value={apiKey}
              onChange={e => saveApiKey(e.target.value)}
              placeholder="OpenAI API Key"
              className="bg-slate-800 border border-slate-700 rounded px-3 py-1 text-sm w-48"
            />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4 flex gap-4 h-[calc(100vh-80px)]">
        {/* Sidebar - Projects */}
        <div className="w-80 flex flex-col gap-4">
          {/* New Project */}
          <div className="bg-slate-900 rounded-lg p-4 border border-slate-800">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <Rocket className="w-4 h-4" />
              New Project
            </h2>
            <input
              value={newProjectName}
              onChange={e => setNewProjectName(e.target.value)}
              placeholder="Project name"
              className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 mb-2"
            />
            <textarea
              value={newProjectDesc}
              onChange={e => setNewProjectDesc(e.target.value)}
              placeholder="What should it do?"
              className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 mb-2 h-20 resize-none"
            />
            <button
              onClick={createProject}
              disabled={isCreating || !newProjectName.trim()}
              className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 rounded py-2 font-medium"
            >
              {isCreating ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Create'}
            </button>
          </div>

          {/* Project List */}
          <div className="flex-1 overflow-auto">
            <h2 className="font-semibold mb-2 text-slate-400 text-sm">Projects</h2>
            <div className="space-y-2">
              {projects.map(project => (
                <button
                  key={project.id}
                  onClick={() => {
                    setSelectedProject(project)
                    if (project.code) setCurrentCode(project.code)
                    setBuildMessages([])
                  }}
                  className={`w-full text-left p-3 rounded-lg border transition ${
                    selectedProject?.id === project.id
                      ? 'bg-slate-800 border-green-500'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="font-medium">{project.name}</div>
                  <div className="text-sm text-slate-400 truncate">{project.description}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    {project.status === 'completed' && project.evaluation?.allPassed && (
                      <span className="text-green-400">All passed</span>
                    )}
                    {project.status === 'completed' && !project.evaluation?.allPassed && (
                      <span className="text-yellow-400">{project.evaluation?.passed}/{project.evaluation?.total} passed</span>
                    )}
                    {project.status === 'building' && <span className="text-blue-400">Building...</span>}
                    {project.status === 'created' && <span className="text-slate-500">Ready to build</span>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col gap-4">
          {selectedProject ? (
            <>
              {/* Project Header */}
              <div className="bg-slate-900 rounded-lg p-4 border border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">{selectedProject.name}</h2>
                  <p className="text-slate-400">{selectedProject.description}</p>
                </div>
                <button
                  onClick={buildProject}
                  disabled={isBuilding || !apiKey}
                  className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 rounded-lg px-6 py-2 font-medium flex items-center gap-2"
                >
                  {isBuilding ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Building...
                    </>
                  ) : (
                    <>
                      <Rocket className="w-4 h-4" />
                      Build with GPT-5.2
                    </>
                  )}
                </button>
              </div>

              {/* Build Messages */}
              {buildMessages.length > 0 && (
                <div className="bg-slate-900 rounded-lg p-4 border border-slate-800 max-h-60 overflow-auto">
                  <h3 className="font-semibold mb-2 text-sm text-slate-400">Build Log</h3>
                  <div className="space-y-1 text-sm font-mono">
                    {buildMessages.map((msg, i) => (
                      <div key={i} className={
                        msg.type === 'error' ? 'text-red-400' :
                        msg.type === 'complete' ? 'text-green-400' :
                        msg.type === 'phase' ? 'text-blue-400' :
                        'text-slate-300'
                      }>
                        {msg.type === 'phase' && `[${msg.phase?.toUpperCase()}] ${msg.message}`}
                        {msg.type === 'spec_complete' && `[SPEC] Created ${msg.spec?.requirements?.length} requirements`}
                        {msg.type === 'build_complete' && `[BUILD] Generated ${msg.lines} lines`}
                        {msg.type === 'eval_complete' && (
                          <span className={msg.allPassed ? 'text-green-400' : 'text-yellow-400'}>
                            [EVAL {msg.iteration}] {msg.passed}/{msg.total} passed {msg.allPassed && ''}
                          </span>
                        )}
                        {msg.type === 'fix_complete' && `[FIX ${msg.iteration}] Fixed to ${msg.lines} lines`}
                        {msg.type === 'complete' && `Done! ${msg.allPassed ? 'All passed' : ''} - $${msg.totalCost}`}
                        {msg.type === 'error' && `Error: ${msg.error}`}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Code Preview */}
              {currentCode && (
                <div className="flex-1 bg-slate-900 rounded-lg border border-slate-800 overflow-hidden flex flex-col">
                  <div className="p-2 border-b border-slate-800 flex items-center gap-2 text-sm text-slate-400">
                    <Code className="w-4 h-4" />
                    App.js - {currentCode.split('\n').length} lines
                  </div>
                  <pre className="flex-1 overflow-auto p-4 text-sm font-mono text-slate-300">
                    {currentCode}
                  </pre>
                </div>
              )}

              {/* No code yet */}
              {!currentCode && !isBuilding && (
                <div className="flex-1 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-center text-slate-500">
                  Click "Build with GPT-5.2" to generate code
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-center text-slate-500">
              Select or create a project to get started
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

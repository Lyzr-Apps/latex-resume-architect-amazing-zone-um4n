'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip'
import {
  RiDashboardLine,
  RiAddLine,
  RiHistoryLine,
  RiSettingsLine,
  RiUploadCloud2Line,
  RiLinksLine,
  RiEditLine,
  RiDeleteBinLine,
  RiFileCopyLine,
  RiCheckLine,
  RiAlertLine,
  RiArrowLeftLine,
  RiCodeLine,
  RiEyeLine,
  RiLoader4Line,
  RiSearchLine,
  RiFileTextLine,
  RiGridLine,
  RiListUnordered,
  RiSaveLine,
  RiSpeedLine,
  RiLightbulbLine,
  RiShieldCheckLine,
  RiMagicLine,
  RiFileDownloadLine,
  RiLayoutLine,
  RiFileCodeLine,
  RiInformationLine,
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiTimeLine,
  RiGraduationCapLine,
  RiBriefcaseLine,
  RiToolsLine,
  RiAwardLine,
  RiProjectorLine,
  RiUserLine,
  RiMenuFoldLine,
  RiMenuUnfoldLine,
} from 'react-icons/ri'

// ─── CONSTANTS ────────────────────────────────────────────────
const MANAGER_AGENT_ID = '699da418c9d1ec5e71789895'
const ATS_SCORER_AGENT_ID = '699da418878ad4c6b721311c'

const AGENT_INFO = [
  { id: MANAGER_AGENT_ID, name: 'Resume Generation Manager', purpose: 'Orchestrates parsing, enhancing, and LaTeX generation' },
  { id: '699da3e61581246eff69d31e', name: 'Profile Parser Agent', purpose: 'Extracts structured data from input' },
  { id: '699da3e67c54a9ee105c16d1', name: 'Content Enhancer Agent', purpose: 'Enhances bullet points and detects gaps' },
  { id: '699da3f5bb917835c88b2336', name: 'LaTeX Generator Agent', purpose: 'Generates compilable LaTeX code' },
  { id: ATS_SCORER_AGENT_ID, name: 'ATS Scorer Agent', purpose: 'Scores resume for ATS compatibility' },
]

const ROLES = ['Backend Engineer', 'Frontend Engineer', 'AI Engineer', 'Data Scientist', 'Full Stack Engineer', 'DevOps Engineer', 'Product Manager']
const TEMPLATES = [
  { id: 'minimal_faang', label: 'Minimal FAANG', desc: 'Clean, single-column layout favored by top tech companies' },
  { id: 'modern_clean', label: 'Modern Clean', desc: 'Two-column design with subtle accent colors' },
  { id: 'academic', label: 'Academic', desc: 'Traditional format for research and academic roles' },
]

const STORAGE_KEY = 'latex_resume_architect_history'

const THEME_VARS = {
  '--background': '0 0% 100%',
  '--foreground': '0 0% 9%',
  '--card': '0 0% 99%',
  '--card-foreground': '0 0% 9%',
  '--primary': '0 0% 9%',
  '--primary-foreground': '0 0% 98%',
  '--secondary': '0 0% 96%',
  '--secondary-foreground': '0 0% 9%',
  '--muted': '0 0% 94%',
  '--muted-foreground': '0 0% 45%',
  '--border': '0 0% 90%',
  '--destructive': '0 84% 60%',
  '--radius': '0.875rem',
  '--accent': '0 0% 96%',
  '--accent-foreground': '0 0% 9%',
  '--ring': '0 0% 9%',
  '--input': '0 0% 90%',
} as React.CSSProperties

// ─── TYPES ────────────────────────────────────────────────────
interface ExperienceBullet {
  text: string
  original: string
  enhanced: boolean
  flagged: boolean
  flag_reason: string
}

interface Experience {
  company: string
  title: string
  dates: string
  location: string
  bullets: ExperienceBullet[]
}

interface Education {
  institution: string
  degree: string
  dates: string
  gpa: string
  details: string
}

interface SkillCategory {
  category: string
  items: string[]
}

interface Project {
  name: string
  description: string
  technologies: string
  bullets: string[]
}

interface Certification {
  name: string
  issuer: string
  date: string
}

interface GapDetected {
  section: string
  message: string
}

interface ResumeData {
  summary: string
  experience: Experience[]
  education: Education[]
  skills: SkillCategory[]
  projects: Project[]
  certifications: Certification[]
  latex_code: string
  template_used: string
  gaps_detected: GapDetected[]
}

interface ATSSuggestion {
  section: string
  suggestion: string
  priority: string
}

interface ATSSectionScore {
  section: string
  score: number
  feedback: string
}

interface ATSResult {
  score: number
  missing_keywords: string[]
  present_keywords: string[]
  overused_buzzwords: string[]
  suggestions: ATSSuggestion[]
  section_scores: ATSSectionScore[]
}

interface SavedResume {
  id: string
  title: string
  role: string
  template: string
  resumeData: ResumeData
  latexCode: string
  atsScore: number | null
  atsResult: ATSResult | null
  createdAt: string
  updatedAt: string
}

type ViewType = 'dashboard' | 'create' | 'editor' | 'history'
type InputMethod = 'linkedin' | 'upload' | 'manual'
type EditorTab = 'summary' | 'experience' | 'education' | 'skills' | 'projects' | 'certifications'

// ─── SAMPLE DATA ──────────────────────────────────────────────
const SAMPLE_RESUME_DATA: ResumeData = {
  summary: 'Seasoned backend engineer with 6+ years of experience designing and scaling distributed systems at high-growth startups and Fortune 500 companies. Expert in Go, Python, and cloud-native architectures with a track record of reducing latency by 40% and increasing system throughput by 3x.',
  experience: [
    {
      company: 'Stripe',
      title: 'Senior Backend Engineer',
      dates: 'Jan 2022 - Present',
      location: 'San Francisco, CA',
      bullets: [
        { text: 'Architected and deployed a real-time payment reconciliation pipeline processing 2M+ transactions daily with 99.99% accuracy', original: 'Built payment processing system', enhanced: true, flagged: false, flag_reason: '' },
        { text: 'Led migration of monolithic API gateway to microservices architecture, reducing p99 latency from 450ms to 120ms', original: 'Migrated API to microservices', enhanced: true, flagged: false, flag_reason: '' },
        { text: 'Mentored team of 5 junior engineers through code reviews and architecture design sessions', original: 'Mentored junior engineers', enhanced: true, flagged: true, flag_reason: 'Consider adding measurable mentoring outcomes' },
      ],
    },
    {
      company: 'Datadog',
      title: 'Backend Engineer',
      dates: 'Jun 2019 - Dec 2021',
      location: 'New York, NY',
      bullets: [
        { text: 'Designed and implemented a custom metrics aggregation engine in Go, handling 500K events/second with sub-10ms processing time', original: 'Built metrics engine', enhanced: true, flagged: false, flag_reason: '' },
        { text: 'Optimized PostgreSQL query patterns and introduced connection pooling, reducing database costs by 35%', original: 'Optimized database queries', enhanced: true, flagged: false, flag_reason: '' },
      ],
    },
  ],
  education: [
    { institution: 'Stanford University', degree: 'M.S. Computer Science', dates: '2017 - 2019', gpa: '3.9/4.0', details: 'Focus on distributed systems and database internals' },
    { institution: 'UC Berkeley', degree: 'B.S. Computer Science', dates: '2013 - 2017', gpa: '3.7/4.0', details: 'Dean\'s List, ACM chapter president' },
  ],
  skills: [
    { category: 'Languages', items: ['Go', 'Python', 'TypeScript', 'Rust', 'SQL'] },
    { category: 'Infrastructure', items: ['Kubernetes', 'Docker', 'Terraform', 'AWS', 'GCP'] },
    { category: 'Databases', items: ['PostgreSQL', 'Redis', 'DynamoDB', 'Elasticsearch', 'Kafka'] },
    { category: 'Practices', items: ['CI/CD', 'TDD', 'System Design', 'Microservices', 'Event-Driven Architecture'] },
  ],
  projects: [
    { name: 'Distributed Task Queue', description: 'Open-source distributed task queue with exactly-once semantics', technologies: 'Go, Redis, gRPC', bullets: ['1.2K GitHub stars', 'Used by 3 companies in production', 'Handles 100K tasks/minute'] },
    { name: 'API Rate Limiter', description: 'Sliding window rate limiter library with Redis backend', technologies: 'Python, Redis, Lua', bullets: ['Published on PyPI with 50K+ downloads', 'Sub-millisecond overhead per request'] },
  ],
  certifications: [
    { name: 'AWS Solutions Architect - Professional', issuer: 'Amazon Web Services', date: '2023' },
    { name: 'Certified Kubernetes Administrator', issuer: 'CNCF', date: '2022' },
  ],
  latex_code: '\\documentclass[11pt,a4paper]{article}\n\\usepackage[margin=0.75in]{geometry}\n\\usepackage{enumitem}\n\\usepackage{titlesec}\n\\begin{document}\n\\begin{center}\n{\\Large\\textbf{John Doe}}\\\\\nSan Francisco, CA | john@email.com | github.com/johndoe\n\\end{center}\n\\section*{Summary}\nSeasoned backend engineer with 6+ years...\n\\section*{Experience}\n\\textbf{Senior Backend Engineer} \\hfill Stripe\\\\\n\\textit{Jan 2022 - Present} \\hfill San Francisco, CA\n\\begin{itemize}[leftmargin=*]\n\\item Architected real-time payment reconciliation...\n\\end{itemize}\n\\section*{Education}\n\\textbf{M.S. Computer Science} \\hfill Stanford University\\\\\n\\textit{2017 - 2019} \\hfill GPA: 3.9/4.0\n\\section*{Skills}\n\\textbf{Languages:} Go, Python, TypeScript, Rust, SQL\\\\\n\\textbf{Infrastructure:} Kubernetes, Docker, Terraform, AWS, GCP\n\\section*{Projects}\n\\textbf{Distributed Task Queue} -- Go, Redis, gRPC\\\\\nOpen-source distributed task queue with exactly-once semantics\n\\section*{Certifications}\nAWS Solutions Architect - Professional (2023)\\\\\nCertified Kubernetes Administrator (2022)\n\\end{document}',
  template_used: 'minimal_faang',
  gaps_detected: [
    { section: 'Experience', message: 'Consider adding metrics for team mentoring impact at Stripe' },
    { section: 'Projects', message: 'Adding links to repositories would strengthen this section' },
  ],
}

const SAMPLE_ATS_RESULT: ATSResult = {
  score: 82,
  missing_keywords: ['CI/CD pipelines', 'agile methodology', 'REST APIs', 'GraphQL', 'monitoring'],
  present_keywords: ['distributed systems', 'microservices', 'Kubernetes', 'Go', 'Python', 'PostgreSQL', 'Redis', 'AWS', 'Docker', 'Terraform'],
  overused_buzzwords: ['leveraged', 'synergy', 'cutting-edge'],
  suggestions: [
    { section: 'Summary', suggestion: 'Include specific mention of REST API and GraphQL experience', priority: 'high' },
    { section: 'Experience', suggestion: 'Add CI/CD pipeline achievements with measurable outcomes', priority: 'high' },
    { section: 'Skills', suggestion: 'Consider adding monitoring tools like Prometheus or Grafana', priority: 'medium' },
    { section: 'Projects', suggestion: 'Mention agile or scrum methodology if applicable', priority: 'low' },
  ],
  section_scores: [
    { section: 'Summary', score: 78, feedback: 'Good technical depth but could mention more role-specific technologies' },
    { section: 'Experience', score: 88, feedback: 'Strong quantified achievements. Consider adding more keyword variety' },
    { section: 'Skills', score: 85, feedback: 'Good coverage. Add monitoring and observability tools' },
    { section: 'Education', score: 90, feedback: 'Well structured with relevant details' },
    { section: 'Projects', score: 72, feedback: 'Add more context about scale and impact' },
  ],
}

const SAMPLE_HISTORY: SavedResume[] = [
  {
    id: 'sample-1',
    title: 'Backend Engineer - Stripe Application',
    role: 'Backend Engineer',
    template: 'minimal_faang',
    resumeData: SAMPLE_RESUME_DATA,
    latexCode: SAMPLE_RESUME_DATA.latex_code,
    atsScore: 82,
    atsResult: SAMPLE_ATS_RESULT,
    createdAt: '2025-02-20T10:30:00Z',
    updatedAt: '2025-02-20T11:15:00Z',
  },
  {
    id: 'sample-2',
    title: 'AI Engineer - OpenAI Application',
    role: 'AI Engineer',
    template: 'modern_clean',
    resumeData: SAMPLE_RESUME_DATA,
    latexCode: SAMPLE_RESUME_DATA.latex_code,
    atsScore: 75,
    atsResult: null,
    createdAt: '2025-02-18T14:20:00Z',
    updatedAt: '2025-02-18T14:20:00Z',
  },
  {
    id: 'sample-3',
    title: 'Full Stack - Meta Application',
    role: 'Full Stack Engineer',
    template: 'academic',
    resumeData: SAMPLE_RESUME_DATA,
    latexCode: SAMPLE_RESUME_DATA.latex_code,
    atsScore: null,
    atsResult: null,
    createdAt: '2025-02-15T09:00:00Z',
    updatedAt: '2025-02-15T09:00:00Z',
  },
]

// ─── HELPERS ──────────────────────────────────────────────────
function parseAgentResult(result: any): any {
  if (typeof result === 'string') {
    try {
      return JSON.parse(result)
    } catch {
      return result
    }
  }
  return result
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return dateStr
  }
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  return 'text-red-600'
}

function getScoreBg(score: number): string {
  if (score >= 80) return 'bg-green-50 border-green-200'
  if (score >= 60) return 'bg-yellow-50 border-yellow-200'
  return 'bg-red-50 border-red-200'
}

function getPriorityColor(priority: string): string {
  const p = priority?.toLowerCase() ?? ''
  if (p === 'high') return 'bg-red-100 text-red-700'
  if (p === 'medium') return 'bg-yellow-100 text-yellow-700'
  return 'bg-blue-100 text-blue-700'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ─── ERROR BOUNDARY ───────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── SCORE GAUGE ──────────────────────────────────────────────
function ScoreGauge({ score, size = 120 }: { score: number; size?: number }) {
  const radius = (size - 16) / 2
  const circumference = 2 * Math.PI * radius
  const filled = (score / 100) * circumference
  const strokeColor = score >= 80 ? '#16a34a' : score >= 60 ? '#ca8a04' : '#dc2626'

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(0 0% 90%)" strokeWidth="8" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={strokeColor} strokeWidth="8" strokeDasharray={circumference} strokeDashoffset={circumference - filled} strokeLinecap="round" className="transition-all duration-1000" />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-bold tracking-tight" style={{ color: strokeColor }}>{score}</span>
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Score</span>
      </div>
    </div>
  )
}

// ─── SIDEBAR ──────────────────────────────────────────────────
function Sidebar({ currentView, onNavigate, collapsed, onToggle }: {
  currentView: ViewType
  onNavigate: (view: ViewType) => void
  collapsed: boolean
  onToggle: () => void
}) {
  const items = [
    { view: 'dashboard' as ViewType, icon: RiDashboardLine, label: 'Dashboard' },
    { view: 'create' as ViewType, icon: RiAddLine, label: 'Create Resume' },
    { view: 'history' as ViewType, icon: RiHistoryLine, label: 'History' },
  ]

  return (
    <div className={`flex flex-col h-full bg-white/75 backdrop-blur-[16px] border-r border-border transition-all duration-300 ${collapsed ? 'w-16' : 'w-56'}`}>
      <div className="flex items-center justify-between p-4 border-b border-border">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <RiFileCodeLine className="w-5 h-5 text-foreground" />
            <span className="font-semibold text-sm tracking-tight">Resume Architect</span>
          </div>
        )}
        <button onClick={onToggle} className="p-1.5 rounded-md hover:bg-secondary transition-colors">
          {collapsed ? <RiMenuUnfoldLine className="w-4 h-4" /> : <RiMenuFoldLine className="w-4 h-4" />}
        </button>
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {items.map((item) => {
          const Icon = item.icon
          const active = currentView === item.view
          return (
            <TooltipProvider key={item.view} delayDuration={0}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={() => onNavigate(item.view)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}>
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && <span className="font-medium">{item.label}</span>}
                  </button>
                </TooltipTrigger>
                {collapsed && <TooltipContent side="right"><p>{item.label}</p></TooltipContent>}
              </Tooltip>
            </TooltipProvider>
          )
        })}
      </nav>
      <div className="p-3 border-t border-border">
        <TooltipProvider delayDuration={0}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-all`}>
                <RiSettingsLine className="w-4 h-4 flex-shrink-0" />
                {!collapsed && <span className="font-medium">Settings</span>}
              </button>
            </TooltipTrigger>
            {collapsed && <TooltipContent side="right"><p>Settings</p></TooltipContent>}
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  )
}

// ─── DASHBOARD VIEW ───────────────────────────────────────────
function DashboardView({ history, onCreateNew, onOpenResume, onDeleteResume, onDuplicateResume }: {
  history: SavedResume[]
  onCreateNew: () => void
  onOpenResume: (r: SavedResume) => void
  onDeleteResume: (id: string) => void
  onDuplicateResume: (r: SavedResume) => void
}) {
  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Build ATS-optimized LaTeX resumes powered by AI</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:row-span-2 border border-dashed border-border bg-card hover:shadow-md transition-shadow cursor-pointer group" onClick={onCreateNew}>
          <CardContent className="flex flex-col items-center justify-center h-full py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors">
              <RiAddLine className="w-8 h-8 text-foreground" />
            </div>
            <h3 className="text-lg font-semibold tracking-tight mb-2">Create New Resume</h3>
            <p className="text-sm text-muted-foreground max-w-[200px]">Upload your profile or paste content to generate a professional LaTeX resume</p>
          </CardContent>
        </Card>

        {history.length === 0 ? (
          <div className="lg:col-span-2 flex items-center justify-center">
            <Card className="w-full bg-card">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
                  <RiFileTextLine className="w-7 h-7 text-muted-foreground" />
                </div>
                <h3 className="text-base font-semibold mb-1">No resumes yet</h3>
                <p className="text-sm text-muted-foreground mb-4">Get started by creating your first resume</p>
                <Button onClick={onCreateNew} size="sm">
                  <RiAddLine className="w-4 h-4 mr-1.5" />
                  Create Resume
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            {history.slice(0, 4).map((resume) => (
              <Card key={resume.id} className="bg-card hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-sm font-semibold leading-tight line-clamp-2">{resume.title}</CardTitle>
                    {resume.atsScore != null && (
                      <Badge variant="outline" className={`text-xs flex-shrink-0 ml-2 ${getScoreBg(resume.atsScore)}`}>
                        {resume.atsScore}
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="text-xs mt-1">{formatDate(resume.createdAt)}</CardDescription>
                </CardHeader>
                <CardContent className="pb-3">
                  <div className="flex items-center gap-2 mb-3">
                    <Badge variant="secondary" className="text-xs">{resume.role}</Badge>
                    <Badge variant="outline" className="text-xs">{TEMPLATES.find(t => t.id === resume.template)?.label ?? resume.template}</Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" className="h-7 text-xs flex-1" onClick={() => onOpenResume(resume)}>
                      <RiEyeLine className="w-3.5 h-3.5 mr-1" />Open
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => onDuplicateResume(resume)}>
                      <RiFileCopyLine className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-destructive hover:text-destructive" onClick={() => onDeleteResume(resume.id)}>
                      <RiDeleteBinLine className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── CREATE VIEW ──────────────────────────────────────────────
function CreateView({ onGenerate, generating, generationStep, generationProgress }: {
  onGenerate: (inputMethod: InputMethod, content: string, role: string, template: string, assetIds?: string[]) => void
  generating: boolean
  generationStep: string
  generationProgress: number
}) {
  const [inputMethod, setInputMethod] = useState<InputMethod>('manual')
  const [linkedinUrl, setLinkedinUrl] = useState('')
  const [manualText, setManualText] = useState('')
  const [selectedRole, setSelectedRole] = useState('Backend Engineer')
  const [selectedTemplate, setSelectedTemplate] = useState('minimal_faang')
  const [uploadedFileName, setUploadedFileName] = useState('')
  const [uploadedAssetIds, setUploadedAssetIds] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (files: FileList | File[]) => {
    const file = files[0]
    if (!file) return
    setUploading(true)
    setUploadError('')
    try {
      const result = await uploadFiles(file)
      if (result.success && result.asset_ids.length > 0) {
        setUploadedFileName(file.name)
        setUploadedAssetIds(result.asset_ids)
      } else {
        setUploadError(result.error ?? 'Upload failed')
      }
    } catch {
      setUploadError('Upload failed. Please try again.')
    }
    setUploading(false)
  }

  const handleSubmit = () => {
    let content = ''
    if (inputMethod === 'linkedin') content = linkedinUrl
    else if (inputMethod === 'upload') content = uploadedFileName ? `Uploaded file: ${uploadedFileName}` : ''
    else content = manualText
    if (!content.trim()) return
    onGenerate(inputMethod, content, selectedRole, selectedTemplate, uploadedAssetIds.length > 0 ? uploadedAssetIds : undefined)
  }

  const isValid = inputMethod === 'linkedin' ? linkedinUrl.trim().length > 0 : inputMethod === 'upload' ? uploadedAssetIds.length > 0 : manualText.trim().length > 0

  if (generating) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <Card className="w-full max-w-lg bg-card">
          <CardContent className="py-12">
            <div className="text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center mx-auto">
                <RiLoader4Line className="w-8 h-8 text-foreground animate-spin" />
              </div>
              <div>
                <h3 className="text-lg font-semibold tracking-tight mb-1">Generating Your Resume</h3>
                <p className="text-sm text-muted-foreground">{generationStep}</p>
              </div>
              <div className="space-y-2 max-w-xs mx-auto">
                <Progress value={generationProgress} className="h-2" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span className={generationProgress >= 20 ? 'text-foreground font-medium' : ''}>Parsing</span>
                  <span className={generationProgress >= 50 ? 'text-foreground font-medium' : ''}>Enhancing</span>
                  <span className={generationProgress >= 80 ? 'text-foreground font-medium' : ''}>LaTeX</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 lg:p-8 max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Create Resume</h1>
          <p className="text-sm text-muted-foreground mt-1">Provide your profile information and configure your resume</p>
        </div>

        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-base">Profile Input</CardTitle>
            <CardDescription>Choose how you want to provide your information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Tabs value={inputMethod} onValueChange={(v) => setInputMethod(v as InputMethod)}>
              <TabsList className="w-full grid grid-cols-3">
                <TabsTrigger value="linkedin" className="text-xs gap-1.5"><RiLinksLine className="w-3.5 h-3.5" />LinkedIn URL</TabsTrigger>
                <TabsTrigger value="upload" className="text-xs gap-1.5"><RiUploadCloud2Line className="w-3.5 h-3.5" />PDF Upload</TabsTrigger>
                <TabsTrigger value="manual" className="text-xs gap-1.5"><RiEditLine className="w-3.5 h-3.5" />Manual Text</TabsTrigger>
              </TabsList>
              <TabsContent value="linkedin" className="mt-4 space-y-2">
                <Label htmlFor="linkedin-url">LinkedIn Profile URL</Label>
                <Input id="linkedin-url" type="url" placeholder="https://linkedin.com/in/your-profile" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
                <p className="text-xs text-muted-foreground">Enter your public LinkedIn profile URL for automatic parsing</p>
              </TabsContent>
              <TabsContent value="upload" className="mt-4 space-y-2">
                <Label>Upload Resume PDF</Label>
                <div className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${dragOver ? 'border-primary bg-primary/5' : 'border-border'}`} onDragOver={(e) => { e.preventDefault(); setDragOver(true) }} onDragLeave={() => setDragOver(false)} onDrop={(e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files.length) handleFileUpload(e.dataTransfer.files) }}>
                  {uploading ? (
                    <div className="flex flex-col items-center gap-2">
                      <RiLoader4Line className="w-8 h-8 text-muted-foreground animate-spin" />
                      <p className="text-sm text-muted-foreground">Uploading...</p>
                    </div>
                  ) : uploadedFileName ? (
                    <div className="flex flex-col items-center gap-2">
                      <RiCheckboxCircleLine className="w-8 h-8 text-green-600" />
                      <p className="text-sm font-medium">{uploadedFileName}</p>
                      <Button variant="ghost" size="sm" onClick={() => { setUploadedFileName(''); setUploadedAssetIds([]) }}>Remove</Button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <RiUploadCloud2Line className="w-8 h-8 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Drag and drop your PDF here, or</p>
                      <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>Browse Files</Button>
                      <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={(e) => { if (e.target.files?.length) handleFileUpload(e.target.files) }} />
                    </div>
                  )}
                </div>
                {uploadError && <p className="text-xs text-destructive flex items-center gap-1"><RiErrorWarningLine className="w-3.5 h-3.5" />{uploadError}</p>}
              </TabsContent>
              <TabsContent value="manual" className="mt-4 space-y-2">
                <Label htmlFor="manual-text">Profile Information</Label>
                <Textarea id="manual-text" placeholder={'Paste your resume or profile details here...\n\nInclude: Summary, Work Experience, Education, Skills, Projects, Certifications'} value={manualText} onChange={(e) => setManualText(e.target.value)} rows={12} className="font-mono text-xs" />
                <p className="text-xs text-muted-foreground">Include as much detail as possible for better results</p>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-base">Target Role</CardTitle>
            <CardDescription>Select the position you are applying for</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger>
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((role) => (
                  <SelectItem key={role} value={role}>{role}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-base">Template Style</CardTitle>
            <CardDescription>Choose a LaTeX template for your resume</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {TEMPLATES.map((tmpl) => (
                <button key={tmpl.id} onClick={() => setSelectedTemplate(tmpl.id)} className={`p-4 rounded-xl border-2 text-left transition-all ${selectedTemplate === tmpl.id ? 'border-primary bg-primary/5 shadow-sm' : 'border-border hover:border-muted-foreground/30'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <RiLayoutLine className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-semibold">{tmpl.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{tmpl.desc}</p>
                  {selectedTemplate === tmpl.id && <div className="mt-2 flex items-center gap-1 text-xs font-medium text-foreground"><RiCheckLine className="w-3.5 h-3.5" />Selected</div>}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Button onClick={handleSubmit} disabled={!isValid || generating} className="w-full h-12 text-sm font-semibold">
          <RiMagicLine className="w-4 h-4 mr-2" />
          Generate Resume
        </Button>
      </div>
    </div>
  )
}

// ─── EDITOR VIEW ──────────────────────────────────────────────
function EditorView({ resumeData, latexCode, atsResult, role, template, onScoreATS, scoringATS, onSaveVersion, onBack, onUpdateResumeData, onUpdateLatexCode }: {
  resumeData: ResumeData
  latexCode: string
  atsResult: ATSResult | null
  role: string
  template: string
  onScoreATS: () => void
  scoringATS: boolean
  onSaveVersion: () => void
  onBack: () => void
  onUpdateResumeData: (data: ResumeData) => void
  onUpdateLatexCode: (code: string) => void
}) {
  const [editorTab, setEditorTab] = useState<EditorTab>('summary')
  const [showATSPanel, setShowATSPanel] = useState(false)
  const [showLatex, setShowLatex] = useState(true)
  const [savedMsg, setSavedMsg] = useState('')
  const [editingSummary, setEditingSummary] = useState(resumeData?.summary ?? '')

  useEffect(() => {
    setEditingSummary(resumeData?.summary ?? '')
  }, [resumeData?.summary])

  const handleDownloadTex = () => {
    if (!latexCode) return
    const blob = new Blob([latexCode], { type: 'text/x-tex' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const safeRole = (role ?? 'resume').toLowerCase().replace(/\s+/g, '_')
    const safeTmpl = (template ?? 'default').toLowerCase().replace(/\s+/g, '_')
    a.download = `resume_${safeRole}_${safeTmpl}.tex`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleSave = () => {
    onSaveVersion()
    setSavedMsg('Version saved!')
    setTimeout(() => setSavedMsg(''), 3000)
  }

  const handleScoreATS = () => {
    onScoreATS()
    setShowATSPanel(true)
  }

  const experience = Array.isArray(resumeData?.experience) ? resumeData.experience : []
  const education = Array.isArray(resumeData?.education) ? resumeData.education : []
  const skills = Array.isArray(resumeData?.skills) ? resumeData.skills : []
  const projects = Array.isArray(resumeData?.projects) ? resumeData.projects : []
  const certifications = Array.isArray(resumeData?.certifications) ? resumeData.certifications : []
  const gaps = Array.isArray(resumeData?.gaps_detected) ? resumeData.gaps_detected : []

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-white/75 backdrop-blur-[16px]">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onBack} className="h-8 px-2">
            <RiArrowLeftLine className="w-4 h-4" />
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <h2 className="text-sm font-semibold">Resume Editor</h2>
          <Badge variant="secondary" className="text-xs">{role}</Badge>
          <Badge variant="outline" className="text-xs">{TEMPLATES.find(t => t.id === template)?.label ?? template}</Badge>
        </div>
        <div className="flex items-center gap-2">
          {savedMsg && <span className="text-xs text-green-600 font-medium flex items-center gap-1"><RiCheckLine className="w-3.5 h-3.5" />{savedMsg}</span>}
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handleScoreATS} disabled={scoringATS}>
            {scoringATS ? <RiLoader4Line className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <RiSpeedLine className="w-3.5 h-3.5 mr-1.5" />}
            Score ATS
          </Button>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handleDownloadTex}>
            <RiFileDownloadLine className="w-3.5 h-3.5 mr-1.5" />Download .tex
          </Button>
          <Button size="sm" className="h-8 text-xs" onClick={handleSave}>
            <RiSaveLine className="w-3.5 h-3.5 mr-1.5" />Save Version
          </Button>
        </div>
      </div>

      {/* Gap warnings */}
      {gaps.length > 0 && (
        <div className="px-4 py-2 border-b border-border bg-yellow-50/50">
          <div className="flex items-start gap-2">
            <RiAlertLine className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-xs font-semibold text-yellow-800 mb-1">Gaps Detected</p>
              <div className="flex flex-wrap gap-2">
                {gaps.map((gap, i) => (
                  <span key={i} className="text-xs text-yellow-700 bg-yellow-100 px-2 py-0.5 rounded-md">{gap?.section}: {gap?.message}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Split Pane */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT: Editor */}
        <div className="flex-1 flex flex-col overflow-hidden border-r border-border min-w-0">
          <Tabs value={editorTab} onValueChange={(v) => setEditorTab(v as EditorTab)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 pt-3">
              <TabsList className="w-full grid grid-cols-6 h-9">
                <TabsTrigger value="summary" className="text-xs gap-1"><RiUserLine className="w-3 h-3" />Summary</TabsTrigger>
                <TabsTrigger value="experience" className="text-xs gap-1"><RiBriefcaseLine className="w-3 h-3" />Work</TabsTrigger>
                <TabsTrigger value="education" className="text-xs gap-1"><RiGraduationCapLine className="w-3 h-3" />Edu</TabsTrigger>
                <TabsTrigger value="skills" className="text-xs gap-1"><RiToolsLine className="w-3 h-3" />Skills</TabsTrigger>
                <TabsTrigger value="projects" className="text-xs gap-1"><RiProjectorLine className="w-3 h-3" />Projects</TabsTrigger>
                <TabsTrigger value="certifications" className="text-xs gap-1"><RiAwardLine className="w-3 h-3" />Certs</TabsTrigger>
              </TabsList>
            </div>

            <ScrollArea className="flex-1 px-4 py-4">
              <TabsContent value="summary" className="mt-0 space-y-3">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Professional Summary</Label>
                <Textarea value={editingSummary} onChange={(e) => { setEditingSummary(e.target.value); onUpdateResumeData({ ...resumeData, summary: e.target.value }) }} rows={6} className="text-sm" />
              </TabsContent>

              <TabsContent value="experience" className="mt-0 space-y-4">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Work Experience</Label>
                {experience.map((exp, i) => (
                  <Card key={i} className="bg-card">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-sm">{exp?.title ?? 'Untitled'}</CardTitle>
                          <CardDescription className="text-xs">{exp?.company ?? ''} {exp?.location ? `| ${exp.location}` : ''}</CardDescription>
                        </div>
                        <Badge variant="outline" className="text-xs flex-shrink-0">{exp?.dates ?? ''}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {Array.isArray(exp?.bullets) && exp.bullets.map((bullet, j) => (
                        <div key={j} className={`p-3 rounded-lg border text-sm ${bullet?.flagged ? 'border-yellow-200 bg-yellow-50/50' : bullet?.enhanced ? 'border-green-200 bg-green-50/30' : 'border-border'}`}>
                          <p className="leading-relaxed">{bullet?.text ?? ''}</p>
                          {bullet?.enhanced && bullet?.original && bullet.original !== bullet.text && (
                            <div className="mt-2 pt-2 border-t border-border/50">
                              <p className="text-xs text-muted-foreground line-through">{bullet.original}</p>
                              <div className="flex items-center gap-1 mt-1">
                                <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Enhanced</Badge>
                                {bullet?.flagged && (
                                  <Badge className="text-[10px] px-1.5 py-0 bg-yellow-100 text-yellow-700 hover:bg-yellow-100">{bullet?.flag_reason ?? 'Review needed'}</Badge>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ))}
                {experience.length === 0 && <p className="text-sm text-muted-foreground italic">No experience data available</p>}
              </TabsContent>

              <TabsContent value="education" className="mt-0 space-y-4">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Education</Label>
                {education.map((edu, i) => (
                  <Card key={i} className="bg-card">
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between mb-1">
                        <div>
                          <p className="text-sm font-semibold">{edu?.degree ?? ''}</p>
                          <p className="text-xs text-muted-foreground">{edu?.institution ?? ''}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <Badge variant="outline" className="text-xs mb-1">{edu?.dates ?? ''}</Badge>
                          {edu?.gpa && <p className="text-xs text-muted-foreground">GPA: {edu.gpa}</p>}
                        </div>
                      </div>
                      {edu?.details && <p className="text-xs text-muted-foreground mt-2">{edu.details}</p>}
                    </CardContent>
                  </Card>
                ))}
                {education.length === 0 && <p className="text-sm text-muted-foreground italic">No education data available</p>}
              </TabsContent>

              <TabsContent value="skills" className="mt-0 space-y-4">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Skills</Label>
                {skills.map((cat, i) => (
                  <div key={i} className="space-y-2">
                    <p className="text-xs font-semibold">{cat?.category ?? 'Other'}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.isArray(cat?.items) && cat.items.map((skill, j) => (
                        <Badge key={j} variant="secondary" className="text-xs">{skill}</Badge>
                      ))}
                    </div>
                  </div>
                ))}
                {skills.length === 0 && <p className="text-sm text-muted-foreground italic">No skills data available</p>}
              </TabsContent>

              <TabsContent value="projects" className="mt-0 space-y-4">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Projects</Label>
                {projects.map((proj, i) => (
                  <Card key={i} className="bg-card">
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between mb-1">
                        <p className="text-sm font-semibold">{proj?.name ?? ''}</p>
                        {proj?.technologies && <Badge variant="outline" className="text-xs flex-shrink-0 ml-2">{proj.technologies}</Badge>}
                      </div>
                      {proj?.description && <p className="text-xs text-muted-foreground mb-2">{proj.description}</p>}
                      {Array.isArray(proj?.bullets) && proj.bullets.length > 0 && (
                        <ul className="space-y-1">
                          {proj.bullets.map((b, j) => (
                            <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                              <span className="mt-1.5 w-1 h-1 rounded-full bg-muted-foreground flex-shrink-0" />
                              {b}
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                ))}
                {projects.length === 0 && <p className="text-sm text-muted-foreground italic">No project data available</p>}
              </TabsContent>

              <TabsContent value="certifications" className="mt-0 space-y-4">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Certifications</Label>
                {certifications.map((cert, i) => (
                  <Card key={i} className="bg-card">
                    <CardContent className="py-3 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold">{cert?.name ?? ''}</p>
                        <p className="text-xs text-muted-foreground">{cert?.issuer ?? ''}</p>
                      </div>
                      <Badge variant="outline" className="text-xs">{cert?.date ?? ''}</Badge>
                    </CardContent>
                  </Card>
                ))}
                {certifications.length === 0 && <p className="text-sm text-muted-foreground italic">No certifications data available</p>}
              </TabsContent>
            </ScrollArea>
          </Tabs>
        </div>

        {/* RIGHT: LaTeX Preview */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <RiCodeLine className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-semibold">LaTeX Code</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { if (latexCode) { navigator.clipboard.writeText(latexCode) } }}>
                <RiFileCopyLine className="w-3.5 h-3.5 mr-1" />Copy
              </Button>
            </div>
          </div>
          <ScrollArea className="flex-1">
            <pre className="p-4 text-xs font-mono leading-relaxed text-muted-foreground whitespace-pre-wrap break-words">{latexCode || 'No LaTeX code generated yet.'}</pre>
          </ScrollArea>
        </div>
      </div>

      {/* ATS Panel */}
      <Sheet open={showATSPanel} onOpenChange={setShowATSPanel}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <RiShieldCheckLine className="w-5 h-5" />
              ATS Compatibility Report
            </SheetTitle>
            <SheetDescription>Analysis for {role} position</SheetDescription>
          </SheetHeader>
          {scoringATS ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <RiLoader4Line className="w-8 h-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Analyzing your resume...</p>
            </div>
          ) : atsResult ? (
            <div className="space-y-6 mt-6">
              <div className="flex justify-center">
                <ScoreGauge score={atsResult.score ?? 0} size={140} />
              </div>

              {/* Section Scores */}
              {Array.isArray(atsResult.section_scores) && atsResult.section_scores.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Section Scores</h4>
                  {atsResult.section_scores.map((ss, i) => (
                    <div key={i} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium">{ss?.section ?? ''}</span>
                        <span className={`text-xs font-semibold ${getScoreColor(ss?.score ?? 0)}`}>{ss?.score ?? 0}/100</span>
                      </div>
                      <Progress value={ss?.score ?? 0} className="h-1.5" />
                      {ss?.feedback && <p className="text-xs text-muted-foreground">{ss.feedback}</p>}
                    </div>
                  ))}
                </div>
              )}

              <Separator />

              {/* Present Keywords */}
              {Array.isArray(atsResult.present_keywords) && atsResult.present_keywords.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <RiCheckboxCircleLine className="w-3.5 h-3.5 text-green-600" />Present Keywords
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {atsResult.present_keywords.map((kw, i) => (
                      <Badge key={i} className="text-xs bg-green-100 text-green-700 hover:bg-green-100 border-green-200">{kw}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Missing Keywords */}
              {Array.isArray(atsResult.missing_keywords) && atsResult.missing_keywords.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <RiErrorWarningLine className="w-3.5 h-3.5 text-red-600" />Missing Keywords
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {atsResult.missing_keywords.map((kw, i) => (
                      <Badge key={i} className="text-xs bg-red-100 text-red-700 hover:bg-red-100 border-red-200">{kw}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Overused Buzzwords */}
              {Array.isArray(atsResult.overused_buzzwords) && atsResult.overused_buzzwords.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <RiAlertLine className="w-3.5 h-3.5 text-yellow-600" />Overused Buzzwords
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {atsResult.overused_buzzwords.map((bw, i) => (
                      <Badge key={i} className="text-xs bg-yellow-100 text-yellow-700 hover:bg-yellow-100 border-yellow-200">{bw}</Badge>
                    ))}
                  </div>
                </div>
              )}

              <Separator />

              {/* Suggestions */}
              {Array.isArray(atsResult.suggestions) && atsResult.suggestions.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <RiLightbulbLine className="w-3.5 h-3.5" />Suggestions
                  </h4>
                  {atsResult.suggestions.map((sug, i) => (
                    <div key={i} className="p-3 rounded-lg border border-border bg-card space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">{sug?.section ?? ''}</Badge>
                        <Badge className={`text-[10px] ${getPriorityColor(sug?.priority ?? '')}`}>{sug?.priority ?? ''}</Badge>
                      </div>
                      <p className="text-xs text-foreground leading-relaxed">{sug?.suggestion ?? ''}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 space-y-3">
              <RiSpeedLine className="w-8 h-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Click "Score ATS" to analyze your resume</p>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

// ─── HISTORY VIEW ─────────────────────────────────────────────
function HistoryView({ history, onOpenResume, onDeleteResume, onDuplicateResume }: {
  history: SavedResume[]
  onOpenResume: (r: SavedResume) => void
  onDeleteResume: (id: string) => void
  onDuplicateResume: (r: SavedResume) => void
}) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [searchQuery, setSearchQuery] = useState('')

  const filtered = history.filter((r) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (r.title?.toLowerCase().includes(q)) || (r.role?.toLowerCase().includes(q))
  })

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Resume History</h1>
          <p className="text-sm text-muted-foreground mt-1">{history.length} resume{history.length !== 1 ? 's' : ''} saved</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <RiSearchLine className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input placeholder="Search resumes..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-8 h-8 w-48 text-xs" />
          </div>
          <div className="flex items-center border border-border rounded-lg">
            <button onClick={() => setViewMode('grid')} className={`p-1.5 rounded-l-lg ${viewMode === 'grid' ? 'bg-secondary' : ''}`}>
              <RiGridLine className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => setViewMode('list')} className={`p-1.5 rounded-r-lg ${viewMode === 'list' ? 'bg-secondary' : ''}`}>
              <RiListUnordered className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="bg-card">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <RiFileTextLine className="w-10 h-10 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">{searchQuery ? 'No resumes match your search' : 'No saved resumes'}</p>
          </CardContent>
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((resume) => (
            <Card key={resume.id} className="bg-card hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-sm font-semibold leading-tight line-clamp-2">{resume.title}</CardTitle>
                  {resume.atsScore != null && (
                    <div className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md ${getScoreBg(resume.atsScore)}`}>
                      <RiShieldCheckLine className="w-3 h-3" />{resume.atsScore}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pb-3 space-y-3">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">{resume.role}</Badge>
                  <Badge variant="outline" className="text-xs">{TEMPLATES.find(t => t.id === resume.template)?.label ?? resume.template}</Badge>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <RiTimeLine className="w-3 h-3" />{formatDate(resume.createdAt)}
                </div>
                <div className="flex items-center gap-1 pt-1">
                  <Button variant="ghost" size="sm" className="h-7 text-xs flex-1" onClick={() => onOpenResume(resume)}>
                    <RiEyeLine className="w-3.5 h-3.5 mr-1" />Open
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => onDuplicateResume(resume)}>
                    <RiFileCopyLine className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-destructive hover:text-destructive" onClick={() => onDeleteResume(resume.id)}>
                    <RiDeleteBinLine className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((resume) => (
            <Card key={resume.id} className="bg-card hover:shadow-sm transition-shadow">
              <CardContent className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{resume.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-xs">{resume.role}</Badge>
                      <Badge variant="outline" className="text-xs">{TEMPLATES.find(t => t.id === resume.template)?.label ?? resume.template}</Badge>
                      <span className="text-xs text-muted-foreground">{formatDate(resume.createdAt)}</span>
                    </div>
                  </div>
                  {resume.atsScore != null && (
                    <div className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-md ${getScoreBg(resume.atsScore)}`}>
                      <RiShieldCheckLine className="w-3 h-3" />{resume.atsScore}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 ml-4">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => onOpenResume(resume)}>
                    <RiEyeLine className="w-3.5 h-3.5 mr-1" />Open
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => onDuplicateResume(resume)}>
                    <RiFileCopyLine className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-destructive hover:text-destructive" onClick={() => onDeleteResume(resume.id)}>
                    <RiDeleteBinLine className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── AGENT STATUS ─────────────────────────────────────────────
function AgentStatus({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <Card className="bg-card">
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <RiInformationLine className="w-3.5 h-3.5" />AI Agents
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="space-y-1.5">
          {AGENT_INFO.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
              <span className="text-xs truncate flex-1" title={agent.purpose}>{agent.name}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── MAIN PAGE ────────────────────────────────────────────────
export default function Page() {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [showSampleData, setShowSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Resume state
  const [resumeData, setResumeData] = useState<ResumeData | null>(null)
  const [latexCode, setLatexCode] = useState('')
  const [atsResult, setAtsResult] = useState<ATSResult | null>(null)
  const [currentRole, setCurrentRole] = useState('')
  const [currentTemplate, setCurrentTemplate] = useState('')

  // Generation state
  const [generating, setGenerating] = useState(false)
  const [generationStep, setGenerationStep] = useState('')
  const [generationProgress, setGenerationProgress] = useState(0)
  const [generationError, setGenerationError] = useState('')

  // ATS scoring state
  const [scoringATS, setScoringATS] = useState(false)

  // History state
  const [history, setHistory] = useState<SavedResume[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
        }
      }
    } catch {
      // ignore
    }
    setHistoryLoaded(true)
  }, [])

  // Save history to localStorage
  useEffect(() => {
    if (historyLoaded) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(history))
      } catch {
        // ignore
      }
    }
  }, [history, historyLoaded])

  // Display history (sample or real)
  const displayHistory = showSampleData ? SAMPLE_HISTORY : history

  // Generate resume
  const handleGenerate = useCallback(async (inputMethod: InputMethod, content: string, role: string, template: string, assetIds?: string[]) => {
    setGenerating(true)
    setGenerationError('')
    setGenerationStep('Parsing your profile...')
    setGenerationProgress(15)
    setCurrentRole(role)
    setCurrentTemplate(template)
    setActiveAgentId(MANAGER_AGENT_ID)

    const inputTypeMap: Record<InputMethod, string> = {
      linkedin: 'linkedin_url',
      upload: 'pdf_upload',
      manual: 'manual_text',
    }

    const message = `Input Type: ${inputTypeMap[inputMethod]}\nTarget Role: ${role}\nTemplate: ${template}\nInput Content: ${content}`

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setGenerationProgress((prev) => {
          if (prev < 30) { setGenerationStep('Parsing your profile...'); return prev + 2 }
          if (prev < 55) { setGenerationStep('Enhancing content and detecting gaps...'); return prev + 1.5 }
          if (prev < 80) { setGenerationStep('Generating LaTeX code...'); return prev + 1 }
          if (prev < 95) return prev + 0.5
          return prev
        })
      }, 500)

      const result = await callAIAgent(message, MANAGER_AGENT_ID, assetIds ? { assets: assetIds } : undefined)

      clearInterval(progressInterval)
      setGenerationProgress(100)
      setGenerationStep('Complete!')

      if (result.success) {
        const parsed = parseAgentResult(result?.response?.result)
        const data: ResumeData = {
          summary: parsed?.summary ?? '',
          experience: Array.isArray(parsed?.experience) ? parsed.experience : [],
          education: Array.isArray(parsed?.education) ? parsed.education : [],
          skills: Array.isArray(parsed?.skills) ? parsed.skills : [],
          projects: Array.isArray(parsed?.projects) ? parsed.projects : [],
          certifications: Array.isArray(parsed?.certifications) ? parsed.certifications : [],
          latex_code: parsed?.latex_code ?? '',
          template_used: parsed?.template_used ?? template,
          gaps_detected: Array.isArray(parsed?.gaps_detected) ? parsed.gaps_detected : [],
        }
        setResumeData(data)
        setLatexCode(data.latex_code)
        setAtsResult(null)

        setTimeout(() => {
          setGenerating(false)
          setCurrentView('editor')
        }, 500)
      } else {
        setGenerationError(result?.error ?? 'Resume generation failed. Please try again.')
        setGenerating(false)
      }
    } catch (err) {
      setGenerationError('An unexpected error occurred. Please try again.')
      setGenerating(false)
    }
    setActiveAgentId(null)
  }, [])

  // Score ATS
  const handleScoreATS = useCallback(async () => {
    if (!resumeData) return
    setScoringATS(true)
    setActiveAgentId(ATS_SCORER_AGENT_ID)

    const experience = Array.isArray(resumeData.experience) ? resumeData.experience : []
    const skills = Array.isArray(resumeData.skills) ? resumeData.skills : []
    const education = Array.isArray(resumeData.education) ? resumeData.education : []
    const projects = Array.isArray(resumeData.projects) ? resumeData.projects : []
    const certifications = Array.isArray(resumeData.certifications) ? resumeData.certifications : []

    const expText = experience.map(e => `${e?.title ?? ''} at ${e?.company ?? ''}: ${Array.isArray(e?.bullets) ? e.bullets.map(b => b?.text ?? '').join('; ') : ''}`).join('\n')
    const skillsText = skills.map(s => `${s?.category ?? ''}: ${Array.isArray(s?.items) ? s.items.join(', ') : ''}`).join('\n')
    const eduText = education.map(e => `${e?.degree ?? ''} from ${e?.institution ?? ''}`).join('\n')
    const projText = projects.map(p => `${p?.name ?? ''}: ${p?.description ?? ''}`).join('\n')
    const certText = certifications.map(c => `${c?.name ?? ''} by ${c?.issuer ?? ''}`).join('\n')

    const message = `Target Role: ${currentRole}\nResume Content:\nSummary: ${resumeData.summary ?? ''}\nExperience: ${expText}\nSkills: ${skillsText}\nEducation: ${eduText}\nProjects: ${projText}\nCertifications: ${certText}`

    try {
      const result = await callAIAgent(message, ATS_SCORER_AGENT_ID)
      if (result.success) {
        const parsed = parseAgentResult(result?.response?.result)
        const ats: ATSResult = {
          score: typeof parsed?.score === 'number' ? parsed.score : 0,
          missing_keywords: Array.isArray(parsed?.missing_keywords) ? parsed.missing_keywords : [],
          present_keywords: Array.isArray(parsed?.present_keywords) ? parsed.present_keywords : [],
          overused_buzzwords: Array.isArray(parsed?.overused_buzzwords) ? parsed.overused_buzzwords : [],
          suggestions: Array.isArray(parsed?.suggestions) ? parsed.suggestions : [],
          section_scores: Array.isArray(parsed?.section_scores) ? parsed.section_scores : [],
        }
        setAtsResult(ats)
      }
    } catch {
      // ATS scoring failed silently
    }
    setScoringATS(false)
    setActiveAgentId(null)
  }, [resumeData, currentRole])

  // Save version
  const handleSaveVersion = useCallback(() => {
    if (!resumeData) return
    const newResume: SavedResume = {
      id: generateId(),
      title: `${currentRole} Resume - ${TEMPLATES.find(t => t.id === currentTemplate)?.label ?? currentTemplate}`,
      role: currentRole,
      template: currentTemplate,
      resumeData: resumeData,
      latexCode: latexCode,
      atsScore: atsResult?.score ?? null,
      atsResult: atsResult,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setHistory((prev) => [newResume, ...prev])
  }, [resumeData, latexCode, atsResult, currentRole, currentTemplate])

  // Open saved resume
  const handleOpenResume = useCallback((r: SavedResume) => {
    setResumeData(r.resumeData)
    setLatexCode(r.latexCode ?? r.resumeData?.latex_code ?? '')
    setAtsResult(r.atsResult ?? null)
    setCurrentRole(r.role)
    setCurrentTemplate(r.template)
    setCurrentView('editor')
  }, [])

  // Delete resume
  const handleDeleteResume = useCallback((id: string) => {
    setHistory((prev) => prev.filter((r) => r.id !== id))
  }, [])

  // Duplicate resume
  const handleDuplicateResume = useCallback((r: SavedResume) => {
    const dup: SavedResume = {
      ...r,
      id: generateId(),
      title: `${r.title} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setHistory((prev) => [dup, ...prev])
  }, [])

  // Handle sample data for editor
  const effectiveResumeData = currentView === 'editor' && showSampleData && !resumeData ? SAMPLE_RESUME_DATA : resumeData
  const effectiveLatexCode = currentView === 'editor' && showSampleData && !latexCode ? SAMPLE_RESUME_DATA.latex_code : latexCode
  const effectiveATSResult = currentView === 'editor' && showSampleData && !atsResult ? SAMPLE_ATS_RESULT : atsResult
  const effectiveRole = currentView === 'editor' && showSampleData && !currentRole ? 'Backend Engineer' : currentRole
  const effectiveTemplate = currentView === 'editor' && showSampleData && !currentTemplate ? 'minimal_faang' : currentTemplate

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans flex" >
        {/* Sidebar */}
        <Sidebar currentView={currentView} onNavigate={(view) => { setCurrentView(view); setGenerationError('') }} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(prev => !prev)} />

        {/* Main area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top bar */}
          <header className="flex items-center justify-between px-6 py-3 border-b border-border bg-white/75 backdrop-blur-[16px]">
            <div className="text-xs text-muted-foreground">
              {currentView === 'dashboard' && 'Dashboard'}
              {currentView === 'create' && 'Create New Resume'}
              {currentView === 'editor' && 'Resume Editor'}
              {currentView === 'history' && 'Resume History'}
            </div>
            <div className="flex items-center gap-4">
              {generationError && (
                <span className="text-xs text-destructive flex items-center gap-1 max-w-xs truncate">
                  <RiErrorWarningLine className="w-3.5 h-3.5 flex-shrink-0" />{generationError}
                </span>
              )}
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
              </div>
            </div>
          </header>

          {/* Content */}
          <main className="flex-1 overflow-y-auto">
            {currentView === 'dashboard' && (
              <DashboardView
                history={displayHistory}
                onCreateNew={() => setCurrentView('create')}
                onOpenResume={handleOpenResume}
                onDeleteResume={handleDeleteResume}
                onDuplicateResume={handleDuplicateResume}
              />
            )}
            {currentView === 'create' && (
              <CreateView
                onGenerate={handleGenerate}
                generating={generating}
                generationStep={generationStep}
                generationProgress={generationProgress}
              />
            )}
            {currentView === 'editor' && effectiveResumeData && (
              <EditorView
                resumeData={effectiveResumeData}
                latexCode={effectiveLatexCode}
                atsResult={effectiveATSResult}
                role={effectiveRole}
                template={effectiveTemplate}
                onScoreATS={handleScoreATS}
                scoringATS={scoringATS}
                onSaveVersion={handleSaveVersion}
                onBack={() => setCurrentView('dashboard')}
                onUpdateResumeData={(data) => setResumeData(data)}
                onUpdateLatexCode={(code) => setLatexCode(code)}
              />
            )}
            {currentView === 'editor' && !effectiveResumeData && (
              <div className="flex-1 flex items-center justify-center p-8">
                <Card className="bg-card max-w-md w-full">
                  <CardContent className="py-12 text-center">
                    <RiFileTextLine className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-base font-semibold mb-2">No Resume Loaded</h3>
                    <p className="text-sm text-muted-foreground mb-4">Create a new resume or open one from your history</p>
                    <div className="flex items-center justify-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => setCurrentView('history')}>
                        <RiHistoryLine className="w-3.5 h-3.5 mr-1.5" />View History
                      </Button>
                      <Button size="sm" onClick={() => setCurrentView('create')}>
                        <RiAddLine className="w-3.5 h-3.5 mr-1.5" />Create New
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
            {currentView === 'history' && (
              <HistoryView
                history={displayHistory}
                onOpenResume={handleOpenResume}
                onDeleteResume={handleDeleteResume}
                onDuplicateResume={handleDuplicateResume}
              />
            )}
          </main>

          {/* Agent Status Footer */}
          <div className="border-t border-border px-4 py-2 bg-white/75 backdrop-blur-[16px]">
            <div className="flex items-center gap-4 overflow-x-auto">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex-shrink-0">Agents</span>
              {AGENT_INFO.map((agent) => (
                <div key={agent.id} className="flex items-center gap-1.5 flex-shrink-0">
                  <span className={`w-1.5 h-1.5 rounded-full ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/20'}`} />
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap" title={agent.purpose}>{agent.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}

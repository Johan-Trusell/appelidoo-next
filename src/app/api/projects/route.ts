import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET all projects
export async function GET() {
  const projects = await db.project.findMany({
    orderBy: { createdAt: 'desc' }
  })

  // Parse JSON strings back to objects
  const parsed = projects.map(p => ({
    ...p,
    spec: p.spec ? JSON.parse(p.spec) : null,
    evaluation: p.evaluation ? JSON.parse(p.evaluation) : null
  }))

  return NextResponse.json(parsed)
}

// POST create project
export async function POST(req: NextRequest) {
  const { name, description } = await req.json()

  if (!name) {
    return NextResponse.json({ error: 'Name required' }, { status: 400 })
  }

  const project = await db.project.create({
    data: {
      name,
      description: description || `A web app: ${name}`
    }
  })

  return NextResponse.json(project)
}

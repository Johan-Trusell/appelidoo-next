import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getOpenAI, buildSpec, buildCode, evalCode, fixCode } from '@/lib/openai'

export const runtime = 'nodejs'
export const maxDuration = 300 // 5 minutes max

export async function POST(req: NextRequest) {
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: any) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      try {
        const { projectId, openaiApiKey } = await req.json()

        if (!openaiApiKey) {
          send({ type: 'error', error: 'OpenAI API key required' })
          controller.close()
          return
        }

        const project = await db.project.findUnique({ where: { id: projectId } })
        if (!project) {
          send({ type: 'error', error: 'Project not found' })
          controller.close()
          return
        }

        const openai = getOpenAI(openaiApiKey)
        let totalCost = 0

        // Update status
        await db.project.update({
          where: { id: projectId },
          data: { status: 'building' }
        })

        // ==================== PHASE 1: SPEC ====================
        send({ type: 'phase', phase: 'spec', message: 'Creating specification...' })

        const specResult = await buildSpec(openai, project.name, project.description || '')
        totalCost += specResult.cost

        send({
          type: 'spec_complete',
          spec: specResult.spec,
          cost: specResult.cost
        })

        await db.project.update({
          where: { id: projectId },
          data: { spec: JSON.stringify(specResult.spec) }
        })

        // ==================== PHASE 2: BUILD ====================
        send({ type: 'phase', phase: 'build', message: 'GPT-5.2 generating code...' })

        const buildResult = await buildCode(openai, specResult.spec)
        totalCost += buildResult.cost

        send({
          type: 'build_complete',
          lines: buildResult.code.split('\n').length,
          cost: buildResult.cost
        })

        let code = buildResult.code

        // ==================== PHASE 3-5: EVAL/FIX LOOP ====================
        let iteration = 0
        let allPassed = false
        let lastEval: any = null
        const maxIterations = 3

        while (iteration < maxIterations && !allPassed) {
          iteration++

          // EVAL
          send({ type: 'phase', phase: 'eval', message: `Evaluating (${iteration}/${maxIterations})...` })

          const evalResult = await evalCode(openai, specResult.spec, code)
          totalCost += evalResult.cost
          lastEval = evalResult.evaluation

          allPassed = lastEval.allPassed || lastEval.passed === lastEval.total

          send({
            type: 'eval_complete',
            iteration,
            passed: lastEval.passed,
            total: lastEval.total,
            allPassed,
            results: lastEval.results,
            cost: evalResult.cost
          })

          if (allPassed || iteration >= maxIterations) break

          // FIX
          send({ type: 'phase', phase: 'fix', message: `Fixing (${iteration}/${maxIterations})...` })

          const fixResult = await fixCode(openai, code, lastEval)
          totalCost += fixResult.cost
          code = fixResult.code

          send({
            type: 'fix_complete',
            iteration,
            lines: code.split('\n').length,
            cost: fixResult.cost
          })
        }

        // ==================== SAVE ====================
        await db.project.update({
          where: { id: projectId },
          data: {
            status: 'completed',
            code,
            evaluation: JSON.stringify(lastEval),
            iterations: iteration,
            totalCost
          }
        })

        send({
          type: 'complete',
          success: true,
          code,
          allPassed,
          iterations: iteration,
          totalCost: totalCost.toFixed(4)
        })

      } catch (error: any) {
        console.error('[Build] Error:', error)
        send({
          type: 'error',
          error: error.message,
          stack: error.stack
        })
      } finally {
        controller.close()
      }
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}

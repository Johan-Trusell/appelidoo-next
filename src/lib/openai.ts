import OpenAI from 'openai'

export function getOpenAI(apiKey: string) {
  return new OpenAI({ apiKey })
}

// Build specification from project description
export async function buildSpec(openai: OpenAI, name: string, description: string) {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{
      role: 'user',
      content: `Spec for "${name}": ${description || ''}

Constraints: React only, no external libs, no backend, Tailwind CSS, single App.js.

Return JSON:
{"name":"${name}","description":"...","requirements":[{"id":"R1","requirement":"...","check":"..."}]}

5-6 requirements max. JSON only.`
    }],
    max_tokens: 1500,
    temperature: 0.5,
    response_format: { type: 'json_object' }
  })

  const cost = (response.usage?.prompt_tokens || 0) / 1_000_000 * 0.15 +
               (response.usage?.completion_tokens || 0) / 1_000_000 * 0.60

  return {
    spec: JSON.parse(response.choices[0]?.message?.content || '{}'),
    cost
  }
}

// Build code from specification using GPT-5.2
export async function buildCode(openai: OpenAI, spec: any) {
  const requirements = (spec.requirements || [])
    .map((r: any) => `[${r.id}] ${r.requirement}`)
    .join('\n')

  const prompt = `Build: ${spec.name} - ${spec.description}

Requirements:
${requirements}

Rules: React only (useState/useEffect/useRef/useCallback), NO other imports, Tailwind CSS, w-[500px] not w-500, useState for rendered data, useRef only for animation IDs.

Write COMPLETE working code. No placeholders. No comments like "// implement here". Real implementation.

Output code only, no markdown.`

  // Use GPT-5.2 via Responses API
  const response = await openai.responses.create({
    model: 'gpt-5.2',
    input: prompt,
    reasoning: { effort: 'medium' }
  })

  const inputTokens = response.usage?.input_tokens || 0
  const outputTokens = response.usage?.output_tokens || 0
  const cost = inputTokens / 1_000_000 * 2.50 + outputTokens / 1_000_000 * 10.00

  let code = (response.output_text || '').trim()
    .replace(/^```(?:jsx?|javascript|tsx?)?\s*\n?/i, '')
    .replace(/\n?```\s*$/i, '')
    .trim()

  if (!code.includes('import React')) {
    code = "import React, { useState, useEffect, useRef, useCallback } from 'react';\n\n" + code
  }
  if (!code.includes('export default')) {
    code += '\n\nexport default App;'
  }

  return { code, cost }
}

// Evaluate code against specification
export async function evalCode(openai: OpenAI, spec: any, code: string) {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{
      role: 'user',
      content: `Check this code against the requirements. Be STRICT.

REQUIREMENTS:
${(spec.requirements || []).map((r: any) => `[${r.id}] ${r.requirement}\n   Check: ${r.check}`).join('\n\n')}

CODE:
${code}

FAIL if: only comments, placeholder code, external imports, invalid Tailwind.
PASS only if clearly implemented with REAL code.

Return JSON:
{
  "results": [{ "id": "R1", "passed": true/false, "reason": "...", "fix": "..." }],
  "passed": 5,
  "total": 8,
  "allPassed": false
}
JSON only.`
    }],
    max_tokens: 4000,
    temperature: 0.3,
    response_format: { type: 'json_object' }
  })

  const cost = (response.usage?.prompt_tokens || 0) / 1_000_000 * 0.15 +
               (response.usage?.completion_tokens || 0) / 1_000_000 * 0.60

  return {
    evaluation: JSON.parse(response.choices[0]?.message?.content || '{}'),
    cost
  }
}

// Fix code based on evaluation
export async function fixCode(openai: OpenAI, code: string, evaluation: any) {
  const failed = (evaluation.results || [])
    .filter((r: any) => !r.passed)
    .map((r: any) => `[${r.id}] ${r.reason}\n   Fix: ${r.fix || 'Implement this'}`)
    .join('\n\n')

  const prompt = `Fix these issues:
${failed}

Current code:
${code}

Rules: React only, no other imports, Tailwind CSS, w-[500px] not w-500, useState for rendered data.
Write COMPLETE fixed code. No placeholders. Output code only.`

  const response = await openai.responses.create({
    model: 'gpt-5.2',
    input: prompt,
    reasoning: { effort: 'medium' }
  })

  const inputTokens = response.usage?.input_tokens || 0
  const outputTokens = response.usage?.output_tokens || 0
  const cost = inputTokens / 1_000_000 * 2.50 + outputTokens / 1_000_000 * 10.00

  let fixedCode = (response.output_text || '').trim()
    .replace(/^```(?:jsx?|javascript|tsx?)?\s*\n?/i, '')
    .replace(/\n?```\s*$/i, '')
    .trim()

  if (!fixedCode.includes('import React')) {
    fixedCode = "import React, { useState, useEffect, useRef, useCallback } from 'react';\n\n" + fixedCode
  }
  if (!fixedCode.includes('export default')) {
    fixedCode += '\n\nexport default App;'
  }

  return { code: fixedCode, cost }
}

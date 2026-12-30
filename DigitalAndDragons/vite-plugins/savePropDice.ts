import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import type { Plugin } from 'vite'

const FILE = resolve(import.meta.dirname, '../src/scene/propDiceConfig.ts')
const LIST = /(export const PROP_DICE: PropDie\[\] = \[\n)[\s\S]*?(^\])/m

const number = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(value * 1000) / 1000 : fallback

// One line of the list, without the settings that have their default value
const toLine = (die: Record<string, unknown>) => {
  if (!/^D(4|6|8|12|20)$/.test(String(die.type)) || !Array.isArray(die.position)) throw new Error('Not a die')

  const parts = [`type: '${die.type}'`, `position: [${number(die.position[0], 0)}, ${number(die.position[1], 0)}]`]
  for (const [key, fallback] of [['value', 1], ['turn', 0], ['hue', 0], ['scale', 1]] as const) {
    const value = number(die[key], fallback)
    if (value !== fallback) parts.push(`${key}: ${value}`)
  }
  if (die.blocks === false) parts.push('blocks: false')
  return `  { ${parts.join(', ')} },\n`
}

// Lets the prop dice menu save to propDiceConfig.ts. Only exists while running `npm run dev`
export const savePropDice = (): Plugin => ({
  name: 'save-prop-dice',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__save-prop-dice', async (request, response) => {
      try {
        // other websites can't send this type without permission
        if (request.method !== 'POST' || request.headers['content-type'] !== 'application/json') throw new Error('Not allowed')

        const chunks: Buffer[] = []
        for await (const chunk of request) chunks.push(chunk as Buffer)
        const lines = (JSON.parse(Buffer.concat(chunks).toString()) as Record<string, unknown>[]).map(toLine).join('')

        const code = await readFile(FILE, 'utf8')
        if (!LIST.test(code)) throw new Error('Could not find the PROP_DICE list')
        await writeFile(FILE, code.replace(LIST, (_, start: string, end: string) => start + lines + end))
        response.end('ok')
      }
      catch (error) {
        response.statusCode = 400
        response.end(String(error))
      }
    })
  },
})

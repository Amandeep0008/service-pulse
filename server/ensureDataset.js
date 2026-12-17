import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const file = new URL('../service-usage.json', import.meta.url)
const source = 'https://hiring.id8devhub.com/datasets/service-usage.json'
const expectedHash = 'b819e48538d09905f4a7a8b7c9cafab2da390ae0dc642480c698ec87220412c3'

async function ensureDataset() {
  if (existsSync(file)) return

  console.log('Downloading service-usage.json...')
  const response = await fetch(source, {
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(30000)
  })
  if (!response.ok) throw new Error('HTTP ' + response.status)

  const data = Buffer.from(await response.arrayBuffer())
  if (createHash('sha256').update(data).digest('hex') !== expectedHash) {
    throw new Error('The download differs from the verified dataset.')
  }

  // Exclusive creation protects a file added while the download was running.
  try {
    await writeFile(file, data, { flag: 'wx' })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
}

try {
  await ensureDataset()
} catch (error) {
  console.error('Dataset setup failed:', error.message)
  console.error('Retry or place the original service-usage.json in the project root.')
  process.exitCode = 1
}

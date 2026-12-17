import './server/index.js'
import { createServer } from 'vite'

try {
  const vite = await createServer({ server: { port: 5173, strictPort: true } })
  await vite.listen()
  vite.printUrls()
} catch (error) {
  console.error('Frontend could not start:', error.message)
  process.exit(1)
}

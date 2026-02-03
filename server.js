import express from 'express'
import axios from 'axios'
import cors from 'cors'
import path from 'path'
import ffmpeg from 'fluent-ffmpeg'
import ffmpegStatic from 'ffmpeg-static'

ffmpeg.setFfmpegPath(ffmpegStatic.path)

const app = express()

// Configure CORS to allow localhost:5173 (Vite dev server)
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5174'
  ]
}))

app.use(express.json())

// Proxy endpoint for images
app.get('/api/image', async (req, res) => {
  try {
    const imageUrl = req.query.url
    if (!imageUrl) {
      return res.status(400).json({ error: 'No URL provided' })
    }

    console.log('🔄 Fetching image...')

    const response = await axios.get(imageUrl, {
      responseType: 'arraybuffer',
      timeout: 30000,
      maxRedirects: 5,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'image/*,*/*',
        'Referer': 'https://www.sansekai.my.id/',
        'Origin': 'https://www.sansekai.my.id'
      }
    })

    const contentType = response.headers['content-type'] || 'image/jpeg'
    console.log('✅ Downloaded - Type:', contentType, 'Size:', response.data.length)
    
    // If HEIC, convert to JPEG using ffmpeg
    if (contentType.includes('heic') || imageUrl.includes('.heic')) {
      console.log('🔄 Converting HEIC to JPEG with ffmpeg...')
      
      return new Promise((resolve, reject) => {
        ffmpeg(response.data)
          .toFormat('jpeg')
          .on('end', () => {
            console.log('✅ Conversion complete')
          })
          .on('error', (err) => {
            console.log('⚠️ ffmpeg conversion failed:', err.message.substring(0, 50))
            // Fallback: send raw HEIC
            res.set('Content-Type', 'image/heic')
            res.set('Cache-Control', 'public, max-age=3600')
            res.set('Access-Control-Allow-Origin', '*')
            res.send(response.data)
            resolve()
          })
          .pipe(res, { end: true })
          .on('finish', () => {
            res.set('Content-Type', 'image/jpeg')
            res.set('Cache-Control', 'public, max-age=3600')
            res.set('Access-Control-Allow-Origin', '*')
            resolve()
          })
      })
    } else {
      // Serve other formats as-is
      res.set('Content-Type', contentType)
      res.set('Cache-Control', 'public, max-age=3600')
      res.set('Access-Control-Allow-Origin', '*')
      res.send(response.data)
    }
  } catch (error) {
    console.log('❌ ERROR -', error.message.substring(0, 50))
    res.status(error.response?.status || 500).json({ 
      error: error.message
    })
  }
})

const PORT = 3001
app.listen(PORT, () => {
  console.log(`Proxy server running on http://localhost:${PORT}`)
})

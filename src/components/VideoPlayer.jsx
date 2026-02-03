import { useState, useEffect } from 'react'
import axios from 'axios'
import './VideoPlayer.css'

function VideoPlayer({ book, onBack }) {
  const [streamUrl, setStreamUrl] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [episodes, setEpisodes] = useState([])
  const [currentEpisode, setCurrentEpisode] = useState(null)
  const [showNextNotif, setShowNextNotif] = useState(false)
  const [countdown, setCountdown] = useState(1)

  useEffect(() => {
    fetchStream()
  }, [book.bookId])

  const fetchStream = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Fetch all episodes from dramabox API
      console.log('Fetching episodes for bookId:', book.bookId)
      
      const episodeResponse = await axios.get(
        `https://api.sansekai.my.id/api/dramabox/allepisode?bookId=${book.bookId}`,
        { headers: { 'accept': '*/*' } }
      )

      console.log('Episode response:', episodeResponse.data)

      if (episodeResponse.data && Array.isArray(episodeResponse.data)) {
        const episodesList = episodeResponse.data
        setEpisodes(episodesList)
        
        if (episodesList.length > 0) {
          const firstEpisode = episodesList[0]
          setCurrentEpisode(firstEpisode)
          
          // Get stream URL for first episode
          await fetchStreamForEpisode(firstEpisode)
        }
      } else {
        throw new Error('Failed to load episodes')
      }
    } catch (err) {
      console.error('Fetch error:', err.message, err.response?.data)
      setError('Failed to load episodes. ' + (err.response?.data?.message || err.message))
    } finally {
      setLoading(false)
    }
  }

  const fetchStreamForEpisode = async (episode) => {
    try {
      setLoading(true)
      setShowNextNotif(false)
      
      console.log('Loading episode:', episode.chapterName)

      // Extract stream URL from dramabox episode data
      // Look for the default CDN with 720p video
      let streamUrl = null
      
      if (episode.cdnList && episode.cdnList.length > 0) {
        const defaultCdn = episode.cdnList.find(cdn => cdn.isDefault === 1) || episode.cdnList[0]
        
        if (defaultCdn.videoPathList && defaultCdn.videoPathList.length > 0) {
          // Find 720p or use first available
          const video720p = defaultCdn.videoPathList.find(v => v.quality === 720) || 
                           defaultCdn.videoPathList[0]
          streamUrl = video720p.videoPath
        }
      }
        
      if (streamUrl) {
        console.log('Found stream URL:', streamUrl)
        setStreamUrl(streamUrl)
        setCurrentEpisode(episode)
        setCountdown(1)
      } else {
        throw new Error('No stream URL found')
      }
    } catch (err) {
      console.error('Stream fetch error:', err.message)
      setError('Failed to load episode. ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleVideoEnded = () => {
    const currentIndex = episodes.findIndex(ep => ep.chapterId === currentEpisode?.chapterId)
    if (currentIndex !== -1 && currentIndex < episodes.length - 1) {
      setShowNextNotif(true)
      setCountdown(1)
      
      // Auto-play next episode after 10 seconds
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer)
            const nextEpisode = episodes[currentIndex + 1]
            fetchStreamForEpisode(nextEpisode)
            return 0
          }
          return prev - 1
        })
      }, 1000)
      
      return () => clearInterval(timer)
    }
  }

  return (
    <div className="video-player-container">
      <div className="player-header">
        <button className="back-btn" onClick={onBack}>← Back</button>
        <h2>{book.bookName}</h2>
      </div>

      <div className="player-main">
        <div className="player-section">
          <div className="player-content">
            {loading && (
              <div className="loading-spinner">
                <p>Loading stream...</p>
              </div>
            )}

            {error && (
              <div className="error-message">
                <p>⚠️ {error}</p>
                <button onClick={() => fetchStream()}>Retry</button>
              </div>
            )}

            {streamUrl && !loading && (
              <video
                src={streamUrl}
                className="video-element"
                controls
                autoPlay
                crossOrigin="anonymous"
                onEnded={handleVideoEnded}
              />
            )}

            {!loading && !error && !streamUrl && (
              <div className="no-stream">
                <p>No stream available</p>
              </div>
            )}
          </div>

          <div className="book-details">
            <h3>{book.bookName}</h3>
            <p className="author">by {book.protagonist}</p>
            <p className="abstract">{book.introduction}</p>
            <div className="meta-info">
              <span>📖 {episodes.length} Episodes</span>
              <span>📚 {book.bookName}</span>
              <span>✅ Available</span>
            </div>
          </div>
        </div>

        {showNextNotif && (
          <div className="next-episode-notif">
            <div className="notif-content">
              <h4>✨ Next Episode</h4>
              <p>Playing next episode in <span className="countdown">{countdown}s</span></p>
              <div className="notif-actions">
                <button className="skip-btn" onClick={() => {
                  const currentIndex = episodes.findIndex(ep => ep.chapterId === currentEpisode?.chapterId)
                  if (currentIndex < episodes.length - 1) {
                    fetchStreamForEpisode(episodes[currentIndex + 1])
                  }
                }}>Play Now</button>
                <button className="cancel-btn" onClick={() => setShowNextNotif(false)}>Cancel</button>
              </div>
            </div>
          </div>
        )}

        {episodes.length > 0 && (
          <div className="episodes-list">
            <h4>Episodes ({episodes.length})</h4>
            <div className="episodes-grid">
              {episodes.map((ep, idx) => (
                <button
                  key={idx}
                  className={`episode-btn ${currentEpisode?.chapterId === ep.chapterId ? 'active' : ''}`}
                  onClick={() => fetchStreamForEpisode(ep)}
                  title={ep.chapterName}
                >
                  {ep.chapterIndex + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default VideoPlayer

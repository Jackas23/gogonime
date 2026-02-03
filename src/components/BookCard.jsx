import './BookCard.css'
import { useState, useEffect } from 'react'

function BookCard({ book, onClick }) {
  const [retryCount, setRetryCount] = useState(0)

  const getCategoryTags = () => {
    try {
      // For search results (uses tagNames as string array)
      if (book.tagNames && Array.isArray(book.tagNames)) {
        return book.tagNames.slice(0, 2)
      }
      // For dramabox API (uses tags as string array)
      if (book.tags && Array.isArray(book.tags)) {
        return book.tags.slice(0, 2)
      }
      // For VIP (uses tagV3s as objects)
      if (book.tagV3s && Array.isArray(book.tagV3s)) {
        return book.tagV3s.slice(0, 2).map(t => t.tagName || t)
      }
      return []
    } catch {
      return []
    }
  }

  const getImageUrl = () => {
    // Search results use 'cover', dramabox uses 'coverWap'
    return book.cover || book.coverWap
  }

  const categories = getCategoryTags()
  const placeholderImage = `data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQwIiBoZWlnaHQ9IjM0MiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjQwIiBoZWlnaHQ9IjM0MiIgZmlsbD0iIzMzMzMzMyIvPjx0ZXh0IHg9IjEyMCIgeT0iMTcxIiBmb250LXNpemU9IjI0IiBmaWxsPSIjNjY2IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7wn5OIIEJvb2s8L3RleHQ+PC9zdmc+`
  
  const getProxyImageUrl = (url) => {
    if (!url) return placeholderImage
    // For dramabox, use direct JPG URLs without conversion
    return url
  }

  const handleImageError = (e) => {
    console.error(`❌ Image failed (attempt ${retryCount + 1}):`, book.book_name)
    
    // If HEIC format not supported, show placeholder
    if (retryCount < 2) {
      setTimeout(() => {
        setRetryCount(prev => prev + 1)
      }, 800 * (retryCount + 1))
    } else {
      e.target.src = placeholderImage
    }
  }

  return (
    <div className="book-card" onClick={onClick}>
      <div className="book-image-container">
        <img 
          key={`${book.bookId}-${retryCount}`}
          src={getProxyImageUrl(getImageUrl())} 
          alt={book.bookName}
          className="book-image"
          onError={handleImageError}
          onLoad={() => console.log('✅ Image loaded:', book.bookName)}
        />
        <div className="book-overlay">
          <button className="read-btn" onClick={(e) => {
            e.stopPropagation()
            onClick?.()
          }}>
            Watch Now
          </button>
        </div>
        <span className="chapter-count">Ch. {book.chapterCount}</span>
      </div>
      
      <div className="book-info">
        <h3 className="book-title" title={book.bookName}>{book.bookName}</h3>
        <p className="book-author">{book.protagonist}</p>
        
        <p className="book-abstract">{book.introduction?.substring(0, 80) || 'No description'}...</p>
        
        <div className="book-tags">
          {categories.map((cat, idx) => (
            <span key={idx} className="tag">{cat}</span>
          ))}
        </div>

        <div className="book-footer">
          <span className="language">📖 Ep. {book.chapterCount}</span>
          <span className="status">{book.isVip ? 'VIP' : 'Free'}</span>
        </div>
      </div>
    </div>
  )
}

export default BookCard

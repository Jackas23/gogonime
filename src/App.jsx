import { useEffect, useState } from 'react'
import axios from 'axios'
import './App.css'
import BookCard from './components/BookCard'
import VideoPlayer from './components/VideoPlayer'

function App() {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [selectedBook, setSelectedBook] = useState(null)
  const [activeTab, setActiveTab] = useState('latest') // 'latest', 'trending', 'vip', or 'search'
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (activeTab === 'latest') {
      setPage(0)
      fetchBooks(0)
    } else if (activeTab === 'trending') {
      fetchTrending()
    } else if (activeTab === 'vip') {
      fetchVip()
    }
  }, [activeTab])

  const fetchBooks = async (offset) => {
    try {
      setLoading(true)
      console.log('🔄 Fetching books from dramabox API...')
      const response = await axios.get(
        `https://api.sansekai.my.id/api/dramabox/latest`,
        { headers: { 'accept': '*/*' } }
      )
      
      console.log('📦 API Response:', response.data)
      // Dramabox returns data directly as array
      if (Array.isArray(response.data)) {
        console.log(`✅ Loaded ${response.data.length} books`)
        setBooks(response.data)
        setHasMore(false)
      } else if (response.data.data && Array.isArray(response.data.data)) {
        console.log(`✅ Loaded ${response.data.data.length} books`)
        setBooks(response.data.data)
        setHasMore(false)
      } else {
        console.warn('⚠️ Invalid response structure')
      }
      setError(null)
    } catch (err) {
      console.error('❌ Error fetching books:', err)
      setError('Failed to load books. Please try again later.')
    } finally {
      setLoading(false)
    }
  }

  const fetchTrending = async () => {
    try {
      setLoading(true)
      // dramabox has a dedicated trending endpoint
      const response = await axios.get(
        `https://api.sansekai.my.id/api/dramabox/trending`,
        { headers: { 'accept': '*/*' } }
      )
      
      // Dramabox returns data directly as array
      if (Array.isArray(response.data)) {
        setBooks(response.data)
        setHasMore(false)
      }
      setError(null)
    } catch (err) {
      console.error('❌ Error fetching trending:', err)
      setError('Failed to load trending. Please try again later.')
    } finally {
      setLoading(false)
    }
  }

  const fetchVip = async () => {
    try {
      setLoading(true)
      // dramabox VIP endpoint returns columns with nested booklists
      const response = await axios.get(
        `https://api.sansekai.my.id/api/dramabox/vip`,
        { headers: { 'accept': '*/*' } }
      )
      
      // VIP returns { columnVoList, watchHistory, bannerList, etc }
      // Extract books from all columns' bookLists
      if (response.data && response.data.columnVoList && Array.isArray(response.data.columnVoList)) {
        const allBooks = []
        response.data.columnVoList.forEach(column => {
          if (column.bookList && Array.isArray(column.bookList)) {
            allBooks.push(...column.bookList)
          }
        })
        console.log(`✅ Loaded ${allBooks.length} VIP books from ${response.data.columnVoList.length} columns`)
        setBooks(allBooks)
        setHasMore(false)
      } else if (Array.isArray(response.data)) {
        setBooks(response.data)
        setHasMore(false)
      } else {
        console.warn('⚠️ VIP response structure unexpected:', response.data)
        setBooks([])
      }
      setError(null)
    } catch (err) {
      console.error('❌ Error fetching VIP:', err)
      setError('Failed to load VIP. Please try again later.')
    } finally {
      setLoading(false)
    }
  }

  const fetchSearch = async (query) => {
    if (!query.trim()) {
      setBooks([])
      return
    }
    try {
      setLoading(true)
      console.log(`🔍 Searching for: ${query}`)
      const response = await axios.get(
        `https://api.sansekai.my.id/api/dramabox/search?query=${encodeURIComponent(query)}`,
        { headers: { 'accept': '*/*' } }
      )
      
      if (Array.isArray(response.data)) {
        console.log(`✅ Found ${response.data.length} results`)
        setBooks(response.data)
        setHasMore(false)
      } else {
        setBooks([])
      }
      setError(null)
    } catch (err) {
      console.error('❌ Error searching:', err)
      setError('Search failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e) => {
    const query = e.target.value
    setSearchQuery(query)
    if (activeTab === 'search') {
      fetchSearch(query)
    }
  }

  const loadMore = () => {
    const newOffset = page + 6
    setPage(newOffset)
    fetchBooks(newOffset)
  }

  if (selectedBook) {
    return <VideoPlayer book={selectedBook} onBack={() => setSelectedBook(null)} />
  }

  return (
    <div className="app">
      <header className="header">
        <h1>📚 Sansekai</h1>
        <p>Discover Latest Books & Trending Drama</p>
        <div className="search-container">
          <input 
            type="text"
            placeholder="Search dramas..."
            value={searchQuery}
            onChange={handleSearch}
            onFocus={() => setActiveTab('search')}
            className="search-input"
          />
        </div>
      </header>

      <div className="tabs">
        <button 
          className={`tab-btn ${activeTab === 'latest' ? 'active' : ''}`}
          onClick={() => setActiveTab('latest')}
        >
          Latest
        </button>
        <button 
          className={`tab-btn ${activeTab === 'trending' ? 'active' : ''}`}
          onClick={() => setActiveTab('trending')}
        >
          Trending
        </button>
        <button 
          className={`tab-btn ${activeTab === 'vip' ? 'active' : ''}`}
          onClick={() => setActiveTab('vip')}
        >
          VIP
        </button>
        {activeTab === 'search' && (
          <div className="search-results-label">
            Search Results {searchQuery && `for "${searchQuery}"`}
          </div>
        )}
      </div>

      {error && <div className="error">{error}</div>}

      <div className="books-grid">
        {books.map((book, idx) => (
          <BookCard 
            key={`${book.bookId}-${idx}`}
            book={book}
            onClick={() => setSelectedBook(book)}
          />
        ))}
      </div>

      {loading && <div className="loading">Loading books...</div>}

      {!loading && activeTab === 'latest' && hasMore && (
        <button className="load-more-btn" onClick={loadMore}>
          Load More Books
        </button>
      )}

      {!hasMore && books.length > 0 && activeTab === 'latest' && (
        <p className="end-message">No more books to load</p>
      )}
    </div>
  )
}

export default App

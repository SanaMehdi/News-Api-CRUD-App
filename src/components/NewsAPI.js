import React, { useState, useEffect, useCallback } from 'react';
import '../styles/NewsAPI.css';

const NewsAPI = () => {
  const [articles, setArticles] = useState([]);
  const [userArticles, setUserArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('technology');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    urlToImage: '',
    url: ''
  });
  const [editingId, setEditingId] = useState(null);

  const API_KEY = process.env.REACT_APP_NEWS_API_KEY || ''; // Set in project root: REACT_APP_NEWS_API_KEY=your_key
  const POST_ENDPOINT = process.env.REACT_APP_POST_ENDPOINT || ''; // Optional: backend endpoint to persist user-created articles

  // GET: Fetch news from News API
  const fetchNews = useCallback(async (query = 'technology') => {
    setLoading(true);
    setError(null);

    if (!API_KEY) {
      setError('No API key found. Create a `.env` file in the project root with `REACT_APP_NEWS_API_KEY=your_key` and restart the dev server.');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&sortBy=publishedAt&language=en&apiKey=${API_KEY}`
      );

      let data = null;
      try {
        data = await response.json();
      } catch (jsonErr) {
        // ignore JSON parse errors
      }

      if (!response.ok) {
        const message = (data && data.message) ? data.message : `HTTP ${response.status} ${response.statusText}`;
        throw new Error(message || 'Failed to fetch news. Please check your API key and network connection.');
      }

      setArticles((data && data.articles) ? data.articles.slice(0, 12) : []); // Limit to 12 articles
    } catch (err) {
      setError(err.message);
      console.error('Error fetching news:', err);
    } finally {
      setLoading(false);
    }
  }, [API_KEY]);

  useEffect(() => {
    fetchNews(searchQuery);
  }, [fetchNews, searchQuery]);

  // POST: Add new article to user articles (optionally POST to backend if REACT_APP_POST_ENDPOINT is set)
  const handleAddArticle = async (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      alert('Please enter article title');
      return;
    }

    const newArticle = {
      id: Date.now(),
      ...formData,
      publishedAt: new Date().toISOString(),
      isUserCreated: true
    };

    // If a backend POST endpoint is configured, try to persist there first
    if (POST_ENDPOINT) {
      try {
        const resp = await fetch(POST_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newArticle)
        });

        if (!resp.ok) {
          const errText = await resp.text().catch(() => resp.statusText || 'Unknown error');
          throw new Error(`Server responded ${resp.status}: ${errText}`);
        }

        const created = await resp.json().catch(() => newArticle);
        setUserArticles([created, ...userArticles]);
      } catch (err) {
        console.error('Failed to POST article to backend:', err);
        // Fallback: still add locally so user doesn't lose their input
        alert('Could not save article to server — saved locally instead.');
        setUserArticles([newArticle, ...userArticles]);
      }
    } else {
      // Local-only behaviour (no backend configured)
      setUserArticles([newArticle, ...userArticles]);
    }

    setFormData({
      title: '',
      description: '',
      urlToImage: '',
      url: ''
    });
  };

  // PUT: Update article
  const handleUpdateArticle = (e) => {
    e.preventDefault();
    
    if (editingId === null) return;

    setUserArticles(userArticles.map(article =>
      article.id === editingId
        ? {
            ...article,
            title: formData.title,
            description: formData.description,
            urlToImage: formData.urlToImage,
            url: formData.url
          }
        : article
    ));

    setEditingId(null);
    setFormData({
      title: '',
      description: '',
      urlToImage: '',
      url: ''
    });
  };

  // DELETE: Remove article
  const handleDeleteArticle = (id) => {
    if (window.confirm('Are you sure you want to delete this article?')) {
      setUserArticles(userArticles.filter(article => article.id !== id));
    }
  };

  // Start editing an article
  const handleEditArticle = (article) => {
    setEditingId(article.id);
    setFormData({
      title: article.title,
      description: article.description,
      urlToImage: article.urlToImage,
      url: article.url
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData({
      title: '',
      description: '',
      urlToImage: '',
      url: ''
    });
  };

  // Handle search
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      fetchNews(searchQuery);
    }
  };

  return (
    <div className="news-container">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <h1>📰 News & Article Manager</h1>
          <p>Fetch real news and manage articles with API operations</p>
        </div>
      </header>

      {/* Search Section */}
      <section className="search-section">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search for news (e.g., technology, sports, business)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          <button type="submit" className="search-btn">Search News</button>
        </form>
      </section>

      {/* Form Section for Adding/Editing Articles */}
      <section className="form-section">
        <div className="form-card">
          <h2>{editingId ? '✏️ Edit Article' : '➕ Add New Article'}</h2>
          <form onSubmit={editingId ? handleUpdateArticle : handleAddArticle}>
            <div className="form-group">
              <label>Title (Required)</label>
              <input
                type="text"
                placeholder="Enter article title..."
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="form-input"
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                placeholder="Enter article description..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="form-textarea"
                rows="4"
              ></textarea>
            </div>

            <div className="form-group">
              <label>Image URL</label>
              <input
                type="url"
                placeholder="https://example.com/image.jpg"
                value={formData.urlToImage}
                onChange={(e) => setFormData({ ...formData, urlToImage: e.target.value })}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label>Article URL</label>
              <input
                type="url"
                placeholder="https://example.com/article"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                className="form-input"
              />
            </div>

            <div className="form-buttons">
              <button type="submit" className="btn-submit">
                {editingId ? 'Update Article' : 'Add Article'}
              </button>
              {editingId && (
                <button type="button" className="btn-cancel" onClick={handleCancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* User Created Articles Section */}
      {userArticles.length > 0 && (
        <section className="articles-section">
          <div className="section-header">
            <h2>📝 Your Articles ({userArticles.length})</h2>
            <p className="section-subtitle">Articles you created - use PUT to edit, DELETE to remove</p>
          </div>

          <div className="articles-grid">
            {userArticles.map((article) => (
              <div key={article.id} className="article-card user-article">
                <div className="article-badge">User Created</div>
                {article.urlToImage && (
                  <img src={article.urlToImage} alt={article.title} className="article-image" />
                )}
                <div className="article-content">
                  <h3>{article.title}</h3>
                  <p className="article-description">{article.description}</p>
                  <div className="article-footer">
                    <small>
                      {new Date(article.publishedAt).toLocaleDateString()}
                    </small>
                    <div className="article-actions">
                      <button
                        className="btn-edit"
                        onClick={() => handleEditArticle(article)}
                        title="Edit article (PUT)"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => handleDeleteArticle(article.id)}
                        title="Delete article (DELETE)"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* News API Articles Section */}
      <section className="articles-section">
        <div className="section-header">
          <h2>🌐 Latest News from API (GET)</h2>
          <p className="section-subtitle">Real-time news fetched from NewsAPI.org</p>
        </div>

        {loading && <div className="loading">Loading news...</div>}
        {error && <div className="error-message">❌ {error}</div>}

        {!loading && !error && articles.length > 0 && (
          <div className="articles-grid">
            {articles.map((article, index) => (
              <div key={index} className="article-card">
                {article.urlToImage && (
                  <img src={article.urlToImage} alt={article.title} className="article-image" />
                )}
                <div className="article-content">
                  <h3>{article.title}</h3>
                  <p className="article-source">Source: {article.source.name}</p>
                  <p className="article-description">{article.description}</p>
                  <div className="article-footer">
                    <small>
                      {new Date(article.publishedAt).toLocaleDateString()}
                    </small>
                    <a href={article.url} target="_blank" rel="noopener noreferrer" className="btn-read-more">
                      Read More →
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && articles.length === 0 && (
          <div className="no-articles">No articles found. Try searching for a different topic!</div>
        )}
      </section>

      {/* Footer */}
      <footer className="footer">
        <p>Lab 09 - Web Engineering | API CRUD Operations Demo</p>
        <p>GET (Fetch), POST (Add), PUT (Update), DELETE (Remove)</p>
      </footer>
    </div>
  );
};

export default NewsAPI;

import { useState } from 'react'
import './App.css'

const API_KEY = import.meta.env.VITE_API_KEY
const MODEL = 'gemini-3.5-flash-lite'
function CopyBtn({ text }) {
  const [done, setDone] = useState(false)
  return (
    <button
      className={`copy-btn ${done ? 'copied' : ''}`}
      onClick={() => {
        navigator.clipboard.writeText(text)
        setDone(true)
        setTimeout(() => setDone(false), 1500)
      }}
    >
      {done ? '✓ Copied' : 'Copy'}
    </button>
  )
}

function parseJson(raw) {
  const cleaned = raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
  return JSON.parse(cleaned)
}

export default function App() {
  const [keyword, setKeyword] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function generate() {
    if (!keyword.trim() || loading) return

    if (!API_KEY) {
      setError('API key missing. Add VITE_API_KEY to .env and restart the dev server.')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': API_KEY,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Act as an SEO expert. For the keyword "${keyword.trim()}", return JSON exactly in this shape: {"titles":["5 SEO titles"],"metaDescription":"max 155 chars","slug":"url-slug"}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.8,
            },
          }),
        }
      )

      const data = await res.json()
      if (!res.ok) throw new Error(data.error?.message || `Error ${res.status}`)

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text
      if (!text) throw new Error('Empty response. Try another keyword.')

      const parsed = parseJson(text)
      if (!Array.isArray(parsed.titles)) throw new Error('Unexpected response format.')

      setResult(parsed)
    } catch (e) {
      setError(e.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="app">
      <header className="hero">
        <span className="badge">Powered by Gemini</span>
        <h1 className="title">
          <span className="grad">AI SEO</span> Generator
        </h1>
        <p className="subtitle">
          Enter one keyword and get SEO-ready titles, a meta description, and a clean URL slug.
        </p>
      </header>

      <div className="search">
        <input
          className="search-input"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && generate()}
          placeholder="Enter a keyword…  e.g. digital marketing"
        />
        <button className="search-btn" disabled={!keyword.trim() || loading} onClick={generate}>
          {loading ? <span className="spinner" /> : 'Generate'}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {loading && (
        <div className="results">
          <div className="card">
            <div className="skeleton" style={{ width: '42%' }} />
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" style={{ width: '72%' }} />
          </div>
        </div>
      )}

      {result && (
        <div className="results">
          <section className="card">
            <h3 className="card-title">
              Title ideas <span className="count">{result.titles.length}</span>
            </h3>
            {result.titles.map((t, i) => (
              <div className="row" key={i} style={{ animationDelay: `${i * 55}ms` }}>
                <span className="row-text">{t}</span>
                <CopyBtn text={t} />
              </div>
            ))}
          </section>

          <section className="card">
            <h3 className="card-title">Meta description</h3>
            <div className="row">
              <span className="row-text">{result.metaDescription}</span>
              <CopyBtn text={result.metaDescription} />
            </div>
          </section>

          <section className="card">
            <h3 className="card-title">URL slug</h3>
            <div className="row">
              <code className="slug">{result.slug}</code>
              <CopyBtn text={result.slug} />
            </div>
          </section>
        </div>
      )}

      <footer className="footer">Built with React + Gemini API</footer>
    </main>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, Bot, ChevronRight, CircleHelp, Clock3, Database, FileText, Link2, LoaderCircle, Menu, MoreHorizontal, Plus, Search, ShieldCheck, Sparkles, TriangleAlert, Upload, X } from 'lucide-react'
import './styles.css'

const tones = ['rose', 'gold', 'blue']
const initials = (value = '?') => value.split(/\s+/).map(word => word[0]).join('').slice(0, 2).toUpperCase()
const titleCase = (value = '') => value.charAt(0).toUpperCase() + value.slice(1)

function App() {
  const [query, setQuery] = useState('What is the starting price for Enterprise?')
  const [result, setResult] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [documentCount, setDocumentCount] = useState(0)
  const [documents, setDocuments] = useState([])
  const [uploading, setUploading] = useState(false)

  async function loadDocuments() {
    try {
      const response = await fetch('/api/documents')
      if (!response.ok) return
      const data = await response.json()
      setDocuments(data); setDocumentCount(data.length)
    } catch { /* The API error is shown when an action requires it. */ }
  }

  useEffect(() => { loadDocuments() }, [])

  const activeCluster = useMemo(() => result && (result.analysis.clusters.find(cluster => cluster.conflict) || result.analysis.clusters[0]), [result])
  const claims = useMemo(() => !result || !activeCluster ? [] : activeCluster.claims.map((claim, index) => {
    const source = result.evidence.find(item => item.id === claim.evidence_id)
    return source ? { ...source, ...claim, tone: tones[index % tones.length] } : null
  }).filter(Boolean), [result, activeCluster])
  const selected = claims.find(item => item.id === detail) || claims[0]

  async function doSearch() {
    if (query.trim().length < 3 || loading) return
    setLoading(true); setError(''); setResult(null)
    try {
      const response = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Analysis failed.')
      setResult(data)
      const cluster = data.analysis.clusters.find(item => item.conflict) || data.analysis.clusters[0]
      setDetail(cluster?.claims[0]?.evidence_id || null)
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  async function uploadDocument(event) {
    event.preventDefault()
    const form = event.currentTarget
    const payload = new FormData(form)
    if (!payload.get('document')?.name) return setError('Choose a document to upload.')
    setUploading(true); setError('')
    try {
      const response = await fetch('/api/documents', { method: 'POST', body: payload })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Upload failed.')
      await loadDocuments(); setModal('documents'); form.reset()
    } catch (err) { setError(err.message) } finally { setUploading(false) }
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">C</span><span>contra<span>RAG</span></span></div>
      <button className="new-query" onClick={() => { setResult(null); setError(''); setQuery('') }}><Plus size={16}/> New query <kbd>⌘ K</kbd></button>
      <nav><p className="nav-label">WORKSPACE</p><a className="nav-item active"><Search size={17}/> Explore</a><button className="nav-item nav-button" onClick={() => { loadDocuments(); setModal('documents') }}><FileText size={17}/> Documents <b>{documentCount}</b></button><button className="nav-item nav-button" onClick={() => setModal('source')}><Link2 size={17}/> Sources</button><a className="nav-item"><ShieldCheck size={17}/> Conflict rules</a></nav>
      <div className="sidebar-bottom"><a className="nav-item"><CircleHelp size={17}/> Help & docs</a><div className="user-row"><span className="avatar person">IM</span><div><strong>Inayat Memon</strong><small>Acme, Inc.</small></div><MoreHorizontal size={18}/></div></div>
    </aside>
    <main>
      <header className="topbar"><button className="mobile-menu"><Menu size={20}/></button><div className="breadcrumb"><span>Research</span><ChevronRight size={14}/><strong>Contradiction scan</strong></div><div className="top-actions"><span className={'api-status ' + (result?.analysis.mode === 'gemini' ? 'live' : '')}><i></i>{result?.analysis.mode === 'gemini' ? 'Gemini connected' : 'Local mode'}</span><button className="share" onClick={() => setModal('source')}>Add sources <Upload size={14}/></button></div></header>
      <section className="hero">
        <div className="eyebrow"><Sparkles size={14}/> CONTRADICTION-AWARE RETRIEVAL</div><h1>Evidence, <em>in tension.</em></h1><p>Explore what your knowledge base says — and where it disagrees.</p>
        <div className="search-box"><Search size={20}/><input aria-label="Research question" placeholder="Ask a question about your sources" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => event.key === 'Enter' && doSearch()}/><button onClick={doSearch} disabled={loading}>{loading ? <LoaderCircle className="spin" size={16}/> : <>Analyze <span>↵</span></>}</button></div>
        {!result && !error && <button className="seed-note" onClick={() => documentCount ? doSearch() : setModal('source')}><Database size={14}/> {documentCount ? `${documentCount} sources are ready to analyze` : 'Add sources to begin'}</button>}
        {error && <div className="inline-error"><TriangleAlert size={16}/>{error}</div>}
      </section>
      {result && <section className="results">
        <div className="results-head"><div><span className="result-kicker">ANALYSIS FOR</span><h2>{result.analysis.topic}</h2></div><div className="result-meta"><span><i className="pulse"></i> {claims.length} claims found</span><span className="divider"></span><span>across {result.evidence.length} sources</span></div></div>
        {activeCluster?.conflict && <div className="warning-card"><div className="warning-icon"><X size={19}/></div><div className="warning-copy"><div className="warning-title">Conflicting claims detected <span>{result.analysis.mode === 'gemini' ? 'Model analyzed' : 'Needs model review'}</span></div><p>{result.analysis.summary}</p></div></div>}
        <div className="evidence-head"><div><h3>Claim cluster <span>01</span></h3><p>{activeCluster?.label}</p></div><div className="cluster-tag"><span></span> {activeCluster?.conflict ? `${activeCluster.type.toUpperCase()} CONFLICT` : 'EVIDENCE CLUSTER'}</div></div>
        <div className="workspace-grid"><div className="claims-column"><div className="claim-track"></div>{claims.map(item => <button key={item.id} onClick={() => setDetail(item.id)} className={'claim-card ' + item.tone + (selected?.id === item.id ? ' selected' : '')}><div className="claim-top"><div className="source-identity"><span className={'avatar ' + item.tone}>{initials(item.source)}</span><div><strong>{item.source}</strong><small>{item.team} · {item.age}</small></div></div><div className="score">{item.score.toFixed(2)}</div></div><div className="claim-main"><span className="quote-mark">“</span><p>{item.claim}</p></div><div className="claim-foot"><span>{titleCase(item.authority)} authority · {item.author}</span><ChevronRight size={16}/></div></button>)}</div>
          <aside className="insight-panel"><div className="insight-title"><div><span className="panel-kicker">SYNTHESIS</span><h3>What we know</h3></div><button className="icon-button"><MoreHorizontal size={18}/></button></div><div className="recommendation"><span className="rec-icon"><ShieldCheck size={18}/></span><div><b>{result.analysis.recommendation?.claim || 'No recommendation'}</b><p>{result.analysis.recommendation?.rationale || result.analysis.summary}</p></div></div><div className="why"><h4>Why this source wins</h4><div className="why-row"><Clock3 size={15}/><span><b>Recency considered</b><small>{selected ? `Published ${selected.published_at}` : 'No selected source'}</small></span></div><div className="why-row"><ShieldCheck size={15}/><span><b>Authority weighted</b><small>Source metadata is applied deterministically</small></span></div><div className="why-row"><Bot size={15}/><span><b>{result.analysis.mode === 'gemini' ? 'Claim-level analysis' : 'Local retrieval preview'}</b><small>{result.analysis.mode === 'gemini' ? 'Evidence compared by Gemini' : 'Add GEMINI_API_KEY for semantic analysis'}</small></span></div></div><div className="source-rank"><div className="rank-head"><span>Source confidence</span><button>How we rank <CircleHelp size={13}/></button></div>{result.evidence.slice(0, 5).map((item, index) => <div className="rank-row" key={item.id}><span className={'rank-number ' + (index === 0 ? 'win' : '')}>{index + 1}</span><span className="rank-name">{item.source}</span><span className="rank-bar"><i style={{ width: `${item.confidence * 100}%` }}></i></span></div>)}</div><button className="view-all" onClick={() => { loadDocuments(); setModal('documents') }}>Manage sources <ArrowUpRight size={15}/></button></aside>
        </div>
      </section>}
    </main>
    {modal === 'source' && <div className="modal-backdrop" onMouseDown={() => setModal(null)}><section className="document-modal" onMouseDown={event => event.stopPropagation()}><div className="modal-header"><div><span className="panel-kicker">KNOWLEDGE BASE</span><h2>Add a source</h2></div><button className="icon-button" onClick={() => setModal(null)}><X size={19}/></button></div><p>Upload a document and give it provenance. Its text is extracted locally before Gemini embeds and analyzes it.</p><form onSubmit={uploadDocument}><label className="file-picker"><Upload size={19}/><span><b>Choose document</b><small>PDF, DOC, DOCX, TXT, MD, CSV, JSON · 5 MB max</small></span><input required name="document" type="file" accept=".pdf,.doc,.docx,.txt,.md,.csv,.json,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,text/csv,application/json"/></label><div className="form-grid"><label>Source<input required name="source" placeholder="e.g. Pricing policy"/></label><label>Team<input name="team" placeholder="e.g. Growth"/></label><label>Author<input name="author" placeholder="e.g. Jane Doe"/></label><label>Published date<input name="published_at" type="date"/></label><label>Authority<select name="authority" defaultValue="medium"><option value="high">High — official policy</option><option value="medium">Medium — internal guide</option><option value="low">Low — informal note</option></select></label></div><div className="modal-actions"><button type="button" onClick={() => setModal(null)}>Cancel</button><button className="upload-submit" disabled={uploading}>{uploading ? <><LoaderCircle className="spin" size={15}/> Indexing…</> : <><Upload size={15}/> Upload & index</>}</button></div></form></section></div>}
    {modal === 'documents' && <div className="modal-backdrop" onMouseDown={() => setModal(null)}><section className="document-modal documents-modal" onMouseDown={event => event.stopPropagation()}><div className="modal-header"><div><span className="panel-kicker">KNOWLEDGE BASE</span><h2>Documents</h2></div><button className="icon-button" onClick={() => setModal(null)}><X size={19}/></button></div><p>{documents.length ? `${documents.length} indexed document${documents.length === 1 ? '' : 's'} in this workspace.` : 'No documents have been added yet.'}</p><div className="document-list">{documents.map(document => <article className="document-row" key={document.id}><span className="document-icon"><FileText size={17}/></span><div><b>{document.title}</b><small>{document.source} · {document.team} · {titleCase(document.authority)} authority</small></div><time>{document.published_at}</time></article>)}</div><div className="modal-actions"><button type="button" onClick={() => setModal(null)}>Close</button><button className="upload-submit" onClick={() => setModal('source')}><Upload size={15}/> Add source</button></div></section></div>}
  </div>
}

createRoot(document.getElementById('root')).render(<App />)

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../utils/supabaseClient';

const STATUSES = [
  ['new', 'New'], ['contacted', 'Contacted'], ['quoted', 'Quoted'], ['won', 'Won'], ['lost', 'Lost'],
];

// Staff view of trade quote requests and other leads.
export function AdminLeads() {
  const [leads, setLeads] = useState([]);
  const [state, setState] = useState('loading');
  const [filter, setFilter] = useState('open');

  const load = useCallback(async () => {
    setState('loading');
    const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) { setState('error'); return; }
    setLeads(data || []);
    setState('ready');
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = async (id, patch) => {
    setLeads(prev => prev.map(l => l.id === id ? { ...l, ...patch } : l));
    const { error } = await supabase.from('leads').update(patch).eq('id', id);
    if (error) load();
  };

  const shown = leads.filter(l => filter === 'all' || (filter === 'open' ? ['new', 'contacted', 'quoted'].includes(l.status) : l.status === filter));
  const newCount = leads.filter(l => l.status === 'new').length;

  return (
    <section className="admin-leads">
      <h2>Leads and quote requests {newCount > 0 && <span className="lead-badge">{newCount} new</span>}</h2>
      <div className="lead-filters">
        {[['open', 'Open'], ['all', 'All'], ['won', 'Won'], ['lost', 'Lost']].map(([k, label]) => (
          <button key={k} type="button" className={filter === k ? 'active' : ''} onClick={() => setFilter(k)}>{label}</button>
        ))}
        <button type="button" onClick={load}>Refresh</button>
      </div>

      {state === 'loading' && <p>Loading</p>}
      {state === 'error' && <p role="alert">Could not load leads. Check that migration 010 has been run in Supabase.</p>}
      {state === 'ready' && shown.length === 0 && <p>No leads here yet.</p>}

      <div className="lead-list">
        {shown.map(l => (
          <article key={l.id} className={`lead-card lead-${l.status}`}>
            <header>
              <div>
                <h3>{l.name}{l.business_name ? `, ${l.business_name}` : ''}</h3>
                <p>{new Date(l.created_at).toLocaleString()}</p>
              </div>
              <select value={l.status} onChange={(e) => update(l.id, { status: e.target.value })} aria-label="Lead status">
                {STATUSES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              </select>
            </header>
            <p className="lead-contact">
              <a href={`tel:${l.phone}`}>{l.phone}</a>
              {l.email && <> <a href={`mailto:${l.email}`}>{l.email}</a></>}
              {' '}<a href={`https://wa.me/${l.phone.replace(/\D/g, '').replace(/^0/, '254')}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            </p>
            {l.items?.length > 0 && (
              <ul className="lead-items">
                {l.items.map((i, n) => <li key={i.id || n}>{i.quantity} x {i.name}</li>)}
              </ul>
            )}
            {l.message && <p className="lead-message">{l.message}</p>}
            <textarea
              defaultValue={l.staff_note || ''}
              placeholder="Internal note (price quoted, follow-up date)"
              maxLength={1000}
              rows={2}
              onBlur={(e) => { if (e.target.value !== (l.staff_note || '')) update(l.id, { staff_note: e.target.value }); }}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

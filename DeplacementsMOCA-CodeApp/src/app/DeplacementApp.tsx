import { useCallback, useEffect, useState } from 'react';
import './styles.css';
import { loadRepository } from './data';
import type { CurrentUser, Demande, DemandeDetail, Repository } from './data/types';
import { Icon } from './components/ui';
import { HomeScreen } from './screens/HomeScreen';
import { DemandeFormScreen } from './screens/DemandeFormScreen';
import { RecapScreen } from './screens/RecapScreen';

type View = { name: 'home' } | { name: 'form'; id?: string } | { name: 'recap'; id: string; justSaved?: boolean };

export function DeplacementApp() {
  const [repo, setRepo] = useState<Repository | null>(null);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [fatal, setFatal] = useState('');
  const [view, setView] = useState<View>({ name: 'home' });

  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [detail, setDetail] = useState<DemandeDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string>();

  useEffect(() => {
    (async () => {
      try {
        const r = await loadRepository();
        const u = await r.getCurrentUser();
        setRepo(r); setUser(u);
      } catch (e) { setFatal(e instanceof Error ? e.message : String(e)); }
    })();
  }, []);

  const refreshList = useCallback(async () => {
    if (!repo || !user) return;
    setLoadingList(true);
    try { setDemandes(await repo.listMesDemandes(user)); } catch (e) { setFatal(e instanceof Error ? e.message : String(e)); }
    finally { setLoadingList(false); }
  }, [repo, user]);

  useEffect(() => { refreshList(); }, [refreshList]);

  const openDetail = useCallback(async (id: string) => {
    if (!repo) return;
    setLoadingDetail(true); setDetailError(undefined);
    try { setDetail(await repo.getDemande(id)); } catch (e) { setDetail(null); setDetailError(e instanceof Error ? e.message : String(e)); }
    finally { setLoadingDetail(false); }
  }, [repo]);

  const go = (v: View) => { setView(v); window.scrollTo({ top: 0 }); if (v.name === 'recap') openDetail(v.id); if (v.name === 'form' && v.id) openDetail(v.id); if (v.name === 'form' && !v.id) setDetail(null); };

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => go({ name: 'home' })}>
          <span className="brand-mark"><Icon name="plane" size={18} /></span>
          <span>Déplacements <em>MOCA</em></span>
        </button>
        <nav className="topnav">
          <button className={view.name === 'home' ? 'active' : ''} onClick={() => { go({ name: 'home' }); refreshList(); }}>Mes demandes</button>
          <button className={view.name === 'form' && !view.id ? 'active' : ''} onClick={() => go({ name: 'form' })}>Nouvelle demande</button>
        </nav>
        {user && <span className="avatar" title={user.fullName}>{user.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}</span>}
      </header>

      <main className="content">
        {fatal ? (
          <div className="alert alert-danger"><Icon name="info" /> {fatal}</div>
        ) : !repo || !user ? (
          <div className="loading">Chargement…</div>
        ) : view.name === 'home' ? (
          <HomeScreen user={user} demandes={demandes} loading={loadingList} onNew={() => go({ name: 'form' })} onOpen={(id) => go({ name: 'recap', id })} />
        ) : view.name === 'form' ? (
          view.id && (loadingDetail || !detail) ? <div className="loading">Chargement…</div> : (
            <DemandeFormScreen key={view.id ?? 'new'} repo={repo} user={user} existing={view.id ? detail : null}
              onCancel={() => (view.id ? go({ name: 'recap', id: view.id }) : go({ name: 'home' }))}
              onSaved={(id) => { refreshList(); go({ name: 'recap', id, justSaved: true }); }} />
          )
        ) : (
          <RecapScreen detail={detail} loading={loadingDetail} error={detailError} justSaved={view.justSaved}
            onBack={() => go({ name: 'home' })} onEdit={() => go({ name: 'form', id: view.id })} />
        )}
      </main>
    </div>
  );
}

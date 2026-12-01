import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';

const STATUSES = [
  { key: 'PENDING', label: 'En attente', color: '#f59e0b' },
  { key: 'ACCEPTED', label: 'Acceptées', color: '#3b82f6' },
  { key: 'ON_DELIVERY', label: 'En livraison', color: '#6366f1'},
  { key: 'DELIVERED', label: 'Livrées', color: '#22c55e' },
  { key: 'CANCELLED', label: 'Annulées', color: '#ef4444' },
];
//les icones au format svg
const ICONS = {
  orders: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" /><path d="M9 8h6M9 12h6" /></>,
  money: <><circle cx="12" cy="12" r="9" /><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4" /></>,
  basket: <><path d="M5 9h14l-1.5 10h-11L5 9z" /><path d="M9 9l3-5 3 5" /></>,
  check: <path d="m5 12 5 5 9-10" />,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8" /></>,
  store: <><path d="M4 9l1.5-5h13L20 9" /><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9" /><path d="M5 12v8h14v-8" /></>,
  refresh: <><path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4" /><path d="M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
};
//afficher l'icon selon son nom  composant réutilisable
function Icon({ name, size = 22 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
         strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

// Compteur qui monte progressivement vers sa valeur (hook personnalisé)

function useCountUp(target, duration = 600) {
  const [value, setValue] = useState(0);
  const last = useRef(0);//useref conserve la derniere valeur du compteur
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      last.current = target;
      setValue(target);
      return undefined;
    }
    const from = last.current;
    const start = performance.now();
    let raf;
    //partie animé
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      //une fonction d'easing applique une accélération/décélération progressive à l'animation
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (target - from) * eased;
      last.current = next;
      setValue(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

//Custom Hook sert à déclencher les animations des graphiques et des barres
function useReveal() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setOn(true), 60);
    return () => clearTimeout(id);
  }, []);
  return on;
}

const money = (n) => `${Number(n).toFixed(2)} DT`;
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const initials = (name) =>
  (name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
//Key Performance Indicator, c'est-à-dire indicateur clé de performance
function Kpi({ icon, label, value, format, accent, hint, delay }) {
  const shown = useCountUp(value);
  return (
    <div className="st-kpi" style={{ '--accent': accent, '--d': `${delay}ms` }}>
      <div className="st-kpi-icon"><Icon name={icon} /></div>
      <div>
        <div className="st-kpi-value">{format(shown)}</div>
        <div className="st-kpi-label">{label}</div>
        {hint && <div className="st-kpi-hint">{hint}</div>}
      </div>
    </div>
  );
}

const R = 54;
const C = 2 * Math.PI * R;
//repartition des commandes
function Donut({ byStatus, total }) {
  const on = useReveal();
  let offset = 0;
  const segments = STATUSES.map((s) => {
    const n = byStatus[s.key] || 0;
    const len = total > 0 ? (n / total) * C : 0;
    const seg = { ...s, n, len, offset };
    offset += len;
    return seg;
  });

  return (
    <div className="st-donut-panel">
      <div className="st-donut-wrap">
        <svg viewBox="0 0 140 140" className="st-donut">
          <circle cx="70" cy="70" r={R} className="st-donut-track" />
          {segments.filter((s) => s.len > 0).map((s) => (
            <circle
              key={s.key}
              cx="70" cy="70" r={R} fill="none" stroke={s.color} strokeWidth="16"
              strokeDasharray={on ? `${s.len} ${C - s.len}` : `0 ${C}`}
              strokeDashoffset={-s.offset}
              transform="rotate(-90 70 70)"
              style={{ transition: 'stroke-dasharray .9s ease' }}
            />
          ))}
        </svg>
        <div className="st-donut-center">
          <strong>{total}</strong>
          <span>commande{total > 1 ? 's' : ''}</span>
        </div>
      </div>

      <ul className="st-legend">
        {segments.map((s) => (
          <li key={s.key}>
            <span className="st-dot" style={{ background: s.color }} />
            <span className="st-legend-label">{s.label}</span>
            <strong>{s.n}</strong>
            <span className="st-legend-pct">{total > 0 ? Math.round((s.n / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RankList({ rows, format, empty }) {
  const on = useReveal();
  const max = Math.max(...rows.map((r) => r.value), 0);

  if (rows.length === 0) return <p className="st-empty">{empty}</p>;

  return (
    <ul className="st-rank">
      {rows.map((r, i) => {
        const pct = max > 0 ? (r.value / max) * 100 : 0;
        const medal = r.value > 0 && i < 3 ? i + 1 : 0;
        return (
          <li key={r.id} className="st-rank-item" style={{ '--d': `${i * 70}ms` }}>
            <span className={`st-pos p${medal}`}>{i + 1}</span>
            <div className="st-rank-main">
              <div className="st-rank-top">
                <span className="st-rank-name">{r.name}</span>
                <span className="st-rank-value">{format(r.value)}</span>
              </div>
              <div className="st-bar"><span style={{ width: on ? `${pct}%` : '0%' }} /></div>
              {r.sub && <div className="st-rank-sub">{r.sub}</div>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Skeleton() {
  return (
    <>
      <div className="st-kpis">
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="st-kpi st-skel" />)}
      </div>
      <div className="st-grid">
        <div className="st-panel st-skel tall" />
        <div className="st-panel st-skel tall" />
      </div>
    </>
  );
}

export default function Stats() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [updated, setUpdated] = useState(null);

  const load = useCallback(async (manual = false) => {
    if (manual === true) setRefreshing(true);
    try {
      const { data } = await api.get('/superadmin/stats');
      setStats(data);
      setError('');
      setUpdated(new Date());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Chargement à l'ouverture, puis toutes les 30 secondes
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  let content = null;

  if (!stats) {
    content = error ? null : <Skeleton />;
  } else {
    const by = stats.by_status || {};
    const delivered = by.DELIVERED || 0;
    const cancelled = by.CANCELLED || 0;
    const pending = by.PENDING || 0;
    const total = stats.total_orders;
    const average = delivered > 0 ? stats.revenue / delivered : 0;
    const rate = total > 0 ? (delivered / total) * 100 : 0;
    const withSales = stats.restaurants.filter((r) => r.delivered_orders > 0).length;

    const restaurants = [...stats.restaurants]
      .sort((a, b) => b.revenue - a.revenue)
      .map((r) => ({
        id: r.id,
        name: r.name,
        value: r.revenue,
        sub: plural(r.delivered_orders, 'livraison'),
      }));

    const drivers = [...stats.drivers]
      .sort((a, b) => b.deliveries - a.deliveries)
      .map((d) => ({ id: d.id, name: d.name, value: d.deliveries }));

    content = (
      <>
        {pending > 0 && (
          <div className="st-alert">
            <Icon name="clock" size={20} />
            <span>
              <strong>{plural(pending, 'commande')}</strong> en attente d'un livreur.
            </span>
            <Link to="/orders">Voir les commandes</Link>
          </div>
        )}

        <div className="st-kpis">
          <Kpi icon="orders" label="Commandes" value={total} accent="#4338ca" delay={0}
               format={(v) => Math.round(v)} hint={`${pending} en attente`} />
          <Kpi icon="money" label="Chiffre d'affaires" value={stats.revenue} accent="#16a34a" delay={70}
               format={money} hint="Commandes livrées uniquement" />
          <Kpi icon="basket" label="Panier moyen" value={average} accent="#ea580c" delay={140}
               format={money} hint="Sur les commandes livrées" />
          <Kpi icon="check" label="Taux de livraison" value={rate} accent="#0ea5e9" delay={210}
               format={(v) => `${Math.round(v)} %`} hint={`${plural(cancelled, 'annulée')}`} />
          <Kpi icon="users" label="Clients" value={stats.clients} accent="#db2777" delay={280}
               format={(v) => Math.round(v)} />
          <Kpi icon="store" label="Restaurants" value={stats.restaurants.length} accent="#7c3aed" delay={350}
               format={(v) => Math.round(v)} hint={`${withSales} avec des livraisons`} />
        </div>

        <div className="st-grid">
          <section className="st-panel">
            <h3>Commandes par statut</h3>
            <Donut byStatus={by} total={total} />
          </section>

          <section className="st-panel">
            <h3>Restaurants</h3>
            <p className="st-panel-sub">Classés par chiffre d'affaires</p>
            <RankList rows={restaurants} format={money} empty="Aucun restaurant." />
          </section>

          <section className="st-panel st-span">
            <h3>Livreurs</h3>
            <p className="st-panel-sub">Classés par livraisons effectuées</p>
            <RankList rows={drivers} format={(n) => plural(n, 'livraison')} empty="Aucun livreur." />
          </section>
        </div>
      </>
    );
  }

  return (
    <div className="st-page">
      <div className="st-head">
        <div>
          <h1>Statistiques</h1>
          <p className="st-sub">
            Vue d'ensemble de la plateforme
            {updated ? ` · mis à jour à ${updated.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}
          </p>
        </div>
        <button className="st-refresh" onClick={() => load(true)} disabled={refreshing}>
          <span className={refreshing ? 'st-spin' : ''}><Icon name="refresh" size={18} /></span>
          Actualiser
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {content}
    </div>
  );
}
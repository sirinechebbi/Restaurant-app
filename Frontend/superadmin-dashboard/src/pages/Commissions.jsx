import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api';

const money = (n) => `${Number(n).toFixed(2)} DT`;

export default function Commissions() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/superadmin/commissions', { params: { year } });
      setData(res.data);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [year]);

  useEffect(() => { load(); }, [load]);

  if (!data) return <p>{error || 'Chargement...'}</p>;

  const rows = [...data.restaurants].sort((a, b) => b.commission - a.commission);
  const effective = data.totals.revenue > 0 ? (data.totals.commission / data.totals.revenue) * 100 : 0;

  return (
    <>
      <div className="com-head">
        <div>
          <h1>Commissions</h1>
          <div className="com-sub">Calculées sur les commandes livrées de l'année choisie</div>
        </div>
        <label className="com-year">
          Année
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {data.years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="com-cards">
        <div className="com-card main">
          <div className="value">{money(data.totals.commission)}</div>
          <div className="label">Commission totale {data.year}</div>
        </div>
        <div className="com-card">
          <div className="value">{money(data.totals.revenue)}</div>
          <div className="label">Chiffre d'affaires des restaurants</div>
        </div>
        <div className="com-card">
          <div className="value">{data.totals.orders}</div>
          <div className="label">Commandes livrées</div>
        </div>
        <div className="com-card">
          <div className="value">{effective.toFixed(1)} %</div>
          <div className="label">Taux effectif moyen</div>
        </div>
      </div>

      <table className="com-table">
        <thead>
          <tr>
            <th>Restaurant</th>
            <th className="num">Taux actuel</th>
            <th className="num">Commandes livrées</th>
            <th className="num">Chiffre d'affaires</th>
            <th className="num">Commission</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan="5">Aucun restaurant.</td></tr>}
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.name}</td>
              <td className="num">{r.rate} %</td>
              <td className="num">{r.delivered_orders}</td>
              <td className="num">{money(r.revenue)}</td>
              <td className="num strong">{money(r.commission)}</td>
            </tr>
          ))}
          <tr className="total">
            <td>Total</td>
            <td></td>
            <td className="num">{data.totals.orders}</td>
            <td className="num">{money(data.totals.revenue)}</td>
            <td className="num">{money(data.totals.commission)}</td>
          </tr>
        </tbody>
      </table>

      <p className="com-note">
        Le taux de chaque restaurant se règle dans la page Restaurants. Un changement de taux ne concerne
        que les nouvelles commandes : les commandes déjà passées gardent leur taux d'origine.
      </p>
    </>
  );
}
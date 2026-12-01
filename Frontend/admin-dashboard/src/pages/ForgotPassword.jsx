import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import AuthShell, { AuthField, IconCheck, IconKey, IconLock, IconMail, Spinner } from '../AuthShell';

export default function ForgotPassword() {
  const [step, setStep] = useState(1); // 1 : email, 2 : code + nouveau mot de passe, 3 : terminé
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendCode(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      setInfo(data.message);
      setStep(2);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function reset(e) {
    e.preventDefault();
    setError('');
    if (password !== confirm) return setError('Les deux mots de passe ne sont pas identiques');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email: email.trim(), code: code.trim(), password });
      setStep(3);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const subtitle = {
    1: 'Saisis ton email : tu recevras un code de vérification.',
    2: 'Saisis le code reçu par email et choisis un nouveau mot de passe.',
    3: '',
  }[step];

  return (
    <AuthShell variant="admin" title={step === 3 ? 'C\'est fait !' : 'Mot de passe oublié'} subtitle={subtitle}>
      {error && <div className="auth-error" key={error}>{error}</div>}

      <div className="auth-step" key={step}>
        {step === 1 && (
          <form className="auth-form" onSubmit={sendCode}>
            <AuthField icon={IconMail} type="email" placeholder="Email" autoComplete="email"
                       value={email} onChange={(e) => setEmail(e.target.value)} required />
            <button className="auth-btn" disabled={loading}>
              {loading ? <><Spinner /> Envoi...</> : 'Envoyer le code'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form className="auth-form" onSubmit={reset}>
            {info && <div className="auth-success">{info}</div>}
            <AuthField icon={IconKey} placeholder="Code à 6 chiffres" maxLength={6} inputMode="numeric"
                       autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required />
            <AuthField icon={IconLock} type="password" placeholder="Nouveau mot de passe (6 caractères min.)"
                       minLength={6} autoComplete="new-password"
                       value={password} onChange={(e) => setPassword(e.target.value)} required />
            <AuthField icon={IconLock} type="password" placeholder="Confirmer le mot de passe"
                       autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            <button className="auth-btn" disabled={loading}>
              {loading ? <><Spinner /> Enregistrement...</> : 'Changer le mot de passe'}
            </button>
            <button type="button" className="auth-btn ghost" onClick={sendCode} disabled={loading}>
              Renvoyer le code
            </button>
            <p className="auth-hint">Pense à regarder dans tes spams. Attends une minute avant de redemander un code.</p>
          </form>
        )}

        {step === 3 && (
          <>
            <div className="auth-done"><IconCheck /></div>
            <p className="auth-sub" style={{ textAlign: 'center' }}>Mot de passe modifié. Tu peux te connecter.</p>
            <Link to="/login" className="auth-btn">Se connecter</Link>
          </>
        )}
      </div>

      {step !== 3 && (
        <p className="auth-link"><Link to="/login" className="auth-small">← Retour à la connexion</Link></p>
      )}
    </AuthShell>
  );
}
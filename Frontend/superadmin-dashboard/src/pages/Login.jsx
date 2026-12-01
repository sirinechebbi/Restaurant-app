import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { errorMessage } from '../api';
import AuthShell, { AuthField, IconLock, IconMail, Spinner } from '../AuthShell';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell variant="super" title="Connexion" subtitle="Accès réservé à l'administration de la plateforme">
      {error && <div className="auth-error" key={error}>{error}</div>}

      <form className="auth-form" onSubmit={handleSubmit}>
        <AuthField icon={IconMail} type="email" placeholder="Email" autoComplete="email"
                   value={email} onChange={(e) => setEmail(e.target.value)} required />
        <AuthField icon={IconLock} type="password" placeholder="Mot de passe" autoComplete="current-password"
                   value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button className="auth-btn" disabled={loading}>
          {loading ? <><Spinner /> Connexion...</> : 'Se connecter'}
        </button>
      </form>
    </AuthShell>
  );
}
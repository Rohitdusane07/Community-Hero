import { useState } from 'react';
import { Shield, Loader2, User, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../lib/auth';

type Mode = 'signin' | 'signup';

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }

    const result = mode === 'signin'
      ? await signIn(email, password)
      : await signUp(email, password, username.trim() || username);

    if (result.error) setError(result.error);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Hero side */}
      <div className="relative lg:w-1/2 flex items-center justify-center overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-8 lg:p-12">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(circle at 25% 30%, rgba(255,255,255,0.4) 0%, transparent 40%), radial-gradient(circle at 75% 70%, rgba(255,255,255,0.3) 0%, transparent 40%)',
        }} />
        <div className="absolute top-10 right-10 w-72 h-72 bg-brand-400/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-10 left-10 w-64 h-64 bg-accent-500/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '1.5s' }} />

        <div className="relative z-10 max-w-md text-white">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center ring-1 ring-white/30">
              <Shield className="w-8 h-8" />
            </div>
            <span className="text-2xl font-display font-bold tracking-tight">Community Hero</span>
          </div>

          <h1 className="text-4xl lg:text-5xl font-display font-bold leading-tight mb-4 animate-fade-in-up">
            Report. Resolve.<br /><span className="text-brand-200">Rebuild.</span>
          </h1>
          <p className="text-brand-100 text-lg leading-relaxed mb-10 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            AI-powered civic issue reporting that helps your community fix problems faster. Every report makes a difference.
          </p>

          <div className="space-y-4 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            {[
              { label: 'AI-Powered', text: 'Automatic issue categorization & severity' },
              { label: 'Real-Time', text: 'Track issues from report to resolution' },
              { label: 'Gamified', text: 'Earn points and climb the leaderboard' },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-4 bg-white/10 backdrop-blur-sm rounded-xl p-4 ring-1 ring-white/10">
                <div className="w-1 h-10 rounded-full bg-brand-300" />
                <div>
                  <div className="font-semibold text-sm">{f.label}</div>
                  <div className="text-brand-100 text-sm">{f.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Form side */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 lg:p-12 bg-ink-50 dark:bg-ink-950">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-3xl font-display font-bold text-ink-900 dark:text-white mb-2">
              {mode === 'signin' ? 'Welcome back' : 'Join the movement'}
            </h2>
            <p className="text-ink-500 dark:text-ink-400">
              {mode === 'signin' ? 'Sign in to continue making a difference.' : 'Create your account and start reporting issues.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="relative animate-fade-in">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
                <input
                  type="text"
                  required
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-field pl-12"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
              <input
                type="email"
                required
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field pl-12"
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field pl-12 pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 dark:hover:text-ink-300 transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {error && (
              <div className="animate-scale-in rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-4 text-sm text-red-700 dark:text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 text-base"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
                </>
              ) : (
                mode === 'signin' ? 'Sign In' : 'Create Account'
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-ink-500 dark:text-ink-400">
            {mode === 'signin' ? (
              <>Don't have an account?{' '}
                <button onClick={() => { setMode('signup'); setError(null); }} className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                  Sign up
                </button>
              </>
            ) : (
              <>Already have an account?{' '}
                <button onClick={() => { setMode('signin'); setError(null); }} className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                  Sign in
                </button>
              </>
            )}
          </div>

          <div className="mt-8 rounded-xl bg-brand-50 dark:bg-brand-900/20 border border-brand-100 dark:border-brand-900/40 p-4 text-sm text-brand-700 dark:text-brand-300">
            <span className="font-semibold">Tip:</span> Try signing up with any email — no confirmation required.
          </div>

          <div className="mt-12 flex items-center justify-center gap-1.5 text-xs text-ink-400 dark:text-ink-500">
            <span>Created with</span>
            <span className="font-semibold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent dark:from-blue-400 dark:via-purple-400 dark:to-pink-400">
              Gemini
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

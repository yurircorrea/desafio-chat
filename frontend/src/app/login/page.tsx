'use client';
import '@/i18n';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Cookies from 'js-cookie';
import Link from 'next/link';
import Lottie from 'lottie-react';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function Login() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const [is2FA, setIs2FA] = useState(false);
  const [twoFaCode, setTwoFaCode] = useState('');
  const [tempUserId, setTempUserId] = useState<number | null>(null);

  const [lottieBalloon, setLottieBalloon] = useState<any>(null);

  useEffect(() => {
    fetch('/animations/login.json')
      .then(res => res.json())
      .then(data => setLottieBalloon(data))
      .catch(() => console.log('Lottie local failed'));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await api.post('/login', { email, password });
      if (response.data.user?.two_factor_enabled && !response.data.token) {
        setTempUserId(response.data.user.id);
        setIs2FA(true); 
      } else if (response.data.token) {
        Cookies.set('token', response.data.token, { expires: 7 });
        router.push('/chat'); 
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Credenciais inválidas.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await api.post('/login/2fa', { user_id: tempUserId, code: twoFaCode });
      Cookies.set('token', response.data.token, { expires: 7 });
      router.push('/chat'); 
    } catch (err: any) {
      setError(err.response?.data?.message || 'Código inválido. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  }; 

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900 p-4 transition-colors duration-300 relative">
      
      <div className="absolute top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>

      <div className="flex w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-800 transition-colors duration-300 animate-fade-in-up">
        
        <div className="hidden md:flex w-1/2 flex-col items-center justify-center bg-blue-50 dark:bg-gray-850 p-8 border-r border-gray-100 dark:border-gray-700">
          {lottieBalloon ? (
            <div className="w-72 h-72 opacity-90 mix-blend-multiply transition-opacity">
              <Lottie animationData={lottieBalloon} loop={true} />
            </div>
          ) : (
             <span className="text-8xl animate-bounce">💬</span>
          )}
          <h3 className="mt-6 text-2xl font-bold text-blue-600 dark:text-blue-400">{t('login.welcome')}</h3>
          <p className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
            {t('login.subtitle')}
          </p>
        </div>

        <div className="w-full md:w-1/2 p-8 lg:p-12 flex flex-col justify-center">
          <h2 className="mb-8 text-3xl font-bold text-gray-800 dark:text-white opacity-0 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            {is2FA ? t('login.verification') : t('login.title')}
          </h2>
          
          {error && (
            <div className="mb-6 rounded-lg bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 p-4 text-sm text-red-700 dark:text-red-400 opacity-0 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              {error}
            </div>
          )}
          
          {!is2FA ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">{t('login.email')}</label>
                <input
                  type="email"
                  placeholder="seu@email.com"
                  className="w-full rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3.5 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required disabled={isLoading}
                />
              </div>

              <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">{t('login.password')}</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  className="w-full rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3.5 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required disabled={isLoading}
                />
              </div>

              <div className="opacity-0 animate-fade-in-up pt-2" style={{ animationDelay: '0.4s' }}>
                <button type="submit" disabled={isLoading} className="w-full rounded-lg bg-blue-600 p-4 font-bold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-lg shadow-blue-500/30">
                  {isLoading ? t('login.connecting') : t('login.enter')}
                </button>
              </div>

              <p className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400 opacity-0 animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
                {t('login.no_account')} <Link href="/register" className="font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors">{t('login.create_here')}</Link>
              </p>
            </form>
          ) : (
            <form onSubmit={handleVerify2FA} className="space-y-5">
              <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-6">
                  {t('login.verify_desc')}
                </p>
                <input
                  type="text"
                  placeholder="000000"
                  maxLength={6}
                  className="w-full rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-4 text-center text-3xl tracking-[0.5em] font-mono text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, ''))}
                  required disabled={isLoading} autoFocus
                />
              </div>

              <div className="opacity-0 animate-fade-in-up pt-2" style={{ animationDelay: '0.3s' }}>
                <button type="submit" disabled={isLoading || twoFaCode.length !== 6} className="w-full rounded-lg bg-green-600 p-4 font-bold text-white hover:bg-green-700 disabled:opacity-50 transition-colors shadow-lg shadow-green-500/30">
                  {isLoading ? t('login.validating') : t('login.confirm_access')}
                </button>
              </div>

              <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                <button type="button" onClick={() => { setIs2FA(false); setTwoFaCode(''); }} className="w-full text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white transition-colors mt-2">
                  {t('login.back_to_login')}
                </button>
              </div>
            </form>
          )}
        </div>

      </div>
    </div>
  );
}
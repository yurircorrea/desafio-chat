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

export default function Register() {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const [lottieWelcome, setLottieWelcome] = useState<any>(null);

  useEffect(() => {
    fetch('/animations/register.json')
      .then(res => res.json())
      .then(data => setLottieWelcome(data))
      .catch(() => console.log('Lottie local failed'));
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await api.post('/register', {
        name,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });

      Cookies.set('token', response.data.token, { expires: 7 });
      router.push('/chat');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao registrar. Verifique os dados.');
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
        
        <div className="w-full md:w-1/2 p-8 lg:p-12 flex flex-col justify-center">
          <h2 className="mb-2 text-3xl font-bold text-gray-800 dark:text-white opacity-0 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            {t('register.title')}
          </h2>
          <p className="mb-8 text-sm text-gray-500 dark:text-gray-400 opacity-0 animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
            {t('register.subtitle')}
          </p>

          {error && (
            <div className="mb-6 rounded-lg bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 p-4 text-sm text-red-700 dark:text-red-400 opacity-0 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              {error}
            </div>
          )}
          
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              <input
                type="text"
                placeholder={t('register.name')}
                className="w-full rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3.5 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required disabled={isLoading}
              />
            </div>

            <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
              <input
                type="email"
                placeholder={t('register.email')}
                className="w-full rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3.5 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required disabled={isLoading}
              />
            </div>

            <div className="opacity-0 animate-fade-in-up flex gap-4" style={{ animationDelay: '0.4s' }}>
              <input
                type="password"
                placeholder={t('register.password')}
                className="w-1/2 rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3.5 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required disabled={isLoading}
              />
              <input
                type="password"
                placeholder={t('register.confirm')}
                className="w-1/2 rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3.5 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                required disabled={isLoading}
              />
            </div>

            <div className="opacity-0 animate-fade-in-up pt-4" style={{ animationDelay: '0.5s' }}>
              <button type="submit" disabled={isLoading} className="w-full rounded-lg bg-blue-600 p-4 font-bold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-lg shadow-blue-500/30">
                {isLoading ? t('register.creating') : t('register.register_btn')}
              </button>
            </div>

            <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400 opacity-0 animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
              {t('register.already_member')} <Link href="/login" className="font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors">{t('register.do_login')}</Link>
            </p>
          </form>
        </div>

        <div className="hidden md:flex w-1/2 flex-col items-center justify-center bg-gray-50 dark:bg-gray-850 p-8 border-l border-gray-100 dark:border-gray-700">
          {lottieWelcome ? (
             <div className="w-80 h-80 opacity-90 mix-blend-multiply transition-opacity">
               <Lottie animationData={lottieWelcome} loop={true} />
             </div>
          ) : (
             <span className="text-8xl animate-bounce">🚀</span>
          )}
          <h3 className="mt-6 text-2xl font-bold text-gray-800 dark:text-white">{t('register.welcome')}</h3>
          <p className="mt-2 text-center text-sm text-gray-500">
            {t('register.join_us')}
          </p>
        </div>

      </div>
    </div>
  );
}
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Cookies from 'js-cookie';
import Link from 'next/link';

export default function Login() {
  // Estados do Passo 1 (Credenciais)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Estados do Passo 2 (2FA)
  const [is2FA, setIs2FA] = useState(false);
  const [twoFaCode, setTwoFaCode] = useState('');
  const [tempUserId, setTempUserId] = useState<number | null>(null); // Guarda a referência de quem está tentando logar
  
  // Estados de Controle
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  // Valida a Senha e verifica se precisa de 2FA
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await api.post('/login', { email, password });
      
      // Se o backend avisar que este usuário exige 2FA
      if (response.data.requires_2fa) {
        setTempUserId(response.data.user_id); 
        setIs2FA(true);
      } else {
        // Login normal (Usuário não ativou 2FA)
        Cookies.set('token', response.data.token, { expires: 7 });
        router.push('/chat'); 
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Credenciais inválidas.');
    } finally {
      setIsLoading(false);
    }
  };

  // FUNÇÃO 2: Valida o código do Google Authenticator
  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // Ajuste a rota '/login/verify-2fa' de acordo com o que você criou no seu backend Laravel
      const response = await api.post('/login/verify-2fa', { 
        user_id: tempUserId,
        two_factor_code: twoFaCode 
      });
      
      // Sucesso! Pega o token verdadeiro e entra no sistema
      Cookies.set('token', response.data.token, { expires: 7 });
      router.push('/chat'); 
    } catch (err: any) {
      setError(err.response?.data?.message || 'Código 2FA inválido ou expirado.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 dark:bg-gray-900 transition-colors duration-300">
      <div className="w-full max-w-md rounded-lg bg-white dark:bg-gray-800 p-8 shadow-md relative overflow-hidden transition-colors duration-300">
        
        <h2 className="mb-6 text-center text-2xl font-bold text-gray-800 dark:text-white">
          {is2FA ? 'Autenticação em 2 Passos' : 'Login'}
        </h2>
        
        {error && (
          <div className="mb-4 rounded bg-red-100 border-l-4 border-red-500 p-3 text-sm text-red-700 animate-pulse">
            {error}
          </div>
        )}

        {/* Renderiza o form de acordo com a etapa */}
        {!is2FA ? (
          // --- PASSO 1: CREDENCIAIS ---
          <form onSubmit={handleLogin} className="space-y-4 animate-fade-in-up">
            <input
              type="email"
              placeholder="Email"
              className="w-full rounded border dark:border-gray-600 bg-white dark:bg-gray-700 p-3 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
            />
            <input
              type="password"
              placeholder="Senha"
              className="w-full rounded border dark:border-gray-600 bg-white dark:bg-gray-700 p-3 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
            />
            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full rounded bg-blue-600 p-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {isLoading ? 'Verificando...' : 'Entrar'}
            </button>
            
            <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
              Não tem conta? <Link href="/register" className="text-blue-600 dark:text-blue-400 hover:underline">Crie uma aqui</Link>
            </p>
          </form>
        ) : (
          // --- PASSO 2: CÓDIGO GOOGLE AUTHENTICATOR ---
          <form onSubmit={handleVerify2FA} className="space-y-4 animate-fade-in-up">
            <p className="text-sm text-gray-600 dark:text-gray-300 text-center mb-4">
              Abra o seu aplicativo de autenticação (Google Authenticator, Authy) e digite o código de 6 dígitos.
            </p>
            
            <input
              type="text"
              placeholder="000000"
              maxLength={6}
              className="w-full rounded border dark:border-gray-600 bg-white dark:bg-gray-700 p-3 text-center text-2xl tracking-widest text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={twoFaCode}
              onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, ''))} // Permite apenas números
              required
              disabled={isLoading}
              autoFocus
            />
            
            <button 
              type="submit" 
              disabled={isLoading || twoFaCode.length !== 6}
              className="w-full rounded bg-green-600 p-3 font-bold text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {isLoading ? 'Validando...' : 'Confirmar Código'}
            </button>
            
            <button 
              type="button"
              onClick={() => {
                setIs2FA(false); // Voltar para a tela de senha
                setTwoFaCode('');
              }}
              className="w-full text-sm text-gray-500 dark:text-gray-400 hover:underline mt-2"
            >
              Voltar ao login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
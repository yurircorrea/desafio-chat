import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

if (typeof window !== 'undefined') {
  (window as any).Pusher = Pusher;
}

let echoInstance: Echo<any> | null = null;

const getCookie = (name: string) => {
  if (typeof document === 'undefined') return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift();
  return null;
};
 
//Configura a conexão com o reverb
export const getEcho = () => {
  if (typeof window === 'undefined') return null;

  const token = getCookie('token'); 

  //Configura e realiza conexão do reverb com o canal de boradcasting da API
  if (!echoInstance) {
    echoInstance = new Echo({
      broadcaster: 'reverb',
      key: process.env.NEXT_PUBLIC_REVERB_APP_KEY,
      wsHost: process.env.NEXT_PUBLIC_REVERB_HOST || '127.0.0.1',
      wsPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT || 8081),
      wssPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT || 8081),
      forceTLS: false,
      disableStats: true,
      enabledTransports: ['ws'],
      
      authEndpoint: process.env.NEXT_PUBLIC_REVERB_AUTH_URL  || 'http://localhost:8000/api/broadcasting/auth',
      auth: {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      },
    });
  }

  return echoInstance;
};
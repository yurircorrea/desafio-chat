'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getEcho } from '@/lib/echo';
import Cookies from 'js-cookie';

interface User {
  id: number;
  name: string;
  email: string;
  theme?: 'light' | 'dark';
  latest_message: string | null;
  unread_count: number;
  last_activity: Date;
}

interface Message {
  _id?: string;        // Opcional: Vem do MongoDB
  id?: string | number; // Opcional: Vem do ElasticSearch / Laravel
  sender_id: number;
  receiver_id: number;
  content: string;
  created_at: string;
}

export default function ChatPage() {
  const router = useRouter();

  // ================ ESTADOS ===========================
  // --- ESTADO MOBILE ---
  const [showMobileSidebar, setShowMobileSidebar] = useState(true);
  
  // --- ESTADOS PARA MENSAGENS E CONVERSAS ---
  const [me, setMe] = useState<User | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<{users: User[], messages: Message[]}>({ users: [], messages: [] });
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [typingUsers, setTypingUsers] = useState<number[]>([]);
  const [recentChats, setRecentChats] = useState<User[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  // --- ESTADOS DO MODAL DE PERFIL ---
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  // --- ESTADO DO TOAST ---
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  

  // ============== REFS =================================
  const typingTimeoutsRef = useRef<{ [key: number]: NodeJS.Timeout }>({});  
  const messageCache = useRef<{ 
    [key: string]: { messages: Message[], page: number, hasMore: boolean } 
  }>({});
  const chatBoxRef = useRef<HTMLDivElement>(null); 
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesMiddleRef = useRef<HTMLDivElement>(null);
  const selectedUserRef = useRef<User | null>(null);

  // =================== FUNÇÕES  =========================

  // --- Função de seleção de chat para mobile ---
  const handleUserSelection = (user: User) => {
    setSelectedUser(user);
    setShowMobileSidebar(false); // Esconde a lista e revela o chat no mobile
  };

  // Chama o toast e faz sumir sozinho
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

   // Monitora o scroll infinito nas mensagens
  const handleScroll = () => {
    if (chatBoxRef.current?.scrollTop === 0) {
      fetchMoreMessages();
      messagesMiddleRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Função para buscar mensagens antigas (Acionada pelo Scroll)
  const fetchMoreMessages = async () => {
    if (!selectedUser) return;

    const currentCache = messageCache.current[selectedUser.id];
    
    // Se não tem cache inicial ou se o Laravel disse que as páginas acabaram, aborta!
    if (!currentCache || !currentCache.hasMore) return;

    // Descobre qual é a próxima página
    const nextPage = currentCache.page + 1;

    try {
      const res = await api.get(`/messages/${selectedUser.id}?page=${nextPage}`);
      
      // Prepara as mensagens antigas
      const olderMessages = Array.isArray(res.data.data) ? res.data.data.reverse() : [];
      const hasMoreData = res.data.current_page < res.data.last_page;

      setMessages(prev => {
        const updatedMessages = [...olderMessages, ...prev];
        
        // Atualiza a memória do cache 
        messageCache.current[selectedUser.id] = {
          messages: updatedMessages,
          page: nextPage,
          hasMore: hasMoreData
        };

        return updatedMessages;
      });
    } catch (err) {
      console.error("Erro ao carregar mensagens antigas:", err);
    }
  };

  // Função para enviar uma mensagem.
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser || !me) return;

    const content = newMessage;
    setNewMessage(''); // Limpa o input instantaneamente para melhor UX.
    setSearchTerm(''); // Limpa a barra de pesquisa.

    // Pega o ID da conexão do WebSocket
    const echo = getEcho(); 
    const socketId = echo ? echo.socketId() : '';

    // Cria a mensagem temporária.
    const tempId = Date.now().toString();
    const tempMsg: Message = {
      _id: tempId,
      sender_id: me.id,
      receiver_id: selectedUser.id,
      content: content,
      created_at: new Date().toISOString()
    };
    
    // Joga na tela
    setMessages(prev => [...prev, tempMsg]);

    try {
      // Envia para a API anexando o cabeçalho X-Socket-ID.
      await api.post('/messages', {
        receiver_id: selectedUser.id,
        content: content
      }, {
        headers: {
          'X-Socket-ID': socketId
        }
      })
      .then(res => {
        const msg = res.data;

        setMessages(prev => 
          prev.map(m => m._id === tempId ? msg : m)
        );

        // Reordenação da lista lateral.
        setRecentChats(prevUsers => {
          const usersCopy = [...prevUsers];
          const contactId = msg.sender_id === me.id ? msg.receiver_id : msg.sender_id;
          const userIndex = usersCopy.findIndex(u => u.id === contactId);

          // Não tem conversa com o contato
          if (userIndex > -1) {
            const [chatUser] = usersCopy.splice(userIndex, 1);
            chatUser.latest_message = msg.content;
            usersCopy.unshift(chatUser);
          }else {
            // Primeira conversa
            if (selectedUser) {
              const newUserChat = {
                ...selectedUser,
                latest_message: msg.content,
                unread_count: 0
              };
              usersCopy.unshift(newUserChat);
            }
          }
          return usersCopy;
        });
      });
    } catch (error) {
      console.error("Erro ao enviar", error);
      
      // Se a API der erro ou cair a internet, tira a mensagem da tela.
      setMessages(prev => prev.filter(m => m._id !== tempId));
    }
  };

  // Envia um Whisper sempre que o usuário estiver digitando em alguma conversa.
  const handleTyping = () => {
    if (!selectedUserRef.current || !me) return;
    const echo = getEcho();
    if (echo) {
      echo.join('online').whisper('typing', {
        from: me.id,
        to: selectedUserRef.current.id
      });
    }
  };

  // Opera o modal de perfil
  const openProfileModal = () => {
    if (!me) return;
    setProfileName(me.name);
    setProfileEmail(me.email);
    setProfilePassword('');
    setIsProfileModalOpen(true);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);

    try {
      const payload: any = { name: profileName, email: profileEmail };
      if (profilePassword.trim() !== '') {
        payload.password = profilePassword;
      }

      await api.put('/user', payload); 
      
      setMe(prev => prev ? { ...prev, name: profileName, email: profileEmail } : prev);
      setIsProfileModalOpen(false);
      showToast('Perfil atualizado com sucesso!', 'success');
    } catch (error) {
      console.error("Erro ao atualizar perfil", error);
      showToast('Erro ao atualizar perfil. Verifique os dados.', 'error');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmacao = window.confirm(
      "OPERAÇÃO IRREVERSÍVEL!\n\nTem certeza que deseja excluir sua conta? Todas as suas mensagens e dados serão perdidos para sempre."
    );

    if (!confirmacao) return;

    try {
      await api.delete('/user');
      Cookies.remove('token');
      router.push('/login');
    } catch (error) {
      console.error("Erro ao excluir conta", error);
      showToast('Erro ao excluir conta.', 'error');
    }
  };

  // Opera o dark mode
  const toggleTheme = async () => {
    if (!me) return;
    const newTheme = me.theme === 'dark' ? 'light' : 'dark';

    setMe(prev => prev ? { ...prev, theme: newTheme } : prev);

    try {
      await api.put('/user', { theme: newTheme });
    } catch (error) {
      console.error("Erro ao salvar o tema no banco", error);
      setMe(prev => prev ? { ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' } : prev);
    }
  };

  // ===================== USEEFFECTS ============================

  // Aplica o tema escuro na raiz do HTML sempre que o estado do usuário mudar
  useEffect(() => {
    if (me?.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [me?.theme]);

  // Mantém o Ref sempre atualizado com o usuário selecionado, SEM causar re-renders.
  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  // Monitora a tela para atualizar as mensagens no cache do frontend
  useEffect(() => {
    if (selectedUserRef.current) {
      const userId = selectedUserRef.current.id;
      const existingCache = messageCache.current[userId];

      messageCache.current[userId] = {
        page: existingCache?.page || 1,
        hasMore: existingCache?.hasMore || false,
        
        messages: [...messages] 
      };
    }
  }, [messages]);

  // Carrega o usuário logado e as conversas recentes.
  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) return router.push('/login');

    api.get('/user').then(res => {
      setMe(res.data);
      api.get('/conversations').then(convRes => setRecentChats(convRes.data));
    }).catch(() => {
      Cookies.remove('token');
      router.push('/login');
    });
  }, []);

  // Busca global (com debounce).
  useEffect(() => {
    if (searchTerm.length < 3) {
      setSearchResults({ users: [], messages: [] });
      return;
    }
    const delay = setTimeout(() => {
      api.get(`/search?q=${searchTerm}`).then(res => {
        // Agora nós extraímos as duas listas da resposta da API
        setSearchResults({
          users: res.data.users || [],
          messages: res.data.messages || []
        });
      });
    }, 500);
    return () => clearTimeout(delay);
  }, [searchTerm]);

  // Carrega o histórico de mensagens quando seleciona um contato.
  useEffect(() => {
    if (!selectedUser) return;

    const cachedData = messageCache.current[selectedUser.id];

    if (cachedData) {
      // Joga na tela instantaneamente, sem loadings!
      setMessages(cachedData.messages);
      
      api.post(`/messages/read/${selectedUser.id}`).catch(err => console.error(err));
      setRecentChats(prev => prev.map(u => u.id === selectedUser.id ? { ...u, unread_count: 0 } : u));
      
      return;
    }

    setMessages([]);
    
    api.get(`/messages/${selectedUser.id}?page=1`)
      .then(res => {
        const fetchedMessages = Array.isArray(res.data.data) ? res.data.data.reverse() : [];
        setMessages(fetchedMessages);

        messageCache.current[selectedUser.id] = {
          messages: fetchedMessages,
          page: 1,
          hasMore: res.data.current_page < res.data.last_page
        };

        api.post(`/messages/read/${selectedUser.id}`).catch(err => console.error(err));

        setRecentChats(prevUsers => prevUsers.map(u => 
          u.id === selectedUser.id ? { ...u, unread_count: 0 } : u
        ));
      })
      .catch(err => {
        console.error("Erro ao buscar histórico:", err);
        setMessages([]); // Em caso de erro, garante que a tela não quebre
      });
  }, [selectedUser]);

  // Ouve os WebSockets para receber mensagens, confirmações de leitura ou avisos de contato online.
  useEffect(() => {
    if (!me) return;

    const echo = getEcho();
    if (!echo) return;

    const channel = echo.private(`chat.${me.id}`);

    //Escuta o canal de mensagens enviadas para o usuário logado.
    channel.listen('.message.sent', (e: any) => {
      const msg = e.message;
      if (String(msg.sender_id) === String(me?.id)) {  //Verifica se o eco recebido é do próprio usuário
        return;
      }
      const currentSelected = selectedUserRef.current;

      // Se a mensagem for da conversa ATUAL, joga na tela grande e não soma como mensagem não-lida.
      if (currentSelected && (msg.sender_id === currentSelected.id || msg.receiver_id === currentSelected.id)) {
        api.post(`/messages/read/${currentSelected.id}`).catch(err => console.error(err));
        setMessages(prev => {
          const realMsgId = msg.id || msg._id; 
          
          if (prev.some(m => (m.id || m._id) === realMsgId)) return prev;
          
          return [...prev, msg];
        });
      }

      // Reordena os chats de acordo com os mais recentes se uma nova mensagem chega e atualiza a quantidade de novas mensagens.
      setRecentChats(prevUsers => {
        const usersCopy = [...prevUsers];
        const contactId = msg.sender_id === me?.id ? msg.receiver_id : msg.sender_id;

        if (messageCache.current[contactId]) {
          const realMsgId = msg.id || msg._id;

          if (!messageCache.current[contactId].messages.some(m => (m.sender_id || m.sender_id) === realMsgId)) {
            messageCache.current[contactId].messages.push(msg);
          }
        }
        
        const userIndex = usersCopy.findIndex(u => u.id === contactId);

        if (userIndex > -1) {
          const chatUserClone = { ...usersCopy[userIndex] };
          usersCopy.splice(userIndex, 1);
          chatUserClone.latest_message = msg.content;
          
          if (msg.sender_id !== me?.id && (!currentSelected || currentSelected.id !== msg.sender_id)) {
            chatUserClone.unread_count = (chatUserClone.unread_count || 0) + 1;
          }
          usersCopy.unshift(chatUserClone);
          
          return usersCopy; 
        } else {         
          api.get('/conversations').then(res => {
             setRecentChats(res.data);
          });
          
          return prevUsers;
        }
      });
    });

    // Escuta o canal de confirmação de leitura das mensagens enviadas pelo usuário.
    channel.listen('.messages.read', (e: any) => {
      setMessages(prev => prev.map(msg => {
        if (msg.sender_id === me?.id && msg.receiver_id === e.receiverId) {
          return { ...msg, is_read: true };
        }
        return msg;
      }));
    });

    // Inscreve, escuta ou deixa o canal de usuários que estão online e o canal dos contatos que estão digitando.
    // A notificação de digitando vem através de um Whisper.
    const presenceChannel = echo.join('online');
    presenceChannel
      .here((users: any[]) => {
        setOnlineUsers(users.map(u => u.id));
      })
      .joining((user: any) => {
        setOnlineUsers(prev => [...prev, user.id]);
      })
      .leaving((user: any) => {
        setOnlineUsers(prev => prev.filter(id => id !== user.id));
      }).listenForWhisper('typing', (e: any) => {
        if (e.to === me.id) {
          const typerId = e.from;
          setTypingUsers(prev => {
            if (!prev.includes(typerId)) return [...prev, typerId];
            return prev;
          });

          if (typingTimeoutsRef.current[typerId]) {
            clearTimeout(typingTimeoutsRef.current[typerId]);
          }

          typingTimeoutsRef.current[typerId] = setTimeout(() => {
            setTypingUsers(prev => prev.filter(id => id !== typerId));
            delete typingTimeoutsRef.current[typerId]; // Limpa a memória
          }, 2000);
        }
      });      ;

    return () => {
      channel.stopListening('.message.sent');
      echo.leave(`chat.${me.id}`);
      echo.leave('online');
    };
  }, [me]);

  // Rola o chat para o final sempre que uma nova mensagem chega.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!me) return <div className="flex h-screen items-center justify-center bg-gray-900 text-white">Carregando suas conversas...</div>;

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 font-sans transition-colors duration-300">
      {/* SIDEBAR */}
      <div className={`w-full md:w-1/3 border-r dark:border-gray-700 bg-white dark:bg-gray-900 flex-col transition-colors duration-300 ${showMobileSidebar ? 'flex' : 'hidden md:flex'}`}>
        <div className="bg-gray-800 dark:bg-gray-950 p-4 text-white flex justify-between items-center border-b border-gray-700 dark:border-gray-800 transition-colors">
          <span className="font-bold truncate" title={me.email}>{me.name}</span>
          <div className="flex gap-2">
            {/* NOVO BOTÃO DE TEMA */}
            <button onClick={toggleTheme} className="text-xs bg-gray-600 hover:bg-gray-500 dark:bg-gray-800 dark:hover:bg-gray-700 px-2 py-1 rounded transition-colors" title="Alternar Tema">
              {me.theme === 'dark' ? '☀️' : '🌙'}
            </button>
            
            <button onClick={openProfileModal} className="text-xs bg-gray-600 hover:bg-gray-500 dark:bg-gray-800 dark:hover:bg-gray-700 px-2 py-1 rounded transition-colors" title="Configurações">
              ⚙️
            </button>
            <button onClick={() => { Cookies.remove('token'); router.push('/login'); }} className="text-xs bg-red-600 hover:bg-red-700 px-2 py-1 rounded transition-colors">
              Sair
            </button>
          </div>
        </div>
        <div className="p-4 border-b">
          <input type="text" placeholder="Buscar usuário ou mensagens..." className="w-full rounded-full border bg-gray-50 px-4 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        
        {/* Resultados da Pesquisa ou Conversas Recentes */}
        <div className="flex-1 overflow-y-auto p-2">
          
          {/* Título dinâmico: mostra "Resultados" se estiver buscando, senão "Recentes" */}
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 px-2 mt-4 dark:text-white transition-colors duration-300">
            {searchTerm.length >= 3 ? 'Resultados da Busca' : 'Conversas Recentes'}
          </h4>

          {/* Se não estiver buscando, mostra os recentes. */}
          {searchTerm.length < 3 && recentChats.map((user) => 
            {
              // Verifica se o usuário está online
              const isOnline = onlineUsers.includes(user.id);

              // Verifica se o usuário está digitando
              const isTyping = typingUsers.includes(user.id);

              // Verifica se tem mensagem não lida
              const hasUnread = user.unread_count > 0;

              return (
                <div key={user.id} onClick={() => handleUserSelection(user)} className="cursor-pointer p-3 border-b flex items-center gap-3">
                  {/* Container da foto + indicador de online */}
                  <div className="relative">
                    <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center font-bold">
                      {user.name.charAt(0)}
                    </div>

                  {/* Marcações de online, digitando, e última mensagem trocada */}
                    {isOnline && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                    )}
                  </div>

                  <div className="flex-1 overflow-hidden">
                    <div className="flex justify-between items-center">
                      <span className={`${hasUnread ? 'font-extrabold text-black dark:text-white transition-colors duration-300' : 'font-semibold text-gray-700 dark:text-white transition-colors duration-300' }`}>
                        {user.name}
                      </span>
                      
                      {hasUnread && (
                        <span className="bg-blue-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                          {user.unread_count}
                        </span>
                      )}
                    </div>
                    
                    {isTyping ? (
                      <p className="text-xs text-green-500 italic animate-pulse">digitando...</p>
                    ) : (
                      <p className={`text-xs truncate ${hasUnread ? 'font-bold text-black dark:text-white transition-colors duration-300' : 'text-gray-500 dark:text-white transition-colors duration-300'}`}>
                        {user.latest_message}
                      </p>
                    )}
                  </div>
                
                </div>
              );
            }
          )}

          {/* Se estiver buscando, mostra os resultados divididos. */}
          {searchTerm.length >= 3 && (
            <div className="space-y-4 pb-4">
              
              {/* SESSÃO 1: CONTATOS */}
              {searchResults.users.length > 0 && (
                <div>
                  <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2  dark:text-white transition-colors duration-300">Contatos Encontrados</h5>
                  {searchResults.users.map((user) => {
                    const isOnline = onlineUsers.includes(user.id);
                    const isTyping = typingUsers.includes(user.id);
                    const hasUnread = user.unread_count > 0;

                    return (
                      <div key={`user-${user.id}`} onClick={() => handleUserSelection(user)} className="cursor-pointer p-3 border-b flex items-center gap-3">
                        <div className="relative">
                          <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center font-bold">
                            {user.name.charAt(0)}
                          </div>
                          {isOnline && (
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                          )}
                        </div>
                        <div className="flex-1 overflow-hidden">
                          <div className="flex justify-between items-center">
                            <span className={`${hasUnread ? 'font-extrabold text-black  dark:text-white transition-colors duration-300' : 'font-semibold text-gray-700 dark:text-white transition-colors duration-300'}`}>
                              {user.name}
                            </span>
                          </div>
                          {isTyping && <p className="text-xs text-green-500 italic animate-pulse">digitando...</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* SESSÃO 2: MENSAGENS (ELASTICSEARCH) */}
              {searchResults.messages.length > 0 && (
                <div>
                  <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mt-4 mb-2  dark:text-white transition-colors duration-300">Mensagens Encontradas</h5>
                  {searchResults.messages.map((msg) => {
                    const isMe = msg.sender_id === me.id;
                    return (
                      <div 
                        key={`msg-${msg._id || msg.id}`} 
                        className="cursor-pointer p-3 border-b transition-colors"
                        onClick={() => {
                          const contactId = isMe ? msg.receiver_id : msg.sender_id;
                          const contact = recentChats.find(u => u.id === contactId);
                          if (contact) {
                            setSelectedUser(contact);
                            setSearchTerm('');
                          } else {
                            showToast("Esta conversa é antiga e o usuário não está nos seus recentes no momento.", 'error');
                          }
                        }}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold text-blue-600 uppercase">
                            {isMe ? 'Enviada' : 'Recebida'}
                          </span>
                          <span className="text-[10px] text-gray-400  dark:text-white transition-colors duration-300">
                            {new Date(msg.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-gray-700 line-clamp-3 italic  dark:text-white transition-colors duration-300">
                          "{msg.content}"
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* FEEDBACK DE BUSCA VAZIA */}
              {searchResults.users.length === 0 && searchResults.messages.length === 0 && (
                <p className="text-xs text-gray-400 text-center mt-6  dark:text-white transition-colors duration-300">
                  Nenhum contato ou mensagem encontado.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ÁREA PRINCIPAL DO CHAT */}
      <div className={`flex-1 flex-col bg-gray-50 dark:bg-gray-800 relative transition-colors duration-300 ${!showMobileSidebar ? 'flex' : 'hidden md:flex'}`}>
        {selectedUser ? (
          <div className="flex flex-col h-full">
            <div className="bg-white p-4 shadow-sm border-b flex items-center dark:bg-gray-800 transition-colors duration-300">
              {/* Botão de voltar para o mobile*/}
              <button 
                onClick={() => setShowMobileSidebar(true)} 
                className="md:hidden mr-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
                </svg>
              </button>
              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold mr-3">
                {selectedUser.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-gray-800 dark:text-white transition-colors duration-300">{selectedUser.name}</h3>
              
                {typingUsers.includes(selectedUser.id) && (
                  <span className="text-xs text-yellow-500">Digitando...</span>
                ) || onlineUsers.includes(selectedUser.id) && (
                  <span className="text-xs text-green-500">Online</span>
                ) || selectedUser.last_activity && (<span className="text-xs text-gray-500">Última atividade: {new Date(selectedUser.last_activity).toLocaleString()}</span>)}
              </div>
            </div>
            
            {/* Histórico de Mensagens. */}
            <div className="flex-1 p-4 overflow-y-auto flex flex-col space-y-3" onScroll={handleScroll} ref={chatBoxRef}>
              <div ref={messagesMiddleRef} />
              {(messages?.length || 0) === 0 ? (
                <p className="text-center text-gray-400 mt-10">Diga um oi para começar a conversa!</p>
              ) : (
                messages.map((msg, index) => {
                  const isMe = msg.sender_id === me.id;
                  return (
                    <div key={msg._id || index} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-xs md:max-w-md p-3 rounded-lg shadow-sm ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-gray-800 border rounded-bl-none'}`}>
                        <p className="text-sm">{msg.content}</p>
                        <span className={`text-[10px] block mt-1 ${isMe ? 'text-blue-200' : 'text-gray-400'}`}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {msg.sender_id === me?.id && (
                        <div className="flex justify-end mt-11 ml-1">
                          <span className={`text-xs font-bold ${msg.is_read ? 'text-blue-500' : 'text-gray-400'}`}>
                            ✓✓
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              {/* Âncora para rolar para baixo automaticamente. */}
              <div ref={messagesEndRef} />
            </div>

            {/* Input de Enviar */}
            <form onSubmit={handleSendMessage} className="bg-white p-4 border-t flex items-center gap-2 dark:bg-gray-800 transition-colors duration-300">
              <input 
                type="text" 
                placeholder="Escreva sua mensagem..." 
                className="flex-1 rounded-full border bg-gray-50 px-4 py-3 text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-500 "
                value={newMessage}
                onKeyDown={handleTyping}
                onChange={(e) => setNewMessage(e.target.value)}
              />
              <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 flex items-center justify-center transition-colors">
                <svg className="w-5 h-5 transform rotate-90" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z"></path></svg>
              </button>
            </form>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <svg className="w-20 h-20 mb-4 opacity-20" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd"></path></svg>
            <p className="text-lg">Selecione um contato na barra lateral</p>
          </div>
        )}
      </div>

      {/* --- MODAL DE PERFIL --- */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 bg-opacity-10 flex items-center justify-center z-50 ">
          <div className="bg-gray-50 rounded-lg shadow-xl w-full max-w-md p-6 relative animate-fade-in-up  dark:bg-gray-900 transition-colors duration-300">
            
            <button 
              onClick={() => setIsProfileModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:text-white transition-colors duration-300"
            >
              ✕
            </button>

            <h2 className="text-2xl font-bold text-gray-800 mb-6 dark:text-white transition-colors duration-300">Meu Perfil</h2>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-white transition-colors duration-300">Nome</label>
                <input 
                  type="text" 
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white transition-colors duration-300"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-white transition-colors duration-300">E-mail</label>
                <input 
                  type="email" 
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white transition-colors duration-300"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-white transition-colors duration-300">Nova Senha <span className="text-gray-400 text-xs font-normal dark:text-gray-300 transition-colors duration-300">(Deixe em branco para não alterar)</span></label>
                <input 
                  type="password" 
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white transition-colors duration-300"
                  value={profilePassword}
                  onChange={(e) => setProfilePassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <div className="pt-4 flex items-center justify-between border-t mt-6">
                <button 
                  type="button" 
                  onClick={handleDeleteAccount}
                  className="text-sm text-red-600 hover:text-red-800 font-bold px-2 py-2 transition-colors"
                >
                  Excluir Conta
                </button>

                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={() => setIsProfileModalOpen(false)}
                    className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-700 hover:text-white rounded-md dark:text-white transition-colors duration-300"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    disabled={isSavingProfile}
                    className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                  >
                    {isSavingProfile ? 'Salvando...' : 'Salvar Alterações'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- TOAST (FLUTUANTE) --- */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-[60] px-6 py-3 rounded-lg shadow-2xl text-white font-semibold flex items-center gap-3 transition-all duration-300 animate-bounce ${
          toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
        }`}>
          <span>{toast.type === 'success' ? '✅' : '⚠️'}</span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
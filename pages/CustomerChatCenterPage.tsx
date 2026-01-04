import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../services/supabase';
import { useAuth } from '../hooks/useAuth';
import { Conversation, ConversationMessage, Shop } from '../types';
import { SendIcon } from '../components/icons';

const CustomerChatCenterPage: React.FC = () => {
    const { session } = useAuth();
    const location = useLocation();
    
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
    const [messages, setMessages] = useState<ConversationMessage[]>([]);
    const [newMessage, setNewMessage] = useState('');

    const [loadingConvos, setLoadingConvos] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [isSending, setIsSending] = useState(false);
    
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    useEffect(scrollToBottom, [messages]);

    const fetchConversations = useCallback(async () => {
        if (!session) return;
        setLoadingConvos(true);

        // 1. Fetch conversations for the user
        const { data: convosData, error: convosError } = await supabase
            .from('conversations')
            .select('*')
            .eq('user_id', session.user.id)
            .order('updated_at', { ascending: false });

        if (convosError) {
            console.error("Error fetching conversations:", convosError);
            setConversations([]);
        } else if (convosData.length > 0) {
            // 2. Fetch shop details for these conversations
            const shopIds = convosData.map(c => c.shop_id);
            const { data: shopsData, error: shopsError } = await supabase
                .from('shops')
                .select('id, name, logo_url, user_id')
                .in('id', shopIds);

            if (shopsError) console.error("Error fetching shops for conversations:", shopsError);

            // 3. Combine data
            const shopsMap = new Map(shopsData?.map(s => [s.id, s]));
            const combinedData = convosData.map(convo => ({
                ...convo,
                shops: shopsMap.get(convo.shop_id) || undefined
            }));

            setConversations(combinedData as Conversation[]);

            // Auto-select conversation if coming from a shop page
            const locationState = location.state as { openShopId?: string };
            if (locationState?.openShopId) {
                const convoToOpen = combinedData.find(c => c.shop_id === locationState.openShopId);
                if (convoToOpen) {
                    setSelectedConversation(convoToOpen as Conversation);
                }
                 // Clear state after using it
                window.history.replaceState({}, document.title)
            }


        } else {
            setConversations([]);
        }
        setLoadingConvos(false);
    }, [session, location.state]);

    useEffect(() => {
        fetchConversations();
        
        if (!session) return;
        const channel = supabase.channel(`customer-convos-${session.user.id}`)
            .on('postgres_changes', 
                { event: '*', schema: 'public', table: 'conversations', filter: `user_id=eq.${session.user.id}` },
                () => fetchConversations()
            )
            .subscribe();
            
        return () => { supabase.removeChannel(channel); };
    }, [session, fetchConversations]);

    useEffect(() => {
        if (!selectedConversation) {
            setMessages([]);
            return;
        }

        const fetchMessages = async () => {
            setLoadingMessages(true);
            const { data, error } = await supabase
                .from('conversation_messages')
                .select('*')
                .eq('conversation_id', selectedConversation.id)
                .order('created_at', { ascending: true });
            
            if (error) console.error("Error fetching messages:", error);
            else setMessages(data);
            setLoadingMessages(false);
        };
        fetchMessages();
        
        const msgChannel = supabase.channel(`customer-chat-${selectedConversation.id}`)
            .on<ConversationMessage>('postgres_changes', 
                { event: 'INSERT', schema: 'public', table: 'conversation_messages', filter: `conversation_id=eq.${selectedConversation.id}` },
                payload => setMessages(m => [...m, payload.new])
            )
            .subscribe();
            
        return () => { supabase.removeChannel(msgChannel); };
    }, [selectedConversation]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedConversation || !session) return;
        setIsSending(true);

        const content = newMessage.trim();
        setNewMessage('');
        
        const { error } = await supabase.from('conversation_messages').insert({
            conversation_id: selectedConversation.id,
            sender_id: session.user.id,
            content: content
        });
        
        if (error) {
            console.error("Error sending message:", error);
            setNewMessage(content); // Put message back on error
        }
        setIsSending(false);
    };

    return (
        <div className="flex h-screen bg-white">
            <div className="w-full md:w-1/3 border-r flex flex-col">
                <header className="p-4 border-b">
                    <h1 className="font-bold text-xl text-gray-800">Mes Messages</h1>
                </header>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {loadingConvos && <p className="p-4 text-gray-500">Chargement des conversations...</p>}
                    {!loadingConvos && conversations.length === 0 && <p className="p-4 text-gray-500">Aucune conversation pour le moment.</p>}
                    <ul>
                        {conversations.map(convo => (
                            <li key={convo.id}>
                                <button 
                                    onClick={() => setSelectedConversation(convo)} 
                                    className={`w-full text-left p-4 border-b hover:bg-gray-50 flex items-center space-x-4 ${selectedConversation?.id === convo.id ? 'bg-orange-50' : ''}`}
                                >
                                    <img src={convo.shops?.logo_url || 'https://picsum.photos/seed/placeholder/200'} alt="Logo" className="w-12 h-12 rounded-full object-cover"/>
                                    <div className="flex-1 overflow-hidden">
                                        <p className="font-semibold truncate">{convo.shops?.name || 'Boutique'}</p>
                                        <p className="text-xs text-gray-400">Dernière activité: {new Date(convo.updated_at).toLocaleString('fr-FR')}</p>
                                    </div>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <div className="hidden md:flex w-2/3 flex-col bg-gray-50">
                {selectedConversation ? (
                     <div className="flex flex-col h-full">
                         <header className="p-4 border-b flex items-center space-x-4 bg-white shadow-sm">
                            <img src={selectedConversation.shops?.logo_url || 'https://picsum.photos/seed/placeholder/200'} alt="Logo" className="w-12 h-12 rounded-full object-cover"/>
                            <h3 className="font-bold text-lg">Chat avec <span className="text-orange-600">{selectedConversation.shops?.name}</span></h3>
                         </header>
                         <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                             {loadingMessages ? <p className="text-center text-gray-500">Chargement des messages...</p> : messages.map(msg => (
                                <div key={msg.id} className={`flex items-end gap-3 max-w-[85%] ${msg.sender_id === session?.user.id ? 'flex-row-reverse ml-auto' : 'mr-auto'}`}>
                                    <div className={`px-4 py-2 rounded-2xl shadow-sm ${msg.sender_id === session?.user.id ? 'bg-orange-500 text-white rounded-br-none' : 'bg-white text-gray-800 rounded-bl-none'}`}>
                                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                        <p className="text-xs opacity-75 mt-1 text-right">{new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                                    </div>
                                </div>
                             ))}
                             <div ref={messagesEndRef} />
                         </div>
                         <form onSubmit={handleSendMessage} className="p-4 border-t bg-white">
                             <div className="flex items-center space-x-2">
                                <input type="text" value={newMessage} onChange={e => setNewMessage(e.target.value)} placeholder="Écrire un message..." className="w-full px-4 py-2 bg-gray-100 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-orange-400" disabled={isSending} />
                                <button type="submit" disabled={isSending || !newMessage.trim()} className="bg-orange-500 text-white p-3 rounded-full hover:bg-orange-600 disabled:bg-gray-300 flex-shrink-0"><SendIcon className="w-5 h-5"/></button>
                             </div>
                         </form>
                     </div>
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-500">
                        <p>Sélectionnez une conversation pour afficher les messages.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomerChatCenterPage;

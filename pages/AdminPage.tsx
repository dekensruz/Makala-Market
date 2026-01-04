
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StoreIcon, UserCheckIcon, FileTextIcon, SendIcon, XIcon, SettingsIcon, UsersIcon, PremiumIcon, TrashIcon } from '../components/icons';
import { supabase } from '../services/supabase';
import { useAuth } from '../hooks/useAuth';
import { PremiumRequest, SupportMessage, Profile } from '../types';

const SignedImage: React.FC<{ path: string; bucket: string }> = ({ path, bucket }) => {
    const [imageUrl, setImageUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!path) return;
        let isMounted = true;
        const getSignedUrl = async () => {
            const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 5);
            if (isMounted && data) setImageUrl(data.signedUrl);
        };
        getSignedUrl();
        return () => { isMounted = false; };
    }, [path, bucket]);

    if (!imageUrl) return <div className="mt-2 w-48 h-32 rounded-lg bg-gray-200 animate-pulse"></div>;
    return <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block"><img src={imageUrl} alt="Preuve" className="max-w-xs h-auto rounded-lg" /></a>;
};

const AdminPage: React.FC = () => {
    const { session, signOut, isAdmin, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<'verifications' | 'users' | 'instructions'>('verifications');

    const handleSignOut = async () => {
        await signOut();
        navigate('/');
    };

    if (authLoading) {
        return <div className="flex h-screen items-center justify-center">Chargement...</div>;
    }
    if (!isAdmin) {
        return <div className="flex h-screen items-center justify-center flex-col">
            <h1 className="text-2xl font-bold text-red-600">Accès refusé</h1>
            <p className="text-gray-600">Vous n'avez pas les permissions pour voir cette page.</p>
            <Link to="/" className="mt-4 text-orange-600 hover:underline">Retour à l'accueil</Link>
        </div>;
    }
    
    const NavButton: React.FC<{ tabName: 'verifications' | 'users' | 'instructions', icon: React.ReactNode; label: string }> = ({ tabName, icon, label }) => (
        <button onClick={() => setActiveTab(tabName)} className={`w-full text-left flex items-center px-4 py-2 rounded-md transition-colors ${activeTab === tabName ? 'bg-gray-700 text-white' : 'hover:bg-gray-700'}`}>
            {icon} {label}
        </button>
    );

    return (
        <div className="flex h-screen bg-gray-100 font-sans">
            <aside className="w-64 bg-gray-800 text-white flex-col flex shrink-0">
                <div className="flex items-center justify-center h-20 border-b border-gray-700">
                     <Link to="/" className="flex items-center space-x-2">
                        <StoreIcon className="h-8 w-8 text-orange-500" />
                        <span className="text-2xl font-bold">Makala<span className="text-teal-500">Admin</span></span>
                    </Link>
                </div>
                <nav className="flex-1 px-4 py-6 space-y-2">
                    <NavButton tabName="verifications" icon={<UserCheckIcon className="w-5 h-5 mr-3"/>} label="Vérifications Premium"/>
                    <NavButton tabName="users" icon={<UsersIcon className="w-5 h-5 mr-3"/>} label="Gestion Utilisateurs"/>
                    <NavButton tabName="instructions" icon={<FileTextIcon className="w-5 h-5 mr-3"/>} label="Instructions Paiement"/>
                </nav>
                 <div className="p-4 border-t border-gray-700">
                     <p className="text-sm text-gray-400 truncate" title={session?.user?.email}>Admin: {session?.user?.email}</p>
                     <button onClick={handleSignOut} className="text-sm text-red-400 hover:text-red-300 w-full text-left mt-1">Déconnexion</button>
                 </div>
            </aside>
            <main className="flex-1 flex flex-col overflow-hidden">
                <header className="bg-white shadow-sm p-4 border-b">
                    <h1 className="text-2xl font-bold text-gray-800">
                        {activeTab === 'verifications' ? 'Vérifications Premium' 
                        : activeTab === 'users' ? 'Gestion des Utilisateurs'
                        : 'Instructions de Paiement'}
                    </h1>
                </header>
                <div className="flex-1 overflow-y-auto p-6">
                    {activeTab === 'verifications' && <VerificationsView />}
                    {activeTab === 'users' && <UsersView />}
                    {activeTab === 'instructions' && <InstructionsView />}
                </div>
            </main>
        </div>
    );
};

const VerificationsView = () => {
    const { session } = useAuth();
    const [requests, setRequests] = useState<PremiumRequest[]>([]);
    const [selectedRequest, setSelectedRequest] = useState<PremiumRequest | null>(null);
    const [messages, setMessages] = useState<SupportMessage[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [loadingRequests, setLoadingRequests] = useState(true);
    const [statusFilter, setStatusFilter] = useState<'en attente' | 'approuvée' | 'rejetée'>('en attente');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    useEffect(scrollToBottom, [messages]);

    const fetchRequests = useCallback(async () => {
        setLoadingRequests(true);
        const { data, error } = await supabase
            .from('premium_requests')
            .select('*, shops(name, logo_url), profiles(email)')
            .eq('status', statusFilter)
            .order('created_at', { ascending: true });
        
        if (error) console.error("Error fetching requests:", error);
        else setRequests(data as PremiumRequest[]);
        setLoadingRequests(false);
    }, [statusFilter]);

    useEffect(() => { fetchRequests(); }, [fetchRequests]);

    useEffect(() => {
        if (!selectedRequest) {
            setMessages([]);
            return;
        };

        setMessages([]);
        const fetchMessages = async () => {
            const { data, error } = await supabase
                .from('support_messages')
                .select('*')
                .eq('request_id', selectedRequest.id)
                .order('created_at', { ascending: true });
            if (error) console.error("Error fetching messages:", error);
            else setMessages(data);
        };
        fetchMessages();

        const channel = supabase.channel(`admin-support-${selectedRequest.id}`)
            .on<SupportMessage>('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages', filter: `request_id=eq.${selectedRequest.id}` },
                payload => setMessages(m => [...m, payload.new]))
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [selectedRequest]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedRequest || !session) return;
        
        setIsSubmitting(true);
        const originalMessage = newMessage.trim();
        const isApproval = originalMessage.toLowerCase() === 'paiement reçu' && selectedRequest.status === 'en attente';

        try {
            // Send the original message regardless
            await supabase.from('support_messages').insert({
                request_id: selectedRequest.id,
                sender_id: session.user.id,
                content: originalMessage
            });

            if (isApproval) {
                await supabase.rpc('approve_premium_request', {
                    request_id_to_approve: selectedRequest.id
                });
                
                const successMessage = "votre compte est désormais premium. Merci pour votre confiance, et nous vous souhaitons, bonne chance !";
                await supabase.from('support_messages').insert({
                    request_id: selectedRequest.id,
                    sender_id: session.user.id,
                    content: successMessage
                });
                
                // Update local state to keep chat open, then refetch list
                setSelectedRequest(req => req ? { ...req, status: 'approuvée' } : null);
                fetchRequests();
            }

            setNewMessage('');
        } catch (err: any) {
            alert(`Erreur lors de l'envoi du message : ${err.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleRejectRequest = async () => {
        if (!selectedRequest || selectedRequest.status !== 'en attente') return;
        if (!window.confirm("Êtes-vous sûr de vouloir rejeter cette demande ?")) return;
        
        setIsSubmitting(true);
        try {
            await supabase
                .from('premium_requests')
                .update({ status: 'rejetée' })
                .eq('id', selectedRequest.id);
    
            const rejectionMessage = "Votre demande premium a été rejetée. Veuillez vérifier que votre preuve de paiement est claire et correcte, puis réessayez. Si vous avez des questions, n'hésitez pas à les poser ici.";
            await supabase.from('support_messages').insert({
                request_id: selectedRequest.id,
                sender_id: session.user.id,
                content: rejectionMessage
            });
            
            // Update local state to keep chat open, then refetch list
            setSelectedRequest(req => req ? { ...req, status: 'rejetée' } : null);
            fetchRequests();
    
        } catch (err: any) {
            alert(`Erreur: ${err.message}`);
        } finally {
            setIsSubmitting(false);
        }
    }
    
    let placeholderText = "Sélectionnez une demande...";
    if (selectedRequest) {
        switch (selectedRequest.status) {
            case 'en attente':
                placeholderText = 'Répondez, ou tapez "paiement reçu" pour approuver.';
                break;
            case 'approuvée':
            case 'rejetée':
                placeholderText = 'Envoyer un message de suivi...';
                break;
        }
    }

    const FilterButton: React.FC<{ status: 'en attente' | 'approuvée' | 'rejetée', children: React.ReactNode }> = ({ status, children }) => (
        <button
            onClick={() => { setStatusFilter(status); setSelectedRequest(null); }}
            className={`px-3 py-1 text-sm font-medium rounded-full ${statusFilter === status ? 'bg-orange-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
        >
            {children}
        </button>
    );

    return (
        <div className="flex h-full max-h-[calc(100vh-160px)]">
            <div className="w-1/3 border-r bg-white rounded-l-lg overflow-y-auto custom-scrollbar">
                <div className="p-4 border-b sticky top-0 bg-white z-10">
                    <h2 className="font-bold mb-3">Historique des demandes</h2>
                    <div className="flex space-x-2">
                        <FilterButton status="en attente">En attente</FilterButton>
                        <FilterButton status="approuvée">Approuvées</FilterButton>
                        <FilterButton status="rejetée">Rejetées</FilterButton>
                    </div>
                </div>
                {loadingRequests ? <p className="p-4">Chargement...</p> : (
                    <ul>
                         {requests.length === 0 && <p className="p-4 text-gray-500 text-sm">Aucune demande dans cette catégorie.</p>}
                        {requests.map(req => (
                            <li key={req.id}>
                                <button onClick={() => setSelectedRequest(req)} className={`w-full text-left p-4 border-b hover:bg-gray-50 ${selectedRequest?.id === req.id ? 'bg-orange-50' : ''}`}>
                                    <p className="font-semibold">{req.shops?.name}</p>
                                    <p className="text-sm text-gray-600 truncate">{req.profiles?.email}</p>
                                    <p className="text-xs text-gray-400">{new Date(req.created_at).toLocaleString()}</p>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            <div className="w-2/3 flex flex-col bg-white rounded-r-lg">
                {selectedRequest ? (
                     <div className="flex flex-col h-full">
                         <header className="p-4 border-b flex justify-between items-center">
                            <div>
                                <h3 className="font-bold">Conversation avec {selectedRequest.shops?.name}</h3>
                                <p className="text-sm text-gray-500">
                                    Statut: <span className={`font-semibold ${selectedRequest.status === 'approuvée' ? 'text-green-600' : selectedRequest.status === 'rejetée' ? 'text-red-600' : 'text-orange-600'}`}>{selectedRequest.status}</span>
                                </p>
                            </div>
                            {selectedRequest.status === 'en attente' && (
                                <button
                                    onClick={handleRejectRequest}
                                    disabled={isSubmitting}
                                    className="bg-red-500 text-white font-semibold px-3 py-1 rounded-md text-sm hover:bg-red-600 disabled:bg-gray-400"
                                >
                                    Rejeter la demande
                                </button>
                            )}
                         </header>
                         <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                             {messages.map(msg => (
                                <div key={msg.id} className={`flex items-end gap-3 max-w-[85%] ${msg.sender_id === session?.user.id ? 'flex-row-reverse ml-auto' : 'mr-auto'}`}>
                                    <div className={`px-4 py-2 rounded-2xl ${msg.sender_id === session?.user.id ? 'bg-teal-500 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
                                        {msg.content && <p className="text-sm whitespace-pre-wrap">{msg.content}</p>}
                                        {msg.image_url && <SignedImage path={msg.image_url} bucket="payment-proofs" />}
                                        <p className="text-xs opacity-75 mt-1 text-right">{new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                                    </div>
                                </div>
                             ))}
                             <div ref={messagesEndRef} />
                         </div>
                         <form onSubmit={handleSendMessage} className="p-4 border-t bg-gray-50">
                             <div className="flex items-center space-x-2">
                                <input type="text" value={newMessage} onChange={e => setNewMessage(e.target.value)} placeholder={placeholderText} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-orange-400" disabled={isSubmitting || !selectedRequest} />
                                <button type="submit" disabled={isSubmitting || !newMessage.trim() || !selectedRequest} className="bg-orange-500 text-white p-3 rounded-full hover:bg-orange-600 disabled:bg-gray-300"><SendIcon className="w-5 h-5"/></button>
                             </div>
                         </form>
                     </div>
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-500">
                        <p>Sélectionnez une demande pour commencer.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const UsersView = () => {
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchProfiles = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('profiles')
            .select('*, shops(id, name, is_premium)')
            .order('email');
        if (error) {
            console.error("Error fetching profiles:", error);
            alert("Impossible de charger les utilisateurs.");
        } else {
            setProfiles(data as Profile[]);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchProfiles();
    }, [fetchProfiles]);

    const handleTogglePremium = async (shopId: string, currentStatus: boolean) => {
        if (!window.confirm(`Voulez-vous vraiment ${currentStatus ? 'révoquer' : 'accorder'} le statut Premium à cette boutique ?`)) return;
        const { error } = await supabase.rpc('toggle_premium_status', { p_shop_id: shopId, p_is_premium: !currentStatus });
        if (error) {
            alert(`Erreur : ${error.message}`);
        } else {
            alert("Statut mis à jour avec succès !");
            fetchProfiles(); // Refresh the list
        }
    };

    const handleDeleteUser = async (userId: string) => {
        if (!window.confirm("ACTION IRRÉVERSIBLE : Voulez-vous vraiment supprimer cet utilisateur et toutes ses données (boutique, produits, commandes) ?")) return;
        const { error } = await supabase.rpc('delete_user_admin', { p_user_id: userId });
        if (error) {
            alert(`Erreur : ${error.message}`);
        } else {
            alert("Utilisateur supprimé avec succès !");
            fetchProfiles(); // Refresh the list
        }
    };

    if (loading) return <p>Chargement des utilisateurs...</p>;

    return (
        <div className="bg-white p-6 rounded-lg shadow-md overflow-x-auto">
            <h2 className="text-xl font-bold mb-4">Liste des Utilisateurs</h2>
            <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                    <tr>
                        <th scope="col" className="px-6 py-3">Email</th>
                        <th scope="col" className="px-6 py-3">Boutique</th>
                        <th scope="col" className="px-6 py-3">Statut Premium</th>
                        <th scope="col" className="px-6 py-3">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {profiles.map(profile => {
                        const shop = profile.shops && profile.shops.length > 0 ? profile.shops[0] : null;
                        return (
                            <tr key={profile.id} className="bg-white border-b hover:bg-gray-50">
                                <td className="px-6 py-4 font-medium text-gray-900">{profile.email}</td>
                                <td className="px-6 py-4">{shop?.name || <span className="text-gray-400">N/A</span>}</td>
                                <td className="px-6 py-4">
                                    {shop ? (
                                        shop.is_premium ? 
                                        <span className="bg-teal-100 text-teal-800 text-xs font-medium mr-2 px-2.5 py-0.5 rounded-full">Oui</span> : 
                                        <span className="bg-gray-100 text-gray-800 text-xs font-medium mr-2 px-2.5 py-0.5 rounded-full">Non</span>
                                    ) : '-'}
                                </td>
                                <td className="px-6 py-4 space-x-2">
                                    {shop && (
                                        <button 
                                            onClick={() => handleTogglePremium(shop.id, shop.is_premium)}
                                            className="p-1 text-gray-500 hover:text-orange-500"
                                            title={shop.is_premium ? "Révoquer Premium" : "Rendre Premium"}
                                        >
                                            <PremiumIcon className="w-5 h-5"/>
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => handleDeleteUser(profile.id)}
                                        className="p-1 text-gray-500 hover:text-red-500"
                                        title="Supprimer l'utilisateur"
                                    >
                                        <TrashIcon className="w-5 h-5"/>
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};


const InstructionsView = () => {
    const [instructions, setInstructions] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        const fetchInstructions = async () => {
            setLoading(true);
            const { data, error } = await supabase.from('payment_instructions').select('content').eq('id', 1).single();
            if (error) alert("Erreur de chargement des instructions.");
            else if (data) setInstructions(data.content);
            setLoading(false);
        };
        fetchInstructions();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        setMessage('');
        const { error } = await supabase.from('payment_instructions').update({ content: instructions }).eq('id', 1);
        if (error) {
            setMessage('Erreur lors de la sauvegarde.');
        } else {
            setMessage('Instructions sauvegardées avec succès !');
        }
        setSaving(false);
        setTimeout(() => setMessage(''), 3000);
    };

    if (loading) return <p>Chargement...</p>;

    return (
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold mb-4">Modifier les instructions de paiement</h2>
            <p className="text-gray-600 mb-4">Le texte ci-dessous sera affiché aux vendeurs souhaitant devenir Premium. Vous pouvez utiliser du HTML pour la mise en forme.</p>
            <textarea
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
                rows={15}
                className="w-full p-3 font-mono text-sm border rounded-md focus:ring-orange-500 focus:border-orange-500"
            />
            <div className="mt-4 flex items-center justify-end">
                {message && <p className="text-green-600 mr-4">{message}</p>}
                <button onClick={handleSave} disabled={saving} className="bg-orange-500 text-white font-semibold px-6 py-2 rounded-md hover:bg-orange-600 disabled:bg-gray-400">
                    {saving ? 'Sauvegarde...' : 'Sauvegarder les modifications'}
                </button>
            </div>
        </div>
    );
};

export default AdminPage;

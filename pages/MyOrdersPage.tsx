import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { useAuth } from '../hooks/useAuth';
import { Order } from '../types';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircleIcon, WhatsAppIcon } from '../components/icons';

const MyOrdersPage: React.FC = () => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { user } = useAuth();
    const navigate = useNavigate();

    const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
    const [contactingShopId, setContactingShopId] = useState<string | null>(null);
    const [notifications, setNotifications] = useState<{ [key: string]: { type: 'success' | 'error'; message: string } }>({});

    useEffect(() => {
        const fetchOrders = async () => {
            if (!user) return;
            setLoading(true);
            setError(null);
            
            try {
                // Step 1: Fetch orders and their items.
                const { data: ordersData, error: ordersError } = await supabase
                    .from('orders')
                    .select(`*, order_items ( * )`)
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false });

                if (ordersError) throw ordersError;
                
                if (!ordersData || ordersData.length === 0) {
                    setOrders([]);
                    setLoading(false);
                    return;
                }

                // Step 2: Collect all unique product and shop IDs.
                const productIds = [...new Set(ordersData.flatMap(o => (o.order_items as any[]).map(oi => oi.product_id)))];
                const shopIds = [...new Set(ordersData.map(o => o.shop_id))];

                // Step 3: Fetch details for products and shops in parallel
                const [productsResult, shopsResult] = await Promise.all([
                    productIds.length > 0 ? supabase.from('products').select('id, name, image_url').in('id', productIds) : Promise.resolve({ data: [], error: null }),
                    shopIds.length > 0 ? supabase.from('shops').select('*').in('id', shopIds) : Promise.resolve({ data: [], error: null })
                ]);

                if (productsResult.error) throw productsResult.error;
                if (shopsResult.error) throw shopsResult.error;

                const productsMap = new Map((productsResult.data || []).map(p => [p.id, p]));
                const shopsMap = new Map((shopsResult.data || []).map(s => [s.id, s]));

                // Step 4: Combine the orders with the details.
                const combinedOrders = ordersData.map(order => ({
                    ...order,
                    shops: shopsMap.get(order.shop_id) || null,
                    order_items: (order.order_items as any[]).map(item => ({
                        ...item,
                        products: productsMap.get(item.product_id)
                    }))
                }));

                setOrders(combinedOrders as Order[]);

            } catch (err: any) {
                console.error("Error fetching orders:", JSON.stringify(err, null, 2));
                setError("Impossible de charger l'historique des commandes.");
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [user]);

    const handleCancelOrder = async (orderId: string) => {
        if (!window.confirm("Êtes-vous sûr de vouloir annuler cette commande ? Cette action est irréversible.")) {
            return;
        }

        setCancellingOrderId(orderId);
        setNotifications(prev => ({ ...prev, [orderId]: { type: 'success', message: 'Annulation en cours...' } }));

        try {
            const { error } = await supabase.rpc('cancel_order', {
                order_id_to_cancel: orderId
            });

            if (error) throw error;

            setOrders(prevOrders =>
                prevOrders.map(order =>
                    order.id === orderId ? { ...order, status: 'Annulée' } : order
                )
            );
            setNotifications(prev => ({ ...prev, [orderId]: { type: 'success', message: 'Commande annulée avec succès.' }}));

        } catch (err: any) {
            console.error("Error cancelling order:", err);
            const errorMessage = err.message || "Une erreur inconnue est survenue.";
            setNotifications(prev => ({ ...prev, [orderId]: { type: 'error', message: `Impossible d'annuler la commande : ${errorMessage}` }}));
        } finally {
            setCancellingOrderId(null);
        }
    };
    
    const handleContactApp = async (shopId: string | undefined) => {
        if (!shopId) return;
        setContactingShopId(shopId);
        try {
            await supabase.rpc('get_or_create_conversation', { p_shop_id: shopId });
            navigate('/messages', { state: { openShopId: shopId } });
        } catch (err: any) {
            alert(`Erreur au démarrage du chat : ${err.message}`);
            console.error(err);
        } finally {
            setContactingShopId(null);
        }
    };


    const statusClasses: { [key: string]: string } = {
        'En attente': 'bg-yellow-100 text-yellow-800',
        'Confirmée': 'bg-blue-100 text-blue-800',
        'Expédiée': 'bg-indigo-100 text-indigo-800',
        'Livrée': 'bg-green-100 text-green-800',
        'Annulée': 'bg-red-100 text-red-800',
    };

    if (loading) {
        return <div className="container mx-auto px-4 py-10 text-center"><p>Chargement de vos commandes...</p></div>;
    }

    if (error) {
        return <div className="container mx-auto px-4 py-10 text-center text-red-600">{error}</div>;
    }

    return (
        <div className="bg-gray-50 min-h-screen">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <h1 className="text-4xl font-extrabold text-gray-800 mb-8">Mes Commandes</h1>
                
                {orders.length > 0 ? (
                    <div className="space-y-6">
                        {orders.map(order => {
                            const notification = notifications[order.id];
                            const shop = order.shops;
                            return (
                                <div key={order.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                                    <header className="bg-gray-100 p-4 border-b flex justify-between items-center flex-wrap gap-2">
                                        <div>
                                            <p className="text-sm text-gray-600">Commande passée le</p>
                                            <p className="font-semibold">{new Date(order.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm text-gray-600">Total</p>
                                            <p className="font-semibold">${order.total_price.toFixed(2)}</p>
                                        </div>
                                        <div className="w-full sm:w-auto text-right">
                                            <p className="text-sm text-gray-600">Commande n° <span className="font-mono">{order.id.substring(0, 8)}</span></p>
                                            <span className={`mt-1 inline-block px-3 py-1 text-sm font-semibold rounded-full ${statusClasses[order.status] || 'bg-gray-100 text-gray-800'}`}>{order.status}</span>
                                        </div>
                                    </header>
                                    <div className="p-6">
                                        <div className="flex items-center mb-6">
                                            <img src={shop?.logo_url || 'https://picsum.photos/seed/placeholder/200'} alt={shop?.name} className="w-12 h-12 rounded-full object-cover mr-4" />
                                            <div>
                                                <p className="font-bold text-lg text-gray-800">{shop?.name || 'Boutique inconnue'}</p>
                                            </div>
                                        </div>
                                        <h4 className="font-semibold mb-3 text-gray-700">Articles commandés</h4>
                                        <ul className="space-y-4">
                                            {order.order_items.map(item => (
                                                <li key={item.id} className="flex items-center space-x-4">
                                                    <img src={item.products?.image_url} alt={item.products?.name} className="w-20 h-20 rounded-lg object-cover bg-gray-200" />
                                                    <div className="flex-1">
                                                        <p className="font-semibold text-gray-900">{item.products?.name || 'Produit supprimé'}</p>
                                                        <p className="text-sm text-gray-500">Quantité: {item.quantity}</p>
                                                    </div>
                                                    <p className="font-semibold text-gray-700">${(item.price * item.quantity).toFixed(2)}</p>
                                                </li>
                                            ))}
                                        </ul>
                                        <div className="mt-6 pt-6 border-t flex flex-wrap-reverse gap-3 justify-end items-center">
                                            {order.status === 'En attente' && (
                                                <button 
                                                    onClick={() => handleCancelOrder(order.id)}
                                                    disabled={cancellingOrderId === order.id}
                                                    className="bg-red-500 text-white font-semibold px-4 py-2 rounded-md hover:bg-red-600 transition-colors text-sm disabled:bg-gray-400 disabled:cursor-wait"
                                                >
                                                    {cancellingOrderId === order.id ? 'Annulation...' : 'Annuler la commande'}
                                                </button>
                                            )}
                                             {shop?.is_premium && shop.whatsapp_number && (
                                                <a
                                                    href={`https://wa.me/${shop.whatsapp_number}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center justify-center space-x-2 bg-green-500 text-white font-semibold px-4 py-2 rounded-md hover:bg-green-600 transition-colors text-sm"
                                                >
                                                    <WhatsAppIcon className="w-4 h-4"/>
                                                    <span>WhatsApp</span>
                                                </a>
                                            )}
                                            <button
                                                onClick={() => handleContactApp(shop?.id)}
                                                disabled={contactingShopId === shop?.id}
                                                className="inline-flex items-center justify-center space-x-2 bg-orange-500 text-white font-semibold px-4 py-2 rounded-md hover:bg-orange-600 transition-colors text-sm disabled:bg-gray-400"
                                            >
                                                <MessageCircleIcon className="w-4 h-4"/>
                                                <span>Contacter via l'app</span>
                                            </button>
                                        </div>
                                        {notification && (
                                            <div className={`mt-4 text-sm p-3 rounded-md text-left ${notification.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                {notification.message}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-20 bg-white rounded-lg shadow-md">
                        <h2 className="text-2xl font-semibold text-gray-700">Vous n'avez pas encore passé de commande.</h2>
                        <p className="text-gray-500 mt-2">Explorez le marché et trouvez des produits incroyables !</p>
                        <Link to="/" className="mt-6 inline-block bg-orange-500 text-white font-bold py-3 px-6 rounded-full hover:bg-orange-600 transition-colors">
                            Commencer mes achats
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MyOrdersPage;
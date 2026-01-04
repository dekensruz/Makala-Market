import React, { useState, useEffect } from 'react';
import { useCart } from '../hooks/useCart';
import { supabase } from '../services/supabase';
import { XIcon, CheckCircleIcon, MessageCircleIcon, WhatsAppIcon } from './icons';
import { Shop } from '../types';
import { useNavigate, Link } from 'react-router-dom';

interface CheckoutModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const CheckoutModal: React.FC<CheckoutModalProps> = ({ isOpen, onClose }) => {
    const { cartItems, clearCart } = useCart();
    const navigate = useNavigate();

    // Form state
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [location, setLocation] = useState<string | null>(null);
    const [locationMessage, setLocationMessage] = useState<string>('');

    // Modal view and data state
    const [view, setView] = useState<'form' | 'success'>('form');
    const [shop, setShop] = useState<Shop | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isContacting, setIsContacting] = useState(false);

    useEffect(() => {
        if (isOpen) {
            // Reset state every time the modal opens
            setView('form');
            setError(null);
            setName('');
            setPhone('');
            setAddress('');
            setLocation(null);
            setLocationMessage('');
            
            if (cartItems.length > 0) {
                const shopId = cartItems[0].product.shop_id;
                const fetchShopData = async () => {
                    const { data, error } = await supabase.from('shops').select('*').eq('id', shopId).single();
                    if (error) {
                        console.error("Error fetching shop data for checkout", error);
                    } else {
                        setShop(data);
                    }
                };
                fetchShopData();
            }
        }
    }, [isOpen, cartItems]);

    const handleGetLocation = () => {
        if (!navigator.geolocation) {
            setLocationMessage("La géolocalisation n'est pas supportée par votre navigateur.");
            return;
        }
        setLocationMessage("Obtention de la position...");
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                setLocation(`${latitude},${longitude}`);
                setLocationMessage("✅ Position obtenue avec succès !");
            },
            () => {
                setLocationMessage("Impossible d'obtenir la position. Veuillez vérifier vos autorisations.");
            }
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (cartItems.length === 0) return;

        setLoading(true);
        setError(null);

        const shopId = cartItems[0].product.shop_id;
        const orderItemsParam = cartItems.map(item => ({
            product_id: item.product.id,
            quantity: item.quantity,
            price: item.product.price,
        }));

        try {
            const { error: rpcError } = await supabase.rpc('create_order', {
                shop_id_param: shopId,
                order_items_param: orderItemsParam,
                customer_name_param: name,
                customer_phone_param: phone,
                delivery_address_param: address,
                delivery_location_param: location,
            });

            if (rpcError) throw rpcError;

            clearCart();
            setView('success');

        } catch (err: any) {
            console.error('Error placing order:', err);
            setError(`Impossible de passer la commande. ${err.message}`);
        } finally {
            setLoading(false);
        }
    };
    
    const handleContactApp = async () => {
        if (!shop) return;
        setIsContacting(true);
        try {
            await supabase.rpc('get_or_create_conversation', { p_shop_id: shop.id });
            onClose(); // Close this modal first
            navigate('/messages', { state: { openShopId: shop.id } });
        } catch (err: any) {
            alert(`Erreur au démarrage du chat : ${err.message}`);
            console.error(err);
        } finally {
            setIsContacting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
                {view === 'form' ? (
                    <>
                        <header className="p-4 border-b flex justify-between items-center">
                            <h2 className="text-xl font-bold">Finaliser la commande</h2>
                            <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded-full"><XIcon className="w-6 h-6" /></button>
                        </header>
                        <form id="checkout-form" onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
                            {error && <p className="bg-red-100 text-red-700 p-3 rounded-md">{error}</p>}
                            <p className="text-sm text-gray-600">Veuillez fournir les informations ci-dessous pour la livraison.</p>
                            <div>
                                <label htmlFor="customerName" className="block text-sm font-medium text-gray-700">Nom complet</label>
                                <input id="customerName" type="text" value={name} onChange={e => setName(e.target.value)} required className="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500" />
                            </div>
                            <div>
                                <label htmlFor="customerPhone" className="block text-sm font-medium text-gray-700">Numéro de téléphone</label>
                                <input id="customerPhone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} required className="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500" />
                            </div>
                            <div>
                                <label htmlFor="customerAddress" className="block text-sm font-medium text-gray-700">Adresse de livraison / Instructions</label>
                                <textarea id="customerAddress" value={address} onChange={e => setAddress(e.target.value)} rows={3} required className="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500" placeholder="Ex: Av. des Eucalyptus, Q. Les Volcans, Réf. Hôtel La Joie..."></textarea>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Position GPS (Optionnel)</label>
                                <button type="button" onClick={handleGetLocation} className="mt-1 w-full bg-teal-50 text-teal-700 font-semibold px-4 py-2 rounded-md hover:bg-teal-100 transition-colors">
                                    Obtenir ma position actuelle
                                </button>
                                {locationMessage && <p className={`text-xs mt-1 ${location ? 'text-green-600' : 'text-gray-500'}`}>{locationMessage}</p>}
                            </div>
                        </form>
                        <footer className="p-4 border-t flex justify-end space-x-2 bg-gray-50 rounded-b-lg">
                            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">Annuler</button>
                            <button type="submit" form="checkout-form" disabled={loading} className="px-6 py-2 bg-orange-500 text-white font-bold rounded-md hover:bg-orange-600 disabled:bg-gray-400">
                                {loading ? "Confirmation..." : "Confirmer la commande"}
                            </button>
                        </footer>
                    </>
                ) : (
                    <>
                        <header className="p-4 border-b flex justify-between items-center">
                            <h2 className="text-xl font-bold">Commande Réussie !</h2>
                            <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded-full"><XIcon className="w-6 h-6" /></button>
                        </header>
                        <div className="p-8 text-center flex-grow flex flex-col justify-center">
                            <CheckCircleIcon className="w-20 h-20 text-green-500 mx-auto mb-4" />
                            <h3 className="text-2xl font-bold text-gray-800">Merci pour votre commande !</h3>
                            <p className="text-gray-600 mt-2">Votre commande a été transmise au vendeur. Il vous contactera bientôt pour la confirmation et la livraison.</p>
                            <div className="mt-8 space-y-3 w-full max-w-sm mx-auto">
                                <button
                                    onClick={handleContactApp}
                                    disabled={isContacting}
                                    className="w-full flex items-center justify-center space-x-2 bg-orange-500 text-white font-bold py-3 px-4 rounded-lg hover:bg-orange-600 transition-colors disabled:bg-gray-400"
                                >
                                    <MessageCircleIcon className="w-5 h-5"/>
                                    <span>{isContacting ? 'Ouverture...' : "Contacter le vendeur via l'app"}</span>
                                </button>
                                {shop?.is_premium && shop.whatsapp_number && (
                                    <a
                                        href={`https://wa.me/${shop.whatsapp_number}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full flex items-center justify-center space-x-2 bg-green-500 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-600 transition-colors"
                                    >
                                        <WhatsAppIcon className="w-5 h-5"/>
                                        <span>Contacter sur WhatsApp</span>
                                    </a>
                                )}
                                <Link
                                    to="/my-orders"
                                    onClick={onClose}
                                    className="w-full block bg-gray-200 text-gray-800 font-bold py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors"
                                >
                                    Voir mes commandes
                                </Link>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default CheckoutModal;

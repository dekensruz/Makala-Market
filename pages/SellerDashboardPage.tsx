import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StoreIcon, PlusCircleIcon, TrashIcon, EditIcon, XIcon, ShoppingCartIcon, ArchiveIcon, BoxIcon, SettingsIcon, LocateIcon, PremiumIcon, UploadIcon, SendIcon, CheckCircleIcon, HelpCircleIcon, MessageCircleIcon, WhatsAppIcon } from '../components/icons';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabase';
import { Shop, Product, Order, PremiumRequest, SupportMessage, Conversation, ConversationMessage } from '../types';
import { v4 as uuidv4 } from 'uuid';

declare var L: any; // Use Leaflet from global scope

/**
 * A component that securely loads and displays an image from a private Supabase bucket.
 */
const SignedImage: React.FC<{ path: string; bucket: string }> = ({ path, bucket }) => {
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        if (!path) return;
        let isMounted = true;
        const getSignedUrl = async () => {
            const { data, error } = await supabase.storage
                .from(bucket)
                .createSignedUrl(path, 60 * 5); // URL is valid for 5 minutes

            if (isMounted) {
                if (error) {
                    console.error('Error creating signed URL:', error);
                    setError(true);
                } else {
                    setImageUrl(data.signedUrl);
                }
            }
        };

        getSignedUrl();

        return () => { isMounted = false; };
    }, [path, bucket]);

    if (error) {
        return <div className="mt-2 text-xs text-red-600">Impossible de charger l'image.</div>;
    }
    
    if (!imageUrl) {
        return <div className="mt-2 w-48 h-32 rounded-lg bg-gray-200 animate-pulse"></div>;
    }

    return (
        <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block">
            <img src={imageUrl} alt="Preuve de paiement" className="max-w-xs h-auto rounded-lg cursor-pointer" />
        </a>
    );
};

// Modal to add a product (unchanged from previous version, but included for completeness)
const AddProductModal: React.FC<{ isOpen: boolean; onClose: () => void; onProductAdded: () => void; shop: Shop; userId: string; }> = ({ isOpen, onClose, onProductAdded, shop, userId }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [quantity, setQuantity] = useState('');
    const [image, setImage] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const resetForm = useCallback(() => {
        setName('');
        setDescription('');
        setPrice('');
        setQuantity('');
        setImage(null);
        setError(null);
    }, []);

    useEffect(() => {
        if (isOpen) {
            resetForm();
        }
    }, [isOpen, resetForm]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setImage(e.target.files[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!image) {
            setError("Une image est requise pour le produit.");
            return;
        }
        setLoading(true);
        setError(null);

        try {
            const fileExt = image.name.split('.').pop();
            const fileName = `${userId}/${shop.id}/${uuidv4()}.${fileExt}`;
            const { error: uploadError } = await supabase.storage
                .from('product-images')
                .upload(fileName, image);

            if (uploadError) throw uploadError;

            const { data: urlData } = supabase.storage
                .from('product-images')
                .getPublicUrl(fileName);

            if (!urlData) throw new Error("Could not get public URL for the image.");

            const newProduct = {
                name,
                description,
                price: parseFloat(price),
                quantity: parseInt(quantity, 10),
                image_url: urlData.publicUrl,
                shop_id: shop.id,
                user_id: userId,
            };

            const { error: insertError } = await supabase.from('products').insert(newProduct);
            if (insertError) throw insertError;
            
            onProductAdded();
            onClose();

        } catch (err: any) {
            console.error("Error creating product:", err);
            setError(err.message || "Une erreur est survenue lors de l'ajout du produit.");
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
                <header className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-xl font-bold">Ajouter un nouveau produit</h2>
                    <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded-full"><XIcon className="w-6 h-6" /></button>
                </header>
                <form id="add-product-form" onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
                    {error && <p className="bg-red-100 text-red-700 p-3 rounded-md">{error}</p>}
                     <div>
                        <label htmlFor="productName" className="block text-sm font-medium text-gray-700">Nom du produit</label>
                        <input id="productName" type="text" value={name} onChange={e => setName(e.target.value)} required className="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500" />
                    </div>
                    <div>
                        <label htmlFor="productDesc" className="block text-sm font-medium text-gray-700">Description</label>
                        <textarea id="productDesc" value={description} onChange={e => setDescription(e.target.value)} rows={3} required className="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label htmlFor="productPrice" className="block text-sm font-medium text-gray-700">Prix ($)</label>
                            <input id="productPrice" type="number" value={price} onChange={e => setPrice(e.target.value)} required min="0" step="0.01" className="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500" />
                        </div>
                        <div>
                            <label htmlFor="productQuantity" className="block text-sm font-medium text-gray-700">Quantité</label>
                            <input id="productQuantity" type="number" value={quantity} onChange={e => setQuantity(e.target.value)} required min="0" className="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500" />
                        </div>
                    </div>
                     <div>
                        <label htmlFor="productImage" className="block text-sm font-medium text-gray-700">Image du produit</label>
                        <input id="productImage" type="file" onChange={handleFileChange} required accept="image/png, image/jpeg" className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100"/>
                        {image && <p className="text-xs text-gray-500 mt-1">{image.name}</p>}
                    </div>
                </form>
                <footer className="p-4 border-t flex justify-end space-x-2 bg-gray-50 rounded-b-lg">
                    <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">Annuler</button>
                    <button type="submit" form="add-product-form" disabled={loading} className="px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 disabled:bg-gray-400">
                         {loading ? "Ajout en cours..." : "Ajouter le produit"}
                    </button>
                </footer>
            </div>
        </div>
    );
};

const CreateShopForm: React.FC<{ onShopCreated: () => void }> = ({ onShopCreated }) => {
    const { session } = useAuth();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleCreateShop = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!session) return;
        setLoading(true);
        setError(null);
        try {
            const { error } = await supabase.from('shops').insert([
                { name, description, user_id: session.user.id }
            ]);
            if (error) throw error;
            onShopCreated();
        } catch (err: any) {
            setError("Erreur lors de la création de la boutique. Veuillez réessayer.");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <div className="flex-1 flex flex-col items-center justify-center bg-gray-100 p-6">
            <div className="w-full max-w-lg bg-white rounded-lg shadow-xl p-8 text-center">
                <StoreIcon className="h-16 w-16 text-orange-500 mx-auto mb-4" />
                <h2 className="text-3xl font-bold text-gray-800 mb-2">Créez votre boutique</h2>
                <p className="text-gray-600 mb-8">Commencez à vendre sur Makala Market en quelques minutes.</p>
                
                {error && <p className="bg-red-100 text-red-700 p-3 rounded-md mb-4">{error}</p>}
                
                <form onSubmit={handleCreateShop} className="space-y-6 text-left">
                     <div>
                        <label htmlFor="shopName" className="block text-sm font-medium text-gray-700">Nom de la boutique</label>
                        <input
                            id="shopName" type="text" value={name} onChange={(e) => setName(e.target.value)} required
                            className="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500"
                            placeholder="Ex: Produits Frais de Goma"
                        />
                    </div>
                    <div>
                        <label htmlFor="shopDescription" className="block text-sm font-medium text-gray-700">Description courte</label>
                        <textarea
                            id="shopDescription" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} required
                            className="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500"
                            placeholder="Ex: La meilleure source de fruits et légumes frais..."
                        />
                    </div>
                    <button
                        type="submit" disabled={loading}
                        className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-lg font-medium text-white bg-orange-500 hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:bg-gray-400"
                    >
                        {loading ? 'Création en cours...' : 'Créer ma boutique'}
                    </button>
                </form>
            </div>
        </div>
    )
}

const ProductsTab: React.FC<{ shop: Shop; products: Product[]; loading: boolean; onAddProduct: () => void; onDeleteProduct: (productId: string, imageUrl: string) => void; canAddProduct: boolean; productLimit: number; }> = ({ shop, products, loading, onAddProduct, onDeleteProduct, canAddProduct, productLimit }) => (
    <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold">Vos Produits</h3>
            <button onClick={onAddProduct} disabled={!canAddProduct} className="flex items-center space-x-2 bg-orange-500 text-white font-semibold px-4 py-2 rounded-md hover:bg-orange-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed">
                <PlusCircleIcon className="w-5 h-5"/>
                <span>Ajouter un produit</span>
            </button>
        </div>
        {!canAddProduct && <p className="text-sm text-amber-700 bg-amber-100 p-2 rounded-md mb-4">Vous avez atteint la limite de {productLimit} produits pour le plan gratuit. Passez à Premium pour en ajouter plus.</p>}
       
        {loading ? (
            <p>Chargement des produits...</p>
        ) : products.length > 0 ? (
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th scope="col" className="px-6 py-3">Produit</th>
                            <th scope="col" className="px-6 py-3">Prix</th>
                            <th scope="col" className="px-6 py-3">Quantité</th>
                            <th scope="col" className="px-6 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.map(product => (
                            <tr key={product.id} className="bg-white border-b hover:bg-gray-50">
                                <th scope="row" className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap flex items-center space-x-3">
                                    <img src={product.image_url} alt={product.name} className="w-10 h-10 rounded-md object-cover" />
                                    <span>{product.name}</span>
                                </th>
                                <td className="px-6 py-4">${product.price.toFixed(2)}</td>
                                <td className="px-6 py-4">{product.quantity}</td>
                                <td className="px-6 py-4 text-right space-x-2">
                                     <button className="p-1 text-gray-500 hover:text-orange-500" title="Modifier (à venir)"><EditIcon className="w-5 h-5"/></button>
                                     <button onClick={() => onDeleteProduct(product.id, product.image_url)} className="p-1 text-gray-500 hover:text-red-500" title="Supprimer"><TrashIcon className="w-5 h-5"/></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        ) : (
            <div className="text-center py-12 border-2 border-dashed rounded-lg">
                <p className="text-gray-500">Vous n'avez encore aucun produit.</p>
                <p className="text-sm text-gray-400">Cliquez sur "Ajouter un produit" pour commencer.</p>
            </div>
        )}
   </div>
);

const OrdersTab: React.FC<{ shopId: string }> = ({ shopId }) => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchOrders = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('orders')
            .select(`
                *,
                order_items (
                    *,
                    products ( name, image_url )
                )
            `)
            .eq('shop_id', shopId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error("Error fetching orders:", error);
        } else {
            setOrders(data as Order[]);
        }
        setLoading(false);
    }, [shopId]);

    useEffect(() => {
        fetchOrders();

        const channel = supabase.channel(`public:orders:shop_id=eq.${shopId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `shop_id=eq.${shopId}` },
                (payload) => {
                    console.log('Order change received!', payload)
                    fetchOrders();
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel);
        }

    }, [shopId, fetchOrders]);
    
    const handleStatusChange = async (orderId: string, newStatus: string) => {
        const { error } = await supabase
            .from('orders')
            .update({ status: newStatus })
            .eq('id', orderId);
            
        if (error) {
            alert("Erreur lors de la mise à jour du statut.");
            console.error(error);
        } else {
            setOrders(orders.map(o => o.id === orderId ? {...o, status: newStatus} : o));
        }
    };

    const statusClasses: { [key: string]: string } = {
        'En attente': 'bg-yellow-100 text-yellow-800',
        'Confirmée': 'bg-blue-100 text-blue-800',
        'Expédiée': 'bg-indigo-100 text-indigo-800',
        'Livrée': 'bg-green-100 text-green-800',
        'Annulée': 'bg-red-100 text-red-800',
    };

    if (loading) return <p>Chargement des commandes...</p>;

    return (
        <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-xl font-bold mb-4">Vos Commandes</h3>
            {orders.length > 0 ? (
                <div className="space-y-4">
                    {orders.map(order => (
                        <div key={order.id} className="border rounded-lg p-4 bg-gray-50">
                            <div className="flex justify-between items-start flex-wrap gap-2">
                                <div>
                                    <p className="font-bold text-lg">Commande #{order.id.substring(0, 8)}</p>
                                    <p className="text-sm text-gray-500">Client: {order.customer_name || 'N/A'}</p>
                                    <p className="text-sm text-gray-500">Date: {new Date(order.created_at).toLocaleDateString()}</p>
                                </div>
                                <div className="text-right">
                                     <p className="font-bold text-lg">${order.total_price.toFixed(2)}</p>
                                     <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusClasses[order.status] || 'bg-gray-100 text-gray-800'}`}>{order.status}</span>
                                </div>
                            </div>

                            {/* Delivery Info */}
                             {(order.customer_name || order.customer_phone || order.delivery_address) && (
                                <div className="mt-4 pt-4 border-t">
                                    <h4 className="font-semibold mb-2">Informations de livraison</h4>
                                    <div className="text-sm text-gray-700 space-y-1">
                                        <p><strong>Nom:</strong> {order.customer_name}</p>
                                        <p><strong>Téléphone:</strong> {order.customer_phone}</p>
                                        <p><strong>Adresse:</strong> {order.delivery_address}</p>
                                        {order.delivery_location && (
                                            <p><strong>Position:</strong> <a href={`https://www.google.com/maps?q=${order.delivery_location}`} target="_blank" rel="noopener noreferrer" className="text-orange-600 hover:underline">Voir sur la carte</a></p>
                                        )}
                                    </div>
                                </div>
                             )}

                            {/* Order Items */}
                            <div className="mt-4 pt-4 border-t">
                                <h4 className="font-semibold mb-2">Articles commandés</h4>
                                <ul className="space-y-3">
                                {order.order_items.map(item => (
                                    <li key={item.id} className="flex items-center justify-between gap-4">
                                        <div className="flex items-center space-x-3 flex-1">
                                            <img src={item.products?.image_url || 'https://via.placeholder.com/150'} alt={item.products?.name} className="w-12 h-12 rounded-md object-cover bg-gray-200" />
                                            <div className="flex-1">
                                                <p className="font-semibold text-gray-800">{item.products?.name || 'Produit supprimé'}</p>
                                                <p className="text-sm text-gray-500">{item.quantity} x ${item.price.toFixed(2)}</p>
                                            </div>
                                        </div>
                                        <p className="font-semibold text-gray-700">${(item.quantity * item.price).toFixed(2)}</p>
                                    </li>
                                ))}
                                </ul>
                            </div>
                             <div className="mt-4 pt-4 border-t flex justify-end">
                                <select 
                                    value={order.status}
                                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                                    className="px-3 py-1.5 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500 text-sm"
                                >
                                    <option>En attente</option>
                                    <option>Confirmée</option>
                                    <option>Expédiée</option>
                                    <option>Livrée</option>
                                    <option>Annulée</option>
                                </select>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                    <p className="text-gray-500">Vous n'avez reçu aucune commande pour le moment.</p>
                </div>
            )}
        </div>
    );
};

const ShopSettingsTab: React.FC<{ shop: Shop; onShopUpdate: () => void }> = ({ shop, onShopUpdate }) => {
    // Location state
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<any | null>(null);
    const markerRef = useRef<any | null>(null);
    const [currentPosition, setCurrentPosition] = useState<[number, number] | null>(() => {
        if (shop.location) {
            const [lat, lng] = shop.location.split(',').map(Number);
            if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
        }
        return null;
    });
    const [geoLoadingMessage, setGeoLoadingMessage] = useState<string>('');

    // WhatsApp state
    const [whatsappNumber, setWhatsappNumber] = useState(shop.whatsapp_number || '');
    
    // General state
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);


    useEffect(() => {
        if (mapContainerRef.current && !mapRef.current) {
            const gomaCoords: [number, number] = [-1.6749, 29.2285];
            const initialView = currentPosition || gomaCoords;
            const map = L.map(mapContainerRef.current).setView(initialView, 13);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(map);
            mapRef.current = map;
            map.on('click', (e: any) => {
                setCurrentPosition([e.latlng.lat, e.latlng.lng]);
                setMessage(null);
            });
        }
    }, []);

    useEffect(() => {
        if (mapRef.current && currentPosition) {
            if (markerRef.current) {
                markerRef.current.setLatLng(currentPosition);
            } else {
                markerRef.current = L.marker(currentPosition).addTo(mapRef.current);
            }
        }
    }, [currentPosition]);
    
    const handleSetCurrentLocation = () => {
        if (!navigator.geolocation) {
            setGeoLoadingMessage("La géolocalisation n'est pas supportée par votre navigateur.");
            return;
        }
        setGeoLoadingMessage("Recherche de votre position...");
        setMessage(null);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                const newPos: [number, number] = [latitude, longitude];
                setCurrentPosition(newPos);
                if (mapRef.current) mapRef.current.setView(newPos, 16);
                setGeoLoadingMessage("✅ Position définie ! N'oubliez pas d'enregistrer.");
            },
            () => {
                setGeoLoadingMessage("Impossible d'obtenir la position. Veuillez autoriser l'accès et réessayer.");
            },
            { enableHighAccuracy: true }
        );
    };

    const handleSaveSettings = async () => {
        setLoading(true);
        setMessage(null);
        try {
            const locationString = currentPosition ? `${currentPosition[0]},${currentPosition[1]}` : null;
            const { error } = await supabase
                .from('shops')
                .update({ 
                    location: locationString,
                    whatsapp_number: whatsappNumber || null
                })
                .eq('id', shop.id);

            if (error) throw error;
            
            setMessage({ type: 'success', text: '✅ Paramètres enregistrés avec succès !' });
            onShopUpdate();
        } catch (err: any) {
            setMessage({ type: 'error', text: "Erreur lors de l'enregistrement." });
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow space-y-8">
            <div>
                <h3 className="text-xl font-bold mb-2">Emplacement de la Boutique</h3>
                <p className="text-gray-600 mb-4">
                    Si vous êtes à votre boutique, cliquez sur "Utiliser ma position actuelle". Sinon, cliquez sur la carte pour définir manuellement l'emplacement.
                </p>
                <button onClick={handleSetCurrentLocation} className="flex items-center justify-center w-full sm:w-auto bg-teal-500 text-white font-semibold px-4 py-2 rounded-md hover:bg-teal-600 transition-colors">
                    <LocateIcon className="w-5 h-5 mr-2" />
                    Utiliser ma position actuelle
                </button>
                {geoLoadingMessage && <p className="text-sm text-gray-600 mt-2">{geoLoadingMessage}</p>}
                <div ref={mapContainerRef} style={{ height: '400px', borderRadius: '8px', marginTop: '1rem', zIndex: 0 }} />
            </div>

            <div className="pt-8 border-t">
                 <h3 className="text-xl font-bold mb-2">Numéro WhatsApp</h3>
                 <p className="text-gray-600 mb-4">
                    Permettez aux clients de vous contacter directement sur WhatsApp (visible uniquement si vous êtes Premium). Incluez l'indicatif du pays (ex: 243...).
                </p>
                <div className="flex items-center space-x-2 max-w-sm">
                     <WhatsAppIcon className="w-6 h-6 text-gray-400" />
                     <input
                        type="tel"
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value)}
                        placeholder="Ex: 243999999999"
                        className="block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500"
                     />
                </div>
            </div>

            <div className="pt-8 border-t text-right">
                {message && (
                    <div className={`p-3 rounded-md mb-4 text-sm text-left ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {message.text}
                    </div>
                )}
                <button 
                    onClick={handleSaveSettings}
                    disabled={loading}
                    className="bg-orange-500 text-white font-semibold px-6 py-3 rounded-md hover:bg-orange-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                    {loading ? "Enregistrement..." : "Enregistrer tous les paramètres"}
                </button>
            </div>
        </div>
    );
};

const PremiumTab: React.FC<{ shop: Shop; onShopUpdate: () => void; }> = ({ shop, onShopUpdate }) => {
    const { session } = useAuth();
    const [loading, setLoading] = useState(true);
    const [instructions, setInstructions] = useState('');
    const [request, setRequest] = useState<PremiumRequest | null>(null);
    const [messages, setMessages] = useState<SupportMessage[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submissionStatus, setSubmissionStatus] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    
    useEffect(scrollToBottom, [messages]);
    
    const fetchInitialData = useCallback(async () => {
        if (!session) return;
        setLoading(true);
        setError(null);
        try {
            const [req, inst] = await Promise.all([
                supabase.from('premium_requests').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(1).single(),
                supabase.from('payment_instructions').select('content').eq('id', 1).single()
            ]);

            if (inst.error) throw new Error("Could not load payment instructions.");
            setInstructions(inst.data.content);

            if (req.data) {
                setRequest(req.data as PremiumRequest);
            }
        } catch (err: any) {
             if (err.code !== 'PGRST116') { // Ignore 'No rows found' for requests
                console.error("Error fetching initial data:", err);
                setError("Impossible de charger les données. Veuillez rafraîchir la page.");
            }
        } finally {
            setLoading(false);
        }
    }, [session]);

    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    useEffect(() => {
        if (!request) return;

        const fetchMessages = async () => {
            const { data, error } = await supabase
                .from('support_messages')
                .select('*')
                .eq('request_id', request.id)
                .order('created_at', { ascending: true });
            if (error) {
                setError("Impossible de charger les messages.");
            } else {
                setMessages(data);
            }
        };

        fetchMessages();

        const channel = supabase.channel(`support-channel-${request.id}`)
            .on<SupportMessage>('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages', filter: `request_id=eq.${request.id}` },
                payload => {
                    setMessages(currentMessages => [...currentMessages, payload.new]);
                }
            )
            .subscribe();
            
        return () => {
            supabase.removeChannel(channel);
        };

    }, [request]);

    const handleCreateRequest = async () => {
        if (!session) return;
        setLoading(true);
        const { data, error } = await supabase
            .from('premium_requests')
            .insert({ user_id: session.user.id, shop_id: shop.id })
            .select()
            .single();

        if (error) {
            setError("Impossible de démarrer une nouvelle demande.");
            console.error(error);
        } else {
            setRequest(data);
        }
        setLoading(false);
    };
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        setImageFile(file);
        if (imagePreview) {
            URL.revokeObjectURL(imagePreview);
        }
        if (file) {
            setImagePreview(URL.createObjectURL(file));
        } else {
            setImagePreview(null);
        }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if ((!newMessage.trim() && !imageFile) || !request || !session) return;
        
        setIsSubmitting(true);
        setError(null);
        setSubmissionStatus("Envoi en cours...");
        let imagePath: string | undefined = undefined;

        try {
            if (imageFile) {
                setSubmissionStatus("Téléchargement de votre preuve...");
                const fileExt = imageFile.name.split('.').pop();
                const fileName = `${session.user.id}/${request.id}/${uuidv4()}.${fileExt}`;
                const { error: uploadError } = await supabase.storage
                    .from('payment-proofs')
                    .upload(fileName, imageFile);

                if (uploadError) throw uploadError;

                imagePath = fileName;
            }
            
            setSubmissionStatus("Enregistrement du message...");
            const { error: insertError } = await supabase.from('support_messages').insert({
                request_id: request.id,
                sender_id: session.user.id,
                content: newMessage.trim() || undefined,
                image_url: imagePath
            });

            if (insertError) throw insertError;

            // Clear inputs on success
            setSubmissionStatus(null);
            setNewMessage('');
            setImageFile(null);
            if (imagePreview) URL.revokeObjectURL(imagePreview);
            setImagePreview(null);
            if (fileInputRef.current) fileInputRef.current.value = '';

        } catch (err: any) {
            console.error("Error sending message:", err);
            setError("Échec de l'envoi du message. Veuillez réessayer.");
            setSubmissionStatus(null);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    if (loading) {
        return <div className="bg-white p-6 rounded-lg shadow animate-pulse"><div className="h-20 bg-gray-200 rounded"></div></div>
    }

    if (error && !messages.length) { // Only show full-page error if there's nothing else to show
        return <div className="bg-red-100 text-red-700 p-4 rounded-lg">{error}</div>
    }
    
    // Main View Logic
    if (shop.is_premium) {
        return (
            <div className="bg-white rounded-lg shadow">
                 <div className="p-8 text-center bg-gradient-to-br from-teal-500 to-green-500 text-white rounded-t-lg">
                    <PremiumIcon className="w-16 h-16 mx-auto mb-4" />
                    <h3 className="text-2xl font-bold">Vous êtes un vendeur Premium !</h3>
                    <p className="text-teal-100">Besoin d'aide ? Contactez-nous directement ici.</p>
                </div>
                <div className="flex flex-col" style={{height: '60vh'}}>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                        {/* Chat history */}
                         {messages.map(msg => (
                            <div key={msg.id} className={`flex items-end gap-3 max-w-[85%] ${msg.sender_id === session?.user.id ? 'flex-row-reverse ml-auto' : 'mr-auto'}`}>
                                <div className={`px-4 py-2 rounded-2xl ${msg.sender_id === session?.user.id ? 'bg-orange-500 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
                                    {msg.content && <p className="text-sm">{msg.content}</p>}
                                    {msg.image_url && <SignedImage path={msg.image_url} bucket="payment-proofs" />}
                                    <p className="text-xs opacity-75 mt-1 text-right">{new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                                </div>
                            </div>
                        ))}
                        <div ref={messagesEndRef}></div>
                    </div>
                    {/* Chat form */}
                     <form onSubmit={handleSendMessage} className="p-4 border-t bg-gray-50">
                        <div className="flex items-center space-x-2">
                             <input type="text" value={newMessage} onChange={e => setNewMessage(e.target.value)} placeholder="Posez votre question ici..."
                                className="w-full px-4 py-2 bg-white border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-orange-400"
                                disabled={isSubmitting}/>
                            <button type="submit" disabled={isSubmitting || !newMessage.trim()} className="bg-orange-500 text-white p-3 rounded-full hover:bg-orange-600 disabled:bg-gray-300 transition-colors">
                                <SendIcon className="w-5 h-5"/>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        )
    }

    const canStartNewRequest = !request || request.status === 'rejetée' || request.status === 'approuvée';

    return (
        <div className="bg-white rounded-lg shadow">
            {!request || canStartNewRequest ? (
                <div className="p-8 text-center">
                    <PremiumIcon className="w-16 h-16 text-amber-400 mx-auto mb-4" />
                     {request?.status === 'rejetée' && (
                        <p className="p-3 bg-red-100 text-red-700 rounded-md mb-4">Votre précédente demande a été rejetée. Vous pouvez soumettre une nouvelle preuve de paiement.</p>
                     )}
                    <h3 className="text-2xl font-bold text-gray-800">Prêt à passer au niveau supérieur ?</h3>
                    <div className="prose prose-sm max-w-none bg-gray-50 p-4 rounded-md my-6 text-left" dangerouslySetInnerHTML={{ __html: instructions }} />
                    <div className="grid sm:grid-cols-2 gap-4">
                        <button onClick={handleCreateRequest} disabled={loading} className="w-full flex items-center justify-center space-x-2 bg-orange-500 text-white font-bold py-3 px-6 rounded-full hover:bg-orange-600 transition-colors disabled:bg-gray-400">
                            <CheckCircleIcon className="w-6 h-6"/>
                            <span>J'ai payé, démarrer la vérification</span>
                        </button>
                        <button onClick={handleCreateRequest} disabled={loading} className="w-full flex items-center justify-center space-x-2 bg-teal-500 text-white font-bold py-3 px-6 rounded-full hover:bg-teal-600 transition-colors disabled:bg-gray-400">
                            <HelpCircleIcon className="w-6 h-6"/>
                            <span>J'ai une question (Assistance)</span>
                        </button>
                    </div>
                </div>
            ) : ( // This part handles the "en attente" state
                <div className="flex flex-col" style={{height: '75vh'}}>
                    <header className="p-4 border-b">
                        <h3 className="text-xl font-bold">Assistance & Vérification Premium</h3>
                        <p className="text-sm text-gray-500">Statut de la demande : <span className="font-semibold text-orange-600">{request.status}</span></p>
                        {request.status === 'en attente' && <p className="text-sm text-gray-500 animate-pulse">Votre demande est en cours de révision par un administrateur.</p>}
                    </header>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                        {messages.map(msg => (
                            <div key={msg.id} className={`flex items-end gap-3 max-w-[85%] ${msg.sender_id === session?.user.id ? 'flex-row-reverse ml-auto' : 'mr-auto'}`}>
                                <div className={`px-4 py-2 rounded-2xl ${msg.sender_id === session?.user.id ? 'bg-orange-500 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
                                    {msg.content && <p className="text-sm">{msg.content}</p>}
                                    {msg.image_url && <SignedImage path={msg.image_url} bucket="payment-proofs" />}
                                    <p className="text-xs opacity-75 mt-1 text-right">{new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                                </div>
                            </div>
                        ))}
                        <div ref={messagesEndRef}></div>
                    </div>
                    <form onSubmit={handleSendMessage} className="p-4 border-t bg-gray-50">
                        {imagePreview && (
                            <div className="mb-2 relative w-24 h-24">
                                <img src={imagePreview} alt="Aperçu" className="rounded-lg object-cover w-full h-full" />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setImageFile(null);
                                        if (imagePreview) URL.revokeObjectURL(imagePreview);
                                        setImagePreview(null);
                                        if (fileInputRef.current) fileInputRef.current.value = '';
                                    }}
                                    className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 shadow-md"
                                    aria-label="Retirer l'image"
                                >
                                    <XIcon className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                        <div className="flex items-center space-x-2">
                             <input
                                type="text"
                                value={newMessage}
                                onChange={e => setNewMessage(e.target.value)}
                                placeholder={request.status === 'en attente' ? 'Écrivez un message ou ajoutez une preuve...' : 'Votre demande est en cours de révision.'}
                                className="w-full px-4 py-2 bg-white border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-orange-400"
                                disabled={isSubmitting || request.status !== 'en attente'}
                            />
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                className="hidden"
                                accept="image/png, image/jpeg, image/gif"
                                disabled={isSubmitting || request.status !== 'en attente'}
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isSubmitting || request.status !== 'en attente'}
                                className="p-3 border rounded-full text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                                title="Joindre une preuve de paiement"
                            >
                                <UploadIcon className="w-5 h-5"/>
                            </button>
                            <button type="submit" disabled={isSubmitting || request.status !== 'en attente' || (!newMessage.trim() && !imageFile)} className="bg-orange-500 text-white p-3 rounded-full hover:bg-orange-600 disabled:bg-gray-300 transition-colors">
                                <SendIcon className="w-5 h-5"/>
                            </button>
                        </div>
                         <div className="h-5 mt-2 text-center">
                            {isSubmitting && submissionStatus && (
                                <p className="text-sm text-gray-600 animate-pulse">{submissionStatus}</p>
                            )}
                            {!isSubmitting && error && (
                                <p className="text-sm text-red-600">{error}</p>
                            )}
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};

const MessagesTab: React.FC<{ shop: Shop }> = ({ shop }) => {
    const { session } = useAuth();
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
        setLoadingConvos(true);
        const { data: convosData, error: convosError } = await supabase
            .from('conversations')
            .select('*')
            .eq('shop_id', shop.id)
            .order('updated_at', { ascending: false });
            
        if (convosError) {
            console.error("Error fetching conversations:", convosError);
            setConversations([]);
        } else if (convosData.length > 0) {
            const userIds = convosData.map(c => c.user_id);
            const { data: profilesData, error: profilesError } = await supabase
                .from('profiles')
                .select('id, email')
                .in('id', userIds);

            if (profilesError) {
                console.error("Error fetching profiles for conversations:", profilesError);
            }

            const profilesMap = new Map(profilesData?.map(p => [p.id, p.email]));
            const combinedData = convosData.map(convo => ({
                ...convo,
                profiles: { email: profilesMap.get(convo.user_id) || 'Client Inconnu' }
            }));
            setConversations(combinedData as Conversation[]);

        } else {
             setConversations([]);
        }
        setLoadingConvos(false);
    }, [shop.id]);

    useEffect(() => {
        fetchConversations();
        const channel = supabase.channel(`seller-convos-${shop.id}`)
            .on('postgres_changes', 
                { event: '*', schema: 'public', table: 'conversations', filter: `shop_id=eq.${shop.id}` },
                () => {
                    fetchConversations();
                }
            )
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [shop.id, fetchConversations]);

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
        
        const channel = supabase.channel(`seller-chat-${selectedConversation.id}`)
            .on<ConversationMessage>('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversation_messages', filter: `conversation_id=eq.${selectedConversation.id}` },
                payload => setMessages(m => [...m, payload.new]))
            .subscribe();
            
        return () => { supabase.removeChannel(channel); };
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
        <div className="bg-white rounded-lg shadow flex" style={{ height: 'calc(100vh - 200px)' }}>
            <div className="w-1/3 border-r flex flex-col">
                <header className="p-4 border-b">
                    <h3 className="font-bold text-lg">Conversations</h3>
                </header>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {loadingConvos && <p className="p-4 text-gray-500">Chargement...</p>}
                    {!loadingConvos && conversations.length === 0 && <p className="p-4 text-gray-500">Aucune conversation pour le moment.</p>}
                    <ul>
                        {conversations.map(convo => (
                            <li key={convo.id}>
                                <button onClick={() => setSelectedConversation(convo)} className={`w-full text-left p-4 border-b hover:bg-gray-50 ${selectedConversation?.id === convo.id ? 'bg-orange-50' : ''}`}>
                                    <p className="font-semibold truncate">{convo.profiles?.email || 'Client Anonyme'}</p>
                                    <p className="text-xs text-gray-400">Dernière activité: {new Date(convo.updated_at).toLocaleString('fr-FR')}</p>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <div className="w-2/3 flex flex-col">
                {selectedConversation ? (
                     <div className="flex flex-col h-full">
                         <header className="p-4 border-b flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold">Chat avec <span className="text-orange-600">{selectedConversation.profiles?.email || 'un client'}</span></h3>
                         </header>
                         <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                             {loadingMessages ? <p className="text-center text-gray-500">Chargement des messages...</p> : messages.map(msg => (
                                <div key={msg.id} className={`flex items-end gap-3 max-w-[85%] ${msg.sender_id === session?.user.id ? 'flex-row-reverse ml-auto' : 'mr-auto'}`}>
                                    <div className={`px-4 py-2 rounded-2xl ${msg.sender_id === session?.user.id ? 'bg-orange-500 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
                                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                        <p className="text-xs opacity-75 mt-1 text-right">{new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                                    </div>
                                </div>
                             ))}
                             <div ref={messagesEndRef} />
                         </div>
                         <form onSubmit={handleSendMessage} className="p-4 border-t bg-gray-50">
                             <div className="flex items-center space-x-2">
                                <input type="text" value={newMessage} onChange={e => setNewMessage(e.target.value)} placeholder="Écrire un message..." className="w-full px-4 py-2 bg-white border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-orange-400" disabled={isSending} />
                                <button type="submit" disabled={isSending || !newMessage.trim()} className="bg-orange-500 text-white p-3 rounded-full hover:bg-orange-600 disabled:bg-gray-300"><SendIcon className="w-5 h-5"/></button>
                             </div>
                         </form>
                     </div>
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-500">
                        <p>Sélectionnez une conversation pour commencer à discuter.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

const ShopDashboard: React.FC<{ shop: Shop; onShopUpdate: () => void; activeTab: string; setActiveTab: (tab: 'products' | 'orders' | 'messages' | 'settings' | 'premium') => void; }> = ({ shop, onShopUpdate, activeTab, setActiveTab }) => {
    const { session } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);
    const [loadingProducts, setLoadingProducts] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const productLimit = 3;
    const canAddProduct = shop.is_premium || products.length < productLimit;

    const fetchProducts = useCallback(async () => {
        setLoadingProducts(true);
        const { data, error } = await supabase.from('products').select('*').eq('shop_id', shop.id).order('created_at', { ascending: false });
        if (error) {
            console.error("Erreur lors de la récupération des produits:", error);
        } else {
            setProducts(data);
        }
        setLoadingProducts(false);
    }, [shop.id]);

    useEffect(() => {
        if (activeTab === 'products') {
            fetchProducts();
        }
    }, [fetchProducts, activeTab]);

    const handleDeleteProduct = async (productId: string, imageUrl: string) => {
        if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce produit ?")) return;

        try {
            const { error: dbError } = await supabase.from('products').delete().eq('id', productId);
            if (dbError) throw dbError;
            
            const imagePath = new URL(imageUrl).pathname.split('/public/product-images/')[1];
            if (imagePath) {
                 const { error: storageError } = await supabase.storage.from('product-images').remove([imagePath]);
                 if(storageError) console.error("Error deleting image from storage:", storageError.message);
            }

            setProducts(products.filter(p => p.id !== productId));
        } catch (err) {
            console.error("Erreur lors de la suppression du produit:", err);
            alert("La suppression a échoué. Veuillez réessayer.");
        }
    };

    return (
       <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 p-6">
           {!shop.is_premium && (
               <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white p-6 rounded-lg shadow-lg mb-6 flex justify-between items-center">
                   <div>
                       <h2 className="text-2xl font-bold">Libérez votre potentiel !</h2>
                       <p>Passez à Premium pour des produits illimités, un badge vérifié, et plus encore.</p>
                   </div>
                   <Link to="/premium" className="bg-white text-orange-600 font-bold py-2 px-6 rounded-full hover:bg-orange-100 transition-colors shrink-0">Mettre à niveau pour 2$</Link>
               </div>
           )}

            <div className="mb-6">
                <div className="border-b border-gray-200">
                    <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                        <button onClick={() => setActiveTab('products')} className={`${activeTab === 'products' ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}>
                            <BoxIcon className="w-5 h-5"/>
                            <span>Produits</span>
                        </button>
                        <button onClick={() => setActiveTab('orders')} className={`${activeTab === 'orders' ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}>
                            <ShoppingCartIcon className="w-5 h-5"/>
                            <span>Commandes</span>
                        </button>
                        <button onClick={() => setActiveTab('messages')} className={`${activeTab === 'messages' ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}>
                            <MessageCircleIcon className="w-5 h-5"/>
                            <span>Messages</span>
                        </button>
                         <button onClick={() => setActiveTab('premium')} className={`${activeTab === 'premium' ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}>
                            <PremiumIcon className="w-5 h-5"/>
                            <span>Premium & Support</span>
                        </button>
                        <button onClick={() => setActiveTab('settings')} className={`${activeTab === 'settings' ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}>
                            <SettingsIcon className="w-5 h-5"/>
                            <span>Paramètres</span>
                        </button>
                    </nav>
                </div>
            </div>
            
            <div style={{ display: activeTab === 'products' ? 'block' : 'none' }}>
                <ProductsTab 
                    shop={shop}
                    products={products}
                    loading={loadingProducts}
                    onAddProduct={() => setIsModalOpen(true)}
                    onDeleteProduct={handleDeleteProduct}
                    canAddProduct={canAddProduct}
                    productLimit={productLimit}
                />
            </div>
           
            {activeTab === 'orders' && <OrdersTab shopId={shop.id} />}
            {activeTab === 'messages' && <MessagesTab shop={shop} />}
            {activeTab === 'settings' && <ShopSettingsTab shop={shop} onShopUpdate={onShopUpdate} />}
            {activeTab === 'premium' && <PremiumTab shop={shop} onShopUpdate={onShopUpdate} />}

           {session && <AddProductModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onProductAdded={fetchProducts} shop={shop} userId={session.user.id} />}
       </main>
    );
};

const SellerDashboardPage: React.FC = () => {
    const { session, signOut } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [shop, setShop] = useState<Shop | null>(null);
    const [activeTab, setActiveTab] = useState<'products' | 'orders' | 'messages' | 'settings' | 'premium'>('products');

    const fetchShop = useCallback(async () => {
        if (!session) return;
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('shops')
                .select('*')
                .eq('user_id', session.user.id)
                .single();
            
            if (error && error.code !== 'PGRST116') {
                throw error;
            }
            setShop(data ? { ...data, products: [] } : null);
        } catch (error) {
            console.error("Erreur lors de la récupération de la boutique:", error);
        } finally {
            setLoading(false);
        }
    }, [session]);
    
    useEffect(() => {
        fetchShop();
    }, [fetchShop]);

    const handleSignOut = async () => {
        await signOut();
        navigate('/');
    };

    if (loading) {
        return <div className="flex h-screen w-full items-center justify-center bg-gray-100"><p>Chargement de votre tableau de bord...</p></div>
    }

    const NavButton: React.FC<{ tabName: 'products' | 'orders' | 'messages' | 'settings' | 'premium'; icon: React.ReactNode; label: string }> = ({ tabName, icon, label }) => (
        <button
            onClick={() => setActiveTab(tabName)}
            className={`w-full text-left flex items-center px-4 py-2 rounded-md transition-colors ${activeTab === tabName ? 'bg-gray-700 text-white' : 'hover:bg-gray-700'}`}
        >
            {icon}
            {label}
        </button>
    );

    return (
        <div className="flex h-screen bg-gray-100 font-sans">
            <aside className="w-64 bg-gray-800 text-white flex-col hidden md:flex shrink-0">
                <div className="flex items-center justify-center h-20 border-b border-gray-700">
                     <Link to="/" className="flex items-center space-x-2">
                        <StoreIcon className="h-8 w-8 text-orange-500" />
                        <span className="text-2xl font-bold">Makala<span className="text-teal-500">Market</span></span>
                    </Link>
                </div>
                <nav className="flex-1 px-4 py-6 space-y-2">
                    <NavButton tabName="products" icon={<BoxIcon className="w-5 h-5 mr-3"/>} label="Produits"/>
                    <NavButton tabName="orders" icon={<ShoppingCartIcon className="w-5 h-5 mr-3"/>} label="Commandes"/>
                    <NavButton tabName="messages" icon={<MessageCircleIcon className="w-5 h-5 mr-3"/>} label="Messages"/>
                    <NavButton tabName="premium" icon={<PremiumIcon className="w-5 h-5 mr-3"/>} label="Premium & Support"/>
                    <NavButton tabName="settings" icon={<SettingsIcon className="w-5 h-5 mr-3"/>} label="Paramètres"/>
                </nav>
                 <div className="p-4 border-t border-gray-700">
                     <p className="text-sm text-gray-400 truncate" title={session?.user?.email}>Utilisateur: {session?.user?.email}</p>
                     <button onClick={handleSignOut} className="text-sm text-red-400 hover:text-red-300 w-full text-left mt-1">Déconnexion</button>
                 </div>
            </aside>

            <div className="flex-1 flex flex-col overflow-hidden">
                 {shop ? (
                    <>
                        <header className="bg-white shadow-sm p-4 border-b">
                            <h1 className="text-2xl font-bold text-gray-800">Tableau de Bord : <span className="text-orange-600">{shop.name}</span></h1>
                        </header>
                        <ShopDashboard shop={shop} onShopUpdate={fetchShop} activeTab={activeTab} setActiveTab={setActiveTab} />
                    </>
                 ) : (
                    <CreateShopForm onShopCreated={fetchShop} />
                 )}
            </div>
        </div>
    );
};

export default SellerDashboardPage;
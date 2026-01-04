import React, { useState, useEffect } from 'react';
import { useParams, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';
import { Shop } from '../types';
import ProductCard from '../components/ProductCard';
import { CheckCircleIcon, MessageCircleIcon } from '../components/icons';
import { useAuth } from '../hooks/useAuth';

const ShopPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [shop, setShop] = useState<Shop | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { session } = useAuth();
    const navigate = useNavigate();
    const [contacting, setContacting] = useState(false);

    useEffect(() => {
        if (!id) {
            setLoading(false);
            setError("ID de la boutique non valide.");
            return;
        };

        const fetchShopData = async () => {
            setLoading(true);
            setError(null);
            try {
                // Fetch shop details
                const { data: shopData, error: shopError } = await supabase
                    .from('shops')
                    .select('*')
                    .eq('id', id)
                    .single();

                if (shopError) throw shopError;
                if (!shopData) throw new Error("Boutique non trouvée.");

                // Fetch products for the shop
                const { data: productsData, error: productsError } = await supabase
                    .from('products')
                    .select('*')
                    .eq('shop_id', id);

                if (productsError) throw productsError;

                setShop({ ...shopData, products: productsData || [] });

            } catch (err: any) {
                console.error("Error fetching shop data:", err);
                if (err.message.includes("Boutique non trouvée") || err.code === 'PGRST116') {
                    setError("Désolé, cette boutique n'a pas été trouvée.");
                } else {
                    setError("Impossible de charger les informations de la boutique.");
                }
            } finally {
                setLoading(false);
            }
        };

        fetchShopData();
    }, [id]);
    
    const handleContactSeller = async () => {
        if (!id) return;
        setContacting(true);
        try {
            await supabase.rpc('get_or_create_conversation', { p_shop_id: id });
            navigate('/messages', { state: { openShopId: id } });
        } catch (err: any) {
            alert(`Erreur au démarrage du chat : ${err.message}`);
            console.error(err);
        } finally {
            setContacting(false);
        }
    };


    if (loading) {
        return <div className="text-center py-20"><p>Chargement de la boutique...</p></div>;
    }

    if (error) {
        return (
             <div className="text-center py-20">
                <p className="text-red-600 font-semibold">{error}</p>
                <Navigate to="/" replace />
             </div>
        );
    }
    
    if (!shop) {
       return <Navigate to="/" replace />;
    }

    const isOwner = session?.user?.id === shop.user_id;

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
            {/* Shop Header */}
            <header className="bg-white rounded-lg shadow-lg p-8 mb-12">
                <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8">
                    <img src={shop.logo_url || 'https://picsum.photos/seed/placeholder/200'} alt={`${shop.name} logo`} className="w-32 h-32 rounded-full object-cover border-4 border-orange-500 shadow-md"/>
                    <div className="flex-1 text-center md:text-left">
                        <div className="flex items-center justify-center md:justify-start space-x-3">
                            <h1 className="text-4xl font-extrabold text-gray-800">{shop.name}</h1>
                            {shop.is_premium && (
                                <span className="flex items-center space-x-1 bg-teal-100 text-teal-700 px-3 py-1 rounded-full text-sm font-semibold" title="Vendeur Vérifié">
                                    <CheckCircleIcon className="w-5 h-5" />
                                    <span>Vérifiée</span>
                                </span>
                            )}
                        </div>
                        <p className="mt-2 text-gray-600 max-w-xl">{shop.description}</p>
                        <p className="mt-2 text-gray-500 text-sm">{shop.location || 'Goma, RDC'}</p>
                        
                        <div className="mt-4 flex items-center justify-center md:justify-start flex-wrap gap-3">
                            {!isOwner && session && (
                                <button onClick={handleContactSeller} disabled={contacting} className="inline-flex items-center space-x-2 bg-orange-500 text-white font-bold py-2 px-5 rounded-full hover:bg-orange-600 transition-colors shadow-sm disabled:bg-gray-400">
                                    <MessageCircleIcon className="w-5 h-5" />
                                    <span>{contacting ? 'Ouverture...' : "Contacter via l'app"}</span>
                                </button>
                            )}
                             {shop.is_premium && (
                               <a href="#" className="inline-flex items-center bg-green-500 text-white font-bold py-2 px-5 rounded-full hover:bg-green-600 transition-colors shadow-sm">
                                   Contacter sur WhatsApp
                               </a>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {/* Products Grid */}
            <section>
                <h2 className="text-3xl font-bold text-gray-800 mb-8">Produits</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
                    {shop.products.map(product => (
                       <ProductCard key={product.id} product={product} />
                    ))}
                </div>
                 {shop.products.length === 0 && (
                     <div className="text-center py-16 bg-gray-100 rounded-lg">
                         <p className="text-gray-600">Cette boutique n'a pas encore ajouté de produits.</p>
                     </div>
                 )}
            </section>
        </div>
    );
};

export default ShopPage;

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';
import { Shop, Product } from '../types';
import ShopCard from '../components/ShopCard';
import ProductCard from '../components/ProductCard';
import { useCart } from '../hooks/useCart';

declare var L: any; // Use Leaflet from global scope

const HomePage: React.FC = () => {
    const [featuredShops, setFeaturedShops] = useState<Shop[]>([]);
    const [popularProducts, setPopularProducts] = useState<Product[]>([]);
    const [locatedShops, setLocatedShops] = useState<Shop[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();
    const { isCartOpen } = useCart(); // Get cart state for z-index management

    // Map-related state
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<any | null>(null);
    const markersRef = useRef<any[]>([]);
    const [userPosition, setUserPosition] = useState<[number, number] | null>(null);
    const [geoStatus, setGeoStatus] = useState<string>('En attente de la permission de géolocalisation...');

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            setError(null);
            try {
                const [shopsResult, productsResult, locatedShopsResult] = await Promise.all([
                    supabase.from('shops').select('*').eq('is_premium', true).limit(4),
                    supabase.from('products').select('*').order('created_at', { ascending: false }).limit(4),
                    supabase.from('shops').select('id, name, description, location, logo_url').not('location', 'is', null)
                ]);

                if (shopsResult.error) throw shopsResult.error;
                if (productsResult.error) throw productsResult.error;
                if (locatedShopsResult.error) throw locatedShopsResult.error;

                setFeaturedShops(shopsResult.data.map(s => ({ ...s, products: [] })));
                setPopularProducts(productsResult.data);
                setLocatedShops(locatedShopsResult.data as Shop[]);

            } catch (err: any) {
                console.error("Error fetching data for homepage:", err);
                setError("Nous n'avons pas pu charger les données. Veuillez réessayer plus tard.");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    // Get user geolocation
    useEffect(() => {
        if (!navigator.geolocation) {
            setGeoStatus("La géolocalisation n'est pas supportée par votre navigateur.");
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setUserPosition([position.coords.latitude, position.coords.longitude]);
                setGeoStatus("Votre position a été trouvée.");
            },
            () => {
                setGeoStatus("Impossible de récupérer votre position. Affichage de la carte de Goma.");
            }
        );
    }, []);

    // Initialize map and update markers
    useEffect(() => {
        if (!mapContainerRef.current) return;

        if (!mapRef.current) {
            const gomaCoords: [number, number] = [-1.6749, 29.2285];
            const map = L.map(mapContainerRef.current).setView(gomaCoords, 12);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(map);
            mapRef.current = map;
        }

        const map = mapRef.current;
        
        markersRef.current.forEach(marker => map.removeLayer(marker));
        markersRef.current = [];

        const userIcon = L.icon({
            iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });
        
        const shopIcon = L.icon({
            iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });

        if (userPosition) {
            map.setView(userPosition, 13);
            const marker = L.marker(userPosition, { icon: userIcon, zIndexOffset: 1000 }).addTo(map);
            marker.bindPopup("<b>Vous êtes ici</b>");
            markersRef.current.push(marker);
        }

        locatedShops.forEach(shop => {
            if (shop.location) {
                const [lat, lng] = shop.location.split(',').map(Number);
                if (!isNaN(lat) && !isNaN(lng)) {
                    const marker = L.marker([lat, lng], { icon: shopIcon }).addTo(map);
                    
                    marker.on('click', () => {
                        navigate(`/shop/${shop.id}`);
                    });

                    marker.bindTooltip(shop.name);

                    markersRef.current.push(marker);
                }
            }
        });
    }, [locatedShops, userPosition, navigate]);

    const renderLoading = () => (
        <div className="text-center py-10">
            <p className="text-gray-600">Chargement du marché...</p>
        </div>
    );

    const renderError = () => (
        <div className="text-center py-10 bg-red-50 text-red-700 rounded-lg">
            <p>{error}</p>
        </div>
    );

    return (
        <div className="space-y-16">
            {/* Hero Section */}
            <section className="bg-gradient-to-br from-orange-50 to-teal-50 pt-20 pb-24 text-center">
                <div className="container mx-auto px-4">
                    <h1 className="text-4xl md:text-6xl font-extrabold text-gray-800">Votre Marché Local, en Ligne.</h1>
                    <p className="mt-4 text-lg md:text-xl text-gray-600 max-w-2xl mx-auto">
                        Découvrez les produits des vendeurs de Goma. Créez votre propre boutique en quelques minutes, sans compétences techniques.
                    </p>
                    <div className="mt-8">
                        <div className="relative max-w-lg mx-auto">
                            <input
                                type="text"
                                placeholder="Rechercher des produits ou des boutiques..."
                                className="w-full px-6 py-4 text-lg rounded-full shadow-lg focus:outline-none focus:ring-4 focus:ring-orange-300 transition-shadow"
                            />
                             <button className="absolute right-2 top-1/2 -translate-y-1/2 bg-orange-500 text-white font-semibold px-6 py-2.5 rounded-full hover:bg-orange-600 transition-colors">
                                Rechercher
                            </button>
                        </div>
                    </div>
                </div>
            </section>
            
            {/* Featured Shops Section */}
            <section className="container mx-auto px-4 sm:px-6 lg:px-8 -mt-16">
                <h2 className="text-3xl font-bold text-gray-800 mb-6">Boutiques à la Une</h2>
                {loading ? renderLoading() : error ? renderError() : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6">
                        {featuredShops.length > 0 ? (
                            featuredShops.map(shop => <ShopCard key={shop.id} shop={shop} />)
                        ) : (
                            <p className="text-gray-500">Aucune boutique à la une pour le moment.</p>
                        )}
                    </div>
                )}
            </section>
            
             {/* Nearby Shops Section */}
             <section className="container mx-auto px-4 sm:px-6 lg:px-8">
                <h2 className="text-3xl font-bold text-gray-800 mb-6">Boutiques à Proximité</h2>
                <div 
                    className="h-[500px] bg-gray-200 rounded-lg shadow-md" 
                    ref={mapContainerRef}
                    style={{ zIndex: isCartOpen ? 0 : 1 }}
                >
                    {/* Leaflet map is rendered here */}
                </div>
                <p className="text-center text-sm text-gray-500 mt-2">{geoStatus}</p>
             </section>

            {/* Featured Products Section */}
            <section className="container mx-auto px-4 sm:px-6 lg:px-8">
                <h2 className="text-3xl font-bold text-gray-800 mb-6">Produits Populaires</h2>
                {loading ? renderLoading() : error ? renderError() : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {popularProducts.length > 0 ? (
                            popularProducts.map(product => <ProductCard key={product.id} product={product} />)
                        ) : (
                            <p className="text-gray-500">Aucun produit à afficher pour le moment.</p>
                        )}
                    </div>
                )}
            </section>
        </div>
    );
};

export default HomePage;

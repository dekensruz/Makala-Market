
import React, { useState, useEffect } from 'react';
import { CheckCircleIcon, SparklesIcon } from '../components/icons';
import { Link } from 'react-router-dom';
import { supabase } from '../services/supabase';

const PremiumPage: React.FC = () => {
    const features = [
        "Annonces de produits illimitées (le plan gratuit est limité à 3)",
        "Un badge 'Vendeur Vérifié' pour inspirer confiance",
        "Votre boutique mise en avant dans les résultats de recherche et sur la page d'accueil",
        "Bouton WhatsApp direct sur le profil de votre boutique",
        "Personnalisation avancée de la boutique (couleurs, bannières)",
        "Accès aux statistiques de vente (vues, commandes)"
    ];

    const [instructions, setInstructions] = useState<string>('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInstructions = async () => {
            setLoading(true);
            try {
                const { data, error } = await supabase
                    .from('payment_instructions')
                    .select('content')
                    .eq('id', 1)
                    .single();
                
                if (error) throw error;
                if (data) {
                    setInstructions(data.content);
                }
            } catch (error) {
                console.error("Error fetching payment instructions:", error);
                setInstructions("<p>Les instructions de paiement ne sont pas disponibles pour le moment. Veuillez contacter l'assistance via votre tableau de bord.</p>");
            } finally {
                setLoading(false);
            }
        };

        fetchInstructions();
    }, []);

    return (
        <div className="bg-gray-900 text-white">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
                <div className="text-center mb-12">
                    <SparklesIcon className="w-16 h-16 mx-auto text-amber-400 mb-4" />
                    <h1 className="text-5xl font-extrabold tracking-tight">Makala Market Premium</h1>
                    <p className="mt-4 text-xl text-gray-300 max-w-2xl mx-auto">Débloquez des fonctionnalités puissantes pour développer votre activité et atteindre plus de clients.</p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-10 items-center">
                    <div className="bg-gray-800 p-8 rounded-2xl shadow-lg">
                        <h2 className="text-2xl font-bold text-amber-400 mb-6">Fonctionnalités Premium</h2>
                        <ul className="space-y-4">
                            {features.map((feature, index) => (
                                <li key={index} className="flex items-start">
                                    <CheckCircleIcon className="w-6 h-6 text-teal-400 mr-3 flex-shrink-0 mt-1" />
                                    <span className="text-gray-300">{feature}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="bg-gradient-to-br from-orange-500 to-amber-500 p-8 rounded-2xl shadow-2xl text-center">
                        <h2 className="text-3xl font-bold mb-2">Commencez</h2>
                        <p className="text-5xl font-extrabold mb-4">$2<span className="text-2xl font-medium">/mois</span></p>
                        <p className="text-orange-100 mb-6">Facturé mensuellement. Annulez à tout moment.</p>
                        
                        {loading ? (
                            <div className="bg-orange-900/50 p-6 rounded-lg animate-pulse"><div className="h-48 bg-orange-800/50 rounded"></div></div>
                        ) : (
                             <div 
                                className="text-left bg-orange-900/50 p-6 rounded-lg prose prose-invert prose-sm max-w-none prose-p:text-orange-200 prose-li:text-orange-200 prose-strong:text-white prose-headings:text-amber-300" 
                                dangerouslySetInnerHTML={{ __html: instructions }} 
                             />
                        )}
                        
                        <Link to="/seller-dashboard" className="mt-8 block w-full bg-white text-orange-600 font-bold py-4 px-6 rounded-full text-lg hover:bg-orange-100 transition-colors">
                           Aller au Tableau de Bord
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PremiumPage;

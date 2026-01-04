import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StoreIcon, MenuIcon, XIcon, SparklesIcon, ShoppingCartIcon } from './icons';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';

const Header: React.FC = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const { session, signOut, isAdmin } = useAuth();
    const { cartCount, toggleCart } = useCart();
    const navigate = useNavigate();

    const handleSignOut = async () => {
        await signOut();
        navigate('/');
    };

    const navLinks = [
        { name: 'Accueil', href: '/' },
        ...(session ? [
            { name: 'Mes Commandes', href: '/my-orders' },
            { name: 'Mes Messages', href: '/messages' },
            { name: 'Tableau de Bord', href: '/seller-dashboard' },
        ] : []),
        ...(isAdmin ? [{ name: 'Admin', href: '/admin' }] : [])
    ];
    
    const authActions = session ? (
        <button onClick={handleSignOut} className="text-gray-600 hover:text-orange-500 transition-colors">
            Déconnexion
        </button>
    ) : (
        <div className="hidden md:flex items-center space-x-4">
             <Link to="/login" className="text-gray-600 hover:text-orange-500 transition-colors">
                Connexion
            </Link>
            <Link to="/signup" className="bg-teal-500 text-white font-semibold px-4 py-2 rounded-full hover:bg-teal-600 transition-colors">
                S'inscrire
            </Link>
        </div>
    );
    
    const mobileAuthActions = session ? (
        <button onClick={() => { handleSignOut(); setIsMenuOpen(false); }} className="text-gray-600 hover:text-orange-500 py-2 w-full text-left">
            Déconnexion
        </button>
    ) : (
        <>
            <Link to="/login" onClick={() => setIsMenuOpen(false)} className="text-gray-600 hover:text-orange-500 py-2">
                Connexion
            </Link>
            <Link to="/signup" onClick={() => setIsMenuOpen(false)} className="bg-teal-500 text-white font-semibold px-4 py-2 rounded-full hover:bg-teal-600 transition-colors text-center">
                S'inscrire
            </Link>
        </>
    );

    return (
        <header className="bg-white shadow-md sticky top-0 z-40">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <Link to="/" className="flex items-center space-x-2">
                        <StoreIcon className="h-8 w-8 text-orange-500" />
                        <span className="text-2xl font-bold text-gray-800">Makala<span className="text-teal-500">Market</span></span>
                    </Link>
                    <nav className="hidden md:flex items-center space-x-6">
                        {navLinks.map(link => (
                            <Link key={link.name} to={link.href} className="text-gray-600 hover:text-orange-500 transition-colors">
                                {link.name}
                            </Link>
                        ))}
                    </nav>
                    <div className="flex items-center space-x-4">
                        {authActions}
                        <Link to="/premium" className="hidden sm:flex items-center space-x-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold px-4 py-2 rounded-full shadow-lg hover:scale-105 transform transition-transform">
                           <SparklesIcon className="w-5 h-5" />
                           <span>Devenir Premium</span>
                        </Link>
                        <button onClick={toggleCart} className="relative text-gray-600 hover:text-orange-500 p-2">
                            <ShoppingCartIcon className="w-6 h-6" />
                            {cartCount > 0 && (
                                <span className="absolute -top-1 -right-1 bg-teal-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">{cartCount}</span>
                            )}
                        </button>
                        <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="md:hidden p-2 text-gray-600 hover:text-orange-500">
                           {isMenuOpen ? <XIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
                        </button>
                    </div>
                </div>
            </div>
            {/* Mobile Menu */}
            {isMenuOpen && (
                <div className="md:hidden bg-white border-t">
                    <nav className="flex flex-col space-y-2 p-4">
                        {navLinks.map(link => (
                           <Link key={link.name} to={link.href} onClick={() => setIsMenuOpen(false)} className="text-gray-600 hover:text-orange-500 py-2">
                               {link.name}
                           </Link>
                        ))}
                        {mobileAuthActions}
                        <Link to="/premium" onClick={() => setIsMenuOpen(false)} className="mt-2 flex items-center justify-center space-x-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold px-4 py-2 rounded-full shadow-lg">
                           <SparklesIcon className="w-5 h-5" />
                           <span>Devenir Premium</span>
                        </Link>
                    </nav>
                </div>
            )}
        </header>
    );
};

export default Header;
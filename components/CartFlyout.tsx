
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { XIcon, TrashIcon, ShoppingCartIcon } from './icons';
import CheckoutModal from './CheckoutModal'; // Import the new modal

const CartFlyout: React.FC = () => {
    const { cartItems, updateCartQuantity, removeFromCart, cartTotal, cartCount, isCartOpen, closeCart } = useCart();
    const { session } = useAuth();
    const navigate = useNavigate();
    const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);

    const handleCheckout = () => {
        if (!session) {
            closeCart();
            navigate('/login?redirect=/'); // Redirect to login, then back home
            return;
        }
        setIsCheckoutModalOpen(true);
    };

    return (
        <>
            {/* Overlay */}
            <div
                className={`fixed inset-0 bg-black bg-opacity-60 z-40 transition-opacity duration-300 ${isCartOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={closeCart}
            />

            {/* Flyout Panel */}
            <div
                className={`fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 transform transition-transform duration-300 ${isCartOpen ? 'translate-x-0' : 'translate-x-full'}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="cart-heading"
            >
                <div className="flex flex-col h-full">
                    <header className="p-4 sm:p-6 border-b flex justify-between items-center">
                        <h2 id="cart-heading" className="text-xl font-bold text-gray-800 flex items-center">
                            <ShoppingCartIcon className="w-6 h-6 mr-3 text-orange-500"/>
                            Votre Panier
                        </h2>
                        <button onClick={closeCart} className="p-1 hover:bg-gray-200 rounded-full">
                           <XIcon className="w-6 h-6" />
                           <span className="sr-only">Fermer le panier</span>
                        </button>
                    </header>

                    {cartCount > 0 ? (
                        <>
                            <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar">
                                <ul className="divide-y divide-gray-200">
                                    {cartItems.map(item => (
                                        <li key={item.product.id} className="py-4 flex space-x-4">
                                            <img src={item.product.image_url} alt={item.product.name} className="w-20 h-20 rounded-md object-cover"/>
                                            <div className="flex-1">
                                                <h3 className="font-semibold text-gray-800">{item.product.name}</h3>
                                                <p className="text-sm text-gray-500">${item.product.price.toFixed(2)}</p>
                                                <div className="flex items-center justify-between mt-2">
                                                    <div className="flex items-center border rounded-md">
                                                        <button onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)} className="px-2 py-1 text-lg">-</button>
                                                        <span className="px-3 text-sm">{item.quantity}</span>
                                                        <button onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)} className="px-2 py-1 text-lg">+</button>
                                                    </div>
                                                    <button onClick={() => removeFromCart(item.product.id)} className="text-gray-500 hover:text-red-600">
                                                        <TrashIcon className="w-5 h-5"/>
                                                    </button>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <footer className="p-4 sm:p-6 border-t bg-gray-50">
                                <div className="flex justify-between items-center font-bold text-lg mb-4">
                                    <span>Total</span>
                                    <span>${cartTotal.toFixed(2)}</span>
                                </div>
                                <button
                                    onClick={handleCheckout}
                                    className="w-full bg-orange-500 text-white font-bold py-3 px-6 rounded-lg text-lg hover:bg-orange-600 transition-colors disabled:bg-gray-400"
                                >
                                    {session ? 'Passer la commande' : 'Se connecter pour commander'}
                                </button>
                            </footer>
                        </>
                    ) : (
                         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                            <ShoppingCartIcon className="w-24 h-24 text-gray-300 mb-4" />
                            <h3 className="text-xl font-semibold text-gray-800">Votre panier est vide</h3>
                            <p className="text-gray-500 mt-2">Parcourez nos produits et commencez vos achats !</p>
                            <button onClick={closeCart} className="mt-6 bg-teal-500 text-white font-semibold px-6 py-2 rounded-full hover:bg-teal-600 transition-colors">
                                Continuer les achats
                            </button>
                        </div>
                    )}
                </div>
            </div>
            
            {isCheckoutModalOpen && (
                <CheckoutModal 
                    isOpen={isCheckoutModalOpen}
                    onClose={() => setIsCheckoutModalOpen(false)}
                />
            )}
        </>
    );
};

export default CartFlyout;
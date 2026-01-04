import React from 'react';
import { Product } from '../types';
import { ShoppingCartIcon } from './icons';
import { useCart } from '../hooks/useCart';

interface ProductCardProps {
    product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
    const { addToCart, openCart } = useCart();

    const handleAddToCart = () => {
        addToCart(product);
        openCart();
    };

    return (
        <div className="bg-white rounded-lg shadow-md overflow-hidden transform hover:-translate-y-1 transition-transform duration-300 flex flex-col">
            <img src={product.image_url} alt={product.name} className="w-full h-48 object-cover" />
            <div className="p-4 flex flex-col flex-grow">
                <h3 className="text-lg font-semibold text-gray-800 truncate">{product.name}</h3>
                <p className="text-gray-600 mt-1 text-sm flex-grow">{product.description}</p>
                <div className="flex justify-between items-center mt-4">
                    <span className="text-xl font-bold text-teal-600">${product.price.toFixed(2)}</span>
                    <button 
                        onClick={handleAddToCart}
                        className="flex items-center space-x-2 bg-orange-500 text-white font-semibold px-3 py-1.5 rounded-full text-sm hover:bg-orange-600 transition-colors"
                    >
                        <ShoppingCartIcon className="w-4 h-4" />
                        <span>Ajouter</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProductCard;

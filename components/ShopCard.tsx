
import React from 'react';
import { Link } from 'react-router-dom';
import { Shop } from '../types';
import { CheckCircleIcon } from './icons';

interface ShopCardProps {
    shop: Shop;
}

const ShopCard: React.FC<ShopCardProps> = ({ shop }) => {
    return (
        <Link to={`/shop/${shop.id}`} className="block bg-white rounded-lg shadow-lg overflow-hidden transform hover:scale-105 transition-transform duration-300 group">
            <div className="p-5">
                <div className="flex items-start space-x-4">
                    <img src={shop.logo_url || 'https://picsum.photos/seed/placeholder/200'} alt={`${shop.name} logo`} className="w-16 h-16 rounded-full object-cover border-2 border-gray-200" />
                    <div className="flex-1">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xl font-bold text-gray-800 group-hover:text-orange-600 transition-colors">{shop.name}</h3>
                            {shop.is_premium && (
                                <div className="flex items-center space-x-1 text-teal-500" title="Vendeur Vérifié">
                                    <CheckCircleIcon className="w-5 h-5" />
                                    <span className="text-xs font-semibold">Vérifié</span>
                                </div>
                            )}
                        </div>
                        <p className="text-gray-600 mt-1 text-sm">{shop.description}</p>
                    </div>
                </div>
            </div>
        </Link>
    );
};

export default ShopCard;
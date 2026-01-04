
import React from 'react';
import { StoreIcon } from './icons';

const Footer: React.FC = () => {
    return (
        <footer className="bg-white border-t mt-12">
            <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
                    <div className="flex items-center space-x-2">
                        <StoreIcon className="h-7 w-7 text-orange-500" />
                        <span className="text-xl font-bold text-gray-800">Makala<span className="text-teal-500">Market</span></span>
                    </div>
                    <p className="text-gray-500 text-center">&copy; {new Date().getFullYear()} Makala Market. Tous droits réservés.</p>
                    <div className="flex space-x-4">
                        <a href="#" className="text-gray-500 hover:text-orange-500">Facebook</a>
                        <a href="#" className="text-gray-500 hover:text-orange-500">WhatsApp</a>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;

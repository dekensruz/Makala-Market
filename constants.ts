import { Shop } from './types';

export const MOCK_SHOPS: Shop[] = [
  {
    id: '1',
    user_id: 'mock_user_1',
    name: 'Produits Frais de Goma',
    description: 'La meilleure source de fruits et légumes frais et locaux à Goma.',
    logo_url: 'https://picsum.photos/seed/goma-fresh/200',
    location: 'Goma, RDC',
    is_premium: true,
    products: [
      { id: 'p1', shop_id: '1', user_id: 'mock_user_1', name: 'Avocats (3)', description: 'Avocats crémeux et délicieux.', price: 2, quantity: 50, image_url: 'https://picsum.photos/seed/avocado/400' },
      { id: 'p2', shop_id: '1', user_id: 'mock_user_1', name: 'Mangues (kg)', description: 'Mangues Kent douces et juteuses.', price: 3, quantity: 30, image_url: 'https://picsum.photos/seed/mango/400' },
      { id: 'p3', shop_id: '1', user_id: 'mock_user_1', name: 'Feuilles de Manioc (Botte)', description: 'Sombe fraîchement cueilli.', price: 1, quantity: 100, image_url: 'https://picsum.photos/seed/cassava/400' },
      { id: 'p4', shop_id: '1', user_id: 'mock_user_1', name: 'Tomates (kg)', description: 'Tomates mûres et rouges pour vos plats.', price: 2.5, quantity: 40, image_url: 'https://picsum.photos/seed/tomatoes/400' },
    ],
  },
  {
    id: '2',
    user_id: 'mock_user_2',
    name: 'Le Coin Tech Étudiant',
    description: 'Gadgets et accessoires abordables pour étudiants. Chargeurs, écouteurs, etc.',
    logo_url: 'https://picsum.photos/seed/student-tech/200',
    location: 'Goma, RDC',
    is_premium: false,
    products: [
      { id: 'p5', shop_id: '2', user_id: 'mock_user_2', name: 'Chargeur USB-C', description: 'Charge rapide pour téléphones modernes.', price: 5, quantity: 25, image_url: 'https://picsum.photos/seed/charger/400' },
      { id: 'p6', shop_id: '2', user_id: 'mock_user_2', name: 'Écouteurs sans fil', description: 'Bonne qualité sonore, longue autonomie.', price: 15, quantity: 15, image_url: 'https://picsum.photos/seed/earbuds/400' },
      { id: 'p7', shop_id: '2', user_id: 'mock_user_2', name: 'Support de téléphone', description: 'Support de téléphone simple et robuste.', price: 3, quantity: 40, image_url: 'https://picsum.photos/seed/stand/400' },
    ],
  },
  {
    id: '3',
    user_id: 'mock_user_3',
    name: 'Mode Kitenge',
    description: 'Magnifiques vêtements sur mesure en pagne wax africain authentique.',
    logo_url: 'https://picsum.photos/seed/kitenge/200',
    location: 'Goma, RDC',
    is_premium: true,
    products: [
        { id: 'p8', shop_id: '3', user_id: 'mock_user_3', name: 'Robe en Kitenge', description: 'Robe élégante pour toutes occasions.', price: 25, quantity: 10, image_url: 'https://picsum.photos/seed/dress/400' },
        { id: 'p9', shop_id: '3', user_id: 'mock_user_3', name: 'Chemise pour Homme', description: 'Chemise élégante et confortable.', price: 20, quantity: 12, image_url: 'https://picsum.photos/seed/shirt/400' },
        { id: 'p10', shop_id: '3', user_id: 'mock_user_3', name: 'Foulard de tête', description: 'Foulard coloré pour compléter votre look.', price: 5, quantity: 30, image_url: 'https://picsum.photos/seed/headwrap/400' },
        { id: 'p11', shop_id: '3', user_id: 'mock_user_3', name: 'Tissu au mètre', description: 'Tissu wax de haute qualité.', price: 8, quantity: 50, image_url: 'https://picsum.photos/seed/fabric/400' },
    ]
  },
  {
    id: '4',
    user_id: 'mock_user_4',
    name: 'Essentiels de la Maison',
    description: 'Articles de tous les jours pour votre maison, du savon à l\'huile de cuisson.',
    logo_url: 'https://picsum.photos/seed/essentials/200',
    location: 'Goma, RDC',
    is_premium: false,
    products: [
      { id: 'p12', shop_id: '4', user_id: 'mock_user_4', name: 'Huile de Cuisson (1L)', description: 'Huile de cuisson végétale.', price: 4, quantity: 60, image_url: 'https://picsum.photos/seed/oil/400' },
      { id: 'p13', shop_id: '4', user_id: 'mock_user_4', name: 'Savon en barre (Pack de 4)', description: 'Savon de nettoyage polyvalent.', price: 2, quantity: 80, image_url: 'https://picsum.photos/seed/soap/400' },
      { id: 'p14', shop_id: '4', user_id: 'mock_user_4', name: 'Riz (5kg)', description: 'Riz blanc à grains longs.', price: 7, quantity: 40, image_url: 'https://picsum.photos/seed/rice/400' },
    ],
  },
];
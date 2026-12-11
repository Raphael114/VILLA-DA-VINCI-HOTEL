const createBackendRoomCatalog = () => {
  const amenities = ['Air conditioning', 'Free Wi‑Fi', 'Smart TV', 'Private bathroom', 'Mini refrigerator', 'Room service', 'In-Room sound system'];
  const groups = [
    { category: 'Suites', numbers: ['107','207'], price: 130000, occupancy: 4, bed: 'King bed + guest room', status: 'Premium', size: '120 m²', feature: 'Panoramic lounge with private terrace', photo: '1618773928121-c32242e63f39' },
    { category: 'Royal Executive', numbers: ['106','206','306'], price: 110000, occupancy: 3, bed: 'King bed + lounge', status: 'Available', size: '82 m²', feature: 'Executive lounge with city view', photo: '1590490360182-c33d57733427' },
    { category: 'Executive', numbers: ['105','205','305'], price: 90000, occupancy: 2, bed: 'King bed', status: 'Available', size: '52 m²', feature: 'Dedicated workspace and reading nook', photo: '1566665797739-1674de7a421a' },
    { category: 'Deluxe', numbers: ['109','209','309'], price: 75000, occupancy: 3, bed: 'King bed + sofa bed', status: 'Limited', size: '45 m²', feature: 'Balcony seating with warm designer lighting', photo: '1582719478250-c89cae4dc85b' },
    { category: 'Classic', numbers: ['103','104','203','204','303','304'], price: 65000, occupancy: 2, bed: 'King bed', status: 'Available', size: '38 m²', feature: 'Classic furnishings with a garden-facing view', photo: '1566073771259-6a8506099945' },
    { category: 'Standard', numbers: ['102','108','110','202','208','210','302','308'], price: 55000, occupancy: 2, bed: 'Queen bed', status: 'Available', size: '32 m²', feature: 'Compact layout with premium bedding', photo: '1505693416388-ac5ce068fe85' },
    { category: 'Basic', numbers: ['101','201','301'], price: 40000, occupancy: 2, bed: 'Double bed', status: 'Available', size: '26 m²', feature: 'Essential comfort with a modern refresh', photo: '1631049307264-da0ec9d70304' },
  ];
  const photos = ['1618773928121-c32242e63f39','1590490360182-c33d57733427','1566665797739-1674de7a421a','1582719478250-c89cae4dc85b','1566073771259-6a8506099945','1505693416388-ac5ce068fe85','1631049307264-da0ec9d70304','1542314831-068cd1dbfeeb','1520250497591-112f2f40a3f4','1551882547-ff40c63fe5fa','1578683010236-d716f9a3f461','1564501049412-61c2a3083791'];
  return groups.flatMap((group, groupIndex) => group.numbers.map((roomNumber, index) => {
    const photo = photos[(groupIndex * 2 + index) % photos.length];
    return {
      slug: `room-${roomNumber}`,
      roomNumber,
      title: `${group.category} — Room ${roomNumber}`,
      category: group.category,
      price: group.price,
      occupancy: group.occupancy,
      size: group.size,
      bed: group.bed,
      status: group.status,
      feature: index === 0 ? group.feature : `${group.feature} · Floor ${roomNumber[0]} suite`,
      description: `${group.category} room ${roomNumber} offers modern comfort, thoughtful finishes, and a restful hotel experience.`,
      image: `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=1200&q=85`,
      amenities: [...amenities],
    };
  }));
};

const hotelData = {
  hotelName: 'Villa Da Vinci hotels',
  tagline: 'Renaissance charm, timeless hospitality.',
  facilities: [
    { title: 'Infinity Pool', description: 'Panoramic pool deck with private cabanas and sunset lounging.', icon: 'waves' },
    { title: 'Spa & Wellness', description: 'Holistic treatments, massage rooms, and thermal rituals.', icon: 'sparkles' },
    { title: 'Fine Dining', description: 'Chef-curated menus spanning global cuisines and signature cocktails.', icon: 'utensils' },
    { title: 'Fitness Club', description: 'Modern gym, fitness studio, and personal training services.', icon: 'dumbbell' },
    { title: 'Minimart', description: 'A convenient selection of essentials, snacks, and travel necessities.', icon: 'minimart' },
    { title: 'Rooftop Bar', description: 'Stylish elevated cocktails and panoramic views for relaxed evenings.', icon: 'rooftop' },
    { title: 'Snooker', description: 'A refined snooker lounge for casual games and social gatherings.', icon: 'snooker' },
    { title: 'Ample Parking Space', description: 'Secure, spacious parking with easy access for hotel guests.', icon: 'parking' }
  ],
  dining: {
    restaurant: {
      title: 'The Ember Room',
      description: 'Signature dining destination serving elevated seafood, steak, and seasonal tasting menus.',
      services: ['Breakfast', 'Lunch', 'Dinner', 'Private dining']
    },
    indoorBar: {
      title: 'The Sky Bar',
      description: 'Warm ambient lounge for craft cocktails, wine tasting, and late-night conversations.',
      services: ['Cocktails', 'Live DJ', 'Happy hour', 'Private booths']
    },
    outdoorBar: {
      title: 'Sundown Terrace',
      description: 'Poolside bar with sunset views, soft music, and light bites.',
      services: ['Outdoor dining', 'Poolside service', 'Sunset menu', 'Evening entertainment']
    }
  },
  rooms: createBackendRoomCatalog(),
  faqs: [
    { question: 'What is the check-in time?', answer: 'Check-in begins at 2:00 PM, and early arrival is accommodated when availability allows.' },
    { question: 'Do you offer airport transfers?', answer: 'Yes. We provide private and shared airport transfers arranged through our concierge desk.' },
    { question: 'Are family rooms available?', answer: 'Absolutely. Family rooms and suites are available with flexible bedding and child-friendly amenities.' }
  ]
};

module.exports = { hotelData };

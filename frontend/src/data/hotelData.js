const createRoomCatalog = () => {
  const commonAmenities = ['Air conditioning', 'Free Wi‑Fi', 'Smart TV', 'Private bathroom', 'Mini refrigerator', 'Room service', 'In-Room sound system']
  const groups = [
    { category: 'Suites', numbers: ['107', '207'], price: 130000, priceLabel: '₦120,000 – ₦140,000', occupancy: 4, size: '120 m²', bed: 'King bed + guest room', status: 'Premium', feature: 'Panoramic lounge with private terrace', image: '1618773928121-c32242e63f39' },
    { category: 'Royal Executive', numbers: ['106', '206', '306'], price: 110000, priceLabel: '₦100,000 – ₦120,000', occupancy: 3, size: '82 m²', bed: 'King bed + lounge', status: 'Available', feature: 'Executive lounge with city view', image: '1590490360182-c33d57733427' },
    { category: 'Executive', numbers: ['105', '205', '305'], price: 90000, priceLabel: '₦80,000 – ₦100,000', occupancy: 2, size: '52 m²', bed: 'King bed', status: 'Available', feature: 'Dedicated workspace and reading nook', image: '1566665797739-1674de7a421a' },
    { category: 'Deluxe', numbers: ['109', '209', '309'], price: 75000, priceLabel: '₦70,000 – ₦80,000', occupancy: 3, size: '45 m²', bed: 'King bed + sofa bed', status: 'Limited', feature: 'Balcony seating with warm designer lighting', image: '1582719478250-c89cae4dc85b' },
    { category: 'Classic', numbers: ['103', '104', '203', '204', '303', '304'], price: 65000, priceLabel: '₦60,000 – ₦70,000', occupancy: 2, size: '38 m²', bed: 'King bed', status: 'Available', feature: 'Classic furnishings with a garden-facing view', image: '1566073771259-6a8506099945' },
    { category: 'Standard', numbers: ['102', '108', '110', '202', '208', '210', '302', '308'], price: 55000, priceLabel: '₦50,000 – ₦60,000', occupancy: 2, size: '32 m²', bed: 'Queen bed', status: 'Available', feature: 'Compact layout with premium bedding', image: '1505693416388-ac5ce068fe85' },
    { category: 'Basic', numbers: ['101', '201', '301'], price: 40000, priceLabel: '₦40,000', occupancy: 2, size: '26 m²', bed: 'Double bed', status: 'Available', feature: 'Essential comfort with a modern refresh', image: '1631049307264-da0ec9d70304' },
  ]
  const photoIds = [
    '1618773928121-c32242e63f39', '1590490360182-c33d57733427', '1566665797739-1674de7a421a',
    '1582719478250-c89cae4dc85b', '1566073771259-6a8506099945', '1505693416388-ac5ce068fe85',
    '1631049307264-da0ec9d70304', '1542314831-068cd1dbfeeb', '1520250497591-112f2f40a3f4',
    '1551882547-ff40c63fe5fa', '1578683010236-d716f9a3f461', '1564501049412-61c2a3083791',
  ]

  return groups.flatMap((group, groupIndex) => group.numbers.map((roomNumber, index) => {
    const photoId = index % 2 === 0 ? photoIds[(groupIndex * 2 + index) % photoIds.length] : photoIds[(groupIndex * 2 + index + 5) % photoIds.length]
    return {
      slug: `room-${roomNumber}`,
      roomNumber,
      title: `${group.category} — Room ${roomNumber}`,
      category: group.category,
      price: group.price,
      priceLabel: group.priceLabel,
      occupancy: group.occupancy,
      size: group.size,
      bed: group.bed,
      status: group.status,
      feature: index === 0 ? group.feature : `${group.feature} · Floor ${roomNumber[0]}${roomNumber.length === 3 ? ' suite' : ''}`,
      description: `${group.category} room ${roomNumber} offers modern comfort, thoughtful finishes, and a restful hotel experience.`,
      amenities: [...commonAmenities],
      image: `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=1200&q=85`,
      gallery: [
        `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=1200&q=85`,
        `https://images.unsplash.com/photo-${photoIds[(groupIndex + index + 7) % photoIds.length]}?auto=format&fit=crop&w=900&q=85`,
      ],
    }
  }))
}

export const hotelData = {
  hotelName: 'Villa Da Vinci hotels',
  tagline: 'Renaissance charm, timeless hospitality.',
  stats: [
    { label: 'Guest satisfaction', value: '98%' },
    { label: 'Rooms & Suites', value: '30+' },
    { label: 'Private events hosted', value: '1200+' },
    { label: 'Avg. response time', value: '< 4 min' },
  ],
  facilities: [
    { title: 'Infinity Pool', description: 'Panoramic pool deck with private cabanas and sunset lounging.', icon: 'waves' },
    { title: 'Spa & Wellness', description: 'Holistic treatments, massage rooms, and thermal rituals.', icon: 'sparkles' },
    { title: 'Fine Dining', description: 'Chef-curated menus spanning global cuisines and signature cocktails.', icon: 'utensils' },
    { title: 'Fitness Club', description: 'Modern gym, fitness studio, and personal training services.', icon: 'dumbbell' },
    { title: 'Minimart', description: 'A convenient selection of essentials, snacks, and travel necessities.', icon: 'minimart' },
    { title: 'Rooftop Bar', description: 'Stylish elevated cocktails and panoramic views for relaxed evenings.', icon: 'rooftop' },
    { title: 'Snooker', description: 'A refined snooker lounge for casual games and social gatherings.', icon: 'snooker' },
    { title: 'Ample Parking Space', description: 'Secure, spacious parking with easy access for hotel guests.', icon: 'parking' },
  ],
  testimonials: [
    { name: 'Chief Kennedy Okoli', role: 'Oil & Gas Executive', rating: 5, quote: 'The hospitality, exceptional suites, and attentive staff made every part of my stay feel truly first class.' },
    { name: 'Engr. Raphael Nwamuta', role: 'Software Engineer', rating: 4.8, quote: 'Villa Da Vinci combines excellent facilities with reliable service. My business stay was comfortable and productive.' },
    { name: 'Prof. James Ocholi', role: 'University Professor', rating: 4.9, quote: 'A refined and peaceful environment with thoughtful details, warm service, and a memorable dining experience.' },
    { name: 'Dr Mrs Adesuwa Johnson', role: 'Medical Practitioner', rating: 5, quote: 'The cleanliness, calm atmosphere, and genuinely caring team made this one of my most relaxing hotel stays.' },
    { name: 'Barr. Adaeze Okafor', role: 'Corporate Lawyer', rating: 4.7, quote: 'Everything from the welcome reception to my final checkout was professional, polished, and very personal.' },
  ],
  team: [
    { name: 'Alicia Morgan', role: 'General Manager', bio: 'Leads guest experience and standards across all departments.' },
    { name: 'Marcus Hill', role: 'Operations Director', bio: 'Ensures smooth flows from front desk to event execution.' },
    { name: 'Nina Patel', role: 'Guest Relations Lead', bio: 'Focuses on personalization, delight, and memorable stays.' },
  ],
  faqs: [
    { question: 'What is the check-in time?', answer: 'Check-in begins at 2:00 PM, and early arrival is accommodated when availability allows.' },
    { question: 'Do you offer airport transfers?', answer: 'Yes. We provide private and shared airport transfers arranged through our concierge desk.' },
    { question: 'Are family rooms available?', answer: 'Absolutely. Family rooms and suites are available with flexible bedding and child-friendly amenities.' },
    { question: 'Can I cancel or modify my reservation?', answer: 'Reservations can be adjusted up to 48 hours prior to arrival, depending on the package selected.' },
  ],
  gallery: [
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
  ],
  offers: [
    { title: 'Weekend Escape', subtitle: '2 nights + breakfast', price: '₦180,000', description: 'Enjoy a romantic stay including breakfast for two and spa access.' },
    { title: 'Executive Retreat', subtitle: 'Business traveler package', price: '₦210,000', description: 'Experience a suite stay, lounge access, and evening welcome drinks.' },
    { title: 'Family Adventure', subtitle: 'Stay & play', price: '₦260,000', description: 'Includes a family room, dining credit, and poolside activity passes.' },
  ],
  eventPackages: [
    { title: 'Garden Wedding', description: 'Elegant open-air celebration with private planning support.', price: 'From ₦1,500,000' },
    { title: 'Corporate Summit', description: 'Modern boardroom and conference facilities for high-impact meetings.', price: 'From ₦1,000,000' },
    { title: 'Private Gala', description: 'Luxury ballroom experience with VIP service and curated menus.', price: 'From ₦2,500,000' },
  ],
  dining: {
    restaurant: {
      title: 'The Ember Room', description: 'A signature dining destination serving elevated seafood, steak, and seasonal tasting menus.', services: ['Breakfast', 'Lunch', 'Dinner', 'Private dining']
    },
    indoorBar: {
      title: 'The Sky Bar', description: 'Warm, ambient lounge for craft cocktails, wine tasting, and late-night conversations.', services: ['Cocktails', 'Live DJ', 'Happy hour', 'Private booths']
    },
    outdoorBar: {
      title: 'Sundown Terrace', description: 'Poolside bar with sunset views, soft music, and light bites.', services: ['Outdoor dining', 'Poolside service', 'Sunset menu', 'Evening entertainment']
    }
  },
  laundry: {
    title: 'Maison Laundry & Care',
    description: 'Our boutique laundry service keeps your wardrobe fresh while you focus on enjoying the stay.',
    services: ['Wash & dry', 'Laundry folding', 'Pressing', 'Dry cleaning', 'Express turnaround'],
    turnaround: 'Within 6-8 hours for express laundry',
    price: 'From ₦12,000 per bag'
  },
  sports: [
    {
      name: 'Villa Chill Poolside',
      eyebrow: 'A refreshing escape',
      description: 'Slow down beside the water, stretch out on a sun lounger, and enjoy a calm poolside retreat. Villa Chill is the perfect place to recharge between adventures or let the afternoon drift by.',
      image: 'poolside',
    },
    {
      name: 'The Da Vinci Fitness Studio',
      eyebrow: 'Move at your own pace',
      description: 'Keep your routine flowing in a welcoming, well-equipped space for strength, cardio, and mindful movement. Whether you are starting the day or winding down, every visit is a chance to feel refreshed.',
      image: 'gym',
    },
  ],
  rooms: createRoomCatalog()
}

export const dashboardStats = [
  { label: 'Occupancy', value: '86%', change: '+4.2%' },
  { label: 'Revenue', value: '₦84.6m', change: '+11.8%' },
  { label: 'New bookings', value: '142', change: '+18%' },
  { label: 'Pending check-ins', value: '18', change: '-6%' },
]

export const reservations = [
  { guest: 'Chidinma Okafor', room: 'Royal Executive Room', status: 'Checked in', amount: '₦330,000' },
  { guest: 'Chukwudi Nwankwo', room: 'Classic Room', status: 'Confirmed', amount: '₦195,000' },
  { guest: 'Ifeoma Eze', room: 'Deluxe Room', status: 'Pending payment', amount: '₦225,000' },
  { guest: 'Emeka Okeke', room: 'Presidential Suite', status: 'Reserved', amount: '₦390,000' },
]

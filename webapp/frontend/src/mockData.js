const restaurants = [
  {
    business_id: 'phl-zahav',
    name: 'Zahav',
    city: 'Philadelphia',
    state: 'PA',
    address: '237 St James Pl',
    stars: 4.9,
    business_stars: 4.9,
    review_count: 580,
    is_open: false,
    restaurants_takeout: false,
    avg_review_stars: 4.82,
    avg_review_useful: 4.1,
    neighborhood: 'Society Hill',
    vibe: 'Israeli Fine Dining',
    price_band: '$$$$',
    lat: 39.9412,
    lng: -75.1493
  },
  {
    business_id: 'phl-parc',
    name: 'Parc',
    city: 'Philadelphia',
    state: 'PA',
    address: '227 S 18th St',
    stars: 4.6,
    business_stars: 4.6,
    review_count: 954,
    is_open: true,
    restaurants_takeout: true,
    avg_review_stars: 4.48,
    avg_review_useful: 2.9,
    neighborhood: 'Rittenhouse',
    vibe: 'French Brasserie',
    price_band: '$$$',
    lat: 39.9492,
    lng: -75.1719
  },
  {
    business_id: 'phl-buddakan',
    name: 'Buddakan',
    city: 'Philadelphia',
    state: 'PA',
    address: '325 Chestnut St',
    stars: 4.5,
    business_stars: 4.5,
    review_count: 867,
    is_open: true,
    restaurants_takeout: true,
    avg_review_stars: 4.42,
    avg_review_useful: 2.6,
    neighborhood: 'Old City',
    vibe: 'Big-Room Asian Fusion',
    price_band: '$$$',
    lat: 39.9492,
    lng: -75.1454
  },
  {
    business_id: 'phl-el-vez',
    name: 'El Vez',
    city: 'Philadelphia',
    state: 'PA',
    address: '121 S 13th St',
    stars: 4.4,
    business_stars: 4.4,
    review_count: 776,
    is_open: true,
    restaurants_takeout: true,
    avg_review_stars: 4.31,
    avg_review_useful: 2.1,
    neighborhood: 'Midtown Village',
    vibe: 'Energetic Mexican',
    price_band: '$$',
    lat: 39.9491,
    lng: -75.1615
  },
  {
    business_id: 'phl-talulas-garden',
    name: 'Talula’s Garden',
    city: 'Philadelphia',
    state: 'PA',
    address: '210 W Washington Sq',
    stars: 4.6,
    business_stars: 4.6,
    review_count: 321,
    is_open: true,
    restaurants_takeout: false,
    avg_review_stars: 4.48,
    avg_review_useful: 2.5,
    neighborhood: 'Washington Square',
    vibe: 'Garden Bistro',
    price_band: '$$$',
    lat: 39.9436,
    lng: -75.1527
  },
  {
    business_id: 'phl-white-dog',
    name: 'White Dog Cafe',
    city: 'Philadelphia',
    state: 'PA',
    address: '3420 Sansom St',
    stars: 4.4,
    business_stars: 4.4,
    review_count: 634,
    is_open: true,
    restaurants_takeout: true,
    avg_review_stars: 4.21,
    avg_review_useful: 1.8,
    neighborhood: 'University City',
    vibe: 'American Comfort',
    price_band: '$$',
    lat: 39.9522,
    lng: -75.1922
  },
  {
    business_id: 'phl-monks-cafe',
    name: "Monk's Cafe",
    city: 'Philadelphia',
    state: 'PA',
    address: '264 S 16th St',
    stars: 4.6,
    business_stars: 4.6,
    review_count: 701,
    is_open: true,
    restaurants_takeout: false,
    avg_review_stars: 4.52,
    avg_review_useful: 2.7,
    neighborhood: 'Center City',
    vibe: 'Belgian Beer Bar',
    price_band: '$$',
    lat: 39.9472,
    lng: -75.1684
  },
  {
    business_id: 'phl-sabrinas',
    name: "Sabrina's Cafe",
    city: 'Philadelphia',
    state: 'PA',
    address: '1804 Callowhill St',
    stars: 4.5,
    business_stars: 4.5,
    review_count: 540,
    is_open: true,
    restaurants_takeout: true,
    avg_review_stars: 4.37,
    avg_review_useful: 1.7,
    neighborhood: 'Fairmount',
    vibe: 'Brunch Institution',
    price_band: '$$',
    lat: 39.9592,
    lng: -75.1694
  },
  {
    business_id: 'phl-vedge',
    name: "Vedge",
    city: 'Philadelphia',
    state: 'PA',
    address: '1221 Locust St',
    stars: 4.7,
    business_stars: 4.7,
    review_count: 512,
    is_open: true,
    restaurants_takeout: false,
    avg_review_stars: 4.58,
    avg_review_useful: 2.4,
    neighborhood: 'Midtown Village',
    vibe: 'Vegetable-Forward Tasting',
    price_band: '$$$',
    lat: 39.9468,
    lng: -75.1614
  }
];

const reviewsByBusinessId = {
  'phl-zahav': [
    {
      review_id: 'rv-zahav-1',
      user_id: 'demo-olivia',
      name: 'Olivia Park',
      stars: 5,
      useful: 5,
      funny: 0,
      cool: 2,
      text: 'Still one of the city’s benchmark meals. Every course felt considered and balanced.',
      review_date: '2026-04-10'
    },
    {
      review_id: 'rv-zahav-2',
      user_id: 'demo-daniel',
      name: 'Daniel Ross',
      stars: 4,
      useful: 3,
      funny: 1,
      cool: 1,
      text: 'A polished, celebratory dinner that still feels welcoming instead of formal.',
      review_date: '2026-04-06'
    }
  ],
  'phl-parc': [
    {
      review_id: 'rv-parc-1',
      user_id: 'demo-rina',
      name: 'Rina Cohen',
      stars: 5,
      useful: 4,
      funny: 0,
      cool: 3,
      text: 'Great people-watching on the square and a room that always feels alive.',
      review_date: '2026-04-09'
    },
    {
      review_id: 'rv-parc-2',
      user_id: 'demo-jules',
      name: 'Jules Grant',
      stars: 4,
      useful: 2,
      funny: 0,
      cool: 1,
      text: 'Classic brasserie energy with a dependable menu and a prime Rittenhouse location.',
      review_date: '2026-04-02'
    }
  ],
  'phl-buddakan': [
    {
      review_id: 'rv-buddakan-1',
      user_id: 'demo-amina',
      name: 'Amina Wells',
      stars: 5,
      useful: 8,
      funny: 0,
      cool: 4,
      text: 'Big, theatrical, and still an easy pick when you want a lively group dinner.',
      review_date: '2026-04-05'
    }
  ]
};

const fallbackUserId = 'demo-user';

const userActivity = [
  {
    user_id: fallbackUserId,
    name: 'Avery Bennett',
    business_id: 'phl-parc',
    business_name: 'Parc',
    city: 'Philadelphia',
    state: 'PA',
    stars: 5,
    review_date: '2026-04-11'
  },
  {
    user_id: fallbackUserId,
    name: 'Avery Bennett',
    business_id: 'phl-zahav',
    business_name: 'Zahav',
    city: 'Philadelphia',
    state: 'PA',
    stars: 4,
    review_date: '2026-04-07'
  },
  {
    user_id: fallbackUserId,
    name: 'Avery Bennett',
    business_id: 'phl-white-dog',
    business_name: 'White Dog Cafe',
    city: 'Philadelphia',
    state: 'PA',
    stars: 5,
    review_date: '2026-03-30'
  }
];

const generousReviewers = [
  { user_id: 'demo-user', name: 'Avery Bennett', total_reviews: 18 },
  { user_id: 'demo-olivia', name: 'Olivia Park', total_reviews: 13 },
  { user_id: 'demo-rina', name: 'Rina Cohen', total_reviews: 11 }
];

function normalize(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function getFallbackUserId() {
  return fallbackUserId;
}

export function getAllMockRestaurants() {
  return restaurants;
}

export function getFeaturedRestaurants(state = 'PA', limit = 10) {
  return restaurants
    .filter((restaurant) => normalize(restaurant.state) === normalize(state))
    .sort((a, b) => b.stars - a.stars || b.review_count - a.review_count)
    .slice(0, limit);
}

export function searchRestaurants({ city, state, takeout, limit = 20 }) {
  const shouldFilterTakeout = takeout === true || takeout === 'true';

  return restaurants
    .filter((restaurant) => normalize(restaurant.city) === normalize(city))
    .filter((restaurant) => normalize(restaurant.state) === normalize(state))
    .filter((restaurant) => (shouldFilterTakeout ? restaurant.restaurants_takeout : true))
    .sort((a, b) => b.stars - a.stars || b.review_count - a.review_count)
    .slice(0, limit);
}

export function getQualityRestaurants({ state, minStars = 4, minReviews = 50, isOpen = true, limit = 20 }) {
  return restaurants
    .filter((restaurant) => normalize(restaurant.state) === normalize(state))
    .filter((restaurant) => restaurant.stars >= minStars)
    .filter((restaurant) => restaurant.review_count >= minReviews)
    .filter((restaurant) => (isOpen ? restaurant.is_open : true))
    .sort((a, b) => b.review_count - a.review_count || b.stars - a.stars)
    .slice(0, limit);
}

export function getBusinessById(businessId) {
  return restaurants.find((restaurant) => restaurant.business_id === businessId) ?? restaurants[0];
}

export function getBusinessReviews(businessId, limit = 20) {
  return (reviewsByBusinessId[businessId] ?? reviewsByBusinessId['phl-zahav'] ?? []).slice(0, limit);
}

export function getRecommendations(businessId, limit = 15) {
  const target = getBusinessById(businessId);

  return restaurants
    .filter((restaurant) => restaurant.business_id !== target.business_id)
    .filter((restaurant) => restaurant.state === target.state)
    .filter((restaurant) => restaurant.restaurants_takeout === target.restaurants_takeout)
    .sort((a, b) => b.stars - a.stars || b.review_count - a.review_count)
    .slice(0, limit);
}

export function getTopCityForUser(userId) {
  return [
    {
      user_id: userId || fallbackUserId,
      city: 'Philadelphia',
      city_count: 14
    }
  ];
}

export function getUserActivity(userId, limit = 20) {
  return userActivity
    .filter((row) => row.user_id === (userId || fallbackUserId))
    .slice(0, limit);
}

export function getGenerousReviewers(limit = 20) {
  return generousReviewers.slice(0, limit);
}

export function getMapQueryForLocation(city, state) {
  return [city, state].filter(Boolean).join(', ');
}

export function getMapQueryForRestaurant(restaurant) {
  return [restaurant?.name, restaurant?.address, restaurant?.city, restaurant?.state]
    .filter(Boolean)
    .join(', ');
}

export function getCityCenters() {
  return [
    { city: 'Philadelphia', state: 'PA', lat: 39.9526, lng: -75.1652 },
    { city: 'New York', state: 'NY', lat: 40.7128, lng: -74.006 },
    { city: 'Washington', state: 'DC', lat: 38.9072, lng: -77.0369 },
    { city: 'Baltimore', state: 'MD', lat: 39.2904, lng: -76.6122 },
    { city: 'Boston', state: 'MA', lat: 42.3601, lng: -71.0589 }
  ];
}

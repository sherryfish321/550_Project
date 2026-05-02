export function buildFallbackMapsUrl(restaurant) {
  const query = [restaurant.name, restaurant.address, restaurant.city, restaurant.state].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

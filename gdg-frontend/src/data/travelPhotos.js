const categories = new Set([
  "mountain", "camping", "beach", "city", "landmark", "heritage", "nature", "island",
  "exhibition", "trekking", "location", "night-view", "local-food", "fine-dining", "cafe", "market-food",
  "local-pub", "wine-bar", "local-restaurant", "night-market", "campground", "hotel", "guesthouse", "budget-stay",
  "local-festival", "craft", "extreme-sports", "farm-experience", "shopping", "performance", "water-play", "alley-walk",
  "meditation", "hot-spring", "animal", "amusement",
]);

export function quizPhoto(category) {
  return categories.has(category)
    ? `${import.meta.env?.BASE_URL ?? "/"}assets/photos/${category}.webp`
    : "";
}

// Upgrade known assets in old device snapshots without rewriting personal trip data.
export function resolvePhotoSource(source) {
  if (typeof source !== "string") return "";
  const legacy = source.match(/^(?:\.\/|\/[^?#]*)?assets\/quiz-([a-z-]+)\.png(?:[?#].*)?$/);
  return legacy && categories.has(legacy[1]) ? quizPhoto(legacy[1]) : source;
}

export function isReferencePhoto(source) {
  return /^(?:\.\/|\/[^?#]*)?assets\/photos\/[a-z-]+\.webp$/.test(resolvePhotoSource(source));
}

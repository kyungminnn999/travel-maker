import catalog from "./localPlacesData.json";
import { quizPhoto } from "../../../data/travelPhotos.js";

const images = {
  sensoji: "quiz-heritage",
  nakamise: "quiz-market-food",
  kappabashi: "quiz-shopping",
  kuramae: "quiz-cafe",
  "sumida-park": "quiz-nature",
  skytree: "quiz-landmark",
  "ueno-park": "quiz-nature",
  ameyoko: "quiz-local-food",
  ginza: "quiz-shopping",
  "shinjuku-gyoen": "quiz-nature",
  "shibuya-crossing": "quiz-city",
  "tokyo-tower": "quiz-night-view",
};
export const localPlaces = catalog.map((place) => ({
  id: place.id,
  title: place.name,
  name: place.name,
  location: { lat: place.lat, lng: place.lng },
  description: place.area + " · " + place.concepts.slice(0, 2).join(" · "),
  image: quizPhoto((images[place.id] || "quiz-city").slice(5)),
}));
export const searchLocalPlaces = (query) => {
  const needle = query.trim().toLowerCase().replaceAll(" ", "");
  return needle
    ? localPlaces.filter((p) =>
        p.title.replaceAll(" ", "").toLowerCase().includes(needle),
      )
    : localPlaces;
};

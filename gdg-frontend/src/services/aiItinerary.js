import * as api from './travelApi.js';
import { createItineraryGenerationClient } from './itineraryGeneration.js';

const client = createItineraryGenerationClient(api);
export const pollGenerationJobUntilComplete = client.pollGenerationJobUntilComplete;
export const startAndPollItineraryGeneration = client.startAndPollItineraryGeneration;

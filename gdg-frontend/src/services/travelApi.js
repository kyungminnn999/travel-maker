import { ApiError, apiRequest } from "./apiClient";

// Auth
export function loginWithGoogle(idToken) {
  return apiRequest("/api/v1/auth/google", {
    method: "POST",
    body: { id_token: idToken },
    auth: false,
  });
}

// Users
export function getMyProfile() {
  return apiRequest("/api/v1/users/me");
}

export function updateMyProfile({ nickname, profileImageUrl }) {
  return apiRequest("/api/v1/users/me", {
    method: "PATCH",
    body: {
      nickname,
      profile_image_url: profileImageUrl,
    },
  });
}

export function searchUsersByEmail(email) {
  const params = new URLSearchParams({ email });
  return apiRequest(`/api/v1/users/search?${params.toString()}`);
}

// Preferences
export async function getMyPreferenceProfile() {
  try {
    return await apiRequest("/api/v1/users/me/preference-profile");
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export function saveMyPreferenceProfile(answers, quizVersion = "v1.0") {
  return apiRequest("/api/v1/users/me/preference-profile", {
    method: "PUT",
    body: {
      quiz_version: quizVersion,
      answers,
    },
  });
}

// Trips
export function createTrip({ title, destination, startDate, endDate, budget, currency = "KRW" }) {
  return apiRequest("/api/v1/trips", {
    method: "POST",
    body: {
      title,
      destination,
      start_date: startDate,
      end_date: endDate,
      budget,
      currency,
    },
  });
}

export function getMyTrips() {
  return apiRequest("/api/v1/trips");
}

export function getTripDetail(tripId) {
  return apiRequest(`/api/v1/trips/${tripId}`);
}

export function updateTrip(tripId, { title, destination, startDate, endDate, budget, currency }) {
  return apiRequest(`/api/v1/trips/${tripId}`, {
    method: "PATCH",
    body: {
      title,
      destination,
      start_date: startDate,
      end_date: endDate,
      budget,
      currency,
    },
  });
}

export function deleteTrip(tripId) {
  return apiRequest(`/api/v1/trips/${tripId}`, {
    method: "DELETE",
  });
}

export function leaveTrip(tripId) {
  return apiRequest(`/api/v1/trips/${tripId}/members/me`, {
    method: "DELETE",
  });
}

export function removeTripMember(tripId, userId) {
  return apiRequest(`/api/v1/trips/${tripId}/members/${userId}`, {
    method: "DELETE",
  });
}

// Invitations
export function createInvitation(tripId, { inviteeEmail, inviteeUserId } = {}) {
  return apiRequest(`/api/v1/trips/${tripId}/invitations`, {
    method: "POST",
    body: {
      invitee_user_id: inviteeUserId ?? null,
      invitee_email: inviteeEmail ?? null,
    },
  });
}

export function getSentInvitations(tripId) {
  return apiRequest(`/api/v1/trips/${tripId}/invitations`);
}

export function cancelInvitation(tripId, invitationId) {
  return apiRequest(`/api/v1/trips/${tripId}/invitations/${invitationId}`, {
    method: "DELETE",
  });
}

export function getMyInvitations() {
  return apiRequest("/api/v1/invitations/me");
}

export function acceptInvitation(invitationId) {
  return apiRequest(`/api/v1/invitations/${invitationId}/accept`, {
    method: "POST",
  });
}

export function rejectInvitation(invitationId) {
  return apiRequest(`/api/v1/invitations/${invitationId}/reject`, {
    method: "POST",
  });
}

// Generation Jobs
export function createGenerationJob(tripId, payload) {
  return apiRequest(`/api/v1/trips/${tripId}/generation-jobs`, {
    method: "POST",
    body: payload,
  });
}

export function getGenerationJob(tripId, jobId, { signal } = {}) {
  return apiRequest(`/api/v1/trips/${tripId}/generation-jobs/${jobId}`, { signal });
}

export function getGenerationJobs(tripId) {
  return apiRequest(`/api/v1/trips/${tripId}/generation-jobs`);
}

// Itineraries & Items
export function getItineraries(tripId) {
  return apiRequest(`/api/v1/trips/${tripId}/itineraries`);
}

export function getItineraryDetail(tripId, itineraryId) {
  return apiRequest(`/api/v1/trips/${tripId}/itineraries/${itineraryId}`);
}

export function updateItinerary(tripId, itineraryId, payload) {
  return apiRequest(`/api/v1/trips/${tripId}/itineraries/${itineraryId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function activateItinerary(tripId, itineraryId) {
  return apiRequest(`/api/v1/trips/${tripId}/itineraries/${itineraryId}/activate`, {
    method: "POST",
  });
}

export function addItineraryItem(tripId, itineraryId, dayId, payload) {
  return apiRequest(`/api/v1/trips/${tripId}/itineraries/${itineraryId}/days/${dayId}/items`, {
    method: "POST",
    body: payload,
  });
}

export function updateItineraryItem(tripId, itemId, payload) {
  return apiRequest(`/api/v1/trips/${tripId}/itinerary-items/${itemId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteItineraryItem(tripId, itemId) {
  return apiRequest(`/api/v1/trips/${tripId}/itinerary-items/${itemId}`, {
    method: "DELETE",
  });
}

// Places
export function searchPlaces(keyword) {
  const params = new URLSearchParams({ keyword });
  return apiRequest(`/api/v1/places/search?${params.toString()}`);
}

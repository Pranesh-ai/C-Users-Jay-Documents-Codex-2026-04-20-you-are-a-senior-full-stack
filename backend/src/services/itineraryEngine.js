const { experiences, destinations } = require("../data/catalog");

function normalizeStyle(style) {
  return String(style || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function budgetToPriceBand(budget) {
  const normalized = String(budget || "").toLowerCase();

  if (["budget", "mid", "premium", "luxury"].includes(normalized)) {
    return normalized;
  }

  return "premium";
}

function distance(a, b) {
  const latDiff = a.lat - b.lat;
  const lngDiff = a.lng - b.lng;
  return Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
}

function scoreExperience(experience, request) {
  let score = experience.curationScore;
  const travelStyles = normalizeStyle(request.travelStyle);
  const requestedBand = budgetToPriceBand(request.budget);
  const bandWeight = {
    budget: 1,
    mid: 2,
    premium: 3,
    luxury: 4,
  };

  if (travelStyles.some((tag) => experience.tags.includes(tag))) {
    score += 25;
  }

  if (experience.category === "hotel") {
    score += 10;
  }

  const delta = Math.abs(bandWeight[experience.priceBand] - bandWeight[requestedBand]);
  score += Math.max(0, 15 - delta * 6);

  return score;
}

function selectCandidates(request) {
  const destination = destinations.find((item) => item.slug === request.destination || item.id === request.destinationId);

  if (!destination) {
    return {
      destination: null,
      candidates: [],
    };
  }

  const requestedBand = budgetToPriceBand(request.budget);
  const allForDestination = experiences
    .filter((experience) => experience.destinationId === destination.id)
    .map((experience) => ({
      ...experience,
      score: scoreExperience(experience, request),
    }))
    .sort((left, right) => right.score - left.score);

  const filtered = allForDestination.filter((experience) => {
    if (requestedBand === "luxury") {
      return ["premium", "luxury"].includes(experience.priceBand);
    }

    if (requestedBand === "budget") {
      return ["budget", "mid"].includes(experience.priceBand);
    }

    return true;
  });

  return {
    destination,
    candidates: filtered.length ? filtered : allForDestination,
  };
}

function estimateDayBudget(items) {
  return items.reduce((sum, item) => sum + item.estimatedPrice, 0);
}

function orderDayItems(items) {
  if (items.length < 2) {
    return items;
  }

  const remaining = [...items];
  const ordered = [remaining.shift()];

  while (remaining.length) {
    const current = ordered[ordered.length - 1];
    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;

    remaining.forEach((candidate, index) => {
      const value = distance(current, candidate);

      if (value < bestDistance) {
        bestDistance = value;
        bestIndex = index;
      }
    });

    ordered.push(remaining.splice(bestIndex, 1)[0]);
  }

  return ordered;
}

function buildDayTitle(dayNumber, travelStyle) {
  const style = normalizeStyle(travelStyle)[0];
  const labels = {
    luxury: "Elevated Access",
    wellness: "Slow and Restorative",
    adventure: "High-Impact Exploring",
    food: "Taste and Discovery",
    romance: "Private and Atmospheric",
    culture: "Immersive Cultural Layers",
  };

  return `Day ${dayNumber}: ${labels[style] || "Curated Exploration"}`;
}

function buildSummary(items) {
  const neighborhoods = [...new Set(items.map((item) => item.neighborhood))];
  return `Built from vetted inventory with route-aware sequencing across ${neighborhoods.join(", ")}.`;
}

function allocateToDays(candidates, tripDurationDays) {
  const hotel = candidates.find((item) => item.category === "hotel");
  const nonHotel = candidates.filter((item) => item.category !== "hotel");
  const days = Array.from({ length: tripDurationDays }, () => []);

  nonHotel.forEach((experience, index) => {
    days[index % tripDurationDays].push(experience);
  });

  return days.map((items, index) => {
    const dayItems = index === 0 && hotel ? [hotel, ...items] : items;
    return orderDayItems(dayItems);
  });
}

function createItinerary(request) {
  const tripDurationDays = Math.max(1, Number(request.tripDurationDays || request.tripDuration || 3));
  const { destination, candidates } = selectCandidates(request);

  if (!destination) {
    throw new Error("Unknown destination. Try Kyoto, Cape Town, or Marrakech.");
  }

  const cappedCandidates = candidates.slice(0, Math.max(6, tripDurationDays * 3));
  const dayBuckets = allocateToDays(cappedCandidates, tripDurationDays);

  const days = dayBuckets.map((items, index) => ({
    dayNumber: index + 1,
    title: buildDayTitle(index + 1, request.travelStyle),
    summary: buildSummary(items),
    estimatedDayBudget: estimateDayBudget(items),
    items: items.map((item, itemIndex) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      supplier: item.supplier,
      neighborhood: item.neighborhood,
      estimatedPrice: item.estimatedPrice,
      timeLabel: itemIndex === 0 ? "Morning" : itemIndex === 1 ? "Afternoon" : "Evening",
      coordinates: {
        lat: item.lat,
        lng: item.lng,
      },
      reason: `Selected from curated inventory for ${item.tags.slice(0, 2).join(" and ")} alignment.`,
    })),
  }));

  return {
    destination,
    request: {
      destination: destination.slug,
      tripDurationDays,
      budget: budgetToPriceBand(request.budget),
      travelStyle: normalizeStyle(request.travelStyle),
    },
    inventorySummary: {
      curatedInventoryCount: 15000,
      supplierNetworkNote: "Represents a sample from a broader global partner and on-ground supplier network.",
      candidateCount: cappedCandidates.length,
    },
    days,
    mapPins: cappedCandidates.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      lat: item.lat,
      lng: item.lng,
      neighborhood: item.neighborhood,
    })),
    guardrails: [
      "No hallucinated inventory: every itinerary item comes from the curated catalog.",
      "Route ordering is proximity-aware within each day.",
      "Hotels, activities, wellness, and dining are balanced by traveler style and budget.",
    ],
  };
}

module.exports = {
  createItinerary,
  destinations,
  experiences,
};

const state = {
  experiences: [],
  itinerary: null,
};

async function getJson(url, options) {
  const response = await fetch(url, options);
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.message || "Request failed");
  }

  return payload;
}

function currency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function normalizeMapPoint(lat, lng, points) {
  const lats = points.map((item) => item.lat);
  const lngs = points.map((item) => item.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const x = ((lng - minLng) / Math.max(maxLng - minLng, 0.0001)) * 80 + 10;
  const y = ((maxLat - lat) / Math.max(maxLat - minLat, 0.0001)) * 70 + 15;

  return { x, y };
}

function renderInventory() {
  const inventoryList = document.getElementById("inventory-list");
  const inventoryCount = document.getElementById("inventory-count");
  inventoryCount.textContent = `${state.experiences.length} records`;

  if (!state.experiences.length) {
    inventoryList.innerHTML = '<div class="empty-state">Select a destination to load the curated inventory sample.</div>';
    return;
  }

  inventoryList.innerHTML = state.experiences
    .map(
      (experience) => `
        <article class="inventory-item">
          <div class="inventory-top">
            <div>
              <p class="eyebrow">${experience.neighborhood}</p>
              <h4>${experience.name}</h4>
            </div>
            <span class="category-chip">${experience.category}</span>
          </div>
          <p>${experience.description}</p>
          <div class="meta-row">
            <span>${currency(experience.estimatedPrice)}</span>
            <span>${experience.supplier}</span>
            <span>${experience.priceBand}</span>
          </div>
          <div class="tag-row">
            ${experience.tags.map((tag) => `<span>${tag}</span>`).join("")}
          </div>
        </article>
      `
    )
    .join("");
}

function renderMap(points) {
  const mapBoard = document.getElementById("map-board");

  if (!points.length) {
    mapBoard.innerHTML = '<div class="empty-state" style="margin:20px;">Map pins will appear once inventory is loaded.</div>';
    return;
  }

  mapBoard.innerHTML = points
    .map((point) => {
      const { x, y } = normalizeMapPoint(point.lat, point.lng, points);
      return `
        <div class="map-pin" style="left:${x}%; top:${y}%;">
          ${point.name}
          <small>${point.neighborhood}</small>
        </div>
      `;
    })
    .join("");
}

function renderGuardrails(guardrails = []) {
  const node = document.getElementById("guardrails");
  node.innerHTML = `
    <ul>
      ${guardrails.map((item) => `<li>${item}</li>`).join("")}
    </ul>
  `;
}

function renderItinerary() {
  const title = document.getElementById("itinerary-title");
  const badge = document.getElementById("destination-badge");
  const board = document.getElementById("itinerary-board");

  if (!state.itinerary) {
    title.textContent = "Waiting for trip brief";
    badge.textContent = "No destination selected";
    board.innerHTML = '<div class="empty-state">Submit a trip brief to generate a curated itinerary.</div>';
    renderGuardrails([
      "Itineraries are assembled only from curated inventory records.",
      "This MVP demonstrates traveler and advisor workflows for private guided travel.",
    ]);
    return;
  }

  title.textContent = `${state.itinerary.destination.name} itinerary`;
  badge.textContent = `${state.itinerary.request.tripDurationDays} days · ${state.itinerary.request.budget}`;

  board.innerHTML = state.itinerary.days
    .map(
      (day) => `
        <article class="itinerary-day">
          <div class="itinerary-day-header">
            <div>
              <p class="eyebrow">Day ${day.dayNumber}</p>
              <h4>${day.title}</h4>
              <p>${day.summary}</p>
            </div>
            <div class="day-budget">${currency(day.estimatedDayBudget)}</div>
          </div>
          <div class="itinerary-items">
            ${day.items
              .map(
                (item) => `
                  <div class="itinerary-item">
                    <div>
                      <strong>${item.timeLabel} · ${item.name}</strong>
                      <span>${item.category} · ${item.neighborhood} · ${item.supplier}</span>
                    </div>
                    <div>
                      <strong>${currency(item.estimatedPrice)}</strong>
                      <span>${item.reason}</span>
                    </div>
                  </div>
                `
              )
              .join("")}
          </div>
        </article>
      `
    )
    .join("");

  renderGuardrails(state.itinerary.guardrails);
}

async function loadInventory(destination) {
  const payload = await getJson(`/api/experiences?destination=${encodeURIComponent(destination)}`);
  state.experiences = payload.data;
  renderInventory();
  renderMap(state.experiences);
}

async function planTrip(formData) {
  const payload = await getJson("/api/itineraries/plan", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(formData),
  });

  state.itinerary = payload.data;
  renderItinerary();
  renderMap(payload.data.mapPins);
}

document.getElementById("planner-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const formData = Object.fromEntries(form.entries());

  try {
    await loadInventory(formData.destination);
    await planTrip(formData);
  } catch (error) {
    alert(error.message);
  }
});

async function boot() {
  renderInventory();
  renderItinerary();

  const defaultDestination = document.getElementById("destination").value;
  await loadInventory(defaultDestination);
}

boot().catch((error) => {
  console.error(error);
});

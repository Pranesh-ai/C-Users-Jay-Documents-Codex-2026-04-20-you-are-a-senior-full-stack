const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const { createItinerary, destinations, experiences } = require("./services/itineraryEngine");

const rootDir = path.resolve(__dirname, "../..");
const frontendDir = path.join(rootDir, "frontend", "static");
const port = process.env.PORT || 4000;

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(JSON.stringify(payload, null, 2));
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentTypes = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
  };

  fs.readFile(filePath, (error, content) => {
    if (error) {
      sendJson(res, 404, { error: "not_found" });
      return;
    }

    res.writeHead(200, {
      "Content-Type": contentTypes[ext] || "application/octet-stream",
    });
    res.end(content);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
    });

    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error("Invalid JSON body"));
      }
    });

    req.on("error", reject);
  });
}

function filterExperiences(searchParams) {
  const destination = searchParams.get("destination");
  const category = searchParams.get("category");

  return experiences.filter((experience) => {
    if (destination && experience.destinationId !== destination && !experience.id.includes(destination)) {
      const matchingDestination = destinations.find((item) => item.slug === destination);
      if (!matchingDestination || matchingDestination.id !== experience.destinationId) {
        return false;
      }
    }

    if (category && experience.category !== category) {
      return false;
    }

    return true;
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end();
    return;
  }

  if (req.method === "GET" && parsedUrl.pathname === "/api/health") {
    sendJson(res, 200, { ok: true, app: "greatexcapes-travel-mvp" });
    return;
  }

  if (req.method === "GET" && parsedUrl.pathname === "/api/destinations") {
    sendJson(res, 200, { data: destinations });
    return;
  }

  if (req.method === "GET" && parsedUrl.pathname === "/api/experiences") {
    sendJson(res, 200, { data: filterExperiences(parsedUrl.searchParams) });
    return;
  }

  if (req.method === "POST" && parsedUrl.pathname === "/api/itineraries/plan") {
    try {
      const body = await readBody(req);
      const itinerary = createItinerary(body);
      sendJson(res, 200, { data: itinerary });
    } catch (error) {
      sendJson(res, 400, {
        error: "planning_failed",
        message: error.message,
      });
    }
    return;
  }

  const requestedPath = parsedUrl.pathname === "/" ? "/index.html" : parsedUrl.pathname;
  const normalizedPath = path.normalize(requestedPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(frontendDir, normalizedPath);

  if (filePath.startsWith(frontendDir)) {
    sendFile(res, filePath);
    return;
  }

  sendJson(res, 404, { error: "not_found" });
});

server.listen(port, () => {
  console.log(`GreateXcapes MVP running at http://localhost:${port}`);
});

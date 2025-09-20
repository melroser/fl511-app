import express, { Request, Response } from "express";
import axios, { AxiosInstance } from "axios";
import { wrapper } from "axios-cookiejar-support";
import { CookieJar } from "tough-cookie";
import * as cheerio from "cheerio";

const app = express();
app.use(express.json());

function createHttpClient(): AxiosInstance {
  const jar = new CookieJar();
  const client = wrapper(
    axios.create({
      baseURL: "https://fl511.com",
      withCredentials: true,
      timeout: 20000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 13_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
      // axios-cookiejar-support augments axios config with `jar`
      jar,
      validateStatus: (s) => s >= 200 && s < 400,
    })
  );
  return client;
}

async function getVerificationToken(client: AxiosInstance): Promise<string> {
  const res = await client.get("/", {
    headers: {
      "Upgrade-Insecure-Requests": "1",
    },
    responseType: "text",
  });

  const $ = cheerio.load(res.data);
  const token = $('input[name="__RequestVerificationToken"]').attr("value");
  if (!token) {
    throw new Error("Could not extract verification token");
  }
  return token;
}

async function getRoute(
  from: string,
  to: string,
  fromLat: string,
  fromLon: string,
  toLat: string,
  toLon: string
) {
  const client = createHttpClient();
  const token = await getVerificationToken(client);

  const body = new URLSearchParams({
    "Waypoints[0][name]": from,
    "Waypoints[0][point][latitude]": fromLat,
    "Waypoints[0][point][longitude]": fromLon,
    "Waypoints[0][isGoogle]": "true",
    "Waypoints[0][letter]": "A",

    "Waypoints[1][name]": to,
    "Waypoints[1][point][latitude]": toLat,
    "Waypoints[1][point][longitude]": toLon,
    "Waypoints[1][isGoogle]": "true",
    "Waypoints[1][letter]": "B",

    "Options[AvoidTolls]": "false",
  });

  const res = await client.post("/api/route/getroutes", body.toString(), {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "X-Requested-With": "XMLHttpRequest",
      "__RequestVerificationToken": token,
      Origin: "https://fl511.com",
      Referer: "https://fl511.com/",
      Accept: "application/json, text/javascript, */*; q=0.01",
    },
  });

  if (res.status >= 300 && res.status < 400) {
    throw new Error(`Unexpected redirect (${res.status}) — headers or token might be wrong.`);
  }

  return res.data;
}

// Fetch closures from FL511
async function getClosures() {
  const client = createHttpClient();
  const token = await getVerificationToken(client);
  const res = await client.get("/map/mapIcons/Closures", {
    headers: {
      "X-Requested-With": "XMLHttpRequest",
      "__RequestVerificationToken": token,
      Referer: "https://fl511.com/",
      Accept: "application/json, text/javascript, */*; q=0.01",
    },
  });
  return res.data;
}

// Fetch incidents from FL511
async function getIncidents() {
  const client = createHttpClient();
  const token = await getVerificationToken(client);
  const res = await client.get("/map/mapIcons/Incidents", {
    headers: {
      "X-Requested-With": "XMLHttpRequest",
      "__RequestVerificationToken": token,
      Referer: "https://fl511.com/",
      Accept: "application/json, text/javascript, */*; q=0.01",
    },
  });
  return res.data;
}

// Fetch construction from FL511
async function getConstruction() {
  const client = createHttpClient();
  const token = await getVerificationToken(client);
  const res = await client.get("/map/mapIcons/Construction", {
    headers: {
      "X-Requested-With": "XMLHttpRequest",
      "__RequestVerificationToken": token,
      Referer: "https://fl511.com/",
      Accept: "application/json, text/javascript, */*; q=0.01",
    },
  });
  return res.data;
}

// Fetch weather events from FL511
async function getWeatherEvents() {
  const client = createHttpClient();
  const token = await getVerificationToken(client);
  const res = await client.get("/map/mapIcons/WeatherEvents", {
    headers: {
      "X-Requested-With": "XMLHttpRequest",
      "__RequestVerificationToken": token,
      Referer: "https://fl511.com/",
      Accept: "application/json, text/javascript, */*; q=0.01",
    },
  });
  return res.data;
}

app.post("/route", async (req: Request, res: Response) => {
  try {
    const { from, to, fromLat, fromLon, toLat, toLon } = req.body as {
      from: string;
      to: string;
      fromLat?: string;
      fromLon?: string;
      toLat?: string;
      toLon?: string;
    };

    if (!from || !to) {
      return res.status(400).json({ error: "from and to addresses required" });
    }
    if (!fromLat || !fromLon || !toLat || !toLon) {
      return res.status(400).json({
        error:
          "fromLat/fromLon/toLat/toLon are required (geocode your addresses first)",
      });
    }

    const routeData = await getRoute(from, to, fromLat, fromLon, toLat, toLon);
    return res.json(routeData);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: err?.message || "Failed to get route" });
  }
});

// New endpoint to expose closures
app.get("/closures", async (_req: Request, res: Response) => {
  try {
    const closures = await getClosures();
    return res.json(closures);
  } catch (err: any) {
    console.error(err);
    return res
      .status(500)
      .json({ error: err?.message || "Failed to fetch closures" });
  }
});

// New endpoint to expose incidents
app.get("/incidents", async (_req: Request, res: Response) => {
  try {
    const data = await getIncidents();
    return res.json(data);
  } catch (err: any) {
    console.error(err);
    return res
      .status(500)
      .json({ error: err?.message || "Failed to fetch incidents" });
  }
});

// New endpoint to expose construction
app.get("/construction", async (_req: Request, res: Response) => {
  try {
    const data = await getConstruction();
    return res.json(data);
  } catch (err: any) {
    console.error(err);
    return res
      .status(500)
      .json({ error: err?.message || "Failed to fetch construction" });
  }
});

// New endpoint to expose weather events
app.get("/weather-events", async (_req: Request, res: Response) => {
  try {
    const data = await getWeatherEvents();
    return res.json(data);
  } catch (err: any) {
    console.error(err);
    return res
      .status(500)
      .json({ error: err?.message || "Failed to fetch weather events" });
  }
});

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

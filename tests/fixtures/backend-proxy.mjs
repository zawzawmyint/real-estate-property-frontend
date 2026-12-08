// Playwright-only fixture. The upstream and listener stay on loopback; only the port varies.
import { createHash, randomUUID } from "node:crypto";
import { createServer, request } from "node:http";

const backendPort = Number(process.env.E2E_BACKEND_PORT ?? 4311);
if (!Number.isInteger(backendPort) || backendPort < 1 || backendPort > 65535)
  throw new Error("E2E_BACKEND_PORT must be a valid loopback port");
const upstream = `http://127.0.0.1:${backendPort}`;
const rules = new Map();
const publicAgencyPaths = new Set([
  "/api/v1/public/client-portal",
  "/api/v1/public/agency",
  "/api/v1/public/agents",
  "/api/v1/public/agents/amira-hassan",
  "/api/v1/public/agents/daniel-brooks",
  "/api/v1/public/agents/leila-mansour",
]);
const reportPath = "/api/v1/staff/reports/agent-performance";

function json(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

function matches(rule, incoming, url, body) {
  if (incoming.method !== rule.method || url.pathname !== rule.path)
    return false;
  if (
    url.pathname === "/api/v1/properties" &&
    (rule.empty || rule.featuredCount !== undefined) &&
    [...url.searchParams].length !== 3
  )
    return false;
  if (
    (rule.empty || rule.agentCount !== undefined) &&
    url.pathname === "/api/v1/public/agents" &&
    url.searchParams.size
  )
    return false;
  if (
    rule.sessionDigest &&
    !incoming.headers.cookie?.split(";").some((cookie) => {
      const [name, ...value] = cookie.trim().split("=");
      return (
        name ===
          (rule.path === "/api/v1/client/saved-properties/state"
            ? "agency.client.session"
            : "agency.session") &&
        createHash("sha256")
          .update(decodeURIComponent(value.join("=")))
          .digest("hex") === rule.sessionDigest
      );
    })
  )
    return false;
  if (
    rule.query &&
    Object.entries(rule.query).some(
      ([key, value]) => url.searchParams.get(key) !== value,
    )
  )
    return false;
  if (rule.title) {
    try {
      if (JSON.parse(body.toString()).title !== rule.title) return false;
    } catch {
      return false;
    }
  }

  if (rule.name) {
    try {
      if (JSON.parse(body.toString()).name !== rule.name) return false;
    } catch {
      return false;
    }
  }

  return true;
}

const server = createServer(async (incoming, response) => {
  try {
    const url = new URL(incoming.url, "http://127.0.0.1:4312");
    const chunks = [];
    let size = 0;

    for await (const chunk of incoming) {
      size += chunk.length;

      if (size > 7 * 1024 * 1024) {
        json(response, 413, { error: "Test fixture body limit exceeded" });
        return;
      }

      chunks.push(chunk);
    }

    const body = Buffer.concat(chunks);

    if (url.pathname === "/_e2e/health") {
      json(response, 200, { ready: true });
      return;
    }
    if (url.pathname === "/_e2e/rules" && incoming.method === "POST") {
      const rule = JSON.parse(body.toString());
      const publicAgencyRead =
        rule.method === "GET" && publicAgencyPaths.has(rule.path);
      const auditRead =
        rule.method === "GET" &&
        rule.path === "/api/v1/staff/audit-log" &&
        typeof rule.sessionDigest === "string" &&
        /^[a-f0-9]{64}$/.test(rule.sessionDigest);
      const reportRead =
        rule.method === "GET" &&
        rule.path === reportPath &&
        typeof rule.sessionDigest === "string" &&
        /^[a-f0-9]{64}$/.test(rule.sessionDigest);
      const commissionRequest =
        /^\/api\/v1\/staff\/deals(?:\/by-lead\/[\da-f-]+|\/[\da-f-]+(?:\/(?:receipts|payouts|void|replacement|entries\/[\da-f-]+\/void))?)?$/.test(
          rule.path,
        ) &&
        typeof rule.sessionDigest === "string" &&
        /^[a-f0-9]{64}$/.test(rule.sessionDigest);
      const portalRead =
        rule.method === "GET" &&
        (rule.path === "/api/v1/client/saved-properties/state" ||
          /^\/api\/v1\/staff\/leads\/[\da-f-]+\/client-portal$/i.test(
            rule.path,
          )) &&
        typeof rule.sessionDigest === "string" &&
        /^[a-f0-9]{64}$/.test(rule.sessionDigest);

      if (
        !["GET", "POST", "PATCH", "DELETE"].includes(rule.method) ||
        !(
          /^\/api\/v1\/staff\/properties(?:\/[\w-]+(?:\/photos)?)?$/.test(
            rule.path,
          ) ||
          (rule.method === "GET" && rule.path === "/api/v1/properties") ||
          publicAgencyRead ||
          reportRead ||
          commissionRequest ||
          auditRead ||
          portalRead ||
          (rule.method === "GET" &&
            rule.path === "/api/v1/staff/dashboard" &&
            typeof rule.sessionDigest === "string" &&
            /^[a-f0-9]{64}$/.test(rule.sessionDigest)) ||
          (rule.method === "GET" &&
            rule.path === "/api/v1/auth/get-session" &&
            typeof rule.sessionDigest === "string" &&
            /^[a-f0-9]{64}$/.test(rule.sessionDigest)) ||
          /^\/api\/v1\/staff\/leads(?:\/[\w-]+(?:\/(?:notes|stage|assignment|activity|temperature))?)?$/.test(
            rule.path,
          ) ||
          /^\/api\/v1\/staff\/viewings(?:\/[\w-]+(?:\/status)?)?$/.test(
            rule.path,
          ) ||
          /^\/api\/v1\/staff\/tasks(?:\/[\w-]+(?:\/status)?)?$/.test(
            rule.path,
          ) ||
          /^\/api\/v1\/public\/properties\/[\w-]+\/inquiries$/.test(rule.path)
        ) ||
        (!(typeof rule.title === "string" && rule.title.length > 8) &&
          !(
            typeof rule.sessionDigest === "string" &&
            /^[a-f0-9]{64}$/.test(rule.sessionDigest)
          ) &&
          !(typeof rule.name === "string" && rule.name.length > 8) &&
          !(typeof rule.query?.q === "string" && rule.query.q.length > 8) &&
          !publicAgencyRead &&
          !(
            typeof rule.query?.location === "string" &&
            rule.query.location.length > 8
          ) &&
          !(
            rule.path === "/api/v1/properties" &&
            rule.query?.featured === "true"
          )) ||
        (rule.status !== undefined &&
          rule.status !== 503 &&
          !(reportRead && rule.status === 422) &&
          !(
            [404, 429].includes(rule.status) &&
            rule.method === "POST" &&
            /^\/api\/v1\/public\/properties\/[\w-]+\/inquiries$/.test(rule.path)
          )) ||
        (rule.empty !== undefined &&
          (rule.empty !== true ||
            rule.method !== "GET" ||
            !(
              (rule.path === "/api/v1/public/agents" &&
                rule.query === undefined) ||
              (rule.path === "/api/v1/properties" &&
                rule.query?.featured === "true" &&
                rule.query?.pageSize === "3" &&
                rule.query?.sort === "newest" &&
                Object.keys(rule.query).length === 3)
            ) ||
            rule.status !== undefined)) ||
        (rule.featuredCount !== undefined &&
          (!Number.isInteger(rule.featuredCount) ||
            rule.featuredCount < 0 ||
            rule.featuredCount > 3 ||
            rule.method !== "GET" ||
            rule.path !== "/api/v1/properties" ||
            rule.query?.featured !== "true" ||
            rule.query?.pageSize !== "3" ||
            rule.query?.sort !== "newest" ||
            Object.keys(rule.query).length !== 3 ||
            rule.empty !== undefined ||
            rule.status !== undefined)) ||
        (rule.agentCount !== undefined &&
          (!Number.isInteger(rule.agentCount) ||
            rule.agentCount < 0 ||
            rule.agentCount > 24 ||
            rule.method !== "GET" ||
            rule.path !== "/api/v1/public/agents" ||
            rule.empty !== undefined ||
            rule.status !== undefined ||
            rule.query !== undefined)) ||
        (rule.query !== undefined &&
          (typeof rule.query !== "object" ||
            rule.query === null ||
            !Object.values(rule.query).every(
              (value) => typeof value === "string",
            ))) ||
        (rule.loseResponse !== undefined &&
          (rule.loseResponse !== true ||
            !commissionRequest ||
            !["POST", "PATCH"].includes(rule.method) ||
            rule.status !== undefined))
      ) {
        json(response, 400, {
          error:
            "An exact property request and unique title or search are required",
        });
        return;
      }

      const id = randomUUID();
      let release;
      const held = new Promise((resolve) => {
        release = resolve;
      });
      const timer = setTimeout(() => {
        release();
        rules.delete(id);
      }, 60_000);

      timer.unref();
      rules.set(id, { ...rule, hits: 0, held, release, timer });
      json(response, 201, { id });
      return;
    }
    if (url.pathname.startsWith("/_e2e/rules/")) {
      const [, , , id, operation] = url.pathname.split("/");
      const rule = rules.get(id);

      if (!rule) {
        json(response, 404, { error: "Unknown test rule" });
      } else if (incoming.method === "GET") {
        json(response, 200, { hits: rule.hits });
      } else if (incoming.method === "POST" && operation === "release") {
        rule.release();
        json(response, 200, { hits: rule.hits });
      } else if (incoming.method === "DELETE") {
        rule.release();
        clearTimeout(rule.timer);
        rules.delete(id);
        json(response, 200, { hits: rule.hits });
      } else {
        json(response, 405, { error: "Unsupported fixture operation" });
      }

      return;
    }
    if (url.pathname.startsWith("/_e2e")) {
      json(response, 404, { error: "Unknown fixture endpoint" });
      return;
    }

    let featuredCount;
    let agentCount;
    let loseResponse = false;
    for (const rule of rules.values()) {
      if (!matches(rule, incoming, url, body)) continue;

      rule.hits++;
      await rule.held;

      if (rule.empty) {
        json(
          response,
          200,
          url.pathname === "/api/v1/public/agents"
            ? { items: [], total: 0 }
            : { items: [], total: 0, page: 1, pageSize: 3 },
        );
        return;
      }

      if (rule.status) {
        json(response, rule.status, {
          error: {
            code: rule.status === 422 ? "REPORT_TOO_LARGE" : "UNAVAILABLE",
            message: "Fixture service unavailable",
            requestId: "e2e-proxy",
          },
        });
        return;
      }

      featuredCount = rule.featuredCount;
      agentCount = rule.agentCount;
      loseResponse = rule.loseResponse === true;
      break;
    }

    const forwarded = request(
      new URL(`${url.pathname}${url.search}`, upstream),
      {
        method: incoming.method,
        headers: { ...incoming.headers, host: `127.0.0.1:${backendPort}` },
      },
      (result) => {
        if (
          loseResponse &&
          result.statusCode >= 200 &&
          result.statusCode < 300
        ) {
          // Consume the committed write's receipt, then simulate a lost upstream result.
          result.resume();
          result.on("end", () => {
            json(response, 503, {
              error: {
                code: "UNCONFIRMED",
                message: "Fixture response lost after commit",
                requestId: "e2e-commission-response-loss",
              },
            });
          });
          return;
        }
        if (
          (featuredCount !== undefined || agentCount !== undefined) &&
          result.statusCode === 200
        ) {
          const chunks = [];
          result.on("data", (chunk) => chunks.push(chunk));
          result.on("end", () => {
            try {
              const collection = JSON.parse(Buffer.concat(chunks).toString());
              if (agentCount !== undefined) {
                if (
                  !Array.isArray(collection.items) ||
                  (agentCount > 0 && !collection.items.length)
                )
                  throw new Error("Insufficient seeded public agents");
                const items = Array.from(
                  { length: agentCount },
                  (_, index) => ({
                    ...collection.items[index % collection.items.length],
                    slug: `layout-agent-${index + 1}`,
                    name: `Advisor ${index + 1} ${"N".repeat(105)}`,
                    title: "ResidentialPropertyAdvisor".repeat(5).slice(0, 120),
                    specialties: Array.from(
                      { length: 8 },
                      (_, item) => `Focus ${item + 1} ${"S".repeat(72)}`,
                    ),
                    languages: Array.from(
                      { length: 8 },
                      (_, item) => `Language ${item + 1} ${"L".repeat(69)}`,
                    ),
                    portrait:
                      index === 0
                        ? null
                        : collection.items[index % collection.items.length]
                            .portrait,
                  }),
                );
                json(response, 200, { items, total: items.length });
                return;
              }
              if (
                !Array.isArray(collection.items) ||
                collection.items.length < featuredCount
              )
                throw new Error("Insufficient seeded featured homes");
              const items = collection.items.slice(0, featuredCount);
              json(response, 200, {
                ...collection,
                items,
                total: items.length,
              });
            } catch {
              json(response, 502, {
                error: "Invalid featured fixture response",
              });
            }
          });
          return;
        }
        response.writeHead(result.statusCode ?? 502, result.headers);
        result.pipe(response);
      },
    );

    forwarded.on("error", () => {
      if (!response.headersSent)
        json(response, 502, { error: "Fixture upstream unavailable" });
      else response.destroy();
    });
    response.on("close", () => {
      if (!response.writableFinished) forwarded.destroy();
    });
    forwarded.end(body);
  } catch {
    if (!response.headersSent)
      json(response, 500, { error: "Invalid fixture request" });
    else response.destroy();
  }
});

server.listen(4312, "127.0.0.1", () => {
  console.log("Playwright backend proxy listening on 127.0.0.1:4312");
});

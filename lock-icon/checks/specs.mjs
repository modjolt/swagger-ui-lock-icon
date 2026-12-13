import { randomBytes } from "node:crypto";

// The fixed test API used by lock.mjs, as OpenAPI 3.0 and as Swagger 2.0 (made-up demo data).
// Two security schemes: an API key (header) and HTTP basic. Operations:
//   GET    /pets/{petId}   api_key                      (secured, one scheme)
//   POST   /pets           basic_auth                   (secured, the other scheme)
//   DELETE /pets/{petId}   api_key AND basic_auth       (needs both)
//   GET    /health         no security                  (must stay exactly as stock)
//   GET    /pets           no security, query params    (must stay exactly as stock)
const pet3 = { $ref: "#/components/schemas/Pet" };
const pet2 = { $ref: "#/definitions/Pet" };
const Pet = {
  type: "object",
  required: ["name"],
  properties: {
    id: { type: "integer", format: "int64", example: 10 },
    name: { type: "string", example: "Rex" },
    status: { type: "string", enum: ["available", "pending", "sold"] },
  },
};
const Health = { type: "object", properties: { ok: { type: "boolean" }, uptime: { type: "integer" } } };

export const oas3 = {
  openapi: "3.0.3",
  info: { title: "Padlock test API", version: "1.0.0", description: "Demo API for the padlock checks." },
  servers: [{ url: "http://127.0.0.1:9/api" }],
  tags: [{ name: "pet" }, { name: "store" }],
  paths: {
    "/pets": {
      get: {
        tags: ["pet"], summary: "List pets", operationId: "listPets",
        parameters: [
          { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          { name: "status", in: "query", schema: { type: "string", enum: ["available", "pending", "sold"] } },
        ],
        responses: { 200: { description: "OK", content: { "application/json": { schema: { type: "array", items: pet3 } } } } },
      },
      post: {
        tags: ["pet"], summary: "Add a pet", operationId: "addPet",
        requestBody: { required: true, content: { "application/json": { schema: pet3 } } },
        responses: { 201: { description: "Created", content: { "application/json": { schema: pet3 } } } },
        security: [{ basic_auth: [] }],
      },
    },
    "/pets/{petId}": {
      parameters: [{ name: "petId", in: "path", required: true, schema: { type: "integer" } }],
      get: {
        tags: ["pet"], summary: "Find a pet", operationId: "getPet",
        responses: { 200: { description: "OK", content: { "application/json": { schema: pet3 } } } },
        security: [{ api_key: [] }],
      },
      delete: {
        tags: ["pet"], summary: "Delete a pet", operationId: "deletePet",
        responses: { 204: { description: "Deleted" } },
        security: [{ api_key: [], basic_auth: [] }],
      },
    },
    "/health": {
      get: {
        tags: ["store"], summary: "Service health", operationId: "health",
        parameters: [{ name: "verbose", in: "query", schema: { type: "boolean" } }],
        responses: { 200: { description: "OK", content: { "application/json": { schema: { $ref: "#/components/schemas/Health" } } } } },
      },
    },
  },
  components: {
    schemas: { Pet, Health },
    securitySchemes: {
      api_key: { type: "apiKey", name: "X-API-Key", in: "header" },
      basic_auth: { type: "http", scheme: "basic" },
    },
  },
};

export const swagger2 = {
  swagger: "2.0",
  info: { title: "Padlock test API", version: "1.0.0", description: "Demo API for the padlock checks." },
  host: "127.0.0.1:9",
  basePath: "/api",
  schemes: ["http"],
  tags: [{ name: "pet" }, { name: "store" }],
  paths: {
    "/pets": {
      get: {
        tags: ["pet"], summary: "List pets", operationId: "listPets", produces: ["application/json"],
        parameters: [
          { name: "limit", in: "query", type: "integer", default: 20 },
          { name: "status", in: "query", type: "string", enum: ["available", "pending", "sold"] },
        ],
        responses: { 200: { description: "OK", schema: { type: "array", items: pet2 } } },
      },
      post: {
        tags: ["pet"], summary: "Add a pet", operationId: "addPet", consumes: ["application/json"], produces: ["application/json"],
        parameters: [{ name: "body", in: "body", required: true, schema: pet2 }],
        responses: { 201: { description: "Created", schema: pet2 } },
        security: [{ basic_auth: [] }],
      },
    },
    "/pets/{petId}": {
      parameters: [{ name: "petId", in: "path", required: true, type: "integer" }],
      get: {
        tags: ["pet"], summary: "Find a pet", operationId: "getPet", produces: ["application/json"],
        responses: { 200: { description: "OK", schema: pet2 } },
        security: [{ api_key: [] }],
      },
      delete: {
        tags: ["pet"], summary: "Delete a pet", operationId: "deletePet",
        responses: { 204: { description: "Deleted" } },
        security: [{ api_key: [], basic_auth: [] }],
      },
    },
    "/health": {
      get: {
        tags: ["store"], summary: "Service health", operationId: "health", produces: ["application/json"],
        parameters: [{ name: "verbose", in: "query", type: "boolean" }],
        responses: { 200: { description: "OK", schema: { $ref: "#/definitions/Health" } } },
      },
    },
  },
  definitions: { Pet, Health },
  securityDefinitions: {
    api_key: { type: "apiKey", name: "X-API-Key", in: "header" },
    basic_auth: { type: "basic" },
  },
};

// Operations with a padlock and the schemes each one needs (all of them together).
export const secured = {
  "GET /pets/{petId}": ["api_key"],
  "POST /pets": ["basic_auth"],
  "DELETE /pets/{petId}": ["api_key", "basic_auth"],
};
// Operations without security: no padlock, DOM-identical to stock.
export const unsecured = ["GET /health", "GET /pets"];
// Throwaway values typed into the Authorize dialog, made fresh on every run (nothing is ever sent:
// the test API is never called). Swagger UI shows them as ****** once authorized.
const fresh = () => randomBytes(6).toString("hex");
export const demo = { apiKey: `demo-${fresh()}`, user: "demo", password: fresh() };

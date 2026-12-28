#!/usr/bin/env node
/**
 * MCP Server for UBIG Supabase
 * Communicates over stdio using JSON-RPC 2.0.
 */
const https = require("https");
const readline = require("readline");
const path = require("path");
const fs = require("fs");

// Load .env if present
try {
  const envPath = path.resolve(__dirname, "..", ".env");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf8").split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx !== -1) {
        const k = trimmed.substring(0, eqIdx).trim();
        const v = trimmed.substring(eqIdx + 1).trim();
        if (!process.env[k]) process.env[k] = v;
      }
    }
  }
} catch (e) {}

const STUDIO_HOST = process.env.STUDIO_HOST || "db.jurnalmengajar.com";
const STUDIO_AUTH_USER = process.env.STUDIO_AUTH_USER;
const STUDIO_AUTH_PASS = process.env.STUDIO_AUTH_PASS;
if (!STUDIO_AUTH_USER || !STUDIO_AUTH_PASS) {
  throw new Error("Set STUDIO_AUTH_USER dan STUDIO_AUTH_PASS di environment.");
}
const STUDIO_AUTH = Buffer.from(`${STUDIO_AUTH_USER}:${STUDIO_AUTH_PASS}`).toString("base64");
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SERVICE_ROLE_KEY) {
  throw new Error("Set SUPABASE_SERVICE_ROLE_KEY di environment.");
}

function executeSql(query) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ query });
    const req = https.request(
      {
        hostname: STUDIO_HOST,
        path: "/api/platform/pg-meta/default/query",
        method: "POST",
        headers: {
          Authorization: "Basic " + STUDIO_AUTH,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(postData)
        }
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(body));
            } catch (e) {
              resolve(body);
            }
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${body}`));
          }
        });
      }
    );

    req.on("error", (err) => reject(err));
    req.write(postData);
    req.end();
  });
}

const TOOLS = [
  {
    name: "execute_sql",
    description: "Run any SQL query against UBIG Supabase PostgreSQL database (SELECT, INSERT, UPDATE, etc.)",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The SQL statement to execute"
        }
      },
      required: ["query"]
    }
  },
  {
    name: "list_tables",
    description: "List all database tables in public schema of UBIG Supabase database",
    inputSchema: {
      type: "object",
      properties: {
        schema: {
          type: "string",
          description: "Schema name (defaults to public)"
        }
      }
    }
  },
  {
    name: "describe_table",
    description: "Get columns, types, and constraints for a specific table in UBIG Supabase",
    inputSchema: {
      type: "object",
      properties: {
        table_name: {
          type: "string",
          description: "Name of table to inspect"
        }
      },
      required: ["table_name"]
    }
  }
];

function sendResponse(id, result, error) {
  const resp = { jsonrpc: "2.0", id };
  if (error) {
    resp.error = error;
  } else {
    resp.result = result;
  }
  process.stdout.write(JSON.stringify(resp) + "\n");
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

rl.on("line", async (line) => {
  const text = line.trim();
  if (!text) return;

  let msg;
  try {
    msg = JSON.parse(text);
  } catch (e) {
    return;
  }

  const { id, method, params } = msg;

  if (method === "initialize") {
    sendResponse(id, {
      protocolVersion: "2024-11-05",
      capabilities: {
        tools: {}
      },
      serverInfo: {
        name: "ubig-supabase",
        version: "1.0.0"
      }
    });
    return;
  }

  if (method === "notifications/initialized") {
    return;
  }

  if (method === "ping") {
    sendResponse(id, {});
    return;
  }

  if (method === "tools/list") {
    sendResponse(id, { tools: TOOLS });
    return;
  }

  if (method === "tools/call") {
    const { name, arguments: args } = params || {};
    try {
      if (name === "execute_sql") {
        const result = await executeSql(args.query);
        sendResponse(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2)
            }
          ]
        });
      } else if (name === "list_tables") {
        const schema = args?.schema || "public";
        const sql = `SELECT table_name FROM information_schema.tables WHERE table_schema = '${schema}' ORDER BY table_name;`;
        const result = await executeSql(sql);
        sendResponse(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2)
            }
          ]
        });
      } else if (name === "describe_table") {
        const tableName = args.table_name;
        const sql = `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name = '${tableName}' ORDER BY ordinal_position;`;
        const result = await executeSql(sql);
        sendResponse(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2)
            }
          ]
        });
      } else {
        sendResponse(id, null, {
          code: -32601,
          message: `Tool not found: ${name}`
        });
      }
    } catch (err) {
      sendResponse(id, {
        isError: true,
        content: [
          {
            type: "text",
            text: `Database Error: ${err.message}`
          }
        ]
      });
    }
    return;
  }

  if (id !== undefined) {
    sendResponse(id, null, {
      code: -32601,
      message: `Method not found: ${method}`
    });
  }
});


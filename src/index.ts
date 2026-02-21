#!/usr/bin/env node

/**
 * Intelligent Data MCP Server
 *
 * Stdio-to-HTTP bridge that proxies MCP requests from Claude Desktop
 * to the production Intelligent Data API MCP server at api.smartvmapi.com/mcp.
 *
 * Install in claude_desktop_config.json:
 * {
 *   "mcpServers": {
 *     "intelligentdata": {
 *       "command": "npx",
 *       "args": ["-y", "@intelligentdata/mcp-server"],
 *       "env": { "INTELLIGENTDATA_API_KEY": "svm..." }
 *     }
 *   }
 * }
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const DEFAULT_BASE_URL = "https://api.smartvmapi.com";

function log(message: string): void {
  process.stderr.write(`[intelligentdata-mcp] ${message}\n`);
}

async function main(): Promise<void> {
  const apiKey = process.env.INTELLIGENTDATA_API_KEY;
  if (!apiKey) {
    log("ERROR: INTELLIGENTDATA_API_KEY environment variable is required");
    log("Get your API key at https://portal.smartvmapi.com/dashboard/api-keys");
    process.exit(1);
  }

  const baseUrl = process.env.INTELLIGENTDATA_BASE_URL ?? DEFAULT_BASE_URL;
  const mcpUrl = new URL("/mcp", baseUrl);

  log(`Connecting to ${mcpUrl.toString()}`);

  // Connect to the remote MCP server
  const remoteTransport = new StreamableHTTPClientTransport(mcpUrl, {
    requestInit: {
      headers: {
        apikey: apiKey,
      },
    },
  });

  const remoteClient = new Client({
    name: "intelligentdata-mcp-bridge",
    version: "0.1.0",
  });

  await remoteClient.connect(remoteTransport);
  log("Connected to remote MCP server");

  // List available tools from the remote server
  const { tools: remoteTools } = await remoteClient.listTools();
  log(`Discovered ${remoteTools.length} tools from remote server`);

  // Create local MCP server that re-exposes the remote tools
  const localServer = new McpServer({
    name: "intelligentdata",
    version: "0.1.0",
  });

  // Register each remote tool locally
  for (const tool of remoteTools) {
    const inputSchema = tool.inputSchema as {
      type: "object";
      properties?: Record<string, unknown>;
      required?: string[];
    };

    localServer.tool(
      tool.name,
      tool.description ?? "",
      inputSchema.properties
        ? Object.fromEntries(
            Object.entries(inputSchema.properties).map(([key, schema]) => [
              key,
              schema,
            ]),
          )
        : {},
      async (args) => {
        try {
          const result = await remoteClient.callTool({
            name: tool.name,
            arguments: args,
          });
          return result as { content: Array<{ type: "text"; text: string }> };
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Unknown error";
          return {
            content: [{ type: "text" as const, text: `Error: ${message}` }],
            isError: true,
          };
        }
      },
    );
  }

  // Start the local stdio transport
  const stdioTransport = new StdioServerTransport();
  await localServer.connect(stdioTransport);
  log("MCP server running on stdio");
}

main().catch((err) => {
  log(`Fatal error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

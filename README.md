# @intelligentdata/mcp-server

MCP (Model Context Protocol) server for the [Intelligent Data API](https://portal.smartvmapi.com) by apexanalytix. Provides Claude Desktop with access to 12 validation and enrichment tools via stdio.

## Quick Start

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "intelligentdata": {
      "command": "npx",
      "args": ["-y", "@intelligentdata/mcp-server"],
      "env": {
        "INTELLIGENTDATA_API_KEY": "svm..."
      }
    }
  }
}
```

Then restart Claude Desktop. The tools will appear automatically.

## How It Works

This package is a lightweight stdio-to-HTTP bridge. It connects to the production MCP server at `https://api.smartvmapi.com/mcp`, discovers available tools, and re-exposes them locally via stdio for Claude Desktop.

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `INTELLIGENTDATA_API_KEY` | Yes | — | Your API key (starts with `svm`) |
| `INTELLIGENTDATA_BASE_URL` | No | `https://api.smartvmapi.com` | Override the API base URL |

## Available Tools

The server exposes all tools from the Intelligent Data API, including:

- **validate_address** — Validate and standardize postal addresses worldwide
- **validate_tax_id** — Validate tax identification numbers (100+ countries)
- **validate_bank_account** — Verify bank account details (IBAN, routing numbers)
- **lookup_business** — Look up official business registration data
- **check_sanctions** — Screen entities against global sanctions lists (OFAC, EU, UN)
- **check_directors** — Check for disqualified directors

## Getting an API Key

1. Sign up at [portal.smartvmapi.com](https://portal.smartvmapi.com/auth/register)
2. Navigate to Dashboard > API Keys
3. Copy your API key

## Development

```bash
npm install
npm run build
```

## License

MIT

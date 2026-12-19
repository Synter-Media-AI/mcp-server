# Connect Synter in Codex

**For live data without an API key**, add the hosted server to an agent that supports remote MCP and OAuth. In Codex, run this once.

```bash
codex mcp add synter --url https://mcp.synterai.com
```

Follow the browser sign-in prompt. If it doesn't open, run `codex mcp login synter`. In other clients, add `https://mcp.synterai.com` as a Streamable HTTP server and sign in.

Try asking “Connect Google Ads and show my spend for the last seven complete days.” Select the account you want to report on and continue in the original conversation.

## Local stdio integrations

The local server can use a Codex conversation UUID supplied in `_meta["codex/threadId"]` on an MCP tool call. It adds the ID to the fragment of the Synter platform link. The fragment is visible to anyone you share the link with. Avoid sharing personalized links. Without that metadata, the card still works and you can return to your chat manually. Automatic return depends on the client, browser and Synter connection page.

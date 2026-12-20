# Connect Synter in Codex

**For live data without an API key**, add the hosted server to an agent that supports remote MCP and OAuth. In Codex, run this once.

```bash
codex mcp add synter --url https://mcp.synterai.com
```

Follow the browser sign-in prompt. If it doesn't open, run `codex mcp login synter`. In other clients, add `https://mcp.synterai.com` as a Streamable HTTP server and sign in.

Try asking “Connect Google Ads and show my spend for the last seven complete days.” Select the account you want to report on and continue in the original conversation.

## Local stdio integrations

The local server includes a return link to a specific Codex chat only when the launcher supplies `CODEX_THREAD_ID` and the tool call supplies the same UUID in `_meta["codex/threadId"]`. Let the client supply both values. Avoid hardcoding a conversation ID in a shared configuration. It adds the ID to the fragment of the Synter platform link. The fragment is visible to anyone you share the link with. Avoid sharing personalized links. If either value is missing or they differ, the card still works and you can return to your chat manually. Automatic return depends on the client, browser and Synter connection page.

## GitHub workspace check

With a Synter API key, the local server calls `GET /api/mcp/workspaces` before it offers GitHub authorization. A successful response includes both `current_workspace` and the `workspaces` list, even for a key restricted to one workspace. The server checks active membership and requires exactly one list entry marked `current` with the same ID. A warning about the workspace can block the connection even when the membership is active.

If a custom backend omits the list, the card shows **Check workspace**. Verify the backend returns the full response before retrying. The card never substitutes a workspace ID from the chat.

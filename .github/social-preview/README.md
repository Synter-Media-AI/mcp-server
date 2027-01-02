# Repository social preview

`social-preview.png` is the canonical 1280 x 640 image for GitHub's **Settings -> Social preview** slot. It replaces GitHub's automatic organization-avatar card when the repository is shared.

The public repository destination remains `https://synterai.com/mcp`. The card does not point to `get-started`.

## Edit and regenerate

1. Edit `index.html`.
2. Replace either brand file only with the equivalent official asset from `apps/web/public/brand/` in `Synter-Media-AI/synter-media`.
3. Render at exactly 1280 x 640:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1280,640 \
  --screenshot="$PWD/.github/social-preview/social-preview.png" \
  "file://$PWD/.github/social-preview/index.html"
```

4. Inspect the PNG, then upload it at https://github.com/Synter-Media-AI/mcp-server/settings under **Social preview**.

GitHub does not currently expose a REST or GraphQL write endpoint for this setting. Keeping the rendered PNG and its editable source here makes future replacement deterministic instead of dependent on the organization avatar.

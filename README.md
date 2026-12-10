# Nova Cut

Nova Cut is an open-source video editor project based on the OpenCut codebase. The goal is to build a polished editing experience that processes user media locally on their device, without uploading source videos to a hosted backend.

> **Project status:** This repository currently contains the early OpenCut rewrite, not a complete production-ready video editor. The editor routes in this revision are placeholders. Nova Cut branding and development setup are being prepared; core editing, media processing, and export behavior still need to be implemented and tested before public launch.

## Privacy direction

- Keep source video and audio on the user's device wherever the browser and editor architecture allow.
- Do not add server-side video uploads or cloud processing without clearly documenting it and obtaining user consent.
- Verify local media handling, project persistence, and export flows through code review and tests before claiming the editor is fully local.

## Development

This repository uses Moonrepo, Bun, Rust, and Proto to pin tool versions.

Install Proto:

**Linux, macOS, WSL**
```sh
bash <(curl -fsSL https://moonrepo.dev/install/proto.sh)
```

**Windows PowerShell**
```powershell
irm https://moonrepo.dev/install/proto.ps1 | iex
```

From the repository root:

```sh
proto use
moon run web:dev
moon run api:dev
```

The web development server runs on port 5173 and the API development server runs on port 8787. The current web app uses Vite, TanStack Start, React, and Cloudflare tooling. A static GitHub Pages deployment is not configured yet; the SSR/Cloudflare setup must be adapted and validated before Pages can host it.

## Upstream

Nova Cut is derived from [OpenCut](https://github.com/OpenCut-app/OpenCut). The upstream project is under active rewrite and its README identifies the rewrite as unfinished. This repository retains the upstream MIT license and required copyright notice in [LICENSE](LICENSE).

## License

MIT. See [LICENSE](LICENSE) for the original copyright and license terms.

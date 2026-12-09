# Vercel Deployment

## Recommended deployment shape

```text
Vercel
├── Next.js UI
├── Route Handlers / Functions
├── provider orchestration
└── database connection

External runtime
└── Judge0 (optional, self-hosted or managed)
```

## Why Vercel works

Next.js supports deployment on Vercel and other Node.js-capable providers. Vercel Functions are appropriate for short API calls such as provider requests, validation and orchestration.

Do not use Vercel Functions as the long-running process that executes arbitrary Python/C++/Java user code.

## Environment variables

Configure in Vercel project settings:

```text
DATABASE_URL
APP_BASE_URL
OPENAI_API_KEY              # optional developer default
GOOGLE_GENERATIVE_AI_API_KEY # optional developer default
XAI_API_KEY                  # optional developer default
JUDGE0_BASE_URL              # optional
JUDGE0_API_KEY               # optional
```

Vercel supports Secret values for sensitive environment configuration; changes apply to new deployments.

## Build

```bash
npm run build
```

Ensure:

- no server-only module is imported into client components
- no API key begins with `NEXT_PUBLIC_`
- browser code does not import provider SDKs that contain developer secrets
- all route handlers return serializable JSON

## WebContainer deployment

Because WebContainers depend on SharedArrayBuffer/cross-origin isolation, configure the required COOP/COEP headers in Next.js response headers.

Example:

```ts
const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
    ];
  },
};

export default nextConfig;
```

Audit third-party resources because strict COEP can block resources that do not satisfy the required policy.

## Judge0 deployment options

Option 1: managed Judge0 service.

Option 2: self-host Judge0 on a separate Docker-capable host. The main Vercel app talks to it over HTTPS.

For a free/personal MVP, choose Option 2 only if you can operate the service safely. Do not expose Judge0's management surfaces publicly without authentication/network controls.

## Domain architecture

Recommended:

```text
app.example.com        → Vercel app
runner.example.com     → separate execution service
```

The separate runner origin makes security boundaries clearer.

## Production checklist

- [ ] HTTPS
- [ ] CSP
- [ ] rate limiting
- [ ] request size limits
- [ ] API key redaction
- [ ] structured logs
- [ ] database backups
- [ ] provider timeouts
- [ ] execution timeouts
- [ ] WebContainer headers
- [ ] separate runner service
- [ ] error monitoring

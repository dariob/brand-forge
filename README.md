# Brand Forge

**AI-Powered Brand Name & Domain Hunter**

Generate hundreds of brand name candidates, check domain availability in real-time, and get AI-powered evaluations with scoring — all in one beautiful web app.

## Features

- **AI Name Generation** — Uses OpenAI to generate 50-500 brand name candidates based on your product docs
- **Smart Domain Checking** — RDAP + DNS-based availability checking (faster & more reliable than whois)
- **Domain Hacks** — Automatically discovers creative domain hacks (e.g., `bra.in`, `not.io`)
- **AI Evaluation** — Scores each available domain on memorability, pronunciation, brandability
- **Real-time Progress** — SSE streaming shows live progress during domain checks
- **Beautiful UI** — Dark mode, animated wizard, filtering, sorting, favorites, export
- **TLD Support** — `.ai`, `.com`, `.io`, `.tech`, `.it` + custom TLDs

## Tech Stack

- **Next.js 16** (App Router + Turbopack)
- **React 19**
- **Tailwind CSS v4**
- **shadcn/ui** components
- **Framer Motion** animations
- **Zustand** state management
- **OpenAI Responses API**

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Usage

1. **Paste your product context** — documentation, README, pitch text, feature descriptions
2. **Configure** — set your OpenAI API key, select TLDs, adjust candidate count
3. **Generate** — AI creates names, checks domains, evaluates the shortlist
4. **Browse results** — filter, sort, favorite, and export your top picks

## API Key

Brand Forge supports two ways to provide your OpenAI API key:

### Option 1: Server-side (Recommended, More Secure)
Set `OPENAI_API_KEY` in your `.env` file:
```bash
OPENAI_API_KEY=sk-your-key-here
```
The key stays on the server and is never exposed to the browser. The app will automatically detect it and show a green "API Key Configured" indicator.

### Option 2: Client-side (Less Secure, More Flexible)
Enter your key directly in the app UI (Step 2). It's stored in your browser's localStorage and sent to the server only when making API calls. Use this if you want different users to use their own keys.

## Domain Check Accuracy

Domain availability is checked via RDAP (Registry Data Access Protocol) and DNS queries. This is more reliable than whois but not 100% accurate. **Always verify on your registrar before purchasing.**

## Credits

**Created by Dario Barilà**

Brand Forge is an open source project (CC BY-NC 4.0) built to help founders and creators find the perfect brand name and domain for their products.

## Contributing

Contributions are welcome! Here's how you can help:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit your changes**: `git commit -m 'Add amazing feature'`
4. **Push to the branch**: `git push origin feature/amazing-feature`
5. **Open a Pull Request**

### Ideas for contributions
- Add more TLD support
- Improve domain checking accuracy
- Add trademark availability checks
- Translate the UI to other languages
- Add more export formats
- Improve the AI prompts

## License

This project is licensed under **CC BY-NC 4.0** (Creative Commons Attribution-NonCommercial). You are free to use, modify, and share for non-commercial purposes. Commercial use requires permission from the author.

See [LICENSE](./LICENSE) for full text.

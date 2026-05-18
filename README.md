<p align="center">
  <img src="./public/favicon.svg" width="80" alt="VChess Logo" />
</p>

<h1 align="center">♟ VChess</h1>

<p align="center">
  <strong>Realtime multiplayer chess with integrated peer-to-peer video calling.</strong>
</p>

<p align="center">
  <a href="#features"><img src="https://img.shields.io/badge/Multiplayer-Realtime-4a9eff?style=for-the-badge" alt="Realtime" /></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React 19" /></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" /></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/WebRTC-P2P-333333?style=for-the-badge&logo=webrtc&logoColor=white" alt="WebRTC" /></a>
  <a href="#deployment"><img src="https://img.shields.io/badge/Deployed-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" /></a>
</p>

<p align="center">
  <a href="#demo">Demo</a> •
  <a href="#features">Features</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#getting-started">Getting Started</a> •
  <a href="#deployment">Deployment</a>
</p>

---

## About

**VChess** is the frontend client for a realtime multiplayer chess platform. Players create or join rooms, play chess with full rule enforcement, and communicate face-to-face through an integrated WebRTC video/audio call — all synchronized over WebSockets.

Built with **React 19**, powered by **Vite 8**, and styled with a custom dark-themed design system. The chessboard is rendered via `react-chessboard` with game logic validated server-side through `chess.js`. Media streams are established peer-to-peer using the native **WebRTC API**, with signaling relayed through the Socket.IO backend.

---

## Demo

> <img width="1910" height="949" alt="Screenshot 2026-05-17 002247" src="https://github.com/user-attachments/assets/6925dd8b-2305-4e4c-a663-e9e6c556f8b5" />
 **[Live demo link (https://vchess-three.vercel.app/)**
>
> <!-- Replace with your deployed URL -->
> <!-- [▶ Play VChess](https://your-app.vercel.app) -->

---

## Screenshots

> 📸 **Screenshots coming soon.**
>
> <!-- Add screenshots of the lobby, game board, and video call interface -->
> <!-- ![Lobby](./docs/screenshots/lobby.png) -->
> <!-- ![Game](./docs/screenshots/game.png) -->
> <!-- ![Video Call](./docs/screenshots/videocall.png) -->

---

## Features

| Category | Details |
|---|---|
| ♟ **Realtime Multiplayer** | Two-player chess with server-authoritative move validation and FEN-based board sync |
| 🏠 **Room-Based Matchmaking** | Create or join game rooms via unique room codes |
| 📹 **WebRTC Video Calling** | Peer-to-peer video + audio on desktop with STUN-based ICE candidate discovery |
| 🎙️ **Audio-Only Mode** | Compact audio call bar on mobile — no video overhead |
| ♔ **Game State Detection** | Checkmate, check, stalemate, and draw detection with live status display |
| 🔄 **Board Orientation** | Automatic board flip based on assigned player color (white/black) |
| 📱 **Responsive Design** | Adaptive layout — split-panel on desktop, stacked on mobile |
| 🔇 **Media Controls** | Mute/unmute microphone and toggle camera on/off mid-game |
| ⏻ **Quit Game** | Graceful game exit with confirmation dialog and opponent notification |
| ⚡ **Socket.IO Integration** | Persistent WebSocket connection for room management, moves, and signaling |

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **UI Framework** | React 19 | Component-based interface |
| **Build Tool** | Vite 8 | Fast HMR and optimized production builds |
| **Chess Board** | `react-chessboard` v4 | Interactive board rendering with drag-and-drop |
| **Chess Logic** | `chess.js` v1.4 | FEN parsing, move generation, and game state evaluation |
| **Realtime** | `socket.io-client` v4 | Bidirectional WebSocket communication |
| **Video/Audio** | WebRTC (native API) | Peer-to-peer media streams |
| **Routing** | `react-router-dom` v7 | Client-side navigation |
| **Deployment** | Vercel | Edge-optimized static hosting |

---

## Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                       VCHESS CLIENT                         │
│                                                             │
│  ┌──────────┐    ┌──────────┐    ┌────────────────────────┐ │
│  │   Home   │───▶│   Game   │───▶│  VideoCall / AudioCall │ │
│  │  (Lobby) │    │  (Board) │    │  (WebRTC P2P Media)    │ │
│  └──────────┘    └──────────┘    └────────────────────────┘ │
│        │               │                    │               │
│        └───────────────┼────────────────────┘               │
│                        │                                    │
│                  ┌─────▼─────┐                              │
│                  │ socket.js │  Singleton Socket.IO client   │
│                  └─────┬─────┘                              │
└────────────────────────┼────────────────────────────────────┘
                         │ WSS
                ┌────────▼────────┐
                │  Backend Server │  Node.js + Express + Socket.IO
                │  (Render.com)   │  Server-side chess.js validation
                └─────────────────┘
```

### Data Flow

```
Player A (White)                    Server                    Player B (Black)
     │                                │                            │
     │──── createRoom ───────────────▶│                            │
     │◀─── roomCreated ──────────────│                            │
     │                                │◀──── joinRoom ────────────│
     │                                │────── roomJoined ────────▶│
     │◀─── gameStart ────────────────│────── gameStart ──────────▶│
     │                                │                            │
     │──── offer (SDP) ─────────────▶│────── offer (SDP) ────────▶│
     │                                │◀──── answer (SDP) ────────│
     │◀─── answer (SDP) ────────────│                            │
     │◀───────── ICE candidates ────▶│◀──── ICE candidates ─────▶│
     │                                │                            │
     │  ════════ P2P Media Stream (WebRTC) ═══════════════════    │
     │                                │                            │
     │──── move ─────────────────────▶│  validate + broadcast      │
     │◀─── move (fen) ───────────────│────── move (fen) ─────────▶│
     │                                │                            │
     │◀─── gameOver ─────────────────│────── gameOver ────────────▶│
```

---

## Folder Structure

```
chess-app/
├── public/
│   ├── favicon.svg            # App favicon
│   └── icons.svg              # UI icon sprites
├── src/
│   ├── assets/                # Static assets (images, SVGs)
│   │   └── hero.png
│   ├── components/
│   │   ├── Game.jsx           # Chess game board + game state UI
│   │   ├── VideoCall.jsx      # WebRTC video call (desktop)
│   │   └── AudioCall.jsx      # WebRTC audio call (mobile)
│   ├── pages/
│   │   └── Home.jsx           # Lobby — room creation & joining
│   ├── App.jsx                # Root component — view routing
│   ├── main.jsx               # React DOM entry point
│   ├── socket.js              # Socket.IO client singleton
│   └── index.css              # Global styles & design tokens
├── index.html                 # HTML shell
├── vite.config.js             # Vite configuration
├── eslint.config.js           # ESLint configuration
├── package.json
└── .gitignore
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18.x
- **npm** ≥ 9.x
- A running instance of the [VChess Backend](https://github.com/your-username/vchess-backend) (or use the deployed Render URL)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/vchess.git
cd vchess/chess-app

# Install dependencies
npm install
```

### Environment Variables

The backend URL is configured in `src/socket.js`. Toggle between local development and production:

```js
// src/socket.js

// Production (Render deployment)
export const socket = io("https://vchess-backend-2-0.onrender.com/");

// Local development
// export const socket = io("http://localhost:8080/");
```

> 💡 **Tip:** For a cleaner setup, extract this into a `.env` file:
>
> ```env
> VITE_BACKEND_URL=http://localhost:8080
> ```
>
> Then reference it as:
>
> ```js
> export const socket = io(import.meta.env.VITE_BACKEND_URL);
> ```

### Running Locally

```bash
# Start the Vite dev server
npm run dev
```

The app will be available at `http://localhost:5173` by default.

> ⚠️ **Important:** Make sure the backend server is running on the configured URL before starting the client. WebRTC video calls require **HTTPS** in production; `localhost` is exempt from this restriction during development.

### Build for Production

```bash
# Generate optimized static assets
npm run build

# Preview the production build locally
npm run preview
```

Output is written to the `dist/` directory.

---

## Socket.IO Event Flow

### Client → Server

| Event | Payload | Description |
|---|---|---|
| `createRoom` | `{ roomId, username }` | Creates a new game room; caller is assigned **white** |
| `joinRoom` | `{ roomId, username }` | Joins an existing room; joiner is assigned **black** |
| `move` | `{ roomId, move }` | Sends a move attempt (`{ from, to, promotion }`) for server validation |
| `quitGame` | `{ roomId }` | Voluntarily exits the current game |
| `offer` | `{ roomId, offer }` | Forwards WebRTC SDP offer to opponent |
| `answer` | `{ roomId, answer }` | Forwards WebRTC SDP answer to opponent |
| `ice-candidate` | `{ roomId, candidate }` | Forwards ICE candidate to opponent |

### Server → Client

| Event | Payload | Description |
|---|---|---|
| `roomCreated` | `{ roomId, color, username }` | Confirms room creation |
| `roomJoined` | `{ roomId, color, username }` | Confirms room join |
| `gameStart` | `{ roomId, white, black }` | Signals both players that the game has begun |
| `move` | `{ move, fen }` | Broadcasts validated move with updated FEN string |
| `gameOver` | `{ winner, reason }` | Declares checkmate or draw |
| `errorMessage` | `string` | Error feedback (room full, invalid action, etc.) |
| `invalidMove` | `{ move, reason }` | Rejected move with explanation |
| `playerDisconnected` | `string` | Notifies that opponent disconnected |
| `opponentQuit` | `string` | Notifies that opponent voluntarily quit |
| `offer` | `{ offer }` | Relayed WebRTC SDP offer |
| `answer` | `{ answer }` | Relayed WebRTC SDP answer |
| `ice-candidate` | `{ candidate }` | Relayed ICE candidate |

---

## WebRTC Frontend Flow

The video/audio call is established automatically when both players join a room. The signaling is performed over Socket.IO.

### Peer Connection Lifecycle

```
1. gameStart event received
         │
         ▼
2. White player creates RTCPeerConnection
   ├── Attaches local media tracks (getUserMedia)
   ├── Creates SDP offer
   ├── Sets local description
   └── Emits "offer" via Socket.IO
         │
         ▼
3. Black player receives offer
   ├── Creates RTCPeerConnection
   ├── Attaches local media tracks
   ├── Sets remote description (offer)
   ├── Creates SDP answer
   ├── Sets local description
   └── Emits "answer" via Socket.IO
         │
         ▼
4. White player receives answer
   └── Sets remote description (answer)
         │
         ▼
5. ICE candidate exchange (bidirectional)
   ├── onicecandidate → emit "ice-candidate"
   └── on "ice-candidate" → addIceCandidate()
         │
         ▼
6. P2P media stream established
   └── ontrack → attach remote stream to <video> element
```

### STUN Configuration

```js
const servers = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};
```

Google's public STUN servers are used for NAT traversal and ICE candidate discovery. No TURN server is currently configured — connections behind symmetric NATs may fail to establish.

### Adaptive Media Strategy

| Viewport | Component | Media |
|---|---|---|
| **Desktop** (≥ 768px) | `VideoCall.jsx` | Video + Audio (720p) |
| **Mobile** (< 768px) | `AudioCall.jsx` | Audio only |

---

## Frontend Architecture

### Component Hierarchy

```
App
├── Home                    # Lobby screen (create/join room)
│   └── socket listeners    # roomCreated, roomJoined, errorMessage
│
└── Game                    # Active game session
    ├── Chessboard          # react-chessboard with FEN position
    ├── VideoCall           # Desktop: full video + audio P2P call
    │   ├── Remote Video    # Opponent's camera feed
    │   ├── Local Video     # Self-view (mirrored)
    │   └── Media Controls  # Mute / Camera toggle buttons
    └── AudioCall           # Mobile: audio-only P2P call
        └── Mute Toggle    # Compact floating audio bar
```

### State Management

VChess uses **React local state** (`useState`) co-located within components. No external state library is required at the current scale.

| State | Location | Purpose |
|---|---|---|
| `playerData` | `App.jsx` | Holds `{ username, roomId, color }` — `null` when in lobby |
| `game` | `Game.jsx` | `Chess` instance from chess.js — updated on each `move` event |
| `isMobile` | `Home.jsx` / `Game.jsx` | Viewport breakpoint flag (< 768px) |
| `isMuted` / `isCameraOff` | `VideoCall.jsx` | Media track toggle state |
| `showQuitConfirm` | `Game.jsx` | Two-step quit confirmation dialog |
| `isConnected` / `connectionStatus` | `AudioCall.jsx` | WebRTC connection health indicator |

**Refs** (`useRef`) are used for mutable, non-rendering state:

| Ref | Component | Purpose |
|---|---|---|
| `peerConnectionRef` | `VideoCall` / `AudioCall` | Holds the `RTCPeerConnection` instance |
| `localStreamRef` | `VideoCall` / `AudioCall` | Holds the local `MediaStream` |
| `remoteAudioRef` | `AudioCall` | References the hidden `<audio>` element |

### View Routing

Routing between lobby and game is handled via conditional rendering in `App.jsx`:

```jsx
{!playerData ? (
  <Home setPlayerData={setPlayerData} />
) : (
  <Game playerData={playerData} onQuitGame={handleQuitGame} />
)}
```

When `playerData` is set (room joined/created), the game view mounts. Quitting resets `playerData` to `null`, returning to the lobby.

---

## Responsive Design

VChess uses a **viewport-aware adaptive layout** rather than CSS media queries for component-level responsiveness:

```js
const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

useEffect(() => {
  const handleResize = () => setIsMobile(window.innerWidth < 768);
  window.addEventListener("resize", handleResize);
  return () => window.removeEventListener("resize", handleResize);
}, []);
```

### Breakpoint Behavior

| Breakpoint | Layout | Video | Board Size |
|---|---|---|---|
| **≥ 768px** | Side-by-side (flex-row) | Full video panel | `min(70vh, 600px)` |
| **< 768px** | Stacked (flex-column) | Audio-only bar | `min(90vw, 400px)` |

Global CSS also adjusts typography at `1024px` and `768px` breakpoints via `@media` queries in `index.css`.

---

## Deployment

### Vercel (Recommended)

1. **Connect your GitHub repository** to [Vercel](https://vercel.com).

2. **Configure build settings:**

   | Setting | Value |
   |---|---|
   | Framework Preset | Vite |
   | Root Directory | `chess-app` |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |

3. **Set environment variables** (if using `.env`):

   ```
   VITE_BACKEND_URL=https://vchess-backend-2-0.onrender.com
   ```

4. **Deploy.** Vercel will automatically build and deploy on every push to `main`.

> ⚠️ **WebRTC in production requires HTTPS.** Vercel serves over HTTPS by default — no additional configuration needed.

---

## Future Improvements

- [ ] **TURN server integration** — Fallback relay for players behind symmetric NATs
- [ ] **Spectator mode** — Allow third-party viewers to watch live games
- [ ] **Move history panel** — Scrollable move list with PGN notation
- [ ] **Game timer** — Blitz, rapid, and classical time controls
- [ ] **Sound effects** — Audio feedback for moves, captures, and check
- [ ] **Chat system** — Text chat alongside video/audio
- [ ] **Reconnection handling** — Resume games after temporary disconnects
- [ ] **ELO rating system** — Player rankings and matchmaking
- [ ] **Persistent game storage** — Save and replay completed games
- [ ] **Screen sharing** — WebRTC screen share for analysis mode
- [ ] **Environment variable config** — Migrate hardcoded backend URL to `.env`

---

## Learning Outcomes

Building VChess provided hands-on experience with:

- **WebRTC fundamentals** — SDP offer/answer negotiation, ICE candidate exchange, STUN servers, and `RTCPeerConnection` lifecycle management
- **Realtime systems design** — Bidirectional event-driven architecture with Socket.IO, handling race conditions in signaling
- **Server-authoritative game logic** — Preventing client-side cheating by validating all moves on the backend with chess.js
- **Peer-to-peer media streaming** — Acquiring local media via `getUserMedia`, attaching tracks, and rendering remote streams
- **Adaptive responsive design** — Runtime viewport detection driving layout and feature availability (video vs. audio-only)
- **Component cleanup patterns** — Proper teardown of socket listeners, media tracks, and peer connections via React `useEffect` cleanup

---

## Contributing

Contributions are welcome. Please follow these guidelines:

1. **Fork** the repository
2. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. **Commit with clear messages**
   ```bash
   git commit -m "feat: add move history panel"
   ```
4. **Push and open a Pull Request**
   ```bash
   git push origin feature/your-feature-name
   ```

### Commit Convention

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

| Prefix | Usage |
|---|---|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `refactor:` | Code restructuring |
| `docs:` | Documentation changes |
| `style:` | Formatting, no logic change |
| `chore:` | Build config, dependencies |

---

## License

This project is licensed under the [MIT License](./LICENSE).

---

<p align="center">
  Built with ☕ and WebRTC by <a href="https://github.com/your-username">your-username</a>
</p>

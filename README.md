# Motor Tricks online multiplayer server

This is the separate WebSocket server used by the Motor Tricks HTML game. GitHub Pages hosts the game website; this Node.js service handles live player positions.

## Deploy on Render

1. Create a GitHub repository for your game.
2. Upload your updated game HTML to the repository root and rename it to `index.html`.
3. Upload this server folder to the same repository, keeping the folder name `server`.
4. In Render, choose **New + → Web Service**, connect your GitHub repository, and select it.
5. Set **Root Directory** to `server`.
6. Set **Runtime** to `Node`.
7. Set **Build Command** to `npm install`.
8. Set **Start Command** to `npm start`.
9. Choose the Free instance if it is offered, then create the service.
10. When Render says the service is live, copy its HTTPS URL, such as `https://your-service.onrender.com`.

## Connect the game

1. Publish the repository's `index.html` with GitHub Pages.
2. Open the GitHub Pages game.
3. Choose **Online Co-op**.
4. Paste the Render HTTPS URL into **Online Server URL**. Do not add `/ws`; the game adds it automatically.
5. Enter a room code and press **Connect to Online Server**.
6. Friends open the same GitHub Pages URL, paste the same Render URL, and enter the same room code.

The game converts the Render HTTPS address to a secure WebSocket connection (`wss://.../ws`). Everyone must use the same map and room code. Each room supports up to 10 players.

## Notes

- The server does not host the game website; it only synchronizes multiplayer riders.
- Render free services may sleep when idle and take time to wake up on the first connection.
- School Wi-Fi may block WebSocket connections or gaming services. Only use it where permitted by the school's network rules.
- No account system or persistent player data is included. Room contents disappear when everyone leaves or the server restarts.

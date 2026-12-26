# Trench Line 1917

Open `index.html` to play (internet connection needed). For GitHub: upload it to a repository,
then Settings > Pages > Deploy from a branch > main / root.

Create a lobby and share the code. The host's browser runs the match, so the host must keep
the tab visible; the match ends if the host leaves.

## Optional Node server (adds a public match list)
`npm install && npm start`, then open http://localhost:3000.

## Editing
Edit `server.js` and `public/`, then run `python3 build.py` to rebuild `index.html`.

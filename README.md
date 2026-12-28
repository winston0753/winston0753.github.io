# winston0753.github.io

My personal website: https://winston0753.github.io

One scrolling page, seen from above. It's plain HTML, CSS and JavaScript (WebGL2) with no build step. To run it on your own computer:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly won't work, because browsers block modules loaded from files.

## Where things are

- `index.html`: all the words
- `style.css`: type and layout
- `main.js`: ground colours, camera and timing
- `scenes/`: `road.js` (agents and their tools), `track.js` (red teaming), `trail.js` (Nosh taste map), `court.js` (San Francisco and the flags)
- `core/`: the athlete, the motion and the drawing engine
- `sheets/`: icons, characters, flags and dishes

## Credits

- Body: MakeHuman base mesh, CC0
- Running and walking: CMU Graphics Lab Motion Capture Database. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
- Icons: Lobe Icons (MIT), Simple Icons (CC0), Iconify "logos" (CC0). Logos belong to their owners, and showing them doesn't mean they endorse this site.
- Flags: flag-icons (MIT)
- Fonts: Big Shoulders and Schibsted Grotesk, SIL Open Font License

License texts are in `licenses/`.

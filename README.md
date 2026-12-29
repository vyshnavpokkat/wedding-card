# Wedding celebrations

Run with Node.js 20 or newer.

```sh
npm start
```

Open http://127.0.0.1:4173. Set `PORT` and `HOST` to change the listening address. The local RSVP API remains available for existing integrations and saves submissions in `.data/rsvp.jsonl`. Set `DATA_DIR` to use another persistent directory.

Both weddings are listed for 5:00 PM Indian Standard Time on January 19, 2027 at Kohinoor Parambilpeedika Road. The countdown displays the date after it has passed. Calendar and directions links open Google services. The venue map requires an internet connection.

## Publish on Netlify

1. Push this project to a GitHub repository.
2. In Netlify, add a project and import the repository. The included `netlify.toml` sets the build command to `npm run build:netlify` and the publish directory to `dist`.
3. Share the generated Netlify URL with guests.

For a manual upload, run `npm run build:netlify` and upload the `dist` folder to Netlify. The invitation has no RSVP form.

Netlify offers a free plan with usage limits. Check your account’s usage and plan details in the Netlify dashboard.

The verification directory contains reference and comparison screenshots.

## Verification

Run `npm test` to check countdown calculations and form persistence. The tests use a temporary data directory.

The historical screenshots in `verification/` document the original single wedding layout. To regenerate those comparison images from the captures, install Pillow and run `python3 verification/compare.py`.

The map is a live Google Maps embed and its contents depend on network availability.

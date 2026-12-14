# Hearthwell Operations, week 17

SOP and quality control simulation. Static pages, Netlify Functions and Netlify Blobs.

## Deploy

Use Node 20 or later. Run these from this folder.

```
npm install
npm install -g netlify-cli
netlify login
netlify sites:create --name your-site-name
netlify env:set ASSESSOR_PASSCODE "a passcode of 16 characters or more"
netlify env:set SESSION_SECRET "a long random value"
netlify deploy --prod
```

To make a random value for `SESSION_SECRET`:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

A change to either variable takes effect after the next production deploy.

Check that the project is public in the Netlify dashboard. Some teams make new projects private by default, and students cannot open a private project.

You can also connect a Git repository in Netlify. `netlify.toml` already holds the settings.

## Addresses

| Page | Address |
|---|---|
| Students | `https://your-site-name.netlify.app/` |
| Assessor | `https://your-site-name.netlify.app/assessor` |

## Check after the first deploy

1. Open the student page. Sign in with a test name and email.
2. Start the shift, complete stage 1 and select Continue. The top bar reads Saved.
3. Select Submit and log out.
4. Open the assessor page and sign in. The test learner shows one submitted attempt with a score.
5. Export the list as PDF.

The test learner stays in the records. Remove it before students start. Until then, every key in the list belongs to your own testing, so delete each one:

```
netlify blobs:list week17-hearthwell-sop-simulation
netlify blobs:delete week17-hearthwell-sop-simulation "the key"
```

After students start, do not delete records this way.

## Rules the server applies

| Rule | Value |
|---|---|
| Attempts per learner | 3 |
| Resets per attempt | 1 |
| Marks | 120 |
| Pass | 84 or more, checkpoint met, no critical failure |
| Idle save | After 10 minutes, when there are unsaved changes |
| Assessor session | 8 hours |
| Wrong passcodes | 5, then a 15 minute lock |

## Run on your computer

```
npm install
node tools/dev.mjs
```

Open `http://localhost:8888`. The assessor page is `/assessor`. The local passcode is `local-passcode-for-testing`. It does not work on Netlify, which reads your own variables. Local records clear when the server stops.

## Change content

Question text, options, keys and Reference Centre documents are in `tools/authoring-a.mjs`, `tools/authoring-b.mjs`, `tools/authoring-ref.mjs` and `tools/pools.mjs`. After any edit:

```
node tools/build.mjs
node tests/engine.test.mjs
node tests/guess.test.mjs
```

Do not edit `public/data/` or `netlify/lib/keys.mjs` by hand. The build writes them.

## Folders

| Folder | Holds | Sent to the browser |
|---|---|---|
| `public/` | Pages, styles, scripts, images, public content | Yes |
| `netlify/` | Functions, answer keys, marking | No |
| `tools/` | Source content, build script, local server | No |
| `tests/` | Engine and option tests | No |

Keep any repository private. `netlify/` and `tools/` hold the answer keys.

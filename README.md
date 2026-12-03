# Study Cards Backend

REST API and real-time chat server for the Study Cards flashcards app: users, card packs, cards,
per-user grades (spaced repetition), user profiles, and a general chat.

Built with Node.js, Express 5, MongoDB (Mongoose 9) and Socket.IO 4, written in TypeScript.
The frontend lives in a separate repository (`study-cards-react-ts`).

## Requirements

- Node.js 22 or newer
- Yarn 4 (`corepack enable` installs the version pinned in `package.json`)
- MongoDB 5.0 or newer (a local Docker container works well, see below)

## Getting started

```bash
yarn install
cp .env.example .env.local     # then adjust the values
yarn build
yarn start:local               # loads .env.local
```

The API is served at `http://localhost:7542/2.0`.

During development, run `yarn watch` in a second terminal to recompile on changes, and restart `yarn start:local`.

## Tests

```bash
yarn test          # run all tests once
yarn test:watch    # rerun tests on changes
yarn typecheck     # type-check without building
```

The integration tests in `test/` call the API and the chat over HTTP and WebSocket against an in-memory MongoDB
([mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server)), so no database needs to be running.
The first run downloads a MongoDB binary.

## Configuration

All settings come from environment variables (see `.env.example`):

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | | `development` uses plain cookies and returns error details in 500 responses. Otherwise cookies are `SameSite=None; Secure`. |
| `PORT` | `7542` | HTTP port |
| `MONGO_DB_URI` | `mongodb://localhost:27017/study-cards` | MongoDB connection string |
| `CORS_ORIGINS` | | Comma-separated list of allowed frontend origins. When empty, any `http://localhost` or `http://127.0.0.1` origin is allowed. |
| `FRONTEND_URL` | `http://localhost:5173` | Used to build the password reset link `<FRONTEND_URL>/#/create-new-password/<token>` |
| `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` | | Gmail account (with an app password) that sends password recovery emails |

## Local MongoDB

One way to run MongoDB locally is Docker:

```bash
docker run -d --name mongo -p 127.0.0.1:27017:27017 -v mongo-data:/data/db mongo:8.0
```

### Sample data

`sample-data/` contains users, card packs, cards, grades and chat messages. Each JSON file is named after its collection.

```bash
./sample-data/import.sh [mongodb-uri]    # Linux/macOS, needs mongoimport
sample-data\import.cmd [mongodb-uri]     # Windows
```

The default URI is `mongodb://localhost:27017/study-cards`. Only the imported collections are replaced.
Without a local `mongoimport`, import through the container:

```bash
cd sample-data
for f in *.json; do
  docker exec -i mongo mongoimport --db study-cards --collection "${f%.json}" --jsonArray --drop < "$f"
done
```

All sample users (`admin@example.com`, `alice@example.com`, `bob@example.com`, ...) have the password `qwerty123`.
`admin@example.com` is an admin.

`sample-data/gen.py` and `sample-data/gen2.py` regenerate the extended data set: `python3 sample-data/gen2.py sample-data`.

## API

All endpoints are prefixed with `/2.0`. Authenticated endpoints read the session token from the `token` cookie
(set on login), or from a `token` field in the body or query string. Errors are returned as `{"error": "..."}`.

### Auth (`/auth`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | | Create a user: `{email, password}` |
| POST | `/auth/login` | | Log in: `{email, password, rememberMe}`. Sets the `token` cookie. |
| POST | `/auth/me` | yes | Current user |
| PUT | `/auth/me` | yes | Update the profile: `{name?, avatar?}` |
| DELETE | `/auth/me` | yes | Log out |
| POST | `/auth/forgot` | | Send a password reset email: `{email}` |
| POST | `/auth/set-new-password` | | `{password, resetPasswordToken}` |
| GET | `/auth` | admin | List all users |
| POST | `/auth/block` | admin | Block a user and their packs: `{id, blockReason}` |

### Cards (`/cards`)

| Method | Path | Description |
|---|---|---|
| GET | `/cards/pack` | Card packs. Query: `page`, `pageCount` (max 50), `packName`, `min`, `max` (cards count), `user_id`, `sortPacks` (e.g. `0updated`) |
| POST | `/cards/pack` | Create a pack: `{cardsPack: {name, private, deckCover, ...}}` |
| PUT | `/cards/pack` | Update a pack: `{cardsPack: {_id, ...}}` |
| DELETE | `/cards/pack?id=` | Delete a pack together with its cards and grades |
| GET | `/cards/card` | Cards of a pack. Query: `cardsPack_id`, `page`, `pageCount`, `cardQuestion`, `cardAnswer`, `min`, `max` (grade), `sortCards` (e.g. `0grade`) |
| POST | `/cards/card` | Create a card: `{card: {cardsPack_id, question, answer, ...}}` |
| PUT | `/cards/card` | Update a card: `{card: {_id, ...}}`. Other users can only add `comments`. |
| DELETE | `/cards/card?id=` | Delete a card |
| PUT | `/cards/grade` | Grade a card for the current user: `{card_id, grade}` (1 to 5) |

Sort parameters are a direction digit followed by a field name: `0` for descending, `1` for ascending.
Exception: `sortCards` by `grade` is inverted (`0grade` sorts ascending), kept for frontend compatibility.
Items with equal values are ordered by `_id`, so pagination never repeats or skips an item.
All card endpoints require authentication.

### Social (`/social`)

| Method | Path | Description |
|---|---|---|
| GET | `/social/users` | Users. Query: `page`, `pageCount` (max 50), `userName`, `min`, `max` (public packs count), `sortUsers` |
| GET | `/social/user?id=` | One user |
| GET | `/social/general/message` | Latest 30 general chat messages |
| POST | `/social/general/message` | Post a general chat message: `{message}` |

All social endpoints require authentication.

### Other

`/ping?frontTime=<ms>` returns the server time and the difference from the client time.

### Real-time chat (Socket.IO v4)

Connect with a Socket.IO v4 client to the server root, for example `io(url, {withCredentials: true})` so the `token`
cookie is sent, or pass the token with `io(url, {auth: {token}})` or in the `token` query parameter.
Connections without a valid session, or from an origin not allowed by `CORS_ORIGINS`, are rejected.
The history is kept in memory (latest 100 messages). Socket.IO v2 clients can't connect.

| Direction | Event | Payload |
|---|---|---|
| client → server | `init` | Ask for the message history |
| server → client | `init-messages-published` | `Message[]` |
| client → server | `client-message-sent` | `string` (up to 1000 characters) |
| server → all | `new-message-sent` | `Message` |
| client → server | `client-name-sent` | `string`: display name in the chat for this connection |

`Message` is `{_id, message, user: {_id, name, avatar}}`.

## Deployment

`dist/` is not committed. The `Procfile` runs `node dist/index.js`, and platforms such as Heroku run `yarn build`
on deploy. Set the environment variables listed above, including `CORS_ORIGINS` with your frontend URL.

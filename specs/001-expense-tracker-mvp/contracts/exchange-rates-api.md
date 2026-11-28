# Contract: exchange rates API

**Endpoint**: `GET https://open.er-api.com/v6/latest/EUR` (no key, no headers, no user data)

**Response used** (other fields are ignored):

```json
{
  "result": "success",
  "base_code": "EUR",
  "time_last_update_unix": 1795824151,
  "rates": { "EUR": 1, "RSD": 117.62, "RUB": 90.17, "USD": 1.16 }
}
```

The response is validated with zod: `result === "success"`, `rates` is a record of positive
numbers, `base_code` is present. Anything else counts as a failure.

**When it is called**
- On app start and on return to the foreground, if the cache is missing or `fetchedAt` is
  older than 24 h.
- Never more often; there is no manual refresh in the MVP.

**Failure handling**
- Network error, timeout (8 s) or invalid body: keep the existing cache, retry at the next
  start or foreground, show nothing to the user.
- No cache at all: totals use only base-currency amounts and show «без учёта других валют».

**Attribution**: Settings → About shows «Курсы: Exchange Rate API» with a link, as the
provider's terms require.

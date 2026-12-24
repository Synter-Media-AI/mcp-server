# X Ads API v12 Quirks, Funding Verification & Zero-Delivery Diagnosis

> **Script names below are illustrative.** Resolve the real name and its
> exact arguments with `list_available_scripts` and `inspect_script` before
> calling - several examples in this file name scripts that are not in the
> public catalog.

## Twelve Battle-Tested X Ads API v12 Quirks

1. **OAuth 1.0a (HMAC-SHA1) Only - Never Bearer Tokens**: All `https://ads-api.x.com/12/` endpoints require `OAuth1Session` (`X_ADS_CONSUMER_KEY`, `X_ADS_CONSUMER_SECRET`, `X_ADS_ACCESS_TOKEN`, `X_ADS_ACCESS_TOKEN_SECRET`). Bearer tokens return `401` or fail silently.
2. **Form-Encoded Writes (`application/x-www-form-urlencoded`) - Except `/cards`**: Standard `POST`/`PUT` endpoints (`campaigns`, `line_items`, `targeting_criteria`, `promoted_tweets`, `tweet`) require form-encoded `data=payload`. Sending `json=payload` fails silently.
3. **JSON Required on `/cards`**: `POST` and `PUT` to `/12/accounts/{account_id}/cards` require `Content-Type: application/json`. Cards can be edited in place via `PUT /12/accounts/{account_id}/cards/{card_id}` (name, destination URL, media) without recreating from scratch (re-promote if already attached to a live ad).
4. **`as_user_id` & String `"true"` on Nullcast Tweets**: Tweet creation requires `as_user_id` (`X_ADS_ADVERTISER_USER_ID`) and `"nullcast": "true"` (string).
5. **Card Metadata Triggers Policy Rejections**: X reviews card `name`, `title`, AND destination URL alongside tweet text. Any unauthorized brand name (`Claude`, `ChatGPT`, `OpenAI`) in a card name or URL slug causes instant `REJECTED` status even when tweet copy is clean.
6. **Funding Failure Masquerades as Policy `REJECTED`**: When `campaign.funding_instrument_id` cannot fund (`able_to_fund: false` with non-empty `reasons_not_able_to_fund`), X immediately marks every promoted tweet `REJECTED` with no billing message.
7. **`operator_type: "EQ"` Required on Every Targeting Criterion**: Omitting `operator_type` on `POST .../targeting_criteria` returns `MISSING_PARAMETER` across all targeting types (`LOCATION`, `BROAD_KEYWORD`, `SIMILAR_TO_FOLLOWERS_OF_USER`). Also: location IDs must be **lowercase hex** (e.g., `96683cc9126741d1`), never ISO country codes or uppercase hex.
8. **Separate Ads (`X_ADS_*`) vs Organic Credentials**: Organic-only apps return `UNAUTHORIZED_CLIENT_APPLICATION` on Ads endpoints, while an Ads app read failure on v2 does not prove a separate personal organic writer credential is broken. Verify `/2/users/me` per credential family without mixing keys and tokens.
9. **`WEBSITE_CONVERSIONS` Is a `goal`, NEVER a Line-Item `objective`**: Passing `--objective WEBSITE_CONVERSIONS` causes an opaque HTTP `500 INTERNAL_ERROR`. Always pair `--objective WEBSITE_CLICKS --goal WEBSITE_CONVERSIONS --primary-web-event-tag <tag_id>`.
10. **Autobid Requires `bid_strategy=AUTO` Alone**: Sending deprecated `bid_type=AUTO` alongside `bid_strategy=AUTO` triggers a circular `bid_amount_local_micro` error. Omit `--bid-amount` on `AUTO` (`x_ads_update_line_item.py --bid-type AUTO` handles this), or pass `--bid-type MAX --bid-amount <micros>` together in one call.
11. **Switching Off `WEBSITE_CONVERSIONS` Goal Requires Clearing the Web Tag**: Pass `--clear-primary-web-event-tag` in the same `x_ads_update_line_item.py` call when switching `--goal` to `LINK_CLICKS`.
12. **Never Pass `--daily-budget` on `x_ads_create_campaign` Under `LINE_ITEM` Optimization**: X rejects campaign-level daily budget when `budget_optimization` is `LINE_ITEM` (default). Leave campaign `daily_budget` unset (`null` is healthy) and set micro-units (`$1 = 1,000,000`) on `x_ads_create_line_item --daily-budget`.

## Four-Field Funding Instrument Test (Detecting Placeholder Cards)

X auto-creates a placeholder `CREDIT_CARD` stub on new accounts that reports `able_to_fund: true` and `reasons_not_able_to_fund: []` forever despite having **no payment method attached** (`x_ads_diagnose_delivery.py` does not catch this stub). Pull `GET /12/accounts/{id}/funding_instruments?with_deleted=true` and check:

| Signal | Real Billable Card | Unusable Placeholder Stub |
|--------|--------------------|---------------------------|
| `description` | Names card (e.g., `MasterCard ending in 7953`) | `(no payment method has been set up yet)` (unless historical spend exists) |
| `created_at` vs `updated_at` | **Differ** (attaching a card updates the row) | **Identical to the second** (strongest single tell) |
| `funded_amount_local_micro` | Non-zero after first billing | `0` |
| Lifetime account billed spend | Non-zero | `null` / `0` across all time |

- Note: Healthy `CREDIT_CARD` instruments routinely report `credit_remaining_local_micro: 0` (only `CREDIT_LINE` / `AGENCY_CREDIT_LINE` populate remaining balance), and `credit_limit_local_micro` is unreliable. Always verify that `campaign.funding_instrument_id` points to the real card row when placeholders coexist on the account. If no real card exists, direct the customer to **ads.x.com → Settings → Payment methods**.

## Non-Negotiable Delivery & Auction Quality Rules

1. **Broad Conversational Keywords (`10-20` `BROAD_KEYWORD` terms)**: Never target B2B marketing jargon phrases (`vulnerability remediation`) or `PHRASE_KEYWORD`/`EXACT_KEYWORD` alone (`0` impressions). Target words practitioners actually type on X (`devops`, `github`, `kubernetes`, `typescript`, `bigquery`) paired with `LOCATION` + `LANGUAGE`.
2. **Competitor Handle Isolation (`SIMILAR_TO_FOLLOWERS_OF_USER`)**: Never bundle multiple `@competitor` handles into one line item. Isolate **one competitor handle per line item** with tailored differentiation copy, exclude existing customer followers, and exclude negative noise keywords (`#fail`, `#down`, `#scam`).
3. **Quality Factor (`Ad Rank = Bid × Quality Factor`)**: Promoted posts under `<0.50%` feed engagement suffer steep Quality Factor penalties (`300%+` higher CPCs). Promote high-engagement organic posts (`get_organic_posts`) or refresh low-CTR creatives early.
4. **Zero-Delivery Diagnosis Order**:
   1. Lifetime billed spend on the account → 2. Four-field funding instrument test (and `campaign.funding_instrument_id` binding) → 3. Targeting breadth (`BROAD_KEYWORD` + `LOCATION` + `LANGUAGE`) → 4. Line-item `daily_budget` & bid strategy (`AUTO` vs `MAX` `$2.00+` tested one variable at a time over 24h) → 5. Promoted tweet `approval_status == ACCEPTED` & presence of Website Card / `t.co` link → 6. Escalate to X support if silent account-level policy hold is suspected.

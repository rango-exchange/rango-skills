# Rango API reference

For code that calls the Rango REST API directly. When you can call the `rango` CLI
or the Rango MCP tools instead, do that and follow [SKILL.md](../SKILL.md); every
operation below is also a command and a tool, and `rango schema <surface> <op>`
lists every field it takes and returns.

## Contents

- [Base URL and API key](#base-url-and-api-key)
- [Endpoints](#endpoints)
- [Basic: quote](#basic-quote) · [swap](#basic-swap) · [transactions](#transactions) · [approval](#basic-approval) · [status](#basic-status)
- [Main: routes](#main-routes) · [confirm](#main-confirm) · [create transaction](#main-create-transaction) · [status](#main-status)
- [Message passing](#message-passing) · [Fees](#fees) · [Errors](#errors)
- [Code samples](#code-samples) · [Links](#links)

## Base URL and API key

- Base URL: `https://api.rango.exchange`
- The key is a query parameter on every request: `?apiKey=<key>`. Because it
  travels in the URL, call the API from a server, never from browser code, and
  keep full URLs out of logs.
- Keys are issued by the Rango team on [Discord](https://discord.gg/q3EngGyTrZ).
  Rango also documents a low-rate test key with its own host for trying the API:
  https://docs.rango.exchange/api-integration/api-key-and-rate-limits
- Rate limits apply per key and per IP and are not published; ask Rango for
  higher ones. Cache the metadata endpoints: they are large and change rarely.
- Lists in query strings are comma-separated (`swappers=a,b`).

## Endpoints

### Basic: one transaction per swap

| Call | CLI | MCP tool | What it returns |
|---|---|---|---|
| `GET /basic/meta` | `rango basic meta` | `basic_meta` | Blockchains, tokens and swappers. Several megabytes: filter with `blockchains=ETH,BSC` |
| `GET /basic/meta/blockchains` | `rango basic chains` | `basic_chains` | Supported blockchains |
| `GET /basic/meta/swappers` | `rango basic swappers` | `basic_swappers` | DEXs, bridges and aggregators |
| `GET /basic/meta/messaging-protocols` | `rango basic messaging-protocols` | `basic_messaging_protocols` | Protocols usable for message passing |
| `GET /basic/meta/custom-token` | `rango basic custom-token` | `basic_custom_token` | A token that is not in Rango's list |
| `GET /basic/quote` | `rango basic quote` | `basic_quote` | Best route, no transaction |
| `GET /basic/swap` | `rango basic swap` | `basic_swap` | Route plus the unsigned transaction |
| `GET /basic/status` | `rango basic status` | `basic_status` | Status of a signed swap |
| `GET /basic/is-approved` | `rango basic check-approval` | `basic_check_approval` | Whether an approval has confirmed |
| `POST /basic/report-tx` | `rango basic report-tx` | `basic_report_tx` | Records a wallet rejection or send failure |
| `GET /basic/balance` | `rango basic balance` | `basic_balance` | All balances of a wallet on one chain |
| `GET /basic/token-balance` | `rango basic token-balance` | `basic_token_balance` | One token's balance |
| `GET /basic/connected-assets` | `rango basic connected-assets` | `basic_connected_assets` | Assets reachable from one asset in a single step |

### Main: routes of several steps

| Call | CLI | MCP tool | What it returns |
|---|---|---|---|
| `GET /meta` | `rango main meta` | `main_meta` | Blockchains, tokens, popular tokens and swappers |
| `GET /meta/compact` | `rango main compact-meta` | `main_compact_meta` | The same with short field names |
| `GET /meta/blockchains` | `rango main blockchains` | `main_blockchains` | Supported blockchains |
| `GET /meta/swappers` | `rango main swappers` | `main_swappers` | DEXs, bridges and aggregators |
| `GET /meta/custom-token` | `rango main custom-token` | `main_custom_token` | A token that is not in Rango's list |
| `GET /meta/rango-contracts` | `rango main contracts` | `main_contracts` | Rango's contract addresses per chain |
| `POST /routing/best` | `rango main best-route` | `main_best_route` | The best route |
| `POST /routing/bests` | `rango main best-routes` | `main_best_routes` | Several routes to compare, tagged |
| `POST /routing/confirm` | `rango main confirm-route` | `main_confirm_route` | The chosen route, re-priced, bound to wallets |
| `POST /tx/create` | `rango main create-tx` | `main_create_tx` | The unsigned transaction for one step |
| `POST /tx/check-status` | `rango main check-tx-status` | `main_check_tx_status` | Status of one step |
| `GET /tx/{requestId}/check-approval` | `rango main check-approval` | `main_check_approval` | Whether a step's approval has confirmed |
| `POST /tx/report-tx` | `rango main report-tx` | `main_report_tx` | Records a wallet rejection or send failure |
| `GET /wallets/token-balance` | `rango main token-balance` | `main_token_balance` | One token's balance |
| `POST /wallets/multiple-token-balance` | `rango main multiple-token-balance` | `main_multiple_token_balance` | Several tokens' balances for one wallet |

Rango recommends Basic for almost every integration. Use Main when Basic has no
route, or when you want to offer several routes.

## Basic: quote

`GET /basic/quote`

| Parameter | Required | Notes |
|---|---|---|
| `from`, `to` | yes | `BLOCKCHAIN.SYMBOL` for a native coin, `BLOCKCHAIN.SYMBOL--ADDRESS` for a token (`BLOCKCHAIN--ADDRESS` also works) |
| `amount` | yes | Smallest unit of the source token, as an integer string |
| `slippage` | no | Percent: `1.5` is 1.5% |
| `swapperGroups`, `swappersGroupsExclude` | no | Protocols to allow, or to exclude when `swappersGroupsExclude=true`, by `swapperGroup` (for example `Mayan`). A quote's `route.swapper.swapperGroup` gives the value for the route it found |
| `swappers`, `swappersExclude` | no | The same by swapper `id` from `GET /basic/meta/swappers`. The `id` in a quote's `route.swapper` often names the aggregated route (`Mayan Aggregator`) and finds nothing as a filter; prefer the group |
| `enableCentralizedSwappers` | no | Adds custodial swappers. Rango then needs the user's IP for compliance checks, and funds can be held for KYC |
| `avoidNativeFee` | no | Skips swappers that charge their fee in the native coin (for account-abstraction wallets) |
| `contractCall` | no | `true` when a contract, not a wallet, sends the transaction |
| `referrerCode`, `referrerFee` | no | See [Fees](#fees) |
| `sourceContract`, `destinationContract`, `imMessage`, `messagingProtocols` | no | See [Message passing](#message-passing) |

Response:

| Field | Meaning |
|---|---|
| `requestId` | Id of this quote |
| `resultType` | `OK`, `HIGH_IMPACT`, `NO_ROUTE`, `INPUT_LIMIT_ISSUE`. Check it before using `route` |
| `route.outputAmount`, `route.outputAmountMin` | Expected and guaranteed minimum output, in the destination token's smallest unit |
| `route.outputAmountUsd`, `route.feeUsd` | Value received and total fees, in USD |
| `route.swapper` | `id`, `title`, `swapperGroup`, `types` |
| `route.fee[]` | `name`, `amount`, `token`, `expenseType` (`FROM_SOURCE_WALLET` is paid on top by the wallet; `DECREASE_FROM_OUTPUT` is already taken out of the output) |
| `route.estimatedTimeInSeconds` | ETA |
| `route.amountRestriction` | `min`, `max`, `type`, when the amount is outside a swapper's limits |
| `route.path[]` | The hops inside the single transaction |
| `error` | The reason, when there is no usable route (for example a minimum amount) |

## Basic: swap

`GET /basic/swap` takes everything `quote` takes, plus:

| Parameter | Required | Notes |
|---|---|---|
| `slippage` | yes | Percent |
| `fromAddress` | yes | The wallet that signs and pays |
| `toAddress` | yes | The wallet that receives the output |
| `disableEstimate` | no | `true` skips Rango's balance and fee checks: faster, but you must check them yourself |
| `infiniteApprove` | no | Ask for an unlimited allowance instead of the exact amount |
| `referrerAddress` | no | Wallet that receives your fee |

The response has `requestId`, `resultType`, a fresh `route`, `error` and `tx`.
`tx` is present exactly when `error` is null. Track the swap with this
`requestId`, not the quote's.

## Transactions

`tx.type` says which chain family the transaction is for and therefore how to
sign it: `EVM`, `SOLANA`, `TRON`, `STARKNET`, `SUI`, `XRPL`, `STELLAR`, `HYPERLIQUID`,
or `TRANSFER` (a plain transfer to a deposit address, used for Bitcoin-like
chains). Rango documents a sample of each:
https://docs.rango.exchange/api-integration/basic-api-single-step/sample-transactions

An EVM transaction from Basic:

| Field | Meaning |
|---|---|
| `from` | The signer; must be the user's address |
| `blockChain` | The chain to send on (`name`, `chainId`) |
| `txTo`, `txData`, `value` | The main transaction. `value` is hex, or null when no native coin is sent |
| `gasLimit`, `gasPrice`, `maxFeePerGas`, `maxPriorityFeePerGas` | Gas settings; use `gasPrice`, or the two `max…` fields when those are set |
| `approveTo`, `approveData` | When both are set, send this approval first (`to` = `approveTo`, `data` = `approveData`, no value) |
| `prerequisites[]` | What must be in place before sending, each with a `type`. `EVM_APPROVE` restates the approval as `token`, `spender`, `amount`, `wallet`. `STELLAR_CHANGE_TRUSTLINE` and `XRPL_CHANGE_TRUSTLINE` ask for a trust line on the receiving wallet for the destination token |

Always use the approval Rango returns. The spender is chosen per route, so a
hard-coded one can be wrong.

## Basic: approval

`GET /basic/is-approved?requestId=…&txId=<approval tx hash>` returns
`isApproved`, `txStatus` (`running`, `success`, `failed`),
`requiredApprovedAmount` and `currentApprovedAmount`. Stop polling when
`isApproved` is true, when `txStatus` is `failed`, or when `txStatus` is
`success` while `isApproved` is still false (the user approved too little).
You may read the allowance from an RPC node instead.

## Basic: status

`GET /basic/status?requestId=…&txId=<main tx hash>`

| Field | Meaning |
|---|---|
| `status` | `running`, `success`, `failed`, or `null`. Poll about every 10 seconds while it is `running` or `null` |
| `error` | A message for the user when it failed |
| `output.amount`, `output.receivedToken` | What arrived, in that token's smallest unit |
| `output.type` | `DESIRED_OUTPUT`, `REVERTED_TO_INPUT`, `MIDDLE_ASSET_IN_SRC`, `MIDDLE_ASSET_IN_DEST` |
| `explorerUrl[]` | `url` and `description` (`Inbound`, `Outbound`) |
| `diagnosisUrl` | Set when funds are waiting in a bridge and the user has to claim them there |
| `bridgeData` | Source and destination transaction details, for swaps between two EVM chains |

## Main: routes

`POST /routing/best` (one route) and `POST /routing/bests` (several), JSON body:

```json
{
  "from": { "blockchain": "ARBITRUM", "symbol": "USDC", "address": "0xaf88d065e77c8cc2239327c5edb3a432268e5831" },
  "to": { "blockchain": "BASE", "symbol": "USDC", "address": "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913" },
  "amount": "100",
  "slippage": 1
}
```

`amount` is a human-readable decimal here, not the smallest unit, and `address`
is `null` for a native coin. Optional: `selectedWallets` (`{"ARBITRUM": "0x…"}`),
`swappers`, `swapperGroups`, `blockchains`, `transactionTypes`,
`checkPrerequisites`, `disableMultiStepTx`, and the affiliate fields in
[Fees](#fees).

`/routing/best` returns `requestId` and `result` (`outputAmount`, `swaps[]`,
`resultType`). `/routing/bests` returns `results[]`, each with its own
`requestId`, `outputAmount`, `swaps[]`, `resultType`, plus:

- `tags[]`: `{ label, value }` with `value` one of `RECOMMENDED`, `FASTEST`,
  `LOWEST_FEE`, `HIGH_IMPACT`
- `scores[]`: `{ preferenceType, score }` for `FEE`, `SPEED`, `PRICE`,
  `NET_OUTPUT` and `SMART`
- `priceImpactUsd`, `priceImpactUsdPercent`

Each `swaps[]` entry is one step: `swapperId`, `swapperType`, `from`, `to`,
`fromAmount`, `toAmount`, `fee[]`, `estimatedTimeInSeconds`. `diagnosisMessages[]`
explains an empty result.

## Main: confirm

`POST /routing/confirm` with `{ "requestId": "…", "selectedWallets": { "ARBITRUM": "0x…", "BASE": "0x…" } }`,
and optionally `destination` (a different recipient) and `checkPrerequisites`.
It returns `ok`, `error`, and `result`: the route with current amounts. Compare
its output with what the user accepted.

## Main: create transaction

`POST /tx/create`:

```json
{
  "requestId": "…",
  "step": 1,
  "userSettings": { "slippage": "1", "infiniteApprove": false },
  "validations": { "balance": true, "fee": true, "approve": true }
}
```

It returns `ok`, `error` and `transaction`. An EVM transaction here has `type`,
`isApprovalTx`, `from`, `to`, `data`, `value`, `gasLimit`, `gasPrice`,
`maxFeePerGas` and `maxPriorityFeePerGas`. When `isApprovalTx` is true it is the
approval: send it, wait for `GET /tx/{requestId}/check-approval?txId=…` to report
`isApproved`, then call `/tx/create` for the same step again to get the main
transaction. Steps start at 1. A route expires 5 minutes after it was returned.

## Main: status

`POST /tx/check-status` with `{ "requestId": "…", "txId": "<hash>", "step": 1 }`
returns `status` (`running`, `success`, `failed` or `null`), `extraMessage` (the
failure message), `outputAmount` (human-readable), `outputToken`, `outputType`
(the same four values as Basic's `output.type`), `explorerUrl[]` and
`diagnosisUrl`. When a step succeeds, create the transaction for the next one.

## Message passing

A swap can carry a message to a contract of yours on the destination chain. Pass
`sourceContract`, `destinationContract` and `imMessage` (hex) on both `quote`
and `swap`, and optionally restrict `messagingProtocols` (list them with
`GET /basic/meta/messaging-protocols`). Rango calls `destinationContract` on
arrival, and `sourceContract` if the transfer is refunded on the source chain.
Your contracts have to implement Rango's receiver interface:
https://docs.rango.exchange/smart-contracts/message-passing

This calls a contract you deployed. It is not a way to call an arbitrary
third-party contract.

## Fees

- Rango's own fee appears in `route.fee[]` as `Rango Fee`.
- To add your own fee on Basic, pass `referrerFee` (percent of the input) on
  `quote`, and `referrerFee` plus `referrerAddress` on `swap`. On Main, pass
  `affiliateRef`, `affiliatePercent` and `affiliateWallets`.
- Limits and settlement: https://docs.rango.exchange/technical/monetization

## Errors

Rango's own errors are JSON with `error`, `errorCode` and `traceId`:

| Code | Meaning | Retry? |
|---|---|---|
| 1101 | Internal server error | Yes, once or twice |
| 1102 | Error in an underlying protocol | Yes, once or twice |
| 1201 | Bad request | No: fix the input |
| 1202 | Amount outside the swapper's limits; the response gives the minimum and maximum | No: change the amount |
| 1203 | Could not read the wallet's balance for the input or fee token | Yes |
| 1204 | Invalid transaction hash | No |
| 1205 | Token not found for that contract address | No |
| 1206 | Blockchain not supported, or of the wrong type | No |
| 1301 | The swap would lose more than 18% of the input's USD value | No |
| 1302 | The amount at transaction time is too far from the quoted amount | Quote again |
| 1303 | Route expired: more than 5 minutes since it was returned | Quote again |
| 1304 | No valid route | Another amount or pair |
| 1401 | Invalid credentials (affiliate login) | No |
| 1501 | The swapper requires KYC for this transfer | No |

Other failures:

- HTTP 401: the API key is missing or rejected.
- HTTP 403 or 429 without a JSON body: blocked or rate limited before the request
  reached Rango. Wait and retry with growing pauses.
- HTTP 403 with the body `error code: 1010`: the edge rejected the client by its
  User-Agent. Some HTTP libraries' defaults are refused (Python's `urllib` is one);
  send a User-Agent that names your application.
- A `status` of `failed` with "No matching request was found": the `requestId`
  or hash is wrong. It does not mean a swap failed.
- A route can come back `resultType: OK` and still have `error` set on `swap`:
  the route exists but the transaction could not be built (for example not
  enough balance).

## Code samples

Both samples read the key from `RANGO_API_KEY`, get a quote, and include a
status poller. Neither signs anything.

### Node.js (18 or newer, no dependencies)

```js
// quote.mjs: RANGO_API_KEY=... node quote.mjs [walletAddress]
const BASE = process.env.RANGO_API_URL ?? "https://api.rango.exchange";
const KEY = process.env.RANGO_API_KEY;
if (!KEY) throw new Error("set RANGO_API_KEY");

async function rango(path, params) {
  const url = new URL(path, BASE);
  for (const [name, value] of Object.entries({ ...params, apiKey: KEY })) {
    if (value !== undefined) url.searchParams.set(name, String(value));
  }
  const res = await fetch(url);
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${res.status}: not JSON, probably rate limited`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${body.error} (code ${body.errorCode}, trace ${body.traceId})`);
  return body;
}

const units = (amount, token) => `${Number(amount) / 10 ** token.decimals} ${token.symbol}`;

// Poll until the swap ends. Still "running" at the deadline is not a failure.
export async function waitForSwap(requestId, txId, everyMs = 10_000, giveUpAfterMs = 30 * 60_000) {
  const deadline = Date.now() + giveUpAfterMs;
  for (;;) {
    const status = await rango("/basic/status", { requestId, txId });
    if (status.status === "success" || status.status === "failed" || Date.now() > deadline) return status;
    await new Promise((resolve) => setTimeout(resolve, everyMs));
  }
}

const swapOf = {
  from: "BSC.BNB",
  to: "ETH.USDC--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
  amount: "100000000000000000", // 0.1 BNB: 18 decimals
  slippage: 1,
};

const quote = await rango("/basic/quote", swapOf);
if (quote.resultType !== "OK") throw new Error(`${quote.resultType}: ${quote.error ?? "no usable route"}`);
const { route } = quote;
console.log(
  `${route.swapper.title}: receive ${units(route.outputAmount, route.to)}, ` +
    `at least ${units(route.outputAmountMin, route.to)}, in about ${route.estimatedTimeInSeconds}s, fees $${route.feeUsd}`,
);

const wallet = process.argv[2];
if (wallet) {
  const swap = await rango("/basic/swap", { ...swapOf, fromAddress: wallet, toAddress: wallet });
  if (!swap.tx) throw new Error(swap.error ?? `no transaction (${swap.resultType})`);
  const { tx } = swap;
  if (tx.approveTo && tx.approveData) {
    console.log("first, approve:", { to: tx.approveTo, data: tx.approveData, value: "0x0" });
  }
  console.log("then send:", { to: tx.txTo, data: tx.txData, value: tx.value, gasLimit: tx.gasLimit });
  console.log(`then: waitForSwap("${swap.requestId}", <hash of the sent transaction>)`);
}
```

### Python (standard library only)

```python
# quote.py: RANGO_API_KEY=... python3 quote.py
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = os.environ.get("RANGO_API_URL", "https://api.rango.exchange")
KEY = os.environ["RANGO_API_KEY"]


def rango(path, **params):
    # Booleans must be sent as "true"/"false", not Python's "True"/"False".
    query = {k: str(v).lower() if isinstance(v, bool) else v for k, v in params.items() if v is not None}
    url = f"{BASE}{path}?{urllib.parse.urlencode({**query, 'apiKey': KEY})}"
    # Name your client: the edge rejects urllib's default User-Agent with a 403.
    request = urllib.request.Request(url, headers={"User-Agent": "my-app/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        raise SystemExit(f"HTTP {error.code}: {error.read(200)!r}")


def wait_for_swap(request_id, tx_id, every=10, give_up_after=1800):
    """Poll until the swap ends. Still "running" at the deadline is not a failure."""
    deadline = time.time() + give_up_after
    while True:
        status = rango("/basic/status", requestId=request_id, txId=tx_id)
        if status["status"] in ("success", "failed") or time.time() > deadline:
            return status
        time.sleep(every)


quote = rango(
    "/basic/quote",
    **{"from": "BSC.BNB", "to": "ETH.USDC--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48"},
    amount="100000000000000000",  # 0.1 BNB: 18 decimals
    slippage=1,
)
if quote["resultType"] != "OK":
    raise SystemExit(f"{quote['resultType']}: {quote.get('error') or 'no usable route'}")
route = quote["route"]
received = int(route["outputAmount"]) / 10 ** route["to"]["decimals"]
print(f"{route['swapper']['title']}: receive {received} {route['to']['symbol']}, "
      f"in about {route['estimatedTimeInSeconds']}s, fees ${route['feeUsd']}")
```

## Links

- Docs: https://docs.rango.exchange
- Docs index for agents: https://docs.rango.exchange/llms.txt (add `.md` to any docs URL for Markdown)
- Basic API flow: https://docs.rango.exchange/api-integration/basic-api-single-step/api-flow
- Main API flow: https://docs.rango.exchange/api-integration/main-api-multi-step/api-flow
- Error codes: https://docs.rango.exchange/api-troubleshooting
- Supported chains and protocols: https://docs.rango.exchange/integrations
- CLI and MCP server source: https://github.com/rango-exchange/rango-cli

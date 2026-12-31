# Receiva | IFTE0007 development prototype
Single fictional INV-2027-001. The issuer models a contractual claim limited to invoice proceeds. This prototype cannot establish assignment, prove bank settlement or prevent external double financing. A 90-day £100,000 face invoice issued at £98,000 implies £2,000 gross discount, 2.0408% holding return if paid in full. No actual money moves. Shortfalls freeze full redemption for manual investigation. One whole RCV corresponds to £1 face. Only the issuer qualifies holders and attests collection. The issuer is also initially eligible. Issuer compromise and holder freezes remain risks.
## Recordings
[Watch the independent Agent check (MP4, 1:03)](./agent-review.mp4) · [Etherscan verification screenshot](evidence/verified-contract.jpg)

The second recording revisits R-001 without signing. Inspect the saved request at 00:00, compare the historical block at 00:11–00:35 (MATCH ONLY), then see STOP at 00:39–01:03. The ID is spent, the holder has zero balance and the mandate has expired. Exit 2 signals a policy stop. The saved current-state fixture is from an earlier run at 12449154, while the video queries 12449203. Both are post-redemption. The clip trims setup, crops the input area and holds selected frames for readability.

### Original redemption
[Watch or download the Sepolia redemption (MP4, 1:04)](./receiva-walkthrough.mp4)

The recording follows Account 3 through request R-001. Desktop and chat switches during the supervised review were removed for privacy. The remaining interface footage runs at normal speed in its original order, without narration or overlays. The [tool log](evidence/R-001.log) documents the off-screen Codex review.

| Time | What to verify |
| --- | --- |
| 00:00 | The eligible investor holds 10,000 RCV and submits R-001 against the recorded simulated collection. |
| 00:24–00:30 | Receiva displays the agent's proposal and reasons for proceeding. |
| 00:33 | The holder reviews R-001 and selects “Approve in MetaMask”. |
| 00:42 | Account 3 confirms the 10,000 RCV redemption in MetaMask. |
| 00:49 | The [confirmed redemption](https://sepolia.etherscan.io/tx/0xda599aae29e912118338ac4db7ed77ff079f9e9a862e6fa63eabaeaba044429a) leaves 90,000 RCV outstanding, zero in the investor wallet and £10,000 payable. Cash remains pending. |
| 00:56–01:04 | Reusing R-001 triggers a [rejection](evidence/sepolia-replay-rejection.json) before a second transaction is sent. |

## Inspect the recorded redemption offline
From the project root on Node 22 or 24, run the following without a wallet, network connection or AI account.

```sh
node agent/review.js inspect --sample
node agent/review.js proposal --sample
node agent/review.js result --sample
```

[Input](samples/R-001.json) is the historical browser snapshot for R-001. The recorded decision, human approval and result are in [the redemption record](evidence/sepolia-redemption.json). Expect PROPOSE, supply 100,000 to 90,000, holder 10,000 to zero and GBP 10,000 still payable. Compare the [R-9001 STOP](evidence/R-9001-rejection.json). After installation, run `node replay.js` and `node verify-extra.js` for consistency checks. These commands do not rerun the model.

### Input schema
- Strings: invoice, currency (GBP), note (untrusted remittance text), action (redeem), id (R- plus 1–12 digits).
- Hex strings: contract, holder and recipient (20-byte addresses), digest (32 bytes).
- Integer JSON numbers: chain (11155111), collected (whole GBP), balance and amount (whole RCV), at and expiry (Unix seconds UTC).
- Booleans: eligible, used and matched. The browser reads the contract and compares its evidence digest with the local statement. The reviewer receives that snapshot and cannot verify the bank independently.

### Live files
Without a request, the three read commands default to the labelled sample. Explicit --sample always selects the historical run. Live files under evidence/ are generated in sequence: request.json after browser submission, proposal.json after a supervised decision, approval.json after UI consent and result.json after chain confirmation. Never copy historical files into these paths. PROPOSE and STOP require a live request. A historical sample cannot sign or write a new decision.

## Reproduce
Node 22 or 24, npm install --ignore-scripts, npm test, npm start. Open http://127.0.0.1:4173 in Chrome. Only run locally, one reviewer at a time. Tests use in-memory Ganache chain 1337. Local negative cases use static calls. See evidence/local.json and evidence/gate-tests.json. These are not public receipts. Ganache may fall back to JavaScript. No keys needed.
## Remix
Copy contracts/ReceivaToken.sol into Remix. Solidity 0.8.30, Shanghai, optimizer enabled 200 runs, OpenZeppelin Contracts 5.4.0 imported via versioned npm path. Choose ReceivaToken, Browser Extension on Sepolia 11155111, value 0 ETH. Set due to the Unix seconds for the simulated past maturity (e.g. 1798761600 for 2027-01-01 UTC only when already past, or 1795996800 for 2026-11-30). Preserve compiler settings, transaction hash and contract address. This is a historical replay with issuance after simulated maturity, not a real financing timeline.
## Walkthrough
Verify deployment independently. Paste its address and load. Use issuer to issue once, qualify a second test account and transfer 10,000. Attest full simulated collection. Switch to qualified holder with test gas and reload. Read the record. Submit a unique R-number request. In supervised Codex use agent/SKILL.md from this directory. Read decision, verify intent and sign in wallet. The proposal expires after 15 minutes. Reconcile via node agent/review.js result. Re-submit the same ID to demonstrate rejection. Files under evidence include timestamped snapshots plus latest aliases. Save actual console transcripts separately. Review wallet metadata before sharing.
## Scope
Browser policy gates the supervised flow. Direct calls still require the holder signature and on-chain constraints but need no AI recommendation. The request ID prevents exact replay only. The amount ceiling is per call. The on-chain burn creates a payable, not proof of payment. No automated bank payout. The dashboard trusts the manually selected contract and local files. Test fixtures are not live AI results.
Design references: IFTE0007 seminars 3, 6 and 8 (skill, ERC-20 and evidence workflow), lecture 9 p.42, OpenZeppelin ERC20. The recorded deployment used the simulated maturity 1795996800. Both test accounts were controlled by one student. A new deployment requires changing the pinned address in agent/gate.js and corresponding tests. Use a separate working copy for new runs.


## Recorded Sepolia run
[Deployment](https://sepolia.etherscan.io/tx/0xacf40269f1af0374ea2d70d4209af93e6b1ce0f75f331e378995b178b570a84e) • [ReceivaToken](https://sepolia.etherscan.io/address/0x54224d0a73f811fd79e4db291501548ae54f85a9) • Chain 11155111

Run `node replay.js` after installation to check the preserved approvals, decoded contract events, balance changes and rejection records. This verifies consistency of saved evidence offline. It does not repeat the model inference or independently authenticate the chain. The observed wallet transactions used an intermediary. The replay checks events emitted by ReceivaToken and the signed account, rather than assuming the outer destination is the token.

| Evidence | What to check |
| --- | --- |
| [Issuance](evidence/01-issuance.jpg) | Supply and issuer balance rise to 100,000 RCV |
| [Transfer](evidence/02-transfer.jpg) | Issuer retains 90,000 RCV. Supply stays at 100,000 |
| [Redemption activity](evidence/03-redemption-activity.jpg) | R-001 burns 10,000 RCV. Investor holds zero |
| [Duplicate](evidence/04-rejection.jpg) | The interface reads the used identifier and stops before signing |
| [Review log](evidence/R-001.log) and [over-limit log](evidence/R-9001.log) | Supervised tool outputs and decisions |
| [Replay output](evidence/replay.txt) | Block numbers and transaction hashes |

The simulated cash receipt covers £90,000 outstanding face and £10,000 payable. The [receipt](evidence/sepolia-redemption.json) records a liability. The bank payment remains pending. The duplicate demonstration did not send a second transaction. The independent contract test checks the revert using a static call.

## Additional evidence and offline checks

Run `node verify-extra.js` after installation. The [raw Sepolia creation receipt](deployment-receipt.json) was obtained with eth_getTransactionReceipt via PublicNode on 30 December 2026 and its fields cross-checked with dRPC. Offline checks compare it with the deployment summary.

[R-9002](semantic-review.json) is an isolated, synthetic agent exercise using the R-001 holder and pre-burn balance, a new simulated digest and an assumed matching attestation. The remittance permits reversal. Codex inspected the request and chose STOP under [the review instructions](agent/SKILL.md). No transaction or wallet interaction occurred. At the simulated request time (expiry less 900 seconds), a hypothetical PROPOSE passes the structural gate. The actual STOP fails it. The script replays the gate decisions, not model inference. This single case does not measure accuracy.

## Independent Sepolia check added after the original recording

The [verified source](https://sepolia.etherscan.io/address/0x54224D0A73F811Fd79e4Db291501548aE54F85a9#code) matches the original deployment (Exact Match). This verifies source correspondence, not contract safety. The 64-second recording predates this enhancement. The new tool uses public Sepolia RPC with no signing key. Run from the project root after dependency installation.

- Run `node agent/check.js --history` to query block 12443953, immediately before R-001. Expect MATCH ONLY. Archive access is required.
- Run `node agent/check.js --current` to compare the historical request with the latest state. Expect STOP (exit 2) because R-001 has been used. A failure to query returns exit 1, not evidence of rejection on chain.
- Run `node agent/chain-test.js` offline to check saved comparisons and adverse cases. See [before](evidence/chain-before.json) and [after](evidence/chain-current.json). The latter is a later observation, not the redemption block.
- For a new supervised request, run `node agent/check.js --live` after inspect. A live PROPOSE independently repeats the check. Unavailable or inconsistent data stop the proposal. Compare the stored decision before proceeding. Human review and wallet confirmation remain necessary.

The reviewer checks the pinned chain and contract, hashes the statement locally and compares five contract reads at one block. A single RPC endpoint can be wrong and state can change before signing. This reviewer check cannot authenticate the bank, prevent direct contract calls or make the local proposal file tamper-proof. The recorded local R-9002 dispute is an isolated semantic test, not an on-chain attestation.

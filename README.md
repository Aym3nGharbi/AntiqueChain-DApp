![AntiqueChain banner](assets/banner.svg)

# AntiqueChain

**An educational Ethereum DApp for recording antiquities and their declared ownership history.**

![Solidity](https://img.shields.io/badge/Smart_contract-Solidity-363636?logo=solidity) ![Ethereum](https://img.shields.io/badge/Network-Ethereum-3C3C3D?logo=ethereum) ![Hardhat](https://img.shields.io/badge/Development-Hardhat-EAB308) ![Ethers.js](https://img.shields.io/badge/Web3-Ethers.js-3266CC) ![Vite](https://img.shields.io/badge/Frontend-Vite-646CFF?logo=vite&logoColor=white)

[Live demo](https://aym3ngharbi.github.io/AntiqueChain-DApp/) · [Architecture](#architecture) · [Local setup](#local-development) · [Tests](#tests) · [Limitations](#security-and-limitations)

## Overview

AntiqueChain explores how a shared Ethereum registry can record an expert's initial certification and subsequent ownership changes. Visitors can browse the registry; an expert and object owners use an Ethereum wallet to submit authorized actions. The interface is in French.

The registry records **claims about objects**. It cannot independently verify their physical authenticity or provenance.

## Key features

- **Expert registration:** the deployer is the sole expert and can register an object with its first owner and descriptive fields.
- **Ownership management:** the current owner can transfer an object, list it for a positive price or withdraw a listing.
- **Purchase and history:** a buyer sends the exact listed amount; the contract updates ownership, pays the seller and records the sale. Certification, transfers and sales appear in the object history.
- **Public browsing:** read the catalogue and object details without connecting a wallet when the configured RPC is available.
- **Wallet actions:** MetaMask signs state-changing transactions on the selected supported network.

## Application views

The following captures come from a local Hardhat network populated with demonstration data and test accounts. Object images are from The Metropolitan Museum of Art's Open Access collection.

![Local catalogue](assets/screenshots/collection.png)

*Catalogue with six demonstration records and local test-account addresses.*

![Local object detail and history](assets/screenshots/object-detail.png)

*An object detail with its certification and transfer history on the local chain.*

[Homepage](assets/screenshots/overview.png) · [Mobile layout](assets/screenshots/mobile.png)

## Architecture

```mermaid
flowchart LR
    U[Visitor or owner] --> F[Vite frontend]
    F --> E[Ethers.js]
    E -->|Read calls| R[Ethereum RPC]
    E -->|Transaction request| W[Browser wallet]
    W -->|Signed transaction| N[Hardhat Local or Sepolia]
    R --> N
    N --> C[Solidity registry]
    F -. Optional image upload in local development .-> I[Local upload service]
    I -. Pinning request .-> P[Pinata / IPFS]
```

The contract stores object fields, image and source URLs, owner addresses, prices and history **on-chain**. The images themselves remain at external URLs or IPFS gateways. The optional Pinata upload service runs separately on the developer's machine; GitHub Pages hosts the static frontend only and does not host this service.

## Smart contract

The deployment account becomes the expert. Registration checks the name and first owner; owner-only actions validate the caller and object ID. Purchases require an active listing and exact payment. State is updated before the seller payment call; a failed payment reverts the transaction. Events accompany registration, transfers, listings, withdrawals and sales.

## Technology stack

Solidity **0.8.20**, Hardhat **2.30.0**, Ethers.js **6.17.0**, Vite **5.4.21**, JavaScript, HTML and CSS. The package versions are from the lockfile; the local checks below used Node.js **22.23.5**. GitHub Pages builds with Node.js 20.

## Local development

Use a local-only test environment. Never import a Hardhat test account into a wallet used for real funds: its keys are publicly known.

1. Install dependencies and validate the project:

   ```bash
   npm ci
   npm run compile
   npm test
   npm run build
   ```

2. Start a local chain in one terminal:

   ```bash
   npm run node
   ```

3. In another terminal, deploy and populate a **fresh local** registry:

   ```bash
   npm run deploy
   npm run seed
   ```

   The deploy script updates the local-chain address in `frontend/src/deployments.json`; review that generated change before committing. The seed script requires chain ID `31337` and an empty local registry.

4. In a third terminal, run `npm run dev` and open the URL printed by Vite. Browsing uses the local RPC. To sign transactions, connect a wallet configured for `http://127.0.0.1:8545`, chain ID `31337`, using **only a disposable Hardhat test account**.

No `.env` is required for the local flow. `.env.example` documents optional Sepolia and Pinata settings; keep real secrets outside Git and out of `VITE_` variables, which are embedded in frontend builds. The optional IPFS upload requires a locally configured Pinata service and was not exercised in these checks.

## Tests

`npm test` runs **12 local Hardhat tests** covering expert and owner permissions, registration validation, invalid IDs, transfers, listings, purchases, state changes and emitted events. `npm run build` compiles the frontend. The local checks used synthetic data; no coverage percentage or professional security audit is claimed.

## Networks and deployment

The [GitHub Pages interface](https://aym3ngharbi.github.io/AntiqueChain-DApp/) is a static build configured for read-only Sepolia access without a wallet. Its availability depends on Pages and the public RPC; wallet transactions require a compatible wallet and network. The configured Sepolia contract was reachable by a read-only check, but that does not guarantee future availability or independently validate every feature.

The GitHub Actions workflow builds and deploys the frontend on pushes to `master` or manual dispatch. It does not deploy the smart contract. Local deployment and the historical Sepolia deployment are separate; this update did not send public-network transactions.

## Security and limitations

- On-chain text, addresses and transaction history are public. Do not store personal or sensitive information in the registry.
- The expert is fixed at deployment; there is no expert recovery or governance mechanism. Duplicate physical objects are not detected.
- The full catalogue is returned in one call, and on-chain strings and growing history have gas and scalability costs. External images and links can become unavailable.
- A seller contract that rejects payment can prevent a purchase. This prototype has not undergone a professional security audit.
- The optional upload service has no application-level authentication or rate limiting; keep it local and do not expose it publicly.
- Dependency advisories require review before any deployment; use the project for isolated educational work rather than production. A local `npm audit` on 10 December 2026 reported 51 advisories in the full dependency tree, including eight high and no critical; `npm audit --omit=dev` reported none. Audit results can change and do not establish the security of the built application.

## Repository structure

```text
contracts/         Solidity registry
frontend/          Vite interface, ABI, network configuration and demo images
scripts/           Local deployment, seed and optional integration scripts
data/              Demonstration records
test/              Hardhat contract tests
assets/            Portfolio banner and local screenshots
PRESENTATION.md    French academic presentation notes
```

## Acknowledgements

Academic project by Aymen Gharbi and Safa Marzouk. The six demonstration images match The Metropolitan Museum of Art's [Open Access collection API](https://metmuseum.github.io/); the museum identifies these objects as public domain. Metadata includes the relevant museum source links. No project-wide license is asserted here.

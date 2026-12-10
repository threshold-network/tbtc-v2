import assert from "node:assert/strict"
import { AsyncLocalStorage } from "node:async_hooks"
import { readFile } from "node:fs/promises"
import { createHash, generateKeyPairSync, sign } from "node:crypto"
import test, { type TestContext } from "node:test"

import { BigNumber, Wallet, utils } from "ethers"
import pg from "pg"
import type { Client as PostgreSQLClient } from "pg"

import {
  Hex,
  P2TRSignatureFraudNonceBurnEnvelope,
  P2TRSignatureFraudSignerInvocationRequest,
  P2TR_SIGNATURE_FRAUD_COMPLETE_V2_CHALLENGE_EVIDENCE_ABI_TYPE,
  P2TR_SIGNATURE_FRAUD_COMPLETE_V2_PROTOCOL,
  P2TR_SIGNATURE_FRAUD_COMPLETE_V2_PROTOCOL_ID,
  computeP2TRCompleteV2SignatureFraudChallengeIdentity,
  computeP2TRSignatureFraudSubmissionIntentID,
  getP2TRSignatureFraudPreparedTransactionType,
  recoverP2TRSignatureFraudSignedTransactionEnvelope,
} from "@keep-network/tbtc-v2.ts"

import {
  P2TRSignatureFraudCanonicalProvenanceInvalidationEvidence,
  P2TRSignatureFraudChallengeOutboxDispatcher,
  P2TRSignatureFraudChallengeOutboxEligibilitySnapshot,
  P2TRSignatureFraudChallengeOutboxRecord,
  P2TRSignatureFraudChallengeOutboxResolution,
  P2TRSignatureFraudIndependentSignerBoundaryResolution,
  P2TRSignatureFraudNonceReleaseRequest,
  P2TRSignatureFraudSignerQuarantine,
  P2TRSignatureFraudUnexpectedSignedArtifact,
  appendSignerQuarantine,
  computeP2TRSignatureFraudCanonicalCandidateDigest,
  computeP2TRSignatureFraudCanonicalEventSetHash,
  computeP2TRSignatureFraudCanonicalProvenanceFingerprint,
  computeP2TRSignatureFraudCanonicalProvenanceInvalidationEvidenceHash,
  computeP2TRSignatureFraudChallengeFeePolicyHash,
  computeP2TRSignatureFraudLegacyV4SignerBoundaryResolutionEvidenceDigest,
  computeP2TRSignatureFraudEthereumEligibilityReadSetHash,
  computeP2TRSignatureFraudNonceReleaseResolutionEvidenceDigest,
  computeP2TRSignatureFraudOutboxRecordID,
  computeP2TRSignatureFraudOutboxSeriesID,
  computeP2TRSignatureFraudSignerBoundaryResolutionEvidenceDigest,
  computeP2TRSignatureFraudLegacySignerInvocationID,
  computeP2TRSignatureFraudResolutionEvidenceDigest,
} from "../src/P2TRSignatureFraudChallengeOutbox.js"
import {
  P2TR_PRODUCTION_ACTIVATION_HANDSHAKE_SCHEMA,
  PostgresP2TRSignatureFraudOutboxActivationHandshakeProvider,
  type P2TROutboxCurrentReadinessCertificate,
  type P2TRPostgresOutboxTransactionSession,
} from "../src/PostgresP2TRSignatureFraudOutboxActivationHandshake.js"
import {
  assertP2TRProductionOutboxHandshake,
  assertP2TRProductionOutboxRevalidation,
} from "../src/P2TRProductionActivation.js"
import { normalizeOutboxRevalidation } from "../src/PostgresP2TRProductionActivationStore.js"
import {
  PostgresP2TRSignatureFraudChallengeOutboxStore,
  computeP2TRProductionSignerLaneConfigurationHash,
  type PostgresP2TRSignatureFraudChallengeOutboxStoreOptions,
} from "../src/PostgresP2TRSignatureFraudChallengeOutboxStore.js"
import type { P2TRSignatureFraudWatchtowerTransactionCoordinator } from "../src/types.js"
import { InMemoryOutboxStore } from "./InMemoryP2TRSignatureFraudChallengeOutboxStore.js"

const postgresURL = process.env.P2TR_WATCHTOWER_TEST_POSTGRES_URL
const MANIFEST_HASH = `0x${"a1".repeat(32)}`
const ETHEREUM_BLOCK_HASH = `0x${"a2".repeat(32)}`
const WALLET = new Wallet(`0x${"11".repeat(32)}`)
const SECONDARY_WALLET = new Wallet(`0x${"12".repeat(32)}`)
const { Client } = pg
const LANE_ID = "lane-a"
const SIGNER_IDENTITY = "signer-a"
const OUTBOX_PROTOCOL_ID = `0x${"a3".repeat(32)}`
const OUTBOX_IMPLEMENTATION_CODE_HASH = `0x${"a4".repeat(32)}`
const OUTBOX_MIGRATION_CHECKSUM = `0x${"a5".repeat(32)}`
const OUTBOX_LANE_OPERATOR_FINGERPRINT = `0x${"a6".repeat(32)}`
// Mirrors `MAX_SIGNED_ETHEREUM_TRANSACTION_BYTES` in the durable adapter. The
// parity oracle re-applies the same threshold in the in-memory harness so a
// capture whose `rawTransaction` exceeds this bound yields a metadata-only
// envelope on both sides.
const ESCAPED_CAPTURE_MAX_PAYLOAD_BYTES = 4_096
const CHAIN_ID = 11155111
const BRIDGE_ADDRESS = `0x${"b1".repeat(20)}`
const ROUTER_ADDRESS = `0x${"b2".repeat(20)}`
const COMPLETE_AUTHORIZATION_REGISTRY_ADDRESS = `0x${"b3".repeat(20)}`
const COMPLETE_AUTHORIZATION_REGISTRY_PROTOCOL_ID = utils.id(
  "tbtc/p2tr-pre-signing-reservation/threshold-v1"
)
const COMPLETE_RESERVATION_MODEL = utils.id(
  "tbtc/p2tr-pre-signing-policy/default-no-annex-51-seats-v1"
)
let schemaSequence = 0

const hexBuffer = (value: string): Buffer =>
  Buffer.from(value.replace(/^0x/i, ""), "hex")

// Mirrors `hexByteLength` from the in-memory double and the durable adapter's
// `MAX_SIGNED_ETHEREUM_TRANSACTION_BYTES` boundary check. Used by the parity
// oracle to detect oversized captures that must surface as a metadata-only
// envelope on both sides.
const hexByteLength = (value: string): number =>
  (value.startsWith("0x") ? value.length - 2 : value.length) / 2

const runtimeMigrationDirectory = process.env.P2TR_WATCHTOWER_RUNTIME_MIGRATIONS

type TestDatabase = {
  client: PostgreSQLClient
  schema: string
  store: PostgresP2TRSignatureFraudChallengeOutboxStore
}

type PostgresTestResources = {
  clients: Set<PostgreSQLClient>
  schemas: Set<string>
}

type CleanupAwarePostgreSQLClient = PostgreSQLClient & {
  _ended?: boolean
  _ending?: boolean
}

const postgresTestResources = new AsyncLocalStorage<PostgresTestResources>()

function postgresTest(
  name: string,
  body: (context: TestContext) => void | Promise<void>
) {
  if (postgresURL === undefined) return test.skip(name, body)
  return test(name, async (context) => {
    const resources: PostgresTestResources = {
      clients: new Set(),
      schemas: new Set(),
    }
    let bodyError: unknown
    try {
      await postgresTestResources.run(resources, () => body(context))
    } catch (error) {
      bodyError = error
    }
    let cleanupError: unknown
    try {
      await cleanupPostgresTestResources(resources)
    } catch (error) {
      cleanupError = error
    }
    if (bodyError !== undefined) throw bodyError
    if (cleanupError !== undefined) throw cleanupError
  })
}

async function cleanupPostgresTestResources(
  resources: PostgresTestResources
): Promise<void> {
  const errors: unknown[] = []
  for (const client of [...resources.clients].reverse()) {
    const cleanupAwareClient = client as CleanupAwarePostgreSQLClient
    if (cleanupAwareClient._ending || cleanupAwareClient._ended) continue
    try {
      await client.query("ROLLBACK")
    } catch {
      // The test may already have closed the client or left no transaction.
    }
    if (cleanupAwareClient._ending || cleanupAwareClient._ended) continue
    try {
      await client.end()
    } catch (error) {
      errors.push(error)
    }
  }
  if (resources.schemas.size > 0) {
    const cleanupClient = new Client({ connectionString: postgresURL })
    try {
      await cleanupClient.connect()
      for (const schema of [...resources.schemas].reverse()) {
        if (!/^p2tr_outbox_[0-9]+_[0-9]+$/.test(schema)) {
          throw new Error("Refusing to drop an unexpected test schema")
        }
        await cleanupClient.query(`DROP SCHEMA ${schema} CASCADE`)
      }
    } catch (error) {
      errors.push(error)
    } finally {
      try {
        await cleanupClient.end()
      } catch (error) {
        errors.push(error)
      }
    }
  }
  if (errors.length > 0) {
    throw new AggregateError(errors, "PostgreSQL test resource cleanup failed")
  }
}

async function createTestDatabase(
  maxActiveOutboxRecords = 1_024,
  domainChainID = CHAIN_ID,
  initialSignerConfiguration = signerConfiguration(),
  throughMigrationVersion = 18
): Promise<TestDatabase> {
  const client = new Client({ connectionString: postgresURL })
  const resources = postgresTestResources.getStore()
  if (resources === undefined) {
    throw new Error("PostgreSQL test database was opened outside postgresTest")
  }
  resources.clients.add(client)
  await client.connect()
  const schema = `p2tr_outbox_${process.pid}_${++schemaSequence}`
  await client.query(`CREATE SCHEMA ${schema}`)
  resources.schemas.add(schema)
  await client.query(`SET search_path TO ${schema}`)
  const migrations = [
    runtimeMigrationDirectory === undefined
      ? new URL("../migrations/001_p2tr_canonical_index.sql", import.meta.url)
      : new URL(
          `file://${runtimeMigrationDirectory}/001_p2tr_canonical_index.sql`
        ),
    runtimeMigrationDirectory === undefined
      ? new URL(
          "../migrations/002_p2tr_canonical_ethereum.sql",
          import.meta.url
        )
      : new URL(
          `file://${runtimeMigrationDirectory}/002_p2tr_canonical_ethereum.sql`
        ),
    new URL(
      "../migrations/003_p2tr_signature_fraud_challenge_outbox.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/004_p2tr_candidate_enqueue_retry_alerts.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/005_p2tr_deposit_binding_byte_order.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/006_p2tr_candidate_enqueue_generation_authority.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/007_p2tr_candidate_enqueue_recovery_hardening.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/008_p2tr_candidate_enqueue_challenge_series.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/009_p2tr_candidate_enqueue_capacity_authority.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/010_p2tr_candidate_enqueue_transient_retries.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/011_p2tr_candidate_enqueue_manifest_rotation_disposition.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/012_p2tr_provenance_alert_retirement.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/013_p2tr_fee_policy_feasibility.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/014_p2tr_candidate_enqueue_rotation_resolution.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/015_p2tr_candidate_enqueue_transport_exhaustion.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/016_p2tr_signer_boundary_late_artifact.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/017_p2tr_signer_boundary_nonce_finality.sql",
      import.meta.url
    ),
    new URL(
      "../migrations/018_p2tr_signed_variant_exact_gas.sql",
      import.meta.url
    ),
  ]
  for (const migration of migrations.slice(0, throughMigrationVersion)) {
    await client.query(await readFile(migration, "utf8"))
  }
  await seedCanonicalPoint(client, maxActiveOutboxRecords, domainChainID)
  await client.query("BEGIN")
  const store = createStore(client)
  await store.installSignerLaneConfiguration(initialSignerConfiguration)
  await client.query("COMMIT")
  return { client, schema, store }
}

function createStore(
  client: PostgreSQLClient,
  transactionCoordinator: Pick<
    P2TRSignatureFraudWatchtowerTransactionCoordinator,
    "runInP2TRSignatureFraudWatchtowerTransaction"
  > & {
    isP2TRSignatureFraudWatchtowerTransactionActive(): boolean
    readP2TRSignatureFraudWatchtowerRetryableTransactionSQLState(
      error: unknown
    ): string | undefined
    isP2TRSignatureFraudWatchtowerTransactionOutcomeUnknown(
      error: unknown
    ): boolean
  } = {
    runInP2TRSignatureFraudWatchtowerTransaction: (operation) => operation(),
    isP2TRSignatureFraudWatchtowerTransactionActive: () => false,
    readP2TRSignatureFraudWatchtowerRetryableTransactionSQLState: () =>
      undefined,
    isP2TRSignatureFraudWatchtowerTransactionOutcomeUnknown: () => false,
  },
  assertTransactionSession: () => void = () => undefined,
  loadEligibilitySnapshot: () => Promise<P2TRSignatureFraudChallengeOutboxEligibilitySnapshot> = async () => {
    throw new Error(
      "Eligibility loading is outside this adapter integration test"
    )
  },
  assertIndependentSignerBoundaryResolution: PostgresP2TRSignatureFraudChallengeOutboxStoreOptions["assertIndependentSignerBoundaryResolution"] = () =>
    true
) {
  return new PostgresP2TRSignatureFraudChallengeOutboxStore({
    storeID: "postgres.integration",
    session: client,
    transactionCoordinator,
    assertTransactionSession,
    broadcastProviderID: "broadcast.integration",
    assertIndependentNonceReleaseResolution: () => true as const,
    assertIndependentSignerBoundaryResolution,
    lockAndAssertCurrentCanonicalProvenance: async (session, binding) => {
      await session.query("SELECT pg_advisory_xact_lock_shared(7142001)")
      const result = await session.query<{ current: boolean }>(
        `SELECT EXISTS (
           SELECT 1
             FROM p2tr_signature_fraud_challenge_outbox
            WHERE record_id = decode($1, 'hex')
              AND observation_id = decode($2, 'hex')
              AND bridge_challenge_key = decode($3, 'hex')
              AND bitcoin_tx_hash = decode($4, 'hex')
              AND bitcoin_wtxid = decode($5, 'hex')
              AND bitcoin_input_index = $6
              AND bitcoin_block_hash = decode($7, 'hex')
              AND bitcoin_block_height = $8
              AND canonical_provenance_fingerprint = decode($9, 'hex')
              AND canonical_candidate_provenance_generation = $10
              AND canonical_input_index = $6
              AND canonical_funding_block_hash = decode($11, 'hex')
              AND canonical_funding_txid = decode($12, 'hex')
              AND canonical_funding_vout = $13
              AND canonical_binding_ethereum_block_number = $14
              AND canonical_binding_ethereum_block_hash = decode($15, 'hex')
              AND provenance_invalidation_id IS NULL
         ) AS current`,
        [
          binding.recordID.slice(2),
          binding.observationID.slice(2),
          binding.bridgeChallengeKey.slice(2),
          binding.candidate.txid.slice(2),
          binding.candidate.wtxid.slice(2),
          binding.candidate.inputIndex,
          binding.candidate.blockHash.slice(2),
          binding.candidate.blockHeight,
          binding.provenance.provenanceFingerprint.slice(2),
          binding.provenance.candidateProvenanceGeneration,
          binding.provenance.fundingBlockHash.slice(2),
          binding.provenance.fundingTxid.slice(2),
          binding.provenance.fundingVout,
          binding.provenance.bindingEthereumBlockNumber,
          binding.provenance.bindingEthereumBlockHash.slice(2),
        ]
      )
      return result.rows[0].current
    },
    lockAndAssertCanonicalProvenanceInvalidation: async (session) => {
      await session.query("SELECT pg_advisory_xact_lock(7142001)")
    },
    loadEligibilitySnapshot,
  })
}

function createManagedStore(
  client: PostgreSQLClient,
  snapshot: P2TRSignatureFraudChallengeOutboxEligibilitySnapshot,
  assertIndependentSignerBoundaryResolution?: PostgresP2TRSignatureFraudChallengeOutboxStoreOptions["assertIndependentSignerBoundaryResolution"],
  // `serializable` runs each transaction at the production coordinator's
  // isolation level, which reports a rolled-back serialization failure or
  // deadlock as retryable. `beforeCommit` runs once each transaction's work is
  // done, while it still holds every lock it took.
  transactionOptions: {
    serializable?: boolean
    beforeCommit?: () => Promise<void>
  } = {}
) {
  const transaction = new AsyncLocalStorage<boolean>()
  const rolledBack = new WeakSet<object>()
  const coordinator = {
    isP2TRSignatureFraudWatchtowerTransactionActive(): boolean {
      return transaction.getStore() === true
    },
    readP2TRSignatureFraudWatchtowerRetryableTransactionSQLState(
      error: unknown
    ): string | undefined {
      if (
        transactionOptions.serializable !== true ||
        typeof error !== "object" ||
        error === null ||
        !rolledBack.has(error)
      ) {
        return undefined
      }
      const { code } = error as { code?: unknown }
      return code === "40001" || code === "40P01" ? code : undefined
    },
    isP2TRSignatureFraudWatchtowerTransactionOutcomeUnknown(): boolean {
      return false
    },
    async runInP2TRSignatureFraudWatchtowerTransaction<T>(
      operation: () => Promise<T>
    ): Promise<T> {
      if (transaction.getStore() === true) return operation()
      await client.query(
        transactionOptions.serializable === true
          ? "BEGIN ISOLATION LEVEL SERIALIZABLE"
          : "BEGIN"
      )
      try {
        const result = await transaction.run(true, operation)
        await transactionOptions.beforeCommit?.()
        await client.query("COMMIT")
        return result
      } catch (error) {
        await client.query("ROLLBACK")
        if (typeof error === "object" && error !== null) rolledBack.add(error)
        throw error
      }
    },
  }
  return createStore(
    client,
    coordinator,
    () => {
      if (transaction.getStore() !== true) {
        throw new Error("PostgreSQL session is outside its minted transaction")
      }
    },
    async () => snapshot,
    assertIndependentSignerBoundaryResolution
  )
}

function eligibilitySnapshotFor(
  record: P2TRSignatureFraudChallengeOutboxRecord
): P2TRSignatureFraudChallengeOutboxEligibilitySnapshot {
  return {
    challengeRecord: {
      observationID: record.intent.observationID,
      status: "observed",
      submissionAttempts: 0,
      challengeBroadcastReconciliationAttempts: 0,
    },
  } as P2TRSignatureFraudChallengeOutboxEligibilitySnapshot
}

async function seedCanonicalPoint(
  client: PostgreSQLClient,
  maxActiveOutboxRecords: number,
  domainChainID: number
): Promise<void> {
  const zero = Buffer.alloc(32)
  const blockHash = Buffer.from(ETHEREUM_BLOCK_HASH.slice(2), "hex")
  await client.query(
    `SELECT p2tr_assert_complete_authorization_domain($1, $2, $3)`,
    [
      hexBuffer(P2TR_SIGNATURE_FRAUD_COMPLETE_V2_PROTOCOL_ID),
      domainChainID,
      hexBuffer(BRIDGE_ADDRESS),
    ]
  )
  await client.query(
    `INSERT INTO p2tr_ethereum_blocks (
        block_number, block_hash, parent_hash, block_timestamp,
        transactions_root, receipts_root,
        transaction_hashes, transaction_digest, transaction_count,
        receipt_digest, receipt_count, log_digest, log_count,
        required_event_digest, block_required_event_count, history_root,
        required_event_count, cumulative_block_count,
        cumulative_transaction_count, cumulative_receipt_count,
        cumulative_log_count
     ) VALUES (
        500, $1, $2, 1, $2, $2, '[]'::jsonb, $2, 0, $2, 0, $2, 0, $2, 0,
        $2, 0, 1, 0, 0, 0
     )`,
    [blockHash, zero]
  )
  await client.query(
    `INSERT INTO p2tr_ethereum_cursor (
        singleton, store_id, chain_id, configuration_fingerprint,
        descriptor_set_hash, scan_start_block, checkpoint_block_number,
        checkpoint_block_hash, current_block_number, current_block_hash,
        generation, journal_block_count, journal_event_count,
        coverage_block_count, coverage_transaction_count,
        coverage_receipt_count, coverage_log_count
     ) VALUES (
        true, 'ethereum.integration', $1, $2, $2, 500, 499, $2,
        500, $3, 1, 1, 0, 1, 0, 0, 0
     )`,
    [CHAIN_ID, zero, blockHash]
  )
  await client.query(
    `INSERT INTO p2tr_watchtower_activation_manifest (
        singleton, activation_sequence, manifest_hash,
        trusted_signer_key_hash, payload, envelope
     ) VALUES (true, 1, $1, $2, $3::jsonb, '{}'::jsonb)`,
    [
      Buffer.from(MANIFEST_HASH.slice(2), "hex"),
      zero,
      JSON.stringify({
        ethereum: { chainID: CHAIN_ID },
        outbox: {
          maxActiveOutboxRecords,
          routerAddress: ROUTER_ADDRESS,
        },
      }),
    ]
  )
}

/**
 * The deployment-owned lane binding the handshake compares the configuration
 * row against. It mirrors `signerConfiguration()` exactly, so a test that wants
 * a mismatch overrides one field.
 */
function boundSenderLane(
  overrides: Partial<{
    chainID: number
    signerIdentity: string
    sender: string
    policyHash: string
    signerCodeHash: string
    configurationHash: string
  }> = {}
) {
  const configuration = signerConfiguration()
  return {
    laneID: LANE_ID,
    trustDomainID: "signer.trust.integration",
    operatorFingerprint: OUTBOX_LANE_OPERATOR_FINGERPRINT,
    chainID: CHAIN_ID,
    signerIdentity: SIGNER_IDENTITY,
    sender: WALLET.address.toLowerCase(),
    policyHash: configuration.policyHash,
    signerCodeHash: configuration.signerCodeHash,
    configurationHash: configuration.configurationHash,
    ...overrides,
  }
}

function signerConfiguration(
  manifestHash = MANIFEST_HASH,
  policyHash = feePolicy(manifestHash).policyHash
) {
  const withoutHash = {
    activationManifestHash: manifestHash,
    chainID: CHAIN_ID,
    policyHash,
    challengeValueWei: "1234",
    laneID: LANE_ID,
    signerIdentity: SIGNER_IDENTITY,
    sender: WALLET.address,
    maxGasLimit: "100000",
    maxFeePerGas: "100",
    maxPriorityFeePerGas: "10",
    maxTotalFeeWei: "100000000",
    minimumReplacementFeeBumpBps: 1000,
    signerCodeHash: `0x${"a3".repeat(32)}`,
  }
  return {
    ...withoutHash,
    configurationHash:
      computeP2TRProductionSignerLaneConfigurationHash(withoutHash),
    configuredAtUnixMs: 1_000,
  }
}

function secondarySignerConfiguration(
  overrides: Partial<{
    chainID: number
    laneID: string
    signerIdentity: string
    configuredAtUnixMs: number
    policyHash: string
  }> = {}
) {
  const withoutHash = {
    activationManifestHash: MANIFEST_HASH,
    chainID: overrides.chainID ?? CHAIN_ID,
    policyHash: overrides.policyHash ?? feePolicy().policyHash,
    challengeValueWei: "1234",
    laneID: overrides.laneID ?? "lane-b",
    signerIdentity: overrides.signerIdentity ?? "signer-b",
    sender: SECONDARY_WALLET.address,
    maxGasLimit: "1000000",
    maxFeePerGas: "100",
    maxPriorityFeePerGas: "10",
    maxTotalFeeWei: "100000000",
    minimumReplacementFeeBumpBps: 1000,
    signerCodeHash: `0x${"a8".repeat(32)}`,
  }
  return {
    ...withoutHash,
    configurationHash:
      computeP2TRProductionSignerLaneConfigurationHash(withoutHash),
    configuredAtUnixMs: overrides.configuredAtUnixMs ?? 1_001,
  }
}

function feePolicy(manifestHash = MANIFEST_HASH, includeSecondaryLane = false) {
  const withoutHash = {
    activationManifestHash: manifestHash,
    chainID: CHAIN_ID,
    challengeValueWei: "1234",
    lanes: [
      {
        laneID: LANE_ID,
        signerIdentity: SIGNER_IDENTITY,
        sender: WALLET.address,
        maxGasLimit: "100000",
        maxFeePerGas: "100",
        maxPriorityFeePerGas: "10",
        maxTotalFeeWei: "100000000",
        minimumReplacementFeeBumpBps: 1000,
      },
      ...(includeSecondaryLane
        ? [
            {
              laneID: "lane-b",
              signerIdentity: "signer-b",
              sender: SECONDARY_WALLET.address,
              maxGasLimit: "1000000",
              maxFeePerGas: "100",
              maxPriorityFeePerGas: "10",
              maxTotalFeeWei: "100000000",
              minimumReplacementFeeBumpBps: 1000,
            },
          ]
        : []),
    ],
  }
  return {
    ...withoutHash,
    policyHash: computeP2TRSignatureFraudChallengeFeePolicyHash(withoutHash),
  }
}

function outboxRecord(seed: number): P2TRSignatureFraudChallengeOutboxRecord {
  const hex = (offset: number) =>
    `0x${((seed + offset) % 255).toString(16).padStart(2, "0").repeat(32)}`
  const walletID = hex(3)
  const sighash = hex(5)
  const signatureNonceX = hex(22)
  const signatureScalar = hex(23)
  const bridgeChallengeIdentity =
    computeP2TRCompleteV2SignatureFraudChallengeIdentity({
      domainChainID: CHAIN_ID,
      bridgeAddress: BRIDGE_ADDRESS,
      walletID,
      signingKey: walletID,
      sighash,
    })
  const challengePayload = utils.defaultAbiCoder.encode(
    [P2TR_SIGNATURE_FRAUD_COMPLETE_V2_CHALLENGE_EVIDENCE_ABI_TYPE],
    [
      {
        walletID,
        signingKey: walletID,
        bindingTxHash: `0x${"00".repeat(32)}`,
        bindingOutputIndex: 0,
        sighash,
        nonceX: signatureNonceX,
        signatureScalar,
      },
    ]
  )
  const calldata = new utils.Interface([
    "function processP2TRSignatureFraudChallenge(uint8 action, bytes payload, uint32[] walletMembersIDs)",
  ]).encodeFunctionData("processP2TRSignatureFraudChallenge", [
    0,
    challengePayload,
    [],
  ])
  const intentWithoutID = {
    protocol: P2TR_SIGNATURE_FRAUD_COMPLETE_V2_PROTOCOL,
    evidenceProtocolID: Hex.from(P2TR_SIGNATURE_FRAUD_COMPLETE_V2_PROTOCOL_ID),
    observationID: bridgeChallengeIdentity,
    inputIndex: 0,
    bridgeChallengeKey: bridgeChallengeIdentity,
    walletID: Hex.from(walletID),
    signingKey: Hex.from(walletID),
    bindingTxHash: Hex.from(`0x${"00".repeat(32)}`),
    bindingOutputIndex: 0,
    bridgeChallengeIdentity,
    sighash: Hex.from(sighash),
    nonceX: Hex.from(signatureNonceX),
    signatureScalar: Hex.from(signatureScalar),
    domainChainID: CHAIN_ID,
    chainID: CHAIN_ID,
    bridgeAddress: BRIDGE_ADDRESS,
    routerAddress: ROUTER_ADDRESS,
    calldata,
    value: "1234",
  }
  const intent = {
    ...intentWithoutID,
    intentID: computeP2TRSignatureFraudSubmissionIntentID(intentWithoutID),
  }
  const candidate = {
    txid: hex(6),
    wtxid: hex(7),
    inputIndex: 0,
    blockHash: hex(8),
    blockHeight: 100,
  }
  const provenanceWithoutFingerprint = {
    journalStoreID: "canonical.integration",
    descriptorSetHash: hex(9),
    throughBlockNumber: 500,
    throughBlockHash: ETHEREUM_BLOCK_HASH,
    historyRoot: hex(10),
    eventSetHash: computeP2TRSignatureFraudCanonicalEventSetHash([hex(11)]),
    eventCount: 1,
    challengeKey: intent.bridgeChallengeKey.toPrefixedString(),
    candidateDigest: computeP2TRSignatureFraudCanonicalCandidateDigest(
      candidate,
      intent.observationID
    ),
    readinessCertificateID: hex(12),
    readinessCertificateGeneration: 1,
    candidateProvenanceGeneration: 1,
    inputBindingKind: "registered-wallet-output" as const,
    inputBindingSourceEventID: hex(11),
    inputIndex: 0,
    fundingBlockHash: hex(13),
    fundingTxid: hex(14),
    fundingVout: 0,
    inputWalletID: intent.walletID.toPrefixedString(),
    inputOutputKey: intent.walletID.toPrefixedString(),
    bindingEthereumBlockNumber: 499,
    bindingEthereumBlockHash: hex(15),
    manifestHash: MANIFEST_HASH,
  }
  return {
    seriesID: hex(16),
    recordID: hex(17),
    intent,
    evidenceCheckpoint: {
      confirmedSourceComplete: true,
      bitcoinTxHash: candidate.txid,
      bitcoinWitnessTxHash: candidate.wtxid,
      bitcoinInputIndex: candidate.inputIndex,
      bitcoinBlockHash: candidate.blockHash,
      bitcoinBlockHeight: candidate.blockHeight,
      bitcoinCursorBlockHash: hex(18),
      bitcoinCursorBlockHeight: 120,
      ethereumLifecycleBlockHash: ETHEREUM_BLOCK_HASH,
      ethereumLifecycleBlockNumber: 500,
      activationManifest: {
        manifestHash: MANIFEST_HASH,
        routerCodeHash: hex(19),
        routerProtocolID: P2TR_SIGNATURE_FRAUD_COMPLETE_V2_PROTOCOL_ID,
        routerDomainChainID: CHAIN_ID,
        completeAuthorizationRegistryAddress:
          COMPLETE_AUTHORIZATION_REGISTRY_ADDRESS,
        completeAuthorizationRegistryCodeHash: hex(20),
        completeAuthorizationRegistryProtocolID:
          COMPLETE_AUTHORIZATION_REGISTRY_PROTOCOL_ID,
        completeReservationModel: COMPLETE_RESERVATION_MODEL,
      },
      submittedEventScanFromBlock: 50,
    },
    canonicalEthereumEligibility: {
      readAtBlockNumber: 500,
      readAtBlockHash: ETHEREUM_BLOCK_HASH,
      chainID: CHAIN_ID,
      routerAddress: intent.routerAddress,
      routerCodeHash: hex(19),
      routerProtocolID: P2TR_SIGNATURE_FRAUD_COMPLETE_V2_PROTOCOL_ID,
      routerDomainChainID: CHAIN_ID,
      routerBridgeAddress: intent.bridgeAddress,
      routerChallengeKey: intent.bridgeChallengeKey.toPrefixedString(),
      routerChallengeAbsent: true,
      fraudChallengeDepositAmount: "1234",
      completeAuthorizationRegistryAddress:
        COMPLETE_AUTHORIZATION_REGISTRY_ADDRESS,
      completeAuthorizationRegistryCodeHash: hex(20),
      completeAuthorizationRegistryProtocolID:
        COMPLETE_AUTHORIZATION_REGISTRY_PROTOCOL_ID,
      completeReservationModel: COMPLETE_RESERVATION_MODEL,
      completeChallengeIdentity:
        intent.bridgeChallengeIdentity.toPrefixedString(),
      completeWalletID: intent.walletID.toPrefixedString(),
      completeExactChallengeAuthorizationAbsent: true,
      completeExactTransactionAuthorizationAbsent: true,
      completeWalletReservationActive: false,
      walletChallengeable: true,
      canonicalProofBacklogComplete: true,
      activationManifestHash: MANIFEST_HASH,
      readSetHash: hex(21),
    },
    canonicalProvenance: {
      ...provenanceWithoutFingerprint,
      provenanceFingerprint:
        computeP2TRSignatureFraudCanonicalProvenanceFingerprint(
          provenanceWithoutFingerprint
        ),
    },
    feePolicyManifest: feePolicy(),
    status: "queued",
    version: 0,
    generation: 0,
    generationTrigger: { kind: "initial" },
    createdAtUnixMs: 1_000,
    updatedAtUnixMs: 1_000,
    preparationAttempts: 0,
    broadcastAttempts: 0,
    reconciliationAttempts: 0,
  }
}

function sdkObservedOutboxRecord(
  seed: number,
  occurrenceID: string
): P2TRSignatureFraudChallengeOutboxRecord {
  const record = outboxRecord(seed)
  const { intentID: _intentID, ...baseIntent } = record.intent
  const intentWithoutID = {
    ...baseIntent,
    observationID: record.intent.bridgeChallengeKey,
  }
  const intent = {
    ...intentWithoutID,
    intentID: computeP2TRSignatureFraudSubmissionIntentID(intentWithoutID),
  }
  const candidate = {
    txid: record.evidenceCheckpoint.bitcoinTxHash,
    wtxid: record.evidenceCheckpoint.bitcoinWitnessTxHash,
    inputIndex: record.evidenceCheckpoint.bitcoinInputIndex,
    blockHash: record.evidenceCheckpoint.bitcoinBlockHash,
    blockHeight: record.evidenceCheckpoint.bitcoinBlockHeight,
  }
  const { provenanceFingerprint: _provenanceFingerprint, ...baseProvenance } =
    record.canonicalProvenance
  const provenanceWithoutFingerprint = {
    ...baseProvenance,
    candidateDigest: computeP2TRSignatureFraudCanonicalCandidateDigest(
      candidate,
      occurrenceID
    ),
  }
  const canonicalProvenance = {
    ...provenanceWithoutFingerprint,
    provenanceFingerprint:
      computeP2TRSignatureFraudCanonicalProvenanceFingerprint(
        provenanceWithoutFingerprint
      ),
  }
  const seriesID = computeP2TRSignatureFraudOutboxSeriesID(intent)
  return {
    ...record,
    seriesID,
    recordID: computeP2TRSignatureFraudOutboxRecordID(
      intent,
      record.generation,
      record.evidenceCheckpoint,
      record.canonicalEthereumEligibility,
      canonicalProvenance,
      record.feePolicyManifest,
      record.generationTrigger
    ),
    intent,
    canonicalProvenance,
  }
}

function outboxRecordForManifest(
  seed: number,
  manifestHash: string
): P2TRSignatureFraudChallengeOutboxRecord {
  const record = outboxRecord(seed)
  const { readSetHash: _readSetHash, ...eligibilityWithoutReadSetHash } =
    record.canonicalEthereumEligibility
  const eligibilityWithoutHash = {
    ...eligibilityWithoutReadSetHash,
    activationManifestHash: manifestHash,
  }
  const {
    provenanceFingerprint: _provenanceFingerprint,
    ...provenanceWithoutFingerprint
  } = record.canonicalProvenance
  const nextProvenanceWithoutFingerprint = {
    ...provenanceWithoutFingerprint,
    manifestHash,
  }
  return {
    ...record,
    evidenceCheckpoint: {
      ...record.evidenceCheckpoint,
      activationManifest: {
        ...record.evidenceCheckpoint.activationManifest,
        manifestHash,
      },
    },
    canonicalEthereumEligibility: {
      ...eligibilityWithoutHash,
      readSetHash: computeP2TRSignatureFraudEthereumEligibilityReadSetHash(
        eligibilityWithoutHash
      ),
    },
    canonicalProvenance: {
      ...nextProvenanceWithoutFingerprint,
      provenanceFingerprint:
        computeP2TRSignatureFraudCanonicalProvenanceFingerprint(
          nextProvenanceWithoutFingerprint
        ),
    },
    feePolicyManifest: feePolicy(manifestHash),
  }
}

function depositBoundOutboxRecord(
  seed: number
): P2TRSignatureFraudChallengeOutboxRecord {
  const record = outboxRecord(seed)
  const signingKey = Hex.from(`0x${"f1".repeat(32)}`)
  const fundingTxid = `0x${Buffer.from(
    Array.from({ length: 32 }, (_, index) => (seed + index) % 256)
  ).toString("hex")}`
  const bindingTxHash = Hex.from(
    `0x${Buffer.from(fundingTxid.slice(2), "hex").reverse().toString("hex")}`
  )
  const bridgeChallengeIdentity =
    computeP2TRCompleteV2SignatureFraudChallengeIdentity({
      domainChainID: CHAIN_ID,
      bridgeAddress: BRIDGE_ADDRESS,
      walletID: record.intent.walletID,
      signingKey,
      sighash: record.intent.sighash,
    })
  const challengePayload = utils.defaultAbiCoder.encode(
    [P2TR_SIGNATURE_FRAUD_COMPLETE_V2_CHALLENGE_EVIDENCE_ABI_TYPE],
    [
      {
        walletID: record.intent.walletID.toPrefixedString(),
        signingKey: signingKey.toPrefixedString(),
        bindingTxHash: bindingTxHash.toPrefixedString(),
        bindingOutputIndex: 1,
        sighash: record.intent.sighash.toPrefixedString(),
        nonceX: record.intent.nonceX.toPrefixedString(),
        signatureScalar: record.intent.signatureScalar.toPrefixedString(),
      },
    ]
  )
  const calldata = new utils.Interface([
    "function processP2TRSignatureFraudChallenge(uint8 action, bytes payload, uint32[] walletMembersIDs)",
  ]).encodeFunctionData("processP2TRSignatureFraudChallenge", [
    0,
    challengePayload,
    [],
  ])
  const intentWithoutID = {
    ...record.intent,
    observationID: bridgeChallengeIdentity,
    signingKey,
    bindingTxHash,
    bindingOutputIndex: 1,
    bridgeChallengeKey: bridgeChallengeIdentity,
    bridgeChallengeIdentity,
    calldata,
  }
  const intent = {
    ...intentWithoutID,
    intentID: computeP2TRSignatureFraudSubmissionIntentID(intentWithoutID),
  }
  const { provenanceFingerprint: _oldProvenanceFingerprint, ...oldProvenance } =
    record.canonicalProvenance
  const provenanceWithoutFingerprint = {
    ...oldProvenance,
    challengeKey: bridgeChallengeIdentity.toPrefixedString(),
    candidateDigest: computeP2TRSignatureFraudCanonicalCandidateDigest(
      {
        txid: record.evidenceCheckpoint.bitcoinTxHash,
        wtxid: record.evidenceCheckpoint.bitcoinWitnessTxHash,
        inputIndex: record.evidenceCheckpoint.bitcoinInputIndex,
        blockHash: record.evidenceCheckpoint.bitcoinBlockHash,
        blockHeight: record.evidenceCheckpoint.bitcoinBlockHeight,
      },
      bridgeChallengeIdentity
    ),
    inputBindingKind: "deposit-binding" as const,
    fundingTxid,
    fundingVout: 1,
    inputOutputKey: signingKey.toPrefixedString(),
  }
  const eligibilityWithoutHash = {
    ...record.canonicalEthereumEligibility,
    routerChallengeKey: bridgeChallengeIdentity.toPrefixedString(),
    completeChallengeIdentity: bridgeChallengeIdentity.toPrefixedString(),
  }
  return {
    ...record,
    intent,
    canonicalEthereumEligibility: {
      ...eligibilityWithoutHash,
      readSetHash: computeP2TRSignatureFraudEthereumEligibilityReadSetHash(
        eligibilityWithoutHash
      ),
    },
    canonicalProvenance: {
      ...provenanceWithoutFingerprint,
      provenanceFingerprint:
        computeP2TRSignatureFraudCanonicalProvenanceFingerprint(
          provenanceWithoutFingerprint
        ),
    },
  }
}

async function begin(client: PostgreSQLClient): Promise<void> {
  await client.query("BEGIN")
}

async function beginSerializable(client: PostgreSQLClient): Promise<void> {
  await client.query("BEGIN ISOLATION LEVEL SERIALIZABLE")
}

async function commit(client: PostgreSQLClient): Promise<void> {
  await client.query("COMMIT")
}

async function openSchemaClient(schema: string): Promise<PostgreSQLClient> {
  const client = new Client({ connectionString: postgresURL })
  const resources = postgresTestResources.getStore()
  if (resources === undefined || !resources.schemas.has(schema)) {
    throw new Error("PostgreSQL schema client was opened outside postgresTest")
  }
  resources.clients.add(client)
  await client.connect()
  await client.query(`SET search_path TO ${schema}`)
  return client
}

async function insertRecord(
  database: TestDatabase,
  record: P2TRSignatureFraudChallengeOutboxRecord
): Promise<void> {
  await begin(database.client)
  await database.store.insertGenerationIfAbsent(record)
  await commit(database.client)
}

function selectedRecord(
  current: P2TRSignatureFraudChallengeOutboxRecord,
  now = 1_100
): P2TRSignatureFraudChallengeOutboxRecord {
  return {
    ...current,
    status: "preparing",
    version: current.version + 1,
    updatedAtUnixMs: now,
    preparationAttempts: current.preparationAttempts + 1,
    preparationLease: { owner: "worker.integration", expiresAtUnixMs: 10_000 },
    preparationSender: WALLET.address,
    selectedLaneID: LANE_ID,
    selectedSignerIdentity: SIGNER_IDENTITY,
  }
}

function reservedRecord(
  current: P2TRSignatureFraudChallengeOutboxRecord,
  now = 1_200
): P2TRSignatureFraudChallengeOutboxRecord {
  return {
    ...current,
    version: current.version + 1,
    updatedAtUnixMs: now,
    reservedNonce: {
      reservationID: Hex.from(`0x${"d1".repeat(32)}`),
      outboxRecordID: Hex.from(current.recordID),
      intentID: current.intent.intentID,
      generation: current.generation,
      laneID: LANE_ID,
      signerIdentity: SIGNER_IDENTITY,
      sender: WALLET.address,
      nonce: 7,
      // The durable nonce guard requires a bound reservation epoch; it is the
      // preparation attempt the reservation was minted for.
      reservationEpoch: current.preparationAttempts,
      bindingSignature: `0x${"01".repeat(65)}`,
    },
    nonceReservedAtUnixMs: now,
  }
}

async function advanceToReservation(
  database: TestDatabase,
  initial: P2TRSignatureFraudChallengeOutboxRecord
): Promise<P2TRSignatureFraudChallengeOutboxRecord> {
  await begin(database.client)
  let current = (await database.store.get(initial.recordID))!
  const selected = selectedRecord(current)
  assert.equal(
    await database.store.compareAndSwap(
      current.recordID,
      current.version,
      selected
    ),
    true
  )
  current = selected
  const reserved = reservedRecord(current)
  assert.equal(
    await database.store.compareAndSwap(
      current.recordID,
      current.version,
      reserved
    ),
    true
  )
  await commit(database.client)
  return reserved
}

async function createPendingNonceRelease(
  database: TestDatabase,
  seed: number
): Promise<P2TRSignatureFraudNonceReleaseRequest> {
  const initial = outboxRecord(seed)
  await insertRecord(database, initial)
  const reserved = await advanceToReservation(database, initial)
  const voidedAtUnixMs = 1_300
  const voided: P2TRSignatureFraudChallengeOutboxRecord = {
    ...reserved,
    status: "queued",
    version: reserved.version + 1,
    preparationLease: undefined,
    preparationSender: undefined,
    selectedLaneID: undefined,
    selectedSignerIdentity: undefined,
    reservedNonce: undefined,
    nonceReservedAtUnixMs: undefined,
    voidedNonceReservations: [
      {
        reservation: reserved.reservedNonce!,
        voidedAtUnixMs,
        reasonCode: "reservation-expired",
        reason: "test restart recovery",
        evidenceDigest: `0x${"f5".repeat(32)}`,
      },
    ],
    updatedAtUnixMs: voidedAtUnixMs,
    lastError: "test restart recovery",
  }
  await begin(database.client)
  assert.equal(
    await database.store.compareAndSwap(
      reserved.recordID,
      reserved.version,
      voided
    ),
    true
  )
  await commit(database.client)
  const pending = await database.store.listPendingNonceReleases({ limit: 10 })
  assert.equal(pending.requests.length, 1)
  return pending.requests[0]
}

function invalidationEvidence(
  record: P2TRSignatureFraudChallengeOutboxRecord
): P2TRSignatureFraudCanonicalProvenanceInvalidationEvidence {
  const withoutHash = {
    provenanceTombstoneID: `0x${"e1".repeat(32)}`,
    candidate: {
      txid: record.evidenceCheckpoint.bitcoinTxHash,
      wtxid: record.evidenceCheckpoint.bitcoinWitnessTxHash,
      inputIndex: record.evidenceCheckpoint.bitcoinInputIndex,
      blockHash: record.evidenceCheckpoint.bitcoinBlockHash,
      blockHeight: record.evidenceCheckpoint.bitcoinBlockHeight,
    },
    observationID: record.intent.observationID.toPrefixedString(),
    candidateDigest: record.canonicalProvenance.candidateDigest,
    candidateProvenanceGeneration:
      record.canonicalProvenance.candidateProvenanceGeneration,
    provenanceFingerprint: record.canonicalProvenance.provenanceFingerprint,
    manifestHash: record.canonicalProvenance.manifestHash,
    ethereumRollbackBlockHash: `0x${"e2".repeat(32)}`,
    ethereumRollbackBlockNumber: 501,
    provenanceInvalidationSequence: 1,
    invalidatedAtUnixMs: 2_000,
    reason: "canonical funding occurrence was rolled back",
  }
  return {
    ...withoutHash,
    evidenceHash:
      computeP2TRSignatureFraudCanonicalProvenanceInvalidationEvidenceHash(
        withoutHash
      ),
  }
}

function activationProvider(
  client: PostgreSQLClient,
  now: () => number,
  manifestHash = MANIFEST_HASH,
  readCurrentReadinessCertificate:
    | (() => Promise<P2TROutboxCurrentReadinessCertificate | undefined>)
    | null = async () => ({
    certificateID: `0x${"e3".repeat(32)}`,
    certificateGeneration: 1,
    manifestHash,
    ethereumPoint: {
      blockNumber: 500,
      blockHash: ETHEREUM_BLOCK_HASH,
    },
  }),
  senderLanes = [boundSenderLane()],
  maxRecoveryBacklog = 0
) {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519")
  const publicDer = publicKey.export({ type: "spki", format: "der" })
  return new PostgresP2TRSignatureFraudOutboxActivationHandshakeProvider({
    storeID: "postgres.integration",
    session: client,
    assertTransactionSession: () => undefined,
    keyProvider: {
      signerPublicKeySpki: publicDer.toString("base64"),
      signP2TRActivationPayload: async (bytes) => sign(null, bytes, privateKey),
    },
    activationBinding: {
      protocolID: OUTBOX_PROTOCOL_ID,
      sender: WALLET.address,
      routerAddress: ROUTER_ADDRESS,
      implementationCodeHash: OUTBOX_IMPLEMENTATION_CODE_HASH,
      preparedTransactionPersistence: "durable-before-broadcast",
      replacementPolicy: "append-only-same-intent-fee-bump-v1",
      migrationVersion: 3,
      migrationChecksum: OUTBOX_MIGRATION_CHECKSUM,
      maxRecoveryBacklog,
      senderLanes,
    },
    ...(readCurrentReadinessCertificate === null
      ? {}
      : { readCurrentReadinessCertificate }),
    now,
  })
}

/** The manifest half of the gate's assertion, bound to the sampled catalog. */
function outboxManifest(databaseConstraintHash: string) {
  return {
    storeID: "postgres.integration",
    protocolID: OUTBOX_PROTOCOL_ID,
    sender: WALLET.address,
    routerAddress: ROUTER_ADDRESS,
    implementationCodeHash: OUTBOX_IMPLEMENTATION_CODE_HASH,
    databaseConstraintHash,
    attestationSignerKeyHash: `0x${"a7".repeat(32)}`,
    handshakeEndpointFingerprint: `0x${"a8".repeat(32)}`,
    handshakeOperatorFingerprint: `0x${"a9".repeat(32)}`,
    signerTrustDomainID: "signer.trust.integration",
    broadcastTrustDomainID: "broadcast.trust.integration",
    reconciliationTrustDomainID: "reconciliation.trust.integration",
    preparedTransactionPersistence: "durable-before-broadcast" as const,
    replacementPolicy: "append-only-same-intent-fee-bump-v1" as const,
    migrationVersion: 3 as const,
    migrationChecksum: OUTBOX_MIGRATION_CHECKSUM,
    maxActiveOutboxRecords: 1_024,
    maxRecoveryBacklog: 0,
    senderLanes: [
      {
        laneID: LANE_ID,
        trustDomainID: "signer.trust.integration",
        operatorFingerprint: OUTBOX_LANE_OPERATOR_FINGERPRINT,
      },
    ],
  }
}

test("accepts saturated capacity and active-count drift in readiness assertions", () => {
  const databaseConstraintHash = `0x${"b4".repeat(32)}`
  const configuredSignerLaneSetHash = `0x${"b5".repeat(32)}`
  const expected = {
    ...outboxManifest(databaseConstraintHash),
    maxActiveOutboxRecords: 1,
  }
  const signed = {
    storeID: expected.storeID,
    protocolID: expected.protocolID,
    sender: expected.sender,
    routerAddress: expected.routerAddress,
    implementationCodeHash: expected.implementationCodeHash,
    databaseConstraintHash,
    preparedTransactionPersistence: expected.preparedTransactionPersistence,
    replacementPolicy: expected.replacementPolicy,
    migrationVersion: expected.migrationVersion,
    migrationChecksum: expected.migrationChecksum,
    startupReconciliationComplete: true,
    ambiguousTransactionCount: 0,
    activationBlockingCriticalAlertCount: 0,
    unresolvedLegacyQuarantineCount: 0,
    recoveryBacklogCount: 0,
    liveCandidateAuthorizationCount: 0,
    activeGenerationCount: 1,
    configuredSignerLaneCount: 1,
    configuredSignerLaneSetHash,
    senderLanes: expected.senderLanes.map((lane) => ({
      ...lane,
      healthy: true as const,
    })),
    healthy: true,
  }

  assert.doesNotThrow(() =>
    assertP2TRProductionOutboxHandshake(signed, expected)
  )
  assert.doesNotThrow(() =>
    assertP2TRProductionOutboxRevalidation(
      {
        activationBlockingCriticalAlertCount: 0,
        ambiguousTransactionCount: 0,
        unresolvedLegacyQuarantineCount: 0,
        recoveryBacklogCount: 0,
        activeGenerationCount: 0,
        configuredSignerLaneCount: 1,
        configuredSignerLaneSetHash,
        quarantinedSignerLaneCount: 0,
        activeOldManifestGenerationCount: 0,
        staleManifestGenerationSuccessorCount: 0,
        activeSignerInvocationCount: 0,
        activeNonceReleaseAttemptCount: 0,
      },
      signed,
      expected
    )
  )
})

const activationRequest = {
  schema: P2TR_PRODUCTION_ACTIVATION_HANDSHAKE_SCHEMA,
  challenge: {
    nonce: `0x${"e4".repeat(32)}`,
    manifestHash: MANIFEST_HASH,
    ethereumPoint: {
      blockNumber: 500,
      blockHash: ETHEREUM_BLOCK_HASH,
    },
  },
}

test("freezes signer-lane installation while readiness is current", async () => {
  const queries: string[] = []
  const session: P2TRPostgresOutboxTransactionSession = {
    async query<Row>(text: string): Promise<{
      rows: Row[]
      rowCount: number | null
    }> {
      queries.push(text)
      if (text.includes("p2tr_readiness_certificates")) {
        return {
          rows: [{ readiness_is_current: true } as Row],
          rowCount: 1,
        }
      }
      throw new Error("signer-lane INSERT must not run")
    },
  }
  const store = createStore(session as unknown as PostgreSQLClient)

  await assert.rejects(
    store.installSignerLaneConfiguration(signerConfiguration()),
    /Signer lane configuration is frozen while readiness is current/
  )
  assert.equal(queries.length, 1)
  assert.match(queries[0], /p2tr_readiness_certificates/)
  assert.doesNotMatch(queries[0], /INSERT INTO/)
})

postgresTest(
  "keeps eligibility enqueue and caller cursor effects atomic and invisible until commit",
  async () => {
    const database = await createTestDatabase()
    const first = outboxRecord(2)
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(first)
    )
    const observer = await openSchemaClient(database.schema)
    let markInserted!: () => void
    let releaseCommit!: () => void
    const inserted = new Promise<void>((resolve) => {
      markInserted = resolve
    })
    const commitGate = new Promise<void>((resolve) => {
      releaseCommit = resolve
    })

    const pending = managed.runInEligibilityTransaction(
      first.intent.observationID.toPrefixedString(),
      async () => {
        await database.client.query(
          "UPDATE p2tr_ethereum_cursor SET generation = generation + 1 WHERE singleton = true"
        )
        await managed.insertGenerationIfAbsent(first)
        markInserted()
        await commitGate
        return first.recordID
      }
    )
    await inserted
    const beforeCommit = await observer.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM p2tr_signature_fraud_challenge_outbox"
    )
    assert.equal(beforeCommit.rows[0].count, "0")
    releaseCommit()
    assert.equal(await pending, first.recordID)
    const afterCommit = await observer.query<{
      count: string
      generation: string
    }>(
      `SELECT
         (SELECT count(*)::text FROM p2tr_signature_fraud_challenge_outbox) AS count,
         (SELECT generation::text FROM p2tr_ethereum_cursor WHERE singleton) AS generation`
    )
    assert.deepEqual(afterCommit.rows[0], { count: "1", generation: "2" })

    const second = outboxRecord(3)
    const rollbackStore = createManagedStore(
      database.client,
      eligibilitySnapshotFor(second)
    )
    await assert.rejects(
      rollbackStore.runInEligibilityTransaction(
        second.intent.observationID.toPrefixedString(),
        async () => {
          await database.client.query(
            "UPDATE p2tr_ethereum_cursor SET generation = generation + 1 WHERE singleton = true"
          )
          await rollbackStore.insertGenerationIfAbsent(second)
          throw new Error("simulated caller crash")
        }
      ),
      /simulated caller crash/
    )
    const afterRollback = await observer.query<{
      count: string
      generation: string
    }>(
      `SELECT
         (SELECT count(*)::text FROM p2tr_signature_fraud_challenge_outbox) AS count,
         (SELECT generation::text FROM p2tr_ethereum_cursor WHERE singleton) AS generation`
    )
    assert.deepEqual(afterRollback.rows[0], { count: "1", generation: "2" })
    await observer.end()
    await database.client.end()
  }
)

postgresTest(
  "serializes concurrent enqueues at the signed manifest capacity without advancing the losing cursor",
  async () => {
    const database = await createTestDatabase(1)
    const secondClient = await openSchemaClient(database.schema)
    const first = outboxRecord(4)
    const second = outboxRecord(5)
    const firstStore = createManagedStore(
      database.client,
      eligibilitySnapshotFor(first)
    )
    const secondStore = createManagedStore(
      secondClient,
      eligibilitySnapshotFor(second)
    )
    const enqueue = (
      client: PostgreSQLClient,
      store: PostgresP2TRSignatureFraudChallengeOutboxStore,
      record: P2TRSignatureFraudChallengeOutboxRecord
    ) =>
      store.runInEligibilityTransaction(
        record.intent.observationID.toPrefixedString(),
        async () => {
          await client.query(
            "UPDATE p2tr_ethereum_cursor SET generation = generation + 1 WHERE singleton = true"
          )
          return store.insertGenerationIfAbsent(record)
        }
      )

    const results = await Promise.allSettled([
      enqueue(database.client, firstStore, first),
      enqueue(secondClient, secondStore, second),
    ])
    assert.equal(
      results.filter(({ status }) => status === "fulfilled").length,
      1
    )
    const rejected = results.find(({ status }) => status === "rejected")
    assert.equal(rejected?.status, "rejected")
    assert.match(
      String((rejected as PromiseRejectedResult).reason),
      /manifest-bound global active outbox capacity is exhausted/i
    )
    const durable = await database.client.query<{
      count: string
      generation: string
    }>(
      `SELECT
         (SELECT count(*)::text FROM p2tr_signature_fraud_challenge_outbox) AS count,
         (SELECT generation::text FROM p2tr_ethereum_cursor WHERE singleton) AS generation`
    )
    assert.deepEqual(durable.rows[0], { count: "1", generation: "2" })
    await secondClient.end()
    await database.client.end()
  }
)

postgresTest(
  "keeps a concurrent identical enqueue idempotent when capacity is full",
  async () => {
    const database = await createTestDatabase(1)
    const secondClient = await openSchemaClient(database.schema)
    const record = outboxRecord(6)
    const firstStore = createManagedStore(
      database.client,
      eligibilitySnapshotFor(record)
    )
    const secondStore = createManagedStore(
      secondClient,
      eligibilitySnapshotFor(record)
    )

    const [first, second] = await Promise.all([
      firstStore.insertGenerationIfAbsent(record),
      secondStore.insertGenerationIfAbsent(record),
    ])

    assert.equal(first.recordID, record.recordID)
    assert.equal(second.recordID, record.recordID)
    const durable = await database.client.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM p2tr_signature_fraud_challenge_outbox"
    )
    assert.equal(durable.rows[0].count, "1")
    await secondClient.end()
    await database.client.end()
  }
)

postgresTest(
  "returns lane unavailable when another active record owns the configured lane",
  async () => {
    const database = await createTestDatabase()
    const owner = outboxRecord(7)
    const contender = outboxRecord(8)
    await insertRecord(database, owner)
    await insertRecord(database, contender)

    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        owner.recordID,
        owner.version,
        selectedRecord(owner)
      ),
      true
    )
    await commit(database.client)

    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        contender.recordID,
        contender.version,
        selectedRecord(contender, 1_101)
      ),
      false
    )
    await commit(database.client)
    assert.equal(
      (await database.store.get(contender.recordID))?.status,
      "queued"
    )
    await database.client.end()
  }
)

async function insertCandidateEnqueueGuard(
  database: TestDatabase,
  reserved: P2TRSignatureFraudChallengeOutboxRecord,
  tokenID: string,
  occurrenceID: string
): Promise<void> {
  const certificateID = reserved.canonicalProvenance.readinessCertificateID
  await database.client.query(
    `INSERT INTO p2tr_readiness_certificates (
          certificate_id, certificate_generation, manifest_hash,
          manifest_activation_sequence, primary_bitcoin_generation,
          primary_bitcoin_root, primary_bitcoin_semantic_root,
          bitcoin_height, bitcoin_hash, ethereum_journal_generation,
          ethereum_history_root, ethereum_block_number, ethereum_block_hash,
          provider_read_set_hash, payload
     ) VALUES ($1, 1, $2, 1, 1, $3, $4, $5, $6, 1, $7, $8, $9, $10, '{}'::jsonb)`,
    [
      hexBuffer(certificateID),
      hexBuffer(MANIFEST_HASH),
      hexBuffer(reserved.canonicalProvenance.historyRoot),
      hexBuffer(reserved.canonicalProvenance.eventSetHash),
      reserved.evidenceCheckpoint.bitcoinCursorBlockHeight,
      hexBuffer(reserved.evidenceCheckpoint.bitcoinCursorBlockHash),
      hexBuffer(reserved.canonicalProvenance.historyRoot),
      reserved.canonicalProvenance.throughBlockNumber,
      hexBuffer(reserved.canonicalProvenance.throughBlockHash),
      hexBuffer(reserved.canonicalProvenance.provenanceFingerprint),
    ]
  )
  await database.client.query(
    `INSERT INTO p2tr_candidate_enqueue_authorizations (
          token_id, manifest_hash, candidate_digest, observation_id,
          challenge_key, txid, wtxid, input_index, bitcoin_block_height,
          bitcoin_block_hash, verified_bitcoin_height, verified_bitcoin_hash,
          verified_ethereum_block, verified_ethereum_hash, funding_block_hash,
          funding_txid, funding_vout, input_wallet_id, input_output_key,
          input_binding_kind, input_binding_source_event_id,
          candidate_provenance_generation, provenance_fingerprint,
          readiness_certificate_id, readiness_certificate_generation,
          expires_at, generation_authority_version,
          expected_outbox_series_id, expected_outbox_generation,
          expected_outbox_disposition
     ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
          $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, 1,
          clock_timestamp() + interval '1 minute', 1, $25, 0, 'initial'
     )`,
    [
      hexBuffer(tokenID),
      hexBuffer(MANIFEST_HASH),
      hexBuffer(reserved.canonicalProvenance.candidateDigest),
      hexBuffer(occurrenceID),
      hexBuffer(reserved.intent.bridgeChallengeKey.toPrefixedString()),
      hexBuffer(reserved.evidenceCheckpoint.bitcoinTxHash),
      hexBuffer(reserved.evidenceCheckpoint.bitcoinWitnessTxHash),
      reserved.evidenceCheckpoint.bitcoinInputIndex,
      reserved.evidenceCheckpoint.bitcoinBlockHeight,
      hexBuffer(reserved.evidenceCheckpoint.bitcoinBlockHash),
      reserved.evidenceCheckpoint.bitcoinCursorBlockHeight,
      hexBuffer(reserved.evidenceCheckpoint.bitcoinCursorBlockHash),
      reserved.canonicalProvenance.throughBlockNumber,
      hexBuffer(reserved.canonicalProvenance.throughBlockHash),
      hexBuffer(reserved.canonicalProvenance.fundingBlockHash),
      hexBuffer(reserved.canonicalProvenance.fundingTxid),
      reserved.canonicalProvenance.fundingVout,
      hexBuffer(reserved.canonicalProvenance.inputWalletID),
      hexBuffer(reserved.canonicalProvenance.inputOutputKey),
      reserved.canonicalProvenance.inputBindingKind,
      hexBuffer(reserved.canonicalProvenance.inputBindingSourceEventID),
      reserved.canonicalProvenance.candidateProvenanceGeneration,
      hexBuffer(reserved.canonicalProvenance.provenanceFingerprint),
      hexBuffer(certificateID),
      hexBuffer(reserved.seriesID),
    ]
  )
  await database.client.query(
    `INSERT INTO p2tr_candidate_enqueue_transaction_guard (
          manifest_hash, token_id, candidate_digest, max_attempt_count,
          guard_digest
     ) VALUES ($1, $2, $3, 3, $4)`,
    [
      hexBuffer(MANIFEST_HASH),
      hexBuffer(tokenID),
      hexBuffer(reserved.canonicalProvenance.candidateDigest),
      hexBuffer(`0x${"e2".repeat(32)}`),
    ]
  )
}

postgresTest(
  "protects a pre-armed candidate capacity reservation from ordinary writers",
  async () => {
    const database = await createTestDatabase(2)
    await insertRecord(database, outboxRecord(10))
    const reservedFixture = sdkObservedOutboxRecord(11, `0x${"0c".repeat(32)}`)
    assert.equal(
      reservedFixture.intent.observationID.toPrefixedString(),
      reservedFixture.intent.bridgeChallengeKey.toPrefixedString()
    )
    const reserved = {
      ...reservedFixture,
      seriesID: computeP2TRSignatureFraudOutboxSeriesID(reservedFixture.intent),
    }
    const unrelated = outboxRecord(12)
    await insertCandidateEnqueueGuard(
      database,
      reserved,
      `0x${"e1".repeat(32)}`,
      `0x${"0c".repeat(32)}`
    )
    const sqlSeries = await database.client.query<{
      series_id: string
      occurrence_id: string
      challenge_key: string
    }>(
      `SELECT encode(
                p2tr_candidate_enqueue_series_id(
                  manifest_hash, observation_id, challenge_key, input_index,
                  input_output_key, input_binding_kind, funding_txid,
                  funding_vout
                ),
                'hex'
              ) AS series_id,
              encode(observation_id, 'hex') AS occurrence_id,
              encode(challenge_key, 'hex') AS challenge_key
         FROM p2tr_candidate_enqueue_authorizations
        WHERE token_id = $1`,
      [hexBuffer(`0x${"e1".repeat(32)}`)]
    )
    assert.equal(`0x${sqlSeries.rows[0].series_id}`, reserved.seriesID)
    assert.notEqual(
      sqlSeries.rows[0].occurrence_id,
      sqlSeries.rows[0].challenge_key
    )

    await begin(database.client)
    await assert.rejects(
      database.store.insertGenerationIfAbsent(unrelated),
      /manifest-bound global active outbox capacity is exhausted or reserved/i
    )
    await database.client.query("ROLLBACK")

    await insertRecord(database, reserved)
    const capacity = await database.client.query<{
      active_generation_count: string
    }>(
      `SELECT active_generation_count::text AS active_generation_count
         FROM p2tr_signature_fraud_challenge_outbox_capacity
        WHERE singleton = true`
    )
    assert.equal(capacity.rows[0].active_generation_count, "2")
    await database.client.end()
  }
)

postgresTest(
  "releases an invalidated manifest guard from global capacity accounting",
  async () => {
    const database = await createTestDatabase(1)
    const nextManifest = `0x${"e4".repeat(32)}`
    await begin(database.client)
    await database.store.installSignerLaneConfiguration(
      signerConfiguration(nextManifest)
    )
    await commit(database.client)

    const staleReservation = outboxRecord(13)
    await insertCandidateEnqueueGuard(
      database,
      staleReservation,
      `0x${"e3".repeat(32)}`,
      `0x${"0e".repeat(32)}`
    )
    await rotateActivationManifest(database, nextManifest, 1)

    const invalidated = await database.client.query<{
      invalidated: boolean
    }>(
      `SELECT invalidated_at IS NOT NULL AS invalidated
         FROM p2tr_candidate_enqueue_authorizations
        WHERE token_id = $1`,
      [hexBuffer(`0x${"e3".repeat(32)}`)]
    )
    assert.deepEqual(invalidated.rows, [{ invalidated: true }])

    const disposition = await database.client.query<{
      failure_digest: string
      disposition_failure_digest: string
      replacement_manifest_hash: string
      replacement_activation_sequence: string
      unresolved_count: string
    }>(
      `SELECT encode(failure.failure_digest, 'hex') AS failure_digest,
              encode(disposition.failure_digest, 'hex')
                AS disposition_failure_digest,
              encode(disposition.replacement_manifest_hash, 'hex')
                AS replacement_manifest_hash,
              disposition.replacement_activation_sequence::text
                AS replacement_activation_sequence,
              (SELECT count(*)::text
                 FROM p2tr_candidate_enqueue_transaction_guard guard_row
                WHERE guard_row.token_id = $1
                  AND NOT EXISTS (
                      SELECT 1
                        FROM p2tr_candidate_enqueue_transaction_resolution resolution
                       WHERE resolution.manifest_hash = guard_row.manifest_hash
                         AND resolution.token_id = guard_row.token_id
                  )
                  AND NOT EXISTS (
                      SELECT 1
                        FROM p2tr_candidate_enqueue_retry_exhaustion_alert alert
                       WHERE alert.manifest_hash = guard_row.manifest_hash
                         AND alert.token_id = guard_row.token_id
                  )
                  AND NOT EXISTS (
                      SELECT 1
                        FROM p2tr_candidate_enqueue_non_retryable_failure terminal_failure
                       WHERE terminal_failure.manifest_hash = guard_row.manifest_hash
                         AND terminal_failure.token_id = guard_row.token_id
                  )) AS unresolved_count
         FROM p2tr_candidate_enqueue_non_retryable_failure failure
         JOIN p2tr_candidate_enqueue_manifest_rotation_disposition disposition
           ON disposition.manifest_hash = failure.manifest_hash
          AND disposition.token_id = failure.token_id
          AND disposition.candidate_digest = failure.candidate_digest
        WHERE failure.token_id = $1`,
      [hexBuffer(`0x${"e3".repeat(32)}`)]
    )
    assert.equal(disposition.rows.length, 1)
    assert.equal(
      disposition.rows[0].disposition_failure_digest,
      disposition.rows[0].failure_digest
    )
    assert.equal(
      disposition.rows[0].replacement_manifest_hash,
      nextManifest.slice(2)
    )
    assert.equal(disposition.rows[0].replacement_activation_sequence, "2")
    assert.equal(disposition.rows[0].unresolved_count, "0")
    await assert.rejects(
      database.client.query(
        `UPDATE p2tr_candidate_enqueue_manifest_rotation_disposition
            SET replacement_activation_sequence = 3`
      ),
      /append-only/
    )
    await assert.rejects(
      database.client.query(
        `DELETE FROM p2tr_candidate_enqueue_manifest_rotation_disposition`
      ),
      /append-only/
    )

    await insertRecord(database, outboxRecordForManifest(14, nextManifest))
    const capacity = await database.client.query<{
      active_generation_count: string
    }>(
      `SELECT active_generation_count::text AS active_generation_count
         FROM p2tr_signature_fraud_challenge_outbox_capacity
        WHERE singleton = true`
    )
    assert.equal(capacity.rows[0].active_generation_count, "1")
    await database.client.end()
  }
)

postgresTest(
  "backfills guards stranded by manifest rotation before migration 011",
  async () => {
    const database = await createTestDatabase(
      1,
      CHAIN_ID,
      signerConfiguration(),
      10
    )
    const nextManifest = `0x${"e5".repeat(32)}`
    const tokenID = `0x${"e6".repeat(32)}`
    await begin(database.client)
    await database.store.installSignerLaneConfiguration(
      signerConfiguration(nextManifest)
    )
    await commit(database.client)
    await insertCandidateEnqueueGuard(
      database,
      outboxRecord(15),
      tokenID,
      `0x${"0f".repeat(32)}`
    )
    await rotateActivationManifest(database, nextManifest, 1)

    const before = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_candidate_enqueue_non_retryable_failure
        WHERE token_id = $1`,
      [hexBuffer(tokenID)]
    )
    assert.deepEqual(before.rows, [{ count: "0" }])

    const migration = await readFile(
      new URL(
        "../migrations/011_p2tr_candidate_enqueue_manifest_rotation_disposition.sql",
        import.meta.url
      ),
      "utf8"
    )
    await database.client.query(migration)

    const after = await database.client.query<{
      failure_count: string
      disposition_count: string
    }>(
      `SELECT (SELECT count(*)::text
                 FROM p2tr_candidate_enqueue_non_retryable_failure
                WHERE token_id = $1) AS failure_count,
              (SELECT count(*)::text
                 FROM p2tr_candidate_enqueue_manifest_rotation_disposition
                WHERE token_id = $1) AS disposition_count`,
      [hexBuffer(tokenID)]
    )
    assert.deepEqual(after.rows, [
      { failure_count: "1", disposition_count: "1" },
    ])

    const resolutionMigration = await readFile(
      new URL(
        "../migrations/014_p2tr_candidate_enqueue_rotation_resolution.sql",
        import.meta.url
      ),
      "utf8"
    )
    await database.client.query(resolutionMigration)
    const unresolvedBefore = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_candidate_enqueue_manifest_rotation_disposition disposition
        WHERE disposition.token_id = $1
          AND NOT EXISTS (
                SELECT 1
                  FROM p2tr_candidate_enqueue_manifest_rotation_resolution resolution
                 WHERE resolution.manifest_hash = disposition.manifest_hash
                   AND resolution.token_id = disposition.token_id
              )`,
      [hexBuffer(tokenID)]
    )
    assert.deepEqual(unresolvedBefore.rows, [{ count: "1" }])

    await database.client.query(
      `INSERT INTO p2tr_candidate_enqueue_manifest_rotation_resolution
         (manifest_hash, token_id, candidate_digest, failure_digest,
          replacement_manifest_hash, replacement_activation_sequence,
          resolution_digest, reason, resolved_at_unix_ms)
       SELECT manifest_hash, token_id, candidate_digest, failure_digest,
              replacement_manifest_hash, replacement_activation_sequence,
              $2, 'operator acknowledged the abandoned candidate', 12345
         FROM p2tr_candidate_enqueue_manifest_rotation_disposition
        WHERE token_id = $1`,
      [hexBuffer(tokenID), hexBuffer(`0x${"a7".repeat(32)}`)]
    )
    const unresolvedAfter = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_candidate_enqueue_manifest_rotation_disposition disposition
        WHERE disposition.token_id = $1
          AND NOT EXISTS (
                SELECT 1
                  FROM p2tr_candidate_enqueue_manifest_rotation_resolution resolution
                 WHERE resolution.manifest_hash = disposition.manifest_hash
                   AND resolution.token_id = disposition.token_id
              )`,
      [hexBuffer(tokenID)]
    )
    assert.deepEqual(unresolvedAfter.rows, [{ count: "0" }])
    await assert.rejects(
      database.client.query(
        `UPDATE p2tr_candidate_enqueue_manifest_rotation_resolution
            SET reason = 'rewritten evidence'
          WHERE token_id = $1`,
        [hexBuffer(tokenID)]
      ),
      /append-only/
    )
    await database.client.end()
  }
)

postgresTest(
  "rejects non-schema evidence fields instead of persisting raw payload aliases",
  async () => {
    const database = await createTestDatabase()
    const record = outboxRecord(7)
    const polluted = {
      ...record,
      evidenceCheckpoint: {
        ...record.evidenceCheckpoint,
        bitcoinTransaction: `0x${"01".repeat(128)}`,
      },
    } as P2TRSignatureFraudChallengeOutboxRecord
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(record)
    )

    await assert.rejects(
      managed.insertGenerationIfAbsent(polluted),
      /evidence checkpoint contains unsupported durable field bitcoinTransaction/
    )
    const durable = await database.client.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM p2tr_signature_fraud_challenge_outbox"
    )
    assert.equal(durable.rows[0].count, "0")
    await database.client.end()
  }
)

function activationRequestFor(manifestHash: string) {
  return {
    ...activationRequest,
    challenge: { ...activationRequest.challenge, manifestHash },
  }
}

postgresTest(
  "commits one competing CAS and rejects the stale writer",
  async () => {
    const database = await createTestDatabase()
    const record = outboxRecord(1)
    await insertRecord(database, record)
    const secondClient = await openSchemaClient(database.schema)
    const secondStore = createStore(secondClient)

    await begin(database.client)
    await begin(secondClient)
    const first = { ...record, version: 1, updatedAtUnixMs: 1_001 }
    const second = { ...record, version: 1, updatedAtUnixMs: 1_002 }
    assert.equal(
      await database.store.compareAndSwap(record.recordID, 0, first),
      true
    )
    const competing = secondStore.compareAndSwap(record.recordID, 0, second)
    await commit(database.client)
    assert.equal(await competing, false)
    await commit(secondClient)
    await secondClient.end()
    const durable = await database.store.get(record.recordID)
    assert.equal(durable?.updatedAtUnixMs, 1_001)
    await database.client.end()
  }
)

postgresTest(
  "rejects immutable generation tampering in the adapter and database",
  async () => {
    const database = await createTestDatabase()
    const record = outboxRecord(16)
    await insertRecord(database, record)
    const replacementFundingBlockHash = `0x${"9f".repeat(32)}`

    await begin(database.client)
    const tampered: P2TRSignatureFraudChallengeOutboxRecord = {
      ...record,
      version: 1,
      updatedAtUnixMs: 1_001,
      canonicalProvenance: {
        ...record.canonicalProvenance,
        fundingBlockHash: replacementFundingBlockHash,
      },
    }
    assert.equal(
      await database.store.compareAndSwap(record.recordID, 0, tampered),
      false
    )
    await commit(database.client)
    assert.equal(
      (await database.store.get(record.recordID))?.canonicalProvenance
        .fundingBlockHash,
      record.canonicalProvenance.fundingBlockHash
    )

    await begin(database.client)
    await assert.rejects(
      database.client.query(
        `UPDATE p2tr_signature_fraud_challenge_outbox
          SET version = version + 1,
              updated_at_unix_ms = updated_at_unix_ms + 1,
              record_state = jsonb_set(
                  jsonb_set(
                      record_state,
                      '{canonicalProvenance,fundingBlockHash}',
                      to_jsonb($2::text)
                  ),
                  '{version}',
                  to_jsonb(version + 1)
              )
        WHERE record_id = decode($1, 'hex')`,
        [record.recordID.slice(2), replacementFundingBlockHash]
      ),
      /serialized P2TR outbox generation identity and evidence are immutable/
    )
    await database.client.query("ROLLBACK")
    await database.client.end()
  }
)

postgresTest(
  "serializes canonical invalidation ahead of a signer claim",
  async () => {
    const database = await createTestDatabase()
    const record = outboxRecord(30)
    await insertRecord(database, record)
    const claimClient = await openSchemaClient(database.schema)
    const claimStore = createStore(claimClient)

    await begin(database.client)
    await database.store.invalidateCanonicalProvenance(
      invalidationEvidence(record)
    )
    await begin(claimClient)
    const claimed = claimStore.compareAndSwapWithCurrentCanonicalProvenance(
      record.recordID,
      0,
      record.canonicalProvenance,
      { ...record, version: 1, updatedAtUnixMs: 2_001 }
    )
    await commit(database.client)
    assert.equal(await claimed, false)
    await commit(claimClient)
    const durable = await claimStore.get(record.recordID)
    assert.equal(durable?.status, "cancelled-provenance-invalidated")
    assert.equal(
      durable?.provenanceInvalidationEvidence?.evidenceHash,
      invalidationEvidence(record).evidenceHash
    )
    await claimClient.end()
    await database.client.end()
  }
)

postgresTest(
  "atomically inserts and tombstones a reservation returned after invalidation won",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(41)
    await insertRecord(database, initial)
    await begin(database.client)
    const selected = selectedRecord(initial)
    assert.equal(
      await database.store.compareAndSwap(
        initial.recordID,
        initial.version,
        selected
      ),
      true
    )
    await commit(database.client)

    await begin(database.client)
    const [invalidated] = await database.store.invalidateCanonicalProvenance(
      invalidationEvidence(initial)
    )
    await commit(database.client)
    assert.equal(invalidated.status, "preparing")
    assert.equal(invalidated.reservedNonce, undefined)
    const reservation = reservedRecord(selected).reservedNonce!
    const voidedAtUnixMs = 2_100
    const tombstoned: P2TRSignatureFraudChallengeOutboxRecord = {
      ...invalidated,
      status: "cancelled-provenance-invalidated",
      version: invalidated.version + 1,
      preparationLease: undefined,
      preparationSender: undefined,
      selectedLaneID: undefined,
      selectedSignerIdentity: undefined,
      voidedNonceReservations: [
        {
          reservation,
          voidedAtUnixMs,
          reasonCode: "reservation-abandoned",
          reason: "canonical provenance was invalidated before signing",
          evidenceDigest: `0x${"f1".repeat(32)}`,
        },
      ],
      updatedAtUnixMs: voidedAtUnixMs,
      lastError: "canonical provenance was invalidated before signing",
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        initial.recordID,
        invalidated.version,
        tombstoned
      ),
      true
    )
    await commit(database.client)
    const guard = await database.client.query<{
      guard: string
      voided: string
      reason: string
    }>(
      `SELECT encode(nonce_guard_id, 'hex') AS guard,
              voided_before_sign_at_unix_ms::text AS voided,
              void_reason AS reason
         FROM p2tr_signature_fraud_challenge_nonce_guard`
    )
    assert.deepEqual(guard.rows, [
      {
        guard: reservation.reservationID.toPrefixedString().slice(2),
        voided: String(voidedAtUnixMs),
        reason: "reservation-abandoned",
      },
    ])
    await database.client.end()
  }
)

postgresTest(
  "atomically tombstones a reservation returned after lease recovery cleared the lane",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(44)
    await insertRecord(database, initial)
    const selected = selectedRecord(initial)
    const reservation = reservedRecord(selected).reservedNonce!
    const recovered: P2TRSignatureFraudChallengeOutboxRecord = {
      ...selected,
      status: "queued",
      version: selected.version + 1,
      preparationLease: undefined,
      preparationSender: undefined,
      selectedLaneID: undefined,
      selectedSignerIdentity: undefined,
      updatedAtUnixMs: 40_001,
      lastError:
        "Challenge outbox preparation lease expired before signer invocation",
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        initial.recordID,
        initial.version,
        selected
      ),
      true
    )
    assert.equal(
      await database.store.compareAndSwap(
        selected.recordID,
        selected.version,
        recovered
      ),
      true
    )
    await commit(database.client)

    const voidedAtUnixMs = 40_002
    const tombstoned: P2TRSignatureFraudChallengeOutboxRecord = {
      ...recovered,
      version: recovered.version + 1,
      voidedNonceReservations: [
        {
          reservation,
          voidedAtUnixMs,
          reasonCode: "reservation-expired",
          reason:
            "Nonce reservation returned after its durable preparation claim was lost",
          evidenceDigest: `0x${"f2".repeat(32)}`,
        },
      ],
      updatedAtUnixMs: voidedAtUnixMs,
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        recovered.recordID,
        recovered.version,
        tombstoned
      ),
      true
    )
    await commit(database.client)
    const guard = await database.client.query<{
      voided: string
      reason: string
    }>(
      `SELECT voided_before_sign_at_unix_ms::text AS voided,
              void_reason AS reason
         FROM p2tr_signature_fraud_challenge_nonce_guard`
    )
    assert.deepEqual(guard.rows, [
      { voided: String(voidedAtUnixMs), reason: "reservation-expired" },
    ])
    await database.client.end()
  }
)

postgresTest(
  "persists exact late signer bytes after provenance invalidation",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(45)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)

    await begin(database.client)
    const signerBoundary: P2TRSignatureFraudChallengeOutboxRecord = {
      ...reserved,
      version: reserved.version + 1,
      updatedAtUnixMs: 1_300,
      signerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationID: boundaryInvocationID(1_300),
    }
    assert.equal(
      await database.store.compareAndSwap(
        reserved.recordID,
        reserved.version,
        signerBoundary
      ),
      true
    )
    await commit(database.client)

    await begin(database.client)
    const [invalidated] = await database.store.invalidateCanonicalProvenance(
      invalidationEvidence(initial)
    )
    await commit(database.client)
    // A canonical rollback cannot cancel an already-issued signer RPC, so the
    // preparation claim and its active marker survive the invalidation. Only
    // the worker that observes the RPC return moves the generation into
    // reconciliation, which the capture below performs.
    assert.equal(invalidated.status, "preparing")
    assert.notEqual(
      invalidated.activeSignerInvocationStartedAtUnixMs,
      undefined
    )

    const rawTransaction = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: initial.intent.routerAddress,
      data: initial.intent.calldata,
      value: initial.intent.value,
      nonce: 7,
      gasLimit: 100_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const transactionHash = utils.keccak256(rawTransaction)
    await begin(database.client)
    const captured = await database.store.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      {
        expectedReservationID:
          signerBoundary.reservedNonce!.reservationID.toPrefixedString(),
        capturedAtUnixMs: 2_100,
        reason: "signer returned after the canonical invalidation CAS",
        preparedTransaction: {
          intentID: initial.intent.intentID,
          rawTransaction,
          transactionHash: Hex.from(transactionHash),
          sender: WALLET.address,
          nonce: 7,
        },
      }
    )
    await commit(database.client)
    assert.equal(captured.unexpectedSignedArtifacts?.length, 1)
    assert.equal(
      captured.unexpectedSignedArtifacts?.[0].preparedTransaction
        .rawTransaction,
      rawTransaction
    )
    const ledger = await database.client.query<{
      raw_transaction: string
      incidents: string
      alerts: string
    }>(
      `SELECT
       encode(raw_transaction, 'hex') AS raw_transaction,
       (SELECT count(*)
          FROM p2tr_signature_fraud_challenge_provenance_incident)::text AS incidents,
       (SELECT count(*)
          FROM p2tr_signature_fraud_challenge_critical_alert)::text AS alerts
       FROM p2tr_signature_fraud_challenge_late_signed_artifact`
    )
    assert.deepEqual(ledger.rows[0], {
      raw_transaction: rawTransaction.slice(2),
      incidents: "2",
      alerts: "2",
    })
    await database.client.end()
  }
)

postgresTest(
  "reconstructs and independently resolves the exact nonce-release invocation after restart",
  async () => {
    const database = await createTestDatabase()
    const request = await createPendingNonceRelease(database, 48)

    await begin(database.client)
    await assert.rejects(
      database.client.query(
        `INSERT INTO p2tr_signature_fraud_challenge_nonce_release_attempt (
            release_request_id, attempt_sequence, owner,
            started_at_unix_ms, expires_at_unix_ms
         ) VALUES (decode($1, 'hex'), 1, $2, 10000, 20000)`,
        [request.releaseRequestID.slice(2), " owner-with-edge-space "]
      ),
      /check constraint/i
    )
    await database.client.query("ROLLBACK")

    await assert.rejects(
      database.store.claimNonceReleaseAttempt(
        request.releaseRequestID,
        "restart\tworker",
        10_000,
        20_000
      ),
      /owner.*between 1 and 128 characters/i
    )
    await assert.rejects(
      database.store.claimNonceReleaseAttempt(
        request.releaseRequestID,
        "restart\u00a0worker",
        10_000,
        20_000
      ),
      /owner.*between 1 and 128 characters/i
    )

    const attempt = await database.store.claimNonceReleaseAttempt(
      request.releaseRequestID,
      "\u2003restart worker\u2003",
      10_000,
      20_000
    )
    assert.ok(attempt)
    assert.equal(attempt.owner, "restart worker")
    assert.equal(
      await database.store.beginNonceReleaseAttempt(attempt, 10_001),
      true
    )
    assert.equal(
      await database.store.beginNonceReleaseAttempt(attempt, 10_001),
      true
    )
    assert.equal(
      await database.store.beginNonceReleaseAttempt(attempt, 10_002),
      false
    )

    const restartedClient = await openSchemaClient(database.schema)
    const restarted = createStore(restartedClient)
    assert.equal(
      await restarted.getActiveAmbiguousNonceReleaseInvocation(19_999),
      undefined
    )
    const resultless = await restarted.getActiveAmbiguousNonceReleaseInvocation(
      20_000
    )
    assert.ok(resultless)
    assert.deepEqual(resultless.attempt, attempt)
    assert.equal(resultless.invokedAtUnixMs, 10_001)
    assert.equal(resultless.ambiguousResponseDigest, undefined)

    const responseDigest = `0x${"f6".repeat(32)}`
    assert.equal(
      await restarted.recordNonceReleaseAttemptResult(attempt, {
        kind: "ambiguous-error",
        responseDigest,
        detail: "allocator response was lost across restart",
        recordedAtUnixMs: 20_001,
      }),
      "ambiguous"
    )
    const ambiguous = await restarted.getActiveAmbiguousNonceReleaseInvocation(
      20_001
    )
    assert.equal(ambiguous?.ambiguousResponseDigest, responseDigest)

    const providerEvidenceDigest = `0x${"f7".repeat(32)}`
    const resolutionBinding = {
      releaseRequestID: request.releaseRequestID,
      attemptSequence: attempt.attemptSequence,
      attemptOwner: attempt.owner,
      attemptStartedAtUnixMs: attempt.startedAtUnixMs,
      attemptExpiresAtUnixMs: attempt.expiresAtUnixMs,
      invokedAtUnixMs: 10_001,
      outcome: "already-released" as const,
      providerEvidenceDigest,
    }
    const evidenceDigest =
      computeP2TRSignatureFraudNonceReleaseResolutionEvidenceDigest(
        resolutionBinding
      )
    assert.equal(
      await restarted.resolveAmbiguousNonceRelease({
        ...resolutionBinding,
        evidenceDigest,
        canonicalAttestations: [
          {
            trustDomainID: "allocator-primary",
            independenceDomainID: "allocator-primary-infra",
            evidenceDigest,
            attestation: "0x01",
            attestedAtUnixMs: 20_002,
          },
          {
            trustDomainID: "allocator-corroborating",
            independenceDomainID: "allocator-corroborating-infra",
            evidenceDigest,
            attestation: "0x02",
            attestedAtUnixMs: 20_002,
          },
        ],
        resolvedAtUnixMs: 20_002,
      }),
      "acknowledged"
    )
    assert.equal(
      await restarted.getActiveAmbiguousNonceReleaseInvocation(20_002),
      undefined
    )
    assert.equal(await restarted.hasPendingNonceReleases(), false)
    const barrier = await restartedClient.query<{
      active: Buffer | null
      unresolved: number
    }>(
      `SELECT (SELECT active_release_request_id
                 FROM p2tr_signature_fraud_nonce_allocator_safety_barrier
                WHERE active_release_request_id IS NOT NULL
                LIMIT 1) AS active,
              (SELECT COALESCE(sum(unresolved_release_count), 0)::integer
                 FROM p2tr_signature_fraud_nonce_allocator_safety_barrier)
                AS unresolved`
    )
    assert.deepEqual(barrier.rows[0], { active: null, unresolved: 0 })

    await restartedClient.end()
    await database.client.end()
  }
)

postgresTest(
  "serializes recovery and signer I/O per chain and sender",
  async () => {
    const multiLanePolicy = feePolicy(MANIFEST_HASH, true)
    const database = await createTestDatabase(
      1_024,
      CHAIN_ID,
      signerConfiguration(MANIFEST_HASH, multiLanePolicy.policyHash)
    )
    try {
      await begin(database.client)
      await database.store.installSignerLaneConfiguration(
        secondarySignerConfiguration({ policyHash: multiLanePolicy.policyHash })
      )
      await commit(database.client)

      const primary = {
        ...outboxRecord(82),
        feePolicyManifest: multiLanePolicy,
      }
      await insertRecord(database, primary)
      const primaryReserved = await advanceToReservation(database, primary)
      const primaryVoided: P2TRSignatureFraudChallengeOutboxRecord = {
        ...primaryReserved,
        status: "queued",
        version: primaryReserved.version + 1,
        preparationLease: undefined,
        preparationSender: undefined,
        selectedLaneID: undefined,
        selectedSignerIdentity: undefined,
        reservedNonce: undefined,
        nonceReservedAtUnixMs: undefined,
        voidedNonceReservations: [
          {
            reservation: primaryReserved.reservedNonce!,
            voidedAtUnixMs: 1_300,
            reasonCode: "reservation-expired",
            reason: "primary lane recovery remains pending",
            evidenceDigest: `0x${"e1".repeat(32)}`,
          },
        ],
        updatedAtUnixMs: 1_300,
      }
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          primaryReserved.recordID,
          primaryReserved.version,
          primaryVoided
        ),
        true
      )
      await commit(database.client)

      const secondary = {
        ...outboxRecord(83),
        feePolicyManifest: multiLanePolicy,
      }
      await insertRecord(database, secondary)
      const secondarySelected: P2TRSignatureFraudChallengeOutboxRecord = {
        ...selectedRecord(secondary),
        preparationSender: SECONDARY_WALLET.address,
        selectedLaneID: "lane-b",
        selectedSignerIdentity: "signer-b",
      }
      const secondaryReserved: P2TRSignatureFraudChallengeOutboxRecord = {
        ...reservedRecord(secondarySelected),
        reservedNonce: {
          ...reservedRecord(secondarySelected).reservedNonce!,
          reservationID: Hex.from(`0x${"d2".repeat(32)}`),
          laneID: "lane-b",
          signerIdentity: "signer-b",
          sender: SECONDARY_WALLET.address,
        },
      }
      const secondaryBoundary = signerBoundaryRecord(secondaryReserved)
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          secondary.recordID,
          secondary.version,
          secondarySelected
        ),
        true
      )
      assert.equal(
        await database.store.compareAndSwap(
          secondarySelected.recordID,
          secondarySelected.version,
          secondaryReserved
        ),
        true
      )
      assert.equal(
        await database.store.compareAndSwap(
          secondaryReserved.recordID,
          secondaryReserved.version,
          secondaryBoundary
        ),
        true
      )
      await commit(database.client)

      assert.equal(
        await database.store.hasPendingNonceReleasesForLane(
          CHAIN_ID,
          WALLET.address
        ),
        true
      )
      assert.equal(
        await database.store.hasPendingNonceReleasesForLane(
          CHAIN_ID,
          SECONDARY_WALLET.address
        ),
        false
      )
      const barriers = await database.client.query<{
        sender: string
        active: number
        unresolved: number
      }>(
        `SELECT encode(sender, 'hex') AS sender,
                active_signer_invocation_count AS active,
                unresolved_release_count AS unresolved
           FROM p2tr_signature_fraud_nonce_allocator_safety_barrier
          ORDER BY sender`
      )
      assert.deepEqual(
        barriers.rows,
        [
          {
            sender: WALLET.address.slice(2).toLowerCase(),
            active: 0,
            unresolved: 1,
          },
          {
            sender: SECONDARY_WALLET.address.slice(2).toLowerCase(),
            active: 1,
            unresolved: 0,
          },
        ].sort((left, right) => left.sender.localeCompare(right.sender))
      )

      const pending = await database.store.listPendingNonceReleases({
        limit: 10,
      })
      assert.equal(pending.requests.length, 1)
      const releaseAttempt = await database.store.claimNonceReleaseAttempt(
        pending.requests[0].releaseRequestID,
        "lane-isolation-worker",
        2_000,
        3_000
      )
      assert.ok(releaseAttempt)
      assert.equal(
        await database.store.beginNonceReleaseAttempt(releaseAttempt, 2_100),
        true
      )
      assert.equal(
        await database.store.recordNonceReleaseAttemptResult(releaseAttempt, {
          kind: "contract-mismatch",
          responseDigest: `0x${"e2".repeat(32)}`,
          returnedReleaseRequestID: pending.requests[0].releaseRequestID,
          returnedReservationID:
            secondaryReserved.reservedNonce!.reservationID.toPrefixedString(),
          detail: "allocator returned another sender's reservation",
          recordedAtUnixMs: 2_101,
        }),
        "ambiguous"
      )
      const blockedBarriers = await database.client.query<{
        sender: string
        blocked: boolean
      }>(
        `SELECT encode(sender, 'hex') AS sender,
                global.contract_mismatch_blocked AS blocked
           FROM p2tr_signature_fraud_nonce_allocator_safety_barrier lane
          CROSS JOIN p2tr_signature_fraud_nonce_allocator_global_barrier global
          WHERE global.singleton = true
          ORDER BY sender`
      )
      assert.deepEqual(
        blockedBarriers.rows,
        [WALLET, SECONDARY_WALLET]
          .map((wallet) => ({
            sender: wallet.address.slice(2).toLowerCase(),
            blocked: true,
          }))
          .sort((left, right) => left.sender.localeCompare(right.sender))
      )
    } finally {
      await database.client.end()
    }
  }
)

postgresTest(
  "persists valid late signer bytes after an expired lease wins the state CAS",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(52)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    const signerBoundary: P2TRSignatureFraudChallengeOutboxRecord = {
      ...reserved,
      version: reserved.version + 1,
      updatedAtUnixMs: 1_300,
      signerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationID: boundaryInvocationID(1_300),
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        reserved.recordID,
        reserved.version,
        signerBoundary
      ),
      true
    )
    await commit(database.client)
    const expired: P2TRSignatureFraudChallengeOutboxRecord = {
      ...signerBoundary,
      status: "quarantined",
      version: signerBoundary.version + 1,
      preparationLease: undefined,
      // Lease expiry never proves the issued signer RPC stopped, so recovery
      // retains the active marker. Only the worker that observes the return
      // may clear it, and the capture below is that observation.
      activeSignerInvocationStartedAtUnixMs:
        signerBoundary.activeSignerInvocationStartedAtUnixMs,
      activeSignerInvocationID: signerBoundary.activeSignerInvocationID,
      signerQuarantines: [
        {
          laneID: LANE_ID,
          signerIdentity: SIGNER_IDENTITY,
          expectedSender: WALLET.address,
          expectedNonce: 7,
          reservationID:
            signerBoundary.reservedNonce!.reservationID.toPrefixedString(),
          reasonCode: "ambiguous-signer-invocation",
          quarantinedAtUnixMs: 40_001,
          reason:
            "Challenge outbox preparation lease expired after the signer boundary; nonce lane retained",
          detailsDigest: `0x${"f1".repeat(32)}`,
        },
      ],
      updatedAtUnixMs: 40_001,
      lastError:
        "Challenge outbox preparation lease expired after the signer boundary; nonce lane retained",
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        signerBoundary.recordID,
        signerBoundary.version,
        expired
      ),
      true
    )
    await commit(database.client)

    const rawTransaction = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: initial.intent.routerAddress,
      data: initial.intent.calldata,
      value: initial.intent.value,
      nonce: 7,
      gasLimit: 100_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const transactionHash = utils.keccak256(rawTransaction)
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    const captured = await managed.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      {
        expectedReservationID:
          signerBoundary.reservedNonce!.reservationID.toPrefixedString(),
        capturedAtUnixMs: 40_002,
        reason: "signer returned after its preparation lease expired",
        preparedTransaction: {
          intentID: initial.intent.intentID,
          rawTransaction,
          transactionHash: Hex.from(transactionHash),
          sender: WALLET.address,
          nonce: 7,
        },
      }
    )
    assert.equal(captured.status, "quarantined")
    assert.equal(captured.unexpectedSignedArtifacts?.length, 1)
    const durable = await database.client.query<{
      artifacts: string
      alerts: string
      provenance_incidents: string
    }>(
      `SELECT
         (SELECT count(*)::text FROM p2tr_signature_fraud_challenge_late_signed_artifact) AS artifacts,
         (SELECT count(*)::text FROM p2tr_signature_fraud_challenge_critical_alert
           WHERE code = 'late-signed-artifact-captured') AS alerts,
         (SELECT count(*)::text FROM p2tr_signature_fraud_challenge_provenance_incident) AS provenance_incidents`
    )
    assert.deepEqual(durable.rows[0], {
      artifacts: "1",
      alerts: "1",
      provenance_incidents: "0",
    })
    await database.client.end()
  }
)

postgresTest(
  "persists recoverable bytes while retaining an uncorrelated signer boundary",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(53)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    const signerBoundary: P2TRSignatureFraudChallengeOutboxRecord = {
      ...reserved,
      version: reserved.version + 1,
      updatedAtUnixMs: 1_300,
      activeSignerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationID: boundaryInvocationID(1_300),
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        reserved.recordID,
        reserved.version,
        signerBoundary
      ),
      true
    )
    await commit(database.client)

    const rawTransaction = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: initial.intent.routerAddress,
      data: initial.intent.calldata,
      value: initial.intent.value,
      nonce: 7,
      gasLimit: 100_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const reason =
      "signer response belongs to another request or invocation; active boundary retained"
    const quarantine = {
      laneID: LANE_ID,
      signerIdentity: SIGNER_IDENTITY,
      expectedSender: WALLET.address,
      expectedNonce: 7,
      reservationID:
        signerBoundary.reservedNonce!.reservationID.toPrefixedString(),
      reasonCode: "ambiguous-signer-invocation" as const,
      quarantinedAtUnixMs: 1_301,
      reason,
      detailsDigest: `0x${"f1".repeat(32)}`,
    }
    const retained: P2TRSignatureFraudChallengeOutboxRecord = {
      ...signerBoundary,
      version: signerBoundary.version + 1,
      signerInvocationStartedAtUnixMs: 1_300,
      signerQuarantines: [quarantine],
      unexpectedSignedArtifacts: [
        {
          preparedTransaction: {
            intentID: initial.intent.intentID,
            rawTransaction,
            transactionHash: Hex.from(utils.keccak256(rawTransaction)),
            sender: WALLET.address,
            nonce: 7,
            chainID: CHAIN_ID,
            to: initial.intent.routerAddress,
            calldata: initial.intent.calldata,
            value: initial.intent.value,
          },
          expectedReservationID:
            signerBoundary.reservedNonce!.reservationID.toPrefixedString(),
          capturedAtUnixMs: 1_301,
          reason,
        },
      ],
      updatedAtUnixMs: 1_301,
      lastError: reason,
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        signerBoundary.recordID,
        signerBoundary.version,
        retained
      ),
      true
    )
    await commit(database.client)

    const durable = await database.store.get(initial.recordID)
    assert.equal(durable?.status, "preparing")
    assert.equal(durable?.activeSignerInvocationStartedAtUnixMs, 1_300)
    assert.equal(durable?.preparedTransactionVariants, undefined)
    assert.equal(durable?.unexpectedSignedArtifacts?.length, 1)
    const evidence = await database.client.query<{
      artifacts: string
      alerts: string
      quarantines: string
    }>(
      `SELECT
         (SELECT count(*)::text FROM p2tr_signature_fraud_challenge_late_signed_artifact) AS artifacts,
         (SELECT count(*)::text FROM p2tr_signature_fraud_challenge_critical_alert
           WHERE code = 'signed-state-quarantined') AS alerts,
         (SELECT count(*)::text FROM p2tr_signature_fraud_challenge_signer_quarantine) AS quarantines`
    )
    assert.deepEqual(evidence.rows[0], {
      artifacts: "1",
      alerts: "1",
      quarantines: "1",
    })
    await database.client.end()
  }
)

postgresTest("rejects incomplete type-2 late signed artifacts", async () => {
  const database = await createTestDatabase()
  const initial = outboxRecord(54)
  await insertRecord(database, initial)
  const reserved = await advanceToReservation(database, initial)
  const signerBoundary: P2TRSignatureFraudChallengeOutboxRecord = {
    ...reserved,
    version: reserved.version + 1,
    updatedAtUnixMs: 1_300,
    activeSignerInvocationStartedAtUnixMs: 1_300,
    activeSignerInvocationID: boundaryInvocationID(1_300),
  }
  await begin(database.client)
  assert.equal(
    await database.store.compareAndSwap(
      reserved.recordID,
      reserved.version,
      signerBoundary
    ),
    true
  )
  await commit(database.client)

  const rawTransaction = await WALLET.signTransaction({
    type: 2,
    chainId: CHAIN_ID,
    to: initial.intent.routerAddress,
    data: initial.intent.calldata,
    value: initial.intent.value,
    nonce: 7,
    gasLimit: 100_000,
    maxFeePerGas: 100,
    maxPriorityFeePerGas: 10,
  })
  const transactionHash = utils.keccak256(rawTransaction)
  const calldataByteLength = utils.arrayify(initial.intent.calldata).length
  const rawTransactionByteLength = utils.arrayify(rawTransaction).length
  for (const feeEnvelope of [
    [null, "100", "10"],
    ["100000", null, "10"],
    ["100000", "100", null],
  ]) {
    await assert.rejects(
      database.client.query(
        `INSERT INTO p2tr_signature_fraud_challenge_late_signed_artifact (
              artifact_id, record_id, generation,
              expected_provenance_fingerprint, expected_reservation_id,
              chain_id, signer_lane_id, signer_identity, intent_id,
              to_address, calldata, transaction_value, raw_transaction,
              payload_omitted_for_size, calldata_byte_length,
              raw_transaction_byte_length,
              transaction_hash, sender, transaction_nonce,
              transaction_type, gas_limit, max_fee_per_gas,
              max_priority_fee_per_gas, captured_at_unix_ms, reason,
              reason_digest
           ) VALUES (
              $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
              $11, $12, $13, $14, $15, $16, $17, $18, $19,
              2, $20, $21, $22, $23, $24, $25
           )`,
        [
          hexBuffer(transactionHash),
          hexBuffer(initial.recordID),
          initial.generation,
          hexBuffer(initial.canonicalProvenance.provenanceFingerprint),
          hexBuffer(
            signerBoundary.reservedNonce!.reservationID.toPrefixedString()
          ),
          CHAIN_ID,
          LANE_ID,
          SIGNER_IDENTITY,
          hexBuffer(initial.intent.intentID.toPrefixedString()),
          hexBuffer(initial.intent.routerAddress),
          hexBuffer(initial.intent.calldata),
          initial.intent.value,
          hexBuffer(rawTransaction),
          false,
          calldataByteLength,
          rawTransactionByteLength,
          hexBuffer(transactionHash),
          hexBuffer(WALLET.address),
          7,
          ...feeEnvelope,
          1_301,
          "incomplete type-2 forensic artifact",
          hexBuffer(`0x${"f2".repeat(32)}`),
        ]
      ),
      /violates check constraint/
    )
  }
  const artifacts = await database.client.query<{ count: string }>(
    `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_late_signed_artifact`
  )
  assert.equal(artifacts.rows[0].count, "0")
  await database.client.end()
})

postgresTest(
  "rejects an under-gassed signed variant in the PostgreSQL trigger",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(59)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    const signerBoundary: P2TRSignatureFraudChallengeOutboxRecord = {
      ...reserved,
      version: reserved.version + 1,
      updatedAtUnixMs: 1_300,
      signerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationID: boundaryInvocationID(1_300),
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        reserved.recordID,
        reserved.version,
        signerBoundary
      ),
      true
    )
    await commit(database.client)

    const rawTransaction = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: initial.intent.routerAddress,
      data: initial.intent.calldata,
      value: initial.intent.value,
      nonce: 7,
      gasLimit: 999_999,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const preparedTransaction = {
      intentID: initial.intent.intentID,
      rawTransaction,
      transactionHash: Hex.from(utils.keccak256(rawTransaction)),
      sender: WALLET.address,
      nonce: 7,
    }
    const prepared: P2TRSignatureFraudChallengeOutboxRecord = {
      ...signerBoundary,
      status: "prepared",
      version: signerBoundary.version + 1,
      updatedAtUnixMs: 1_400,
      preparationLease: undefined,
      activeSignerInvocationStartedAtUnixMs: undefined,
      preparedTransaction,
      preparedTransactionVariants: [
        {
          sequence: 0,
          preparedTransaction,
          signedAtUnixMs: 1_400,
          broadcastAttempts: 0,
        },
      ],
    }

    await begin(database.client)
    await assert.rejects(
      database.store.compareAndSwap(
        signerBoundary.recordID,
        signerBoundary.version,
        prepared
      ),
      /signed variant does not match its manifest-bound fee or value policy/
    )
    await database.client.query("ROLLBACK")
    await database.client.end()
  }
)

postgresTest(
  "refuses a signed variant that is not at the exact manifest gas limit",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(61)
    await insertRecord(database, initial)
    const current = await advanceToReservation(database, initial)
    await begin(database.client)
    const signerBoundary: P2TRSignatureFraudChallengeOutboxRecord = {
      ...current,
      version: current.version + 1,
      updatedAtUnixMs: 1_300,
      signerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationID: boundaryInvocationID(1_300),
    }
    assert.equal(
      await database.store.compareAndSwap(
        current.recordID,
        current.version,
        signerBoundary
      ),
      true
    )

    // Under the manifest limit, not over it: the transaction is affordable but
    // runs out of gas, and the reserved nonce is spent on nothing. Only the
    // runtime validator used to catch this, so a worker that bypassed it could
    // make the state durable.
    const underGassed = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: initial.intent.routerAddress,
      data: initial.intent.calldata,
      value: initial.intent.value,
      nonce: 7,
      gasLimit: 21_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const preparedTransaction = {
      intentID: initial.intent.intentID,
      rawTransaction: underGassed,
      transactionHash: Hex.from(utils.keccak256(underGassed)),
      sender: WALLET.address,
      nonce: 7,
    }
    await assert.rejects(
      database.store.compareAndSwap(
        signerBoundary.recordID,
        signerBoundary.version,
        {
          ...signerBoundary,
          status: "prepared",
          version: signerBoundary.version + 1,
          updatedAtUnixMs: 1_400,
          preparationLease: undefined,
          activeSignerInvocationStartedAtUnixMs: undefined,
          activeSignerInvocationID: undefined,
          preparedTransaction,
          preparedTransactionVariants: [
            {
              sequence: 0,
              preparedTransaction,
              signedAtUnixMs: 1_400,
              broadcastAttempts: 0,
            },
          ],
        }
      ),
      /manifest-bound fee or value policy/
    )
    await database.client.query("ROLLBACK")
    await database.client.end()
  }
)

postgresTest(
  "recovers the exact signed bytes after a committed send boundary",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(60)
    await insertRecord(database, initial)
    let current = await advanceToReservation(database, initial)
    await begin(database.client)
    const signerBoundary: P2TRSignatureFraudChallengeOutboxRecord = {
      ...current,
      version: current.version + 1,
      updatedAtUnixMs: 1_300,
      signerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationStartedAtUnixMs: 1_300,
      activeSignerInvocationID: boundaryInvocationID(1_300),
    }
    assert.equal(
      await database.store.compareAndSwap(
        current.recordID,
        current.version,
        signerBoundary
      ),
      true
    )
    current = signerBoundary
    const rawTransaction = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: current.intent.routerAddress,
      data: current.intent.calldata,
      value: current.intent.value,
      nonce: 7,
      gasLimit: 100_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const transactionHash = utils.keccak256(rawTransaction)
    const preparedTransaction = {
      intentID: current.intent.intentID,
      rawTransaction,
      transactionHash: Hex.from(transactionHash),
      sender: WALLET.address,
      nonce: 7,
    }
    const prepared: P2TRSignatureFraudChallengeOutboxRecord = {
      ...current,
      status: "prepared",
      version: current.version + 1,
      updatedAtUnixMs: 1_400,
      preparationLease: undefined,
      activeSignerInvocationStartedAtUnixMs: undefined,
      activeSignerInvocationID: undefined,
      preparedTransaction,
      preparedTransactionVariants: [
        {
          sequence: 0,
          preparedTransaction,
          signedAtUnixMs: 1_400,
          broadcastAttempts: 0,
        },
      ],
    }
    assert.equal(
      await database.store.compareAndSwap(
        current.recordID,
        current.version,
        prepared
      ),
      true
    )
    const attempted: P2TRSignatureFraudChallengeOutboxRecord = {
      ...prepared,
      status: "broadcast-pending",
      version: prepared.version + 1,
      updatedAtUnixMs: 1_500,
      broadcastAttempts: 1,
      lastBroadcastAtUnixMs: 1_500,
      lastPreBroadcastRecheckAtUnixMs: 1_500,
      lastPreBroadcastRecheckStatus: "eligible",
      preparedTransactionVariants: [
        {
          ...prepared.preparedTransactionVariants![0],
          broadcastAttempts: 1,
          lastBroadcastAtUnixMs: 1_500,
        },
      ],
    }
    assert.equal(
      await database.store.compareAndSwap(
        prepared.recordID,
        prepared.version,
        attempted
      ),
      true
    )
    await commit(database.client)

    const restartedClient = await openSchemaClient(database.schema)
    const restarted = createStore(restartedClient)
    const durable = await restarted.get(initial.recordID)
    assert.ok(durable?.intent.evidenceProtocolID instanceof Hex)
    assert.ok(durable.intent.signingKey instanceof Hex)
    assert.ok(durable.intent.bindingTxHash instanceof Hex)
    assert.ok(durable.intent.nonceX instanceof Hex)
    assert.ok(durable.intent.signatureScalar instanceof Hex)
    assert.ok(
      durable.intent.evidenceProtocolID.equals(
        initial.intent.evidenceProtocolID
      )
    )
    assert.ok(durable.intent.signingKey.equals(initial.intent.signingKey))
    assert.ok(durable.intent.bindingTxHash.equals(initial.intent.bindingTxHash))
    assert.ok(durable.intent.nonceX.equals(initial.intent.nonceX))
    assert.ok(
      durable.intent.signatureScalar.equals(initial.intent.signatureScalar)
    )
    assert.equal(
      durable?.preparedTransactionVariants?.[0].preparedTransaction
        .rawTransaction,
      rawTransaction
    )
    const ledger = await restartedClient.query<{
      attempts: string
      acknowledgements: string
    }>(
      `SELECT
       (SELECT count(*) FROM p2tr_signature_fraud_challenge_outbox_broadcast_attempt)::text AS attempts,
       (SELECT count(*) FROM p2tr_signature_fraud_challenge_outbox_broadcast_acknowledgement)::text AS acknowledgements`
    )
    assert.deepEqual(ledger.rows[0], { attempts: "1", acknowledgements: "0" })

    const readActivationAmbiguity = async () => {
      await beginSerializable(restartedClient)
      const response = await activationProvider(
        restartedClient,
        () => 5_000
      ).attestActivationChallenge(activationRequest)
      const revalidation = normalizeOutboxRevalidation(
        (
          await restartedClient.query<Record<string, string | number>>(
            `SELECT *
               FROM p2tr_signature_fraud_outbox_activation_revalidation($1, $2)`,
            [Buffer.from(MANIFEST_HASH.slice(2), "hex"), 5_000]
          )
        ).rows[0]
      )
      await commit(restartedClient)
      return { response, revalidation }
    }
    const unacknowledged = await readActivationAmbiguity()
    assert.equal(
      unacknowledged.response.payload.state.ambiguousTransactionCount,
      1
    )
    assert.equal(unacknowledged.revalidation.ambiguousTransactionCount, 1)
    assert.ok(
      unacknowledged.response.payload.state.activationBlockingReasons.includes(
        "ambiguous-broadcast-response"
      )
    )

    await restartedClient.query(
      `INSERT INTO p2tr_signature_fraud_challenge_outbox_broadcast_acknowledgement (
          record_id, generation, variant_sequence, attempt_number, result,
          returned_transaction_hash, error, acknowledged_at_unix_ms
       ) VALUES (decode($1, 'hex'), $2, $3, $4, 'ambiguous', NULL, $5, $6)`,
      [
        initial.recordID.toString().replace(/^0x/, ""),
        0,
        0,
        1,
        "provider response was ambiguous",
        1_600,
      ]
    )
    const acknowledgedAmbiguous = await readActivationAmbiguity()
    assert.equal(
      acknowledgedAmbiguous.response.payload.state.ambiguousTransactionCount,
      1
    )
    assert.equal(
      acknowledgedAmbiguous.revalidation.ambiguousTransactionCount,
      1
    )
    await begin(restartedClient)
    const mutatedRawTransaction = `${rawTransaction}00`
    const mutatedPreparedTransaction = {
      ...durable!.preparedTransaction!,
      rawTransaction: mutatedRawTransaction,
    }
    const mutatedVariant: P2TRSignatureFraudChallengeOutboxRecord = {
      ...durable!,
      version: durable!.version + 1,
      updatedAtUnixMs: durable!.updatedAtUnixMs + 1,
      preparedTransaction: mutatedPreparedTransaction,
      preparedTransactionVariants: [
        {
          ...durable!.preparedTransactionVariants![0],
          preparedTransaction: mutatedPreparedTransaction,
        },
      ],
    }
    assert.equal(
      await restarted.compareAndSwap(
        durable!.recordID,
        durable!.version,
        mutatedVariant
      ),
      false
    )
    await commit(restartedClient)
    assert.equal(
      (await restarted.get(initial.recordID))?.preparedTransactionVariants?.[0]
        .preparedTransaction.rawTransaction,
      rawTransaction
    )
    await restartedClient.end()
    await database.client.end()
  }
)

postgresTest(
  "signs a healthy empty-outbox activation snapshot from one sample",
  async () => {
    const database = await createTestDatabase()
    let samples = 0
    await beginSerializable(database.client)
    const response = await activationProvider(database.client, () => {
      samples++
      return 5_000
    }).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(samples, 1)
    assert.equal(response.payload.state.activeGenerationCount, 0)
    assert.equal(response.payload.state.configuredSignerLaneCount, 1)
    assert.equal(response.payload.state.healthySignerLaneCount, 1)
    assert.equal(response.payload.state.danglingNonceGuardCount, 0)
    assert.equal(response.payload.state.activationBlocked, false)
    assert.equal(response.payload.state.storeID, "postgres.integration")
    assert.equal(response.payload.state.protocolID, OUTBOX_PROTOCOL_ID)
    assert.equal(response.payload.state.sender, WALLET.address.toLowerCase())
    assert.equal(
      response.payload.state.routerAddress,
      ROUTER_ADDRESS.toLowerCase()
    )
    assert.equal(
      response.payload.state.databaseConstraintHash,
      response.payload.state.schemaConstraintHash
    )
    assert.equal(response.payload.state.startupReconciliationComplete, true)
    assert.equal(response.payload.state.ambiguousTransactionCount, 0)
    assert.equal(response.payload.state.liveCandidateAuthorizationCount, 0)
    assert.deepEqual(response.payload.state.senderLanes, [
      {
        laneID: LANE_ID,
        trustDomainID: "signer.trust.integration",
        operatorFingerprint: OUTBOX_LANE_OPERATOR_FINGERPRINT,
        healthy: true,
      },
    ])
    assert.equal(response.payload.state.healthy, true)
    assert.doesNotThrow(() =>
      assertP2TRProductionOutboxHandshake(
        response.payload.state,
        outboxManifest(response.payload.state.schemaConstraintHash)
      )
    )
    await database.client.end()
  }
)

postgresTest(
  "keeps a manifest-bound full outbox activation-ready while enqueue backpressure remains",
  async () => {
    const database = await createTestDatabase(1)
    await insertRecord(database, outboxRecord(9))

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    assert.equal(response.payload.state.activeGenerationCount, 1)
    assert.equal(response.payload.state.healthy, true)
    assert.equal(response.payload.state.activationBlocked, false)
    assert.deepEqual(response.payload.state.activationBlockingReasons, [])
    assert.doesNotThrow(() =>
      assertP2TRProductionOutboxHandshake(response.payload.state, {
        ...outboxManifest(response.payload.state.schemaConstraintHash),
        maxActiveOutboxRecords: 1,
      })
    )
    await database.client.end()
  }
)

postgresTest(
  "does not report an in-bound recovery backlog as activation-blocking",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(87)
    await insertRecord(database, initial)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        initial.recordID,
        initial.version,
        selectedRecord(initial)
      ),
      true
    )
    await commit(database.client)

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 20_000,
      MANIFEST_HASH,
      undefined,
      [boundSenderLane()],
      1
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    assert.equal(response.payload.state.recoveryBacklogCount, 1)
    assert.equal(response.payload.state.healthy, true)
    assert.equal(response.payload.state.activationBlocked, false)
    assert.deepEqual(response.payload.state.activationBlockingReasons, [])
    await database.client.end()
  }
)

postgresTest(
  "bootstraps the production handshake before any readiness certificate exists",
  async () => {
    const database = await createTestDatabase()
    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000,
      MANIFEST_HASH,
      null
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    assert.equal("currentReadinessCertificate" in response.payload.state, false)
    assert.equal(response.payload.state.startupReconciliationComplete, true)
    assert.equal(response.payload.state.healthy, true)
    await database.client.end()
  }
)

postgresTest(
  "blocks activation on an unresolved legacy submission quarantine",
  async () => {
    const database = await createTestDatabase()
    await database.store.saveLegacyQuarantine({
      observationID: `0x${"c1".repeat(32)}`,
      legacyStatus: "submitting",
      submissionAttempts: 1,
      reason: "legacy submission has no authenticated outbox record",
      quarantinedAtUnixMs: 2_000,
    })

    await beginSerializable(database.client)
    const blocked = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    // The signer lanes are healthy, which is exactly the case that used to
    // report zero here because the count aliased the lane quarantine.
    assert.equal(blocked.payload.state.quarantinedSignerLaneCount, 0)
    assert.equal(blocked.payload.state.unresolvedLegacyQuarantineCount, 1)
    assert.equal(blocked.payload.state.healthy, false)
    assert.ok(
      blocked.payload.state.activationBlockingReasons.includes(
        "unresolved-legacy-submission-quarantine"
      )
    )
    assert.throws(
      () =>
        assertP2TRProductionOutboxHandshake(
          blocked.payload.state,
          outboxManifest(blocked.payload.state.schemaConstraintHash)
        ),
      /not activation-ready/
    )

    await database.client.query(
      `INSERT INTO p2tr_signature_fraud_legacy_submission_quarantine_resolution (
          observation_id, outcome, resolution_digest, reason, resolved_at_unix_ms
       ) VALUES (decode($1, 'hex'), $2, decode($3, 'hex'), $4, $5)`,
      [
        "c1".repeat(32),
        "legacy-submission-never-landed",
        "c2".repeat(32),
        "operator confirmed the legacy broadcast never landed",
        4_000,
      ]
    )

    await beginSerializable(database.client)
    const cleared = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(cleared.payload.state.unresolvedLegacyQuarantineCount, 0)
    assert.equal(cleared.payload.state.healthy, true)
    await assert.rejects(
      database.client.query(
        `UPDATE p2tr_signature_fraud_legacy_submission_quarantine_resolution
            SET reason = 'rewritten audit evidence'`
      ),
      /append-only/
    )
    await assert.rejects(
      database.client.query(
        `DELETE FROM p2tr_signature_fraud_legacy_submission_quarantine_resolution`
      ),
      /append-only/
    )
    await database.client.end()
  }
)

postgresTest(
  "retires legacy deposit intents, including rows missed by migration 005",
  async () => {
    const database = await createTestDatabase(
      1_024,
      CHAIN_ID,
      signerConfiguration(),
      4
    )
    const queuedRecord = depositBoundOutboxRecord(236)
    const reversiblePreparation = depositBoundOutboxRecord(237)
    await insertRecord(database, queuedRecord)
    await insertRecord(database, reversiblePreparation)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        reversiblePreparation.recordID,
        reversiblePreparation.version,
        selectedRecord(reversiblePreparation)
      ),
      true
    )
    await commit(database.client)

    // Make both v4 deposit hashes legacy display-order values without
    // manufacturing replacement signed intents.
    await database.client.query("SET session_replication_role = replica")
    for (const record of [queuedRecord, reversiblePreparation]) {
      await database.client.query(
        `UPDATE p2tr_signature_fraud_challenge_outbox
            SET binding_tx_hash = decode($2, 'hex')
          WHERE record_id = decode($1, 'hex')`,
        [
          record.recordID.slice(2),
          record.canonicalProvenance.fundingTxid.slice(2),
        ]
      )
    }
    await database.client.query("SET session_replication_role = origin")
    const migration = await readFile(
      new URL(
        "../migrations/005_p2tr_deposit_binding_byte_order.sql",
        import.meta.url
      ),
      "utf8"
    )
    await database.client.query(`BEGIN;\n${migration}\nCOMMIT;`)

    const durable = await database.client.query<{
      record_id: string
      binding_tx_hash: string
      canonical_funding_txid: string
      status: string
      legacy_marker: boolean
    }>(
      `SELECT encode(record_id, 'hex') AS record_id,
              encode(binding_tx_hash, 'hex') AS binding_tx_hash,
              encode(canonical_funding_txid, 'hex')
                AS canonical_funding_txid,
              status,
              legacy_deposit_binding_byte_order AS legacy_marker
         FROM p2tr_signature_fraud_challenge_outbox
        WHERE record_id IN (decode($1, 'hex'), decode($2, 'hex'))
        ORDER BY record_id`,
      [queuedRecord.recordID.slice(2), reversiblePreparation.recordID.slice(2)]
    )
    const byID = new Map(durable.rows.map((row) => [row.record_id, row]))
    for (const record of [queuedRecord, reversiblePreparation]) {
      const row = byID.get(record.recordID.slice(2))!
      assert.equal(row.binding_tx_hash, row.canonical_funding_txid)
      assert.equal(row.status, "cancelled-before-broadcast")
      assert.equal(row.legacy_marker, true)
    }
    const migrationState = await database.client.query<{
      quarantine_count: string
      constraint_validated: boolean
      active_generation_count: string
    }>(
      `SELECT (SELECT count(*)::text
                 FROM p2tr_signature_fraud_legacy_submission_quarantine
                WHERE reason LIKE 'legacy outbox intent uses display-order%')
                  AS quarantine_count,
              constraint_record.convalidated AS constraint_validated,
              capacity.active_generation_count::text
                  AS active_generation_count
         FROM pg_constraint constraint_record
         CROSS JOIN p2tr_signature_fraud_challenge_outbox_capacity capacity
        WHERE constraint_record.conrelid =
                'p2tr_signature_fraud_challenge_outbox'::regclass
          AND constraint_record.conname =
                'p2tr_outbox_deposit_binding_uses_bridge_byte_order'
          AND capacity.singleton = true`
    )
    assert.equal(migrationState.rows[0].quarantine_count, "0")
    assert.equal(migrationState.rows[0].constraint_validated, true)
    assert.equal(migrationState.rows[0].active_generation_count, "0")

    // Reconstruct the state an old migration runner could leave when an
    // already-authorized enqueue committed after migration 005's snapshot.
    const missedRecord = depositBoundOutboxRecord(239)
    await insertRecord(database, missedRecord)
    await database.client.query(
      `ALTER TABLE p2tr_signature_fraud_challenge_outbox
         DROP CONSTRAINT p2tr_outbox_deposit_binding_uses_bridge_byte_order`
    )
    await database.client.query("SET session_replication_role = replica")
    await database.client.query(
      `UPDATE p2tr_signature_fraud_challenge_outbox
          SET binding_tx_hash = decode($2, 'hex')
        WHERE record_id = decode($1, 'hex')`,
      [
        missedRecord.recordID.slice(2),
        missedRecord.canonicalProvenance.fundingTxid.slice(2),
      ]
    )
    await database.client.query("SET session_replication_role = origin")
    await database.client.query(
      `ALTER TABLE p2tr_signature_fraud_challenge_outbox
         ADD CONSTRAINT p2tr_outbox_deposit_binding_uses_bridge_byte_order
         CHECK (
           legacy_deposit_binding_byte_order OR
           canonical_input_binding_kind <> 'deposit-binding' OR
           binding_tx_hash = p2tr_reverse_bytea(canonical_funding_txid)
         ) NOT VALID`
    )

    const fenceRepairMigration = await readFile(
      new URL(
        "../migrations/006_p2tr_candidate_enqueue_generation_authority.sql",
        import.meta.url
      ),
      "utf8"
    )
    await database.client.query(`BEGIN;\n${fenceRepairMigration}\nCOMMIT;`)
    const repairedMiss = await database.client.query<{
      status: string
      legacy_marker: boolean
      constraint_validated: boolean
      active_generation_count: string
    }>(
      `SELECT outbox.status,
              outbox.legacy_deposit_binding_byte_order AS legacy_marker,
              constraint_record.convalidated AS constraint_validated,
              capacity.active_generation_count::text
                AS active_generation_count
         FROM p2tr_signature_fraud_challenge_outbox outbox
         CROSS JOIN pg_constraint constraint_record
         CROSS JOIN p2tr_signature_fraud_challenge_outbox_capacity capacity
        WHERE outbox.record_id = decode($1, 'hex')
          AND constraint_record.conrelid =
                'p2tr_signature_fraud_challenge_outbox'::regclass
          AND constraint_record.conname =
                'p2tr_outbox_deposit_binding_uses_bridge_byte_order'
          AND capacity.singleton = true`,
      [missedRecord.recordID.slice(2)]
    )
    assert.deepEqual(repairedMiss.rows, [
      {
        status: "cancelled-before-broadcast",
        legacy_marker: true,
        constraint_validated: true,
        active_generation_count: "0",
      },
    ])

    await beginSerializable(database.client)
    const activation = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(activation.payload.state.unresolvedLegacyQuarantineCount, 0)
    assert.equal(activation.payload.state.healthy, true)

    await assert.rejects(
      database.client.query(
        `UPDATE p2tr_signature_fraud_challenge_outbox
            SET legacy_deposit_binding_byte_order = false
          WHERE record_id = decode($1, 'hex')`,
        [queuedRecord.recordID.slice(2)]
      ),
      /marker is migration-owned and immutable/
    )
    await database.client.end()
  }
)

postgresTest(
  "derives candidate series from the immutable COMPLETE domain instead of the live chain",
  async () => {
    const domainChainID = 1
    const database = await createTestDatabase(1_024, domainChainID)
    try {
      const occurrenceID = `0x${"f0".repeat(32)}`
      const record = sdkObservedOutboxRecord(239, occurrenceID)
      const expectedSeriesID = computeP2TRSignatureFraudOutboxSeriesID({
        ...record.intent,
        domainChainID,
      })
      const result = await database.client.query<{ series_id: string }>(
        `SELECT encode(p2tr_candidate_enqueue_series_id(
                    decode($1, 'hex'), decode($2, 'hex'),
                    decode($3, 'hex'), $4, decode($5, 'hex'), $6,
                    decode($7, 'hex'), $8
                ), 'hex') AS series_id`,
        [
          MANIFEST_HASH.slice(2),
          occurrenceID.slice(2),
          record.intent.bridgeChallengeKey.toPrefixedString().slice(2),
          record.intent.inputIndex,
          record.canonicalProvenance.inputOutputKey.slice(2),
          record.canonicalProvenance.inputBindingKind,
          record.canonicalProvenance.fundingTxid.slice(2),
          record.canonicalProvenance.fundingVout,
        ]
      )

      assert.equal(result.rows[0].series_id, expectedSeriesID.slice(2))
    } finally {
      await database.client.end()
    }
  }
)

postgresTest(
  "blocks a generation-required record stranded by a rotated-out manifest",
  async () => {
    const database = await createTestDatabase()
    const occurrenceID = `0x${"f1".repeat(32)}`
    const record = sdkObservedOutboxRecord(240, occurrenceID)
    assert.equal(
      record.intent.observationID.toPrefixedString(),
      record.intent.bridgeChallengeKey.toPrefixedString()
    )
    await insertRecord(database, record)
    // A restore or replication path can land a row without running the status
    // triggers; that is precisely the state the audit has to see.
    await database.client.query("SET session_replication_role = replica")
    await database.client.query(
      `UPDATE p2tr_signature_fraud_challenge_outbox
          SET status = 'generation-required',
              nonce_disposition_id = decode($2, 'hex'),
              lane_released_at_unix_ms = $3
        WHERE record_id = decode($1, 'hex')`,
      [record.recordID.slice(2), "e9".repeat(32), 3_000]
    )
    // The capacity counter is trigger-maintained, so it has to follow the row
    // into its terminal status by hand or the audit reports that mismatch
    // instead of the one under test.
    await database.client.query(
      `UPDATE p2tr_signature_fraud_challenge_outbox_capacity
          SET active_generation_count = 0
        WHERE singleton = true`
    )
    await database.client.query("SET session_replication_role = origin")

    type CandidateAuthority = {
      expected_series_id: Buffer
      expected_generation: number
      expected_disposition: string
      expected_predecessor_id: Buffer | null
      expected_evidence_id: Buffer | null
    }
    const readAuthority = async (): Promise<CandidateAuthority> =>
      (
        await database.client.query<CandidateAuthority>(
          `SELECT *
             FROM p2tr_candidate_enqueue_expected_authority(
               decode($1, 'hex'), decode($2, 'hex'), decode($3, 'hex'),
               decode($4, 'hex'), decode($5, 'hex'), $6,
               decode($7, 'hex'), $8, decode($9, 'hex'), $10
             )`,
          [
            record.canonicalProvenance.manifestHash.slice(2),
            record.intent.observationID.toPrefixedString().slice(2),
            record.intent.bridgeChallengeKey.toPrefixedString().slice(2),
            record.evidenceCheckpoint.bitcoinTxHash.slice(2),
            record.evidenceCheckpoint.bitcoinWitnessTxHash.slice(2),
            record.evidenceCheckpoint.bitcoinInputIndex,
            record.canonicalProvenance.inputOutputKey.slice(2),
            record.canonicalProvenance.inputBindingKind,
            record.canonicalProvenance.fundingTxid.slice(2),
            record.canonicalProvenance.fundingVout,
          ]
        )
      ).rows[0]
    const successorAuthority = await readAuthority()
    assert.equal(
      successorAuthority.expected_series_id.toString("hex"),
      record.seriesID.slice(2)
    )
    assert.equal(successorAuthority.expected_generation, 1)
    assert.equal(successorAuthority.expected_disposition, "nonce-disposition")
    assert.equal(
      successorAuthority.expected_predecessor_id?.toString("hex"),
      record.recordID.slice(2)
    )
    assert.equal(
      successorAuthority.expected_evidence_id?.toString("hex"),
      "e9".repeat(32)
    )

    await database.client.query("SET session_replication_role = replica")
    await database.client.query(
      `UPDATE p2tr_watchtower_activation_manifest
          SET payload = jsonb_set(
                payload,
                '{outbox,routerAddress}',
                to_jsonb($1::text)
              )
        WHERE singleton = true`,
      [`0x${"d5".repeat(20)}`]
    )
    await database.client.query("SET session_replication_role = origin")
    const routerRotatedAuthority = await readAuthority()
    assert.notEqual(
      routerRotatedAuthority.expected_series_id.toString("hex"),
      record.seriesID.slice(2)
    )
    assert.equal(routerRotatedAuthority.expected_generation, 0)
    assert.equal(routerRotatedAuthority.expected_disposition, "initial")
    assert.equal(routerRotatedAuthority.expected_predecessor_id, null)
    assert.equal(routerRotatedAuthority.expected_evidence_id, null)
    await database.client.query("SET session_replication_role = replica")
    await database.client.query(
      `UPDATE p2tr_watchtower_activation_manifest
          SET payload = jsonb_set(
                payload,
                '{outbox,routerAddress}',
                to_jsonb($1::text)
              )
        WHERE singleton = true`,
      [ROUTER_ADDRESS]
    )
    await database.client.query("SET session_replication_role = origin")

    await beginSerializable(database.client)
    const pending = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    // Its successor is created by the enqueue path this same gate authorizes,
    // so a current-manifest record owing one is reported, never blocking.
    assert.equal(pending.payload.state.pendingGenerationSuccessorCount, 1)
    assert.equal(pending.payload.state.staleManifestGenerationSuccessorCount, 0)
    assert.equal(pending.payload.state.activeOldManifestGenerationCount, 0)
    assert.equal(pending.payload.state.healthy, true)

    await database.client.query("SET session_replication_role = replica")
    await database.client.query(
      `UPDATE p2tr_signature_fraud_challenge_outbox
          SET activation_manifest_hash = decode($2, 'hex'),
              canonical_provenance_manifest_hash = decode($2, 'hex')
        WHERE record_id = decode($1, 'hex')`,
      [record.recordID.slice(2), "d4".repeat(32)]
    )
    await database.client.query("SET session_replication_role = origin")

    await beginSerializable(database.client)
    const stranded = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    // Terminal for capacity, so the old-manifest generation count still reads
    // zero -- the successor audit is the only thing that sees this record.
    assert.equal(stranded.payload.state.activeOldManifestGenerationCount, 0)
    assert.equal(
      stranded.payload.state.staleManifestGenerationSuccessorCount,
      1
    )
    assert.equal(stranded.payload.state.startupReconciliationComplete, false)
    assert.equal(stranded.payload.state.healthy, false)
    assert.ok(
      stranded.payload.state.activationBlockingReasons.includes(
        "stale-manifest-generation-successor"
      )
    )
    await database.client.end()
  }
)

postgresTest(
  "refuses a lane whose stored configuration is not the bound one",
  async () => {
    const database = await createTestDatabase()
    for (const drifted of [
      boundSenderLane({ signerCodeHash: `0x${"d1".repeat(32)}` }),
      boundSenderLane({ signerIdentity: "signer-b" }),
      boundSenderLane({ sender: `0x${"d2".repeat(20)}` }),
      boundSenderLane({ policyHash: `0x${"d3".repeat(32)}` }),
      boundSenderLane({ configurationHash: `0x${"d5".repeat(32)}` }),
    ]) {
      await beginSerializable(database.client)
      const response = await activationProvider(
        database.client,
        () => 5_000,
        MANIFEST_HASH,
        undefined,
        [drifted]
      ).attestActivationChallenge(activationRequest)
      await commit(database.client)
      // The lane ID is present and unquarantined, which is all the old
      // predicate looked at.
      assert.equal(response.payload.state.configuredSignerLaneCount, 1)
      assert.equal(response.payload.state.quarantinedSignerLaneCount, 0)
      assert.equal(response.payload.state.laneConfigurationMismatchCount, 1)
      assert.deepEqual(
        response.payload.state.senderLanes.map((lane) => lane.healthy),
        [false]
      )
      assert.equal(response.payload.state.healthy, false)
      assert.ok(
        response.payload.state.activationBlockingReasons.includes(
          "manifest-bound-signer-lane-configuration-mismatch"
        )
      )
    }
    await beginSerializable(database.client)
    const wrongChain = await activationProvider(
      database.client,
      () => 5_000,
      MANIFEST_HASH,
      undefined,
      [boundSenderLane({ chainID: CHAIN_ID + 1 })]
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(wrongChain.payload.state.laneConfigurationMismatchCount, 1)
    assert.deepEqual(
      wrongChain.payload.state.senderLanes.map((lane) => lane.healthy),
      [false]
    )
    assert.ok(
      wrongChain.payload.state.activationBlockingReasons.includes(
        "manifest-bound-signer-lane-configuration-mismatch"
      )
    )
    await database.client.end()
  }
)

postgresTest(
  "refuses an extra same-ID lane configured on another chain",
  async () => {
    const database = await createTestDatabase()
    await beginSerializable(database.client)
    const signed = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    const {
      configurationHash: _configurationHash,
      configuredAtUnixMs: _configuredAtUnixMs,
      ...primary
    } = signerConfiguration()
    const additionalBinding = {
      ...primary,
      chainID: CHAIN_ID + 1,
      signerIdentity: "signer-b",
      sender: `0x${"d6".repeat(20)}`,
    }
    await begin(database.client)
    await database.store.installSignerLaneConfiguration({
      ...additionalBinding,
      configurationHash:
        computeP2TRProductionSignerLaneConfigurationHash(additionalBinding),
      configuredAtUnixMs: 1_001,
    })
    await commit(database.client)

    await beginSerializable(database.client)
    const revalidated = normalizeOutboxRevalidation(
      (
        await database.client.query<Record<string, string | number>>(
          `SELECT *
             FROM p2tr_signature_fraud_outbox_activation_revalidation($1, $2)`,
          [Buffer.from(MANIFEST_HASH.slice(2), "hex"), 5_000]
        )
      ).rows[0]
    )
    await commit(database.client)
    assert.equal(revalidated.configuredSignerLaneCount, 2)
    assert.notEqual(
      revalidated.configuredSignerLaneSetHash,
      signed.payload.state.configuredSignerLaneSetHash
    )
    assert.throws(
      () =>
        assertP2TRProductionOutboxRevalidation(
          revalidated,
          signed.payload.state,
          outboxManifest(signed.payload.state.schemaConstraintHash)
        ),
      /changed after its activation handshake was signed/
    )

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    assert.equal(response.payload.state.configuredSignerLaneCount, 2)
    assert.deepEqual(response.payload.state.senderLanes, [
      {
        laneID: LANE_ID,
        trustDomainID: "signer.trust.integration",
        operatorFingerprint: OUTBOX_LANE_OPERATOR_FINGERPRINT,
        healthy: true,
      },
    ])
    assert.equal(response.payload.state.healthy, false)
    assert.ok(
      response.payload.state.activationBlockingReasons.includes(
        "manifest-bound-signer-lane-mismatch"
      )
    )
    await database.client.end()
  }
)

postgresTest(
  "re-derives the outbox safety sample inside the readiness transaction",
  async () => {
    const database = await createTestDatabase()
    const revalidate = async (sampledAtUnixMs: number) =>
      normalizeOutboxRevalidation(
        (
          await database.client.query<Record<string, string | number>>(
            `SELECT *
               FROM p2tr_signature_fraud_outbox_activation_revalidation($1, $2)`,
            [Buffer.from(MANIFEST_HASH.slice(2), "hex"), sampledAtUnixMs]
          )
        ).rows[0]
      )

    await beginSerializable(database.client)
    const signed = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    const clean = await revalidate(5_000)
    await commit(database.client)
    assert.deepEqual(clean, {
      activationBlockingCriticalAlertCount: 0,
      ambiguousTransactionCount: 0,
      unresolvedLegacyQuarantineCount: 0,
      recoveryBacklogCount: 0,
      activeGenerationCount: 0,
      configuredSignerLaneCount: 1,
      configuredSignerLaneSetHash:
        signed.payload.state.configuredSignerLaneSetHash,
      quarantinedSignerLaneCount: 0,
      activeOldManifestGenerationCount: 0,
      staleManifestGenerationSuccessorCount: 0,
      activeSignerInvocationCount: 0,
      activeNonceReleaseAttemptCount: 0,
    })
    assert.doesNotThrow(() =>
      assertP2TRProductionOutboxRevalidation(
        clean,
        signed.payload.state,
        outboxManifest(signed.payload.state.schemaConstraintHash)
      )
    )

    // Ordinary enqueue activity can commit after the provider signs and before
    // the readiness transaction acquires its exclusive fence. Capacity is
    // enforced by the INSERT trigger, so this drift is not a readiness blocker.
    await insertRecord(database, outboxRecord(184))
    await beginSerializable(database.client)
    const activeGenerationMoved = await revalidate(5_500)
    await commit(database.client)
    assert.equal(activeGenerationMoved.activeGenerationCount, 1)
    assert.doesNotThrow(() =>
      assertP2TRProductionOutboxRevalidation(
        activeGenerationMoved,
        signed.payload.state,
        outboxManifest(signed.payload.state.schemaConstraintHash)
      )
    )

    // The outbox transitions after signing: exactly the window the readiness
    // transaction could previously mint straight through.
    await database.store.saveLegacyQuarantine({
      observationID: `0x${"c3".repeat(32)}`,
      legacyStatus: "broadcast-pending",
      submissionAttempts: 2,
      reason: "legacy submission has no authenticated outbox record",
      quarantinedAtUnixMs: 6_000,
    })
    await beginSerializable(database.client)
    const moved = await revalidate(6_000)
    await commit(database.client)
    assert.equal(moved.unresolvedLegacyQuarantineCount, 1)
    assert.throws(
      () =>
        assertP2TRProductionOutboxRevalidation(
          moved,
          signed.payload.state,
          outboxManifest(signed.payload.state.schemaConstraintHash)
        ),
      /changed after its activation handshake was signed/
    )
    await database.client.end()
  }
)

postgresTest(
  "changes the signed schema hash when a terminal view body drifts",
  async () => {
    const database = await createTestDatabase()
    await beginSerializable(database.client)
    const baseline = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    await database.client.query(
      `CREATE OR REPLACE VIEW
         p2tr_signature_fraud_challenge_nonce_release_terminal AS
       SELECT release_request_id, attempt_sequence, result_kind AS outcome
         FROM p2tr_signature_fraud_challenge_nonce_release_result
        WHERE result_kind IN ('released', 'already-released') AND false
       UNION ALL
       SELECT release_request_id, attempt_sequence, outcome
         FROM p2tr_signature_fraud_challenge_nonce_release_resolution
        WHERE outcome IN ('released', 'already-released')`
    )

    await beginSerializable(database.client)
    const drifted = await activationProvider(
      database.client,
      () => 5_001
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.notEqual(
      drifted.payload.state.schemaConstraintHash,
      baseline.payload.state.schemaConstraintHash
    )
    await database.client.end()
  }
)

postgresTest(
  "changes the signed schema hash when trigger state or constraint helpers drift",
  async () => {
    const database = await createTestDatabase()
    const attestSchema = async (nowUnixMs: number) => {
      await beginSerializable(database.client)
      const response = await activationProvider(
        database.client,
        () => nowUnixMs
      ).attestActivationChallenge(activationRequest)
      await commit(database.client)
      return response.payload.state.schemaConstraintHash
    }
    const baseline = await attestSchema(5_000)

    await database.client.query(
      `ALTER TABLE p2tr_signature_fraud_challenge_critical_alert
         DISABLE TRIGGER p2tr_signature_fraud_reject_critical_alert_mutation_trigger`
    )
    const disabledTrigger = await attestSchema(5_001)
    assert.notEqual(disabledTrigger, baseline)
    await database.client.query(
      `ALTER TABLE p2tr_signature_fraud_challenge_critical_alert
         ENABLE TRIGGER p2tr_signature_fraud_reject_critical_alert_mutation_trigger`
    )

    await database.client.query(
      `ALTER TABLE p2tr_candidate_enqueue_transaction_guard
         DISABLE TRIGGER p2tr_candidate_enqueue_transaction_guard_immutable_trigger`
    )
    const disabledEnqueueJournalTrigger = await attestSchema(5_002)
    assert.notEqual(disabledEnqueueJournalTrigger, baseline)
    await database.client.query(
      `ALTER TABLE p2tr_candidate_enqueue_transaction_guard
         ENABLE TRIGGER p2tr_candidate_enqueue_transaction_guard_immutable_trigger`
    )

    await database.client.query(
      `ALTER TABLE p2tr_watchtower_activation_manifest
         ADD COLUMN schema_hash_drift_probe boolean`
    )
    const driftedActivationManifestTable = await attestSchema(5_003)
    assert.notEqual(driftedActivationManifestTable, baseline)
    await database.client.query(
      `ALTER TABLE p2tr_watchtower_activation_manifest
         DROP COLUMN schema_hash_drift_probe`
    )
    assert.equal(await attestSchema(5_004), baseline)

    await database.client.query(
      `ALTER TABLE p2tr_watchtower_activation_manifest
         DISABLE TRIGGER p2tr_watchtower_activation_manifest_monotonic_trigger`
    )
    const disabledActivationManifestTrigger = await attestSchema(5_005)
    assert.notEqual(disabledActivationManifestTrigger, baseline)
    await database.client.query(
      `ALTER TABLE p2tr_watchtower_activation_manifest
         ENABLE TRIGGER p2tr_watchtower_activation_manifest_monotonic_trigger`
    )
    assert.equal(await attestSchema(5_006), baseline)

    await database.client.query(
      `CREATE OR REPLACE FUNCTION p2tr_reverse_bytea(value bytea)
       RETURNS bytea
       LANGUAGE sql
       IMMUTABLE
       STRICT
       PARALLEL SAFE
       AS $$ SELECT value $$`
    )
    const driftedHelper = await attestSchema(5_007)
    assert.notEqual(driftedHelper, baseline)

    await database.client.query(
      `CREATE OR REPLACE FUNCTION p2tr_watchtower_activation_manifest_monotonic()
       RETURNS trigger
       LANGUAGE plpgsql
       AS $$ BEGIN RETURN NEW; END $$`
    )
    const driftedActivationManifestFunction = await attestSchema(5_008)
    assert.notEqual(driftedActivationManifestFunction, driftedHelper)
    await database.client.end()
  }
)

postgresTest(
  "rejects one signer identity configured for multiple lanes",
  async () => {
    const database = await createTestDatabase()
    await begin(database.client)
    const first = signerConfiguration()
    const secondWithoutHash = {
      ...first,
      laneID: "lane-b",
      configurationHash: undefined,
      configuredAtUnixMs: undefined,
    }
    delete secondWithoutHash.configurationHash
    delete secondWithoutHash.configuredAtUnixMs
    await assert.rejects(
      database.store.installSignerLaneConfiguration({
        ...secondWithoutHash,
        configurationHash:
          computeP2TRProductionSignerLaneConfigurationHash(secondWithoutHash),
        configuredAtUnixMs: 1_001,
      }),
      /duplicate key value violates unique constraint/
    )
    await database.client.query("ROLLBACK")
    await database.client.end()
  }
)

postgresTest(
  "returns false instead of aborting when a selected signer lane is occupied",
  async () => {
    const database = await createTestDatabase()
    const occupied = outboxRecord(88)
    const candidate = outboxRecord(89)
    await insertRecord(database, occupied)
    await insertRecord(database, candidate)

    const occupiedSelection = selectedRecord(occupied)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        occupied.recordID,
        occupied.version,
        occupiedSelection
      ),
      true
    )
    await commit(database.client)

    const competingSelection = selectedRecord(candidate)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        candidate.recordID,
        candidate.version,
        competingSelection
      ),
      false
    )
    await commit(database.client)

    const durable = await database.store.get(candidate.recordID)
    assert.equal(durable?.status, "queued")
    assert.equal(durable?.selectedLaneID, undefined)
    assert.equal(durable?.preparationSender, undefined)
    await database.client.end()
  }
)

postgresTest(
  "blocks activation when every configured lane is quarantined",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(90)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    const quarantine = {
      laneID: LANE_ID,
      signerIdentity: SIGNER_IDENTITY,
      expectedSender: WALLET.address,
      expectedNonce: 7,
      reservationID: reserved.reservedNonce!.reservationID.toPrefixedString(),
      reasonCode: "ambiguous-signer-invocation" as const,
      quarantinedAtUnixMs: 1_300,
      reason: "signer response was ambiguous",
      detailsDigest: `0x${"f1".repeat(32)}`,
    }
    const quarantined: P2TRSignatureFraudChallengeOutboxRecord = {
      ...reserved,
      status: "quarantined",
      version: reserved.version + 1,
      updatedAtUnixMs: 1_300,
      preparationLease: undefined,
      signerQuarantines: [quarantine],
      lastError: quarantine.reason,
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        reserved.recordID,
        reserved.version,
        quarantined
      ),
      true
    )
    await commit(database.client)

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(response.payload.state.configuredSignerLaneCount, 1)
    assert.equal(response.payload.state.quarantinedSignerLaneCount, 1)
    assert.equal(response.payload.state.healthySignerLaneCount, 0)
    assert.ok(
      response.payload.state.activationBlockingReasons.includes(
        "no-healthy-manifest-bound-signer-lane"
      )
    )
    await database.client.end()
  }
)

postgresTest(
  "blocks activation on a durable nonce guard not linked to its record",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(120)
    await insertRecord(database, initial)
    await begin(database.client)
    const selected = selectedRecord(initial)
    assert.equal(
      await database.store.compareAndSwap(initial.recordID, 0, selected),
      true
    )
    await database.client.query(
      `INSERT INTO p2tr_signature_fraud_challenge_nonce_guard (
        nonce_guard_id, record_id, guard_kind, chain_id, signer_lane_id,
        signer_identity, sender, transaction_nonce, reservation_binding,
        reservation_epoch, guarded_at_unix_ms
     ) VALUES (
        decode($1, 'hex'), decode($2, 'hex'), 'bound-reservation', $3,
        $4, $5, decode($6, 'hex'), 7, decode('01', 'hex'), 1, 1200
     )`,
      [
        "f2".repeat(32),
        initial.recordID.slice(2),
        CHAIN_ID,
        LANE_ID,
        SIGNER_IDENTITY,
        WALLET.address.slice(2),
      ]
    )
    await commit(database.client)

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(response.payload.state.unresolvedNonceGuardCount, 1)
    assert.equal(response.payload.state.danglingNonceGuardCount, 1)
    assert.ok(
      response.payload.state.activationBlockingReasons.includes(
        "dangling-unaccounted-nonce-guard"
      )
    )
    await database.client.end()
  }
)

postgresTest(
  "rotates policy manifests atomically, invalidates readiness, and ignores historical lanes",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(150)
    await insertRecord(database, initial)
    const nextManifest = `0x${"f3".repeat(32)}`
    const old = signerConfiguration()
    const nextWithoutHash = {
      ...old,
      activationManifestHash: nextManifest,
      policyHash: `0x${"f4".repeat(32)}`,
      configurationHash: undefined,
      configuredAtUnixMs: undefined,
    }
    delete nextWithoutHash.configurationHash
    delete nextWithoutHash.configuredAtUnixMs
    const nextConfigurationHash =
      computeP2TRProductionSignerLaneConfigurationHash(nextWithoutHash)
    await begin(database.client)
    await database.store.installSignerLaneConfiguration({
      ...nextWithoutHash,
      configurationHash: nextConfigurationHash,
      configuredAtUnixMs: 2_000,
    })
    await commit(database.client)
    await database.client.query(
      `INSERT INTO p2tr_readiness_certificates (
          certificate_id, certificate_generation, manifest_hash,
          manifest_activation_sequence, primary_bitcoin_generation,
          primary_bitcoin_root, primary_bitcoin_semantic_root,
          bitcoin_height, bitcoin_hash, ethereum_journal_generation,
          ethereum_history_root, ethereum_block_number, ethereum_block_hash,
          provider_read_set_hash, payload
       ) VALUES ($1, 1, $2, 1, 1, $3, $4, $5, $6, 1, $7, $8, $9, $10, '{}'::jsonb)`,
      [
        hexBuffer(initial.canonicalProvenance.readinessCertificateID),
        hexBuffer(MANIFEST_HASH),
        hexBuffer(initial.canonicalProvenance.historyRoot),
        hexBuffer(initial.canonicalProvenance.eventSetHash),
        initial.evidenceCheckpoint.bitcoinCursorBlockHeight,
        hexBuffer(initial.evidenceCheckpoint.bitcoinCursorBlockHash),
        hexBuffer(initial.canonicalProvenance.historyRoot),
        initial.canonicalProvenance.throughBlockNumber,
        hexBuffer(initial.canonicalProvenance.throughBlockHash),
        hexBuffer(initial.canonicalProvenance.provenanceFingerprint),
      ]
    )
    await begin(database.client)
    await database.client.query(
      `UPDATE p2tr_watchtower_activation_manifest
        SET activation_sequence = 2,
            manifest_hash = decode($1, 'hex'),
            payload = '{"sequence":2,"outbox":{"maxActiveOutboxRecords":1024}}'::jsonb,
            envelope = '{"sequence":2}'::jsonb
      WHERE singleton`,
      [nextManifest.slice(2)]
    )
    await commit(database.client)

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000,
      nextManifest,
      undefined,
      // The rotation replaces the lane's policy, so the deployment binding has
      // to name the rotated configuration -- binding the retired one is now
      // exactly the mismatch the handshake refuses.
      [
        boundSenderLane({
          policyHash: nextWithoutHash.policyHash,
          configurationHash: nextConfigurationHash,
        }),
      ]
    ).attestActivationChallenge(activationRequestFor(nextManifest))
    const rotated = await database.store.get(initial.recordID)
    await commit(database.client)
    const readiness = await database.client.query<{
      is_current: boolean
      invalidated: boolean
    }>(
      `SELECT is_current, invalidated_at IS NOT NULL AS invalidated
         FROM p2tr_readiness_certificates
        WHERE certificate_id = $1`,
      [hexBuffer(initial.canonicalProvenance.readinessCertificateID)]
    )
    assert.equal(rotated?.status, "cancelled-provenance-invalidated")
    assert.deepEqual(readiness.rows, [{ is_current: false, invalidated: true }])
    assert.equal(response.payload.state.manifestActivationSequence, 2)
    assert.equal(response.payload.state.configuredSignerLaneCount, 1)
    assert.equal(response.payload.state.healthySignerLaneCount, 1)
    assert.equal(response.payload.state.activeOldManifestGenerationCount, 0)
    assert.equal(response.payload.state.activationBlocked, false)
    await database.client.end()
  }
)

/**
 * The record shape a canonical rollback races: the signer RPC has been issued
 * for the reserved lane, but nothing has come back, so no signed state exists
 * and `signerInvocationStartedAtUnixMs` is still unset.
 */
function activeInitialSignerBoundary(
  reserved: P2TRSignatureFraudChallengeOutboxRecord,
  now = 1_300
): P2TRSignatureFraudChallengeOutboxRecord {
  return {
    ...reserved,
    version: reserved.version + 1,
    updatedAtUnixMs: now,
    activeSignerInvocationStartedAtUnixMs: now,
    activeSignerInvocationID: boundaryInvocationID(now),
  }
}

/**
 * The exact transition the worker performs when it observes the signer RPC
 * return after a canonical rollback preserved the active boundary.
 */
function reconciliationTransition(
  current: P2TRSignatureFraudChallengeOutboxRecord,
  now = 2_400
): P2TRSignatureFraudChallengeOutboxRecord {
  return {
    ...current,
    status: "provenance-invalidated-awaiting-reconciliation",
    version: current.version + 1,
    preparationLease: undefined,
    preparationResumeStatus: undefined,
    activeSignerInvocationStartedAtUnixMs: undefined,
    activeSignerInvocationID: undefined,
    signerInvocationStartedAtUnixMs:
      current.signerInvocationStartedAtUnixMs ??
      current.activeSignerInvocationStartedAtUnixMs,
    updatedAtUnixMs: now,
    lastError: "signer invocation failed after the canonical invalidation CAS",
  }
}

async function rotateActivationManifest(
  database: TestDatabase,
  manifestHash: string,
  maxActiveOutboxRecords = 1_024
): Promise<void> {
  await begin(database.client)
  await database.client.query(
    `UPDATE p2tr_watchtower_activation_manifest
        SET activation_sequence = 2,
            manifest_hash = decode($1, 'hex'),
            payload = jsonb_build_object(
              'sequence', 2,
              'outbox', jsonb_build_object(
                'maxActiveOutboxRecords', $2::integer
              )
            ),
            envelope = '{"sequence":2}'::jsonb
      WHERE singleton`,
    [manifestHash.slice(2), maxActiveOutboxRecords]
  )
  await commit(database.client)
}

/**
 * The reconciliation CAS as raw SQL. Manifest rotation transitions rows inside
 * the database trigger, so the adapter record does not carry the rotation
 * evidence; this reproduces the durable transition the resolver performs.
 */
async function forceDurableReconciliation(
  database: TestDatabase,
  recordID: string
): Promise<void> {
  await database.client.query(
    `UPDATE p2tr_signature_fraud_challenge_outbox
        SET status = 'provenance-invalidated-awaiting-reconciliation',
            version = version + 1,
            preparation_lease_owner = NULL,
            preparation_lease_expires_at_unix_ms = NULL,
            preparation_resume_status = NULL,
            active_signer_invocation_started_at_unix_ms = NULL,
            active_signer_invocation_id = NULL,
            signer_invocation_started_at_unix_ms = coalesce(
                signer_invocation_started_at_unix_ms,
                active_signer_invocation_started_at_unix_ms
            ),
            signer_invocation_id = coalesce(
                signer_invocation_id,
                active_signer_invocation_id
            ),
            updated_at_unix_ms = updated_at_unix_ms + 1,
            record_state = jsonb_set(
                jsonb_set(
                    jsonb_set(
                        record_state - 'preparationLease'
                                    - 'preparationResumeStatus'
                                    - 'activeSignerInvocationStartedAtUnixMs',
                        '{status}',
                        to_jsonb(
                            'provenance-invalidated-awaiting-reconciliation'
                                ::text
                        ),
                        true
                    ),
                    '{version}',
                    to_jsonb(version + 1),
                    true
                ),
                '{updatedAtUnixMs}',
                to_jsonb(updated_at_unix_ms + 1),
                true
            )
      WHERE record_id = decode($1, 'hex')`,
    [recordID.slice(2)]
  )
}

postgresTest(
  "keeps an activation-blocking incident for an active-initial signer boundary",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(53)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    const boundary = activeInitialSignerBoundary(reserved)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        reserved.recordID,
        reserved.version,
        boundary
      ),
      true
    )
    await commit(database.client)

    await begin(database.client)
    const [invalidated] = await database.store.invalidateCanonicalProvenance(
      invalidationEvidence(initial)
    )
    await commit(database.client)
    // The issued signer RPC keeps the preparation claim; nothing escaped yet.
    assert.equal(invalidated.status, "preparing")
    assert.equal(invalidated.signerInvocationStartedAtUnixMs, undefined)
    assert.equal(invalidated.activeSignerInvocationStartedAtUnixMs, 1_300)

    const incidents = await database.client.query<{
      kind: string
      blocking: boolean
    }>(
      `SELECT incident_kind AS kind, activation_blocking AS blocking
         FROM p2tr_signature_fraud_challenge_provenance_incident`
    )
    assert.deepEqual(incidents.rows, [
      { kind: "signer-boundary-active", blocking: true },
    ])

    // Without that incident the status trigger rejects this CAS and the
    // resolver can never retire the boundary.
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        invalidated.recordID,
        invalidated.version,
        reconciliationTransition(invalidated)
      ),
      true
    )
    await commit(database.client)
    const durable = await database.store.get(initial.recordID)
    assert.equal(
      durable?.status,
      "provenance-invalidated-awaiting-reconciliation"
    )
    await database.client.end()
  }
)

postgresTest(
  "retires the incident when the boundary is proven never to have reached the signer",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(63)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    const boundary = activeInitialSignerBoundary(reserved)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        reserved.recordID,
        reserved.version,
        boundary
      ),
      true
    )
    await commit(database.client)

    await begin(database.client)
    const [invalidated] = await database.store.invalidateCanonicalProvenance(
      invalidationEvidence(initial)
    )
    await commit(database.client)
    assert.equal(invalidated.activeSignerInvocationStartedAtUnixMs, 1_300)

    // This is the exact predicate the activation handshake gates on.
    const blockingIncidents = async (): Promise<number> => {
      const result = await database.client.query<{ count: string }>(
        `SELECT count(*)::text AS count
           FROM p2tr_signature_fraud_challenge_provenance_incident incident
          WHERE incident.activation_blocking
            AND NOT EXISTS (
                  SELECT 1
                    FROM p2tr_signature_fraud_challenge_provenance_incident_resolution ir
                   WHERE ir.incident_id = incident.incident_id
                )`
      )
      return Number(result.rows[0].count)
    }
    assert.equal(await blockingIncidents(), 1)

    assert.ok(invalidated.reservedNonce)
    const retiredBoundary = {
      signerInvocationID: boundaryInvocationID(1_300),
      startedAtUnixMs: 1_300,
      preparationAttempts: invalidated.preparationAttempts,
      nonceReservationID: invalidated.reservedNonce.reservationID.toString(),
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwapRetiringUninvokedSignerBoundary(
        invalidated.recordID,
        invalidated.version,
        {
          ...invalidated,
          version: invalidated.version + 1,
          activeSignerInvocationStartedAtUnixMs: undefined,
          activeSignerInvocationID: undefined,
          updatedAtUnixMs: 2_400,
        },
        retiredBoundary,
        2_400
      ),
      true
    )
    await commit(database.client)

    // The barrier-clearing swap and the retirement land together.
    const durable = await database.store.get(initial.recordID)
    assert.equal(durable?.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(await blockingIncidents(), 0)

    const resolution = await database.client.query<{
      started: string
      attempts: number
    }>(
      `SELECT boundary_started_at_unix_ms::text AS started,
              preparation_attempts AS attempts
         FROM p2tr_signature_fraud_challenge_provenance_incident_resolution`
    )
    assert.equal(resolution.rows.length, 1)
    assert.equal(resolution.rows[0].started, "1300")
    assert.equal(
      resolution.rows[0].attempts,
      retiredBoundary.preparationAttempts
    )

    // Retirement evidence is append-only, exactly like the incident it clears.
    await assert.rejects(
      database.client.query(
        `DELETE FROM p2tr_signature_fraud_challenge_provenance_incident_resolution`
      )
    )
    await database.client.end()
  }
)

postgresTest(
  "refuses to retire an incident for a boundary that may have escaped",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(64)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    const boundary = activeInitialSignerBoundary(reserved)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        reserved.recordID,
        reserved.version,
        boundary
      ),
      true
    )
    await commit(database.client)
    await begin(database.client)
    const [invalidated] = await database.store.invalidateCanonicalProvenance(
      invalidationEvidence(initial)
    )
    await commit(database.client)

    assert.ok(invalidated.reservedNonce)
    // Historical proof that a signer invocation began. Written directly so the
    // guard is exercised even if a future caller bypasses the TypeScript path;
    // the version/timestamp bump keeps the monotonic-CAS trigger satisfied.
    await database.client.query(
      `UPDATE p2tr_signature_fraud_challenge_outbox
          SET signer_invocation_started_at_unix_ms = 1300,
              version = version + 1,
              updated_at_unix_ms = updated_at_unix_ms + 1,
              record_state = jsonb_set(
                jsonb_set(
                  jsonb_set(
                    record_state,
                    '{signerInvocationStartedAtUnixMs}',
                    to_jsonb(1300)
                  ),
                  '{version}',
                  to_jsonb((record_state ->> 'version')::bigint + 1)
                ),
                '{updatedAtUnixMs}',
                to_jsonb((record_state ->> 'updatedAtUnixMs')::bigint + 1)
              )
        WHERE record_id = decode($1, 'hex')`,
      [initial.recordID.replace(/^0x/i, "")]
    )

    // Defence in depth: the database itself must refuse, independently of any
    // predicate the caller claims to have checked.
    await assert.rejects(
      database.client.query(
        `INSERT INTO p2tr_signature_fraud_challenge_provenance_incident_resolution (
            incident_id, record_id, provenance_invalidation_id,
            boundary_started_at_unix_ms, preparation_attempts,
            nonce_reservation_id, resolution_digest, resolved_at_unix_ms
         )
         SELECT incident_id, record_id, provenance_invalidation_id,
                1300, 0,
                decode(repeat('11', 32), 'hex'),
                decode(repeat('22', 32), 'hex'),
                2400
           FROM p2tr_signature_fraud_challenge_provenance_incident`
      ),
      /no signer escape evidence/
    )

    // The incident therefore stays activation-blocking.
    const blocking = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_provenance_incident incident
        WHERE incident.activation_blocking
          AND NOT EXISTS (
                SELECT 1
                  FROM p2tr_signature_fraud_challenge_provenance_incident_resolution ir
                 WHERE ir.incident_id = incident.incident_id
              )`
    )
    assert.equal(blocking.rows[0].count, "1")
    await database.client.end()
  }
)

postgresTest(
  "excludes a genuinely inactive unsigned preparation from provenance incidents",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(54)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    assert.equal(reserved.activeSignerInvocationStartedAtUnixMs, undefined)

    await begin(database.client)
    const [invalidated] = await database.store.invalidateCanonicalProvenance(
      invalidationEvidence(initial)
    )
    await commit(database.client)
    assert.equal(invalidated.status, "preparing")
    const incidents = await database.client.query<{ total: string }>(
      `SELECT count(*)::text AS total
         FROM p2tr_signature_fraud_challenge_provenance_incident`
    )
    assert.equal(incidents.rows[0].total, "0")

    // The same CAS the previous test admits is exactly what the status trigger
    // must reject while no activation-blocking incident exists.
    await begin(database.client)
    await assert.rejects(
      database.store.compareAndSwap(
        invalidated.recordID,
        invalidated.version,
        reconciliationTransition(invalidated)
      ),
      /escaped provenance invalidation lacks an activation-blocking incident/
    )
    await database.client.query("ROLLBACK")
    await database.client.end()
  }
)

postgresTest(
  "records a rotation incident for an active-initial signer boundary",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(55)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        reserved.recordID,
        reserved.version,
        activeInitialSignerBoundary(reserved)
      ),
      true
    )
    await commit(database.client)

    await rotateActivationManifest(database, `0x${"f8".repeat(32)}`)

    const rotated = await database.client.query<{
      status: string
      kind: string | null
      blocking: boolean | null
    }>(
      `SELECT o.status,
              pii.incident_kind AS kind,
              pii.activation_blocking AS blocking
         FROM p2tr_signature_fraud_challenge_outbox o
         LEFT JOIN p2tr_signature_fraud_challenge_provenance_incident pii
           ON pii.record_id = o.record_id
          AND pii.provenance_invalidation_id = o.provenance_invalidation_id`
    )
    assert.deepEqual(rotated.rows, [
      {
        status: "preparing",
        kind: "signer-boundary-active",
        blocking: true,
      },
    ])

    await begin(database.client)
    await forceDurableReconciliation(database, initial.recordID)
    await commit(database.client)
    const durable = await database.store.get(initial.recordID)
    assert.equal(
      durable?.status,
      "provenance-invalidated-awaiting-reconciliation"
    )
    await database.client.end()
  }
)

postgresTest(
  "rotation excludes a genuinely inactive unsigned preparation",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(56)
    await insertRecord(database, initial)
    await advanceToReservation(database, initial)

    await rotateActivationManifest(database, `0x${"f9".repeat(32)}`)

    const rotated = await database.client.query<{
      status: string
      incidents: string
    }>(
      `SELECT o.status,
              (SELECT count(*)::text
                 FROM p2tr_signature_fraud_challenge_provenance_incident)
                AS incidents
         FROM p2tr_signature_fraud_challenge_outbox o`
    )
    assert.deepEqual(rotated.rows, [{ status: "preparing", incidents: "0" }])

    await begin(database.client)
    await assert.rejects(
      forceDurableReconciliation(database, initial.recordID),
      /escaped provenance invalidation lacks an activation-blocking incident/
    )
    await database.client.query("ROLLBACK")
    await database.client.end()
  }
)

type EscapedCaptureRequest = {
  provenanceFingerprint?: string
  expectedReservationID?: string
  sender?: string
  nonce?: number
  chainID?: number | null
  to?: string
  calldata?: string
  value?: string
  transactionType?: 0 | 1 | 2 | 4
  maxFeePerGas?: number
  includeAccessList?: boolean
  reason?: string
  capturedAtUnixMs: number
  quarantine?: P2TRSignatureFraudSignerQuarantine
  signer?: Wallet
}

type EscapedCaptureOutcome = {
  results: string[]
  alertCodes: string[]
  transactionTypes: number[]
  envelopes: Array<{
    transactionHash: string
    chainID: number
    to?: string
    // `calldata` is absent for metadata-only captures: the durable adapter
    // stores NULL bytes there and the in-memory double, which has no separate
    // envelope table, must agree.
    calldata?: string
    value: string
    sender: string
    nonce: number
  }>
}

type EscapedCaptureParityScenario = {
  name: string
  seed: number
  boundary: (
    reserved: P2TRSignatureFraudChallengeOutboxRecord
  ) =>
    | readonly P2TRSignatureFraudChallengeOutboxRecord[]
    | Promise<readonly P2TRSignatureFraudChallengeOutboxRecord[]>
  captures: EscapedCaptureRequest[]
  configureSecondaryLane?: boolean
}

async function escapedCaptureArtifact(
  record: P2TRSignatureFraudChallengeOutboxRecord,
  request: EscapedCaptureRequest
) {
  const signer = request.signer ?? WALLET
  const nonce = request.nonce ?? 7
  const transactionType = request.transactionType ?? 2
  const rawTransaction =
    transactionType === 4
      ? signEscapedEIP7702Transaction(record, request, signer, nonce)
      : await signer.signTransaction({
          ...(transactionType === 0 ? {} : { type: transactionType }),
          ...(request.chainID === null
            ? {}
            : { chainId: request.chainID ?? CHAIN_ID }),
          to: request.to ?? record.intent.routerAddress,
          data: request.calldata ?? record.intent.calldata,
          value: BigNumber.from(request.value ?? record.intent.value),
          nonce,
          gasLimit: 100_000,
          ...(transactionType === 2
            ? {
                maxFeePerGas: request.maxFeePerGas ?? 100,
                maxPriorityFeePerGas: 10,
                ...(request.includeAccessList
                  ? {
                      accessList: [
                        { address: signer.address, storageKeys: [] },
                      ],
                    }
                  : {}),
              }
            : { gasPrice: 100 }),
        })
  return {
    expectedReservationID:
      request.expectedReservationID ??
      record.reservedNonce!.reservationID.toPrefixedString(),
    capturedAtUnixMs: request.capturedAtUnixMs,
    reason: request.reason ?? "signer returned after the durable boundary",
    preparedTransaction: {
      intentID: record.intent.intentID,
      rawTransaction,
      transactionHash: Hex.from(utils.keccak256(rawTransaction)),
      sender: request.sender ?? signer.address,
      nonce,
    },
  }
}

function signEscapedEIP7702Transaction(
  record: P2TRSignatureFraudChallengeOutboxRecord,
  request: EscapedCaptureRequest,
  signer: Wallet,
  nonce: number
): string {
  if (request.chainID === null) {
    throw new Error("EIP-7702 test transactions require a chain ID")
  }
  const quantity = (value: string | number): string => {
    const numeric = BigNumber.from(value)
    return numeric.isZero()
      ? "0x"
      : utils.hexlify(utils.stripZeros(utils.arrayify(numeric)))
  }
  const chainID = request.chainID ?? CHAIN_ID
  const destination = request.to ?? record.intent.routerAddress
  const authorizationUnsigned = [quantity(chainID), destination, quantity(0)]
  const authorizationSignature = new Wallet(`0x${"44".repeat(32)}`)
    ._signingKey()
    .signDigest(
      utils.keccak256(
        utils.concat(["0x05", utils.RLP.encode(authorizationUnsigned)])
      )
    )
  const unsigned = [
    quantity(chainID),
    quantity(nonce),
    quantity(10),
    quantity(request.maxFeePerGas ?? 100),
    quantity(100_000),
    destination,
    quantity(request.value ?? record.intent.value),
    request.calldata ?? record.intent.calldata,
    [],
    [
      [
        ...authorizationUnsigned,
        quantity(authorizationSignature.recoveryParam),
        utils.hexlify(
          utils.stripZeros(utils.arrayify(authorizationSignature.r))
        ),
        utils.hexlify(
          utils.stripZeros(utils.arrayify(authorizationSignature.s))
        ),
      ],
    ],
  ]
  const signature = signer
    ._signingKey()
    .signDigest(
      utils.keccak256(utils.concat(["0x04", utils.RLP.encode(unsigned)]))
    )
  return utils.hexConcat([
    "0x04",
    utils.RLP.encode([
      ...unsigned,
      quantity(signature.recoveryParam),
      utils.hexlify(utils.stripZeros(utils.arrayify(signature.r))),
      utils.hexlify(utils.stripZeros(utils.arrayify(signature.s))),
    ]),
  ])
}

function escapedCaptureResult(
  outcome: P2TRSignatureFraudChallengeOutboxRecord | Error
): string {
  return outcome instanceof Error
    ? `error:${outcome.message}`
    : [
        outcome.status,
        `artifacts=${outcome.unexpectedSignedArtifacts?.length ?? 0}`,
        `quarantines=${outcome.signerQuarantines?.length ?? 0}`,
        `active=${outcome.activeSignerInvocationStartedAtUnixMs ?? "none"}`,
        `signer=${outcome.signerInvocationStartedAtUnixMs ?? "none"}`,
        `updated=${outcome.updatedAtUnixMs}`,
      ].join(" ")
}

async function postgresEscapedCaptureOutcome(
  scenario: EscapedCaptureParityScenario
): Promise<EscapedCaptureOutcome> {
  const database = await createTestDatabase()
  try {
    if (scenario.configureSecondaryLane) {
      await begin(database.client)
      await database.store.installSignerLaneConfiguration(
        secondarySignerConfiguration()
      )
      await commit(database.client)
    }
    const initial = outboxRecord(scenario.seed)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    const transitions = await scenario.boundary(reserved)
    let current = reserved
    for (const transition of transitions) {
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          current.recordID,
          current.version,
          transition
        ),
        true
      )
      await commit(database.client)
      current = transition
    }
    const boundary = current
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    const results: string[] = []
    for (const request of scenario.captures) {
      const artifact = await escapedCaptureArtifact(boundary, request)
      try {
        results.push(
          escapedCaptureResult(
            await managed.captureEscapedSignedArtifact(
              initial.recordID,
              request.provenanceFingerprint ??
                initial.canonicalProvenance.provenanceFingerprint,
              artifact,
              request.quarantine
            )
          )
        )
      } catch (error) {
        results.push(escapedCaptureResult(error as Error))
      }
    }
    const alerts = await database.client.query<{ code: string }>(
      `SELECT DISTINCT code
         FROM p2tr_signature_fraud_challenge_critical_alert
        ORDER BY code`
    )
    const transactionTypes = await database.client.query<{
      transaction_type: number
    }>(
      `SELECT transaction_type
         FROM p2tr_signature_fraud_challenge_late_signed_artifact
        UNION ALL
       SELECT transaction_type
         FROM p2tr_signature_fraud_challenge_escaped_envelope
        ORDER BY transaction_type`
    )
    const envelopes = await database.client.query<{
      transaction_hash: string
      chain_id: string
      to_address: string | null
      calldata: string
      transaction_value: string
      sender: string
      transaction_nonce: string
    }>(
      `SELECT encode(transaction_hash, 'hex') AS transaction_hash,
              chain_id::text AS chain_id,
              encode(to_address, 'hex') AS to_address,
              encode(calldata, 'hex') AS calldata,
              transaction_value::text AS transaction_value,
              encode(sender, 'hex') AS sender,
              transaction_nonce::text AS transaction_nonce
         FROM p2tr_signature_fraud_challenge_late_signed_artifact
        UNION ALL
       SELECT encode(transaction_hash, 'hex') AS transaction_hash,
              actual_chain_id::text AS chain_id,
              encode(to_address, 'hex') AS to_address,
              encode(calldata, 'hex') AS calldata,
              transaction_value::text AS transaction_value,
              encode(actual_sender, 'hex') AS sender,
              actual_nonce::text AS transaction_nonce
         FROM p2tr_signature_fraud_challenge_escaped_envelope
        ORDER BY transaction_hash`
    )
    return {
      results,
      alertCodes: alerts.rows.map((row) => row.code),
      transactionTypes: transactionTypes.rows.map(
        ({ transaction_type }) => transaction_type
      ),
      envelopes: envelopes.rows.map((row) => ({
        transactionHash: `0x${row.transaction_hash}`,
        chainID: Number(row.chain_id),
        to: row.to_address === null ? undefined : `0x${row.to_address}`,
        // The metadata-only oversized capture stores NULL bytes here; the
        // in-memory double has no separate envelope table and emits
        // `calldata: undefined` instead.
        calldata: row.calldata === null ? undefined : `0x${row.calldata}`,
        value: row.transaction_value,
        sender: `0x${row.sender}`,
        nonce: Number(row.transaction_nonce),
      })),
    }
  } finally {
    await database.client.end()
  }
}

async function inMemoryEscapedCaptureOutcome(
  scenario: EscapedCaptureParityScenario
): Promise<EscapedCaptureOutcome> {
  const store = new InMemoryOutboxStore()
  const initial = outboxRecord(scenario.seed)
  await store.insertGenerationIfAbsent(initial)
  const selected = selectedRecord(initial)
  assert.equal(
    await store.compareAndSwap(initial.recordID, initial.version, selected),
    true
  )
  const reserved = reservedRecord(selected)
  assert.equal(
    await store.compareAndSwap(selected.recordID, selected.version, reserved),
    true
  )
  let current = reserved
  for (const transition of await scenario.boundary(reserved)) {
    assert.equal(
      await store.compareAndSwap(current.recordID, current.version, transition),
      true
    )
    current = transition
  }
  const boundary = current
  const results: string[] = []
  // The parity oracle must mirror the durable adapter's separate envelope
  // table: for an oversized `rawTransaction` the durable adapter still
  // inserts a row into `p2tr_signature_fraud_challenge_escaped_envelope`
  // (or `_late_signed_artifact`) but with NULL payload bytes, while the
  // in-memory double refuses to retain the artifact in
  // `unexpectedSignedArtifacts` at all. The harness therefore captures the
  // raw transactions it constructs and re-emits one synthetic envelope per
  // unique oversized `transactionHash` so both sides agree on the captured
  // envelope and transaction type.
  const capturedRawTransactions: string[] = []
  for (const request of scenario.captures) {
    const artifact = await escapedCaptureArtifact(boundary, request)
    capturedRawTransactions.push(artifact.preparedTransaction.rawTransaction)
    try {
      results.push(
        escapedCaptureResult(
          await store.captureEscapedSignedArtifact(
            initial.recordID,
            request.provenanceFingerprint ??
              initial.canonicalProvenance.provenanceFingerprint,
            artifact,
            request.quarantine
          )
        )
      )
    } catch (error) {
      results.push(escapedCaptureResult(error as Error))
    }
  }
  const finalRecord = await store.get(initial.recordID)
  const storedArtifacts = finalRecord?.unexpectedSignedArtifacts ?? []
  const oversizedEnvelopeHashes = new Set<string>()
  const oversizedEnvelopes: Array<{
    transactionHash: string
    chainID: number
    to?: string
    calldata?: string
    value: string
    sender: string
    nonce: number
  }> = []
  for (const rawTransaction of capturedRawTransactions) {
    if (hexByteLength(rawTransaction) <= ESCAPED_CAPTURE_MAX_PAYLOAD_BYTES) {
      continue
    }
    const recovered =
      recoverP2TRSignatureFraudSignedTransactionEnvelope(rawTransaction)
    const hash = recovered.transactionHash.toPrefixedString().toLowerCase()
    if (oversizedEnvelopeHashes.has(hash)) continue
    oversizedEnvelopeHashes.add(hash)
    oversizedEnvelopes.push({
      transactionHash: hash,
      chainID: recovered.chainID,
      to: recovered.to?.toLowerCase(),
      calldata: undefined,
      value: recovered.value,
      sender: recovered.sender.toLowerCase(),
      nonce: recovered.nonce,
    })
  }
  const storedTransactionTypes = storedArtifacts.map(
    ({ preparedTransaction }) =>
      getP2TRSignatureFraudPreparedTransactionType(
        preparedTransaction.rawTransaction
      )
  )
  const oversizedTransactionTypes = capturedRawTransactions
    .filter(
      (rawTransaction) =>
        hexByteLength(rawTransaction) > ESCAPED_CAPTURE_MAX_PAYLOAD_BYTES
    )
    .map((rawTransaction) =>
      getP2TRSignatureFraudPreparedTransactionType(rawTransaction)
    )
  return {
    results,
    alertCodes: [
      ...new Set(store.criticalAlerts.map((alert) => alert.code)),
    ].sort(),
    transactionTypes: [
      ...storedTransactionTypes,
      ...oversizedTransactionTypes,
    ].sort(),
    envelopes: [
      ...storedArtifacts.map(({ preparedTransaction }) => ({
        transactionHash: preparedTransaction.transactionHash
          .toPrefixedString()
          .toLowerCase(),
        chainID: preparedTransaction.chainID!,
        to: preparedTransaction.to?.toLowerCase(),
        calldata: preparedTransaction.calldata!,
        value: preparedTransaction.value!,
        sender: preparedTransaction.sender.toLowerCase(),
        nonce: preparedTransaction.nonce,
      })),
      ...oversizedEnvelopes,
    ].sort((left, right) =>
      left.transactionHash.localeCompare(right.transactionHash)
    ),
  }
}

function signerBoundaryRecord(
  reserved: P2TRSignatureFraudChallengeOutboxRecord
): P2TRSignatureFraudChallengeOutboxRecord {
  return {
    ...reserved,
    version: reserved.version + 1,
    updatedAtUnixMs: 1_300,
    signerInvocationStartedAtUnixMs: 1_300,
    activeSignerInvocationStartedAtUnixMs: 1_300,
    activeSignerInvocationID: boundaryInvocationID(1_300),
  }
}

function signerBoundaryOnly(
  reserved: P2TRSignatureFraudChallengeOutboxRecord
): readonly P2TRSignatureFraudChallengeOutboxRecord[] {
  return [signerBoundaryRecord(reserved)]
}

/**
 * A wrong-lane envelope is reachable when a replacement signer call is in
 * flight over an already-persisted variant. The durable signed-state alert
 * requires exactly that state, and the lane may hold only one quarantine, so
 * the boundary itself carries none.
 */
async function replacementSignerBoundary(
  reserved: P2TRSignatureFraudChallengeOutboxRecord
): Promise<readonly P2TRSignatureFraudChallengeOutboxRecord[]> {
  const boundary = signerBoundaryRecord(reserved)
  const rawTransaction = await WALLET.signTransaction({
    type: 2,
    chainId: CHAIN_ID,
    to: reserved.intent.routerAddress,
    data: reserved.intent.calldata,
    value: reserved.intent.value,
    nonce: 7,
    gasLimit: 100_000,
    maxFeePerGas: 100,
    maxPriorityFeePerGas: 10,
  })
  const preparedTransaction = {
    intentID: reserved.intent.intentID,
    rawTransaction,
    transactionHash: Hex.from(utils.keccak256(rawTransaction)),
    sender: WALLET.address,
    nonce: 7,
  }
  const prepared: P2TRSignatureFraudChallengeOutboxRecord = {
    ...boundary,
    status: "prepared",
    version: boundary.version + 1,
    updatedAtUnixMs: 1_400,
    preparationLease: undefined,
    activeSignerInvocationStartedAtUnixMs: undefined,
    activeSignerInvocationID: undefined,
    preparedTransaction,
    preparedTransactionVariants: [
      {
        sequence: 0,
        preparedTransaction,
        signedAtUnixMs: 1_400,
        broadcastAttempts: 0,
      },
    ],
  }
  const claimed: P2TRSignatureFraudChallengeOutboxRecord = {
    ...prepared,
    status: "preparing",
    version: prepared.version + 1,
    preparationAttempts: prepared.preparationAttempts + 1,
    preparationLease: {
      owner: "worker.replacement.integration",
      expiresAtUnixMs: 10_000,
    },
    preparationResumeStatus: "prepared",
    updatedAtUnixMs: 1_450,
  }
  return [
    boundary,
    prepared,
    claimed,
    {
      ...claimed,
      version: claimed.version + 1,
      updatedAtUnixMs: 1_500,
      activeSignerInvocationStartedAtUnixMs: 1_500,
      activeSignerInvocationID: boundaryInvocationID(1_500),
    },
  ]
}

/**
 * Wrong-lane quarantine evidence bound to the durable nonce guard the signer
 * was supposed to use.
 */
function wrongLaneQuarantine(
  reasonCode: "wrong-chain" | "wrong-sender" | "wrong-nonce" = "wrong-nonce"
): P2TRSignatureFraudSignerQuarantine {
  return {
    laneID: LANE_ID,
    signerIdentity: SIGNER_IDENTITY,
    expectedSender: WALLET.address,
    expectedNonce: 7,
    reservationID: `0x${"d1".repeat(32)}`,
    reasonCode,
    quarantinedAtUnixMs: 2_050,
    reason: "Signer returned an envelope outside its reserved nonce lane",
    detailsDigest: `0x${"f7".repeat(32)}`,
  }
}

const escapedCaptureParityScenarios: EscapedCaptureParityScenario[] = [
  {
    name: "captures an expected-lane late artifact",
    seed: 61,
    boundary: signerBoundaryOnly,
    captures: [{ capturedAtUnixMs: 2_100 }],
  },
  {
    name: "captures an expected-lane policy-invalid legacy artifact",
    seed: 69,
    boundary: signerBoundaryOnly,
    captures: [{ capturedAtUnixMs: 2_100, transactionType: 0 }],
  },
  {
    name: "captures an expected-lane policy-invalid type-1 artifact",
    seed: 70,
    boundary: signerBoundaryOnly,
    captures: [{ capturedAtUnixMs: 2_100, transactionType: 1 }],
  },
  {
    name: "captures an expected-lane policy-invalid EIP-7702 artifact",
    seed: 79,
    boundary: signerBoundaryOnly,
    captures: [{ capturedAtUnixMs: 2_100, transactionType: 4 }],
  },
  {
    name: "captures an expected-lane type-2 artifact above fee policy",
    seed: 71,
    boundary: signerBoundaryOnly,
    captures: [{ capturedAtUnixMs: 2_100, maxFeePerGas: 101 }],
  },
  {
    name: "captures an expected-lane type-2 artifact with an access list",
    seed: 72,
    boundary: signerBoundaryOnly,
    captures: [{ capturedAtUnixMs: 2_100, includeAccessList: true }],
  },
  {
    name: "is idempotent once the durable boundary is resolved",
    seed: 62,
    boundary: signerBoundaryOnly,
    captures: [{ capturedAtUnixMs: 2_100 }, { capturedAtUnixMs: 2_200 }],
  },
  {
    name: "rejects a wrong-lane envelope without quarantine evidence",
    seed: 63,
    boundary: signerBoundaryOnly,
    captures: [{ capturedAtUnixMs: 2_100, nonce: 8 }],
  },
  {
    name: "captures a wrong-lane envelope with quarantine evidence",
    seed: 64,
    boundary: replacementSignerBoundary,
    captures: [
      {
        capturedAtUnixMs: 2_100,
        nonce: 8,
        quarantine: wrongLaneQuarantine(),
      },
    ],
  },
  {
    name: "captures and guards a signed envelope on its actual chain",
    seed: 73,
    boundary: replacementSignerBoundary,
    captures: [
      {
        capturedAtUnixMs: 2_100,
        chainID: CHAIN_ID + 1,
        quarantine: wrongLaneQuarantine("wrong-chain"),
      },
    ],
  },
  {
    name: "captures a wrong sender through its configured actual lane",
    seed: 75,
    boundary: replacementSignerBoundary,
    configureSecondaryLane: true,
    captures: [
      {
        capturedAtUnixMs: 2_100,
        signer: SECONDARY_WALLET,
        quarantine: wrongLaneQuarantine("wrong-sender"),
      },
    ],
  },
  {
    name: "captures an expected-lane envelope with unexpected call and value",
    seed: 74,
    boundary: signerBoundaryOnly,
    captures: [
      {
        capturedAtUnixMs: 2_100,
        to: "0x3333333333333333333333333333333333333333",
        calldata: "0x1234",
        value: "1235",
      },
    ],
  },
  {
    name: "rejects a capture whose provenance fingerprint does not match",
    seed: 65,
    boundary: signerBoundaryOnly,
    captures: [
      {
        capturedAtUnixMs: 2_100,
        provenanceFingerprint: `0x${"ee".repeat(32)}`,
      },
    ],
  },
  {
    name: "rejects a capture without a retained durable signer boundary",
    seed: 66,
    boundary: (reserved) => [
      {
        ...signerBoundaryRecord(reserved),
        activeSignerInvocationStartedAtUnixMs: undefined,
        activeSignerInvocationID: undefined,
      },
    ],
    captures: [{ capturedAtUnixMs: 2_100 }],
  },
  {
    name: "rejects a capture that names a different reservation",
    seed: 67,
    boundary: signerBoundaryOnly,
    captures: [
      {
        capturedAtUnixMs: 2_100,
        expectedReservationID: `0x${"d2".repeat(32)}`,
      },
    ],
  },
  {
    name: "rejects a capture without a bounded reason",
    seed: 68,
    boundary: signerBoundaryOnly,
    captures: [{ capturedAtUnixMs: 2_100, reason: "" }],
  },
  {
    // Oversized wrong-lane envelope triggers the parity-sensitive
    // `payloadOmittedForSize` branch: the durable adapter still inserts a row
    // into `p2tr_signature_fraud_challenge_escaped_envelope` (with NULL
    // payload bytes), the in-memory double retains no artifact at all, and
    // both stores must agree on the resulting status, alert codes, envelope
    // shape, and transaction type.
    name: "captures an oversized wrong-lane envelope as metadata-only",
    seed: 82,
    boundary: replacementSignerBoundary,
    captures: [
      {
        capturedAtUnixMs: 2_100,
        nonce: 8,
        calldata: `0x${"ab".repeat(4_100)}`,
        quarantine: wrongLaneQuarantine(),
      },
    ],
  },
]

for (const scenario of escapedCaptureParityScenarios) {
  postgresTest(
    `in-memory and PostgreSQL escaped-artifact capture agree: ${scenario.name}`,
    async () => {
      const durable = await postgresEscapedCaptureOutcome(scenario)
      const memory = await inMemoryEscapedCaptureOutcome(scenario)
      assert.deepEqual(memory.results, durable.results)
      assert.deepEqual(memory.alertCodes, durable.alertCodes)
      assert.deepEqual(memory.transactionTypes, durable.transactionTypes)
      assert.deepEqual(memory.envelopes, durable.envelopes)
    }
  )
}

postgresTest(
  "retains guard and quarantine metadata for an oversized escaped envelope",
  async () => {
    const database = await createTestDatabase()
    try {
      const initial = outboxRecord(80)
      await insertRecord(database, initial)
      const reserved = await advanceToReservation(database, initial)
      let current = reserved
      for (const transition of await replacementSignerBoundary(reserved)) {
        await begin(database.client)
        assert.equal(
          await database.store.compareAndSwap(
            current.recordID,
            current.version,
            transition
          ),
          true
        )
        await commit(database.client)
        current = transition
      }

      const managed = createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      )
      const artifact = await escapedCaptureArtifact(current, {
        capturedAtUnixMs: 2_100,
        nonce: 8,
        calldata: `0x${"ab".repeat(4_100)}`,
        quarantine: wrongLaneQuarantine(),
      })
      assert.ok(
        utils.arrayify(artifact.preparedTransaction.rawTransaction).length >
          4_096
      )

      const captured = await managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        artifact,
        wrongLaneQuarantine()
      )
      assert.equal(captured.activeSignerInvocationStartedAtUnixMs, undefined)
      assert.equal(captured.unexpectedSignedArtifacts?.length ?? 0, 0)
      assert.equal(captured.signerQuarantines?.length, 1)

      const retained = await database.client.query<{
        payload_omitted_for_size: boolean
        calldata: Buffer | null
        raw_transaction: Buffer | null
        calldata_byte_length: string
        raw_transaction_byte_length: string
        transaction_hash: string
        actual_sender: string
        actual_nonce: string
        guard_sender: string
        guard_nonce: string
        quarantine_reason: string
      }>(
        `SELECT envelope.payload_omitted_for_size,
                envelope.calldata,
                envelope.raw_transaction,
                envelope.calldata_byte_length::text,
                envelope.raw_transaction_byte_length::text,
                encode(envelope.transaction_hash, 'hex') AS transaction_hash,
                encode(envelope.actual_sender, 'hex') AS actual_sender,
                envelope.actual_nonce::text AS actual_nonce,
                encode(guard.sender, 'hex') AS guard_sender,
                guard.transaction_nonce::text AS guard_nonce,
                quarantine.quarantine_reason
           FROM p2tr_signature_fraud_challenge_escaped_envelope envelope
           JOIN p2tr_signature_fraud_challenge_nonce_guard guard
             ON guard.record_id = envelope.actual_guard_record_id
            AND guard.nonce_guard_id = envelope.actual_nonce_guard_id
           JOIN p2tr_signature_fraud_challenge_signer_quarantine quarantine
             ON quarantine.record_id = envelope.record_id
            AND quarantine.signer_quarantine_id =
                  envelope.signer_quarantine_id
          WHERE envelope.record_id = decode($1, 'hex')`,
        [initial.recordID.slice(2)]
      )
      assert.deepEqual(retained.rows, [
        {
          payload_omitted_for_size: true,
          calldata: null,
          raw_transaction: null,
          calldata_byte_length: "4100",
          raw_transaction_byte_length: String(
            utils.arrayify(artifact.preparedTransaction.rawTransaction).length
          ),
          transaction_hash: artifact.preparedTransaction.transactionHash
            .toPrefixedString()
            .slice(2),
          actual_sender: WALLET.address.slice(2).toLowerCase(),
          actual_nonce: "8",
          guard_sender: WALLET.address.slice(2).toLowerCase(),
          guard_nonce: "8",
          quarantine_reason: "wrong-nonce",
        },
      ])

      const repeated = await managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        artifact,
        wrongLaneQuarantine()
      )
      assert.equal(repeated.version, captured.version)
    } finally {
      await database.client.end()
    }
  }
)

postgresTest(
  "quarantines an oversized initial signer capture without an expiring lease",
  async () => {
    const database = await createTestDatabase()
    try {
      const initial = outboxRecord(81)
      await insertRecord(database, initial)
      const reserved = await advanceToReservation(database, initial)
      const boundary = signerBoundaryRecord(reserved)
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          reserved.recordID,
          reserved.version,
          boundary
        ),
        true
      )
      await commit(database.client)

      const artifact = await escapedCaptureArtifact(boundary, {
        capturedAtUnixMs: 2_100,
        nonce: 7,
        calldata: `0x${"ab".repeat(4_100)}`,
      })
      const captured = await createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      ).captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        artifact
      )

      assert.equal(captured.status, "quarantined")
      assert.equal(captured.preparationLease, undefined)
      assert.equal(captured.preparationResumeStatus, undefined)
      assert.equal(captured.activeSignerInvocationStartedAtUnixMs, undefined)
      assert.equal(captured.signerInvocationStartedAtUnixMs, 1_300)
      assert.equal(captured.unexpectedSignedArtifacts?.length ?? 0, 0)
      assert.equal(
        captured.signerQuarantines?.at(-1)?.reasonCode,
        "oversized-signed-envelope"
      )
      assert.equal(
        await database.store.hasExpiredPreparationLeases(50_000),
        false
      )
      assert.equal(
        (await database.store.get(initial.recordID))?.status,
        "quarantined"
      )
    } finally {
      await database.client.end()
    }
  }
)

postgresTest(
  "guards a chainless escaped signature on every configured sender chain",
  async () => {
    const database = await createTestDatabase()
    try {
      await begin(database.client)
      await database.store.installSignerLaneConfiguration(
        secondarySignerConfiguration()
      )
      await database.store.installSignerLaneConfiguration(
        secondarySignerConfiguration({
          chainID: CHAIN_ID + 1,
          laneID: "lane-b-secondary-chain",
          signerIdentity: "signer-b-secondary-chain",
          configuredAtUnixMs: 1_002,
        })
      )
      await commit(database.client)

      const initial = outboxRecord(76)
      await insertRecord(database, initial)
      const reserved = await advanceToReservation(database, initial)
      let current = reserved
      for (const transition of await replacementSignerBoundary(reserved)) {
        await begin(database.client)
        assert.equal(
          await database.store.compareAndSwap(
            current.recordID,
            current.version,
            transition
          ),
          true
        )
        await commit(database.client)
        current = transition
      }
      const managed = createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      )
      const artifact = await escapedCaptureArtifact(current, {
        capturedAtUnixMs: 2_100,
        transactionType: 0,
        chainID: null,
        signer: SECONDARY_WALLET,
        quarantine: wrongLaneQuarantine("wrong-chain"),
      })
      await managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        artifact,
        wrongLaneQuarantine("wrong-chain")
      )

      const guards = await database.client.query<{ chain_id: string }>(
        `SELECT chain_id::text
           FROM p2tr_signature_fraud_challenge_nonce_guard
          WHERE sender = decode($1, 'hex')
            AND transaction_nonce = 7
            AND voided_before_sign_at_unix_ms IS NULL
          ORDER BY chain_id`,
        [SECONDARY_WALLET.address.slice(2)]
      )
      assert.deepEqual(
        guards.rows.map(({ chain_id }) => Number(chain_id)),
        [0, CHAIN_ID, CHAIN_ID + 1]
      )
      const replayGuards = await database.client.query<{ chain_id: string }>(
        `SELECT replay_chain_id::text AS chain_id
           FROM p2tr_signature_fraud_challenge_chainless_replay_guard
          ORDER BY replay_chain_id`
      )
      assert.deepEqual(
        replayGuards.rows.map(({ chain_id }) => Number(chain_id)),
        [CHAIN_ID, CHAIN_ID + 1]
      )
      await beginSerializable(database.client)
      const activation = await activationProvider(
        database.client,
        () => 5_000
      ).attestActivationChallenge(activationRequest)
      await commit(database.client)
      assert.equal(activation.payload.state.danglingNonceGuardCount, 0)
      const quarantines = await database.client.query<{
        chain_id: string
        reason: string
      }>(
        `SELECT chain_id::text, quarantine_reason AS reason
           FROM p2tr_signature_fraud_challenge_signer_quarantine
          WHERE expected_sender = decode($1, 'hex')
          ORDER BY chain_id`,
        [SECONDARY_WALLET.address.slice(2)]
      )
      assert.deepEqual(quarantines.rows, [
        { chain_id: String(CHAIN_ID), reason: "chainless-envelope" },
        { chain_id: String(CHAIN_ID + 1), reason: "chainless-envelope" },
      ])
      await begin(database.client)
      assert.equal(
        await database.store.isSignerQuarantined(CHAIN_ID, "signer-b"),
        true
      )
      assert.equal(
        await database.store.isSignerQuarantined(
          CHAIN_ID + 1,
          "signer-b-secondary-chain"
        ),
        true
      )
      await commit(database.client)
    } finally {
      await database.client.end()
    }
  }
)

postgresTest(
  "prevents voiding an unsigned reservation adopted by chainless signed evidence",
  async () => {
    const ownerFeePolicy = feePolicy(MANIFEST_HASH, true)
    const database = await createTestDatabase(
      1_024,
      CHAIN_ID,
      signerConfiguration(MANIFEST_HASH, ownerFeePolicy.policyHash)
    )
    try {
      await begin(database.client)
      await database.store.installSignerLaneConfiguration(
        secondarySignerConfiguration({ policyHash: ownerFeePolicy.policyHash })
      )
      await commit(database.client)

      const owner: P2TRSignatureFraudChallengeOutboxRecord = {
        ...outboxRecord(77),
        feePolicyManifest: ownerFeePolicy,
      }
      await insertRecord(database, owner)
      const ownerSelected: P2TRSignatureFraudChallengeOutboxRecord = {
        ...selectedRecord(owner),
        preparationSender: SECONDARY_WALLET.address,
        selectedLaneID: "lane-b",
        selectedSignerIdentity: "signer-b",
      }
      const baseOwnerReserved = reservedRecord(ownerSelected)
      const ownerReserved: P2TRSignatureFraudChallengeOutboxRecord = {
        ...baseOwnerReserved,
        reservedNonce: {
          ...baseOwnerReserved.reservedNonce!,
          reservationID: Hex.from(`0x${"d3".repeat(32)}`),
          laneID: "lane-b",
          signerIdentity: "signer-b",
          sender: SECONDARY_WALLET.address,
        },
      }
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          owner.recordID,
          owner.version,
          ownerSelected
        ),
        true
      )
      assert.equal(
        await database.store.compareAndSwap(
          ownerSelected.recordID,
          ownerSelected.version,
          ownerReserved
        ),
        true
      )
      await commit(database.client)

      const initial: P2TRSignatureFraudChallengeOutboxRecord = {
        ...outboxRecord(78),
        feePolicyManifest: ownerFeePolicy,
      }
      await insertRecord(database, initial)
      const reserved = await advanceToReservation(database, initial)
      let current = reserved
      for (const transition of await replacementSignerBoundary(reserved)) {
        await begin(database.client)
        assert.equal(
          await database.store.compareAndSwap(
            current.recordID,
            current.version,
            transition
          ),
          true
        )
        await commit(database.client)
        current = transition
      }
      const managed = createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      )
      const artifact = await escapedCaptureArtifact(current, {
        capturedAtUnixMs: 2_100,
        transactionType: 0,
        chainID: null,
        signer: SECONDARY_WALLET,
        quarantine: wrongLaneQuarantine("wrong-chain"),
      })
      await managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        artifact,
        wrongLaneQuarantine("wrong-chain")
      )

      const adopted = await database.client.query<{
        record_id: string
        guard_id: string
      }>(
        `SELECT encode(nonce_guard_record_id, 'hex') AS record_id,
                encode(nonce_guard_id, 'hex') AS guard_id
           FROM p2tr_signature_fraud_challenge_chainless_replay_guard
          WHERE replay_chain_id = $1`,
        [CHAIN_ID]
      )
      assert.deepEqual(adopted.rows, [
        {
          record_id: owner.recordID.slice(2),
          guard_id: ownerReserved
            .reservedNonce!.reservationID.toPrefixedString()
            .slice(2),
        },
      ])

      await assert.rejects(
        database.client.query(
          `UPDATE p2tr_signature_fraud_challenge_nonce_guard
              SET voided_before_sign_at_unix_ms = $1,
                  void_reason = 'reservation-abandoned',
                  void_evidence_digest = decode($2, 'hex')
            WHERE nonce_guard_id = decode($3, 'hex')`,
          [
            2_200,
            "e7".repeat(32),
            ownerReserved
              .reservedNonce!.reservationID.toPrefixedString()
              .slice(2),
          ]
        ),
        /referenced by escaped signed bytes cannot be voided/
      )
    } finally {
      await database.client.end()
    }
  }
)

// ---------------------------------------------------------------------------
// Orphaned signer boundary resolution.
//
// `activeSignerInvocationStartedAtUnixMs` is committed BEFORE boundary
// authorization and therefore before the signer RPC. When the owning process
// dies mid-call nothing in the normal recovery path may clear that marker —
// lease expiry is not proof a remote call stopped — so the lane's
// `active_signer_invocation_count` stays at one and that sender's nonce I/O is
// blocked. These tests drive the out-of-band resolver that is the only way out.
// ---------------------------------------------------------------------------

const BOUNDARY_PROVIDER_DIGEST = `0x${"c7".repeat(32)}`
const BOUNDARY_TOMBSTONE_RECEIPT = "0xfeed"
const BOUNDARY_TOMBSTONE_RECEIPT_DIGEST = `0x${createHash("sha256")
  .update(Buffer.from(BOUNDARY_TOMBSTONE_RECEIPT.slice(2), "hex"))
  .digest("hex")}`
/**
 * A deterministic stand-in for computeP2TRSignatureFraudSignerInvocationID.
 * The production value is a digest over the whole boundary binding; these
 * suites only need distinct markers to yield distinct identities.
 */
const boundaryInvocationID = (marker: number): string =>
  `0x${marker.toString(16).padStart(64, "0")}`

const BOUNDARY_SIGNED_HASH = `0x${"5a".repeat(32)}`

type BoundaryAttestationMode =
  | "independent"
  | "single"
  | "same-trust-domain"
  | "same-independence-domain"
  | "identical-attestation"

type BoundaryResolutionOverrides = {
  recordID?: string
  signerInvocationID?: string
  nonceConsumption?: {
    chainID: number
    sender: string
    transactionNonce: number
    finalizedAccountNonce: number
    accountNonceReadAtBlock: number
    consumingTransaction: {
      transactionHash: string
      sender: string
      nonce: number
      blockNumber: number
      blockHash: string
    }
    finalizedThrough: { blockNumber: number; blockHash: string }
    observedHead: { blockNumber: number; blockHash: string }
  }
  /** Drops the tombstone an honest never-invoked resolution must carry. */
  omitProviderTombstone?: boolean
  boundaryStartedAtUnixMs?: number
  preparationAttempts?: number
  nonceReservationID?: string
  stage?: "prepare" | "replacement"
  invokedAtUnixMs?: number
  outcome?: "never-invoked" | "signed" | "terminal-unsafe" | "nonce-consumed"
  signedTransactionHash?: string
  providerEvidenceDigest?: string
  providerTombstone?:
    | P2TRSignatureFraudIndependentSignerBoundaryResolution["providerTombstone"]
    | undefined
  resolvedAtUnixMs?: number
  attestedAtUnixMs?: number
  attestationMode?: BoundaryAttestationMode
  /** Forces a digest that does not commit to the binding below. */
  evidenceDigest?: string
}

function boundaryAttestations(
  evidenceDigest: string,
  attestedAtUnixMs: number,
  mode: BoundaryAttestationMode
) {
  const primary = {
    trustDomainID: "signer-primary",
    independenceDomainID: "signer-primary-infra",
    evidenceDigest,
    attestation: "0x01",
    attestedAtUnixMs,
  }
  const corroborating = {
    trustDomainID:
      mode === "same-trust-domain" ? "signer-primary" : "signer-corroborating",
    independenceDomainID:
      mode === "same-independence-domain"
        ? "signer-primary-infra"
        : "signer-corroborating-infra",
    evidenceDigest,
    attestation: mode === "identical-attestation" ? "0x01" : "0x02",
    attestedAtUnixMs,
  }
  return (mode === "single"
    ? [primary]
    : [
        primary,
        corroborating,
      ]) as unknown as P2TRSignatureFraudIndependentSignerBoundaryResolution["canonicalAttestations"]
}

/**
 * Builds a resolution that is internally consistent — including its digest —
 * for whatever binding the overrides ask for. A "wrong boundary" case must be
 * refused because it names a boundary the record does not own, not because its
 * digest happens not to verify.
 */
function boundaryResolution(
  record: P2TRSignatureFraudChallengeOutboxRecord,
  overrides: BoundaryResolutionOverrides = {},
  computeEvidenceDigest = computeP2TRSignatureFraudSignerBoundaryResolutionEvidenceDigest
): P2TRSignatureFraudIndependentSignerBoundaryResolution {
  const outcome = overrides.outcome ?? "never-invoked"
  const signerInvocationID =
    overrides.signerInvocationID ??
    record.activeSignerInvocationID ??
    boundaryInvocationID(1_300)
  const invocationBinding = {
    recordID: overrides.recordID ?? record.recordID,
    boundaryStartedAtUnixMs:
      overrides.boundaryStartedAtUnixMs ??
      record.activeSignerInvocationStartedAtUnixMs ??
      1_300,
    preparationAttempts:
      overrides.preparationAttempts ?? record.preparationAttempts,
    nonceReservationID:
      overrides.nonceReservationID ??
      record.reservedNonce!.reservationID.toPrefixedString(),
    stage: overrides.stage ?? ("prepare" as const),
  }
  const binding = {
    ...invocationBinding,
    signerInvocationID,
    invokedAtUnixMs: overrides.invokedAtUnixMs ?? 1_310,
    outcome,
    signedTransactionHash:
      "signedTransactionHash" in overrides
        ? overrides.signedTransactionHash
        : outcome === "signed"
        ? BOUNDARY_SIGNED_HASH
        : undefined,
    providerTombstone:
      "providerTombstone" in overrides
        ? overrides.providerTombstone
        : outcome === "never-invoked" &&
          overrides.omitProviderTombstone !== true
        ? {
            invocationID: signerInvocationID,
            receipt: BOUNDARY_TOMBSTONE_RECEIPT,
            tombstonedAtUnixMs: 1_900,
            receiptDigest: BOUNDARY_TOMBSTONE_RECEIPT_DIGEST,
          }
        : undefined,
    nonceConsumption:
      outcome === "nonce-consumed"
        ? overrides.nonceConsumption ?? {
            chainID: record.intent.chainID,
            sender: record.reservedNonce!.sender,
            transactionNonce: record.reservedNonce!.nonce,
            finalizedAccountNonce: record.reservedNonce!.nonce + 1,
            accountNonceReadAtBlock: 500,
            consumingTransaction: {
              transactionHash: `0x${"c1".repeat(32)}`,
              sender: record.reservedNonce!.sender,
              nonce: record.reservedNonce!.nonce,
              blockNumber: 480,
              blockHash: `0x${"c2".repeat(32)}`,
            },
            finalizedThrough: {
              blockNumber: 500,
              blockHash: `0x${"c3".repeat(32)}`,
            },
            observedHead: {
              blockNumber: 564,
              blockHash: `0x${"c4".repeat(32)}`,
            },
          }
        : undefined,
    providerEvidenceDigest:
      overrides.providerEvidenceDigest ?? BOUNDARY_PROVIDER_DIGEST,
  }
  const evidenceDigest =
    overrides.evidenceDigest ?? computeEvidenceDigest(binding)
  const resolvedAtUnixMs = overrides.resolvedAtUnixMs ?? 2_400
  return {
    ...binding,
    evidenceDigest,
    canonicalAttestations: boundaryAttestations(
      evidenceDigest,
      overrides.attestedAtUnixMs ?? 2_000,
      overrides.attestationMode ?? "independent"
    ),
    resolvedAtUnixMs,
  }
}

function legacyV4BoundaryResolution(
  record: P2TRSignatureFraudChallengeOutboxRecord,
  overrides: BoundaryResolutionOverrides = {}
): P2TRSignatureFraudIndependentSignerBoundaryResolution {
  return boundaryResolution(
    record,
    overrides,
    computeP2TRSignatureFraudLegacyV4SignerBoundaryResolutionEvidenceDigest
  )
}

async function insertLegacyV4BoundaryResolution(
  database: TestDatabase,
  resolution: P2TRSignatureFraudIndependentSignerBoundaryResolution
): Promise<void> {
  const [primary, corroborating] = resolution.canonicalAttestations
  await database.client.query(
    `INSERT INTO p2tr_signature_fraud_challenge_signer_boundary_resolution (
        record_id, signer_invocation_id, boundary_started_at_unix_ms,
        preparation_attempts, nonce_reservation_id, stage,
        invoked_at_unix_ms, outcome, signed_transaction_hash,
        provider_evidence_digest, resolution_evidence_digest,
        primary_trust_domain_id, primary_independence_domain_id,
        primary_evidence_digest, primary_attestation,
        primary_attested_at_unix_ms, corroborating_trust_domain_id,
        corroborating_independence_domain_id,
        corroborating_evidence_digest, corroborating_attestation,
        corroborating_attested_at_unix_ms, resolved_at_unix_ms,
        provider_tombstone_receipt, provider_tombstone_at_unix_ms,
        nonce_consumption_chain_id, nonce_consumption_nonce,
        nonce_consumption_account_nonce, nonce_consumption_read_at_block,
        nonce_consumption_transaction_hash,
        nonce_consumption_finalized_block_number,
        nonce_consumption_finalized_block_hash,
        provider_invocation_id,
        provider_tombstoned_at_unix_ms,
        provider_tombstone_receipt_digest
     ) VALUES (
        decode($1, 'hex'), decode($2, 'hex'), $3, $4,
        decode($5, 'hex'), $6, $7, $8,
        CASE WHEN $9::text IS NULL THEN NULL ELSE decode($9, 'hex') END,
        decode($10, 'hex'), decode($11, 'hex'), $12, $13,
        decode($11, 'hex'), decode($14, 'hex'), $15, $16, $17,
        decode($11, 'hex'), decode($18, 'hex'), $19, $20,
        CASE WHEN $21::text IS NULL THEN NULL ELSE decode($21, 'hex') END,
        $22, $23, $24, $25, $26,
        CASE WHEN $27::text IS NULL THEN NULL ELSE decode($27, 'hex') END,
        $28,
        CASE WHEN $29::text IS NULL THEN NULL ELSE decode($29, 'hex') END,
        decode($30, 'hex'),
        $22,
        CASE WHEN $31::text IS NULL THEN NULL ELSE decode($31, 'hex') END
     )`,
    [
      resolution.recordID.slice(2),
      resolution.signerInvocationID.slice(2),
      resolution.boundaryStartedAtUnixMs,
      resolution.preparationAttempts,
      resolution.nonceReservationID.slice(2),
      resolution.stage,
      resolution.invokedAtUnixMs,
      resolution.outcome,
      resolution.signedTransactionHash?.slice(2) ?? null,
      resolution.providerEvidenceDigest.slice(2),
      resolution.evidenceDigest.slice(2),
      primary.trustDomainID,
      primary.independenceDomainID,
      primary.attestation.slice(2),
      primary.attestedAtUnixMs,
      corroborating.trustDomainID,
      corroborating.independenceDomainID,
      corroborating.attestation.slice(2),
      corroborating.attestedAtUnixMs,
      resolution.resolvedAtUnixMs,
      resolution.providerTombstone?.receipt.slice(2) ?? null,
      resolution.providerTombstone?.tombstonedAtUnixMs ?? null,
      resolution.nonceConsumption?.chainID ?? null,
      resolution.nonceConsumption?.transactionNonce ?? null,
      resolution.nonceConsumption?.finalizedAccountNonce ?? null,
      resolution.nonceConsumption?.accountNonceReadAtBlock ?? null,
      resolution.nonceConsumption?.consumingTransaction.transactionHash.slice(
        2
      ) ?? null,
      resolution.nonceConsumption?.finalizedThrough.blockNumber ?? null,
      resolution.nonceConsumption?.finalizedThrough.blockHash.slice(2) ?? null,
      computeP2TRSignatureFraudLegacySignerInvocationID(resolution).slice(2),
      resolution.providerTombstone?.receiptDigest.slice(2) ?? null,
    ]
  )
}

// The barrier is keyed per nonce lane, so the store-wide quantity these tests
// reason about -- "is any lane holding an irreversible signer boundary" -- is
// the sum across lanes. That is the same rollup the activation handshake reads.
async function barrierSignerInvocationCount(
  database: TestDatabase
): Promise<number> {
  const result = await database.client.query<{ count: string }>(
    `SELECT COALESCE(sum(active_signer_invocation_count), 0)::text AS count
       FROM p2tr_signature_fraud_nonce_allocator_safety_barrier`
  )
  return Number(result.rows[0].count)
}

async function laneBarrierSignerInvocationCount(
  database: TestDatabase,
  chainID: number,
  sender: string
): Promise<number | undefined> {
  const result = await database.client.query<{ count: string }>(
    `SELECT active_signer_invocation_count::text AS count
       FROM p2tr_signature_fraud_nonce_allocator_safety_barrier
      WHERE chain_id = $1::numeric
        AND sender = $2::bytea`,
    [String(chainID), Buffer.from(sender.replace(/^0x/, ""), "hex")]
  )
  return result.rows.length === 0 ? undefined : Number(result.rows[0].count)
}

async function blockingProvenanceIncidents(
  database: TestDatabase
): Promise<number> {
  const result = await database.client.query<{ count: string }>(
    `SELECT count(*)::text AS count
       FROM p2tr_signature_fraud_challenge_provenance_incident incident
      WHERE incident.activation_blocking
        AND NOT EXISTS (
              SELECT 1
                FROM p2tr_signature_fraud_challenge_provenance_incident_resolution ir
               WHERE ir.incident_id = incident.incident_id
            )`
  )
  return Number(result.rows[0].count)
}

/** The exact orphan: a durable pre-I/O marker with no signer result at all. */
async function orphanedSignerBoundary(
  database: TestDatabase,
  seed: number
): Promise<{
  initial: P2TRSignatureFraudChallengeOutboxRecord
  boundary: P2TRSignatureFraudChallengeOutboxRecord
}> {
  const initial = outboxRecord(seed)
  await insertRecord(database, initial)
  const reserved = await advanceToReservation(database, initial)
  const boundary = activeInitialSignerBoundary(reserved)
  await begin(database.client)
  assert.equal(
    await database.store.compareAndSwap(
      reserved.recordID,
      reserved.version,
      boundary
    ),
    true
  )
  await commit(database.client)
  return { initial, boundary }
}

postgresTest(
  "keeps a burn claim in the signer-I/O barrier after the original marker resolves",
  async () => {
    const database = await createTestDatabase()
    const { boundary } = await orphanedSignerBoundary(database, 208)
    assert.equal(await barrierSignerInvocationCount(database), 1)

    // The boundary's preparation lease runs until 10_000. Before then its
    // owner may still sign, so the database refuses a burn claim.
    const claimAt = (
      claimedAtUnixMs: number
    ): P2TRSignatureFraudChallengeOutboxRecord => ({
      ...boundary,
      version: boundary.version + 1,
      updatedAtUnixMs: claimedAtUnixMs,
      contestedNonceBurnClaim: {
        signerInvocationID: `0x${"e1".repeat(32)}`,
        signerRequestDigest: `0x${"e2".repeat(32)}`,
        reservationID: boundary.reservedNonce!.reservationID.toPrefixedString(),
        recordVersion: boundary.version,
        preparationAttempts: boundary.preparationAttempts,
        claimedAtUnixMs,
      },
    })
    assert.equal(boundary.preparationLease?.expiresAtUnixMs, 10_000)
    await begin(database.client)
    await assert.rejects(
      database.store.compareAndSwap(
        boundary.recordID,
        boundary.version,
        claimAt(9_999)
      ),
      /contested nonce burn claim lacks its exact pre-I\/O boundary/
    )
    await database.client.query("ROLLBACK")

    const claim = claimAt(10_000)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        boundary.recordID,
        boundary.version,
        claim
      ),
      true
    )
    await commit(database.client)
    assert.equal(await barrierSignerInvocationCount(database), 2)

    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary)
      ),
      "acknowledged"
    )
    await commit(database.client)
    const resolved = (await database.store.get(boundary.recordID))!
    assert.equal(resolved.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.ok(resolved.contestedNonceBurnClaim)
    assert.equal(await barrierSignerInvocationCount(database), 1)

    const signedBurn = async (
      maxFeePerGas: number,
      maxPriorityFeePerGas: number
    ): Promise<P2TRSignatureFraudChallengeOutboxRecord> => {
      const rawTransaction = await WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: WALLET.address,
        data: "0x",
        value: 0,
        nonce: boundary.reservedNonce!.nonce,
        gasLimit: 21_000,
        maxFeePerGas,
        maxPriorityFeePerGas,
      })
      const parsed = utils.parseTransaction(rawTransaction)
      return {
        ...resolved,
        version: resolved.version + 1,
        updatedAtUnixMs: 10_500,
        contestedNonceBurnClaim: undefined,
        contestedNonceBurn: {
          transactionHash: parsed.hash!,
          rawTransaction,
          nonce: parsed.nonce,
          sender: WALLET.address,
          maxFeePerGas: parsed.maxFeePerGas!.toString(),
          maxPriorityFeePerGas: parsed.maxPriorityFeePerGas!.toString(),
          signerInvocationID: claim.contestedNonceBurnClaim!.signerInvocationID,
          signedAtUnixMs: 10_500,
        },
      }
    }

    // The raw self-transfer is valid, but the selected lane commits 100/10
    // caps and authorizes burns only at the derived 2x envelope.
    await begin(database.client)
    await assert.rejects(
      database.store.compareAndSwap(
        resolved.recordID,
        resolved.version,
        await signedBurn(100, 10)
      ),
      /does not match its authorized fee-policy envelope/
    )
    await database.client.query("ROLLBACK")

    const burned = await signedBurn(200, 20)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        resolved.recordID,
        resolved.version,
        burned
      ),
      true
    )
    await commit(database.client)
    assert.equal(await barrierSignerInvocationCount(database), 0)

    const updateSerializedState = (stateExpression: string) =>
      database.client.query(
        `UPDATE p2tr_signature_fraud_challenge_outbox
            SET version = version + 1,
                updated_at_unix_ms = updated_at_unix_ms + 1,
                record_state = jsonb_set(
                    jsonb_set(
                        ${stateExpression},
                        '{version}',
                        to_jsonb(version + 1)
                    ),
                    '{updatedAtUnixMs}',
                    to_jsonb(updated_at_unix_ms + 1)
                )
          WHERE record_id = decode($1, 'hex')`,
        [burned.recordID.replace(/^0x/i, "")]
      )

    // The database guard is a security boundary too: a direct writer cannot
    // remove or replace escaped signed bytes after their durable append.
    await begin(database.client)
    await assert.rejects(
      updateSerializedState("record_state - 'contestedNonceBurn'"),
      /signed contested nonce burn is immutable after its durable append/
    )
    await database.client.query("ROLLBACK")

    await begin(database.client)
    await assert.rejects(
      updateSerializedState(
        `jsonb_set(
            record_state,
            '{contestedNonceBurn,transactionHash}',
            to_jsonb('0x${"ff".repeat(32)}'::text)
        )`
      ),
      /signed contested nonce burn is immutable after its durable append/
    )
    await database.client.query("ROLLBACK")

    await begin(database.client)
    await updateSerializedState(
      `jsonb_set(
          record_state,
          '{contestedNonceBurn,broadcastAtUnixMs}',
          to_jsonb(10600)
      )`
    )
    await commit(database.client)
    assert.equal(
      (await database.store.get(burned.recordID))?.contestedNonceBurn
        ?.broadcastAtUnixMs,
      10_600
    )

    await begin(database.client)
    await assert.rejects(
      updateSerializedState(
        `jsonb_set(
            record_state,
            '{contestedNonceBurn,broadcastAtUnixMs}',
            to_jsonb(10601)
        )`
      ),
      /signed contested nonce burn is immutable after its durable append/
    )
    await database.client.query("ROLLBACK")
    await database.client.end()
  }
)

postgresTest(
  "refuses a burn claim while the lease is live on the database clock",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(219)
    await insertRecord(database, initial)
    // The lease is still live on this server's clock, while the claimant's
    // own clock already reads past its expiry.
    const leaseExpiresAtUnixMs = Date.now() + 3_600_000
    await begin(database.client)
    const queued = (await database.store.get(initial.recordID))!
    const selected: P2TRSignatureFraudChallengeOutboxRecord = {
      ...selectedRecord(queued),
      preparationLease: {
        owner: "worker.integration",
        expiresAtUnixMs: leaseExpiresAtUnixMs,
      },
    }
    assert.equal(
      await database.store.compareAndSwap(
        queued.recordID,
        queued.version,
        selected
      ),
      true
    )
    const reserved = reservedRecord(selected)
    assert.equal(
      await database.store.compareAndSwap(
        selected.recordID,
        selected.version,
        reserved
      ),
      true
    )
    const boundary = activeInitialSignerBoundary(reserved)
    assert.equal(
      await database.store.compareAndSwap(
        reserved.recordID,
        reserved.version,
        boundary
      ),
      true
    )
    await commit(database.client)

    const claimedAtUnixMs = leaseExpiresAtUnixMs + 1
    await begin(database.client)
    await assert.rejects(
      database.store.compareAndSwap(boundary.recordID, boundary.version, {
        ...boundary,
        version: boundary.version + 1,
        updatedAtUnixMs: claimedAtUnixMs,
        contestedNonceBurnClaim: {
          signerInvocationID: `0x${"e1".repeat(32)}`,
          signerRequestDigest: `0x${"e2".repeat(32)}`,
          reservationID:
            boundary.reservedNonce!.reservationID.toPrefixedString(),
          recordVersion: boundary.version,
          preparationAttempts: boundary.preparationAttempts,
          claimedAtUnixMs,
        },
      }),
      /contested nonce burn claim lacks its exact pre-I\/O boundary/
    )
    await database.client.query("ROLLBACK")
    const durable = (await database.store.get(boundary.recordID))!
    assert.equal(durable.version, boundary.version)
    assert.equal(durable.contestedNonceBurnClaim, undefined)
    await database.client.end()
  }
)

postgresTest(
  "compares the database clock with a burn claim's lease expiry at full precision",
  async () => {
    const database = await createTestDatabase()
    // The boundary's preparation lease expires at 10_000.
    const { boundary } = await orphanedSignerBoundary(database, 234)
    // The guard reads the server clock unqualified, so a function earlier on
    // the search path stands in for it with a settable instant.
    await database.client.query(
      `CREATE FUNCTION ${database.schema}.clock_timestamp()
       RETURNS timestamptz
       LANGUAGE sql
       AS $$ SELECT current_setting('p2tr_test.server_clock')::timestamptz $$`
    )
    await database.client.query(
      `SET search_path TO ${database.schema}, pg_catalog`
    )
    const claimAtServerClock = async (serverClock: string) => {
      await database.client.query(
        "SELECT set_config('p2tr_test.server_clock', $1, false)",
        [serverClock]
      )
      await begin(database.client)
      return database.store.compareAndSwap(
        boundary.recordID,
        boundary.version,
        {
          ...boundary,
          version: boundary.version + 1,
          updatedAtUnixMs: 10_000,
          contestedNonceBurnClaim: {
            signerInvocationID: `0x${"e1".repeat(32)}`,
            signerRequestDigest: `0x${"e2".repeat(32)}`,
            reservationID:
              boundary.reservedNonce!.reservationID.toPrefixedString(),
            recordVersion: boundary.version,
            preparationAttempts: boundary.preparationAttempts,
            claimedAtUnixMs: 10_000,
          },
        }
      )
    }

    // Four tenths of a millisecond before expiry the lease is still live,
    // even though the server's instant rounds to the expiry millisecond.
    await assert.rejects(
      claimAtServerClock("1970-01-01 00:00:09.9996+00"),
      /contested nonce burn claim lacks its exact pre-I\/O boundary/
    )
    await database.client.query("ROLLBACK")
    // At the expiry instant itself the lease has lapsed.
    assert.equal(await claimAtServerClock("1970-01-01 00:00:10+00"), true)
    await commit(database.client)
    assert.ok(
      (await database.store.get(boundary.recordID))?.contestedNonceBurnClaim
    )
    await database.client.end()
  }
)

postgresTest(
  "journals an invalid burn and quarantines its lane under a retained claim",
  async () => {
    for (const [seed, nonceOffset, to, reasonCode] of [
      [213, 0, ROUTER_ADDRESS, "malformed-signed-envelope"],
      [214, 2, WALLET.address, "wrong-nonce"],
    ] as const) {
      // One orphan holds its sender's lane, so each case gets its own schema.
      const database = await createTestDatabase()
      const { initial, boundary } = await orphanedSignerBoundary(database, seed)
      const reservation = boundary.reservedNonce!
      const claimed: P2TRSignatureFraudChallengeOutboxRecord = {
        ...boundary,
        version: boundary.version + 1,
        updatedAtUnixMs: 10_000,
        contestedNonceBurnClaim: {
          signerInvocationID: `0x${"e1".repeat(32)}`,
          signerRequestDigest: `0x${"e2".repeat(32)}`,
          reservationID: reservation.reservationID.toPrefixedString(),
          recordVersion: boundary.version,
          preparationAttempts: boundary.preparationAttempts,
          claimedAtUnixMs: 10_000,
        },
      }
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          boundary.recordID,
          boundary.version,
          claimed
        ),
        true
      )
      await commit(database.client)

      // What the outbox journals when the burn signer returns a signed
      // transaction that is not a self-transfer of nothing at the reserved
      // nonce: the bytes go through the store's capture boundary, tagged with
      // the claim they answer, beside the lane quarantine the outbox derives.
      const rawTransaction = await WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to,
        data: "0x",
        value: 0,
        nonce: reservation.nonce + nonceOffset,
        gasLimit: 21_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
      const reason = `Contested nonce burn signer returned an invalid burn (${reasonCode})`
      const managed = createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      )
      const capture = (capturedAtUnixMs: number) =>
        managed.captureEscapedSignedArtifact(
          claimed.recordID,
          claimed.canonicalProvenance.provenanceFingerprint,
          {
            ...invalidBurnArtifact(
              claimed,
              rawTransaction,
              claimed.contestedNonceBurnClaim!.signerInvocationID
            ),
            capturedAtUnixMs,
            reason,
          },
          appendSignerQuarantine(
            undefined,
            reservation,
            capturedAtUnixMs,
            reason,
            reasonCode
          )[0]
        )
      if (nonceOffset === 0) {
        // Bytes at the reserved nonce answer the claim, so they are never
        // dated before it, even by a responder whose clock runs behind.
        await assert.rejects(
          capture(9_999),
          /late signed artifact does not match its durable signer boundary/,
          reasonCode
        )
      }
      await capture(nonceOffset === 0 ? 10_000 : 10_100)

      const durable = (await database.store.get(boundary.recordID))!
      assert.ok(durable.contestedNonceBurnClaim, reasonCode)
      assert.equal(durable.contestedNonceBurn, undefined, reasonCode)
      assert.equal(
        durable.activeSignerInvocationStartedAtUnixMs,
        boundary.activeSignerInvocationStartedAtUnixMs,
        reasonCode
      )
      assert.deepEqual(
        durable.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
        [reasonCode]
      )
      assert.equal(
        durable.unexpectedSignedArtifacts?.[0].preparedTransaction.transactionHash
          .toPrefixedString()
          .toLowerCase(),
        utils.keccak256(rawTransaction).toLowerCase(),
        reasonCode
      )
      // The forensic row names the burn claim it answers, and bytes at another
      // nonce also hold that actual nonce under its own guard.
      const forensic = await database.client.query<{
        hash: string
        burn: string
        actualNonce: string
      }>(
        `SELECT encode(transaction_hash, 'hex') AS hash,
                encode(contested_nonce_burn_invocation_id, 'hex') AS burn,
                transaction_nonce::text AS "actualNonce"
           FROM p2tr_signature_fraud_challenge_late_signed_artifact
         UNION ALL
         SELECT encode(envelope.transaction_hash, 'hex'),
                encode(envelope.contested_nonce_burn_invocation_id, 'hex'),
                guard.transaction_nonce::text
           FROM p2tr_signature_fraud_challenge_escaped_envelope envelope
           JOIN p2tr_signature_fraud_challenge_nonce_guard guard
             ON guard.record_id = envelope.actual_guard_record_id
            AND guard.nonce_guard_id = envelope.actual_nonce_guard_id`
      )
      assert.deepEqual(
        forensic.rows,
        [
          {
            hash: utils.keccak256(rawTransaction).slice(2),
            burn: claimed.contestedNonceBurnClaim!.signerInvocationID.slice(2),
            actualNonce: String(reservation.nonce + nonceOffset),
          },
        ],
        reasonCode
      )
      await database.client.end()
    }
  }
)

/** The claim an outbox commits before it asks the burn signer to sign. */
async function claimContestedNonceBurn(
  database: TestDatabase,
  boundary: P2TRSignatureFraudChallengeOutboxRecord,
  signerInvocationID = `0x${"e1".repeat(32)}`
): Promise<P2TRSignatureFraudChallengeOutboxRecord> {
  const claimed: P2TRSignatureFraudChallengeOutboxRecord = {
    ...boundary,
    version: boundary.version + 1,
    updatedAtUnixMs: 10_000,
    contestedNonceBurnClaim: {
      signerInvocationID,
      signerRequestDigest: `0x${"e2".repeat(32)}`,
      reservationID: boundary.reservedNonce!.reservationID.toPrefixedString(),
      recordVersion: boundary.version,
      preparationAttempts: boundary.preparationAttempts,
      claimedAtUnixMs: 10_000,
    },
  }
  await begin(database.client)
  assert.equal(
    await database.store.compareAndSwap(
      boundary.recordID,
      boundary.version,
      claimed
    ),
    true
  )
  await commit(database.client)
  return claimed
}

/** How the outbox journals bytes its burn signer returned. */
const invalidBurnArtifact = (
  record: P2TRSignatureFraudChallengeOutboxRecord,
  rawTransaction: string,
  contestedNonceBurnInvocationID?: string
): P2TRSignatureFraudUnexpectedSignedArtifact => ({
  preparedTransaction: {
    intentID: record.intent.intentID,
    ...recoverP2TRSignatureFraudSignedTransactionEnvelope(rawTransaction),
  },
  expectedReservationID: record.reservedNonce!.reservationID.toPrefixedString(),
  capturedAtUnixMs: 10_100,
  reason: "Contested nonce burn signer returned an invalid burn",
  ...(contestedNonceBurnInvocationID === undefined
    ? {}
    : { contestedNonceBurnInvocationID }),
})

/** The store's fixed bound on a record's serialized state. */
const MAX_DURABLE_RECORD_BYTES = 262_144

/**
 * The share of that bound which copies of journaled responses, and a burn
 * response's reason, may fill; the rest stays free for evidence the record
 * must still take.
 */
const COPYABLE_DURABLE_RECORD_BYTES = MAX_DURABLE_RECORD_BYTES - 65_536

/** A record's serialized state, as the store writes it. */
const durableRecordState = (
  record: P2TRSignatureFraudChallengeOutboxRecord
): string => {
  const serialize = (value: unknown): unknown => {
    if (value === null || typeof value !== "object") return value
    if (Buffer.isBuffer(value)) return `0x${value.toString("hex")}`
    if (value instanceof Hex) return value.toPrefixedString()
    if (Array.isArray(value)) return value.map(serialize)
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entry]) => entry !== undefined)
        .map(([key, entry]) => [key, serialize(entry)])
    )
  }
  return JSON.stringify(serialize(record))
}

/** A record's serialized size, measured as the store bounds it. */
const durableRecordBytes = (
  record: P2TRSignatureFraudChallengeOutboxRecord
): number => Buffer.byteLength(durableRecordState(record), "utf8")

/** A direct writer's late-artifact row for a type-2 burn response. */
const insertLateBurnArtifact = (
  database: TestDatabase,
  record: P2TRSignatureFraudChallengeOutboxRecord,
  rawTransaction: string,
  burnInvocationID: string | null
) => {
  const parsed = utils.parseTransaction(rawTransaction)
  const reservation = record.reservedNonce!
  return database.client.query(
    `INSERT INTO p2tr_signature_fraud_challenge_late_signed_artifact (
          artifact_id, record_id, generation,
          expected_provenance_fingerprint, expected_reservation_id,
          chain_id, signer_lane_id, signer_identity, intent_id,
          to_address, calldata, transaction_value, raw_transaction,
          payload_omitted_for_size, calldata_byte_length,
          raw_transaction_byte_length,
          transaction_hash, sender, transaction_nonce,
          transaction_type, gas_limit, max_fee_per_gas,
          max_priority_fee_per_gas, captured_at_unix_ms, reason,
          reason_digest, contested_nonce_burn_invocation_id
       ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
          $11, $12, $13, false, $14, $15, $16, $17, $18,
          2, $19, $20, $21, 10100, 'direct burn artifact', $22, $23
       )`,
    [
      hexBuffer(parsed.hash!),
      hexBuffer(record.recordID),
      record.generation,
      hexBuffer(record.canonicalProvenance.provenanceFingerprint),
      hexBuffer(reservation.reservationID.toPrefixedString()),
      CHAIN_ID,
      reservation.laneID,
      reservation.signerIdentity,
      hexBuffer(record.intent.intentID.toPrefixedString()),
      hexBuffer(parsed.to!),
      hexBuffer(parsed.data),
      parsed.value.toString(),
      hexBuffer(rawTransaction),
      utils.arrayify(parsed.data).length,
      utils.arrayify(rawTransaction).length,
      hexBuffer(parsed.hash!),
      hexBuffer(parsed.from!),
      parsed.nonce,
      parsed.gasLimit.toString(),
      parsed.maxFeePerGas!.toString(),
      parsed.maxPriorityFeePerGas!.toString(),
      hexBuffer(`0x${"f2".repeat(32)}`),
      burnInvocationID === null ? null : hexBuffer(burnInvocationID),
    ]
  )
}

postgresTest(
  "anchors an invalid burn on its exact retained claim after the original boundary resolves",
  async () => {
    for (const rolledBack of [false, true]) {
      const name = rolledBack ? "after a canonical rollback" : "canonical"
      const database = await createTestDatabase()
      const { initial, boundary } = await orphanedSignerBoundary(database, 224)
      const claimed = await claimContestedNonceBurn(database, boundary)
      const claim = claimed.contestedNonceBurnClaim!
      if (rolledBack) {
        // The canonical occurrence is rolled back while the claim waits on
        // the burn signer, before the original boundary is resolved.
        await begin(database.client)
        await database.store.invalidateCanonicalProvenance(
          invalidationEvidence(initial)
        )
        await commit(database.client)
      }
      await begin(database.client)
      assert.equal(
        await database.store.resolveOrphanedSignerBoundary(
          boundaryResolution(boundary)
        ),
        "acknowledged",
        name
      )
      await commit(database.client)
      const resolved = (await database.store.get(boundary.recordID))!
      assert.equal(
        resolved.activeSignerInvocationStartedAtUnixMs,
        undefined,
        name
      )
      // The tombstone speaks only for the original boundary. The retained
      // claim is a signer boundary of its own, so the incident the rollback
      // raised stays open, and the database refuses to retire it directly.
      assert.equal(
        await blockingProvenanceIncidents(database),
        rolledBack ? 1 : 0,
        name
      )
      if (rolledBack) {
        await begin(database.client)
        await assert.rejects(
          retireProvenanceIncidentsDirectly(database, boundary),
          /provenance incident resolution requires a boundary with no signer escape evidence/,
          name
        )
        await database.client.query("ROLLBACK")
      }

      // The burn signer answers at the reserved nonce but pays the router
      // rather than spending the nonce on nothing.
      const reservation = boundary.reservedNonce!
      const rawTransaction = await WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: ROUTER_ADDRESS,
        data: "0x",
        value: 0,
        nonce: reservation.nonce,
        gasLimit: 21_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
      const managed = createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      )
      const capture = (burnInvocationID?: string) =>
        managed.captureEscapedSignedArtifact(
          initial.recordID,
          initial.canonicalProvenance.provenanceFingerprint,
          invalidBurnArtifact(claimed, rawTransaction, burnInvocationID),
          appendSignerQuarantine(
            undefined,
            reservation,
            10_100,
            "Contested nonce burn signer returned an invalid burn",
            "malformed-signed-envelope"
          )[0]
        )

      // The resolved boundary no longer anchors any capture, and a burn claim
      // the record does not hold never does.
      await assert.rejects(
        capture(),
        /Late signed artifact has no retained durable signer boundary/,
        name
      )
      await assert.rejects(
        capture(`0x${"e3".repeat(32)}`),
        /Contested nonce burn artifact lacks its exact retained burn claim/,
        name
      )
      // The database holds a direct writer to the same anchor.
      for (const burnInvocationID of [null, `0x${"e3".repeat(32)}`]) {
        await begin(database.client)
        await assert.rejects(
          insertLateBurnArtifact(
            database,
            claimed,
            rawTransaction,
            burnInvocationID
          ),
          /late signed artifact does not match its durable signer boundary/,
          name
        )
        await database.client.query("ROLLBACK")
      }

      // The retained claim carries the capture and its lane quarantine, and
      // the record stays where the rollback and resolution left it.
      const captured = await capture(claim.signerInvocationID)
      assert.deepEqual(captured.contestedNonceBurnClaim, claim, name)
      assert.equal(captured.activeSignerInvocationStartedAtUnixMs, undefined)
      assert.equal(captured.status, resolved.status, name)
      if (rolledBack) {
        assert.equal(
          captured.status,
          "provenance-invalidated-awaiting-reconciliation",
          name
        )
      }
      assert.deepEqual(
        captured.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
        ["malformed-signed-envelope"],
        name
      )
      assert.equal(
        captured.unexpectedSignedArtifacts?.[0].preparedTransaction.transactionHash
          .toPrefixedString()
          .toLowerCase(),
        utils.keccak256(rawTransaction).toLowerCase(),
        name
      )
      const durable = await database.client.query<{
        hash: string
        burn: string
      }>(
        `SELECT encode(transaction_hash, 'hex') AS hash,
                encode(contested_nonce_burn_invocation_id, 'hex') AS burn
           FROM p2tr_signature_fraud_challenge_late_signed_artifact`
      )
      assert.deepEqual(
        durable.rows,
        [
          {
            hash: utils.keccak256(rawTransaction).slice(2),
            burn: claim.signerInvocationID.slice(2),
          },
        ],
        name
      )
      const quarantineAlerts = await database.client.query<{ count: string }>(
        `SELECT count(*)::text AS count
           FROM p2tr_signature_fraud_challenge_critical_alert
          WHERE code = 'signed-state-quarantined'`
      )
      assert.equal(quarantineAlerts.rows[0].count, "1", name)
      // The escaped burn response adds its own incident to the open one.
      assert.equal(
        await blockingProvenanceIncidents(database),
        rolledBack ? 2 : 0,
        name
      )
      await database.client.end()
    }
  }
)

/** A direct writer's retirement of every incident raised over the record. */
const retireProvenanceIncidentsDirectly = (
  database: TestDatabase,
  boundary: P2TRSignatureFraudChallengeOutboxRecord
) =>
  database.client.query(
    `INSERT INTO p2tr_signature_fraud_challenge_provenance_incident_resolution (
        incident_id, record_id, provenance_invalidation_id,
        signer_invocation_id, boundary_started_at_unix_ms,
        preparation_attempts, nonce_reservation_id, resolution_digest,
        resolved_at_unix_ms
     )
     SELECT incident_id, record_id, provenance_invalidation_id,
            decode($2, 'hex'), $3, $4, decode($5, 'hex'),
            decode(repeat('cc', 32), 'hex'), 20000
       FROM p2tr_signature_fraud_challenge_provenance_incident
      WHERE record_id = decode($1, 'hex')`,
    [
      boundary.recordID.slice(2),
      boundary.activeSignerInvocationID!.slice(2),
      boundary.activeSignerInvocationStartedAtUnixMs,
      boundary.preparationAttempts,
      boundary.reservedNonce!.reservationID.toPrefixedString().slice(2),
    ]
  )

postgresTest(
  "keeps an oversized invalid burn as bounded metadata under its claim",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 225)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    // A same-nonce response whose calldata alone exceeds the durable bound.
    const rawTransaction = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: WALLET.address,
      data: `0x${"ab".repeat(5_000)}`,
      value: 0,
      nonce: reservation.nonce,
      gasLimit: 200_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    const captured = await managed.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(claimed, rawTransaction, claim.signerInvocationID),
      appendSignerQuarantine(
        undefined,
        reservation,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "malformed-signed-envelope"
      )[0]
    )

    // The claim and the original boundary are untouched by the capture.
    assert.deepEqual(captured.contestedNonceBurnClaim, claim)
    assert.equal(
      captured.activeSignerInvocationStartedAtUnixMs,
      boundary.activeSignerInvocationStartedAtUnixMs
    )
    assert.equal(captured.status, boundary.status)
    assert.deepEqual(captured.preparationLease, boundary.preparationLease)
    assert.equal(captured.unexpectedSignedArtifacts?.length ?? 0, 0)
    const durable = await database.client.query<{
      hash: string
      omitted: boolean
      payloadAbsent: boolean
      rawLength: string
      calldataLength: string
      burn: string
      quarantine: string
    }>(
      `SELECT encode(artifact.transaction_hash, 'hex') AS hash,
              artifact.payload_omitted_for_size AS omitted,
              artifact.raw_transaction IS NULL
                AND artifact.calldata IS NULL AS "payloadAbsent",
              artifact.raw_transaction_byte_length::text AS "rawLength",
              artifact.calldata_byte_length::text AS "calldataLength",
              encode(artifact.contested_nonce_burn_invocation_id, 'hex')
                AS burn,
              quarantine.quarantine_reason AS quarantine
         FROM p2tr_signature_fraud_challenge_late_signed_artifact artifact
         JOIN p2tr_signature_fraud_challenge_signer_quarantine quarantine
           ON quarantine.record_id = artifact.record_id
          AND quarantine.signer_lane_id = artifact.signer_lane_id`
    )
    assert.deepEqual(durable.rows, [
      {
        hash: utils.keccak256(rawTransaction).slice(2),
        omitted: true,
        payloadAbsent: true,
        rawLength: String(utils.arrayify(rawTransaction).length),
        calldataLength: "5000",
        burn: claim.signerInvocationID.slice(2),
        quarantine: "malformed-signed-envelope",
      },
    ])
    await database.client.end()
  }
)

postgresTest(
  "journals every burn response once the record cannot copy another",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 270)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    // Distinct responses to one claim, each paying value at the reserved
    // nonce with calldata just inside the forensic bound. Every one fits its
    // journal row, but the record can copy only so many of them.
    const responses: string[] = []
    for (let index = 0; index < 18; index++) {
      responses.push(
        await WALLET.signTransaction({
          type: 2,
          chainId: CHAIN_ID,
          to: ROUTER_ADDRESS,
          data: `0x${"ab".repeat(3_850)}`,
          value: index + 1,
          nonce: reservation.nonce,
          gasLimit: 200_000,
          maxFeePerGas: 200,
          maxPriorityFeePerGas: 20,
        })
      )
    }
    const capture = (rawTransaction: string) =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        invalidBurnArtifact(claimed, rawTransaction, claim.signerInvocationID),
        appendSignerQuarantine(
          undefined,
          reservation,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          "malformed-signed-envelope"
        )[0]
      )
    let captured = claimed
    for (const rawTransaction of responses) {
      captured = await capture(rawTransaction)
    }

    // The record stopped copying responses at its fixed bound, and kept its
    // claim and its lane's one quarantine.
    const copied = captured.unexpectedSignedArtifacts?.length ?? 0
    assert.ok(copied > 0 && copied < responses.length, String(copied))
    assert.deepEqual(
      captured.unexpectedSignedArtifacts!.map((artifact) =>
        artifact.preparedTransaction.transactionHash
          .toPrefixedString()
          .toLowerCase()
      ),
      responses.slice(0, copied).map((raw) => utils.keccak256(raw))
    )
    assert.deepEqual(captured.contestedNonceBurnClaim, claim)
    assert.deepEqual(
      captured.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["malformed-signed-envelope"]
    )
    // Every response is journaled with its full bytes, and its receipt names
    // the lane's quarantine.
    const journaled = async () =>
      (
        await database.client.query<{ hash: string; raw: string }>(
          `SELECT encode(transaction_hash, 'hex') AS hash,
                  encode(raw_transaction, 'hex') AS raw
             FROM p2tr_signature_fraud_challenge_late_signed_artifact
            WHERE contested_nonce_burn_invocation_id = decode($1, 'hex')
            ORDER BY hash`,
          [claim.signerInvocationID.slice(2)]
        )
      ).rows
    const expectedJournal = responses
      .map((raw) => ({
        hash: utils.keccak256(raw).slice(2),
        raw: raw.slice(2).toLowerCase(),
      }))
      .sort((left, right) => left.hash.localeCompare(right.hash))
    assert.deepEqual(await journaled(), expectedJournal)
    for (const rawTransaction of responses) {
      assert.deepEqual(await signerResponses(database.client, rawTransaction), [
        {
          invocation: claim.signerInvocationID.slice(2),
          record: initial.recordID.slice(2),
          burn: true,
          lane: LANE_ID,
          reason: "malformed-signed-envelope",
        },
      ])
    }

    // Repeating the last capture changes nothing.
    const repeated = await capture(responses[responses.length - 1])
    assert.equal(repeated.version, captured.version)
    assert.deepEqual(await journaled(), expectedJournal)
    await database.client.end()
  }
)

postgresTest(
  "journals a burn response whose reason a nearly full record cannot hold",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 274)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    // Distinct responses to one claim, each paying value at the reserved
    // nonce with calldata of the given length.
    let paid = 0
    const response = (calldataBytes: number) => {
      paid += 1
      return WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: ROUTER_ADDRESS,
        data: `0x${"ab".repeat(calldataBytes)}`,
        value: paid,
        nonce: reservation.nonce,
        gasLimit: 200_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
    }
    const capture = (rawTransaction: string, reason: string) =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        {
          ...invalidBurnArtifact(
            claimed,
            rawTransaction,
            claim.signerInvocationID
          ),
          reason,
        },
        appendSignerQuarantine(
          undefined,
          reservation,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          "malformed-signed-envelope"
        )[0]
      )
    // Responses with a one-character reason fill the record: as many large
    // ones as it copies, then ever smaller ones, until less room is left than
    // even an empty call's copy needs.
    let filled = claimed
    for (const calldataBytes of [
      ...Array<number>(18).fill(3_850),
      2_048,
      1_024,
      512,
      256,
      128,
      64,
      32,
      16,
      8,
      4,
      2,
      1,
      0,
    ]) {
      filled = await capture(await response(calldataBytes), "x")
    }
    assert.equal(filled.lastError, "x")

    // The next response fails validation with a reason of the full length,
    // which no longer fits either. It is still journaled with its receipt,
    // while the record keeps its earlier copies, last error, claim and lane
    // quarantine.
    const reason =
      "Contested nonce burn signer returned an invalid burn: ".padEnd(
        1_024,
        "x"
      )
    const lastResponse = await response(0)
    const captured = await capture(lastResponse, reason)
    assert.equal(captured.version, filled.version + 1)
    assert.equal(captured.lastError, "x")
    assert.deepEqual(
      captured.unexpectedSignedArtifacts,
      filled.unexpectedSignedArtifacts
    )
    assert.deepEqual(captured.contestedNonceBurnClaim, claim)
    assert.deepEqual(captured.signerQuarantines, filled.signerQuarantines)
    assert.deepEqual(
      captured.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["malformed-signed-envelope"]
    )
    const journaled = async () =>
      (
        await database.client.query<{
          raw: string
          reason: string
          burn: string
        }>(
          `SELECT encode(raw_transaction, 'hex') AS raw,
                  reason,
                  encode(contested_nonce_burn_invocation_id, 'hex') AS burn
             FROM p2tr_signature_fraud_challenge_late_signed_artifact
            WHERE transaction_hash = decode($1, 'hex')`,
          [utils.keccak256(lastResponse).slice(2)]
        )
      ).rows
    const expectedJournal = [
      {
        raw: lastResponse.slice(2).toLowerCase(),
        reason,
        burn: claim.signerInvocationID.slice(2),
      },
    ]
    assert.deepEqual(await journaled(), expectedJournal)
    const expectedResponses = [
      {
        invocation: claim.signerInvocationID.slice(2),
        record: initial.recordID.slice(2),
        burn: true,
        lane: LANE_ID,
        reason: "malformed-signed-envelope",
      },
    ]
    assert.deepEqual(
      await signerResponses(database.client, lastResponse),
      expectedResponses
    )
    const counts = async () =>
      (
        await database.client.query<{ artifacts: string; responses: string }>(
          `SELECT (SELECT count(*)
                     FROM p2tr_signature_fraud_challenge_late_signed_artifact
                  )::text AS artifacts,
                  (SELECT count(*)
                     FROM p2tr_signature_fraud_challenge_signer_response
                  )::text AS responses`
        )
      ).rows[0]
    const committed = await counts()
    assert.deepEqual(committed, { artifacts: "32", responses: "32" })

    // Repeating the capture changes nothing.
    const repeated = await capture(lastResponse, reason)
    assert.equal(repeated.version, captured.version)
    assert.deepEqual(await journaled(), expectedJournal)
    assert.deepEqual(
      await signerResponses(database.client, lastResponse),
      expectedResponses
    )
    assert.deepEqual(await counts(), committed)

    // More responses carry the record to version 99, the last one with a
    // reason that leaves it exactly at the share of its bound that responses
    // may fill. Version 100 then needs one more byte than that share holds,
    // even with its earlier last error.
    let atBound = repeated
    while (atBound.version < 98) {
      atBound = await capture(await response(0), "x")
    }
    const roomAt98 = COPYABLE_DURABLE_RECORD_BYTES - durableRecordBytes(atBound)
    assert.ok(roomAt98 >= 0 && roomAt98 < 1_024, String(roomAt98))
    const boundReason = "y".repeat(roomAt98 + 1)
    atBound = await capture(await response(0), boundReason)
    assert.equal(atBound.version, 99)
    assert.equal(atBound.lastError, boundReason)
    assert.equal(durableRecordBytes(atBound), COPYABLE_DURABLE_RECORD_BYTES)

    // The next response leaves the record as it is, and is still journaled in
    // full with its receipt under the lane's quarantine.
    const overflowResponse = await response(0)
    const unchanged = await capture(overflowResponse, reason)
    assert.deepEqual(unchanged, atBound)
    const overflowJournal = async () =>
      (
        await database.client.query<{
          raw: string
          reason: string
          burn: string
        }>(
          `SELECT encode(raw_transaction, 'hex') AS raw,
                  reason,
                  encode(contested_nonce_burn_invocation_id, 'hex') AS burn
             FROM p2tr_signature_fraud_challenge_late_signed_artifact
            WHERE transaction_hash = decode($1, 'hex')`,
          [utils.keccak256(overflowResponse).slice(2)]
        )
      ).rows
    const expectedOverflowJournal = [
      {
        raw: overflowResponse.slice(2).toLowerCase(),
        reason,
        burn: claim.signerInvocationID.slice(2),
      },
    ]
    assert.deepEqual(await overflowJournal(), expectedOverflowJournal)
    assert.deepEqual(
      await signerResponses(database.client, overflowResponse),
      expectedResponses
    )
    const overflowCommitted = await counts()
    assert.deepEqual(overflowCommitted, {
      artifacts: String(Number(committed.artifacts) + 100 - captured.version),
      responses: String(Number(committed.responses) + 100 - captured.version),
    })

    // Repeating that capture changes nothing either.
    assert.deepEqual(await capture(overflowResponse, reason), atBound)
    assert.deepEqual(await overflowJournal(), expectedOverflowJournal)
    assert.deepEqual(
      await signerResponses(database.client, overflowResponse),
      expectedResponses
    )
    assert.deepEqual(await counts(), overflowCommitted)

    // A canonical rollback with a reason of the full length still fits in
    // the reserve the responses left free. It commits its evidence and an
    // open incident, while the claim, the lane quarantine, every copy and
    // every journaled response stay as they were.
    const { evidenceHash: _shortEvidenceHash, ...shortRollback } =
      invalidationEvidence(initial)
    const rollback = {
      ...shortRollback,
      reason: "canonical funding occurrence was rolled back: ".padEnd(
        1_024,
        "z"
      ),
    }
    const rollbackEvidence = {
      ...rollback,
      evidenceHash:
        computeP2TRSignatureFraudCanonicalProvenanceInvalidationEvidenceHash(
          rollback
        ),
    }
    await begin(database.client)
    const [invalidated] = await database.store.invalidateCanonicalProvenance(
      rollbackEvidence
    )
    await commit(database.client)
    assert.equal(invalidated.recordID, atBound.recordID)
    const rolledBack = (await managed.get(initial.recordID))!
    assert.equal(rolledBack.version, atBound.version + 1)
    assert.equal(
      rolledBack.provenanceInvalidationEvidence?.evidenceHash,
      rollbackEvidence.evidenceHash
    )
    assert.equal(
      rolledBack.provenanceInvalidationEvidence?.reason,
      rollback.reason
    )
    assert.ok(
      durableRecordBytes(rolledBack) <= MAX_DURABLE_RECORD_BYTES,
      String(durableRecordBytes(rolledBack))
    )
    assert.equal(await blockingProvenanceIncidents(database), 1)
    assert.deepEqual(rolledBack.contestedNonceBurnClaim, claim)
    assert.deepEqual(rolledBack.signerQuarantines, atBound.signerQuarantines)
    assert.deepEqual(
      rolledBack.unexpectedSignedArtifacts,
      atBound.unexpectedSignedArtifacts
    )
    assert.deepEqual(await overflowJournal(), expectedOverflowJournal)
    assert.deepEqual(await counts(), overflowCommitted)
    await database.client.end()
  }
)

postgresTest(
  "keeps every journaled burn response of a record stored at its bound through canonical rollback",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 295)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    // Distinct responses to one claim, each paying value at the reserved
    // nonce with calldata of the given length.
    let paid = 0
    const response = (calldataBytes: number) => {
      paid += 1
      return WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: ROUTER_ADDRESS,
        data: `0x${"ab".repeat(calldataBytes)}`,
        value: paid,
        nonce: reservation.nonce,
        gasLimit: 200_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
    }
    const artifact = (rawTransaction: string, reason: string) => ({
      ...invalidBurnArtifact(claimed, rawTransaction, claim.signerInvocationID),
      reason,
    })
    const capture = (rawTransaction: string, reason: string) =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        artifact(rawTransaction, reason),
        appendSignerQuarantine(
          undefined,
          reservation,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          "malformed-signed-envelope"
        )[0]
      )
    // Responses with a one-character reason carry the record to version 98.
    // Each is journaled with its receipt, while the record copies them only
    // as far as its evidence reserve allows.
    const responses: string[] = []
    let filled = claimed
    for (const calldataBytes of [
      ...Array<number>(18).fill(3_850),
      2_048,
      1_024,
      512,
      256,
      128,
      64,
      32,
      16,
      8,
      4,
      2,
      1,
      0,
    ]) {
      responses.push(await response(calldataBytes))
      filled = await capture(responses[responses.length - 1], "x")
    }
    while (filled.version < 98) {
      responses.push(await response(0))
      filled = await capture(responses[responses.length - 1], "x")
    }
    assert.equal(filled.lastError, "x")

    // A record stored before that reserve existed copied the rest as well,
    // up to its bound: copies of the journaled responses fill it, and its
    // last error leaves it at exactly the bound at version 99.
    const copied = new Set(
      filled.unexpectedSignedArtifacts!.map((copy) =>
        copy.preparedTransaction.transactionHash
          .toPrefixedString()
          .toLowerCase()
      )
    )
    let full: P2TRSignatureFraudChallengeOutboxRecord = {
      ...filled,
      version: 99,
    }
    for (const rawTransaction of responses) {
      if (copied.has(utils.keccak256(rawTransaction).toLowerCase())) continue
      const candidate = {
        ...full,
        unexpectedSignedArtifacts: [
          ...full.unexpectedSignedArtifacts!,
          artifact(rawTransaction, "x"),
        ],
      }
      if (durableRecordBytes(candidate) <= MAX_DURABLE_RECORD_BYTES) {
        full = candidate
      }
    }
    const room = MAX_DURABLE_RECORD_BYTES - durableRecordBytes(full)
    assert.ok(room >= 0 && room < 1_024, String(room))
    full = { ...full, lastError: "y".repeat(room + 1) }
    await database.client.query(
      `UPDATE p2tr_signature_fraud_challenge_outbox
          SET version = $2, record_state = $3::jsonb, last_error = $4
        WHERE record_id = decode($1, 'hex')`,
      [
        initial.recordID.slice(2),
        full.version,
        durableRecordState(full),
        full.lastError,
      ]
    )
    const atBound = (await managed.get(initial.recordID))!
    assert.equal(atBound.version, 99)
    assert.equal(durableRecordBytes(atBound), MAX_DURABLE_RECORD_BYTES)
    const copies = atBound.unexpectedSignedArtifacts!
    assert.ok(copies.length > copied.size, String(copies.length))

    // The next response, with a reason of the full length, leaves the record
    // as it is and is journaled in full with its receipt.
    const reason =
      "Contested nonce burn signer returned an invalid burn: ".padEnd(
        1_024,
        "x"
      )
    const nextResponse = await response(0)
    assert.deepEqual(await capture(nextResponse, reason), atBound)
    const nextJournal = async () =>
      (
        await database.client.query(
          `SELECT encode(raw_transaction, 'hex') AS raw,
                  reason,
                  encode(contested_nonce_burn_invocation_id, 'hex') AS burn
             FROM p2tr_signature_fraud_challenge_late_signed_artifact
            WHERE transaction_hash = decode($1, 'hex')`,
          [utils.keccak256(nextResponse).slice(2)]
        )
      ).rows
    const expectedNextJournal = [
      {
        raw: nextResponse.slice(2).toLowerCase(),
        reason,
        burn: claim.signerInvocationID.slice(2),
      },
    ]
    assert.deepEqual(await nextJournal(), expectedNextJournal)
    const expectedResponses = [
      {
        invocation: claim.signerInvocationID.slice(2),
        record: initial.recordID.slice(2),
        burn: true,
        lane: LANE_ID,
        reason: "malformed-signed-envelope",
      },
    ]
    assert.deepEqual(
      await signerResponses(database.client, nextResponse),
      expectedResponses
    )
    const counts = async () =>
      (
        await database.client.query<{ artifacts: string; responses: string }>(
          `SELECT (SELECT count(*)
                     FROM p2tr_signature_fraud_challenge_late_signed_artifact
                  )::text AS artifacts,
                  (SELECT count(*)
                     FROM p2tr_signature_fraud_challenge_signer_response
                  )::text AS responses`
        )
      ).rows[0]
    const committed = await counts()
    assert.deepEqual(committed, {
      artifacts: String(responses.length + 1),
      responses: String(responses.length + 1),
    })

    // Repeating that capture changes nothing.
    assert.deepEqual(await capture(nextResponse, reason), atBound)
    assert.deepEqual(await nextJournal(), expectedNextJournal)
    assert.deepEqual(
      await signerResponses(database.client, nextResponse),
      expectedResponses
    )
    assert.deepEqual(await counts(), committed)

    // A canonical rollback with a reason of the full length still commits
    // its evidence and an open incident, with the claim and the lane
    // quarantine. To fit, the record gives up its newest copies, each of a
    // response whose receipt names bytes the journal still holds in full.
    const { evidenceHash: _shortEvidenceHash, ...shortRollback } =
      invalidationEvidence(initial)
    const rollback = {
      ...shortRollback,
      reason: "canonical funding occurrence was rolled back: ".padEnd(
        1_024,
        "z"
      ),
    }
    const rollbackEvidence = {
      ...rollback,
      evidenceHash:
        computeP2TRSignatureFraudCanonicalProvenanceInvalidationEvidenceHash(
          rollback
        ),
    }
    await begin(database.client)
    const [invalidated] = await database.store.invalidateCanonicalProvenance(
      rollbackEvidence
    )
    await commit(database.client)
    assert.equal(invalidated.recordID, atBound.recordID)
    const rolledBack = (await managed.get(initial.recordID))!
    assert.equal(rolledBack.version, atBound.version + 1)
    assert.equal(
      rolledBack.provenanceInvalidationEvidence?.evidenceHash,
      rollbackEvidence.evidenceHash
    )
    assert.equal(
      rolledBack.provenanceInvalidationEvidence?.reason,
      rollback.reason
    )
    assert.ok(
      durableRecordBytes(rolledBack) <= MAX_DURABLE_RECORD_BYTES,
      String(durableRecordBytes(rolledBack))
    )
    assert.equal(await blockingProvenanceIncidents(database), 1)
    assert.deepEqual(rolledBack.contestedNonceBurnClaim, claim)
    assert.deepEqual(rolledBack.signerQuarantines, atBound.signerQuarantines)
    const kept = rolledBack.unexpectedSignedArtifacts!
    assert.ok(kept.length < copies.length, String(kept.length))
    assert.deepEqual(kept, copies.slice(0, kept.length))
    for (const shed of copies.slice(kept.length)) {
      const journal = await database.client.query(
        `SELECT encode(raw_transaction, 'hex') AS raw
           FROM p2tr_signature_fraud_challenge_late_signed_artifact
          WHERE transaction_hash = decode($1, 'hex')`,
        [shed.preparedTransaction.transactionHash.toPrefixedString().slice(2)]
      )
      assert.deepEqual(journal.rows, [
        {
          raw: shed.preparedTransaction.rawTransaction.slice(2).toLowerCase(),
        },
      ])
    }
    assert.deepEqual(await nextJournal(), expectedNextJournal)
    assert.deepEqual(await counts(), committed)
    await database.client.end()
  }
)

postgresTest(
  "completes the original challenge through the journal once burn responses filled its record",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 282)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    // Distinct burn responses fill the record: as many large ones as it
    // copies, then ever smaller ones, until less room is left than even an
    // empty call's copy needs.
    let paid = 0
    let filled = claimed
    for (const calldataBytes of [
      ...Array<number>(18).fill(3_850),
      2_048,
      1_024,
      512,
      256,
      128,
      64,
      32,
      16,
      8,
      4,
      2,
      1,
      0,
    ]) {
      paid += 1
      const burnResponse = await WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: ROUTER_ADDRESS,
        data: `0x${"ab".repeat(calldataBytes)}`,
        value: paid,
        nonce: reservation.nonce,
        gasLimit: 200_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
      filled = await managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        {
          ...invalidBurnArtifact(
            claimed,
            burnResponse,
            claim.signerInvocationID
          ),
          reason: "x",
        },
        appendSignerQuarantine(
          undefined,
          reservation,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          "malformed-signed-envelope"
        )[0]
      )
    }
    const burnReceipts = async () =>
      (
        await database.client.query<{ count: string }>(
          `SELECT count(*)::text AS count
             FROM p2tr_signature_fraud_challenge_signer_response
            WHERE signer_invocation_id = decode($1, 'hex')`,
          [claim.signerInvocationID.slice(2)]
        )
      ).rows[0].count
    assert.equal(await burnReceipts(), String(paid))
    assert.equal(
      filled.activeSignerInvocationStartedAtUnixMs,
      boundary.activeSignerInvocationStartedAtUnixMs
    )

    // The original challenge signer then returns its challenge at the
    // reserved nonce, a copy of which the record cannot hold. The claim moved
    // the record on, so the worker captures the bytes, and the journal keeps
    // them in full while the boundary completes.
    const challengeResponse = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: ROUTER_ADDRESS,
      data: `0x${"cd".repeat(512)}`,
      value: 0,
      nonce: reservation.nonce,
      gasLimit: 200_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const challengeCapture = () =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        {
          ...invalidBurnArtifact(claimed, challengeResponse),
          capturedAtUnixMs: 10_200,
          reason:
            "Initial signed bytes returned after a concurrent outbox transition",
        }
      )
    const completed = await challengeCapture()
    assert.equal(completed.version, filled.version + 1)
    assert.equal(completed.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(
      completed.signerInvocationID?.toLowerCase(),
      boundary.activeSignerInvocationID!.toLowerCase()
    )
    assert.deepEqual(completed.contestedNonceBurnClaim, claim)
    assert.deepEqual(
      completed.unexpectedSignedArtifacts,
      filled.unexpectedSignedArtifacts
    )
    assert.deepEqual(completed.signerQuarantines, filled.signerQuarantines)
    const challengeJournal = async () =>
      (
        await database.client.query(
          `SELECT encode(record_id, 'hex') AS record,
                  encode(raw_transaction, 'hex') AS raw,
                  contested_nonce_burn_invocation_id IS NULL AS challenge
             FROM p2tr_signature_fraud_challenge_late_signed_artifact
            WHERE transaction_hash = decode($1, 'hex')`,
          [utils.keccak256(challengeResponse).slice(2)]
        )
      ).rows
    const expectedChallengeJournal = [
      {
        record: initial.recordID.slice(2),
        raw: challengeResponse.slice(2).toLowerCase(),
        challenge: true,
      },
    ]
    assert.deepEqual(await challengeJournal(), expectedChallengeJournal)
    // Every receipt of the burn's earlier responses stands.
    assert.equal(await burnReceipts(), String(paid))

    // Repeating the capture changes nothing.
    const repeated = await challengeCapture()
    assert.equal(repeated.version, completed.version)
    assert.deepEqual(await challengeJournal(), expectedChallengeJournal)

    // Lease recovery hands the record, its claim retained, to reconciliation.
    // A finalized revert of the challenge settles the nonce through the
    // journal's copy of its bytes, which the record does not hold, and the
    // disposition names that late artifact.
    const challengeHash = utils.keccak256(challengeResponse).toLowerCase()
    const outbox = burnDispatcher(
      database.store,
      [
        burnSigner(LANE_ID, SIGNER_IDENTITY, WALLET.address, async () => {
          throw new Error("The burn signer is never called")
        }),
      ],
      attestedResolution({
        status: "terminal-reverted",
        observedHead: { blockNumber: 172, blockHash: `0x${"12".repeat(32)}` },
        finalizedThrough: {
          blockNumber: 108,
          blockHash: `0x${"18".repeat(32)}`,
        },
        consensusFinalized: true,
        routerChallenge: {
          exists: false,
          challengeKey: initial.intent.bridgeChallengeKey.toPrefixedString(),
          readAtBlock: 108,
        },
        receipt: {
          transactionHash: challengeHash,
          status: 0,
          blockNumber: 100,
          blockHash: `0x${"10".repeat(32)}`,
        },
      } as Omit<CanonicalResolution, "canonicalAttestations">),
      20_000
    )
    await outbox.recoverExpiredPreparationLeases()
    const reconcilable = (await database.store.get(initial.recordID))!
    assert.equal(reconcilable.status, "quarantined")
    assert.deepEqual(reconcilable.contestedNonceBurnClaim, claim)
    const settled = await outbox.reconcile(initial.recordID)
    assert.equal(settled.lastResolutionStatus, "terminal-reverted")
    assert.equal(settled.status, "generation-required")
    const disposition = await database.client.query(
      `SELECT disposition_kind AS kind,
              encode(transaction_hash, 'hex') AS hash,
              submitted_variant_sequence AS variant,
              encode(submitted_late_artifact_id, 'hex') AS late
         FROM p2tr_signature_fraud_challenge_nonce_disposition
        WHERE record_id = decode($1, 'hex')`,
      [initial.recordID.slice(2)]
    )
    assert.deepEqual(disposition.rows, [
      {
        kind: "finalized-reverted",
        hash: challengeHash.slice(2),
        variant: null,
        late: challengeHash.slice(2),
      },
    ])
    await database.client.end()
  }
)

postgresTest(
  "keeps a record reconcilable when its journal takes a burn response during reconciliation",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 291)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    // Distinct burn responses to one claim, each paying value with calldata
    // of the given length.
    let paid = 0
    const response = (calldataBytes: number, nonce = reservation.nonce) => {
      paid += 1
      return WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: ROUTER_ADDRESS,
        data: `0x${"ab".repeat(calldataBytes)}`,
        value: paid,
        nonce,
        gasLimit: 200_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
    }
    const capture = (
      rawTransaction: string,
      reason: string,
      reasonCode: P2TRSignatureFraudSignerQuarantine["reasonCode"] = "malformed-signed-envelope"
    ) =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        {
          ...invalidBurnArtifact(
            claimed,
            rawTransaction,
            claim.signerInvocationID
          ),
          reason,
        },
        appendSignerQuarantine(
          undefined,
          reservation,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          reasonCode
        )[0]
      )
    // The burn's first response quarantines the lane. The original challenge
    // signer then returns its challenge at the reserved nonce, which
    // completes the boundary.
    await capture(await response(0), "x")
    const challengeResponse = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: ROUTER_ADDRESS,
      data: `0x${"cd".repeat(32)}`,
      value: 0,
      nonce: reservation.nonce,
      gasLimit: 200_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const completed = await managed.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      {
        ...invalidBurnArtifact(claimed, challengeResponse),
        capturedAtUnixMs: 10_200,
        reason:
          "Initial signed bytes returned after a concurrent outbox transition",
      }
    )
    assert.equal(completed.activeSignerInvocationStartedAtUnixMs, undefined)

    // While the reconciler reads the chain, the burn signer answers again at
    // the next nonce, with a reason of the full length. The record cannot
    // take even a new version, so only the journal keeps that response, with
    // its receipt and a guard on the nonce it spends.
    const wrongNonceResponse = await response(0, reservation.nonce + 1)
    const wrongNonceReason =
      "Contested nonce burn signer returned an invalid burn: ".padEnd(
        1_024,
        "x"
      )
    let atBound: P2TRSignatureFraudChallengeOutboxRecord | undefined
    let capturedDuringReconciliation:
      | P2TRSignatureFraudChallengeOutboxRecord
      | undefined
    const challengeHash = utils.keccak256(challengeResponse).toLowerCase()
    const outbox = burnDispatcher(
      managed,
      [
        burnSigner(LANE_ID, SIGNER_IDENTITY, WALLET.address, async () => {
          throw new Error("The burn signer is never called")
        }),
      ],
      attestedResolution({
        status: "terminal-reverted",
        observedHead: { blockNumber: 172, blockHash: `0x${"12".repeat(32)}` },
        finalizedThrough: {
          blockNumber: 108,
          blockHash: `0x${"18".repeat(32)}`,
        },
        consensusFinalized: true,
        routerChallenge: {
          exists: false,
          challengeKey: initial.intent.bridgeChallengeKey.toPrefixedString(),
          readAtBlock: 108,
        },
        receipt: {
          transactionHash: challengeHash,
          status: 0,
          blockNumber: 100,
          blockHash: `0x${"10".repeat(32)}`,
        },
      } as Omit<CanonicalResolution, "canonicalAttestations">),
      20_000,
      async () => {
        if (capturedDuringReconciliation !== undefined) return
        capturedDuringReconciliation = await capture(
          wrongNonceResponse,
          wrongNonceReason,
          "wrong-nonce"
        )
      }
    )
    await outbox.recoverExpiredPreparationLeases()
    let filled = (await managed.get(initial.recordID))!
    assert.equal(filled.status, "quarantined")

    // Further responses fill the record to version 99, the last one with a
    // reason that leaves it exactly at the share of its bound that responses
    // may fill.
    for (const calldataBytes of [
      ...Array<number>(18).fill(3_850),
      2_048,
      1_024,
      512,
      256,
      128,
      64,
      32,
      16,
      8,
      4,
      2,
      1,
      0,
    ]) {
      filled = await capture(await response(calldataBytes), "x")
    }
    while (filled.version < 98) {
      filled = await capture(await response(0), "x")
    }
    const roomAt98 = COPYABLE_DURABLE_RECORD_BYTES - durableRecordBytes(filled)
    assert.ok(roomAt98 >= 0 && roomAt98 < 1_024, String(roomAt98))
    atBound = await capture(await response(0), "y".repeat(roomAt98 + 1))
    assert.equal(atBound.version, 99)
    assert.equal(durableRecordBytes(atBound), COPYABLE_DURABLE_RECORD_BYTES)

    // The finalized revert was checked against the journal as it stood
    // before that response, so it does not settle the nonce: no disposition
    // is written and the lane is not released.
    const settled = await outbox.reconcile(initial.recordID)
    assert.deepEqual(capturedDuringReconciliation, atBound)
    assert.deepEqual(settled, atBound)
    const settlement = async () =>
      (
        await database.client.query(
          `SELECT encode(nonce_disposition_id, 'hex') AS disposition,
                  lane_released_at_unix_ms AS released,
                  (SELECT count(*)
                     FROM p2tr_signature_fraud_challenge_nonce_disposition
                    WHERE record_id = outbox.record_id)::text AS dispositions
             FROM p2tr_signature_fraud_challenge_outbox outbox
            WHERE record_id = decode($1, 'hex')`,
          [initial.recordID.slice(2)]
        )
      ).rows
    const unsettled = [{ disposition: null, released: null, dispositions: "0" }]
    assert.deepEqual(await settlement(), unsettled)
    const wrongNonceEvidence = async () => ({
      responses: await signerResponses(database.client, wrongNonceResponse),
      journal: (
        await database.client.query(
          `SELECT encode(record_id, 'hex') AS record
             FROM p2tr_signature_fraud_challenge_escaped_envelope
            WHERE transaction_hash = decode($1, 'hex')`,
          [utils.keccak256(wrongNonceResponse).slice(2)]
        )
      ).rows,
      guards: (
        await database.client.query(
          `SELECT encode(record_id, 'hex') AS record, guard_kind AS kind
             FROM p2tr_signature_fraud_challenge_nonce_guard
            WHERE chain_id = $1
              AND sender = decode($2, 'hex')
              AND transaction_nonce = $3
              AND voided_before_sign_at_unix_ms IS NULL`,
          [CHAIN_ID, WALLET.address.slice(2), reservation.nonce + 1]
        )
      ).rows,
    })
    const expectedWrongNonceEvidence = {
      responses: [
        {
          invocation: claim.signerInvocationID.slice(2),
          record: initial.recordID.slice(2),
          burn: true,
          lane: LANE_ID,
          reason: "malformed-signed-envelope",
        },
      ],
      journal: [{ record: initial.recordID.slice(2) }],
      guards: [{ record: initial.recordID.slice(2), kind: "escaped-envelope" }],
    }
    assert.deepEqual(await wrongNonceEvidence(), expectedWrongNonceEvidence)

    // The record stays reconcilable, and the next reconciliation reads that
    // response and refuses the revert for the nonce it leaves unresolved.
    const refused = await outbox.reconcile(initial.recordID)
    assert.equal(refused.version, atBound.version + 1)
    assert.equal(refused.status, "quarantined")
    assert.equal(refused.lastResolutionStatus, "unknown")
    assert.match(
      refused.lastError ?? "",
      /must resolve every escaped signed sender\/nonce lane/
    )
    assert.deepEqual(refused.contestedNonceBurnClaim, claim)
    assert.deepEqual(await settlement(), unsettled)
    assert.deepEqual(await wrongNonceEvidence(), expectedWrongNonceEvidence)
    await database.client.end()
  }
)

postgresTest(
  "settles a nonce consumed by a burn response only the journal holds",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 292)
    const reservation = boundary.reservedNonce!
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    // The burn signer pays the router at the reserved nonce with calldata
    // beyond the forensic bound: an invalid burn whose authenticated metadata
    // only the journal keeps.
    const burnResponse = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: ROUTER_ADDRESS,
      data: `0x${"ab".repeat(5_000)}`,
      value: 0,
      nonce: reservation.nonce,
      gasLimit: 200_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    const burnHash = utils.keccak256(burnResponse).toLowerCase()
    const signer = burnSigner(
      LANE_ID,
      SIGNER_IDENTITY,
      WALLET.address,
      async () => burnResponse
    )
    await assert.rejects(
      burnDispatcher(managed, [signer]).burnContestedNonce(initial.recordID),
      /does not spend exactly its reserved nonce on nothing/
    )
    const burned = (await managed.get(initial.recordID))!
    const claim = burned.contestedNonceBurnClaim!
    assert.equal(burned.unexpectedSignedArtifacts?.length ?? 0, 0)
    const journaled = await database.client.query(
      `SELECT encode(record_id, 'hex') AS record,
              payload_omitted_for_size AS omitted,
              encode(contested_nonce_burn_invocation_id, 'hex') AS burn
         FROM p2tr_signature_fraud_challenge_late_signed_artifact
        WHERE transaction_hash = decode($1, 'hex')`,
      [burnHash.slice(2)]
    )
    assert.deepEqual(journaled.rows, [
      {
        record: initial.recordID.slice(2),
        omitted: true,
        burn: claim.signerInvocationID.slice(2).toLowerCase(),
      },
    ])

    // That response is the transaction finality shows consumed the reserved
    // nonce. Independent evidence of it resolves the original boundary, and a
    // finalized nonce-consumed verdict naming it settles the record.
    const consumingTransaction = {
      transactionHash: burnHash,
      sender: WALLET.address,
      nonce: reservation.nonce,
      blockNumber: 100,
      blockHash: `0x${"10".repeat(32)}`,
    }
    const finalizedThrough = {
      blockNumber: 108,
      blockHash: `0x${"18".repeat(32)}`,
    }
    const observedHead = {
      blockNumber: 172,
      blockHash: `0x${"12".repeat(32)}`,
    }
    assert.equal(
      await managed.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, {
          outcome: "nonce-consumed",
          nonceConsumption: {
            chainID: CHAIN_ID,
            sender: WALLET.address,
            transactionNonce: reservation.nonce,
            finalizedAccountNonce: reservation.nonce + 1,
            accountNonceReadAtBlock: finalizedThrough.blockNumber,
            consumingTransaction,
            finalizedThrough,
            observedHead,
          },
        })
      ),
      "acknowledged"
    )
    const settled = await burnDispatcher(
      managed,
      [signer],
      attestedResolution({
        status: "terminal-nonce-consumed",
        observedHead,
        finalizedThrough,
        consensusFinalized: true,
        routerChallenge: {
          exists: false,
          challengeKey: initial.intent.bridgeChallengeKey.toPrefixedString(),
          readAtBlock: finalizedThrough.blockNumber,
        },
        sender: WALLET.address,
        transactionNonce: reservation.nonce,
        finalizedAccountNonce: reservation.nonce + 1,
        accountNonceReadAtBlock: finalizedThrough.blockNumber,
        transactionAbsent: true,
        consumingTransaction,
      } as Omit<CanonicalResolution, "canonicalAttestations">),
      20_000
    ).reconcile(initial.recordID)
    assert.equal(settled.lastResolutionStatus, "terminal-nonce-consumed")
    assert.equal(settled.status, "generation-required")

    // The disposition names the consuming transaction and its attestations,
    // and no transaction the record submitted.
    const disposition = await database.client.query(
      `SELECT disposition_kind AS kind,
              encode(transaction_hash, 'hex') AS hash,
              submitted_variant_sequence AS variant,
              encode(submitted_late_artifact_id, 'hex') AS late,
              encode(submitted_signer_invocation_id, 'hex') AS invocation,
              sender_account_nonce_at_finality::text AS "accountNonce",
              (SELECT count(*)
                 FROM p2tr_signature_fraud_challenge_nonce_disposition_attestation
                  attestation
                WHERE attestation.nonce_disposition_id =
                      disposition.nonce_disposition_id)::text AS attestations
         FROM p2tr_signature_fraud_challenge_nonce_disposition disposition
        WHERE record_id = decode($1, 'hex')`,
      [initial.recordID.slice(2)]
    )
    assert.deepEqual(disposition.rows, [
      {
        kind: "finalized-nonce-consumed",
        hash: burnHash.slice(2),
        variant: null,
        late: null,
        invocation: null,
        accountNonce: String(reservation.nonce + 1),
        attestations: "2",
      },
    ])
    assert.equal(signer.calls, 1)
    await database.client.end()
  }
)

postgresTest(
  "quarantines a burn lane first on a record its original challenge's late responses filled",
  async () => {
    for (const storedFull of [false, true]) {
      const name = storedFull ? "stored full" : "filled by the store"
      const database = await createTestDatabase()
      const { initial, boundary } = await orphanedSignerBoundary(database, 286)
      const claimed = await claimContestedNonceBurn(database, boundary)
      const claim = claimed.contestedNonceBurnClaim!
      const reservation = boundary.reservedNonce!
      // Independent evidence resolves the original boundary as nonce-consumed
      // while the claim waits on its burn signer, so the reservation keeps
      // taking the original signer's late responses.
      await begin(database.client)
      assert.equal(
        await database.store.resolveOrphanedSignerBoundary(
          boundaryResolution(boundary, { outcome: "nonce-consumed" })
        ),
        "acknowledged",
        name
      )
      await commit(database.client)
      const managed = createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      )
      // The original signer returns distinct challenges at the reserved
      // nonce: as many large ones as the record copies, then ever smaller
      // ones. Each is journaled, none left the lane, and so the lane holds no
      // quarantine.
      const challengeArtifact = (rawTransaction: string) => ({
        ...invalidBurnArtifact(claimed, rawTransaction),
        capturedAtUnixMs: 10_200,
        reason:
          "Initial signed bytes returned after a concurrent outbox transition",
      })
      const challenges: string[] = []
      let filled = claimed
      for (const [index, calldataBytes] of [
        ...Array<number>(16).fill(3_850),
        2_048,
        1_024,
        512,
        256,
        128,
        64,
        32,
        16,
        8,
        4,
        2,
        1,
        0,
      ].entries()) {
        const challenge = await WALLET.signTransaction({
          type: 2,
          chainId: CHAIN_ID,
          to: ROUTER_ADDRESS,
          data: `0x${"cd".repeat(calldataBytes)}`,
          value: 0,
          nonce: reservation.nonce,
          gasLimit: 200_000 + index,
          maxFeePerGas: 100,
          maxPriorityFeePerGas: 10,
        })
        challenges.push(challenge)
        filled = await managed.captureEscapedSignedArtifact(
          initial.recordID,
          initial.canonicalProvenance.provenanceFingerprint,
          challengeArtifact(challenge)
        )
      }
      const copied = filled.unexpectedSignedArtifacts?.length ?? 0
      assert.ok(copied > 0 && copied < challenges.length, name)
      assert.equal(filled.signerQuarantines, undefined, name)
      assert.equal(
        await managed.isSignerQuarantined(CHAIN_ID, reservation.signerIdentity),
        false,
        name
      )
      const journaledChallenges = async () =>
        (
          await database.client.query<{ count: string }>(
            `SELECT count(*)::text AS count
               FROM p2tr_signature_fraud_challenge_late_signed_artifact
              WHERE record_id = decode($1, 'hex')
                AND contested_nonce_burn_invocation_id IS NULL`,
            [initial.recordID.slice(2)]
          )
        ).rows[0].count
      assert.equal(await journaledChallenges(), String(challenges.length), name)

      if (storedFull) {
        // A record stored without that reserve, or one that evidence it must
        // hold filled, has no room left even for a quarantine. Copies of its
        // own journaled challenges stand in for that evidence here.
        const copiedHashes = new Set(
          filled.unexpectedSignedArtifacts!.map((artifact) =>
            artifact.preparedTransaction.transactionHash
              .toPrefixedString()
              .toLowerCase()
          )
        )
        let full: P2TRSignatureFraudChallengeOutboxRecord = {
          ...filled,
          version: filled.version + 1,
        }
        for (const challenge of challenges) {
          if (copiedHashes.has(utils.keccak256(challenge).toLowerCase())) {
            continue
          }
          const candidate = {
            ...full,
            unexpectedSignedArtifacts: [
              ...full.unexpectedSignedArtifacts!,
              challengeArtifact(challenge),
            ],
          }
          if (durableRecordBytes(candidate) <= MAX_DURABLE_RECORD_BYTES) {
            full = candidate
          }
        }
        await database.client.query(
          `UPDATE p2tr_signature_fraud_challenge_outbox
              SET version = $2, record_state = $3::jsonb
            WHERE record_id = decode($1, 'hex')`,
          [initial.recordID.slice(2), full.version, durableRecordState(full)]
        )
        filled = (await managed.get(initial.recordID))!
        assert.equal(filled.version, full.version, name)
        assert.ok(
          MAX_DURABLE_RECORD_BYTES - durableRecordBytes(filled) < 1_024,
          name
        )
      }

      // The burn signer then returns a burn that pays the router, with a
      // reason of the full length. Its bytes, its receipt and its lane's
      // first quarantine commit together.
      const burnResponse = await WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: ROUTER_ADDRESS,
        data: "0x",
        value: 1,
        nonce: reservation.nonce,
        gasLimit: 21_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
      const reason =
        "Contested nonce burn signer returned an invalid burn: ".padEnd(
          1_024,
          "x"
        )
      const [quarantine] = appendSignerQuarantine(
        undefined,
        reservation,
        10_300,
        reason,
        "malformed-signed-envelope"
      )
      const captured = await managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        {
          ...invalidBurnArtifact(
            claimed,
            burnResponse,
            claim.signerInvocationID
          ),
          capturedAtUnixMs: 10_300,
          reason,
        },
        quarantine
      )
      if (storedFull) {
        // The full record stays as it is, while the lane's quarantine row
        // holds the quarantine.
        assert.deepEqual(captured, filled, name)
      } else {
        // The reserve the copies left free holds the quarantine.
        assert.equal(captured.version, filled.version + 1, name)
        assert.deepEqual(captured.signerQuarantines, [quarantine], name)
        assert.deepEqual(
          captured.unexpectedSignedArtifacts,
          filled.unexpectedSignedArtifacts,
          name
        )
      }
      assert.ok(durableRecordBytes(captured) <= MAX_DURABLE_RECORD_BYTES, name)
      assert.deepEqual(captured.contestedNonceBurnClaim, claim, name)
      // The resolved original boundary stays as it was.
      assert.equal(captured.activeSignerInvocationStartedAtUnixMs, undefined)
      assert.equal(captured.signerInvocationID, filled.signerInvocationID)
      const laneQuarantines = await database.client.query<{
        record: string
        reason: string
      }>(
        `SELECT encode(record_id, 'hex') AS record,
                quarantine_reason AS reason
           FROM p2tr_signature_fraud_challenge_signer_quarantine
          WHERE chain_id = $1 AND signer_lane_id = $2`,
        [CHAIN_ID, LANE_ID]
      )
      assert.deepEqual(
        laneQuarantines.rows,
        [
          {
            record: initial.recordID.slice(2),
            reason: "malformed-signed-envelope",
          },
        ],
        name
      )
      assert.deepEqual(
        await signerResponses(database.client, burnResponse),
        [
          {
            invocation: claim.signerInvocationID.slice(2),
            record: initial.recordID.slice(2),
            burn: true,
            lane: LANE_ID,
            reason: "malformed-signed-envelope",
          },
        ],
        name
      )
      const burnJournal = await database.client.query<{
        raw: string
        burn: string
      }>(
        `SELECT encode(raw_transaction, 'hex') AS raw,
                encode(contested_nonce_burn_invocation_id, 'hex') AS burn
           FROM p2tr_signature_fraud_challenge_late_signed_artifact
          WHERE transaction_hash = decode($1, 'hex')`,
        [utils.keccak256(burnResponse).slice(2)]
      )
      assert.deepEqual(
        burnJournal.rows,
        [
          {
            raw: burnResponse.slice(2).toLowerCase(),
            burn: claim.signerInvocationID.slice(2),
          },
        ],
        name
      )
      assert.equal(await journaledChallenges(), String(challenges.length), name)
      const quarantineAlerts = await database.client.query<{ count: string }>(
        `SELECT count(*)::text AS count
           FROM p2tr_signature_fraud_challenge_critical_alert
          WHERE code = 'signed-state-quarantined'`
      )
      assert.equal(quarantineAlerts.rows[0].count, "1", name)
      // The lane is quarantined for every later signer call.
      assert.equal(
        await managed.isSignerQuarantined(CHAIN_ID, reservation.signerIdentity),
        true,
        name
      )
      await database.client.end()
    }
  }
)

postgresTest(
  "quarantines a burn lane for unparseable bytes on a record its original challenge's late responses filled",
  async () => {
    for (const storedFull of [false, true]) {
      const name = storedFull ? "stored full" : "filled by the store"
      const database = await createTestDatabase()
      const { initial, boundary } = await orphanedSignerBoundary(database, 296)
      const reservation = boundary.reservedNonce!
      const managed = createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      )
      const challengeReason =
        "Initial signed bytes returned after a concurrent outbox transition"
      const challengeArtifact = (
        rawTransaction: string,
        reason = challengeReason
      ): P2TRSignatureFraudUnexpectedSignedArtifact => ({
        ...invalidBurnArtifact(boundary, rawTransaction),
        capturedAtUnixMs: 10_200,
        reason,
      })
      const signedChallenges: string[] = []
      const challenge = async (calldataBytes: number) => {
        const rawTransaction = await WALLET.signTransaction({
          type: 2,
          chainId: CHAIN_ID,
          to: ROUTER_ADDRESS,
          data: `0x${"cd".repeat(calldataBytes)}`,
          value: 0,
          nonce: reservation.nonce,
          gasLimit: 200_000 + signedChallenges.length,
          maxFeePerGas: 100,
          maxPriorityFeePerGas: 10,
        })
        signedChallenges.push(rawTransaction)
        return rawTransaction
      }
      const captureChallenge = (
        artifact: P2TRSignatureFraudUnexpectedSignedArtifact
      ) =>
        managed.captureEscapedSignedArtifact(
          initial.recordID,
          initial.canonicalProvenance.provenanceFingerprint,
          artifact
        )
      const withCopy = (
        record: P2TRSignatureFraudChallengeOutboxRecord,
        artifact: P2TRSignatureFraudUnexpectedSignedArtifact
      ): P2TRSignatureFraudChallengeOutboxRecord => ({
        ...record,
        unexpectedSignedArtifacts: [
          ...(record.unexpectedSignedArtifacts ?? []),
          artifact,
        ],
      })

      // Once the burn's claim is durable and its signer is answering,
      // independent evidence resolves the original boundary as nonce-consumed,
      // so the reservation keeps taking the original signer's late challenges.
      // Each is journaled, and the record copies them only as far as its
      // evidence reserve allows.
      let claim: P2TRSignatureFraudChallengeOutboxRecord["contestedNonceBurnClaim"]
      let filled: P2TRSignatureFraudChallengeOutboxRecord | undefined
      const fill = async () => {
        claim = (await managed.get(initial.recordID))!.contestedNonceBurnClaim
        assert.ok(claim, name)
        assert.equal(
          await managed.resolveOrphanedSignerBoundary(
            boundaryResolution(boundary, { outcome: "nonce-consumed" })
          ),
          "acknowledged",
          name
        )
        for (const calldataBytes of [
          ...Array<number>(16).fill(3_850),
          2_048,
          1_024,
          512,
          256,
          128,
          64,
          32,
          16,
          8,
          4,
          2,
          1,
          0,
        ]) {
          filled = await captureChallenge(
            challengeArtifact(await challenge(calldataBytes))
          )
        }
        assert.equal(filled!.signerQuarantines, undefined, name)
        if (!storedFull) return

        // A record stored without that reserve, or one that evidence it must
        // hold filled, has no room left even for the lane's quarantine.
        // Copies of further journaled challenges stand in for that evidence
        // here, the last one's reason sized so that they leave the record at
        // exactly its bound.
        let planned = filled!
        const extra: P2TRSignatureFraudUnexpectedSignedArtifact[] = []
        for (;;) {
          const room = MAX_DURABLE_RECORD_BYTES - durableRecordBytes(planned)
          const calldataBytes = Math.min(3_900, Math.floor((room - 1_536) / 4))
          assert.ok(calldataBytes >= 0, `${name}: ${room}`)
          const artifact = challengeArtifact(await challenge(calldataBytes))
          const left =
            MAX_DURABLE_RECORD_BYTES -
            durableRecordBytes(withCopy(planned, artifact))
          if (left >= 0 && left <= 1_024 - challengeReason.length) {
            const last = {
              ...artifact,
              reason: challengeReason.padEnd(
                challengeReason.length + left,
                "t"
              ),
            }
            extra.push(last)
            planned = withCopy(planned, last)
            break
          }
          extra.push(artifact)
          planned = withCopy(planned, artifact)
        }
        const copied = filled!.unexpectedSignedArtifacts!.length
        for (const artifact of extra) {
          filled = await captureChallenge(artifact)
        }
        assert.equal(filled!.unexpectedSignedArtifacts!.length, copied, name)
        const full: P2TRSignatureFraudChallengeOutboxRecord = {
          ...filled!,
          version: filled!.version + 1,
          unexpectedSignedArtifacts: [
            ...filled!.unexpectedSignedArtifacts!,
            ...extra,
          ],
        }
        await database.client.query(
          `UPDATE p2tr_signature_fraud_challenge_outbox
              SET version = $2, record_state = $3::jsonb
            WHERE record_id = decode($1, 'hex')`,
          [initial.recordID.slice(2), full.version, durableRecordState(full)]
        )
        filled = (await managed.get(initial.recordID))!
        assert.equal(filled.version, full.version, name)
        assert.equal(durableRecordBytes(filled), MAX_DURABLE_RECORD_BYTES, name)
      }

      // The burn signer then returns bytes that do not decode as a
      // transaction.
      const signer = {
        laneID: LANE_ID,
        signerIdentity: SIGNER_IDENTITY,
        transactionSender: WALLET.address,
        calls: 0,
        async prepareSignatureFraudNonceBurnTransaction(
          _reservation: unknown,
          envelope: P2TRSignatureFraudNonceBurnEnvelope,
          invocation: P2TRSignatureFraudSignerInvocationRequest
        ) {
          signer.calls += 1
          await fill()
          const signed = utils.parseTransaction(
            await WALLET.signTransaction({
              type: 2,
              chainId: envelope.chainID,
              to: envelope.sender,
              data: "0x",
              value: 0,
              nonce: envelope.nonce,
              gasLimit: 21_000,
              maxFeePerGas: envelope.maxFeePerGas,
              maxPriorityFeePerGas: envelope.maxPriorityFeePerGas,
            })
          )
          return {
            rawTransaction: "0xdeadbeef",
            transactionHash: Hex.from(signed.hash!),
            sender: WALLET.address,
            nonce: signed.nonce,
            gasLimit: signed.gasLimit.toString(),
            maxFeePerGas: signed.maxFeePerGas!.toString(),
            maxPriorityFeePerGas: signed.maxPriorityFeePerGas!.toString(),
            invocation,
          }
        },
      }
      const outbox = burnDispatcher(managed, [signer])

      // The caller sees the validation error, and the lane's first quarantine
      // commits with the claim retained.
      let failure: unknown
      await outbox.burnContestedNonce(initial.recordID).catch((error) => {
        failure = error
      })
      assert.ok(failure instanceof Error, name)
      assert.match(
        failure.message,
        /must be a signed raw Ethereum transaction/,
        name
      )
      const [quarantine] = appendSignerQuarantine(
        undefined,
        reservation,
        10_100,
        `Contested nonce burn signer returned an invalid burn: ${failure.message}`,
        "malformed-signed-envelope"
      )
      const durable = (await managed.get(initial.recordID))!
      if (storedFull) {
        // The full record stays as it is, while the lane's quarantine row
        // holds the quarantine.
        assert.deepEqual(durable, filled, name)
      } else {
        // The reserve the copies left free holds the quarantine and the
        // error.
        assert.equal(durable.version, filled!.version + 1, name)
        assert.deepEqual(durable.signerQuarantines, [quarantine], name)
        assert.equal(durable.lastError, quarantine.reason, name)
        assert.deepEqual(
          durable.unexpectedSignedArtifacts,
          filled!.unexpectedSignedArtifacts,
          name
        )
      }
      assert.deepEqual(durable.contestedNonceBurnClaim, claim, name)
      // Recording the same response again, as a capture whose commit outcome
      // was unknown is repeated, changes nothing.
      assert.deepEqual(
        await managed.quarantineUnparseableContestedNonceBurn(
          initial.recordID,
          initial.canonicalProvenance.provenanceFingerprint,
          claim!.signerInvocationID,
          quarantine
        ),
        durable,
        name
      )
      assert.deepEqual(await managed.get(initial.recordID), durable, name)
      const laneQuarantines = await database.client.query(
        `SELECT encode(record_id, 'hex') AS record,
                quarantine_reason AS reason
           FROM p2tr_signature_fraud_challenge_signer_quarantine
          WHERE chain_id = $1 AND signer_lane_id = $2`,
        [CHAIN_ID, LANE_ID]
      )
      assert.deepEqual(
        laneQuarantines.rows,
        [
          {
            record: initial.recordID.slice(2),
            reason: "malformed-signed-envelope",
          },
        ],
        name
      )
      const quarantineAlerts = await database.client.query<{ count: string }>(
        `SELECT count(*)::text AS count
           FROM p2tr_signature_fraud_challenge_critical_alert
          WHERE code = 'signed-state-quarantined'`
      )
      assert.equal(quarantineAlerts.rows[0].count, "1", name)

      // A retry is refused before the signer is asked again.
      await assert.rejects(
        outbox.burnContestedNonce(initial.recordID),
        /Contested nonce burn signer lane is quarantined/,
        name
      )
      assert.equal(signer.calls, 1, name)

      // An ordinary canonical rollback then invalidates the record's
      // provenance. A full record sheds copies of challenge responses whose
      // exact bytes the journal holds, so the rollback commits within the
      // record's bound behind one open incident, while the lane stays
      // quarantined, the claim stays in place, and the journal still holds
      // every signed response.
      await begin(database.client)
      await database.store.invalidateCanonicalProvenance(
        invalidationEvidence(initial)
      )
      await commit(database.client)
      const invalidated = (await managed.get(initial.recordID))!
      assert.equal(invalidated.version, durable.version + 1, name)
      assert.ok(
        durableRecordBytes(invalidated) <= MAX_DURABLE_RECORD_BYTES,
        name
      )
      assert.equal(
        invalidated.unexpectedSignedArtifacts!.length <
          durable.unexpectedSignedArtifacts!.length,
        storedFull,
        name
      )
      assert.deepEqual(
        invalidated.unexpectedSignedArtifacts,
        durable.unexpectedSignedArtifacts!.slice(
          0,
          invalidated.unexpectedSignedArtifacts!.length
        ),
        name
      )
      assert.deepEqual(invalidated.contestedNonceBurnClaim, claim, name)
      assert.deepEqual(
        await invalidatedBurnRecord(database, initial.recordID),
        {
          status: "provenance-invalidated-awaiting-reconciliation",
          burnInvocationID: claim!.signerInvocationID,
          incidents: [
            { kind: "signer-boundary-active", blocking: true, open: true },
          ],
        },
        name
      )
      assert.equal(
        await managed.isSignerQuarantined(CHAIN_ID, SIGNER_IDENTITY),
        true,
        name
      )
      const journal = await database.client.query<{ raw: string }>(
        `SELECT '0x' || encode(raw_transaction, 'hex') AS raw
           FROM p2tr_signature_fraud_challenge_late_signed_artifact
          WHERE record_id = decode($1, 'hex')
            AND NOT payload_omitted_for_size`,
        [initial.recordID.slice(2)]
      )
      assert.deepEqual(
        journal.rows.map(({ raw }) => raw).sort(),
        [...signedChallenges].sort(),
        name
      )
      await database.client.end()
    }
  }
)

postgresTest(
  "refuses a never-invoked tombstone once a burn signer answered at any size",
  async () => {
    for (const [name, seed, data] of [
      ["small", 232, "0xdeadbeef"],
      ["oversized", 233, `0x${"ab".repeat(5_000)}`],
    ] as const) {
      const database = await createTestDatabase()
      const { initial, boundary } = await orphanedSignerBoundary(database, seed)
      const claimed = await claimContestedNonceBurn(database, boundary)
      const claim = claimed.contestedNonceBurnClaim!
      const reservation = boundary.reservedNonce!
      // The burn signer answers with calldata, so the bytes are not a burn.
      const rawTransaction = await WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: WALLET.address,
        data,
        value: 0,
        nonce: reservation.nonce,
        gasLimit: 200_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
      await createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      ).captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        invalidBurnArtifact(claimed, rawTransaction, claim.signerInvocationID),
        appendSignerQuarantine(
          undefined,
          reservation,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          "malformed-signed-envelope"
        )[0]
      )
      const barrier = await barrierSignerInvocationCount(database)

      // Whether the record kept the bytes or only their bounded metadata, a
      // signer answered for this reservation.
      await begin(database.client)
      await assert.rejects(
        database.store.resolveOrphanedSignerBoundary(
          boundaryResolution(boundary)
        ),
        /requires a boundary with no signer escape evidence/i,
        name
      )
      await database.client.query("ROLLBACK")
      const retained = (await database.store.get(initial.recordID))!
      assert.deepEqual(retained.contestedNonceBurnClaim, claim, name)
      assert.equal(
        retained.activeSignerInvocationStartedAtUnixMs,
        boundary.activeSignerInvocationStartedAtUnixMs,
        name
      )
      assert.equal(await barrierSignerInvocationCount(database), barrier, name)
      await database.client.end()
    }
  }
)

postgresTest(
  "holds only the original challenge's own evidence to its signed resolution",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 226)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const challengeTransaction = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: initial.intent.routerAddress,
      data: initial.intent.calldata,
      value: initial.intent.value,
      nonce: 7,
      gasLimit: 100_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, {
          outcome: "signed",
          signedTransactionHash: utils.keccak256(challengeTransaction),
        })
      ),
      "acknowledged"
    )
    await commit(database.client)

    // The burn signer answers with a self-transfer two nonces ahead.
    const reservation = boundary.reservedNonce!
    const burnResponse = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: WALLET.address,
      data: "0x",
      value: 0,
      nonce: reservation.nonce + 2,
      gasLimit: 21_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    const capture = (burnInvocationID?: string) =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        invalidBurnArtifact(claimed, burnResponse, burnInvocationID),
        appendSignerQuarantine(
          undefined,
          reservation,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          "wrong-nonce"
        )[0]
      )

    // As the original challenge's evidence, other bytes contradict its
    // authenticated signed resolution...
    await assert.rejects(
      capture(),
      /does not match the authenticated orphan resolution/
    )
    // ...but as the burn's own response they are journaled under its claim.
    const captured = await capture(claim.signerInvocationID)
    assert.deepEqual(captured.contestedNonceBurnClaim, claim)
    assert.equal(
      captured.activeSignerInvocationStartedAtUnixMs,
      boundary.activeSignerInvocationStartedAtUnixMs
    )
    assert.deepEqual(
      captured.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["wrong-nonce"]
    )
    const escaped = await database.client.query<{
      hash: string
      burn: string
    }>(
      `SELECT encode(transaction_hash, 'hex') AS hash,
              encode(contested_nonce_burn_invocation_id, 'hex') AS burn
         FROM p2tr_signature_fraud_challenge_escaped_envelope`
    )
    assert.deepEqual(escaped.rows, [
      {
        hash: utils.keccak256(burnResponse).slice(2),
        burn: claim.signerInvocationID.slice(2),
      },
    ])
    await database.client.end()
  }
)

postgresTest(
  "journals every in-flight burn response under its lane's single quarantine",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 227)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    const response = (to: string, nonce: number) =>
      WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to,
        data: "0x",
        value: 0,
        nonce,
        gasLimit: 21_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })

    // Two burn calls for the same claim were in flight. The first response
    // pays the router at the reserved nonce and quarantines the lane for it.
    const malformed = await response(ROUTER_ADDRESS, reservation.nonce)
    const first = await managed.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(claimed, malformed, claim.signerInvocationID),
      appendSignerQuarantine(
        undefined,
        reservation,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "malformed-signed-envelope"
      )[0]
    )
    const [laneQuarantine] = first.signerQuarantines!

    // The second spends a later nonce. As the challenge's own evidence it would
    // need a wrong-nonce quarantine the lane can no longer gain...
    const wrongNonce = await response(WALLET.address, reservation.nonce + 2)
    await assert.rejects(
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        invalidBurnArtifact(claimed, wrongNonce),
        laneQuarantine
      ),
      /Escaped wrong-lane envelope lacks signer quarantine evidence/
    )
    // ...and the refusal leaves the challenge's boundary open...
    assert.equal(
      (await database.store.get(initial.recordID))!
        .activeSignerInvocationStartedAtUnixMs,
      boundary.activeSignerInvocationStartedAtUnixMs
    )
    // ...but as a burn response it is journaled under the lane's quarantine,
    // even though its own caller derived a wrong-nonce one, and its actual
    // nonce is guarded all the same.
    const second = await managed.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(claimed, wrongNonce, claim.signerInvocationID),
      appendSignerQuarantine(
        undefined,
        reservation,
        10_200,
        "Contested nonce burn signer returned an invalid burn",
        "wrong-nonce"
      )[0]
    )

    assert.deepEqual(second.contestedNonceBurnClaim, claim)
    assert.equal(
      second.activeSignerInvocationStartedAtUnixMs,
      boundary.activeSignerInvocationStartedAtUnixMs
    )
    assert.deepEqual(
      second.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["malformed-signed-envelope"]
    )
    assert.deepEqual(second.signerQuarantines, [laneQuarantine])
    assert.deepEqual(
      second.unexpectedSignedArtifacts?.map((artifact) =>
        artifact.preparedTransaction.transactionHash
          .toPrefixedString()
          .toLowerCase()
      ),
      [utils.keccak256(malformed), utils.keccak256(wrongNonce)]
    )
    const durable = await database.client.query<{
      escaped: string
      reason: string
      guarded: boolean
    }>(
      `SELECT encode(envelope.transaction_hash, 'hex') AS escaped,
              quarantine.quarantine_reason AS reason,
              EXISTS (
                  SELECT 1
                    FROM p2tr_signature_fraud_challenge_nonce_guard guard
                   WHERE guard.nonce_guard_id = envelope.actual_nonce_guard_id
                     AND guard.transaction_nonce = $1
              ) AS guarded
         FROM p2tr_signature_fraud_challenge_escaped_envelope envelope
         JOIN p2tr_signature_fraud_challenge_signer_quarantine quarantine
           ON quarantine.record_id = envelope.record_id
          AND quarantine.signer_quarantine_id = envelope.signer_quarantine_id`,
      [reservation.nonce + 2]
    )
    assert.deepEqual(durable.rows, [
      {
        escaped: utils.keccak256(wrongNonce).slice(2),
        reason: "malformed-signed-envelope",
        guarded: true,
      },
    ])
    await database.client.end()
  }
)

postgresTest(
  "journals a burn response under the signed burn that answered the same claim",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 229)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    const response = (to: string, nonce: number) =>
      WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to,
        data: "0x",
        value: 0,
        nonce,
        gasLimit: 21_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })

    // Several burn calls for the same claim were in flight. A valid response
    // completed first and replaced the claim with its signed burn.
    const validBurn = await response(WALLET.address, reservation.nonce)
    const parsed = utils.parseTransaction(validBurn)
    const burned: P2TRSignatureFraudChallengeOutboxRecord = {
      ...claimed,
      version: claimed.version + 1,
      updatedAtUnixMs: 10_050,
      contestedNonceBurnClaim: undefined,
      contestedNonceBurn: {
        transactionHash: parsed.hash!,
        rawTransaction: validBurn,
        nonce: parsed.nonce,
        sender: WALLET.address,
        maxFeePerGas: parsed.maxFeePerGas!.toString(),
        maxPriorityFeePerGas: parsed.maxPriorityFeePerGas!.toString(),
        signerInvocationID: claim.signerInvocationID,
        signedAtUnixMs: 10_050,
      },
    }
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        claimed.recordID,
        claimed.version,
        burned
      ),
      true
    )
    await commit(database.client)

    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    const capture = (
      rawTransaction: string,
      burnInvocationID: string,
      reasonCode: "wrong-nonce" | "malformed-signed-envelope"
    ) =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        invalidBurnArtifact(claimed, rawTransaction, burnInvocationID),
        appendSignerQuarantine(
          undefined,
          reservation,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          reasonCode
        )[0]
      )

    // Another call's response spends a later nonce, and a third pays the
    // router at the reserved nonce itself.
    const wrongNonce = await response(WALLET.address, reservation.nonce + 2)
    const misdirected = await response(ROUTER_ADDRESS, reservation.nonce)
    // A signed burn anchors only bytes that answer its own invocation.
    await assert.rejects(
      capture(wrongNonce, `0x${"e3".repeat(32)}`, "wrong-nonce"),
      /Contested nonce burn artifact lacks its exact retained burn claim or signed burn/
    )
    await capture(wrongNonce, claim.signerInvocationID, "wrong-nonce")
    const captured = await capture(
      misdirected,
      claim.signerInvocationID,
      "malformed-signed-envelope"
    )

    // The signed burn stays the one burn the record may send, beside the
    // separate artifacts, the later nonce's guard and the lane quarantine.
    assert.equal(
      captured.contestedNonceBurn?.transactionHash.toLowerCase(),
      parsed.hash!.toLowerCase()
    )
    assert.equal(captured.contestedNonceBurnClaim, undefined)
    assert.deepEqual(
      captured.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["wrong-nonce"]
    )
    assert.deepEqual(
      captured.unexpectedSignedArtifacts?.map((artifact) =>
        artifact.preparedTransaction.transactionHash
          .toPrefixedString()
          .toLowerCase()
      ),
      [utils.keccak256(wrongNonce), utils.keccak256(misdirected)]
    )
    const late = await database.client.query<{ hash: string; burn: string }>(
      `SELECT encode(transaction_hash, 'hex') AS hash,
              encode(contested_nonce_burn_invocation_id, 'hex') AS burn
         FROM p2tr_signature_fraud_challenge_late_signed_artifact`
    )
    assert.deepEqual(late.rows, [
      {
        hash: utils.keccak256(misdirected).slice(2),
        burn: claim.signerInvocationID.slice(2),
      },
    ])
    const durable = await database.client.query<{
      escaped: string
      burn: string
      reason: string
      actualNonce: string
    }>(
      `SELECT encode(envelope.transaction_hash, 'hex') AS escaped,
              encode(envelope.contested_nonce_burn_invocation_id, 'hex')
                AS burn,
              quarantine.quarantine_reason AS reason,
              guard.transaction_nonce::text AS "actualNonce"
         FROM p2tr_signature_fraud_challenge_escaped_envelope envelope
         JOIN p2tr_signature_fraud_challenge_signer_quarantine quarantine
           ON quarantine.signer_quarantine_id = envelope.signer_quarantine_id
         JOIN p2tr_signature_fraud_challenge_nonce_guard guard
           ON guard.record_id = envelope.actual_guard_record_id
          AND guard.nonce_guard_id = envelope.actual_nonce_guard_id`
    )
    assert.deepEqual(durable.rows, [
      {
        escaped: utils.keccak256(wrongNonce).slice(2),
        burn: claim.signerInvocationID.slice(2),
        reason: "wrong-nonce",
        actualNonce: String(reservation.nonce + 2),
      },
    ])
    await database.client.end()
  }
)

postgresTest(
  "journals a burn response under its lane quarantine another record recorded",
  async () => {
    // While the burn signer is in flight, another record quarantines its
    // lane: either before the signer's response is captured, or once the
    // capture transaction, at the isolation level production uses, took its
    // snapshot, and before it locks and reads the lane.
    for (const overlapping of [false, true]) {
      const name = overlapping ? "overlapping" : "sequential"
      const twoLaneFeePolicy = feePolicy(MANIFEST_HASH, true)
      const database = await createTestDatabase(
        1_024,
        CHAIN_ID,
        signerConfiguration(MANIFEST_HASH, twoLaneFeePolicy.policyHash)
      )
      await begin(database.client)
      await database.store.installSignerLaneConfiguration(
        secondarySignerConfiguration({
          policyHash: twoLaneFeePolicy.policyHash,
        })
      )
      await commit(database.client)

      // This record's orphaned boundary on lane B has a burn claim.
      const initial: P2TRSignatureFraudChallengeOutboxRecord = {
        ...outboxRecord(230),
        feePolicyManifest: twoLaneFeePolicy,
      }
      await insertRecord(database, initial)
      const selected: P2TRSignatureFraudChallengeOutboxRecord = {
        ...selectedRecord(initial),
        preparationSender: SECONDARY_WALLET.address,
        selectedLaneID: "lane-b",
        selectedSignerIdentity: "signer-b",
      }
      const baseReserved = reservedRecord(selected)
      const reserved: P2TRSignatureFraudChallengeOutboxRecord = {
        ...baseReserved,
        reservedNonce: {
          ...baseReserved.reservedNonce!,
          reservationID: Hex.from(`0x${"d3".repeat(32)}`),
          laneID: "lane-b",
          signerIdentity: "signer-b",
          sender: SECONDARY_WALLET.address,
        },
      }
      const boundary = activeInitialSignerBoundary(reserved)
      let current = initial
      await begin(database.client)
      for (const next of [selected, reserved, boundary]) {
        assert.equal(
          await database.store.compareAndSwap(
            current.recordID,
            current.version,
            next
          ),
          true,
          name
        )
        current = next
      }
      await commit(database.client)
      const reservation = boundary.reservedNonce!

      // In the first order, another record's signer leaks a chainless
      // envelope from lane B's sender, which quarantines lane B on this chain
      // under that other record.
      const other: P2TRSignatureFraudChallengeOutboxRecord = {
        ...outboxRecord(231),
        feePolicyManifest: twoLaneFeePolicy,
      }
      await insertRecord(database, other)
      let otherCurrent = await advanceToReservation(database, other)
      for (const transition of await replacementSignerBoundary(otherCurrent)) {
        await begin(database.client)
        assert.equal(
          await database.store.compareAndSwap(
            otherCurrent.recordID,
            otherCurrent.version,
            transition
          ),
          true,
          name
        )
        await commit(database.client)
        otherCurrent = transition
      }
      const leaked = await escapedCaptureArtifact(otherCurrent, {
        capturedAtUnixMs: 2_100,
        transactionType: 0,
        chainID: null,
        signer: SECONDARY_WALLET,
        quarantine: wrongLaneQuarantine("wrong-chain"),
      })
      const quarantineLane = (client: PostgreSQLClient) =>
        createManagedStore(client, eligibilitySnapshotFor(other), undefined, {
          serializable: overlapping,
        }).captureEscapedSignedArtifact(
          other.recordID,
          other.canonicalProvenance.provenanceFingerprint,
          leaked,
          wrongLaneQuarantine("wrong-chain")
        )
      const laneQuarantines = () =>
        database.client.query<{ id: string; record: string; reason: string }>(
          `SELECT encode(signer_quarantine_id, 'hex') AS id,
                  encode(record_id, 'hex') AS record,
                  quarantine_reason AS reason
             FROM p2tr_signature_fraud_challenge_signer_quarantine
            WHERE chain_id = $1
              AND signer_lane_id = 'lane-b'`,
          [CHAIN_ID]
        )

      // The burn signer's response then spends a later nonce of lane B.
      const wrongNonce = await SECONDARY_WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: SECONDARY_WALLET.address,
        data: "0x",
        value: 0,
        nonce: reservation.nonce + 2,
        gasLimit: 21_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
      let claim: P2TRSignatureFraudChallengeOutboxRecord["contestedNonceBurnClaim"]
      let captured: P2TRSignatureFraudChallengeOutboxRecord
      if (overlapping) {
        // Here the other record quarantines lane B at its reservation step,
        // in a transaction that reads none of the lane's quarantines.
        const competitor = await openSchemaClient(database.schema)
        const overlap = commitBeforeNextLaneLock(
          database.client,
          "lane-b",
          async () => {
            await beginSerializable(competitor)
            await competitor.query(
              `INSERT INTO p2tr_signature_fraud_challenge_signer_quarantine (
                  signer_quarantine_id, record_id, nonce_reservation_id,
                  chain_id, signer_lane_id, signer_identity, expected_sender,
                  expected_nonce, quarantine_reason, details_digest,
                  quarantined_at_unix_ms
               ) VALUES (
                  $1, $2, NULL, $3, 'lane-b', 'signer-b', $4, NULL,
                  'reservation-binding-mismatch', $5, 10050
               )`,
              [
                hexBuffer(`0x${"c9".repeat(32)}`),
                hexBuffer(other.recordID),
                CHAIN_ID,
                hexBuffer(SECONDARY_WALLET.address),
                hexBuffer(`0x${"ca".repeat(32)}`),
              ]
            )
            await commit(competitor)
          }
        )
        const signer = burnSigner(
          "lane-b",
          "signer-b",
          SECONDARY_WALLET.address,
          async () => {
            claim = (await database.store.get(initial.recordID))!
              .contestedNonceBurnClaim
            overlap.arm()
            return wrongNonce
          }
        )
        // The caller sees the validation error once the bytes the signer
        // already returned are journaled under the quarantine the other
        // record committed.
        await assert.rejects(
          burnDispatcher(
            createManagedStore(
              overlap.client,
              eligibilitySnapshotFor(initial),
              undefined,
              { serializable: true }
            ),
            [signer]
          ).burnContestedNonce(initial.recordID),
          /does not spend exactly its reserved nonce on nothing/,
          name
        )
        // The capture's snapshot predated that quarantine, and the signer was
        // asked once.
        assert.equal(overlap.snapshotQuarantines(), 0, name)
        assert.equal(signer.calls, 1, name)
        captured = (await database.store.get(initial.recordID))!
        await competitor.end()
      } else {
        const claimed = await claimContestedNonceBurn(database, boundary)
        claim = claimed.contestedNonceBurnClaim
        await quarantineLane(database.client)
        const [laneQuarantine] = (await laneQuarantines()).rows
        assert.deepEqual(
          { record: laneQuarantine.record, reason: laneQuarantine.reason },
          { record: other.recordID.slice(2), reason: "chainless-envelope" },
          name
        )
        captured = await createManagedStore(
          database.client,
          eligibilitySnapshotFor(initial)
        ).captureEscapedSignedArtifact(
          initial.recordID,
          initial.canonicalProvenance.provenanceFingerprint,
          invalidBurnArtifact(claimed, wrongNonce, claim!.signerInvocationID),
          appendSignerQuarantine(
            undefined,
            reservation,
            10_100,
            "Contested nonce burn signer returned an invalid burn",
            "wrong-nonce"
          )[0]
        )
        assert.deepEqual((await laneQuarantines()).rows, [laneQuarantine], name)
      }

      // The bytes are journaled under the lane's one quarantine, which stays
      // the other record's, and their actual nonce is guarded.
      assert.ok(claim, name)
      assert.deepEqual(captured.contestedNonceBurnClaim, claim, name)
      assert.equal(captured.signerQuarantines?.length ?? 0, 0, name)
      assert.deepEqual(
        captured.unexpectedSignedArtifacts?.map((artifact) =>
          artifact.preparedTransaction.transactionHash
            .toPrefixedString()
            .toLowerCase()
        ),
        [utils.keccak256(wrongNonce)],
        name
      )
      const laneReason = overlapping
        ? "reservation-binding-mismatch"
        : "chainless-envelope"
      const lane = (await laneQuarantines()).rows
      assert.deepEqual(
        lane.map(({ record, reason }) => ({ record, reason })),
        [{ record: other.recordID.slice(2), reason: laneReason }],
        name
      )
      const [laneQuarantine] = lane
      assert.equal(
        await database.store.isSignerQuarantined(CHAIN_ID, "signer-b"),
        true,
        name
      )
      const escaped = await database.client.query<{
        hash: string
        burn: string
        quarantine: string
        actualNonce: string
      }>(
        `SELECT encode(envelope.transaction_hash, 'hex') AS hash,
                encode(envelope.contested_nonce_burn_invocation_id, 'hex')
                  AS burn,
                encode(envelope.signer_quarantine_id, 'hex') AS quarantine,
                guard.transaction_nonce::text AS "actualNonce"
           FROM p2tr_signature_fraud_challenge_escaped_envelope envelope
           JOIN p2tr_signature_fraud_challenge_nonce_guard guard
             ON guard.record_id = envelope.actual_guard_record_id
            AND guard.nonce_guard_id = envelope.actual_nonce_guard_id
          WHERE envelope.record_id = decode($1, 'hex')`,
        [initial.recordID.slice(2)]
      )
      assert.deepEqual(
        escaped.rows,
        [
          {
            hash: utils.keccak256(wrongNonce).slice(2),
            burn: claim!.signerInvocationID.slice(2),
            quarantine: laneQuarantine.id,
            actualNonce: String(reservation.nonce + 2),
          },
        ],
        name
      )
      // The burn invocation's receipt names those bytes under the same
      // quarantine.
      assert.deepEqual(
        await signerResponses(database.client, wrongNonce),
        [
          {
            invocation: claim!.signerInvocationID.slice(2),
            record: initial.recordID.slice(2),
            burn: true,
            lane: "lane-b",
            reason: laneReason,
          },
        ],
        name
      )
      await database.client.end()
    }
  }
)

postgresTest(
  "journals a burn response that repeats a prepared challenge variant",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(247)
    await insertRecord(database, initial)
    let current = await advanceToReservation(database, initial)
    // The record prepared a challenge variant, and its replacement signer
    // boundary was orphaned.
    for (const transition of await replacementSignerBoundary(current)) {
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          current.recordID,
          current.version,
          transition
        ),
        true
      )
      await commit(database.client)
      current = transition
    }
    const claimed = await claimContestedNonceBurn(database, current)
    const claim = claimed.contestedNonceBurnClaim!
    const [variant] = claimed.preparedTransactionVariants!
    const variantHash = variant.preparedTransaction.transactionHash
      .toPrefixedString()
      .toLowerCase()

    // The burn signer answers with the challenge it had already signed.
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    const capture = () =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        invalidBurnArtifact(
          claimed,
          variant.preparedTransaction.rawTransaction,
          claim.signerInvocationID
        ),
        appendSignerQuarantine(
          undefined,
          claimed.reservedNonce!,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          "malformed-signed-envelope"
        )[0]
      )
    const journal = async () => ({
      variants: (
        await database.client.query(
          `SELECT encode(transaction_hash, 'hex') AS hash
             FROM p2tr_signature_fraud_challenge_outbox_variant`
        )
      ).rows,
      artifacts: (
        await database.client.query(
          `SELECT encode(transaction_hash, 'hex') AS hash,
                  encode(contested_nonce_burn_invocation_id, 'hex') AS burn
             FROM p2tr_signature_fraud_challenge_late_signed_artifact`
        )
      ).rows,
      responses: (
        await database.client.query(
          `SELECT encode(transaction_hash, 'hex') AS hash,
                  encode(signer_invocation_id, 'hex') AS burn
             FROM p2tr_signature_fraud_challenge_signer_response`
        )
      ).rows,
    })
    const captured = await capture()

    // The variant survives beside the journal entry that links those bytes to
    // the burn invocation that returned them, and the lane is quarantined.
    assert.deepEqual(
      captured.preparedTransactionVariants?.map((candidate) =>
        candidate.preparedTransaction.transactionHash
          .toPrefixedString()
          .toLowerCase()
      ),
      [variantHash]
    )
    assert.deepEqual(
      captured.unexpectedSignedArtifacts?.map((artifact) =>
        artifact.preparedTransaction.transactionHash
          .toPrefixedString()
          .toLowerCase()
      ),
      [variantHash]
    )
    assert.deepEqual(
      captured.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["malformed-signed-envelope"]
    )
    assert.deepEqual(captured.contestedNonceBurnClaim, claim)
    const journaled = {
      variants: [{ hash: variantHash.slice(2) }],
      artifacts: [
        { hash: variantHash.slice(2), burn: claim.signerInvocationID.slice(2) },
      ],
      responses: [
        { hash: variantHash.slice(2), burn: claim.signerInvocationID.slice(2) },
      ],
    }
    assert.deepEqual(await journal(), journaled)

    // Another in-flight call for the same claim returns the same bytes.
    assert.equal((await capture()).version, captured.version)
    assert.deepEqual(await journal(), journaled)
    await database.client.end()
  }
)

postgresTest(
  "records every burn signer that returned an envelope another lane journaled",
  async () => {
    const twoLaneFeePolicy = feePolicy(MANIFEST_HASH, true)
    const database = await createTestDatabase(
      1_024,
      CHAIN_ID,
      signerConfiguration(MANIFEST_HASH, twoLaneFeePolicy.policyHash)
    )
    await begin(database.client)
    await database.store.installSignerLaneConfiguration(
      secondarySignerConfiguration({ policyHash: twoLaneFeePolicy.policyHash })
    )
    await commit(database.client)

    // Each lane holds an orphaned boundary whose burn claim awaits its signer.
    const laneA: P2TRSignatureFraudChallengeOutboxRecord = {
      ...outboxRecord(248),
      feePolicyManifest: twoLaneFeePolicy,
    }
    await insertRecord(database, laneA)
    const reservedA = await advanceToReservation(database, laneA)
    const boundaryA = activeInitialSignerBoundary(reservedA)
    const laneB: P2TRSignatureFraudChallengeOutboxRecord = {
      ...outboxRecord(249),
      feePolicyManifest: twoLaneFeePolicy,
    }
    await insertRecord(database, laneB)
    const selectedB: P2TRSignatureFraudChallengeOutboxRecord = {
      ...selectedRecord(laneB),
      preparationSender: SECONDARY_WALLET.address,
      selectedLaneID: "lane-b",
      selectedSignerIdentity: "signer-b",
    }
    const baseReservedB = reservedRecord(selectedB)
    const reservedB: P2TRSignatureFraudChallengeOutboxRecord = {
      ...baseReservedB,
      reservedNonce: {
        ...baseReservedB.reservedNonce!,
        reservationID: Hex.from(`0x${"d3".repeat(32)}`),
        laneID: "lane-b",
        signerIdentity: "signer-b",
        sender: SECONDARY_WALLET.address,
      },
    }
    const boundaryB = activeInitialSignerBoundary(reservedB)
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        reservedA.recordID,
        reservedA.version,
        boundaryA
      ),
      true
    )
    let current = laneB
    for (const next of [selectedB, reservedB, boundaryB]) {
      assert.equal(
        await database.store.compareAndSwap(
          current.recordID,
          current.version,
          next
        ),
        true
      )
      current = next
    }
    await commit(database.client)
    const claimedA = await claimContestedNonceBurn(database, boundaryA)
    const claimedB = await claimContestedNonceBurn(
      database,
      boundaryB,
      `0x${"e4".repeat(32)}`
    )

    // Both burn signers return one envelope: lane B's sender at a later
    // nonce, the wrong sender for lane A and the wrong nonce for lane B.
    const actualNonce = reservedB.reservedNonce!.nonce + 2
    const envelope = await SECONDARY_WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: SECONDARY_WALLET.address,
      data: "0x",
      value: 0,
      nonce: actualNonce,
      gasLimit: 21_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    const capture = (
      claimed: P2TRSignatureFraudChallengeOutboxRecord,
      reasonCode: "wrong-sender" | "wrong-nonce"
    ) =>
      createManagedStore(
        database.client,
        eligibilitySnapshotFor(claimed)
      ).captureEscapedSignedArtifact(
        claimed.recordID,
        claimed.canonicalProvenance.provenanceFingerprint,
        invalidBurnArtifact(
          claimed,
          envelope,
          claimed.contestedNonceBurnClaim!.signerInvocationID
        ),
        appendSignerQuarantine(
          undefined,
          claimed.reservedNonce!,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          reasonCode
        )[0]
      )
    await capture(claimedA, "wrong-sender")
    const capturedB = await capture(claimedB, "wrong-nonce")
    // A repeat of lane B's response changes nothing.
    assert.equal(
      (await capture(claimedB, "wrong-nonce")).version,
      capturedB.version
    )

    // The envelope is journaled once, under lane A's record, with one guard on
    // its actual nonce. Each burn invocation still records that it returned
    // the envelope, under its own lane's quarantine, and each claim still
    // guards its reservation.
    const escaped = await database.client.query(
      `SELECT encode(record_id, 'hex') AS record,
              encode(contested_nonce_burn_invocation_id, 'hex') AS burn
         FROM p2tr_signature_fraud_challenge_escaped_envelope`
    )
    assert.deepEqual(escaped.rows, [
      { record: laneA.recordID.slice(2), burn: "e1".repeat(32) },
    ])
    const guards = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_nonce_guard
        WHERE sender = decode($1, 'hex')
          AND transaction_nonce = $2`,
      [SECONDARY_WALLET.address.slice(2), actualNonce]
    )
    assert.equal(guards.rows[0].count, "1")
    const responses = await database.client.query(
      `SELECT encode(response.signer_invocation_id, 'hex') AS burn,
              encode(response.record_id, 'hex') AS record,
              quarantine.signer_lane_id AS lane,
              quarantine.quarantine_reason AS reason
         FROM p2tr_signature_fraud_challenge_signer_response response
         JOIN p2tr_signature_fraud_challenge_signer_quarantine quarantine
           ON quarantine.signer_quarantine_id = response.signer_quarantine_id
        WHERE response.transaction_hash = decode($1, 'hex')
        ORDER BY lane`,
      [utils.keccak256(envelope).slice(2)]
    )
    assert.deepEqual(responses.rows, [
      {
        burn: "e1".repeat(32),
        record: laneA.recordID.slice(2),
        lane: "lane-a",
        reason: "wrong-sender",
      },
      {
        burn: "e4".repeat(32),
        record: laneB.recordID.slice(2),
        lane: "lane-b",
        reason: "wrong-nonce",
      },
    ])
    assert.deepEqual(
      capturedB.contestedNonceBurnClaim,
      claimedB.contestedNonceBurnClaim
    )
    assert.equal(capturedB.unexpectedSignedArtifacts?.length ?? 0, 0)
    // Lane B's record holds no copy of the envelope, yet its signer answered,
    // so its boundary is never resolved as never invoked.
    await begin(database.client)
    await assert.rejects(
      database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundaryB)
      ),
      /requires a boundary with no signer escape evidence/i
    )
    await database.client.query("ROLLBACK")
    assert.deepEqual(
      (await database.store.get(laneA.recordID))?.contestedNonceBurnClaim,
      claimedA.contestedNonceBurnClaim
    )
    await database.client.end()
  }
)

postgresTest(
  "records an unparseable burn under a lane quarantine committed after its read",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 250)
    const other = outboxRecord(251)
    await insertRecord(database, other)
    const reservation = boundary.reservedNonce!
    // Once the signer has answered, the capture transaction, at the isolation
    // level production uses, takes its snapshot. Another record then commits
    // the lane's quarantine, at the same isolation level and without reading
    // the lane's quarantines, before the capture locks and reads the lane.
    const competitor = await openSchemaClient(database.schema)
    const overlap = commitBeforeNextLaneLock(
      database.client,
      LANE_ID,
      async () => {
        await beginSerializable(competitor)
        await competitor.query(
          `INSERT INTO p2tr_signature_fraud_challenge_signer_quarantine (
              signer_quarantine_id, record_id, nonce_reservation_id, chain_id,
              signer_lane_id, signer_identity, expected_sender, expected_nonce,
              quarantine_reason, details_digest, quarantined_at_unix_ms
           ) VALUES (
              $1, $2, NULL, $3, $4, $5, $6, NULL,
              'reservation-binding-mismatch', $7, 10050
           )`,
          [
            hexBuffer(`0x${"c7".repeat(32)}`),
            hexBuffer(other.recordID),
            CHAIN_ID,
            LANE_ID,
            SIGNER_IDENTITY,
            hexBuffer(WALLET.address),
            hexBuffer(`0x${"c8".repeat(32)}`),
          ]
        )
        await commit(competitor)
      }
    )
    const store = createManagedStore(
      overlap.client,
      eligibilitySnapshotFor(initial),
      undefined,
      { serializable: true }
    )
    const preparer = {
      laneID: LANE_ID,
      signerIdentity: SIGNER_IDENTITY,
      transactionSender: WALLET.address,
      async prepareSignatureFraudNonceBurnTransaction(
        _reservation: unknown,
        envelope: P2TRSignatureFraudNonceBurnEnvelope,
        invocation: P2TRSignatureFraudSignerInvocationRequest
      ) {
        overlap.arm()
        const signed = utils.parseTransaction(
          await WALLET.signTransaction({
            type: 2,
            chainId: envelope.chainID,
            to: envelope.sender,
            data: "0x",
            value: 0,
            nonce: envelope.nonce,
            gasLimit: 21_000,
            maxFeePerGas: envelope.maxFeePerGas,
            maxPriorityFeePerGas: envelope.maxPriorityFeePerGas,
          })
        )
        // The signer returns bytes that do not decode as a transaction.
        return {
          rawTransaction: "0xdeadbeef",
          transactionHash: Hex.from(signed.hash!),
          sender: WALLET.address,
          nonce: signed.nonce,
          gasLimit: signed.gasLimit.toString(),
          maxFeePerGas: signed.maxFeePerGas!.toString(),
          maxPriorityFeePerGas: signed.maxPriorityFeePerGas!.toString(),
          invocation,
        }
      },
    }
    const outbox = new P2TRSignatureFraudChallengeOutboxDispatcher(
      store,
      preparer as never,
      {
        providerIdentity: {},
        submissionTrustDomainID: "submission.test",
        submissionIndependenceDomainID: "submission-infra.test",
      } as never,
      {
        providerIdentity: {},
        recheckTrustDomainID: "recheck.test",
        recheckIndependenceDomainID: "recheck-infra.test",
      } as never,
      {
        providerIdentity: {},
        cancellationVerificationTrustDomainID: "cancellation.test",
        cancellationVerificationIndependenceDomainID: "cancellation-infra.test",
      } as never,
      {
        providerIdentity: {},
        reconciliationTrustDomainID: "reconciliation.test",
        reconciliationIndependenceDomainID: "reconciliation-infra.test",
        finalityConfirmationBlocks: 64,
        canonicalSubmissionSelectors: [
          { variant: "router-process", selector: "0xf1f87d85" },
          { variant: "router-direct", selector: "0xa1c114f9" },
        ],
      } as never,
      {
        providerIdentity: {},
        canonicalVerificationTrustDomainID: "canonical.test",
        canonicalVerificationIndependenceDomainID: "canonical-infra.test",
      } as never,
      {
        irreversibleBoundaryAuthorizer: {
          authorizeP2TRSignatureFraudIrreversibleBoundary: async () =>
            Object.freeze({}) as never,
          assertAndConsumeP2TRSignatureFraudIrreversibleBoundaryAuthorization:
            () => undefined,
        },
        now: () => 10_100,
      }
    )

    // The caller still sees the validation error, not the refused duplicate
    // quarantine, and the record keeps that error and its claim under the
    // lane's one quarantine, the other record's.
    await assert.rejects(
      outbox.burnContestedNonce(initial.recordID),
      /must be a signed raw Ethereum transaction/
    )
    // The capture's snapshot predates the other record's quarantine.
    assert.equal(overlap.snapshotQuarantines(), 0)
    const durable = (await database.store.get(initial.recordID))!
    assert.equal(
      durable.contestedNonceBurnClaim?.reservationID.toLowerCase(),
      reservation.reservationID.toPrefixedString().toLowerCase()
    )
    assert.equal(durable.signerQuarantines?.length ?? 0, 0)
    assert.match(
      durable.lastError ?? "",
      /Contested nonce burn signer returned an invalid burn: .*must be a signed raw Ethereum transaction/
    )
    const quarantines = await database.client.query(
      `SELECT encode(record_id, 'hex') AS record, quarantine_reason AS reason
         FROM p2tr_signature_fraud_challenge_signer_quarantine
        WHERE chain_id = $1
          AND signer_identity = $2`,
      [CHAIN_ID, SIGNER_IDENTITY]
    )
    assert.deepEqual(quarantines.rows, [
      {
        record: other.recordID.slice(2),
        reason: "reservation-binding-mismatch",
      },
    ])
    assert.equal(
      await database.store.isSignerQuarantined(CHAIN_ID, SIGNER_IDENTITY),
      true
    )
    await competitor.end()
    await database.client.end()
  }
)

/**
 * Two lanes on one chain, each holding an orphaned initial signer boundary at
 * nonce 7 whose preparation lease expired at 10_000. Lane A signs as `WALLET`,
 * lane B as `SECONDARY_WALLET`.
 */
async function twoLaneOrphanedBoundaries(
  seedA: number,
  seedB: number
): Promise<{
  database: TestDatabase
  initialA: P2TRSignatureFraudChallengeOutboxRecord
  boundaryA: P2TRSignatureFraudChallengeOutboxRecord
  initialB: P2TRSignatureFraudChallengeOutboxRecord
  boundaryB: P2TRSignatureFraudChallengeOutboxRecord
}> {
  const twoLaneFeePolicy = feePolicy(MANIFEST_HASH, true)
  const database = await createTestDatabase(
    1_024,
    CHAIN_ID,
    signerConfiguration(MANIFEST_HASH, twoLaneFeePolicy.policyHash)
  )
  await begin(database.client)
  await database.store.installSignerLaneConfiguration(
    secondarySignerConfiguration({ policyHash: twoLaneFeePolicy.policyHash })
  )
  await commit(database.client)
  const initialA: P2TRSignatureFraudChallengeOutboxRecord = {
    ...outboxRecord(seedA),
    feePolicyManifest: twoLaneFeePolicy,
  }
  await insertRecord(database, initialA)
  const reservedA = await advanceToReservation(database, initialA)
  const boundaryA = activeInitialSignerBoundary(reservedA)
  const initialB: P2TRSignatureFraudChallengeOutboxRecord = {
    ...outboxRecord(seedB),
    feePolicyManifest: twoLaneFeePolicy,
  }
  await insertRecord(database, initialB)
  const selectedB: P2TRSignatureFraudChallengeOutboxRecord = {
    ...selectedRecord(initialB),
    preparationSender: SECONDARY_WALLET.address,
    selectedLaneID: "lane-b",
    selectedSignerIdentity: "signer-b",
  }
  const baseReservedB = reservedRecord(selectedB)
  const reservedB: P2TRSignatureFraudChallengeOutboxRecord = {
    ...baseReservedB,
    reservedNonce: {
      ...baseReservedB.reservedNonce!,
      reservationID: Hex.from(`0x${"d3".repeat(32)}`),
      laneID: "lane-b",
      signerIdentity: "signer-b",
      sender: SECONDARY_WALLET.address,
    },
  }
  const boundaryB = activeInitialSignerBoundary(reservedB)
  await begin(database.client)
  assert.equal(
    await database.store.compareAndSwap(
      reservedA.recordID,
      reservedA.version,
      boundaryA
    ),
    true
  )
  let current = initialB
  for (const next of [selectedB, reservedB, boundaryB]) {
    assert.equal(
      await database.store.compareAndSwap(
        current.recordID,
        current.version,
        next
      ),
      true
    )
    current = next
  }
  await commit(database.client)
  return { database, initialA, boundaryA, initialB, boundaryB }
}

/** A lane's burn signer, answering each request with `respond`'s bytes. */
function burnSigner(
  laneID: string,
  signerIdentity: string,
  transactionSender: string,
  respond: () => Promise<string>
) {
  const signer = {
    laneID,
    signerIdentity,
    transactionSender,
    calls: 0,
    async prepareSignatureFraudNonceBurnTransaction(
      _reservation: unknown,
      _envelope: P2TRSignatureFraudNonceBurnEnvelope,
      invocation: P2TRSignatureFraudSignerInvocationRequest
    ) {
      signer.calls += 1
      const rawTransaction = await respond()
      const signed = utils.parseTransaction(rawTransaction)
      return {
        rawTransaction,
        transactionHash: Hex.from(signed.hash!),
        sender: signed.from!,
        nonce: signed.nonce,
        gasLimit: signed.gasLimit.toString(),
        maxFeePerGas: signed.maxFeePerGas!.toString(),
        maxPriorityFeePerGas: signed.maxPriorityFeePerGas!.toString(),
        invocation,
      }
    },
  }
  return signer
}

type CanonicalResolution = Exclude<
  P2TRSignatureFraudChallengeOutboxResolution,
  { status: "pending" | "unknown" }
>

/**
 * `resolution` attested by the reconciler and canonical verifier domains that
 * `burnDispatcher` configures, over its own evidence digest.
 */
function attestedResolution(
  resolution: Omit<CanonicalResolution, "canonicalAttestations">
): CanonicalResolution {
  const attest = (evidenceDigest: string) =>
    ({
      ...resolution,
      canonicalAttestations: [
        {
          trustDomainID: "reconciliation.test",
          independenceDomainID: "reconciliation-infra.test",
          evidenceDigest,
          attestation: "0x11",
          attestedAtUnixMs: 1_500,
        },
        {
          trustDomainID: "canonical.test",
          independenceDomainID: "canonical-infra.test",
          evidenceDigest,
          attestation: "0x22",
          attestedAtUnixMs: 1_500,
        },
      ],
    } as unknown as CanonicalResolution)
  return attest(
    computeP2TRSignatureFraudResolutionEvidenceDigest(
      attest(`0x${"00".repeat(32)}`)
    )
  )
}

/**
 * A dispatcher whose only live collaborators are the store, burn signers and,
 * when given one, a reconciler reporting `resolution`, which the canonical
 * verifier corroborates. `duringReconciliation` runs while the reconciler
 * reads the chain, after the dispatcher read the record and its journal.
 */
function burnDispatcher(
  store: PostgresP2TRSignatureFraudChallengeOutboxStore,
  signers: readonly ReturnType<typeof burnSigner>[],
  resolution?: CanonicalResolution,
  nowUnixMs = 10_100,
  duringReconciliation?: () => Promise<void>
): P2TRSignatureFraudChallengeOutboxDispatcher {
  return new P2TRSignatureFraudChallengeOutboxDispatcher(
    store,
    signers as never,
    {
      providerIdentity: {},
      submissionTrustDomainID: "submission.test",
      submissionIndependenceDomainID: "submission-infra.test",
    } as never,
    {
      providerIdentity: {},
      recheckTrustDomainID: "recheck.test",
      recheckIndependenceDomainID: "recheck-infra.test",
    } as never,
    {
      providerIdentity: {},
      cancellationVerificationTrustDomainID: "cancellation.test",
      cancellationVerificationIndependenceDomainID: "cancellation-infra.test",
    } as never,
    {
      providerIdentity: {},
      reconciliationTrustDomainID: "reconciliation.test",
      reconciliationIndependenceDomainID: "reconciliation-infra.test",
      finalityConfirmationBlocks: 64,
      canonicalSubmissionSelectors: [
        { variant: "router-process", selector: "0xf1f87d85" },
        { variant: "router-direct", selector: "0xa1c114f9" },
      ],
      reconcileSignatureFraudChallengeOutbox: async () => {
        await duringReconciliation?.()
        return resolution
      },
    } as never,
    {
      providerIdentity: {},
      canonicalVerificationTrustDomainID: "canonical.test",
      canonicalVerificationIndependenceDomainID: "canonical-infra.test",
      verifySignatureFraudCanonicalResolutionEvidence: async (
        _context: unknown,
        verified: CanonicalResolution
      ) => ({
        status: "verified",
        evidenceDigest:
          computeP2TRSignatureFraudResolutionEvidenceDigest(verified),
        trustDomainID: "canonical.test",
        independenceDomainID: "canonical-infra.test",
        attestation: verified.canonicalAttestations[1].attestation,
        verifiedAtUnixMs: verified.canonicalAttestations[1].attestedAtUnixMs,
      }),
    } as never,
    {
      irreversibleBoundaryAuthorizer: {
        authorizeP2TRSignatureFraudIrreversibleBoundary: async () =>
          Object.freeze({}) as never,
        assertAndConsumeP2TRSignatureFraudIrreversibleBoundaryAuthorization:
          () => undefined,
      },
      now: () => nowUnixMs,
    }
  )
}

/** Every recorded signer response for one transaction, with its quarantine. */
async function signerResponses(
  client: PostgreSQLClient,
  rawTransaction: string
) {
  const result = await client.query(
    `SELECT encode(response.signer_invocation_id, 'hex') AS invocation,
            encode(response.record_id, 'hex') AS record,
            response.contested_nonce_burn AS burn,
            quarantine.signer_lane_id AS lane,
            quarantine.quarantine_reason AS reason
       FROM p2tr_signature_fraud_challenge_signer_response response
       JOIN p2tr_signature_fraud_challenge_signer_quarantine quarantine
         ON quarantine.signer_quarantine_id = response.signer_quarantine_id
      WHERE response.transaction_hash = decode($1, 'hex')
      ORDER BY lane`,
    [utils.keccak256(rawTransaction).slice(2)]
  )
  return result.rows
}

/**
 * The swap that completes a boundary whose challenge signer returned
 * `rawTransaction` outside its reserved nonce: it clears the marker,
 * quarantines the lane and keeps the returned bytes.
 */
function wrongNonceCompletion(
  boundary: P2TRSignatureFraudChallengeOutboxRecord,
  rawTransaction: string,
  capturedAtUnixMs: number,
  reason: string
): P2TRSignatureFraudChallengeOutboxRecord {
  const reservation = boundary.reservedNonce!
  return {
    ...boundary,
    version: boundary.version + 1,
    status: "quarantined",
    preparationLease: undefined,
    activeSignerInvocationStartedAtUnixMs: undefined,
    activeSignerInvocationID: undefined,
    signerInvocationStartedAtUnixMs:
      boundary.activeSignerInvocationStartedAtUnixMs,
    signerInvocationID: boundary.activeSignerInvocationID,
    signerQuarantines: appendSignerQuarantine(
      undefined,
      reservation,
      capturedAtUnixMs,
      reason,
      "wrong-nonce"
    ),
    unexpectedSignedArtifacts: [
      {
        preparedTransaction: {
          intentID: boundary.intent.intentID,
          ...recoverP2TRSignatureFraudSignedTransactionEnvelope(rawTransaction),
        },
        expectedReservationID: reservation.reservationID.toPrefixedString(),
        capturedAtUnixMs,
        reason,
      },
    ],
    updatedAtUnixMs: capturedAtUnixMs,
    lastError: reason,
  }
}

/**
 * A session over `client` that holds its first signed-transaction journal
 * lock request until `release` is called. Its transaction keeps every lock it
 * took before that request.
 */
function holdFirstJournalLock(client: PostgreSQLClient) {
  let reached!: () => void
  const atJournalLock = new Promise<void>((resolve) => {
    reached = resolve
  })
  let release!: () => void
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  let held = false
  const session: P2TRPostgresOutboxTransactionSession = {
    async query<Row>(
      text: string,
      values?: readonly unknown[]
    ): Promise<{ rows: Row[]; rowCount: number | null }> {
      if (!held && text.includes("hashtextextended")) {
        held = true
        reached()
        await released
      }
      const result = await client.query(text, values as unknown[] | undefined)
      return { rows: result.rows as Row[], rowCount: result.rowCount }
    },
  }
  return { session, atJournalLock, release }
}

/**
 * A client over `client` that, once armed, runs `competing` on another
 * connection just before its next statement on a signer lane configuration:
 * after its open transaction took its snapshot, and before it locks or reads
 * the lane. It then counts the quarantines on `laneID` that this snapshot
 * shows.
 */
function commitBeforeNextLaneLock(
  client: PostgreSQLClient,
  laneID: string,
  competing: () => Promise<unknown>
) {
  let armed = false
  let snapshotQuarantines: number | undefined
  const session: P2TRPostgresOutboxTransactionSession = {
    async query<Row>(
      text: string,
      values?: readonly unknown[]
    ): Promise<{ rows: Row[]; rowCount: number | null }> {
      if (
        armed &&
        text.includes("p2tr_signature_fraud_signer_lane_configuration")
      ) {
        armed = false
        await competing()
        const seen = await client.query<{ count: number }>(
          `SELECT count(*)::int AS count
             FROM p2tr_signature_fraud_challenge_signer_quarantine
            WHERE chain_id = $1
              AND signer_lane_id = $2`,
          [CHAIN_ID, laneID]
        )
        snapshotQuarantines = seen.rows[0].count
      }
      const result = await client.query(text, values as unknown[] | undefined)
      return { rows: result.rows as Row[], rowCount: result.rowCount }
    },
  }
  return {
    client: session as unknown as PostgreSQLClient,
    arm: () => {
      armed = true
    },
    snapshotQuarantines: () => snapshotQuarantines,
  }
}

postgresTest(
  "quarantines a resolved burn lane that returned bytes another lane journaled",
  async () => {
    const { database, initialA, boundaryA, initialB, boundaryB } =
      await twoLaneOrphanedBoundaries(252, 253)
    // Lane A's burn signer answers at its own reserved nonce but moves value,
    // an invalid burn journaled as a late artifact under lane A's record.
    // Lane B's burn signer returns those same bytes, from the wrong sender for
    // lane B, after independent evidence resolved lane B's original boundary
    // as never invoked while its burn claim stayed in place.
    const envelope = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: WALLET.address,
      data: "0x",
      value: 1,
      nonce: boundaryA.reservedNonce!.nonce,
      gasLimit: 21_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    const store = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initialA)
    )
    const signerA = burnSigner(
      LANE_ID,
      SIGNER_IDENTITY,
      WALLET.address,
      async () => envelope
    )
    const signerB = burnSigner(
      "lane-b",
      "signer-b",
      SECONDARY_WALLET.address,
      async () => {
        assert.equal(
          await store.resolveOrphanedSignerBoundary(
            boundaryResolution(boundaryB)
          ),
          "acknowledged"
        )
        return envelope
      }
    )
    const outbox = burnDispatcher(store, [signerA, signerB])
    await assert.rejects(
      outbox.burnContestedNonce(initialA.recordID),
      /does not spend exactly its reserved nonce on nothing/
    )
    await assert.rejects(
      outbox.burnContestedNonce(initialB.recordID),
      /does not spend exactly its reserved nonce on nothing/
    )

    // Lane B is quarantined for the bytes it returned, and its claim still
    // guards its reservation.
    const durableA = (await database.store.get(initialA.recordID))!
    const durableB = (await database.store.get(initialB.recordID))!
    assert.equal(durableB.status, "quarantined")
    assert.equal(durableB.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.deepEqual(
      durableB.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["wrong-sender"]
    )
    assert.equal(
      durableB.contestedNonceBurnClaim?.reservationID.toLowerCase(),
      boundaryB.reservedNonce!.reservationID.toPrefixedString().toLowerCase()
    )
    // The bytes are journaled once, under lane A, and each burn invocation
    // records that it returned them under its own lane's quarantine.
    const late = await database.client.query(
      `SELECT encode(record_id, 'hex') AS record
         FROM p2tr_signature_fraud_challenge_late_signed_artifact`
    )
    assert.deepEqual(late.rows, [{ record: initialA.recordID.slice(2) }])
    const escaped = await database.client.query(
      `SELECT 1 FROM p2tr_signature_fraud_challenge_escaped_envelope`
    )
    assert.equal(escaped.rows.length, 0)
    assert.deepEqual(await signerResponses(database.client, envelope), [
      {
        invocation: durableA
          .contestedNonceBurnClaim!.signerInvocationID.slice(2)
          .toLowerCase(),
        record: initialA.recordID.slice(2),
        burn: true,
        lane: "lane-a",
        reason: "malformed-signed-envelope",
      },
      {
        invocation: durableB
          .contestedNonceBurnClaim!.signerInvocationID.slice(2)
          .toLowerCase(),
        record: initialB.recordID.slice(2),
        burn: true,
        lane: "lane-b",
        reason: "wrong-sender",
      },
    ])
    // Neither quarantined signer is asked to sign again.
    await assert.rejects(
      outbox.burnContestedNonce(initialB.recordID),
      /Contested nonce burn signer lane is quarantined/
    )
    await assert.rejects(
      outbox.burnContestedNonce(initialA.recordID),
      /Contested nonce burn signer lane is quarantined/
    )
    assert.equal(signerA.calls, 1)
    assert.equal(signerB.calls, 1)
    await database.client.end()
  }
)

postgresTest(
  "completes a challenge boundary whose bytes another lane's burn journaled",
  async () => {
    const { database, initialA, boundaryA, initialB, boundaryB } =
      await twoLaneOrphanedBoundaries(254, 255)
    const claimedA = await claimContestedNonceBurn(database, boundaryA)
    // One envelope, lane B's sender at a later nonce: the wrong sender for
    // lane A's burn signer, which returns it first, and the wrong nonce for
    // lane B's challenge signer, which returns it next.
    const reservationB = boundaryB.reservedNonce!
    const envelope = await SECONDARY_WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: SECONDARY_WALLET.address,
      data: "0x",
      value: 0,
      nonce: reservationB.nonce + 2,
      gasLimit: 21_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const reason = "Signer returned an envelope outside its reserved nonce lane"
    await createManagedStore(
      database.client,
      eligibilitySnapshotFor(initialA)
    ).captureEscapedSignedArtifact(
      initialA.recordID,
      initialA.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(
        claimedA,
        envelope,
        claimedA.contestedNonceBurnClaim!.signerInvocationID
      ),
      appendSignerQuarantine(
        undefined,
        claimedA.reservedNonce!,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "wrong-sender"
      )[0]
    )

    // The worker that observed lane B's signer return completes the boundary
    // exactly as an ordinary wrong-nonce response.
    const completedB = wrongNonceCompletion(boundaryB, envelope, 10_200, reason)

    // An authenticated signed resolution of lane B's boundary names other
    // bytes, so the boundary cannot complete with these.
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundaryB, { outcome: "signed" })
      ),
      "acknowledged"
    )
    await assert.rejects(
      database.store.compareAndSwap(
        boundaryB.recordID,
        boundaryB.version,
        completedB
      ),
      /escaped signed artifact does not match the authenticated orphan resolution/
    )
    await database.client.query("ROLLBACK")

    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        boundaryB.recordID,
        boundaryB.version,
        completedB
      ),
      true
    )
    await commit(database.client)
    const durableB = (await database.store.get(initialB.recordID))!
    assert.equal(durableB.status, "quarantined")
    assert.equal(durableB.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.deepEqual(
      durableB.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["wrong-nonce"]
    )
    assert.equal(
      durableB.unexpectedSignedArtifacts?.[0].preparedTransaction.transactionHash
        .toPrefixedString()
        .toLowerCase(),
      utils.keccak256(envelope).toLowerCase()
    )
    // The envelope stays journaled once, under lane A's burn, with one guard
    // on its actual nonce, and lane B's challenge invocation records that it
    // returned it too.
    const escaped = await database.client.query(
      `SELECT encode(record_id, 'hex') AS record
         FROM p2tr_signature_fraud_challenge_escaped_envelope`
    )
    assert.deepEqual(escaped.rows, [{ record: initialA.recordID.slice(2) }])
    const guards = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_nonce_guard
        WHERE sender = decode($1, 'hex')
          AND transaction_nonce = $2`,
      [SECONDARY_WALLET.address.slice(2), reservationB.nonce + 2]
    )
    assert.equal(guards.rows[0].count, "1")
    assert.deepEqual(await signerResponses(database.client, envelope), [
      {
        invocation:
          claimedA.contestedNonceBurnClaim!.signerInvocationID.slice(2),
        record: initialA.recordID.slice(2),
        burn: true,
        lane: "lane-a",
        reason: "wrong-sender",
      },
      {
        invocation: boundaryB.activeSignerInvocationID!.slice(2).toLowerCase(),
        record: initialB.recordID.slice(2),
        burn: false,
        lane: "lane-b",
        reason: "wrong-nonce",
      },
    ])
    const alerts = await database.client.query(
      `SELECT code
         FROM p2tr_signature_fraud_challenge_critical_alert
        WHERE record_id = decode($1, 'hex')`,
      [initialB.recordID.slice(2)]
    )
    assert.deepEqual(alerts.rows, [{ code: "signed-state-quarantined" }])
    await database.client.end()
  }
)

postgresTest(
  "completes a challenge boundary while another lane's burn journals the same bytes",
  async () => {
    const { database, initialA, boundaryA, initialB, boundaryB } =
      await twoLaneOrphanedBoundaries(262, 263)
    const claimedA = await claimContestedNonceBurn(database, boundaryA)
    const burnClient = await openSchemaClient(database.schema)
    const observer = await openSchemaClient(database.schema)
    // Lane B's sender at a later nonce: the wrong sender for lane A's burn
    // signer and the wrong nonce for lane B's challenge signer.
    const reservationB = boundaryB.reservedNonce!
    const envelope = await SECONDARY_WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: SECONDARY_WALLET.address,
      data: "0x",
      value: 0,
      nonce: reservationB.nonce + 2,
      gasLimit: 21_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })

    // The swap completing lane B's boundary stops at its journal lock
    // request, keeping every lock it took before it, while lane A's burn
    // response is captured.
    const held = holdFirstJournalLock(database.client)
    await begin(database.client)
    const completeB = createStore(
      held.session as unknown as PostgreSQLClient
    ).compareAndSwap(
      boundaryB.recordID,
      boundaryB.version,
      wrongNonceCompletion(
        boundaryB,
        envelope,
        10_200,
        "Signer returned an envelope outside its reserved nonce lane"
      )
    )
    await Promise.race([
      held.atJournalLock,
      completeB.then(() => {
        throw new Error("Lane B's swap finished before its journal lock")
      }),
    ])
    const captureA = createManagedStore(
      burnClient,
      eligibilitySnapshotFor(initialA)
    ).captureEscapedSignedArtifact(
      initialA.recordID,
      initialA.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(
        claimedA,
        envelope,
        claimedA.contestedNonceBurnClaim!.signerInvocationID
      ),
      appendSignerQuarantine(
        undefined,
        claimedA.reservedNonce!,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "wrong-sender"
      )[0]
    )
    let settledA = false
    captureA.then(
      () => {
        settledA = true
      },
      () => {
        settledA = true
      }
    )
    for (let poll = 0; poll < 250 && !settledA; poll++) {
      const waiting = await observer.query<{ count: number }>(
        `SELECT count(*)::int AS count
           FROM pg_stat_activity
          WHERE datname = current_database()
            AND wait_event_type = 'Lock'`
      )
      if (waiting.rows[0].count > 0) break
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    // The held swap has locked no lane before its journal lock, so lane A's
    // capture never waits on it.
    const capturedWhileHeld = settledA
    held.release()
    for (const result of await Promise.allSettled([completeB, captureA])) {
      if (result.status === "rejected") throw result.reason
    }
    assert.equal(await completeB, true)
    await commit(database.client)
    assert.equal(capturedWhileHeld, true)

    const durableB = (await database.store.get(initialB.recordID))!
    assert.equal(durableB.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.deepEqual(
      durableB.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["wrong-nonce"]
    )
    // One envelope, under lane A's burn, with one guard on its actual nonce;
    // each lane's response is recorded under its own quarantine.
    const escaped = await database.client.query(
      `SELECT encode(record_id, 'hex') AS record
         FROM p2tr_signature_fraud_challenge_escaped_envelope`
    )
    assert.deepEqual(escaped.rows, [{ record: initialA.recordID.slice(2) }])
    const guards = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_nonce_guard
        WHERE sender = decode($1, 'hex')
          AND transaction_nonce = $2`,
      [SECONDARY_WALLET.address.slice(2), reservationB.nonce + 2]
    )
    assert.equal(guards.rows[0].count, "1")
    assert.deepEqual(
      (await signerResponses(database.client, envelope)).map(
        ({ lane, reason, burn }) => ({ lane, reason, burn })
      ),
      [
        { lane: "lane-a", reason: "wrong-sender", burn: true },
        { lane: "lane-b", reason: "wrong-nonce", burn: false },
      ]
    )
    await burnClient.end()
    await observer.end()
    await database.client.end()
  }
)

postgresTest(
  "records a challenge response another lane's burn journaled once its nonce was consumed",
  async () => {
    const { database, initialA, boundaryA, initialB, boundaryB } =
      await twoLaneOrphanedBoundaries(287, 288)
    const claimedA = await claimContestedNonceBurn(database, boundaryA)
    // Lane B's sender at a later nonce: the wrong sender for lane A's burn
    // signer, which returns it first, and the wrong nonce for lane B's
    // challenge signer, which returns it only after independent evidence
    // resolved lane B's boundary as nonce-consumed.
    const reservationB = boundaryB.reservedNonce!
    const envelope = await SECONDARY_WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: SECONDARY_WALLET.address,
      data: "0x",
      value: 0,
      nonce: reservationB.nonce + 2,
      gasLimit: 21_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    await createManagedStore(
      database.client,
      eligibilitySnapshotFor(initialA)
    ).captureEscapedSignedArtifact(
      initialA.recordID,
      initialA.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(
        claimedA,
        envelope,
        claimedA.contestedNonceBurnClaim!.signerInvocationID
      ),
      appendSignerQuarantine(
        undefined,
        claimedA.reservedNonce!,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "wrong-sender"
      )[0]
    )
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundaryB, { outcome: "nonce-consumed" })
      ),
      "acknowledged"
    )
    await commit(database.client)
    const resolvedB = (await database.store.get(initialB.recordID))!
    assert.equal(resolvedB.activeSignerInvocationID, undefined)
    assert.equal(resolvedB.reservedNonce?.nonce, reservationB.nonce)

    // The worker that observed lane B's signer return captures the bytes
    // with the wrong-nonce quarantine it derived.
    const completedB = wrongNonceCompletion(
      boundaryB,
      envelope,
      10_200,
      "Invalid initial signed envelope returned after a concurrent outbox transition"
    )
    const managedB = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initialB)
    )
    const challengeCapture = () =>
      managedB.captureEscapedSignedArtifact(
        initialB.recordID,
        initialB.canonicalProvenance.provenanceFingerprint,
        completedB.unexpectedSignedArtifacts![0],
        completedB.signerQuarantines![0]
      )
    const durableB = await challengeCapture()
    assert.equal(durableB.status, "quarantined")
    assert.equal(durableB.activeSignerInvocationID, undefined)
    assert.deepEqual(
      durableB.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["wrong-nonce"]
    )
    // The envelope stays journaled once, under lane A's burn, with one guard
    // on its actual nonce. Lane B's response is recorded under the
    // invocation and reservation the nonce-consumed resolution names.
    const evidence = async () => ({
      journal: (
        await database.client.query(
          `SELECT encode(record_id, 'hex') AS record
             FROM p2tr_signature_fraud_challenge_escaped_envelope`
        )
      ).rows,
      guards: (
        await database.client.query<{ count: string }>(
          `SELECT count(*)::text AS count
             FROM p2tr_signature_fraud_challenge_nonce_guard
            WHERE sender = decode($1, 'hex')
              AND transaction_nonce = $2`,
          [SECONDARY_WALLET.address.slice(2), reservationB.nonce + 2]
        )
      ).rows[0].count,
      responses: await signerResponses(database.client, envelope),
      reservations: (
        await database.client.query(
          `SELECT encode(expected_reservation_id, 'hex') AS reservation
             FROM p2tr_signature_fraud_challenge_signer_response
            WHERE record_id = decode($1, 'hex')`,
          [initialB.recordID.slice(2)]
        )
      ).rows,
      alerts: (
        await database.client.query(
          `SELECT code
             FROM p2tr_signature_fraud_challenge_critical_alert
            WHERE record_id = decode($1, 'hex')
            ORDER BY code`,
          [initialB.recordID.slice(2)]
        )
      ).rows,
    })
    const committed = await evidence()
    assert.deepEqual(committed, {
      journal: [{ record: initialA.recordID.slice(2) }],
      guards: "1",
      responses: [
        {
          invocation:
            claimedA.contestedNonceBurnClaim!.signerInvocationID.slice(2),
          record: initialA.recordID.slice(2),
          burn: true,
          lane: "lane-a",
          reason: "wrong-sender",
        },
        {
          invocation: boundaryB
            .activeSignerInvocationID!.slice(2)
            .toLowerCase(),
          record: initialB.recordID.slice(2),
          burn: false,
          lane: "lane-b",
          reason: "wrong-nonce",
        },
      ],
      reservations: [
        {
          reservation: reservationB.reservationID
            .toPrefixedString()
            .slice(2)
            .toLowerCase(),
        },
      ],
      alerts: [
        { code: "escaped-signed-envelope-captured" },
        { code: "signed-state-quarantined" },
      ],
    })

    // No invocation the resolution does not name can answer the boundary.
    await begin(database.client)
    await assert.rejects(
      database.client.query(
        `INSERT INTO p2tr_signature_fraud_challenge_signer_response (
            signer_invocation_id, transaction_hash, record_id,
            contested_nonce_burn, expected_reservation_id, signer_quarantine_id,
            captured_at_unix_ms
         )
         SELECT $1, $2, $3, false, $4, signer_quarantine_id, 10300
           FROM p2tr_signature_fraud_challenge_signer_quarantine
          WHERE signer_lane_id = 'lane-b'`,
        [
          hexBuffer(`0x${"e7".repeat(32)}`),
          hexBuffer(utils.keccak256(envelope)),
          hexBuffer(initialB.recordID),
          hexBuffer(reservationB.reservationID.toPrefixedString()),
        ]
      ),
      /challenge signer response does not match its active signer boundary/
    )
    await database.client.query("ROLLBACK")

    // An exact retry finds lane B's own response to the bytes and changes
    // nothing.
    const repeated = await challengeCapture()
    assert.equal(repeated.version, durableB.version)
    assert.deepEqual(await evidence(), committed)
    await database.client.end()
  }
)

postgresTest(
  "journals a challenge response under the lane quarantine its record's burn recorded",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 271)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    // The burn signer pays the router at the reserved nonce, and the lane is
    // quarantined for it.
    const burnResponse = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: ROUTER_ADDRESS,
      data: "0x",
      value: 0,
      nonce: reservation.nonce,
      gasLimit: 21_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    const burned = await managed.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(claimed, burnResponse, claim.signerInvocationID),
      appendSignerQuarantine(
        undefined,
        reservation,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "malformed-signed-envelope"
      )[0]
    )
    const [laneQuarantine] = burned.signerQuarantines!

    // The original challenge signer then answers at a later nonce. The claim
    // moved the record on, so the worker's completing swap is stale, and it
    // captures the bytes with the wrong-nonce quarantine it derived, which the
    // lane can no longer gain.
    const challengeResponse = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: WALLET.address,
      data: "0x",
      value: 0,
      nonce: reservation.nonce + 2,
      gasLimit: 21_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const completed = wrongNonceCompletion(
      boundary,
      challengeResponse,
      10_200,
      "Invalid initial signed envelope returned after a concurrent outbox transition"
    )
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        boundary.recordID,
        boundary.version,
        completed
      ),
      false
    )
    await database.client.query("ROLLBACK")
    const lostSwapCapture = (
      store: PostgresP2TRSignatureFraudChallengeOutboxStore
    ) =>
      store.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        completed.unexpectedSignedArtifacts![0],
        completed.signerQuarantines![0]
      )

    // An authenticated signed resolution of the boundary that names other
    // bytes still refuses these.
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, { outcome: "signed" })
      ),
      "acknowledged"
    )
    await assert.rejects(
      lostSwapCapture(database.store),
      /Escaped signed artifact does not match the authenticated orphan resolution/
    )
    await database.client.query("ROLLBACK")

    // The lane's quarantine describes the burn's fault, so it cannot classify
    // the challenge's bytes; nor can a quarantine derived for another
    // reservation, or a wrong-lane reason that misstates how they left the
    // lane. Each refusal leaves the challenge's boundary open.
    const misclassifiedCapture = (
      quarantine: P2TRSignatureFraudSignerQuarantine
    ) =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        completed.unexpectedSignedArtifacts![0],
        quarantine
      )
    await assert.rejects(
      misclassifiedCapture(laneQuarantine),
      /Escaped wrong-lane envelope lacks signer quarantine evidence/
    )
    await assert.rejects(
      misclassifiedCapture({
        ...completed.signerQuarantines![0],
        reservationID: `0x${"ab".repeat(32)}`,
      }),
      /Escaped wrong-lane envelope lacks signer quarantine evidence/
    )
    await assert.rejects(
      misclassifiedCapture(
        appendSignerQuarantine(
          undefined,
          reservation,
          10_200,
          "Invalid initial signed envelope returned after a concurrent outbox transition",
          "wrong-sender"
        )[0]
      ),
      /Escaped wrong-lane envelope does not match its signer quarantine reason/
    )
    assert.equal(
      (await database.store.get(initial.recordID))!
        .activeSignerInvocationStartedAtUnixMs,
      boundary.activeSignerInvocationStartedAtUnixMs
    )

    // Correctly classified, the same bytes complete the boundary under the
    // same lane quarantine.
    const durable = await lostSwapCapture(managed)
    assert.equal(durable.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(
      durable.signerInvocationID?.toLowerCase(),
      boundary.activeSignerInvocationID!.toLowerCase()
    )
    assert.deepEqual(durable.contestedNonceBurnClaim, claim)
    assert.deepEqual(
      durable.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["malformed-signed-envelope"]
    )
    // The challenge's bytes are journaled under the record, backed by the
    // lane's one quarantine, with their actual nonce guarded.
    const escaped = await database.client.query(
      `SELECT encode(envelope.record_id, 'hex') AS record,
              envelope.contested_nonce_burn_invocation_id IS NULL AS challenge,
              quarantine.quarantine_reason AS reason,
              EXISTS (
                  SELECT 1
                    FROM p2tr_signature_fraud_challenge_nonce_guard guard
                   WHERE guard.nonce_guard_id = envelope.actual_nonce_guard_id
                     AND guard.transaction_nonce = $2
              ) AS guarded
         FROM p2tr_signature_fraud_challenge_escaped_envelope envelope
         JOIN p2tr_signature_fraud_challenge_signer_quarantine quarantine
           ON quarantine.signer_quarantine_id = envelope.signer_quarantine_id
        WHERE envelope.transaction_hash = decode($1, 'hex')`,
      [utils.keccak256(challengeResponse).slice(2), reservation.nonce + 2]
    )
    assert.deepEqual(escaped.rows, [
      {
        record: initial.recordID.slice(2),
        challenge: true,
        reason: "malformed-signed-envelope",
        guarded: true,
      },
    ])
    const alerts = await database.client.query(
      `SELECT code
         FROM p2tr_signature_fraud_challenge_critical_alert
        WHERE record_id = decode($1, 'hex')
        ORDER BY code`,
      [initial.recordID.slice(2)]
    )
    assert.deepEqual(alerts.rows, [
      { code: "escaped-signed-envelope-captured" },
      { code: "late-signed-artifact-captured" },
      { code: "signed-state-quarantined" },
    ])
    await database.client.end()
  }
)

postgresTest(
  "journals a wrong-chain challenge response under the lane quarantine its record's burn recorded",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 281)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    // The burn signer pays the router at the reserved nonce, and the lane is
    // quarantined for it.
    const burnResponse = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: ROUTER_ADDRESS,
      data: "0x",
      value: 0,
      nonce: reservation.nonce,
      gasLimit: 21_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    await managed.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(claimed, burnResponse, claim.signerInvocationID),
      appendSignerQuarantine(
        undefined,
        reservation,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "malformed-signed-envelope"
      )[0]
    )

    // The original challenge signer then answers at its reserved nonce on
    // another chain, with an echo naming another invocation. The claim moved
    // the record on, so the worker's completing swap is stale, and it captures
    // the bytes under the quarantine it derived.
    const challengeResponse = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID + 1,
      to: ROUTER_ADDRESS,
      data: "0x",
      value: 0,
      nonce: reservation.nonce,
      gasLimit: 21_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const reason =
      "Wrong-invocation signed envelope returned after a concurrent outbox transition: signer served another invocation request"
    const challengeCapture = (
      reasonCode: P2TRSignatureFraudSignerQuarantine["reasonCode"]
    ) =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        {
          ...invalidBurnArtifact(claimed, challengeResponse),
          capturedAtUnixMs: 10_200,
          reason,
        },
        appendSignerQuarantine(
          undefined,
          reservation,
          10_200,
          reason,
          reasonCode
        )[0]
      )

    // An echo that names another invocation does not say how the bytes left
    // the lane, so it completes nothing.
    await assert.rejects(
      challengeCapture("wrong-signer-invocation-request"),
      /Escaped wrong-lane envelope lacks signer quarantine evidence/
    )
    assert.equal(
      (await database.store.get(initial.recordID))!
        .activeSignerInvocationStartedAtUnixMs,
      boundary.activeSignerInvocationStartedAtUnixMs
    )

    // The envelope's own chain does, and completes the boundary under the
    // lane's one quarantine.
    const durable = await challengeCapture("wrong-chain")
    assert.equal(durable.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(
      durable.signerInvocationID?.toLowerCase(),
      boundary.activeSignerInvocationID!.toLowerCase()
    )
    assert.deepEqual(durable.contestedNonceBurnClaim, claim)
    assert.deepEqual(
      durable.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["malformed-signed-envelope"]
    )
    // Both signed envelopes are journaled under the record: the burn's at the
    // reserved nonce, and the challenge's as an escaped envelope whose nonce
    // is guarded on the chain it was signed for.
    const journaled = await database.client.query(
      `SELECT encode(transaction_hash, 'hex') AS hash,
              contested_nonce_burn_invocation_id IS NOT NULL AS burn
         FROM p2tr_signature_fraud_challenge_late_signed_artifact
        WHERE record_id = decode($1, 'hex')`,
      [initial.recordID.slice(2)]
    )
    assert.deepEqual(journaled.rows, [
      { hash: utils.keccak256(burnResponse).slice(2), burn: true },
    ])
    const escaped = await database.client.query(
      `SELECT encode(envelope.record_id, 'hex') AS record,
              envelope.contested_nonce_burn_invocation_id IS NULL AS challenge,
              envelope.actual_chain_id::text AS "actualChainID",
              quarantine.quarantine_reason AS reason,
              guard.chain_id::text AS "guardChainID",
              guard.transaction_nonce::text AS "guardNonce",
              encode(guard.sender, 'hex') AS "guardSender"
         FROM p2tr_signature_fraud_challenge_escaped_envelope envelope
         JOIN p2tr_signature_fraud_challenge_signer_quarantine quarantine
           ON quarantine.signer_quarantine_id = envelope.signer_quarantine_id
         JOIN p2tr_signature_fraud_challenge_nonce_guard guard
           ON guard.nonce_guard_id = envelope.actual_nonce_guard_id
        WHERE envelope.transaction_hash = decode($1, 'hex')`,
      [utils.keccak256(challengeResponse).slice(2)]
    )
    assert.deepEqual(escaped.rows, [
      {
        record: initial.recordID.slice(2),
        challenge: true,
        actualChainID: String(CHAIN_ID + 1),
        reason: "malformed-signed-envelope",
        guardChainID: String(CHAIN_ID + 1),
        guardNonce: String(reservation.nonce),
        guardSender: WALLET.address.slice(2).toLowerCase(),
      },
    ])
    await database.client.end()
  }
)

postgresTest(
  "records a challenge response whose bytes another record's burn journaled after its swap was lost",
  async () => {
    const { database, initialA, boundaryA, initialB, boundaryB } =
      await twoLaneOrphanedBoundaries(272, 273)
    const claimedA = await claimContestedNonceBurn(database, boundaryA)
    const claimedB = await claimContestedNonceBurn(
      database,
      boundaryB,
      `0x${"e6".repeat(32)}`
    )
    // Lane B's sender at a later nonce: the wrong sender for lane A's burn
    // signer, which returns it first, and the wrong nonce for lane B's
    // challenge signer, which returns it once lane B's claim has made its
    // completing swap stale.
    const reservationB = boundaryB.reservedNonce!
    const envelope = await SECONDARY_WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: SECONDARY_WALLET.address,
      data: "0x",
      value: 0,
      nonce: reservationB.nonce + 2,
      gasLimit: 21_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    await createManagedStore(
      database.client,
      eligibilitySnapshotFor(initialA)
    ).captureEscapedSignedArtifact(
      initialA.recordID,
      initialA.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(
        claimedA,
        envelope,
        claimedA.contestedNonceBurnClaim!.signerInvocationID
      ),
      appendSignerQuarantine(
        undefined,
        claimedA.reservedNonce!,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "wrong-sender"
      )[0]
    )
    const completedB = wrongNonceCompletion(
      boundaryB,
      envelope,
      10_200,
      "Invalid initial signed envelope returned after a concurrent outbox transition"
    )
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(
        boundaryB.recordID,
        boundaryB.version,
        completedB
      ),
      false
    )
    await database.client.query("ROLLBACK")
    const lostSwapCapture = (
      store: PostgresP2TRSignatureFraudChallengeOutboxStore
    ) =>
      store.captureEscapedSignedArtifact(
        initialB.recordID,
        initialB.canonicalProvenance.provenanceFingerprint,
        completedB.unexpectedSignedArtifacts![0],
        completedB.signerQuarantines![0]
      )

    // An authenticated signed resolution of lane B's boundary that names
    // other bytes still refuses these.
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundaryB, { outcome: "signed" })
      ),
      "acknowledged"
    )
    await assert.rejects(
      lostSwapCapture(database.store),
      /Escaped signed artifact does not match the authenticated orphan resolution/
    )
    await database.client.query("ROLLBACK")

    const durableB = await lostSwapCapture(
      createManagedStore(database.client, eligibilitySnapshotFor(initialB))
    )
    assert.equal(durableB.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.deepEqual(
      durableB.contestedNonceBurnClaim,
      claimedB.contestedNonceBurnClaim
    )
    assert.deepEqual(
      durableB.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["wrong-nonce"]
    )
    // The envelope stays journaled once, under lane A's burn, with one guard
    // on its actual nonce, and lane B's challenge invocation records that it
    // returned it too, which stands as lane B's evidence for its alert.
    const escaped = await database.client.query(
      `SELECT encode(record_id, 'hex') AS record
         FROM p2tr_signature_fraud_challenge_escaped_envelope`
    )
    assert.deepEqual(escaped.rows, [{ record: initialA.recordID.slice(2) }])
    const guards = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_nonce_guard
        WHERE sender = decode($1, 'hex')
          AND transaction_nonce = $2`,
      [SECONDARY_WALLET.address.slice(2), reservationB.nonce + 2]
    )
    assert.equal(guards.rows[0].count, "1")
    assert.deepEqual(await signerResponses(database.client, envelope), [
      {
        invocation:
          claimedA.contestedNonceBurnClaim!.signerInvocationID.slice(2),
        record: initialA.recordID.slice(2),
        burn: true,
        lane: "lane-a",
        reason: "wrong-sender",
      },
      {
        invocation: boundaryB.activeSignerInvocationID!.slice(2).toLowerCase(),
        record: initialB.recordID.slice(2),
        burn: false,
        lane: "lane-b",
        reason: "wrong-nonce",
      },
    ])
    const alerts = await database.client.query(
      `SELECT code
         FROM p2tr_signature_fraud_challenge_critical_alert
        WHERE record_id = decode($1, 'hex')
        ORDER BY code`,
      [initialB.recordID.slice(2)]
    )
    assert.deepEqual(alerts.rows, [
      { code: "escaped-signed-envelope-captured" },
      { code: "signed-state-quarantined" },
    ])
    await database.client.end()
  }
)

postgresTest(
  "replays a challenge response whose oversized bytes another record's burn journaled",
  async () => {
    const { database, initialA, boundaryA, initialB, boundaryB } =
      await twoLaneOrphanedBoundaries(283, 284)
    const claimedA = await claimContestedNonceBurn(database, boundaryA)
    const claimedB = await claimContestedNonceBurn(
      database,
      boundaryB,
      `0x${"e6".repeat(32)}`
    )
    // Lane B's sender at a later nonce, with calldata beyond the forensic
    // bound: the wrong sender for lane A's burn signer, which returns it
    // first, and the wrong nonce for lane B's challenge signer, which returns
    // it once lane B's claim has made its completing swap stale. Only the
    // envelope's authenticated metadata is journaled.
    const reservationB = boundaryB.reservedNonce!
    const envelope = await SECONDARY_WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: SECONDARY_WALLET.address,
      data: `0x${"ab".repeat(5_000)}`,
      value: 0,
      nonce: reservationB.nonce + 2,
      gasLimit: 200_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    await createManagedStore(
      database.client,
      eligibilitySnapshotFor(initialA)
    ).captureEscapedSignedArtifact(
      initialA.recordID,
      initialA.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(
        claimedA,
        envelope,
        claimedA.contestedNonceBurnClaim!.signerInvocationID
      ),
      appendSignerQuarantine(
        undefined,
        claimedA.reservedNonce!,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "wrong-sender"
      )[0]
    )
    const completedB = wrongNonceCompletion(
      boundaryB,
      envelope,
      10_200,
      "Invalid initial signed envelope returned after a concurrent outbox transition"
    )
    const managedB = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initialB)
    )
    const challengeCapture = () =>
      managedB.captureEscapedSignedArtifact(
        initialB.recordID,
        initialB.canonicalProvenance.provenanceFingerprint,
        completedB.unexpectedSignedArtifacts![0],
        completedB.signerQuarantines![0]
      )
    const durableB = await challengeCapture()
    assert.equal(durableB.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(
      durableB.signerInvocationID?.toLowerCase(),
      boundaryB.activeSignerInvocationID!.toLowerCase()
    )
    assert.deepEqual(
      durableB.contestedNonceBurnClaim,
      claimedB.contestedNonceBurnClaim
    )
    assert.equal(durableB.unexpectedSignedArtifacts?.length ?? 0, 0)
    assert.deepEqual(
      durableB.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["wrong-nonce"]
    )
    // The envelope stays journaled once, as metadata under lane A's burn, with
    // one guard on its actual nonce, and each invocation that returned it
    // records that it did.
    const evidence = async () => ({
      journal: (
        await database.client.query(
          `SELECT encode(record_id, 'hex') AS record,
                  payload_omitted_for_size AS omitted
             FROM p2tr_signature_fraud_challenge_escaped_envelope
            WHERE transaction_hash = decode($1, 'hex')`,
          [utils.keccak256(envelope).slice(2)]
        )
      ).rows,
      guards: (
        await database.client.query<{ count: string }>(
          `SELECT count(*)::text AS count
             FROM p2tr_signature_fraud_challenge_nonce_guard
            WHERE sender = decode($1, 'hex')
              AND transaction_nonce = $2`,
          [SECONDARY_WALLET.address.slice(2), reservationB.nonce + 2]
        )
      ).rows[0].count,
      responses: await signerResponses(database.client, envelope),
    })
    const committed = await evidence()
    assert.deepEqual(committed, {
      journal: [{ record: initialA.recordID.slice(2), omitted: true }],
      guards: "1",
      responses: [
        {
          invocation:
            claimedA.contestedNonceBurnClaim!.signerInvocationID.slice(2),
          record: initialA.recordID.slice(2),
          burn: true,
          lane: "lane-a",
          reason: "wrong-sender",
        },
        {
          invocation: boundaryB
            .activeSignerInvocationID!.slice(2)
            .toLowerCase(),
          record: initialB.recordID.slice(2),
          burn: false,
          lane: "lane-b",
          reason: "wrong-nonce",
        },
      ],
    })

    // An exact retry finds lane B's own response to the bytes and changes
    // nothing.
    const repeated = await challengeCapture()
    assert.equal(repeated.version, durableB.version)
    assert.deepEqual(await evidence(), committed)
    // Evidence that misclassifies them is still refused.
    await assert.rejects(
      managedB.captureEscapedSignedArtifact(
        initialB.recordID,
        initialB.canonicalProvenance.provenanceFingerprint,
        completedB.unexpectedSignedArtifacts![0],
        appendSignerQuarantine(
          undefined,
          reservationB,
          10_200,
          "Invalid initial signed envelope returned after a concurrent outbox transition",
          "wrong-sender"
        )[0]
      ),
      /Escaped wrong-lane envelope does not match its signer quarantine reason/
    )
    assert.equal(
      (await database.store.get(initialB.recordID))!.version,
      durableB.version
    )
    assert.deepEqual(await evidence(), committed)
    await database.client.end()
  }
)

postgresTest(
  "records a challenge response whose bytes another lane's burn journaled at its own reserved nonce",
  async () => {
    const { database, initialA, boundaryA, initialB, boundaryB } =
      await twoLaneOrphanedBoundaries(275, 276)
    const claimedA = await claimContestedNonceBurn(database, boundaryA)
    const claimedB = await claimContestedNonceBurn(
      database,
      boundaryB,
      `0x${"e6".repeat(32)}`
    )
    // Lane A's burn signer moves value at lane A's reserved nonce: an invalid
    // burn journaled as a late artifact under lane A's record. Lane B's
    // challenge signer returns the same bytes, from the wrong sender for lane
    // B, once lane B's claim has made its completing swap stale.
    const reservationA = boundaryA.reservedNonce!
    const reservationB = boundaryB.reservedNonce!
    const envelope = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: WALLET.address,
      data: "0x",
      value: 1,
      nonce: reservationA.nonce,
      gasLimit: 21_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    await createManagedStore(
      database.client,
      eligibilitySnapshotFor(initialA)
    ).captureEscapedSignedArtifact(
      initialA.recordID,
      initialA.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(
        claimedA,
        envelope,
        claimedA.contestedNonceBurnClaim!.signerInvocationID
      ),
      appendSignerQuarantine(
        undefined,
        reservationA,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "malformed-signed-envelope"
      )[0]
    )
    const reason =
      "Invalid initial signed envelope returned after a concurrent outbox transition"
    const durableB = await createManagedStore(
      database.client,
      eligibilitySnapshotFor(initialB)
    ).captureEscapedSignedArtifact(
      initialB.recordID,
      initialB.canonicalProvenance.provenanceFingerprint,
      {
        ...invalidBurnArtifact(claimedB, envelope),
        capturedAtUnixMs: 10_200,
        reason,
      },
      appendSignerQuarantine(
        undefined,
        reservationB,
        10_200,
        reason,
        "wrong-sender"
      )[0]
    )

    // Lane B's capture commits its receipt, its cleared marker and its alert
    // together, under its retained claim and its own wrong-sender quarantine.
    assert.equal(durableB.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(
      durableB.signerInvocationID?.toLowerCase(),
      boundaryB.activeSignerInvocationID!.toLowerCase()
    )
    assert.deepEqual(
      durableB.contestedNonceBurnClaim,
      claimedB.contestedNonceBurnClaim
    )
    assert.deepEqual(
      durableB.signerQuarantines?.map((quarantine) => quarantine.reasonCode),
      ["wrong-sender"]
    )
    // The bytes stay journaled once, as lane A's late artifact, with lane A's
    // reservation as the one live guard on their nonce.
    const late = await database.client.query(
      `SELECT encode(record_id, 'hex') AS record
         FROM p2tr_signature_fraud_challenge_late_signed_artifact`
    )
    assert.deepEqual(late.rows, [{ record: initialA.recordID.slice(2) }])
    const escaped = await database.client.query(
      `SELECT 1 FROM p2tr_signature_fraud_challenge_escaped_envelope`
    )
    assert.equal(escaped.rows.length, 0)
    const guards = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_nonce_guard
        WHERE sender = decode($1, 'hex')
          AND transaction_nonce = $2
          AND voided_before_sign_at_unix_ms IS NULL`,
      [WALLET.address.slice(2), reservationA.nonce]
    )
    assert.equal(guards.rows[0].count, "1")
    assert.deepEqual(await signerResponses(database.client, envelope), [
      {
        invocation:
          claimedA.contestedNonceBurnClaim!.signerInvocationID.slice(2),
        record: initialA.recordID.slice(2),
        burn: true,
        lane: "lane-a",
        reason: "malformed-signed-envelope",
      },
      {
        invocation: boundaryB.activeSignerInvocationID!.slice(2).toLowerCase(),
        record: initialB.recordID.slice(2),
        burn: false,
        lane: "lane-b",
        reason: "wrong-sender",
      },
    ])
    const alerts = await database.client.query(
      `SELECT code
         FROM p2tr_signature_fraud_challenge_critical_alert
        WHERE record_id = decode($1, 'hex')
        ORDER BY code`,
      [initialB.recordID.slice(2)]
    )
    assert.deepEqual(alerts.rows, [
      { code: "escaped-signed-envelope-captured" },
      { code: "signed-state-quarantined" },
    ])
    await database.client.end()
  }
)

postgresTest(
  "refuses an escaped-envelope alert for a challenge response that never left its lane",
  async () => {
    const { database, initialA, boundaryA, initialB, boundaryB } =
      await twoLaneOrphanedBoundaries(279, 280)
    const claimedA = await claimContestedNonceBurn(database, boundaryA)
    const claimedB = await claimContestedNonceBurn(
      database,
      boundaryB,
      `0x${"e6".repeat(32)}`
    )
    // Lane B's sender pays the router at lane B's reserved nonce. Lane A's
    // burn signer returns those bytes first, the wrong sender for lane A, so
    // they are journaled as an escaped envelope under lane A's record. Lane
    // B's burn signer returns them too, which quarantines lane B.
    const reservationB = boundaryB.reservedNonce!
    const envelope = await SECONDARY_WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: ROUTER_ADDRESS,
      data: "0x",
      value: 0,
      nonce: reservationB.nonce,
      gasLimit: 21_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    for (const [initial, claimed, reasonCode] of [
      [initialA, claimedA, "wrong-sender"],
      [initialB, claimedB, "malformed-signed-envelope"],
    ] as const) {
      await createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      ).captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        invalidBurnArtifact(
          claimed,
          envelope,
          claimed.contestedNonceBurnClaim!.signerInvocationID
        ),
        appendSignerQuarantine(
          undefined,
          claimed.reservedNonce!,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          reasonCode
        )[0]
      )
    }

    // A direct writer records lane B's challenge invocation as returning the
    // same bytes. They sit at lane B's own reserved nonce, so that response
    // backs no escaped-envelope alert for lane B.
    await begin(database.client)
    await database.client.query(
      `INSERT INTO p2tr_signature_fraud_challenge_signer_response (
          signer_invocation_id, transaction_hash, record_id,
          contested_nonce_burn, expected_reservation_id, signer_quarantine_id,
          captured_at_unix_ms
       )
       SELECT $1, $2, $3, false, $4, signer_quarantine_id, 10200
         FROM p2tr_signature_fraud_challenge_signer_quarantine
        WHERE signer_lane_id = 'lane-b'`,
      [
        hexBuffer(boundaryB.activeSignerInvocationID!),
        hexBuffer(utils.keccak256(envelope)),
        hexBuffer(initialB.recordID),
        hexBuffer(reservationB.reservationID.toPrefixedString()),
      ]
    )
    await assert.rejects(
      database.store.saveCriticalAlert({
        code: "escaped-signed-envelope-captured",
        seriesID: initialB.seriesID,
        recordID: initialB.recordID,
        generation: initialB.generation,
        activationBlocking: true,
        createdAtUnixMs: 10_200,
        detail: "Challenge signer returned bytes journaled under another lane",
      }),
      /escaped signer alert requires an immutable wrong-lane envelope/
    )
    await database.client.query("ROLLBACK")
    await database.client.end()
  }
)

postgresTest(
  "settles a revert of bytes another lane journaled through the settled record's own burn response",
  async () => {
    const { database, initialA, boundaryA, initialB, boundaryB } =
      await twoLaneOrphanedBoundaries(293, 294)
    const claimedA = await claimContestedNonceBurn(database, boundaryA)
    const burnInvocationB = `0x${"e6".repeat(32)}`
    const claimedB = await claimContestedNonceBurn(
      database,
      boundaryB,
      burnInvocationB
    )
    // Lane B's sender pays the router at lane B's reserved nonce. Lane A's
    // burn signer returns those bytes first, the wrong sender for lane A, so
    // they are journaled as an escaped envelope under lane A's record. Lane
    // B's burn signer returns them too, which quarantines lane B.
    const reservationB = boundaryB.reservedNonce!
    const envelope = await SECONDARY_WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: ROUTER_ADDRESS,
      data: "0x",
      value: 0,
      nonce: reservationB.nonce,
      gasLimit: 21_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    for (const [initial, claimed, reasonCode] of [
      [initialA, claimedA, "wrong-sender"],
      [initialB, claimedB, "malformed-signed-envelope"],
    ] as const) {
      await createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      ).captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        invalidBurnArtifact(
          claimed,
          envelope,
          claimed.contestedNonceBurnClaim!.signerInvocationID
        ),
        appendSignerQuarantine(
          undefined,
          claimed.reservedNonce!,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          reasonCode
        )[0]
      )
    }

    // Those bytes reverted at finality and so consumed lane B's reserved
    // nonce. Independent evidence of that resolves lane B's original boundary,
    // and the finalized revert settles lane B's record.
    const envelopeHash = utils.keccak256(envelope).toLowerCase()
    const finalizedThrough = {
      blockNumber: 108,
      blockHash: `0x${"18".repeat(32)}`,
    }
    const observedHead = {
      blockNumber: 172,
      blockHash: `0x${"12".repeat(32)}`,
    }

    // Lane A's burn response names the same bytes under lane A's record and
    // reservation. They spend lane B's sender's nonce, not lane A's, so
    // PostgreSQL refuses a revert that would settle lane A's reservation
    // through that response.
    const reservationA = boundaryA.reservedNonce!
    await begin(database.client)
    await assert.rejects(
      database.client.query(
        `INSERT INTO p2tr_signature_fraud_challenge_nonce_disposition (
            nonce_disposition_id, record_id, generation, nonce_reservation_id,
            chain_id, signer_lane_id, signer_identity, sender,
            transaction_nonce, disposition_kind, transaction_hash,
            submitted_signer_invocation_id, transaction_receipt_status,
            transaction_block_hash, transaction_block_number,
            finalized_through_block_hash, finalized_through_block_number,
            router_challenge_present, evidence_digest, verified_at_unix_ms
         ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, 'finalized-reverted', $10,
            $11, false, $12, 100, $13, $14, false, $15, 20000
         )`,
        [
          hexBuffer(`0x${"cb".repeat(32)}`),
          hexBuffer(initialA.recordID),
          claimedA.generation,
          hexBuffer(reservationA.reservationID.toPrefixedString()),
          CHAIN_ID,
          reservationA.laneID,
          reservationA.signerIdentity,
          hexBuffer(reservationA.sender),
          reservationA.nonce,
          hexBuffer(envelopeHash),
          hexBuffer(claimedA.contestedNonceBurnClaim!.signerInvocationID),
          hexBuffer(`0x${"10".repeat(32)}`),
          hexBuffer(finalizedThrough.blockHash),
          finalizedThrough.blockNumber,
          hexBuffer(`0x${"cc".repeat(32)}`),
        ]
      ),
      /signer response disposition requires journaled bytes from its reserved sender and nonce/
    )
    await database.client.query("ROLLBACK")
    // Nor does the store's own lookup link that response: a revert of those
    // bytes would leave lane A's disposition naming no transaction lane A
    // submitted, which the disposition's shape refuses.
    const durableA = (await database.store.get(initialA.recordID))!
    const revertedA = attestedResolution({
      status: "terminal-reverted",
      observedHead,
      finalizedThrough,
      consensusFinalized: true,
      routerChallenge: {
        exists: false,
        challengeKey: initialA.intent.bridgeChallengeKey.toPrefixedString(),
        readAtBlock: finalizedThrough.blockNumber,
      },
      receipt: {
        transactionHash: envelopeHash,
        status: 0,
        blockNumber: 100,
        blockHash: `0x${"10".repeat(32)}`,
      },
    } as Omit<CanonicalResolution, "canonicalAttestations">)
    await begin(database.client)
    await assert.rejects(
      database.store.compareAndSwap(durableA.recordID, durableA.version, {
        ...durableA,
        version: durableA.version + 1,
        status: "generation-required",
        updatedAtUnixMs: 20_000,
        reconciliationAttempts: durableA.reconciliationAttempts + 1,
        lastReconciliationAtUnixMs: 20_000,
        finalNonceResolution: revertedA as never,
        generationDisposition: revertedA as never,
        lastResolutionStatus: "terminal-reverted",
      }),
      /violates check constraint "p2tr_signature_fraud_challenge_nonce_disposition_check2"/
    )
    await database.client.query("ROLLBACK")

    const managedB = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initialB)
    )
    assert.equal(
      await managedB.resolveOrphanedSignerBoundary(
        boundaryResolution(boundaryB, {
          outcome: "nonce-consumed",
          nonceConsumption: {
            chainID: CHAIN_ID,
            sender: SECONDARY_WALLET.address,
            transactionNonce: reservationB.nonce,
            finalizedAccountNonce: reservationB.nonce + 1,
            accountNonceReadAtBlock: finalizedThrough.blockNumber,
            consumingTransaction: {
              transactionHash: envelopeHash,
              sender: SECONDARY_WALLET.address,
              nonce: reservationB.nonce,
              blockNumber: 100,
              blockHash: `0x${"10".repeat(32)}`,
            },
            finalizedThrough,
            observedHead,
          },
        })
      ),
      "acknowledged"
    )
    const settled = await burnDispatcher(
      managedB,
      [
        burnSigner("lane-b", "signer-b", SECONDARY_WALLET.address, async () => {
          throw new Error("The burn signer is never called")
        }),
      ],
      attestedResolution({
        status: "terminal-reverted",
        observedHead,
        finalizedThrough,
        consensusFinalized: true,
        routerChallenge: {
          exists: false,
          challengeKey: initialB.intent.bridgeChallengeKey.toPrefixedString(),
          readAtBlock: finalizedThrough.blockNumber,
        },
        receipt: {
          transactionHash: envelopeHash,
          status: 0,
          blockNumber: 100,
          blockHash: `0x${"10".repeat(32)}`,
        },
      } as Omit<CanonicalResolution, "canonicalAttestations">),
      20_000
    ).reconcile(initialB.recordID)
    assert.equal(settled.lastResolutionStatus, "terminal-reverted")
    assert.equal(settled.status, "generation-required")

    // The bytes stay journaled under lane A's record, so the disposition names
    // lane B's own burn response at lane B's reservation as what it submitted.
    const disposition = await database.client.query(
      `SELECT disposition_kind AS kind,
              encode(transaction_hash, 'hex') AS hash,
              encode(nonce_reservation_id, 'hex') AS reservation,
              submitted_variant_sequence AS variant,
              encode(submitted_late_artifact_id, 'hex') AS late,
              encode(submitted_signer_invocation_id, 'hex') AS invocation
         FROM p2tr_signature_fraud_challenge_nonce_disposition
        WHERE record_id = decode($1, 'hex')`,
      [initialB.recordID.slice(2)]
    )
    assert.deepEqual(disposition.rows, [
      {
        kind: "finalized-reverted",
        hash: envelopeHash.slice(2),
        reservation: reservationB.reservationID
          .toPrefixedString()
          .slice(2)
          .toLowerCase(),
        variant: null,
        late: null,
        invocation: burnInvocationB.slice(2),
      },
    ])
    const escaped = await database.client.query(
      `SELECT encode(record_id, 'hex') AS record
         FROM p2tr_signature_fraud_challenge_escaped_envelope
        WHERE transaction_hash = decode($1, 'hex')`,
      [envelopeHash.slice(2)]
    )
    assert.deepEqual(escaped.rows, [{ record: initialA.recordID.slice(2) }])
    await database.client.end()
  }
)

postgresTest(
  "records a challenge response that returns the bytes its own record's burn journaled",
  async () => {
    for (const [journal, seed] of [
      ["late", 277],
      ["escaped", 278],
    ] as const) {
      const database = await createTestDatabase()
      const { initial, boundary } = await orphanedSignerBoundary(database, seed)
      const claimed = await claimContestedNonceBurn(database, boundary)
      const claim = claimed.contestedNonceBurnClaim!
      const reservation = boundary.reservedNonce!
      const managed = createManagedStore(
        database.client,
        eligibilitySnapshotFor(initial)
      )
      // The burn signer pays the router at the reserved nonce, a late
      // artifact, or spends a later nonce, an escaped envelope. Either way the
      // lane is quarantined for the record's own burn.
      const envelope = await WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: journal === "late" ? ROUTER_ADDRESS : WALLET.address,
        data: "0x",
        value: 0,
        nonce: journal === "late" ? reservation.nonce : reservation.nonce + 2,
        gasLimit: 21_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
      const reasonCode =
        journal === "late" ? "malformed-signed-envelope" : "wrong-nonce"
      const burnCapture = () =>
        managed.captureEscapedSignedArtifact(
          initial.recordID,
          initial.canonicalProvenance.provenanceFingerprint,
          invalidBurnArtifact(claimed, envelope, claim.signerInvocationID),
          appendSignerQuarantine(
            undefined,
            reservation,
            10_100,
            "Contested nonce burn signer returned an invalid burn",
            reasonCode
          )[0]
        )
      // The original challenge signer then returns the very same bytes, which
      // its caller classifies for the challenge's own reservation.
      const reason =
        "Invalid initial signed envelope returned after a concurrent outbox transition"
      const challengeCapture = () =>
        managed.captureEscapedSignedArtifact(
          initial.recordID,
          initial.canonicalProvenance.provenanceFingerprint,
          {
            ...invalidBurnArtifact(claimed, envelope),
            capturedAtUnixMs: 10_200,
            reason,
          },
          appendSignerQuarantine(
            undefined,
            reservation,
            10_200,
            reason,
            reasonCode
          )[0]
        )
      await burnCapture()
      if (journal === "escaped") {
        // The bytes left the lane, so the challenge's own evidence must say
        // how, as it must for bytes no capture journaled yet: a reason that is
        // not a wrong-lane one, a quarantine derived for another reservation,
        // or a wrong-lane reason that misstates how they left completes
        // nothing, and the challenge's boundary stays open.
        const misclassifiedCapture = (
          quarantine: P2TRSignatureFraudSignerQuarantine
        ) =>
          managed.captureEscapedSignedArtifact(
            initial.recordID,
            initial.canonicalProvenance.provenanceFingerprint,
            {
              ...invalidBurnArtifact(claimed, envelope),
              capturedAtUnixMs: 10_200,
              reason,
            },
            quarantine
          )
        const derived = (
          reasonCode: P2TRSignatureFraudSignerQuarantine["reasonCode"]
        ) =>
          appendSignerQuarantine(
            undefined,
            reservation,
            10_200,
            reason,
            reasonCode
          )[0]
        await assert.rejects(
          misclassifiedCapture(derived("malformed-signed-envelope")),
          /Escaped wrong-lane envelope lacks signer quarantine evidence/
        )
        await assert.rejects(
          misclassifiedCapture({
            ...derived("wrong-nonce"),
            reservationID: `0x${"ab".repeat(32)}`,
          }),
          /Escaped wrong-lane envelope lacks signer quarantine evidence/
        )
        await assert.rejects(
          misclassifiedCapture(derived("wrong-sender")),
          /Escaped wrong-lane envelope does not match its signer quarantine reason/
        )
        assert.equal(
          (await database.store.get(initial.recordID))!
            .activeSignerInvocationStartedAtUnixMs,
          boundary.activeSignerInvocationStartedAtUnixMs
        )
        assert.deepEqual(
          (await signerResponses(database.client, envelope)).map(
            ({ burn }) => burn
          ),
          [true]
        )
      }
      const completed = await challengeCapture()

      // The challenge's boundary completes, and the record keeps one copy of
      // the bytes, journaled once under the burn's response.
      assert.equal(completed.activeSignerInvocationStartedAtUnixMs, undefined)
      assert.equal(
        completed.signerInvocationID?.toLowerCase(),
        boundary.activeSignerInvocationID!.toLowerCase()
      )
      assert.deepEqual(completed.contestedNonceBurnClaim, claim)
      assert.deepEqual(
        completed.unexpectedSignedArtifacts?.map((artifact) =>
          artifact.preparedTransaction.transactionHash
            .toPrefixedString()
            .toLowerCase()
        ),
        [utils.keccak256(envelope)]
      )
      const journaled = async () =>
        (
          await database.client.query<{ record: string; burn: string }>(
            `SELECT encode(record_id, 'hex') AS record,
                    encode(contested_nonce_burn_invocation_id, 'hex') AS burn
               FROM p2tr_signature_fraud_challenge_late_signed_artifact
              WHERE transaction_hash = decode($1, 'hex')
             UNION ALL
             SELECT encode(record_id, 'hex') AS record,
                    encode(contested_nonce_burn_invocation_id, 'hex') AS burn
               FROM p2tr_signature_fraud_challenge_escaped_envelope
              WHERE transaction_hash = decode($1, 'hex')`,
            [utils.keccak256(envelope).slice(2)]
          )
        ).rows
      const expectedJournal = [
        {
          record: initial.recordID.slice(2),
          burn: claim.signerInvocationID.slice(2),
        },
      ]
      assert.deepEqual(await journaled(), expectedJournal)
      // Each invocation that returned the bytes records that it did, under
      // the lane's one quarantine.
      const responses = async () =>
        (await signerResponses(database.client, envelope))
          .map(({ invocation, burn, reason: quarantineReason }) => ({
            invocation,
            burn,
            reason: quarantineReason,
          }))
          .sort((left, right) => Number(right.burn) - Number(left.burn))
      const expectedResponses = [
        {
          invocation: claim.signerInvocationID.slice(2),
          burn: true,
          reason: reasonCode,
        },
        {
          invocation: boundary.activeSignerInvocationID!.slice(2).toLowerCase(),
          burn: false,
          reason: reasonCode,
        },
      ]
      assert.deepEqual(await responses(), expectedResponses)
      if (journal === "late") {
        // Bytes at the record's own reserved nonce never left its lane, so its
        // challenge's response to them backs no escaped-envelope alert.
        await begin(database.client)
        await assert.rejects(
          database.store.saveCriticalAlert({
            code: "escaped-signed-envelope-captured",
            seriesID: initial.seriesID,
            recordID: initial.recordID,
            generation: initial.generation,
            activationBlocking: true,
            createdAtUnixMs: 10_300,
            detail: reason,
          }),
          /escaped signer alert requires an immutable wrong-lane envelope/
        )
        await database.client.query("ROLLBACK")
      }

      // Repeating either capture changes nothing.
      await burnCapture()
      const repeated = await challengeCapture()
      assert.equal(repeated.version, completed.version)
      assert.deepEqual(await journaled(), expectedJournal)
      assert.deepEqual(await responses(), expectedResponses)
      await database.client.end()
    }
  }
)

postgresTest(
  "records a challenge response its own record's burn journaled once its nonce was consumed",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 289)
    const claimed = await claimContestedNonceBurn(database, boundary)
    const claim = claimed.contestedNonceBurnClaim!
    const reservation = boundary.reservedNonce!
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    // The burn signer spends a later nonce, which quarantines the lane, and
    // independent evidence then resolves the original boundary as
    // nonce-consumed while the claim is retained.
    const envelope = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: WALLET.address,
      data: "0x",
      value: 0,
      nonce: reservation.nonce + 2,
      gasLimit: 21_000,
      maxFeePerGas: 200,
      maxPriorityFeePerGas: 20,
    })
    await managed.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      invalidBurnArtifact(claimed, envelope, claim.signerInvocationID),
      appendSignerQuarantine(
        undefined,
        reservation,
        10_100,
        "Contested nonce burn signer returned an invalid burn",
        "wrong-nonce"
      )[0]
    )
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, { outcome: "nonce-consumed" })
      ),
      "acknowledged"
    )
    await commit(database.client)

    // The original challenge signer then returns the very same bytes.
    const reason =
      "Invalid initial signed envelope returned after a concurrent outbox transition"
    const challengeCapture = () =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        {
          ...invalidBurnArtifact(claimed, envelope),
          capturedAtUnixMs: 10_200,
          reason,
        },
        appendSignerQuarantine(
          undefined,
          reservation,
          10_200,
          reason,
          "wrong-nonce"
        )[0]
      )
    const captured = await challengeCapture()
    assert.equal(captured.activeSignerInvocationID, undefined)
    assert.deepEqual(captured.contestedNonceBurnClaim, claim)

    // Each invocation that returned the bytes records that it did, the
    // challenge's under the invocation the nonce-consumed resolution names,
    // and a repeated capture changes nothing.
    const responses = async () =>
      (await signerResponses(database.client, envelope))
        .map(({ invocation, burn }) => ({ invocation, burn }))
        .sort((left, right) => Number(right.burn) - Number(left.burn))
    const expectedResponses = [
      { invocation: claim.signerInvocationID.slice(2), burn: true },
      {
        invocation: boundary.activeSignerInvocationID!.slice(2).toLowerCase(),
        burn: false,
      },
    ]
    assert.deepEqual(await responses(), expectedResponses)
    const repeated = await challengeCapture()
    assert.equal(repeated.version, captured.version)
    assert.deepEqual(await responses(), expectedResponses)
    await database.client.end()
  }
)

postgresTest(
  "keeps a resolved burn record reconcilable when its provenance is rolled back",
  async () => {
    // A burn response is signer escape evidence wherever its bytes are kept:
    // in the record, only as bounded metadata, or under another record.
    for (const kept of ["record", "metadata", "another record"] as const) {
      const name = `bytes kept in ${kept}`
      const { database, initialA, boundaryA, initialB, boundaryB } =
        await twoLaneOrphanedBoundaries(256, 257)
      const claimedB = await claimContestedNonceBurn(
        database,
        boundaryB,
        `0x${"e4".repeat(32)}`
      )
      await begin(database.client)
      assert.equal(
        await database.store.resolveOrphanedSignerBoundary(
          boundaryResolution(boundaryB)
        ),
        "acknowledged",
        name
      )
      await commit(database.client)

      const reservationB = boundaryB.reservedNonce!
      const envelope =
        kept === "another record"
          ? await WALLET.signTransaction({
              type: 2,
              chainId: CHAIN_ID,
              to: WALLET.address,
              data: "0x",
              value: 1,
              nonce: boundaryA.reservedNonce!.nonce,
              gasLimit: 21_000,
              maxFeePerGas: 200,
              maxPriorityFeePerGas: 20,
            })
          : await SECONDARY_WALLET.signTransaction({
              type: 2,
              chainId: CHAIN_ID,
              to: ROUTER_ADDRESS,
              data: kept === "metadata" ? `0x${"ab".repeat(5_000)}` : "0x",
              value: 0,
              nonce: reservationB.nonce,
              gasLimit: 200_000,
              maxFeePerGas: 200,
              maxPriorityFeePerGas: 20,
            })
      const managed = createManagedStore(
        database.client,
        eligibilitySnapshotFor(initialB)
      )
      if (kept === "another record") {
        const claimedA = await claimContestedNonceBurn(database, boundaryA)
        await managed.captureEscapedSignedArtifact(
          initialA.recordID,
          initialA.canonicalProvenance.provenanceFingerprint,
          invalidBurnArtifact(
            claimedA,
            envelope,
            claimedA.contestedNonceBurnClaim!.signerInvocationID
          ),
          appendSignerQuarantine(
            undefined,
            claimedA.reservedNonce!,
            10_100,
            "Contested nonce burn signer returned an invalid burn",
            "malformed-signed-envelope"
          )[0]
        )
      }
      const captured = await managed.captureEscapedSignedArtifact(
        initialB.recordID,
        initialB.canonicalProvenance.provenanceFingerprint,
        invalidBurnArtifact(
          claimedB,
          envelope,
          claimedB.contestedNonceBurnClaim!.signerInvocationID
        ),
        appendSignerQuarantine(
          undefined,
          reservationB,
          10_100,
          "Contested nonce burn signer returned an invalid burn",
          kept === "another record"
            ? "wrong-sender"
            : "malformed-signed-envelope"
        )[0]
      )
      assert.equal(
        captured.unexpectedSignedArtifacts?.length ?? 0,
        kept === "record" ? 1 : 0,
        name
      )

      await begin(database.client)
      await database.store.invalidateCanonicalProvenance(
        invalidationEvidence(initialB)
      )
      await commit(database.client)
      assert.deepEqual(
        await invalidatedBurnRecord(database, initialB.recordID),
        {
          status: "provenance-invalidated-awaiting-reconciliation",
          burnInvocationID:
            claimedB.contestedNonceBurnClaim!.signerInvocationID,
          incidents: [
            { kind: "signer-boundary-active", blocking: true, open: true },
          ],
        },
        name
      )
      await database.client.end()
    }
  }
)

/** The invalidated record's status, retained burn and provenance incidents. */
async function invalidatedBurnRecord(database: TestDatabase, recordID: string) {
  const record = await database.client.query<{
    status: string
    burn_invocation_id: string
  }>(
    `SELECT status,
            coalesce(
              record_state -> 'contestedNonceBurnClaim',
              record_state -> 'contestedNonceBurn'
            ) ->> 'signerInvocationID' AS burn_invocation_id
       FROM p2tr_signature_fraud_challenge_outbox
      WHERE record_id = decode($1, 'hex')`,
    [recordID.slice(2)]
  )
  const incidents = await database.client.query(
    `SELECT incident.incident_kind AS kind,
            incident.activation_blocking AS blocking,
            NOT EXISTS (
                SELECT 1
                  FROM p2tr_signature_fraud_challenge_provenance_incident_resolution ir
                 WHERE ir.incident_id = incident.incident_id
            ) AS open
       FROM p2tr_signature_fraud_challenge_provenance_incident incident
       JOIN p2tr_signature_fraud_challenge_outbox o
         ON o.record_id = incident.record_id
        AND o.provenance_invalidation_id = incident.provenance_invalidation_id
      WHERE o.record_id = decode($1, 'hex')
      ORDER BY kind`,
    [recordID.slice(2)]
  )
  return {
    status: record.rows[0].status,
    burnInvocationID: record.rows[0].burn_invocation_id,
    incidents: incidents.rows,
  }
}

postgresTest(
  "records a provenance incident for a resolved boundary that keeps its burn",
  async () => {
    // A burn claim or signed burn outlives the original boundary's resolution
    // and stands for whatever its signer returned. A canonical rollback and an
    // activation manifest rotation both keep the record reconcilable behind
    // an activation-blocking incident, including once an invalid burn has
    // quarantined the record's signer.
    for (const [kept, invalidation] of (
      ["burn claim", "signed burn", "invalid burn"] as const
    ).flatMap((kept) =>
      (["canonical rollback", "manifest rotation"] as const).map(
        (invalidation) => [kept, invalidation] as const
      )
    )) {
      const name = `${kept} after a ${invalidation}`
      const { database, initialB, boundaryB } = await twoLaneOrphanedBoundaries(
        260,
        261
      )
      const claimedB = await claimContestedNonceBurn(
        database,
        boundaryB,
        `0x${"e5".repeat(32)}`
      )
      await begin(database.client)
      assert.equal(
        await database.store.resolveOrphanedSignerBoundary(
          boundaryResolution(boundaryB)
        ),
        "acknowledged",
        name
      )
      await commit(database.client)
      if (kept === "signed burn") {
        const resolved = (await database.store.get(initialB.recordID))!
        const rawTransaction = await SECONDARY_WALLET.signTransaction({
          type: 2,
          chainId: CHAIN_ID,
          to: SECONDARY_WALLET.address,
          data: "0x",
          value: 0,
          nonce: boundaryB.reservedNonce!.nonce,
          gasLimit: 21_000,
          maxFeePerGas: 200,
          maxPriorityFeePerGas: 20,
        })
        const parsed = utils.parseTransaction(rawTransaction)
        await begin(database.client)
        assert.equal(
          await database.store.compareAndSwap(
            resolved.recordID,
            resolved.version,
            {
              ...resolved,
              version: resolved.version + 1,
              updatedAtUnixMs: 10_500,
              contestedNonceBurnClaim: undefined,
              contestedNonceBurn: {
                transactionHash: parsed.hash!,
                rawTransaction,
                nonce: parsed.nonce,
                sender: SECONDARY_WALLET.address,
                maxFeePerGas: parsed.maxFeePerGas!.toString(),
                maxPriorityFeePerGas: parsed.maxPriorityFeePerGas!.toString(),
                signerInvocationID:
                  claimedB.contestedNonceBurnClaim!.signerInvocationID,
                signedAtUnixMs: 10_500,
              },
            }
          ),
          true,
          name
        )
        await commit(database.client)
      }
      // An invalid burn pays the router at the reserved nonce. Once captured,
      // its bytes are journaled under the lane quarantine they earn, which the
      // quarantined record then names.
      const invalidBurn = await SECONDARY_WALLET.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: ROUTER_ADDRESS,
        data: "0x",
        value: 0,
        nonce: boundaryB.reservedNonce!.nonce,
        gasLimit: 21_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
      if (kept === "invalid burn") {
        const captured = await createManagedStore(
          database.client,
          eligibilitySnapshotFor(initialB)
        ).captureEscapedSignedArtifact(
          initialB.recordID,
          initialB.canonicalProvenance.provenanceFingerprint,
          invalidBurnArtifact(
            claimedB,
            invalidBurn,
            claimedB.contestedNonceBurnClaim!.signerInvocationID
          ),
          appendSignerQuarantine(
            undefined,
            boundaryB.reservedNonce!,
            10_100,
            "Contested nonce burn signer returned an invalid burn",
            "malformed-signed-envelope"
          )[0]
        )
        assert.equal(captured.status, "quarantined", name)
      }

      if (invalidation === "canonical rollback") {
        await begin(database.client)
        await database.store.invalidateCanonicalProvenance(
          invalidationEvidence(initialB)
        )
        await commit(database.client)
      } else {
        await rotateActivationManifest(database, `0x${"f7".repeat(32)}`)
      }
      assert.deepEqual(
        await invalidatedBurnRecord(database, initialB.recordID),
        {
          status: "provenance-invalidated-awaiting-reconciliation",
          burnInvocationID:
            claimedB.contestedNonceBurnClaim!.signerInvocationID,
          incidents: [
            { kind: "signer-boundary-active", blocking: true, open: true },
          ],
        },
        name
      )
      if (kept === "invalid burn") {
        // The burn's receipt and its lane's quarantine outlive the
        // invalidation.
        assert.deepEqual(
          await signerResponses(database.client, invalidBurn),
          [
            {
              invocation: claimedB
                .contestedNonceBurnClaim!.signerInvocationID.slice(2)
                .toLowerCase(),
              record: initialB.recordID.slice(2),
              burn: true,
              lane: "lane-b",
              reason: "malformed-signed-envelope",
            },
          ],
          name
        )
        await begin(database.client)
        assert.equal(
          await database.store.isSignerQuarantined(CHAIN_ID, "signer-b"),
          true,
          name
        )
        await commit(database.client)
      }
      await database.client.end()
    }
  }
)

postgresTest(
  "converges overlapping captures of one envelope from two lanes' burn signers",
  async () => {
    for (const serializable of [false, true]) {
      const name = serializable ? "serializable" : "read committed"
      const { database, initialA, initialB } = await twoLaneOrphanedBoundaries(
        258,
        259
      )
      const secondClient = await openSchemaClient(database.schema)
      const observer = await openSchemaClient(database.schema)
      // A sender no lane is configured for is the wrong sender for both lanes,
      // so each lane journals the bytes as an escaped envelope, and neither
      // capture touches the other lane's rows before it reaches the journal.
      const outsider = new Wallet(`0x${"13".repeat(32)}`)
      const actualNonce = 9
      const envelope = await outsider.signTransaction({
        type: 2,
        chainId: CHAIN_ID,
        to: outsider.address,
        data: "0x",
        value: 0,
        nonce: actualNonce,
        gasLimit: 21_000,
        maxFeePerGas: 200,
        maxPriorityFeePerGas: 20,
      })
      // Lane A's capture holds its transaction open until lane B's capture of
      // the same bytes is waiting on it.
      let holdNextCommit = false
      let releaseA!: () => void
      const releasedA = new Promise<void>((resolve) => {
        releaseA = resolve
      })
      let heldA!: () => void
      const aHeld = new Promise<void>((resolve) => {
        heldA = resolve
      })
      const storeA = createManagedStore(
        database.client,
        eligibilitySnapshotFor(initialA),
        undefined,
        {
          serializable,
          beforeCommit: async () => {
            if (!holdNextCommit) return
            holdNextCommit = false
            heldA()
            await releasedA
          },
        }
      )
      const storeB = createManagedStore(
        secondClient,
        eligibilitySnapshotFor(initialB),
        undefined,
        { serializable }
      )
      let calledB!: () => void
      const bCalled = new Promise<void>((resolve) => {
        calledB = resolve
      })
      const signerA = burnSigner(
        LANE_ID,
        SIGNER_IDENTITY,
        WALLET.address,
        async () => {
          holdNextCommit = true
          return envelope
        }
      )
      const signerB = burnSigner(
        "lane-b",
        "signer-b",
        SECONDARY_WALLET.address,
        async () => {
          calledB()
          await aHeld
          return envelope
        }
      )
      const finishedEarly = (lane: string) => () => {
        throw new Error(
          `${lane}'s burn finished before the captures overlapped`
        )
      }
      // Lane B's burn is claimed and its signer called before lane A's burn
      // starts, so only the two captures overlap.
      const burnB = assert.rejects(
        burnDispatcher(storeB, [signerB]).burnContestedNonce(initialB.recordID),
        /does not spend exactly its reserved nonce on nothing/,
        name
      )
      await Promise.race([bCalled, burnB.then(finishedEarly("Lane B"))])
      const burnA = assert.rejects(
        burnDispatcher(storeA, [signerA]).burnContestedNonce(initialA.recordID),
        /does not spend exactly its reserved nonce on nothing/,
        name
      )
      await Promise.race([aHeld, burnA.then(finishedEarly("Lane A"))])
      let overlapped = false
      for (let poll = 0; poll < 250 && !overlapped; poll++) {
        const waiting = await observer.query<{ count: number }>(
          `SELECT count(*)::int AS count
             FROM pg_stat_activity
            WHERE datname = current_database()
              AND wait_event_type = 'Lock'`
        )
        overlapped = waiting.rows[0].count > 0
        if (!overlapped) await new Promise((resolve) => setTimeout(resolve, 20))
      }
      releaseA()
      await Promise.all([burnA, burnB])
      assert.equal(overlapped, true, name)

      // One envelope and one guard on its actual nonce; each burn invocation
      // records that it returned the envelope, under its own lane's
      // quarantine, and each signer was asked once.
      const escaped = await database.client.query(
        `SELECT encode(record_id, 'hex') AS record
           FROM p2tr_signature_fraud_challenge_escaped_envelope`
      )
      assert.deepEqual(
        escaped.rows,
        [{ record: initialA.recordID.slice(2) }],
        name
      )
      const guards = await database.client.query<{ count: string }>(
        `SELECT count(*)::text AS count
           FROM p2tr_signature_fraud_challenge_nonce_guard
          WHERE sender = decode($1, 'hex')
            AND transaction_nonce = $2`,
        [outsider.address.slice(2), actualNonce]
      )
      assert.equal(guards.rows[0].count, "1", name)
      assert.deepEqual(
        (await signerResponses(database.client, envelope)).map(
          ({ lane, reason, burn }) => ({ lane, reason, burn })
        ),
        [
          { lane: "lane-a", reason: "wrong-sender", burn: true },
          { lane: "lane-b", reason: "wrong-sender", burn: true },
        ],
        name
      )
      assert.equal(signerA.calls, 1, name)
      assert.equal(signerB.calls, 1, name)
      await secondClient.end()
      await observer.end()
      await database.client.end()
    }
  }
)

postgresTest(
  "replays grandfathered v4 signer-boundary evidence after migration 017",
  async () => {
    const database = await createTestDatabase(
      1_024,
      CHAIN_ID,
      signerConfiguration(),
      4
    )
    const { boundary } = await orphanedSignerBoundary(database, 209)
    const currentConsumption = boundaryResolution(boundary, {
      outcome: "nonce-consumed",
    }).nonceConsumption!
    const legacyResolution = legacyV4BoundaryResolution(boundary, {
      outcome: "nonce-consumed",
      nonceConsumption: {
        ...currentConsumption,
        observedHead: {
          blockNumber: 512,
          blockHash: currentConsumption.observedHead.blockHash,
        },
      },
    })

    await begin(database.client)
    await insertLegacyV4BoundaryResolution(database, legacyResolution)
    await commit(database.client)

    await database.client.query(
      await readFile(
        new URL(
          "../migrations/017_p2tr_signer_boundary_nonce_finality.sql",
          import.meta.url
        ),
        "utf8"
      )
    )
    const grandfathered = await database.client.query<{
      resolution_evidence_version: number
    }>(
      `SELECT resolution_evidence_version
         FROM p2tr_signature_fraud_challenge_signer_boundary_resolution
        WHERE record_id = decode($1, 'hex')`,
      [legacyResolution.recordID.slice(2)]
    )
    assert.deepEqual(grandfathered.rows, [{ resolution_evidence_version: 4 }])

    // This exact pre-upgrade payload has only twelve observed-head blocks. The
    // current v5 validator rejects it, but the immutable v4 row must still make
    // a lost-response retry idempotent rather than a permanent false conflict.
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(legacyResolution),
      "acknowledged"
    )
    await commit(database.client)

    await begin(database.client)
    await assert.rejects(
      database.store.resolveOrphanedSignerBoundary({
        ...legacyResolution,
        providerEvidenceDigest: `0x${"ab".repeat(32)}`,
      }),
      /Independent signer-boundary resolution conflicts/
    )
    await database.client.query("ROLLBACK")
    await database.client.end()

    // The compatibility branch is not an insertion escape hatch: ordinary
    // post-upgrade resolutions continue to use and persist evidence version 5.
    const currentDatabase = await createTestDatabase()
    const { boundary: currentBoundary } = await orphanedSignerBoundary(
      currentDatabase,
      210
    )
    await begin(currentDatabase.client)
    assert.equal(
      await currentDatabase.store.resolveOrphanedSignerBoundary(
        boundaryResolution(currentBoundary, { outcome: "nonce-consumed" })
      ),
      "acknowledged"
    )
    await commit(currentDatabase.client)
    const versions = await currentDatabase.client.query<{
      resolution_evidence_version: number
    }>(
      `SELECT resolution_evidence_version
         FROM p2tr_signature_fraud_challenge_signer_boundary_resolution`
    )
    assert.deepEqual(versions.rows, [{ resolution_evidence_version: 5 }])
    await currentDatabase.client.end()
  }
)

postgresTest(
  "replays grandfathered v4 never-invoked evidence whose tombstone names the boundary tuple",
  async () => {
    const database = await createTestDatabase(
      1_024,
      CHAIN_ID,
      signerConfiguration(),
      4
    )
    const { boundary } = await orphanedSignerBoundary(database, 223)
    // Version 4 accepted a provider tombstone only when it named the
    // deterministic boundary tuple, not the request-binding ID that the signer
    // is handed and that every version 5 tombstone must name.
    const tupleInvocationID = computeP2TRSignatureFraudLegacySignerInvocationID(
      {
        recordID: boundary.recordID,
        boundaryStartedAtUnixMs:
          boundary.activeSignerInvocationStartedAtUnixMs!,
        preparationAttempts: boundary.preparationAttempts,
        nonceReservationID:
          boundary.reservedNonce!.reservationID.toPrefixedString(),
        stage: "prepare",
      }
    )
    assert.notEqual(tupleInvocationID, boundary.activeSignerInvocationID)
    // A version 4 caller also repeated the request-binding ID inside its
    // tombstone. The receipt no longer carries that copy, but an exact retry of
    // the original request must still be recognized.
    const legacyTombstone = {
      signerInvocationID: boundary.activeSignerInvocationID!,
      invocationID: tupleInvocationID,
      receipt: BOUNDARY_TOMBSTONE_RECEIPT,
      tombstonedAtUnixMs: 1_900,
      receiptDigest: BOUNDARY_TOMBSTONE_RECEIPT_DIGEST,
    }
    const legacyResolution = legacyV4BoundaryResolution(boundary, {
      providerTombstone: legacyTombstone,
    })

    await begin(database.client)
    await insertLegacyV4BoundaryResolution(database, legacyResolution)
    await commit(database.client)
    await database.client.query(
      await readFile(
        new URL(
          "../migrations/017_p2tr_signer_boundary_nonce_finality.sql",
          import.meta.url
        ),
        "utf8"
      )
    )

    // A lost-response retry of that exact evidence must stay idempotent.
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(legacyResolution),
      "acknowledged"
    )
    await commit(database.client)

    // The copy inside the tombstone is part of that exact evidence, so a
    // retry that changes or drops it conflicts even under the original digest.
    const { signerInvocationID: _repeatedInvocationID, ...withoutCopy } =
      legacyTombstone
    for (const providerTombstone of [
      { ...legacyTombstone, signerInvocationID: `0x${"e4".repeat(32)}` },
      withoutCopy,
    ]) {
      await begin(database.client)
      await assert.rejects(
        database.store.resolveOrphanedSignerBoundary({
          ...legacyResolution,
          providerTombstone,
        }),
        /Independent signer-boundary resolution conflicts/
      )
      await database.client.query("ROLLBACK")
    }
    await database.client.end()

    // A version 5 resolution carries exactly the provider's four receipt
    // fields, and its tombstone names the invocation the provider was handed.
    const currentDatabase = await createTestDatabase()
    const { boundary: currentBoundary } = await orphanedSignerBoundary(
      currentDatabase,
      228
    )
    const currentResolution = boundaryResolution(currentBoundary)
    assert.deepEqual(Object.keys(currentResolution.providerTombstone!).sort(), [
      "invocationID",
      "receipt",
      "receiptDigest",
      "tombstonedAtUnixMs",
    ])
    await begin(currentDatabase.client)
    assert.equal(
      await currentDatabase.store.resolveOrphanedSignerBoundary(
        currentResolution
      ),
      "acknowledged"
    )
    await commit(currentDatabase.client)
    await currentDatabase.client.end()
  }
)

postgresTest(
  "authenticates orphaned signer-boundary evidence before applying it",
  async () => {
    const database = await createTestDatabase()
    const { boundary } = await orphanedSignerBoundary(database, 210)
    const resolution = boundaryResolution(boundary)
    let authenticationCalls = 0
    const rejectingStore = createStore(
      database.client,
      undefined,
      undefined,
      undefined,
      (record, candidate) => {
        authenticationCalls++
        assert.equal(record.recordID, boundary.recordID)
        assert.equal(candidate.recordID, resolution.recordID)
        assert.equal(candidate.evidenceDigest, resolution.evidenceDigest)
        throw new Error("forged signer-boundary evidence")
      }
    )

    await begin(database.client)
    await assert.rejects(
      rejectingStore.resolveOrphanedSignerBoundary(resolution),
      /forged signer-boundary evidence/
    )
    await database.client.query("ROLLBACK")

    assert.equal(authenticationCalls, 1)
    assert.equal(await barrierSignerInvocationCount(database), 1)
    const evidence = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_signer_boundary_resolution`
    )
    assert.equal(evidence.rows[0].count, "0")
    await database.client.end()
  }
)

postgresTest(
  "clears an orphaned signer boundary and reopens store-wide nonce-release I/O",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 210)
    assert.equal(await barrierSignerInvocationCount(database), 1)

    await beginSerializable(database.client)
    const blocked = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(blocked.payload.state.activeSignerInvocationCount, 1)
    assert.equal(blocked.payload.state.activationBlocked, true)
    assert.deepEqual(blocked.payload.state.activationBlockingReasons, [
      "nonce-allocator-external-io-active",
    ])

    // While the orphan stands the record cannot even void its own reservation,
    // which is what makes the freeze store-wide rather than record-local.
    const voidedAtUnixMs = 3_000
    const voided: P2TRSignatureFraudChallengeOutboxRecord = {
      ...boundary,
      status: "queued",
      version: boundary.version + 1,
      preparationLease: undefined,
      preparationSender: undefined,
      selectedLaneID: undefined,
      selectedSignerIdentity: undefined,
      reservedNonce: undefined,
      nonceReservedAtUnixMs: undefined,
      activeSignerInvocationStartedAtUnixMs: undefined,
      activeSignerInvocationID: undefined,
      voidedNonceReservations: [
        {
          reservation: boundary.reservedNonce!,
          voidedAtUnixMs,
          reasonCode: "reservation-expired",
          reason: "orphaned boundary recovery",
          evidenceDigest: `0x${"f5".repeat(32)}`,
        },
      ],
      updatedAtUnixMs: voidedAtUnixMs,
      lastError: "orphaned boundary recovery",
    }
    await begin(database.client)
    await assert.rejects(
      database.store.compareAndSwap(
        boundary.recordID,
        boundary.version,
        voided
      ),
      /only an unsigned selected reservation can be voided/
    )
    await database.client.query("ROLLBACK")

    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary)
      ),
      "acknowledged"
    )
    await commit(database.client)

    const cleared = await database.store.get(initial.recordID)
    assert.equal(cleared?.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(cleared?.signerInvocationStartedAtUnixMs, undefined)
    assert.equal(await barrierSignerInvocationCount(database), 0)

    await beginSerializable(database.client)
    const unblocked = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(unblocked.payload.state.activeSignerInvocationCount, 0)
    assert.deepEqual(unblocked.payload.state.activationBlockingReasons, [])
    assert.equal(unblocked.payload.state.activationBlocked, false)

    // The same void is now admitted, and the release it creates can reach the
    // allocator: the store-wide signer barrier is genuinely open again.
    await begin(database.client)
    assert.equal(
      await database.store.compareAndSwap(cleared!.recordID, cleared!.version, {
        ...voided,
        version: cleared!.version + 1,
      }),
      true
    )
    await commit(database.client)
    const pending = await database.store.listPendingNonceReleases({ limit: 10 })
    assert.equal(pending.requests.length, 1)
    const attempt = await database.store.claimNonceReleaseAttempt(
      pending.requests[0].releaseRequestID,
      "orphan-recovery",
      10_000,
      20_000
    )
    assert.ok(attempt)
    assert.equal(
      await database.store.beginNonceReleaseAttempt(attempt, 10_001),
      true
    )
    await database.client.end()
  }
)

postgresTest(
  "authenticates orphaned signer evidence before clearing its boundary",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 240)
    let authenticationCalls = 0
    const rejectingStore = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial),
      (record, resolution) => {
        authenticationCalls++
        assert.equal(record.recordID, boundary.recordID)
        assert.equal(
          resolution.evidenceDigest,
          boundaryResolution(boundary).evidenceDigest
        )
        return false as true
      }
    )

    await assert.rejects(
      rejectingStore.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary)
      ),
      /Independent signer-boundary resolution authentication failed/
    )
    assert.equal(authenticationCalls, 1)
    assert.equal(await barrierSignerInvocationCount(database), 1)
    const evidence = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_signer_boundary_resolution`
    )
    assert.equal(evidence.rows[0].count, "0")
    await database.client.end()
  }
)

postgresTest(
  "requires an exact provider tombstone before clearing an orphaned boundary",
  async () => {
    const database = await createTestDatabase()
    const { boundary } = await orphanedSignerBoundary(database, 241)
    const valid = boundaryResolution(boundary)

    await assert.rejects(
      database.store.resolveOrphanedSignerBoundary({
        ...valid,
        providerTombstone: undefined,
      }),
      /requires a provider tombstone exactly for a never-invoked outcome/
    )
    await assert.rejects(
      database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, {
          providerTombstone: {
            ...valid.providerTombstone!,
            invocationID: `0x${"ef".repeat(32)}`,
          },
        })
      ),
      /provider tombstone does not bind the exact invocation window/
    )
    await assert.rejects(
      database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, { attestedAtUnixMs: 1_800 })
      ),
      /attestations fall outside the invocation window/
    )
    assert.equal(await barrierSignerInvocationCount(database), 1)
    await database.client.end()
  }
)

postgresTest(
  "retires the activation-blocking incident raised over an orphaned boundary",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 211)
    await begin(database.client)
    const [invalidated] = await database.store.invalidateCanonicalProvenance(
      invalidationEvidence(initial)
    )
    await commit(database.client)
    assert.equal(invalidated.activeSignerInvocationStartedAtUnixMs, 1_300)
    assert.equal(await blockingProvenanceIncidents(database), 1)

    await beginSerializable(database.client)
    const blocked = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(blocked.payload.state.provenanceIncidentCount, 1)

    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary)
      ),
      "acknowledged"
    )
    await commit(database.client)

    assert.equal(await blockingProvenanceIncidents(database), 0)
    assert.equal(await barrierSignerInvocationCount(database), 0)
    await beginSerializable(database.client)
    const retired = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(retired.payload.state.provenanceIncidentCount, 0)
    assert.equal(retired.payload.state.activationBlockingAlertCount, 0)
    assert.equal(retired.payload.state.activationBlockingCriticalAlertCount, 0)
    assert.equal(retired.payload.state.activeSignerInvocationCount, 0)

    const revalidation = normalizeOutboxRevalidation(
      (
        await database.client.query<Record<string, string | number>>(
          `SELECT *
             FROM p2tr_signature_fraud_outbox_activation_revalidation($1, $2)`,
          [Buffer.from(MANIFEST_HASH.slice(2), "hex"), 5_000]
        )
      ).rows[0]
    )
    assert.equal(revalidation.activationBlockingCriticalAlertCount, 0)

    const evidence = await database.client.query<{
      outcome: string
      stage: string
      started: string
      attempts: number
    }>(
      `SELECT outcome, stage,
              boundary_started_at_unix_ms::text AS started,
              preparation_attempts AS attempts
         FROM p2tr_signature_fraud_challenge_signer_boundary_resolution`
    )
    assert.deepEqual(evidence.rows, [
      {
        outcome: "never-invoked",
        stage: "prepare",
        started: "1300",
        attempts: boundary.preparationAttempts,
      },
    ])
    await database.client.end()
  }
)

postgresTest(
  "database refuses an uninvoked orphan claim for a record with escape evidence",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 212)
    const rawInsert = async (
      resolution: P2TRSignatureFraudIndependentSignerBoundaryResolution,
      evidenceDigest = resolution.evidenceDigest,
      omitTombstoneColumns = false
    ): Promise<void> => {
      await database.client.query(
        `INSERT INTO p2tr_signature_fraud_challenge_signer_boundary_resolution (
            record_id, signer_invocation_id, boundary_started_at_unix_ms,
            preparation_attempts,
            nonce_reservation_id, stage, provider_invocation_id,
            invoked_at_unix_ms, outcome,
            provider_evidence_digest, resolution_evidence_digest,
            primary_trust_domain_id, primary_independence_domain_id,
            primary_evidence_digest, primary_attestation,
            primary_attested_at_unix_ms, corroborating_trust_domain_id,
            corroborating_independence_domain_id,
            corroborating_evidence_digest, corroborating_attestation,
            corroborating_attested_at_unix_ms, resolved_at_unix_ms,
            provider_tombstone_receipt, provider_tombstone_at_unix_ms,
            provider_tombstoned_at_unix_ms,
            provider_tombstone_receipt_digest
         ) VALUES (
            decode($1, 'hex'), decode($12, 'hex'), $2, $3,
            decode($4, 'hex'), $5, decode($6, 'hex'), $7,
            'never-invoked', decode($10, 'hex'), decode($11, 'hex'),
            'signer-primary', 'signer-primary-infra', decode($11, 'hex'),
            decode('01', 'hex'), 2000, 'signer-corroborating',
            'signer-corroborating-infra', decode($11, 'hex'),
            decode('02', 'hex'), 2000, 2400,
            CASE WHEN $13::text IS NULL THEN NULL ELSE decode($13, 'hex') END,
            CASE WHEN $14::bigint IS NULL THEN NULL ELSE $8::bigint END,
            CASE WHEN $14::bigint IS NULL THEN NULL ELSE $8::bigint END,
            CASE WHEN $9::text IS NULL THEN NULL ELSE decode($9, 'hex') END
         )`,
        [
          initial.recordID.replace(/^0x/i, ""),
          resolution.boundaryStartedAtUnixMs,
          resolution.preparationAttempts,
          resolution.nonceReservationID.slice(2),
          resolution.stage,
          resolution.providerTombstone!.invocationID.slice(2),
          resolution.invokedAtUnixMs,
          resolution.providerTombstone!.tombstonedAtUnixMs,
          resolution.providerTombstone!.receiptDigest.slice(2),
          resolution.providerEvidenceDigest.slice(2),
          evidenceDigest.slice(2),
          resolution.signerInvocationID.slice(2),
          omitTombstoneColumns || resolution.providerTombstone === undefined
            ? null
            : resolution.providerTombstone.receipt.slice(2),
          omitTombstoneColumns
            ? null
            : resolution.providerTombstone?.tombstonedAtUnixMs ?? null,
        ]
      )
    }

    // Every branch of the guard is reachable from raw SQL, so every branch is
    // proven here rather than only through the adapter that already checked.
    await assert.rejects(
      rawInsert(
        boundaryResolution(boundary, {
          signerInvocationID: `0x${"e2".repeat(32)}`,
          invokedAtUnixMs: 1_310,
        })
      ),
      /does not name the durable boundary/
    )
    // Both halves of the guard's ownership predicate, from raw SQL: the
    // identity, and a descriptive column that no longer matches the durable row.
    await assert.rejects(
      rawInsert(
        boundaryResolution(boundary, {
          boundaryStartedAtUnixMs: 1_290,
          invokedAtUnixMs: 1_299,
        })
      ),
      /does not name the durable boundary/
    )
    // Independently of the TypeScript assert: the trigger refuses an uninvoked
    // outcome whose fencing receipt is absent, even though the caller computed
    // a digest for one.
    await assert.rejects(
      rawInsert(boundaryResolution(boundary), undefined, true),
      /requires a provider tombstone|violates check constraint/
    )
    await assert.rejects(
      rawInsert(boundaryResolution(boundary), `0x${"ab".repeat(32)}`),
      /orphaned signer boundary resolution digest is invalid/
    )
    await assert.rejects(
      rawInsert(boundaryResolution(boundary, { stage: "replacement" })),
      /does not name the durable signer stage/
    )
    // A provider tombstones the request-binding ID it was handed, so new
    // evidence naming the deterministic boundary tuple is refused even with a
    // digest computed for it.
    await assert.rejects(
      rawInsert(
        boundaryResolution(boundary, {
          providerTombstone: {
            invocationID: computeP2TRSignatureFraudLegacySignerInvocationID({
              recordID: boundary.recordID,
              boundaryStartedAtUnixMs:
                boundary.activeSignerInvocationStartedAtUnixMs!,
              preparationAttempts: boundary.preparationAttempts,
              nonceReservationID:
                boundary.reservedNonce!.reservationID.toPrefixedString(),
              stage: "prepare",
            }),
            receipt: BOUNDARY_TOMBSTONE_RECEIPT,
            tombstonedAtUnixMs: 1_900,
            receiptDigest: BOUNDARY_TOMBSTONE_RECEIPT_DIGEST,
          },
        })
      ),
      /tombstone does not name the provider invocation/
    )

    // Historical proof that a signer invocation began, written directly so the
    // guard is exercised even if a future caller bypasses the TypeScript path.
    await database.client.query(
      `UPDATE p2tr_signature_fraud_challenge_outbox
          SET signer_invocation_started_at_unix_ms = 1300,
              version = version + 1,
              updated_at_unix_ms = updated_at_unix_ms + 1,
              record_state = jsonb_set(
                jsonb_set(
                  jsonb_set(
                    record_state,
                    '{signerInvocationStartedAtUnixMs}',
                    to_jsonb(1300)
                  ),
                  '{version}',
                  to_jsonb((record_state ->> 'version')::bigint + 1)
                ),
                '{updatedAtUnixMs}',
                to_jsonb((record_state ->> 'updatedAtUnixMs')::bigint + 1)
              )
        WHERE record_id = decode($1, 'hex')`,
      [initial.recordID.replace(/^0x/i, "")]
    )
    await assert.rejects(
      rawInsert(boundaryResolution(boundary)),
      /no signer escape evidence/
    )
    // The adapter refuses for the same reason, with the same wording.
    await begin(database.client)
    await assert.rejects(
      database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary)
      ),
      /Orphaned signer boundary resolution requires a boundary with no signer escape evidence/
    )
    await database.client.query("ROLLBACK")
    // The marker therefore still holds its nonce-lane barrier closed.
    assert.equal(await barrierSignerInvocationCount(database), 1)
    await database.client.end()
  }
)

postgresTest(
  "keeps activation blocked for a terminally unsafe orphaned boundary",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 213)
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, { outcome: "terminal-unsafe" })
      ),
      "unsafe"
    )
    await commit(database.client)

    const durable = await database.store.get(initial.recordID)
    assert.equal(durable?.activeSignerInvocationStartedAtUnixMs, 1_300)
    assert.equal(await barrierSignerInvocationCount(database), 1)
    const alerts = await database.client.query<{ code: string }>(
      `SELECT code
         FROM p2tr_signature_fraud_challenge_critical_alert
        WHERE activation_blocking`
    )
    assert.deepEqual(alerts.rows, [{ code: "signer-boundary-terminal-unsafe" }])

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)
    assert.equal(response.payload.state.activationBlocked, true)
    assert.equal(response.payload.state.activationBlockingAlertCount, 1)
    assert.ok(
      response.payload.state.activationBlockingReasons.includes(
        "activation-blocking-outbox-alert"
      )
    )
    assert.ok(
      response.payload.state.activationBlockingReasons.includes(
        "nonce-allocator-external-io-active"
      )
    )
    await database.client.end()
  }
)

postgresTest(
  "retains the boundary for a signed orphan so the escaped bytes can be captured",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 214)
    const rawTransaction = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: initial.intent.routerAddress,
      data: initial.intent.calldata,
      value: initial.intent.value,
      nonce: 7,
      gasLimit: 100_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const transactionHash = utils.keccak256(rawTransaction)
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, {
          outcome: "signed",
          signedTransactionHash: transactionHash,
        })
      ),
      "acknowledged"
    )
    await commit(database.client)

    // The resolver never clears the marker for a signed orphan: the retained
    // boundary is the only thing that still authorizes the capture below.
    const retained = await database.store.get(initial.recordID)
    assert.equal(retained?.activeSignerInvocationStartedAtUnixMs, 1_300)
    assert.equal(await barrierSignerInvocationCount(database), 1)

    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    const captured = await managed.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      {
        expectedReservationID:
          boundary.reservedNonce!.reservationID.toPrefixedString(),
        capturedAtUnixMs: 2_500,
        reason:
          "independently attested orphaned signer boundary produced bytes",
        preparedTransaction: {
          intentID: initial.intent.intentID,
          rawTransaction,
          transactionHash: Hex.from(transactionHash),
          sender: WALLET.address,
          nonce: 7,
        },
      }
    )
    assert.equal(captured.unexpectedSignedArtifacts?.length, 1)
    assert.equal(captured.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(captured.signerInvocationStartedAtUnixMs, 1_300)
    assert.equal(await barrierSignerInvocationCount(database), 0)
    const durable = await database.client.query<{
      hash: string
      artifacts: string
    }>(
      `SELECT encode(signed_transaction_hash, 'hex') AS hash,
              (SELECT count(*)::text
                 FROM p2tr_signature_fraud_challenge_late_signed_artifact)
                AS artifacts
         FROM p2tr_signature_fraud_challenge_signer_boundary_resolution`
    )
    assert.deepEqual(durable.rows, [
      { hash: transactionHash.slice(2), artifacts: "1" },
    ])
    await database.client.end()
  }
)

postgresTest(
  "captures late signer bytes after nonce consumption clears an orphaned boundary",
  async () => {
    const database = await createTestDatabase()
    const { initial, boundary } = await orphanedSignerBoundary(database, 215)
    const rawTransaction = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: initial.intent.routerAddress,
      data: initial.intent.calldata,
      value: initial.intent.value,
      nonce: 7,
      gasLimit: 100_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 10,
    })
    const transactionHash = utils.keccak256(rawTransaction)

    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, { outcome: "nonce-consumed" })
      ),
      "acknowledged"
    )
    await commit(database.client)

    const resolved = await database.store.get(initial.recordID)
    assert.equal(resolved?.status, "quarantined")
    assert.equal(resolved?.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(resolved?.signerInvocationStartedAtUnixMs, undefined)

    const captured = await database.store.captureEscapedSignedArtifact(
      initial.recordID,
      initial.canonicalProvenance.provenanceFingerprint,
      {
        expectedReservationID:
          boundary.reservedNonce!.reservationID.toPrefixedString(),
        capturedAtUnixMs: 2_500,
        reason:
          "late signer bytes arrived after final nonce consumption resolution",
        preparedTransaction: {
          intentID: initial.intent.intentID,
          rawTransaction,
          transactionHash: Hex.from(transactionHash),
          sender: WALLET.address,
          nonce: 7,
        },
      }
    )

    assert.equal(captured.unexpectedSignedArtifacts?.length, 1)
    assert.equal(
      captured.unexpectedSignedArtifacts?.[0].preparedTransaction
        .rawTransaction,
      rawTransaction
    )
    const artifacts = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_late_signed_artifact`
    )
    assert.deepEqual(artifacts.rows, [{ count: "1" }])
    await database.client.end()
  }
)

postgresTest(
  "preserves invalidated provenance while nonce consumption clears an orphan",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(246)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    let boundary = reserved
    for (const transition of await replacementSignerBoundary(reserved)) {
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          boundary.recordID,
          boundary.version,
          transition
        ),
        true
      )
      await commit(database.client)
      boundary = transition
    }

    await begin(database.client)
    const [invalidated] = await database.store.invalidateCanonicalProvenance(
      invalidationEvidence(initial)
    )
    await commit(database.client)
    assert.equal(invalidated.status, "preparing")
    assert.ok(invalidated.provenanceInvalidationEvidence)
    assert.ok(invalidated.activeSignerInvocationStartedAtUnixMs)

    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(invalidated, {
          stage: "replacement",
          invokedAtUnixMs: 1_510,
          outcome: "nonce-consumed",
        })
      ),
      "acknowledged"
    )
    await commit(database.client)

    const settled = await database.store.get(initial.recordID)
    assert.equal(
      settled?.status,
      "provenance-invalidated-awaiting-reconciliation"
    )
    assert.ok(settled?.provenanceInvalidationEvidence)
    assert.equal(settled?.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(settled?.signerQuarantines, undefined)
    assert.equal(await barrierSignerInvocationCount(database), 0)
    await database.client.end()
  }
)

postgresTest(
  "validates deduplicated artifacts and binds them to signed orphan evidence",
  async () => {
    const database = await createTestDatabase()
    const initial = outboxRecord(241)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    let boundary = reserved
    for (const transition of await replacementSignerBoundary(reserved)) {
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          boundary.recordID,
          boundary.version,
          transition
        ),
        true
      )
      await commit(database.client)
      boundary = transition
    }
    const priorVariant =
      boundary.preparedTransactionVariants![0].preparedTransaction
    const replacementRawTransaction = await WALLET.signTransaction({
      type: 2,
      chainId: CHAIN_ID,
      to: initial.intent.routerAddress,
      data: initial.intent.calldata,
      value: initial.intent.value,
      nonce: 7,
      gasLimit: 100_000,
      maxFeePerGas: 100,
      maxPriorityFeePerGas: 9,
    })
    const replacementTransactionHash = utils.keccak256(
      replacementRawTransaction
    )
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    assert.equal(
      await managed.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, {
          stage: "replacement",
          invokedAtUnixMs: 1_510,
          outcome: "signed",
          signedTransactionHash: replacementTransactionHash,
        })
      ),
      "acknowledged"
    )
    const capture = (
      preparedTransaction: P2TRSignatureFraudUnexpectedSignedArtifact["preparedTransaction"]
    ) =>
      managed.captureEscapedSignedArtifact(
        initial.recordID,
        initial.canonicalProvenance.provenanceFingerprint,
        {
          expectedReservationID:
            boundary.reservedNonce!.reservationID.toPrefixedString(),
          capturedAtUnixMs: 2_500,
          reason: "replacement signer returned after its owner exited",
          preparedTransaction,
        }
      )

    // A declared hash matching the prior variant cannot bypass raw envelope
    // validation, even though it would otherwise take the deduplication path.
    await assert.rejects(capture({ ...priorVariant, rawTransaction: "0x02" }))
    assert.equal(await barrierSignerInvocationCount(database), 1)

    // The valid old variant is still not evidence of what this independently
    // attested replacement call signed.
    await assert.rejects(
      capture(priorVariant),
      /does not match the authenticated orphan resolution/
    )
    assert.equal(await barrierSignerInvocationCount(database), 1)

    const captured = await capture({
      intentID: initial.intent.intentID,
      rawTransaction: replacementRawTransaction,
      transactionHash: Hex.from(replacementTransactionHash),
      sender: WALLET.address,
      nonce: 7,
    })
    assert.equal(captured.activeSignerInvocationStartedAtUnixMs, undefined)
    assert.equal(captured.unexpectedSignedArtifacts?.length, 1)
    assert.equal(await barrierSignerInvocationCount(database), 0)
    await database.client.end()
  }
)

postgresTest(
  "keeps orphaned signer boundary evidence append-only",
  async () => {
    const database = await createTestDatabase()
    const { boundary } = await orphanedSignerBoundary(database, 215)
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary)
      ),
      "acknowledged"
    )
    await commit(database.client)
    await assert.rejects(
      database.client.query(
        `UPDATE p2tr_signature_fraud_challenge_signer_boundary_resolution
            SET outcome = 'terminal-unsafe'`
      ),
      /append-only/
    )
    await assert.rejects(
      database.client.query(
        `DELETE FROM p2tr_signature_fraud_challenge_signer_boundary_resolution`
      ),
      /append-only/
    )
    await database.client.end()
  }
)

type OrphanedBoundaryOutcome = {
  results: string[]
  alertCodes: string[]
}

type OrphanedBoundaryScenario = {
  name: string
  seed: number
  boundary: (
    reserved: P2TRSignatureFraudChallengeOutboxRecord
  ) =>
    | readonly P2TRSignatureFraudChallengeOutboxRecord[]
    | Promise<readonly P2TRSignatureFraudChallengeOutboxRecord[]>
  resolutions: BoundaryResolutionOverrides[]
  /**
   * The exact outcome each resolution must produce. Parity alone would be
   * satisfied by two stores failing the same wrong way, so every scenario also
   * pins the durable effect and the rejection reason it is testing.
   */
  expected: string[]
  expectedAlertCodes: string[]
}

function orphanedBoundaryResult(
  outcome: "acknowledged" | "unsafe" | Error,
  record: P2TRSignatureFraudChallengeOutboxRecord | undefined
): string {
  return outcome instanceof Error
    ? `error:${outcome.message}`
    : [
        outcome,
        `status=${record?.status ?? "missing"}`,
        `active=${record?.activeSignerInvocationStartedAtUnixMs ?? "none"}`,
        `activeID=${record?.activeSignerInvocationID ?? "none"}`,
        `signer=${record?.signerInvocationStartedAtUnixMs ?? "none"}`,
        `signerID=${record?.signerInvocationID ?? "none"}`,
        `artifacts=${record?.unexpectedSignedArtifacts?.length ?? 0}`,
      ].join(" ")
}

async function postgresOrphanedBoundaryOutcome(
  scenario: OrphanedBoundaryScenario
): Promise<OrphanedBoundaryOutcome> {
  const database = await createTestDatabase()
  try {
    const initial = outboxRecord(scenario.seed)
    await insertRecord(database, initial)
    const reserved = await advanceToReservation(database, initial)
    let current = reserved
    for (const transition of await scenario.boundary(reserved)) {
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          current.recordID,
          current.version,
          transition
        ),
        true
      )
      await commit(database.client)
      current = transition
    }
    const managed = createManagedStore(
      database.client,
      eligibilitySnapshotFor(initial)
    )
    const results: string[] = []
    for (const overrides of scenario.resolutions) {
      try {
        const outcome = await managed.resolveOrphanedSignerBoundary(
          boundaryResolution(current, overrides)
        )
        results.push(
          orphanedBoundaryResult(
            outcome,
            await database.store.get(initial.recordID)
          )
        )
      } catch (error) {
        results.push(orphanedBoundaryResult(error as Error, undefined))
      }
    }
    const alerts = await database.client.query<{ code: string }>(
      `SELECT DISTINCT code
         FROM p2tr_signature_fraud_challenge_critical_alert
        ORDER BY code`
    )
    return { results, alertCodes: alerts.rows.map((row) => row.code) }
  } finally {
    await database.client.end()
  }
}

async function inMemoryOrphanedBoundaryOutcome(
  scenario: OrphanedBoundaryScenario
): Promise<OrphanedBoundaryOutcome> {
  const store = new InMemoryOutboxStore()
  const initial = outboxRecord(scenario.seed)
  await store.insertGenerationIfAbsent(initial)
  const selected = selectedRecord(initial)
  assert.equal(
    await store.compareAndSwap(initial.recordID, initial.version, selected),
    true
  )
  const reserved = reservedRecord(selected)
  assert.equal(
    await store.compareAndSwap(selected.recordID, selected.version, reserved),
    true
  )
  let current = reserved
  for (const transition of await scenario.boundary(reserved)) {
    assert.equal(
      await store.compareAndSwap(current.recordID, current.version, transition),
      true
    )
    current = transition
  }
  const results: string[] = []
  for (const overrides of scenario.resolutions) {
    try {
      const outcome = await store.resolveOrphanedSignerBoundary(
        boundaryResolution(current, overrides)
      )
      results.push(
        orphanedBoundaryResult(outcome, await store.get(initial.recordID))
      )
    } catch (error) {
      results.push(orphanedBoundaryResult(error as Error, undefined))
    }
  }
  return {
    results,
    alertCodes: [
      ...new Set(store.criticalAlerts.map((alert) => alert.code)),
    ].sort(),
  }
}

function orphanedBoundaryOnly(
  reserved: P2TRSignatureFraudChallengeOutboxRecord
): readonly P2TRSignatureFraudChallengeOutboxRecord[] {
  return [activeInitialSignerBoundary(reserved)]
}

const CLEARED_ORPHAN =
  "acknowledged status=preparing active=none activeID=none signer=none " +
  "signerID=none artifacts=0"
const RETAINED_ORPHAN =
  "acknowledged status=preparing active=1300 activeID=0x0000000000000000000000000000000000000000000000000000000000000514 " +
  "signer=none signerID=none artifacts=0"
const UNSAFE_ORPHAN =
  "unsafe status=preparing active=1300 activeID=0x0000000000000000000000000000000000000000000000000000000000000514 signer=none " +
  "signerID=none artifacts=0"
const WRONG_BOUNDARY =
  "error:Orphaned signer boundary resolution does not name the durable boundary"
const WRONG_SIGNER_STAGE =
  "error:Orphaned signer boundary resolution does not name the durable signer stage"

const orphanedBoundaryParityScenarios: OrphanedBoundaryScenario[] = [
  {
    name: "clears an uninvoked orphan",
    seed: 220,
    boundary: orphanedBoundaryOnly,
    resolutions: [{}],
    expected: [CLEARED_ORPHAN],
    expectedAlertCodes: [],
  },
  {
    name: "is idempotent for the identical evidence",
    seed: 221,
    boundary: orphanedBoundaryOnly,
    resolutions: [{}, {}],
    expected: [CLEARED_ORPHAN, CLEARED_ORPHAN],
    expectedAlertCodes: [],
  },
  {
    // No scenario anywhere resolved two DISTINCT boundaries on one record, so
    // the row identity was under-tested: keying the in-memory map on the record
    // alone would have passed everything while diverging from the PostgreSQL
    // primary key. Two resolutions, two identities, one record.
    name: "keeps two distinct boundaries on one record apart",
    seed: 238,
    boundary: orphanedBoundaryOnly,
    resolutions: [
      {},
      {
        signerInvocationID: `0x${"e3".repeat(32)}`,
        boundaryStartedAtUnixMs: 1_301,
        invokedAtUnixMs: 1_311,
      },
    ],
    expected: [CLEARED_ORPHAN, WRONG_BOUNDARY],
    expectedAlertCodes: [],
  },
  {
    // The chain settled it: marker cleared, but the record moves to
    // generation-required rather than back to preparing, so lease recovery
    // cannot void the guard and hand the spent nonce back to the allocator.
    name: "settles a boundary whose nonce was consumed at finality",
    seed: 242,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ outcome: "nonce-consumed" }],
    expected: [
      "acknowledged status=quarantined active=none activeID=none " +
        "signer=none signerID=none artifacts=0",
    ],
    expectedAlertCodes: [],
  },
  {
    // A nonce that appears consumed near the head can become live again in an
    // ordinary reorg. Direct boundary evidence therefore uses the same
    // consensus-finality floor as ordinary reconciliation.
    name: "refuses shallow nonce-consumption finality",
    seed: 245,
    boundary: orphanedBoundaryOnly,
    resolutions: [
      {
        outcome: "nonce-consumed",
        nonceConsumption: {
          chainID: CHAIN_ID,
          sender: WALLET.address,
          transactionNonce: 7,
          finalizedAccountNonce: 8,
          accountNonceReadAtBlock: 500,
          consumingTransaction: {
            transactionHash: `0x${"c1".repeat(32)}`,
            sender: WALLET.address,
            nonce: 7,
            blockNumber: 480,
            blockHash: `0x${"c2".repeat(32)}`,
          },
          finalizedThrough: {
            blockNumber: 500,
            blockHash: `0x${"c3".repeat(32)}`,
          },
          observedHead: {
            blockNumber: 563,
            blockHash: `0x${"c4".repeat(32)}`,
          },
        },
      },
    ],
    expected: [
      "error:Signer-boundary nonce consumption finality depth must be at least 64 blocks",
    ],
    expectedAlertCodes: [],
  },
  {
    // Permitted precisely BECAUSE bytes may have escaped -- that is what nonce
    // consumption makes harmless. never-invoked refuses this same record.
    name: "settles a nonce-consumed boundary that carries escape evidence",
    seed: 243,
    boundary: (reserved) => [
      {
        ...activeInitialSignerBoundary(reserved),
        signerInvocationStartedAtUnixMs: 1_300,
      },
    ],
    resolutions: [{ outcome: "nonce-consumed" }],
    expected: [
      "acknowledged status=quarantined active=none activeID=none " +
        "signer=1300 signerID=none artifacts=0",
    ],
    // The escape evidence is NOT laundered away by the resolution: the record
    // still raises its activation-blocking signed-state alert. Nonce
    // consumption makes the bytes inert, not the incident invisible.
    expectedAlertCodes: ["signed-state-quarantined"],
  },
  {
    // Nothing else in nonce-consumption evidence names a chain, so without the
    // binding two attestations over "sender S nonce N is consumed" would replay
    // against any record on any chain sharing that pair.
    name: "refuses nonce consumption that names another chain",
    seed: 244,
    boundary: orphanedBoundaryOnly,
    resolutions: [
      {
        outcome: "nonce-consumed",
        nonceConsumption: {
          chainID: 999,
          sender: WALLET.address,
          transactionNonce: 7,
          finalizedAccountNonce: 8,
          accountNonceReadAtBlock: 500,
          consumingTransaction: {
            transactionHash: `0x${"c1".repeat(32)}`,
            sender: WALLET.address,
            nonce: 7,
            blockNumber: 480,
            blockHash: `0x${"c2".repeat(32)}`,
          },
          finalizedThrough: {
            blockNumber: 500,
            blockHash: `0x${"c3".repeat(32)}`,
          },
          observedHead: {
            blockNumber: 564,
            blockHash: `0x${"c4".repeat(32)}`,
          },
        },
      },
    ],
    expected: [
      "error:Orphaned signer boundary nonce consumption names another chain",
    ],
    expectedAlertCodes: [],
  },
  {
    // The whole point of the tombstone: nobody can observe the absence of a
    // request still in transit, so never-invoked without a provider fencing
    // write is a claim no attester is positioned to make.
    name: "refuses an uninvoked claim with no provider tombstone",
    seed: 240,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ omitProviderTombstone: true }],
    expected: [
      "error:Signer-boundary resolution names a provider tombstone only for a " +
        "never-invoked outcome",
    ],
    expectedAlertCodes: [],
  },
  {
    name: "refuses a tombstone naming another invocation",
    seed: 241,
    boundary: orphanedBoundaryOnly,
    resolutions: [
      {
        providerTombstone: {
          invocationID: `0x${"f2".repeat(32)}`,
          receipt: BOUNDARY_TOMBSTONE_RECEIPT,
          receiptDigest: BOUNDARY_TOMBSTONE_RECEIPT_DIGEST,
          tombstonedAtUnixMs: 1_900,
        },
      },
    ],
    expected: [
      "error:Independent signer-boundary provider tombstone does not bind the exact invocation window",
    ],
    expectedAlertCodes: [],
  },
  {
    // The receipt digest is SHA-256 of the exact receipt bytes; a digest under
    // any other hash does not authenticate the receipt it accompanies.
    name: "refuses a tombstone whose receipt digest is not its SHA-256",
    seed: 246,
    boundary: orphanedBoundaryOnly,
    resolutions: [
      {
        providerTombstone: {
          invocationID: boundaryInvocationID(1_300),
          receipt: BOUNDARY_TOMBSTONE_RECEIPT,
          receiptDigest: utils.keccak256(BOUNDARY_TOMBSTONE_RECEIPT),
          tombstonedAtUnixMs: 1_900,
        },
      },
    ],
    expected: [
      "error:Orphaned signer boundary tombstone does not authenticate its exact receipt",
    ],
    expectedAlertCodes: [],
  },
  {
    name: "rejects a different signer invocation ID",
    seed: 222,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ signerInvocationID: `0x${"e1".repeat(32)}` }],
    expected: [WRONG_BOUNDARY],
    expectedAlertCodes: [],
  },
  {
    name: "rejects a different boundary start",
    seed: 239,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ boundaryStartedAtUnixMs: 1_299 }],
    expected: [WRONG_BOUNDARY],
    expectedAlertCodes: [],
  },
  {
    name: "rejects a different preparation attempt",
    seed: 223,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ preparationAttempts: 2 }],
    expected: [WRONG_BOUNDARY],
    expectedAlertCodes: [],
  },
  {
    name: "rejects a different nonce reservation",
    seed: 224,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ nonceReservationID: `0x${"d2".repeat(32)}` }],
    expected: [WRONG_BOUNDARY],
    expectedAlertCodes: [],
  },
  {
    name: "rejects replacement evidence for an initial signer boundary",
    seed: 238,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ stage: "replacement" }],
    expected: [WRONG_SIGNER_STAGE],
    expectedAlertCodes: [],
  },
  {
    name: "rejects a single attestation",
    seed: 225,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ attestationMode: "single" }],
    expected: [
      "error:Independent signer-boundary resolution requires exactly two attestations",
    ],
    expectedAlertCodes: [],
  },
  {
    name: "rejects a shared trust domain",
    seed: 226,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ attestationMode: "same-trust-domain" }],
    expected: [
      "error:Independent signer-boundary attestations do not bind the same evidence across distinct domains",
    ],
    expectedAlertCodes: [],
  },
  {
    name: "rejects a shared independence domain",
    seed: 227,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ attestationMode: "same-independence-domain" }],
    expected: [
      "error:Independent signer-boundary attestations do not bind the same evidence across distinct domains",
    ],
    expectedAlertCodes: [],
  },
  {
    name: "rejects two identical attestations",
    seed: 228,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ attestationMode: "identical-attestation" }],
    expected: [
      "error:Independent signer-boundary attestations do not bind the same evidence across distinct domains",
    ],
    expectedAlertCodes: [],
  },
  {
    name: "rejects an attestation made outside the invocation window",
    seed: 229,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ attestedAtUnixMs: 1_309 }],
    expected: [
      "error:Independent signer-boundary attestations fall outside the invocation window",
    ],
    expectedAlertCodes: [],
  },
  {
    name: "rejects a digest that does not commit to the binding",
    seed: 230,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ evidenceDigest: `0x${"ab".repeat(32)}` }],
    expected: [
      "error:Independent signer-boundary resolution digest is invalid",
    ],
    expectedAlertCodes: [],
  },
  {
    // The forced digest keeps the rejection inside the stores rather than in
    // the shared digest helper the test builder would otherwise call.
    name: "rejects signed bytes named without a signed outcome",
    seed: 231,
    boundary: orphanedBoundaryOnly,
    resolutions: [
      {
        signedTransactionHash: BOUNDARY_SIGNED_HASH,
        evidenceDigest: `0x${"ab".repeat(32)}`,
      },
    ],
    expected: [
      "error:Independent signer-boundary resolution names signed bytes only for a signed outcome",
    ],
    expectedAlertCodes: [],
  },
  {
    name: "rejects a signed outcome that names no bytes",
    seed: 232,
    boundary: orphanedBoundaryOnly,
    resolutions: [
      {
        outcome: "signed",
        signedTransactionHash: undefined,
        evidenceDigest: `0x${"ab".repeat(32)}`,
      },
    ],
    expected: [
      "error:Independent signer-boundary resolution names signed bytes only for a signed outcome",
    ],
    expectedAlertCodes: [],
  },
  {
    name: "retains the boundary for a signed orphan",
    seed: 233,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ outcome: "signed" }],
    expected: [RETAINED_ORPHAN],
    expectedAlertCodes: [],
  },
  {
    name: "keeps a terminally unsafe orphan blocking",
    seed: 234,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ outcome: "terminal-unsafe" }],
    expected: [UNSAFE_ORPHAN],
    expectedAlertCodes: ["signer-boundary-terminal-unsafe"],
  },
  {
    name: "refuses to conflict with prior evidence for the same boundary",
    seed: 235,
    boundary: orphanedBoundaryOnly,
    resolutions: [{ outcome: "terminal-unsafe" }, { outcome: "signed" }],
    expected: [
      UNSAFE_ORPHAN,
      "error:Independent signer-boundary resolution conflicts",
    ],
    expectedAlertCodes: ["signer-boundary-terminal-unsafe"],
  },
  {
    name: "refuses an uninvoked claim over escaped signed state",
    seed: 236,
    boundary: replacementSignerBoundary,
    resolutions: [
      {
        boundaryStartedAtUnixMs: 1_500,
        invokedAtUnixMs: 1_510,
        stage: "replacement",
      },
    ],
    expected: [
      "error:Orphaned signer boundary resolution requires a boundary with no signer escape evidence",
    ],
    expectedAlertCodes: [],
  },
  {
    name: "accepts a terminally unsafe replacement boundary over signed state",
    seed: 237,
    boundary: replacementSignerBoundary,
    resolutions: [
      {
        boundaryStartedAtUnixMs: 1_500,
        invokedAtUnixMs: 1_510,
        stage: "replacement",
        outcome: "terminal-unsafe",
      },
    ],
    expected: [
      "unsafe status=preparing active=1500 activeID=0x00000000000000000000000000000000000000000000000000000000000005dc signer=1300 " +
        "signerID=none artifacts=0",
    ],
    expectedAlertCodes: ["signer-boundary-terminal-unsafe"],
  },
  {
    name: "rejects initial-stage evidence for a replacement signer boundary",
    seed: 239,
    boundary: replacementSignerBoundary,
    resolutions: [
      {
        boundaryStartedAtUnixMs: 1_500,
        invokedAtUnixMs: 1_510,
        stage: "prepare",
        outcome: "terminal-unsafe",
      },
    ],
    expected: [WRONG_SIGNER_STAGE],
    expectedAlertCodes: [],
  },
]

for (const scenario of orphanedBoundaryParityScenarios) {
  postgresTest(
    `in-memory and PostgreSQL orphaned-boundary resolution agree: ${scenario.name}`,
    async () => {
      const durable = await postgresOrphanedBoundaryOutcome(scenario)
      const memory = await inMemoryOrphanedBoundaryOutcome(scenario)
      assert.deepEqual(durable.results, scenario.expected)
      assert.deepEqual(durable.alertCodes, scenario.expectedAlertCodes)
      assert.deepEqual(memory.results, durable.results)
      assert.deepEqual(memory.alertCodes, durable.alertCodes)
    }
  )
}

// Activation is a whole-service event, so narrowing the barrier's key must not
// narrow activation safety: the handshake must still refuse if ANY lane has
// outstanding allocator or signer I/O. Per-lane equality alone cannot see that,
// because a lane with no barrier row contributes no failing group and no
// counters -- it reads exactly like a clean store. The four tests below drive
// the barrier audit to a positive mismatch, which nothing else in the suite
// does; without them a rollup that silently reports zero passes every test.
postgresTest(
  "blocks activation when a lane holding a signer boundary has no barrier row",
  async () => {
    const database = await createTestDatabase()
    await orphanedSignerBoundary(database, 216)
    assert.equal(await barrierSignerInvocationCount(database), 1)

    // Ground truth (the outbox marker) survives; only the barrier row that
    // accounts for it is gone.
    await database.client.query(
      `DELETE FROM p2tr_signature_fraud_nonce_allocator_safety_barrier
        WHERE active_signer_invocation_count > 0`
    )
    assert.equal(await barrierSignerInvocationCount(database), 0)

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    assert.equal(response.payload.state.activeSignerInvocationCount, 0)
    // Two: the whole-store sum no longer matches ground truth, and the lane is
    // configured with no barrier row at all.
    assert.equal(response.payload.state.nonceAllocatorBarrierMismatchCount, 2)
    assert.equal(response.payload.state.activationBlocked, true)
    assert.equal(
      response.payload.state.activationBlockingReasons.includes(
        "nonce-allocator-barrier-mismatch"
      ),
      true
    )
    await database.client.end()
  }
)

postgresTest(
  "double canonical invalidation of the same record is a no-op in both stores",
  async () => {
    const database = await createTestDatabase()
    try {
      const initial = outboxRecord(84)
      await insertRecord(database, initial)
      const reserved = await advanceToReservation(database, initial)
      const boundary = activeInitialSignerBoundary(reserved)
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          reserved.recordID,
          reserved.version,
          boundary
        ),
        true
      )
      await commit(database.client)

      const evidence = invalidationEvidence(initial)
      await begin(database.client)
      const first = await database.store.invalidateCanonicalProvenance(evidence)
      await commit(database.client)
      assert.equal(first.length, 1)
      assert.equal(
        first[0].provenanceInvalidationEvidence?.evidenceHash,
        evidence.evidenceHash
      )

      // Second call on the same record: the durable adapter's
      // `provenance_invalidation_id IS NULL` predicate filters the row out,
      // so a silent no-op. The in-memory double's matching exclusion guard
      // must agree.
      await begin(database.client)
      const second = await database.store.invalidateCanonicalProvenance(
        evidence
      )
      await commit(database.client)
      assert.deepEqual(second, [])

      // A late invalidation of an already-cancelled record must also be a
      // silent no-op, mirroring the durable adapter's `status NOT IN (...)`
      // clause. The in-memory double's exclusion set must agree. We
      // transition a queued record through one invalidation so its status
      // becomes `cancelled-provenance-invalidated` on both sides, then call
      // a second time.
      const queuedInitial = outboxRecord(85)
      await insertRecord(database, queuedInitial)
      await begin(database.client)
      const [firstQueuedTransition] =
        await database.store.invalidateCanonicalProvenance(
          invalidationEvidence(queuedInitial)
        )
      await commit(database.client)
      assert.equal(
        firstQueuedTransition.status,
        "cancelled-provenance-invalidated"
      )

      await begin(database.client)
      const onCancelled = await database.store.invalidateCanonicalProvenance(
        invalidationEvidence(queuedInitial)
      )
      await commit(database.client)
      assert.deepEqual(onCancelled, [])

      // The first invalidation preserves the active preparation claim and emits
      // exactly one `provenance-reconciliation-incident` alert on both
      // sides; the follow-up calls must not raise a second or third one.
      const alerts = await database.client.query<{
        code: string
        count: string
      }>(
        `SELECT code, count(*)::text AS count
           FROM p2tr_signature_fraud_challenge_critical_alert
          WHERE code = 'provenance-reconciliation-incident'
          GROUP BY code`
      )
      assert.equal(alerts.rows.length, 1)
      assert.equal(alerts.rows[0].code, "provenance-reconciliation-incident")
      assert.equal(Number(alerts.rows[0].count), 1)

      // In-memory parity: the double's exclusion guard must produce the
      // same observable outcome across the same scenario.
      const memory = new InMemoryOutboxStore()
      const memReserved = outboxRecord(84)
      await memory.insertGenerationIfAbsent(memReserved)
      const memSelected = selectedRecord(memReserved)
      assert.equal(
        await memory.compareAndSwap(
          memReserved.recordID,
          memReserved.version,
          memSelected
        ),
        true
      )
      const memReservedAfterSelect = reservedRecord(memSelected)
      assert.equal(
        await memory.compareAndSwap(
          memSelected.recordID,
          memSelected.version,
          memReservedAfterSelect
        ),
        true
      )
      const memBoundary = activeInitialSignerBoundary(memReservedAfterSelect)
      assert.equal(
        await memory.compareAndSwap(
          memReservedAfterSelect.recordID,
          memReservedAfterSelect.version,
          memBoundary
        ),
        true
      )
      const memEvidence = invalidationEvidence(memReserved)
      const memFirst = await memory.invalidateCanonicalProvenance(memEvidence)
      assert.equal(memFirst.length, 1)
      // The double deliberately does not mirror the durable adapter's
      // activation-blocking incident for an active-preparation boundary
      // (see InMemoryP2TRSignatureFraudChallengeOutboxStore's note at
      // `invalidateCanonicalProvenance`), so pin idempotence against the
      // count the first invalidation actually produced rather than a
      // literal, which would encode that separate divergence into this test.
      const memIncidentsAfterFirst = memory.criticalAlerts.filter(
        (alert) => alert.code === "provenance-reconciliation-incident"
      ).length
      const memSecond = await memory.invalidateCanonicalProvenance(memEvidence)
      assert.deepEqual(memSecond, [])

      // Mirror the durable adapter's already-cancelled scenario: transition
      // a queued record through one invalidation, then call again. The
      // in-memory double's exclusion set must agree.
      const memQueuedInitial = outboxRecord(85)
      await memory.insertGenerationIfAbsent(memQueuedInitial)
      const [firstQueuedTransitionMemory] =
        await memory.invalidateCanonicalProvenance(
          invalidationEvidence(memQueuedInitial)
        )
      assert.equal(
        firstQueuedTransitionMemory.status,
        "cancelled-provenance-invalidated"
      )
      const memOnCancelled = await memory.invalidateCanonicalProvenance(
        invalidationEvidence(memQueuedInitial)
      )
      assert.deepEqual(memOnCancelled, [])

      const reconciliationIncidents = memory.criticalAlerts.filter(
        (alert) => alert.code === "provenance-reconciliation-incident"
      )
      // Neither the repeated invalidation nor the invalidation of the
      // already-cancelled record may add an alert.
      assert.equal(reconciliationIncidents.length, memIncidentsAfterFirst)
    } finally {
      await database.client.end()
    }
  }
)

postgresTest(
  "blocks activation when a configured lane loses its barrier row while idle",
  async () => {
    const database = await createTestDatabase()

    // No signer or release I/O anywhere, so every rollup and truth total is
    // zero on both sides and the sum equalities agree. Only an audit that
    // starts from the configured lanes can see that the row the triggers
    // require is gone.
    await database.client.query(
      `DELETE FROM p2tr_signature_fraud_nonce_allocator_safety_barrier`
    )

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    assert.equal(response.payload.state.activeSignerInvocationCount, 0)
    assert.equal(response.payload.state.activeNonceReleaseAttemptCount, 0)
    assert.equal(response.payload.state.unresolvedReleaseBarrierCount, 0)
    assert.equal(response.payload.state.configuredSignerLaneCount, 1)
    assert.equal(response.payload.state.nonceAllocatorBarrierMismatchCount, 1)
    assert.equal(response.payload.state.activationBlocked, true)
    assert.equal(response.payload.state.healthy, false)
    assert.equal(
      response.payload.state.activationBlockingReasons.includes(
        "nonce-allocator-barrier-mismatch"
      ),
      true
    )
    await database.client.end()
  }
)

postgresTest(
  "blocks activation when the barrier table is empty and I/O is outstanding",
  async () => {
    const database = await createTestDatabase()
    await orphanedSignerBoundary(database, 217)

    await database.client.query(
      `DELETE FROM p2tr_signature_fraud_nonce_allocator_safety_barrier`
    )

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    // Every counter reads clean, which is precisely the failure mode: only the
    // whole-store sum equality distinguishes this from an idle service, and the
    // configured-lane audit adds the second mismatch.
    assert.equal(response.payload.state.activeSignerInvocationCount, 0)
    assert.equal(response.payload.state.activeNonceReleaseAttemptCount, 0)
    assert.equal(response.payload.state.nonceAllocatorBarrierMismatchCount, 2)
    assert.equal(response.payload.state.activationBlocked, true)
    assert.equal(
      response.payload.state.activationBlockingReasons.includes(
        "nonce-allocator-barrier-mismatch"
      ),
      true
    )
    await database.client.end()
  }
)

postgresTest(
  "blocks activation when lane counters drift but their total still agrees",
  async () => {
    const database = await createTestDatabase()
    await orphanedSignerBoundary(database, 218)
    const decoySender = Buffer.alloc(20, 0xff)

    // Move the boundary's count onto a second, unrelated lane. The sum is still
    // 1 and still equals ground truth, so only the per-lane grouped equality
    // can see that both lanes are now misattributed.
    await database.client.query(
      `INSERT INTO p2tr_signature_fraud_nonce_allocator_safety_barrier (
           chain_id, sender, active_signer_invocation_count
       ) VALUES (
           (SELECT chain_id
              FROM p2tr_signature_fraud_nonce_allocator_safety_barrier
             WHERE active_signer_invocation_count > 0),
           $1::bytea,
           1
       )`,
      [decoySender]
    )
    await database.client.query(
      `UPDATE p2tr_signature_fraud_nonce_allocator_safety_barrier
          SET active_signer_invocation_count = 0
        WHERE sender <> $1::bytea`,
      [decoySender]
    )
    assert.equal(await barrierSignerInvocationCount(database), 1)

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    assert.equal(response.payload.state.activeSignerInvocationCount, 1)
    assert.equal(response.payload.state.nonceAllocatorBarrierMismatchCount, 2)
    assert.equal(response.payload.state.activationBlocked, true)
    assert.equal(
      response.payload.state.activationBlockingReasons.includes(
        "nonce-allocator-barrier-mismatch"
      ),
      true
    )
    await database.client.end()
  }
)

postgresTest(
  "blocks activation when the global mismatch flag has no supporting evidence",
  async () => {
    const database = await createTestDatabase()
    await insertRecord(database, outboxRecord(219))

    // The flag is a statement about the allocator implementation rather than
    // any one account, so it survives lane keying on its own singleton and both
    // consistency invariants over it stay whole-store. Only this direction is
    // testable: the opposite one -- an unresolved `reservation-release-failed`
    // alert while the flag reads false -- cannot be built, because the alert
    // trigger demands the contract-mismatch result that sets the flag.
    await database.client.query(
      `UPDATE p2tr_signature_fraud_nonce_allocator_global_barrier
          SET contract_mismatch_blocked = true
        WHERE singleton = true`
    )

    await beginSerializable(database.client)
    const response = await activationProvider(
      database.client,
      () => 5_000
    ).attestActivationChallenge(activationRequest)
    await commit(database.client)

    assert.equal(
      response.payload.state.nonceAllocatorContractMismatchBlocked,
      true
    )
    assert.equal(response.payload.state.nonceAllocatorBarrierMismatchCount, 2)
    assert.equal(
      response.payload.state.activationBlockingReasons.includes(
        "nonce-allocator-barrier-mismatch"
      ),
      true
    )
    await database.client.end()
  }
)

// The lane-scoped variants of these two predicates decide whether challenge
// signing is refused on one nonce lane, and both are implemented in SQL that no
// other test executes. Without this, the adapter could filter on the wrong
// column, or not filter at all, and every dispatcher-level test would still
// pass -- they bind to the in-memory double.
postgresTest("scopes the recovery predicates to one nonce lane", async () => {
  const database = await createTestDatabase()
  await orphanedSignerBoundary(database, 220)
  const afterLease = 10_000_000
  const ownLane = { chainID: CHAIN_ID, sender: WALLET.address }
  const otherSender = {
    chainID: CHAIN_ID,
    sender: `0x${"cd".repeat(20)}`,
  }
  const otherChain = { chainID: CHAIN_ID + 1, sender: WALLET.address }

  assert.equal(
    await database.store.hasExpiredPreparationLeases(afterLease),
    true
  )
  assert.equal(
    await database.store.hasExpiredPreparationLeases(afterLease, ownLane),
    true
  )
  // A different account on the same chain, and the same account on a
  // different chain, are both unaffected.
  assert.equal(
    await database.store.hasExpiredPreparationLeases(afterLease, otherSender),
    false
  )
  assert.equal(
    await database.store.hasExpiredPreparationLeases(afterLease, otherChain),
    false
  )
  // The sender is a lookup key, so its spelling must not matter.
  assert.equal(
    await database.store.hasExpiredPreparationLeases(afterLease, {
      chainID: CHAIN_ID,
      sender: WALLET.address.toLowerCase(),
    }),
    true
  )
  await database.client.end()
})

postgresTest(
  "scopes the pending nonce-release predicate to one nonce lane",
  async () => {
    const database = await createTestDatabase()
    await createPendingNonceRelease(database, 221)

    assert.equal(await database.store.hasPendingNonceReleases(), true)
    assert.equal(
      await database.store.hasPendingNonceReleases({
        chainID: CHAIN_ID,
        sender: WALLET.address,
      }),
      true
    )
    assert.equal(
      await database.store.hasPendingNonceReleases({
        chainID: CHAIN_ID,
        sender: `0x${"cd".repeat(20)}`,
      }),
      false
    )
    assert.equal(
      await database.store.hasPendingNonceReleases({
        chainID: CHAIN_ID + 1,
        sender: WALLET.address,
      }),
      false
    )
    await database.client.end()
  }
)

// The one-shot property, which is what makes a provider's answer binding.
// `never-invoked` rests on a provider receipt the watchtower cannot verify --
// the bytes are opaque to it -- so the guarantee it CAN offer is that an
// invocation is answered exactly once: the resolution must name the live
// marker, and it clears that marker in the same transaction. A provider that
// later contradicts itself has nowhere to put the second answer.
postgresTest(
  "answers each signer invocation exactly once, whatever the second answer says",
  async () => {
    const database = await createTestDatabase()
    const { boundary } = await orphanedSignerBoundary(database, 222)

    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary)
      ),
      "acknowledged"
    )
    await commit(database.client)

    // Same invocation, opposite claim. The marker it would have to name is
    // gone, so there is no way to record a contradiction.
    await assert.rejects(
      database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary, {
          outcome: "signed",
          signedTransactionHash: `0x${"5e".repeat(32)}`,
        })
      ),
      /Independent signer-boundary resolution conflicts/
    )

    // Replaying the identical answer is not a contradiction, so it stays
    // idempotent rather than becoming a second, conflicting record.
    await begin(database.client)
    assert.equal(
      await database.store.resolveOrphanedSignerBoundary(
        boundaryResolution(boundary)
      ),
      "acknowledged"
    )
    await commit(database.client)
    const stored = await database.client.query<{ count: string }>(
      `SELECT count(*)::text AS count
         FROM p2tr_signature_fraud_challenge_signer_boundary_resolution`
    )
    assert.equal(stored.rows[0].count, "1")
    await database.client.end()
  }
)

postgresTest(
  "compareAndSwapRetiringUninvokedSignerBoundary persists no resolution row when the CAS loses",
  async () => {
    // In-memory side: race a competing update on the same store so the
    // retirement CAS observes a stale `expectedVersion`. The expected
    // observable contract is `false` and zero rows in `retiredProvenance
    // Incidents`. The PostgreSQL side uses a separate client connection
    // to apply the equivalent race.
    {
      const store = new InMemoryOutboxStore()
      const initial = outboxRecord(86)
      await store.insertGenerationIfAbsent(initial)
      const selected = selectedRecord(initial)
      assert.equal(
        await store.compareAndSwap(initial.recordID, initial.version, selected),
        true
      )
      const reserved = reservedRecord(selected)
      assert.equal(
        await store.compareAndSwap(
          selected.recordID,
          selected.version,
          reserved
        ),
        true
      )
      const boundary = activeInitialSignerBoundary(reserved)
      assert.equal(
        await store.compareAndSwap(
          reserved.recordID,
          reserved.version,
          boundary
        ),
        true
      )
      const invalidated = (
        await store.invalidateCanonicalProvenance(invalidationEvidence(initial))
      )[0]

      const retiredBoundary = {
        signerInvocationID: boundaryInvocationID(1_300),
        startedAtUnixMs: 1_300,
        preparationAttempts: invalidated.preparationAttempts,
        nonceReservationID: invalidated.reservedNonce!.reservationID.toString(),
      }

      // Race: bump the durable record version past what the retirement
      // caller still observes, simulating a competing resolver.
      assert.equal(
        await store.compareAndSwap(invalidated.recordID, invalidated.version, {
          ...invalidated,
          version: invalidated.version + 1,
          updatedAtUnixMs: 2_100,
        }),
        true
      )

      const result = await store.compareAndSwapRetiringUninvokedSignerBoundary(
        invalidated.recordID,
        invalidated.version,
        {
          ...invalidated,
          version: invalidated.version + 1,
          activeSignerInvocationStartedAtUnixMs: undefined,
          activeSignerInvocationID: undefined,
          updatedAtUnixMs: 2_400,
        },
        retiredBoundary,
        2_400
      )
      assert.equal(result, false)
      assert.equal(store.retiredProvenanceIncidents.length, 0)
    }

    // PostgreSQL side: a second client in the same schema races the bump.
    const database = await createTestDatabase()
    try {
      const initial = outboxRecord(86)
      await insertRecord(database, initial)
      const reserved = await advanceToReservation(database, initial)
      const boundary = activeInitialSignerBoundary(reserved)
      await begin(database.client)
      assert.equal(
        await database.store.compareAndSwap(
          reserved.recordID,
          reserved.version,
          boundary
        ),
        true
      )
      await commit(database.client)

      await begin(database.client)
      const [invalidated] = await database.store.invalidateCanonicalProvenance(
        invalidationEvidence(initial)
      )
      await commit(database.client)

      const retiredBoundary = {
        signerInvocationID: boundaryInvocationID(1_300),
        startedAtUnixMs: 1_300,
        preparationAttempts: invalidated.preparationAttempts,
        nonceReservationID: invalidated.reservedNonce!.reservationID.toString(),
      }

      const claimClient = await openSchemaClient(database.schema)
      const claimStore = createStore(claimClient)
      try {
        await begin(claimClient)
        assert.equal(
          await claimStore.compareAndSwap(
            invalidated.recordID,
            invalidated.version,
            {
              ...invalidated,
              version: invalidated.version + 1,
              updatedAtUnixMs: 2_100,
            }
          ),
          true
        )
        await commit(claimClient)

        await begin(database.client)
        const result =
          await database.store.compareAndSwapRetiringUninvokedSignerBoundary(
            invalidated.recordID,
            invalidated.version,
            {
              ...invalidated,
              version: invalidated.version + 1,
              activeSignerInvocationStartedAtUnixMs: undefined,
              activeSignerInvocationID: undefined,
              updatedAtUnixMs: 2_400,
            },
            retiredBoundary,
            2_400
          )
        await commit(database.client)
        assert.equal(result, false)

        const resolutions = await database.client.query<{ count: string }>(
          `SELECT count(*)::text AS count
             FROM p2tr_signature_fraud_challenge_provenance_incident_resolution`
        )
        assert.equal(Number(resolutions.rows[0].count), 0)
      } finally {
        await claimClient.end()
      }
    } finally {
      await database.client.end()
    }
  }
)

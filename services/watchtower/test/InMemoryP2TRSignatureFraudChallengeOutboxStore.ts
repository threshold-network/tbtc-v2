/**
 * Shared in-memory `P2TRSignatureFraudChallengeOutboxStore` test double.
 *
 * The dispatcher unit tests and the PostgreSQL adapter parity tests both bind
 * to this class so a divergence between the process-local double and the
 * durable adapter is caught by an executable test instead of only in
 * production.
 */
import {
  Hex,
  inspectP2TRSignatureFraudPreparedTransactionEnvelope,
  recoverP2TRSignatureFraudSignedTransactionEnvelope,
} from "@keep-network/tbtc-v2.ts"

import {
  P2TRSignatureFraudAmbiguousNonceReleaseInvocation,
  P2TRSignatureFraudCanonicalProvenanceBinding,
  P2TRSignatureFraudCanonicalProvenanceInvalidationEvidence,
  P2TRSignatureFraudChallengeOutboxEligibilitySnapshot,
  P2TRSignatureFraudChallengeOutboxPage,
  P2TRSignatureFraudChallengeOutboxPageRequest,
  P2TRSignatureFraudChallengeOutboxRecord,
  P2TRSignatureFraudChallengeOutboxStatus,
  P2TRSignatureFraudChallengeOutboxStore,
  P2TRSignatureFraudIndependentNonceReleaseResolution,
  P2TRSignatureFraudIndependentSignerBoundaryResolution,
  P2TRSignatureFraudJournaledSignedTransaction,
  P2TRSignatureFraudNormalizedSignerBoundaryResolution,
  P2TRSignatureFraudLegacySubmissionQuarantine,
  P2TRSignatureFraudNonceReleaseAttempt,
  P2TRSignatureFraudNonceReleaseAttemptResult,
  P2TRSignatureFraudNonceReleasePage,
  P2TRSignatureFraudNonceReleasePageRequest,
  P2TRSignatureFraudNonceReleaseRequest,
  P2TRSignatureFraudOutboxCriticalAlert,
  P2TRSignatureFraudSignerQuarantine,
  P2TRSignatureFraudSigningLane,
  computeP2TRSignatureFraudNonceReleaseRequestID,
  computeP2TRSignatureFraudNonceReleaseResolutionEvidenceDigest,
  appendSignerQuarantine,
  assertP2TRSignatureFraudOrphanedSignerBoundaryOwnership,
  validateP2TRSignatureFraudIndependentSignerBoundaryResolution,
  normalizeP2TRSignatureFraudSigningLane,
} from "../src/P2TRSignatureFraudChallengeOutbox.js"

/** Mirrors the PostgreSQL adapter's tolerance for an unprefixed `Hex` render. */
const prefixedReservationID = (value: string): string =>
  normalizeKey(value.startsWith("0x") ? value : `0x${value}`)

/**
 * Stable identity for a signer quarantine. The PostgreSQL adapter hashes the
 * whole structure; the double only needs the same equivalence classes.
 */
const signerQuarantineIdentity = (
  quarantine: P2TRSignatureFraudSignerQuarantine
): string =>
  JSON.stringify(
    Object.keys(quarantine)
      .sort()
      .map((name) => [
        name,
        (quarantine as unknown as Record<string, unknown>)[name],
      ])
  )

export const normalizeKey = (value: Hex | string): string =>
  value instanceof Hex
    ? value.toPrefixedString().toLowerCase()
    : value.toLowerCase()

const nonceLaneKey = (chainID: number, sender: string): string =>
  `${chainID}:${sender.toLowerCase()}`

const hexByteLength = (value: Hex | string): number => {
  const rendered =
    value instanceof Hex ? value.toPrefixedString() : value.toLowerCase()
  return (rendered.startsWith("0x") ? rendered.length - 2 : rendered.length) / 2
}

const WRONG_LANE_SIGNER_QUARANTINE_REASONS: readonly P2TRSignatureFraudSignerQuarantine["reasonCode"][] =
  ["wrong-chain", "wrong-sender", "wrong-nonce", "ambiguous-signer-invocation"]

/** Mirrors the adapter: a quarantine derived for exactly this reservation. */
const quarantinesReservation = (
  quarantine: P2TRSignatureFraudSignerQuarantine,
  reservation: NonNullable<
    P2TRSignatureFraudChallengeOutboxRecord["reservedNonce"]
  >
): boolean =>
  quarantine.laneID === reservation.laneID &&
  quarantine.signerIdentity === reservation.signerIdentity &&
  normalizeKey(quarantine.expectedSender) ===
    normalizeKey(reservation.sender) &&
  quarantine.expectedNonce === reservation.nonce &&
  quarantine.reservationID !== undefined &&
  prefixedReservationID(quarantine.reservationID) ===
    normalizeKey(reservation.reservationID)

/**
 * Mirrors the escaped-envelope trigger: whether a wrong-lane reason says how
 * signed bytes left the reserved lane.
 */
const classifiesWrongLaneEnvelope = (
  reasonCode: P2TRSignatureFraudSignerQuarantine["reasonCode"],
  expectedChainID: number,
  reservation: NonNullable<
    P2TRSignatureFraudChallengeOutboxRecord["reservedNonce"]
  >,
  transaction: { chainID: number; sender: string; nonce: number }
): boolean => {
  const sameChain = transaction.chainID === expectedChainID
  const sameSender =
    normalizeKey(transaction.sender) === normalizeKey(reservation.sender)
  switch (reasonCode) {
    case "wrong-chain":
      return !sameChain
    case "wrong-sender":
      return sameChain && !sameSender
    case "wrong-nonce":
      return sameChain && sameSender && transaction.nonce !== reservation.nonce
    case "ambiguous-signer-invocation":
      return true
    default:
      return false
  }
}

/**
 * Mirrors the durable adapter's `status NOT IN (...)` exclusion clause in
 * `invalidateCanonicalProvenance`. Any record whose status is in this set or
 * which already carries `provenanceInvalidationEvidence` is a no-op for a
 * second or late invalidation, exactly as the `provenance_invalidation_id
 * IS NULL AND status NOT IN (...)` predicate would behave against Postgres.
 */
const INVALIDATED_PROVENANCE_EXCLUDED_STATUSES: readonly P2TRSignatureFraudChallengeOutboxStatus[] =
  [
    "cancelled-before-broadcast",
    "cancelled-honest-spend",
    "cancelled-reorg",
    "cancelled-provenance-invalidated",
  ]

export const normalizeOwner = (value: string): string => {
  const normalized = value.trim()
  if (
    normalized.length === 0 ||
    normalized.length > 128 ||
    !/^[\x21-\x7e](?:[\x20-\x7e]{0,126}[\x21-\x7e])?$/.test(normalized)
  ) {
    throw new Error("nonce-release owner is invalid")
  }
  return normalized
}

export class InMemoryOutboxStore
  implements P2TRSignatureFraudChallengeOutboxStore
{
  constructor(
    private readonly assertIndependentSignerBoundaryResolution: (
      record: P2TRSignatureFraudChallengeOutboxRecord,
      resolution: P2TRSignatureFraudNormalizedSignerBoundaryResolution
    ) => true | Promise<true> = () => true
  ) {}

  readonly p2trSignatureFraudWatchtowerStoreProfile =
    "transactional-production" as const
  readonly p2trSignatureFraudWatchtowerTransactionalStoreID = "outbox.test"
  readonly retryablePersistenceErrors = new Set<unknown>()
  readonly records = new Map<string, P2TRSignatureFraudChallengeOutboxRecord>()
  readonly quarantines: P2TRSignatureFraudLegacySubmissionQuarantine[] = []
  readonly criticalAlerts: P2TRSignatureFraudOutboxCriticalAlert[] = []
  /** Append-only retirement evidence, mirroring the PostgreSQL table. */
  readonly retiredProvenanceIncidents: {
    recordID: string
    signerInvocationID: string
    boundaryStartedAtUnixMs: number
    preparationAttempts: number
    nonceReservationID: string
    resolvedAtUnixMs: number
  }[] = []
  readonly nonceReleaseRequests = new Map<
    string,
    P2TRSignatureFraudNonceReleaseRequest
  >()
  readonly nonceReleaseAttempts = new Map<
    string,
    P2TRSignatureFraudNonceReleaseAttempt[]
  >()
  readonly nonceReleaseResults = new Map<
    string,
    Map<number, "acknowledged" | "ambiguous">
  >()
  readonly nonceReleaseInvocations = new Set<string>()
  readonly nonceReleaseInvocationTimes = new Map<string, number>()
  readonly nonceReleaseAmbiguousResponseDigests = new Map<string, string>()
  readonly unsafeNonceReleaseInvocations = new Set<string>()
  readonly nonceReleaseResolutions = new Map<
    string,
    "released" | "already-released" | "terminal-unsafe"
  >()
  /** Append-only orphaned-boundary evidence, mirroring the PostgreSQL table. */
  readonly signerBoundaryResolutions = new Map<
    string,
    {
      outcome: "never-invoked" | "signed" | "terminal-unsafe" | "nonce-consumed"
      evidenceDigest: string
      signedTransactionHash?: string
      providerTombstone?: {
        invocationID: string
        tombstonedAtUnixMs: number
        receiptDigest: string
      }
      resolvedAtUnixMs: number
    }
  >()
  readonly nonceReleaseContractMismatchBlockedLanes = new Set<string>()
  /**
   * Record and reservation keys of burn signer responses, by burn invocation
   * and transaction hash, mirroring the table that records each response even
   * when its bytes were journaled elsewhere or kept only as metadata.
   */
  readonly contestedNonceBurnResponses = new Map<string, string>()
  /**
   * Hashes the forensic tables journaled, including bytes kept only as
   * metadata, which the records themselves do not hold.
   */
  readonly journaledSignedTransactions = new Set<string>()
  /**
   * Record keys and hashes of bytes journaled under a record, or returned by
   * its challenge signer once another record journaled them, mirroring the
   * forensic rows and challenge responses that stand for bytes the record
   * itself does not hold.
   */
  readonly recordSignedTransactions = new Set<string>()
  /**
   * Challenge invocations and the hashes they returned once another capture
   * had already journaled the bytes, mirroring the challenge rows of the
   * PostgreSQL signer-response table.
   */
  readonly challengeSignerResponses = new Set<string>()
  /**
   * The authenticated hash and lane of every signed transaction a record's
   * captures journaled or responded to, by record key and hash.
   */
  readonly journaledRecordTransactions = new Map<
    string,
    P2TRSignatureFraudJournaledSignedTransaction
  >()
  eligibilitySnapshot?: P2TRSignatureFraudChallengeOutboxEligibilitySnapshot
  readonly invalidatedProvenanceFingerprints = new Set<string>()
  beforeProvenanceCAS?: (
    current: P2TRSignatureFraudChallengeOutboxRecord,
    next: P2TRSignatureFraudChallengeOutboxRecord
  ) => Promise<void>

  assertExternalIOTransactionBoundary(): void {}

  isP2TRSignatureFraudWatchtowerPersistenceRetryable(error: unknown): boolean {
    return this.retryablePersistenceErrors.has(error)
  }

  async insertGenerationIfAbsent(
    record: P2TRSignatureFraudChallengeOutboxRecord
  ): Promise<P2TRSignatureFraudChallengeOutboxRecord> {
    const key = normalizeKey(record.recordID)
    const existing = this.records.get(key)
    if (existing !== undefined) return existing
    for (const durable of this.records.values()) {
      if (
        normalizeKey(durable.seriesID) === normalizeKey(record.seriesID) &&
        durable.generation === record.generation
      ) {
        return durable
      }
    }
    if (this.hasLaneConflict(key, record)) {
      throw new Error("sender lane conflict")
    }
    this.records.set(key, record)
    return record
  }

  async get(
    recordID: string
  ): Promise<P2TRSignatureFraudChallengeOutboxRecord | undefined> {
    return this.records.get(normalizeKey(recordID))
  }

  async getLatest(
    seriesID: string
  ): Promise<P2TRSignatureFraudChallengeOutboxRecord | undefined> {
    return [...this.records.values()]
      .filter(
        (record) => normalizeKey(record.seriesID) === normalizeKey(seriesID)
      )
      .sort((left, right) => right.generation - left.generation)[0]
  }

  async isSignerQuarantined(
    chainID: number,
    signerIdentity: string
  ): Promise<boolean> {
    return [...this.records.values()].some(
      (record) =>
        record.intent.chainID === chainID &&
        (record.signerQuarantines ?? []).some(
          (quarantine) => quarantine.signerIdentity === signerIdentity
        )
    )
  }

  async hasExpiredPreparationLeases(
    nowUnixMs: number,
    lane?: P2TRSignatureFraudSigningLane
  ): Promise<boolean> {
    const normalized =
      lane === undefined
        ? undefined
        : normalizeP2TRSignatureFraudSigningLane(lane)
    return [...this.records.values()].some(
      (record) =>
        record.status === "preparing" &&
        record.preparationLease !== undefined &&
        record.preparationLease.expiresAtUnixMs <= nowUnixMs &&
        (normalized === undefined ||
          // Mirrors the adapter exactly, including the released-lane exclusion:
          // a record that surrendered its lane is not occupying it. The
          // adapter writes `lane_released_at_unix_ms` exactly when
          // `finalNonceResolution` is set, so this is the same predicate.
          (record.finalNonceResolution === undefined &&
            record.preparationSender !== undefined &&
            normalizeP2TRSignatureFraudSigningLane({
              chainID: record.intent.chainID,
              sender: record.preparationSender,
            }).sender === normalized.sender &&
            record.intent.chainID === normalized.chainID))
    )
  }

  async hasPendingNonceReleases(
    lane?: P2TRSignatureFraudSigningLane
  ): Promise<boolean> {
    const normalized =
      lane === undefined
        ? undefined
        : normalizeP2TRSignatureFraudSigningLane(lane)
    return [...this.nonceReleaseRequests.entries()].some(([id, request]) => {
      if (this.releaseAcknowledged(id)) return false
      if (normalized === undefined) return true
      // The reservation carries the sender but not the chain, so the chain
      // comes from the record the release belongs to -- the same join the
      // adapter gets for free from the release-request row.
      const chainID = this.records.get(request.recordID)?.intent.chainID
      return (
        chainID === normalized.chainID &&
        normalizeP2TRSignatureFraudSigningLane({
          chainID: normalized.chainID,
          sender: request.reservation.sender,
        }).sender === normalized.sender
      )
    })
  }

  async hasExpiredPreparationLeasesForLane(
    chainID: number,
    sender: string,
    nowUnixMs: number
  ): Promise<boolean> {
    const lane = nonceLaneKey(chainID, sender)
    return [...this.records.values()].some(
      (record) =>
        record.status === "preparing" &&
        record.preparationLease !== undefined &&
        record.preparationLease.expiresAtUnixMs <= nowUnixMs &&
        record.preparationSender !== undefined &&
        nonceLaneKey(record.intent.chainID, record.preparationSender) === lane
    )
  }

  async hasPendingNonceReleasesForLane(
    chainID: number,
    sender: string
  ): Promise<boolean> {
    const lane = nonceLaneKey(chainID, sender)
    return [...this.nonceReleaseRequests.entries()].some(
      ([id, request]) =>
        !this.releaseAcknowledged(id) &&
        this.nonceReleaseLaneKey(request) === lane
    )
  }

  async getNonceReleaseRequest(
    releaseRequestID: string
  ): Promise<P2TRSignatureFraudNonceReleaseRequest | undefined> {
    return this.currentReleaseRequest(normalizeKey(releaseRequestID))
  }

  async listPendingNonceReleases(
    request: P2TRSignatureFraudNonceReleasePageRequest
  ): Promise<P2TRSignatureFraudNonceReleasePage> {
    const pending = [...this.nonceReleaseRequests.keys()]
      .filter((id) => !this.releaseAcknowledged(id))
      .sort()
      .filter(
        (id) =>
          request.cursor === undefined || id > normalizeKey(request.cursor)
      )
    const ids = pending.slice(0, request.limit)
    return {
      requests: ids.map((id) => this.currentReleaseRequest(id)!),
      nextCursor:
        pending.length > request.limit ? ids[ids.length - 1] : undefined,
    }
  }

  async getActiveAmbiguousNonceReleaseInvocation(
    nowUnixMs: number
  ): Promise<P2TRSignatureFraudAmbiguousNonceReleaseInvocation | undefined> {
    const candidates: {
      invocation: P2TRSignatureFraudAmbiguousNonceReleaseInvocation
      chainID: number
      sender: string
    }[] = []
    for (const [id] of this.nonceReleaseRequests) {
      const attempts = this.nonceReleaseAttempts.get(id) ?? []
      const attempt = attempts[attempts.length - 1]
      if (attempt === undefined) continue
      const key = `${id}:${attempt.attemptSequence}`
      const invokedAtUnixMs = this.nonceReleaseInvocationTimes.get(key)
      if (
        invokedAtUnixMs === undefined ||
        this.nonceReleaseResolutions.has(key) ||
        this.releaseAcknowledged(id)
      ) {
        continue
      }
      const result = this.nonceReleaseResults
        .get(id)
        ?.get(attempt.attemptSequence)
      const ambiguousError = this.unsafeNonceReleaseInvocations.has(key)
      if (
        (result === undefined && attempt.expiresAtUnixMs > nowUnixMs) ||
        (result !== undefined && !ambiguousError)
      ) {
        continue
      }
      const request = this.currentReleaseRequest(id)
      if (request === undefined) {
        throw new Error("active nonce-release invocation lacks its request")
      }
      const record = this.records.get(normalizeKey(request.recordID))
      if (record === undefined) {
        throw new Error("active nonce-release invocation lacks its record")
      }
      candidates.push({
        invocation: {
          request,
          attempt,
          invokedAtUnixMs,
          ambiguousResponseDigest:
            this.nonceReleaseAmbiguousResponseDigests.get(key),
        },
        chainID: record.intent.chainID,
        sender: request.reservation.sender.toLowerCase(),
      })
    }
    // PostgreSQL orders its per-lane barriers by (chain_id, sender) and returns
    // one recoverable invocation per call. Keep the shared test double on that
    // contract so valid multi-lane recovery states receive parity coverage.
    candidates.sort(
      (left, right) =>
        left.chainID - right.chainID ||
        left.sender.localeCompare(right.sender) ||
        normalizeKey(left.invocation.request.releaseRequestID).localeCompare(
          normalizeKey(right.invocation.request.releaseRequestID)
        )
    )
    return candidates[0]?.invocation
  }

  async claimNonceReleaseAttempt(
    releaseRequestID: string,
    owner: string,
    startedAtUnixMs: number,
    expiresAtUnixMs: number
  ): Promise<P2TRSignatureFraudNonceReleaseAttempt | undefined> {
    const id = normalizeKey(releaseRequestID)
    const normalizedOwner = normalizeOwner(owner)
    const request = this.nonceReleaseRequests.get(id)
    if (
      request === undefined ||
      this.nonceReleaseContractMismatchBlockedLanes.has(
        this.nonceReleaseLaneKey(request) ?? ""
      ) ||
      this.releaseAcknowledged(id)
    ) {
      return undefined
    }
    const attempts = this.nonceReleaseAttempts.get(id) ?? []
    const latest = attempts[attempts.length - 1]
    if (latest !== undefined) {
      const completed = this.nonceReleaseResults
        .get(id)
        ?.has(latest.attemptSequence)
      if (
        !completed &&
        (this.nonceReleaseInvocations.has(`${id}:${latest.attemptSequence}`) ||
          latest.expiresAtUnixMs > startedAtUnixMs)
      ) {
        if (
          !this.nonceReleaseInvocations.has(
            `${id}:${latest.attemptSequence}`
          ) &&
          latest.owner === normalizedOwner
        ) {
          return latest
        }
        return undefined
      }
      if (
        this.unsafeNonceReleaseInvocations.has(
          `${id}:${latest.attemptSequence}`
        )
      ) {
        return undefined
      }
    }
    const attempt = {
      releaseRequestID: id,
      attemptSequence: attempts.length + 1,
      owner: normalizedOwner,
      startedAtUnixMs,
      expiresAtUnixMs,
    }
    this.nonceReleaseAttempts.set(id, [...attempts, attempt])
    return attempt
  }

  async beginNonceReleaseAttempt(
    attempt: P2TRSignatureFraudNonceReleaseAttempt,
    invokedAtUnixMs: number
  ): Promise<boolean> {
    const id = normalizeKey(attempt.releaseRequestID)
    const attempts = this.nonceReleaseAttempts.get(id) ?? []
    const latest = attempts[attempts.length - 1]
    const key = `${id}:${attempt.attemptSequence}`
    const attemptOwner = normalizeOwner(attempt.owner)
    const request = this.nonceReleaseRequests.get(id)
    const lane =
      request === undefined ? undefined : this.nonceReleaseLaneKey(request)
    const laneHasActiveSigner =
      lane !== undefined &&
      [...this.records.values()].some(
        (record) =>
          record.activeSignerInvocationStartedAtUnixMs !== undefined &&
          record.preparationSender !== undefined &&
          nonceLaneKey(record.intent.chainID, record.preparationSender) === lane
      )
    const laneHasActiveRelease =
      lane !== undefined &&
      [...this.nonceReleaseInvocations].some((invocationKey) => {
        const [releaseID] = invocationKey.split(":")
        const activeRequest = this.nonceReleaseRequests.get(releaseID)
        return (
          activeRequest !== undefined &&
          !this.releaseAcknowledged(releaseID) &&
          this.nonceReleaseLaneKey(activeRequest) === lane
        )
      })
    const invocationAlreadyExists = this.nonceReleaseInvocations.has(key)
    if (invocationAlreadyExists) {
      return (
        latest !== undefined &&
        latest.attemptSequence === attempt.attemptSequence &&
        latest.owner === attemptOwner &&
        latest.startedAtUnixMs === attempt.startedAtUnixMs &&
        latest.expiresAtUnixMs === attempt.expiresAtUnixMs &&
        this.nonceReleaseInvocationTimes.get(key) === invokedAtUnixMs
      )
    }
    if (
      request === undefined ||
      laneHasActiveSigner ||
      laneHasActiveRelease ||
      latest === undefined ||
      latest.attemptSequence !== attempt.attemptSequence ||
      latest.owner !== attemptOwner ||
      latest.startedAtUnixMs !== attempt.startedAtUnixMs ||
      latest.expiresAtUnixMs !== attempt.expiresAtUnixMs ||
      invokedAtUnixMs < attempt.startedAtUnixMs ||
      invokedAtUnixMs > attempt.expiresAtUnixMs ||
      this.nonceReleaseResults.get(id)?.has(attempt.attemptSequence)
    ) {
      return false
    }
    this.nonceReleaseInvocations.add(key)
    this.nonceReleaseInvocationTimes.set(key, invokedAtUnixMs)
    return true
  }

  async recordNonceReleaseAttemptResult(
    attempt: P2TRSignatureFraudNonceReleaseAttempt,
    result: P2TRSignatureFraudNonceReleaseAttemptResult
  ): Promise<"acknowledged" | "ambiguous"> {
    const id = normalizeKey(attempt.releaseRequestID)
    const attemptOwner = normalizeOwner(attempt.owner)
    const attempts = this.nonceReleaseAttempts.get(id) ?? []
    const durable = attempts.find(
      (candidate) => candidate.attemptSequence === attempt.attemptSequence
    )
    if (
      durable === undefined ||
      durable.owner !== attemptOwner ||
      durable.startedAtUnixMs !== attempt.startedAtUnixMs ||
      durable.expiresAtUnixMs !== attempt.expiresAtUnixMs
    ) {
      throw new Error("nonce-release attempt token mismatch")
    }
    const currentAndOnTime =
      attempts[attempts.length - 1].attemptSequence ===
        attempt.attemptSequence &&
      this.nonceReleaseInvocations.has(`${id}:${attempt.attemptSequence}`) &&
      result.recordedAtUnixMs >= attempt.startedAtUnixMs &&
      result.recordedAtUnixMs <= attempt.expiresAtUnixMs
    const acknowledged =
      (result.kind === "released" || result.kind === "already-released") &&
      currentAndOnTime
    const results = this.nonceReleaseResults.get(id) ?? new Map()
    if (!results.has(attempt.attemptSequence)) {
      results.set(
        attempt.attemptSequence,
        acknowledged ? "acknowledged" : "ambiguous"
      )
      this.nonceReleaseResults.set(id, results)
      if (
        result.kind === "ambiguous-error" &&
        this.nonceReleaseInvocations.has(`${id}:${attempt.attemptSequence}`)
      ) {
        this.unsafeNonceReleaseInvocations.add(
          `${id}:${attempt.attemptSequence}`
        )
        this.nonceReleaseAmbiguousResponseDigests.set(
          `${id}:${attempt.attemptSequence}`,
          normalizeKey(result.responseDigest)
        )
      }
    }
    if (result.kind === "contract-mismatch") {
      const request = this.nonceReleaseRequests.get(id)
      const lane =
        request === undefined ? undefined : this.nonceReleaseLaneKey(request)
      if (lane !== undefined) {
        this.nonceReleaseContractMismatchBlockedLanes.add(lane)
      }
      const record =
        request === undefined
          ? undefined
          : this.records.get(normalizeKey(request.recordID))
      if (request !== undefined && record !== undefined) {
        const quarantine: P2TRSignatureFraudSignerQuarantine = {
          laneID: request.reservation.laneID,
          signerIdentity: request.reservation.signerIdentity,
          expectedSender: request.reservation.sender,
          reasonCode: "reservation-provider-failure",
          quarantinedAtUnixMs: result.recordedAtUnixMs,
          reason: result.detail,
          detailsDigest: result.responseDigest,
        }
        this.records.set(normalizeKey(record.recordID), {
          ...record,
          signerQuarantines: [...(record.signerQuarantines ?? []), quarantine],
        })
        if (
          !this.criticalAlerts.some(
            (alert) =>
              alert.recordID === record.recordID &&
              alert.generation === record.generation &&
              alert.code === "reservation-release-failed"
          )
        ) {
          this.criticalAlerts.push({
            code: "reservation-release-failed",
            seriesID: record.seriesID,
            recordID: record.recordID,
            generation: record.generation,
            activationBlocking: true,
            createdAtUnixMs: result.recordedAtUnixMs,
            detail: result.detail,
          })
        }
      }
    }
    return results.get(attempt.attemptSequence)!
  }

  async resolveAmbiguousNonceRelease(
    resolution: P2TRSignatureFraudIndependentNonceReleaseResolution
  ): Promise<"acknowledged" | "unsafe"> {
    const id = normalizeKey(resolution.releaseRequestID)
    const key = `${id}:${resolution.attemptSequence}`
    const attemptOwner = normalizeOwner(resolution.attemptOwner)
    const attempt = (this.nonceReleaseAttempts.get(id) ?? []).find(
      (candidate) => candidate.attemptSequence === resolution.attemptSequence
    )
    if (
      attempt === undefined ||
      !this.nonceReleaseInvocations.has(key) ||
      attempt.owner !== attemptOwner ||
      attempt.startedAtUnixMs !== resolution.attemptStartedAtUnixMs ||
      attempt.expiresAtUnixMs !== resolution.attemptExpiresAtUnixMs ||
      computeP2TRSignatureFraudNonceReleaseResolutionEvidenceDigest({
        releaseRequestID: id,
        attemptSequence: resolution.attemptSequence,
        attemptOwner,
        attemptStartedAtUnixMs: resolution.attemptStartedAtUnixMs,
        attemptExpiresAtUnixMs: resolution.attemptExpiresAtUnixMs,
        invokedAtUnixMs: resolution.invokedAtUnixMs,
        outcome: resolution.outcome,
        providerEvidenceDigest: resolution.providerEvidenceDigest,
      }) !== normalizeKey(resolution.evidenceDigest) ||
      this.nonceReleaseInvocationTimes.get(key) !==
        resolution.invokedAtUnixMs ||
      resolution.canonicalAttestations.length !== 2 ||
      resolution.canonicalAttestations[0].trustDomainID ===
        resolution.canonicalAttestations[1].trustDomainID ||
      resolution.canonicalAttestations[0].independenceDomainID ===
        resolution.canonicalAttestations[1].independenceDomainID ||
      resolution.canonicalAttestations.some(
        (attestation) =>
          normalizeKey(attestation.evidenceDigest) !==
          normalizeKey(resolution.evidenceDigest)
      )
    ) {
      throw new Error("independent nonce-release resolution is invalid")
    }
    const existing = this.nonceReleaseResolutions.get(key)
    if (existing !== undefined && existing !== resolution.outcome) {
      throw new Error("independent nonce-release resolution conflicts")
    }
    this.nonceReleaseResolutions.set(key, resolution.outcome)
    if (resolution.outcome === "terminal-unsafe") {
      const request = this.nonceReleaseRequests.get(id)
      const lane =
        request === undefined ? undefined : this.nonceReleaseLaneKey(request)
      if (lane !== undefined) {
        this.nonceReleaseContractMismatchBlockedLanes.add(lane)
      }
      return "unsafe"
    }
    return "acknowledged"
  }

  /**
   * Mirrors `PostgresP2TRSignatureFraudChallengeOutboxStore`'s orphaned-boundary
   * resolver. Both stores share one validator and one durable-state predicate,
   * so their rejection messages are identical rather than merely similar, and
   * both perform exactly the same effects for each outcome.
   */
  async resolveOrphanedSignerBoundary(
    resolution: P2TRSignatureFraudIndependentSignerBoundaryResolution
  ): Promise<"acknowledged" | "unsafe"> {
    const normalized =
      validateP2TRSignatureFraudIndependentSignerBoundaryResolution(resolution)
    const current = this.records.get(normalizeKey(normalized.recordID))
    if (current === undefined) {
      throw new Error(
        "Orphaned signer boundary resolution names an absent outbox record"
      )
    }
    // Mirrors the PRIMARY KEY (record_id, signer_invocation_id) the adapter
    // now probes. Keying on anything else lets the double accept a second
    // resolution PostgreSQL would reject as a duplicate, or vice versa.
    const key = [
      normalizeKey(normalized.recordID),
      normalizeKey(normalized.signerInvocationID),
    ].join(":")
    const existing = this.signerBoundaryResolutions.get(key)
    if (existing !== undefined) {
      if (
        existing.outcome !== normalized.outcome ||
        existing.evidenceDigest !== normalized.evidenceDigest
      ) {
        throw new Error("Independent signer-boundary resolution conflicts")
      }
      return normalized.outcome === "terminal-unsafe"
        ? "unsafe"
        : "acknowledged"
    }
    assertP2TRSignatureFraudOrphanedSignerBoundaryOwnership(current, normalized)
    // Mirrors the resolution trigger: a burn signer's response for this
    // reservation is escape evidence even when the record could not keep it.
    if (
      normalized.outcome === "never-invoked" &&
      [...this.contestedNonceBurnResponses.values()].includes(
        [
          normalizeKey(normalized.recordID),
          normalizeKey(normalized.nonceReservationID),
        ].join(":")
      )
    ) {
      throw new Error(
        "Orphaned signer boundary resolution requires a boundary with no signer escape evidence"
      )
    }
    if (
      (await this.assertIndependentSignerBoundaryResolution(
        current,
        normalized
      )) !== true
    ) {
      throw new Error(
        "Independent signer-boundary resolution authentication failed"
      )
    }
    // The adapter's evidence insert and its effects share one transaction, so
    // this double must never retain evidence for effects that did not land.
    const appendEvidence = (): void => {
      this.signerBoundaryResolutions.set(key, {
        outcome: normalized.outcome,
        evidenceDigest: normalized.evidenceDigest,
        signedTransactionHash: normalized.signedTransactionHash,
        providerTombstone: normalized.providerTombstone,
        resolvedAtUnixMs: normalized.resolvedAtUnixMs,
      })
    }
    if (normalized.outcome === "nonce-consumed") {
      // Mirrors the adapter exactly: move to a status the guard-void trigger
      // refuses to free a nonce from, retain the reservation as the capture
      // anchor, and clear the marker.
      const settled: P2TRSignatureFraudChallengeOutboxRecord = {
        ...current,
        version: current.version + 1,
        status:
          current.provenanceInvalidationEvidence === undefined
            ? "quarantined"
            : "provenance-invalidated-awaiting-reconciliation",
        // `quarantined` with a returned-signer marker requires a signer
        // quarantine, and the honest one is ambiguity: the signer was invoked
        // and nothing here establishes what it did. The chain settled the
        // NONCE, not the signer's behaviour.
        signerQuarantines:
          current.provenanceInvalidationEvidence !== undefined ||
          current.signerInvocationStartedAtUnixMs === undefined ||
          current.reservedNonce === undefined
            ? current.signerQuarantines
            : appendSignerQuarantine(
                current.signerQuarantines,
                current.reservedNonce,
                normalized.resolvedAtUnixMs,
                "The reserved nonce was consumed at finality while this signer invocation was unresolved",
                "ambiguous-signer-invocation"
              ),
        preparationLease: undefined,
        preparationResumeStatus: undefined,
        activeSignerInvocationStartedAtUnixMs: undefined,
        activeSignerInvocationID: undefined,
        updatedAtUnixMs: Math.max(
          current.updatedAtUnixMs,
          normalized.resolvedAtUnixMs
        ),
        lastError:
          "The reserved nonce was consumed at finality, so any signer bytes for it are inert",
      }
      if (
        !(await this.compareAndSwap(
          normalized.recordID,
          current.version,
          settled
        ))
      ) {
        throw new Error(
          "Nonce-consumed signer boundary resolution lost its barrier-clearing swap"
        )
      }
      appendEvidence()
      return "acknowledged"
    }
    if (normalized.outcome === "never-invoked") {
      const retainedBurnState =
        current.contestedNonceBurnClaim !== undefined ||
        current.contestedNonceBurn !== undefined
      const cleared: P2TRSignatureFraudChallengeOutboxRecord = {
        ...current,
        version: current.version + 1,
        status: retainedBurnState
          ? current.provenanceInvalidationEvidence === undefined
            ? "quarantined"
            : "provenance-invalidated-awaiting-reconciliation"
          : current.status,
        preparationLease: retainedBurnState
          ? undefined
          : current.preparationLease,
        preparationResumeStatus: retainedBurnState
          ? undefined
          : current.preparationResumeStatus,
        activeSignerInvocationStartedAtUnixMs: undefined,
        activeSignerInvocationID: undefined,
        updatedAtUnixMs: Math.max(
          current.updatedAtUnixMs,
          normalized.resolvedAtUnixMs
        ),
        lastError:
          "Independent attestation proved the orphaned signer boundary never reached the signer",
      }
      // Mirrors the PostgreSQL adapter: a retained burn claim or signed burn
      // keeps the record's incidents open.
      if (
        !(retainedBurnState
          ? await this.compareAndSwap(
              normalized.recordID,
              current.version,
              cleared
            )
          : await this.compareAndSwapRetiringUninvokedSignerBoundary(
              normalized.recordID,
              current.version,
              cleared,
              {
                signerInvocationID: normalized.signerInvocationID,
                startedAtUnixMs: normalized.boundaryStartedAtUnixMs,
                preparationAttempts: normalized.preparationAttempts,
                nonceReservationID: normalized.nonceReservationID,
              },
              normalized.resolvedAtUnixMs
            ))
      ) {
        throw new Error(
          "Orphaned signer boundary resolution lost its barrier-clearing swap"
        )
      }
      appendEvidence()
      return "acknowledged"
    }
    if (normalized.outcome === "terminal-unsafe") {
      appendEvidence()
      await this.saveCriticalAlert({
        code: "signer-boundary-terminal-unsafe",
        seriesID: current.seriesID,
        recordID: current.recordID,
        generation: current.generation,
        activationBlocking: true,
        createdAtUnixMs: normalized.resolvedAtUnixMs,
        detail:
          "Independent reconciliation proved a terminal unsafe orphaned signer boundary outcome",
      })
      return "unsafe"
    }
    // `signed` deliberately retains the boundary: it is what still authorizes
    // `captureEscapedSignedArtifact` to quarantine the escaped bytes.
    appendEvidence()
    return "acknowledged"
  }

  async compareAndSwap(
    recordID: string,
    expectedVersion: number,
    next: P2TRSignatureFraudChallengeOutboxRecord
  ): Promise<boolean> {
    const key = normalizeKey(recordID)
    const current = this.records.get(key)
    if (
      current === undefined ||
      current.version !== expectedVersion ||
      next.version !== expectedVersion + 1 ||
      normalizeKey(next.recordID) !== key ||
      this.hasLaneConflict(key, next) ||
      !this.preservesSignedVariantIdentities(current, next)
    ) {
      return false
    }
    for (const transaction of [
      next.preparedTransaction,
      ...(next.preparedTransactionVariants ?? []).map(
        (variant) => variant.preparedTransaction
      ),
      ...(next.unexpectedSignedArtifacts ?? []).map(
        (artifact) => artifact.preparedTransaction
      ),
    ]) {
      if (
        transaction !== undefined &&
        hexByteLength(transaction.rawTransaction) > 4_096
      ) {
        throw new Error("Signed Ethereum transaction exceeds the durable bound")
      }
    }
    this.records.set(key, next)
    this.syncNonceReleaseRequests(current, next)
    const priorQuarantines = current.signerQuarantines ?? []
    const addedQuarantine = (next.signerQuarantines ?? []).find(
      (candidate) =>
        !priorQuarantines.some(
          (prior) =>
            prior.detailsDigest === candidate.detailsDigest &&
            prior.quarantinedAtUnixMs === candidate.quarantinedAtUnixMs
        ) &&
        candidate.reservationID !== undefined &&
        candidate.reasonCode !== "reservation-binding-mismatch" &&
        candidate.reasonCode !== "reservation-provider-failure"
    )
    if (addedQuarantine !== undefined) {
      await this.saveCriticalAlert({
        code: "signed-state-quarantined",
        seriesID: next.seriesID,
        recordID: next.recordID,
        generation: next.generation,
        activationBlocking: true,
        createdAtUnixMs: addedQuarantine.quarantinedAtUnixMs,
        detail: addedQuarantine.reason,
      })
    }
    return true
  }

  /**
   * Mirrors the PostgreSQL adapter: the swap that clears the boundary marker
   * and the retirement of the incidents raised over that exact boundary happen
   * together, and retirement is refused outright when the durable record
   * carries any signer escape evidence.
   */
  async compareAndSwapRetiringUninvokedSignerBoundary(
    recordID: string,
    expectedVersion: number,
    next: P2TRSignatureFraudChallengeOutboxRecord,
    boundary: {
      signerInvocationID: string
      startedAtUnixMs: number
      preparationAttempts: number
      nonceReservationID: string
    },
    resolvedAtUnixMs: number
  ): Promise<boolean> {
    const key = normalizeKey(recordID)
    const durable = this.records.get(key)
    if (durable === undefined) return false
    // The PostgreSQL adapter runs the version CAS first and only inserts the
    // retirement row on a confirmed match, mirroring the durable adapter. A
    // lost CAS on this path used to throw inside the dispatcher's retry loop
    // and abort the whole resolution, while the durable adapter returns
    // `false` and lets the caller reload the cleared record. The barrier-
    // clearing swap must therefore evaluate the version before any predicate
    // that could throw.
    if (!(await this.compareAndSwap(recordID, expectedVersion, next))) {
      return false
    }
    // The same predicate the database trigger enforces. A caller must never
    // be able to retire an incident for a boundary that may have escaped.
    if (
      durable.signerInvocationStartedAtUnixMs !== undefined ||
      (durable.preparedTransactionVariants?.length ?? 0) > 0 ||
      (durable.unexpectedSignedArtifacts?.length ?? 0) > 0 ||
      durable.broadcastAttempts > 0 ||
      durable.contestedNonceBurnClaim !== undefined ||
      durable.contestedNonceBurn !== undefined
    ) {
      throw new Error(
        "provenance incident resolution requires a boundary with no signer escape evidence"
      )
    }
    // The same predicate the re-keyed database guard enforces: identity by
    // invocation ID, with the descriptive columns still checked so append-only
    // retirement evidence cannot record a boundary that never existed.
    if (
      durable.activeSignerInvocationID === undefined ||
      prefixedReservationID(durable.activeSignerInvocationID) !==
        prefixedReservationID(boundary.signerInvocationID) ||
      durable.activeSignerInvocationStartedAtUnixMs !==
        boundary.startedAtUnixMs ||
      durable.preparationAttempts !== boundary.preparationAttempts ||
      durable.reservedNonce === undefined ||
      prefixedReservationID(durable.reservedNonce.reservationID.toString()) !==
        prefixedReservationID(boundary.nonceReservationID)
    ) {
      throw new Error(
        "provenance incident resolution does not name the durable boundary"
      )
    }
    this.retiredProvenanceIncidents.push({
      recordID: next.recordID,
      signerInvocationID: boundary.signerInvocationID,
      boundaryStartedAtUnixMs: boundary.startedAtUnixMs,
      preparationAttempts: boundary.preparationAttempts,
      nonceReservationID: boundary.nonceReservationID,
      resolvedAtUnixMs,
    })
    return true
  }

  async compareAndSwapWithCurrentCanonicalProvenance(
    recordID: string,
    expectedVersion: number,
    expectedProvenance: P2TRSignatureFraudCanonicalProvenanceBinding,
    next: P2TRSignatureFraudChallengeOutboxRecord
  ): Promise<boolean> {
    const current = await this.get(recordID)
    if (current !== undefined) {
      await this.beforeProvenanceCAS?.(current, next)
    }
    const durable = await this.get(recordID)
    const expectedFingerprint = normalizeKey(
      expectedProvenance.provenanceFingerprint
    )
    if (
      durable === undefined ||
      normalizeKey(durable.canonicalProvenance.provenanceFingerprint) !==
        expectedFingerprint ||
      this.invalidatedProvenanceFingerprints.has(expectedFingerprint)
    ) {
      return false
    }
    return this.compareAndSwap(recordID, expectedVersion, next)
  }

  /**
   * Mirrors `PostgresP2TRSignatureFraudChallengeOutboxStore`'s late-artifact
   * capture. The durable adapter rejects a capture that cannot name the exact
   * retained signer boundary and reservation, distinguishes an expected-lane
   * artifact from an escaped wrong-lane envelope, and emits its alerts only
   * for a first capture. A looser double would let the dispatcher tests pass
   * on transitions the database refuses, so every check below is deliberately
   * ordered and worded to match the adapter.
   */
  async captureEscapedSignedArtifact(
    recordID: string,
    expectedProvenanceFingerprint: string,
    artifact: NonNullable<
      P2TRSignatureFraudChallengeOutboxRecord["unexpectedSignedArtifacts"]
    >[number],
    signerQuarantine?: P2TRSignatureFraudSignerQuarantine
  ): Promise<P2TRSignatureFraudChallengeOutboxRecord> {
    const key = normalizeKey(recordID)
    const current = this.records.get(key)
    if (current === undefined) {
      throw new Error("Outbox record does not exist")
    }
    if (
      normalizeKey(current.canonicalProvenance.provenanceFingerprint) !==
      normalizeKey(expectedProvenanceFingerprint)
    ) {
      throw new Error("Escaped signed artifact provenance mismatch")
    }
    const reservation = current.reservedNonce
    if (
      reservation === undefined ||
      normalizeKey(reservation.reservationID) !==
        normalizeKey(artifact.expectedReservationID)
    ) {
      throw new Error(
        "Late signed artifact has no retained durable signer boundary"
      )
    }
    const recovered = recoverP2TRSignatureFraudSignedTransactionEnvelope(
      artifact.preparedTransaction.rawTransaction
    )
    if (
      normalizeKey(artifact.preparedTransaction.intentID) !==
        normalizeKey(current.intent.intentID) ||
      normalizeKey(artifact.preparedTransaction.transactionHash) !==
        normalizeKey(recovered.transactionHash) ||
      normalizeKey(artifact.preparedTransaction.sender) !==
        normalizeKey(recovered.sender) ||
      artifact.preparedTransaction.nonce !== recovered.nonce
    ) {
      throw new Error(
        "Unexpected signed artifact metadata does not match its raw envelope"
      )
    }
    const envelope = inspectP2TRSignatureFraudPreparedTransactionEnvelope(
      recovered.rawTransaction
    )
    const normalizedArtifact = {
      ...artifact,
      preparedTransaction: {
        intentID: current.intent.intentID,
        ...recovered,
        ...(envelope.transactionType === 2 ? { eip1559: envelope } : {}),
      },
    }
    if (
      typeof artifact.reason !== "string" ||
      artifact.reason.length === 0 ||
      artifact.reason.length > 1024
    ) {
      throw new Error(
        "Late artifact reason must contain between 1 and 1024 characters"
      )
    }
    const artifacts = current.unexpectedSignedArtifacts ?? []
    const capturedHash = normalizeKey(recovered.transactionHash)
    const journaledBefore = this.journaledSignedTransactions.has(capturedHash)
    // As in the adapter, burn signer bytes are anchored by the exact retained
    // burn claim they answer, or by the signed burn that replaced it under the
    // same invocation ID, and leave the original boundary untouched.
    const burnInvocationID =
      artifact.contestedNonceBurnInvocationID === undefined
        ? undefined
        : normalizeKey(artifact.contestedNonceBurnInvocationID)
    const burnResponseKey = `${burnInvocationID}:${capturedHash}`
    // The adapter's idempotency covers persisted variants as well as prior
    // late artifacts. A burn response instead counts as journaled once any
    // record journaled its bytes; a variant does not name the burn.
    const alreadyCaptured =
      burnInvocationID !== undefined
        ? this.journaledSignedTransactions.has(capturedHash) ||
          [...this.records.values()].some((record) =>
            (record.unexpectedSignedArtifacts ?? []).some(
              (existing) =>
                normalizeKey(existing.preparedTransaction.transactionHash) ===
                capturedHash
            )
          )
        : artifacts.some(
            (existing) =>
              normalizeKey(existing.preparedTransaction.transactionHash) ===
              capturedHash
          ) ||
          (current.preparedTransactionVariants ?? []).some(
            (variant) =>
              normalizeKey(variant.preparedTransaction.transactionHash) ===
              capturedHash
          ) ||
          this.recordSignedTransactions.has(`${key}:${capturedHash}`)
    // As in the adapter, a challenge response answers the active boundary
    // or, once a nonce-consumed resolution cleared it, the invocation that
    // resolution names.
    const resolvedInvocationID = [...this.signerBoundaryResolutions.entries()]
      .find(
        ([resolutionKey, resolution]) =>
          resolutionKey.startsWith(`${key}:`) &&
          resolution.outcome === "nonce-consumed"
      )?.[0]
      .slice(key.length + 1)
    const challengeInvocationID =
      current.activeSignerInvocationID === undefined
        ? resolvedInvocationID
        : normalizeKey(current.activeSignerInvocationID)
    const retainsResolvedBoundary =
      reservation !== undefined &&
      (current.status === "generation-required" ||
        resolvedInvocationID !== undefined)
    // The lane's one quarantine on this chain, whichever record holds it,
    // also backs burn responses that arrive once it is recorded, and any
    // challenge response of a record whose own burn may have recorded it.
    const burnLaneQuarantined =
      (burnInvocationID !== undefined ||
        current.contestedNonceBurnClaim !== undefined ||
        current.contestedNonceBurn !== undefined) &&
      [...this.records.values()].some(
        (record) =>
          record.intent.chainID === current.intent.chainID &&
          (record.signerQuarantines ?? []).some(
            (quarantine) =>
              quarantine.laneID === reservation.laneID &&
              quarantine.signerIdentity === reservation.signerIdentity
          )
      )
    const expectedLaneArtifact =
      recovered.chainID === current.intent.chainID &&
      normalizeKey(recovered.sender) === normalizeKey(reservation.sender) &&
      recovered.nonce === reservation.nonce
    const priorQuarantines = current.signerQuarantines ?? []
    const callerQuarantine =
      signerQuarantine !== undefined &&
      !burnLaneQuarantined &&
      !priorQuarantines.some(
        (existing) =>
          signerQuarantineIdentity(existing) ===
          signerQuarantineIdentity(signerQuarantine)
      )
        ? signerQuarantine
        : undefined
    // As in the adapter, a challenge envelope's quarantine evidence must be
    // valid before a hash match can take the idempotent path, even for bytes
    // the record already holds, such as its own burn's response. A challenge
    // envelope the lane's one quarantine keeps is classified by the
    // quarantine its caller derived for this reservation, never by that lane
    // quarantine, which a burn may have recorded for its own fault.
    if (burnInvocationID === undefined && !expectedLaneArtifact) {
      const challengeEvidence = burnLaneQuarantined
        ? signerQuarantine !== undefined &&
          WRONG_LANE_SIGNER_QUARANTINE_REASONS.includes(
            signerQuarantine.reasonCode
          ) &&
          quarantinesReservation(signerQuarantine, reservation)
          ? signerQuarantine
          : undefined
        : [
            ...priorQuarantines,
            ...(callerQuarantine === undefined ? [] : [callerQuarantine]),
          ]
            .reverse()
            .find((candidate) =>
              WRONG_LANE_SIGNER_QUARANTINE_REASONS.includes(
                candidate.reasonCode
              )
            )
      if (challengeEvidence === undefined) {
        throw new Error(
          "Escaped wrong-lane envelope lacks signer quarantine evidence"
        )
      }
      if (
        !classifiesWrongLaneEnvelope(
          challengeEvidence.reasonCode,
          current.intent.chainID,
          reservation,
          recovered
        )
      ) {
        throw new Error(
          "Escaped wrong-lane envelope does not match its signer quarantine reason"
        )
      }
    }
    const anchoringBurnClaim =
      burnInvocationID !== undefined &&
      current.contestedNonceBurnClaim !== undefined &&
      normalizeKey(current.contestedNonceBurnClaim.signerInvocationID) ===
        burnInvocationID &&
      normalizeKey(current.contestedNonceBurnClaim.reservationID) ===
        normalizeKey(reservation.reservationID)
        ? current.contestedNonceBurnClaim
        : undefined
    if (burnInvocationID !== undefined) {
      if (
        anchoringBurnClaim === undefined &&
        (current.contestedNonceBurn === undefined ||
          normalizeKey(current.contestedNonceBurn.signerInvocationID) !==
            burnInvocationID)
      ) {
        throw new Error(
          "Contested nonce burn artifact lacks its exact retained burn claim or signed burn"
        )
      }
      if (this.contestedNonceBurnResponses.has(burnResponseKey)) return current
    } else if (
      alreadyCaptured &&
      current.activeSignerInvocationStartedAtUnixMs === undefined &&
      (!retainsResolvedBoundary ||
        (resolvedInvocationID !== undefined &&
          this.challengeSignerResponses.has(
            `${resolvedInvocationID}:${capturedHash}`
          )))
    ) {
      return current
    }
    if (
      burnInvocationID === undefined &&
      current.activeSignerInvocationStartedAtUnixMs === undefined &&
      !retainsResolvedBoundary
    ) {
      throw new Error(
        "Late signed artifact has no retained durable signer boundary"
      )
    }
    const signedResolution =
      burnInvocationID !== undefined ||
      current.activeSignerInvocationID === undefined
        ? undefined
        : this.signerBoundaryResolutions.get(
            [key, normalizeKey(current.activeSignerInvocationID)].join(":")
          )
    if (
      signedResolution?.outcome === "signed" &&
      normalizeKey(signedResolution.signedTransactionHash!) !== capturedHash
    ) {
      throw new Error(
        "Escaped signed artifact does not match the authenticated orphan resolution"
      )
    }
    // Mirrors the late-artifact trigger: bytes at the reserved nonce that
    // answer a retained burn claim cannot have been observed before it.
    if (
      !alreadyCaptured &&
      expectedLaneArtifact &&
      anchoringBurnClaim !== undefined &&
      artifact.capturedAtUnixMs < anchoringBurnClaim.claimedAtUnixMs
    ) {
      throw new Error(
        "late signed artifact does not match its durable signer boundary"
      )
    }
    const metadataOnlyCapture =
      hexByteLength(normalizedArtifact.preparedTransaction.calldata) > 4_096 ||
      hexByteLength(normalizedArtifact.preparedTransaction.rawTransaction) >
        4_096
    let addedQuarantine = callerQuarantine
    if (
      metadataOnlyCapture &&
      addedQuarantine === undefined &&
      !burnLaneQuarantined &&
      !priorQuarantines.some(
        (candidate) =>
          candidate.reservationID !== undefined &&
          normalizeKey(candidate.reservationID) ===
            normalizeKey(reservation.reservationID)
      )
    ) {
      addedQuarantine = {
        laneID: reservation.laneID,
        signerIdentity: reservation.signerIdentity,
        expectedSender: reservation.sender,
        expectedNonce: reservation.nonce,
        reservationID: prefixedReservationID(
          reservation.reservationID.toString()
        ),
        reasonCode: "oversized-signed-envelope",
        quarantinedAtUnixMs: artifact.capturedAtUnixMs,
        reason:
          "Signer returned a parseable envelope that exceeded the durable signed-transaction bound; only authenticated metadata was retained",
        detailsDigest: normalizeKey(recovered.transactionHash),
      }
    }
    const signerQuarantines =
      addedQuarantine === undefined
        ? current.signerQuarantines
        : [...priorQuarantines, addedQuarantine]
    if (
      !alreadyCaptured &&
      !expectedLaneArtifact &&
      burnInvocationID !== undefined &&
      !burnLaneQuarantined &&
      !(signerQuarantines ?? []).some(
        (candidate) =>
          candidate.laneID === reservation.laneID &&
          candidate.signerIdentity === reservation.signerIdentity
      )
    ) {
      throw new Error(
        "Escaped wrong-lane envelope lacks signer quarantine evidence"
      )
    }
    // Mirrors the burn response trigger: every response is recorded under
    // its lane's quarantine and never predates the claim it answers.
    if (burnInvocationID !== undefined) {
      if (
        !burnLaneQuarantined &&
        !(signerQuarantines ?? []).some(
          (candidate) =>
            candidate.laneID === reservation.laneID &&
            candidate.signerIdentity === reservation.signerIdentity
        )
      ) {
        throw new Error(
          "Contested nonce burn response lacks its lane quarantine"
        )
      }
      if (
        anchoringBurnClaim !== undefined &&
        artifact.capturedAtUnixMs < anchoringBurnClaim.claimedAtUnixMs
      ) {
        throw new Error(
          "contested nonce burn response lacks its exact retained burn claim or signed burn"
        )
      }
    }
    const unexpectedSignedArtifacts =
      alreadyCaptured || metadataOnlyCapture
        ? artifacts
        : [...artifacts, normalizedArtifact]
    const updatedAtUnixMs = Math.max(
      current.updatedAtUnixMs,
      artifact.capturedAtUnixMs
    )
    const lastError = metadataOnlyCapture
      ? "Signer returned an oversized signed envelope; authenticated metadata was retained and the signer lane was quarantined"
      : burnInvocationID === undefined
      ? current.lastError
      : artifact.reason
    const next: P2TRSignatureFraudChallengeOutboxRecord =
      burnInvocationID !== undefined
        ? {
            ...current,
            version: current.version + 1,
            signerQuarantines,
            unexpectedSignedArtifacts,
            updatedAtUnixMs,
            lastError,
          }
        : {
            ...current,
            version: current.version + 1,
            status:
              current.provenanceInvalidationEvidence !== undefined
                ? "provenance-invalidated-awaiting-reconciliation"
                : metadataOnlyCapture &&
                  current.preparationResumeStatus === undefined
                ? "quarantined"
                : metadataOnlyCapture
                ? current.preparationResumeStatus ?? current.status
                : current.status,
            preparationLease:
              current.provenanceInvalidationEvidence === undefined &&
              !metadataOnlyCapture
                ? current.preparationLease
                : undefined,
            preparationResumeStatus:
              current.provenanceInvalidationEvidence === undefined &&
              !metadataOnlyCapture
                ? current.preparationResumeStatus
                : undefined,
            activeSignerInvocationStartedAtUnixMs: undefined,
            activeSignerInvocationID: undefined,
            signerInvocationStartedAtUnixMs:
              current.signerInvocationStartedAtUnixMs ??
              current.activeSignerInvocationStartedAtUnixMs,
            signerInvocationID:
              current.signerInvocationID ?? current.activeSignerInvocationID,
            signerQuarantines,
            unexpectedSignedArtifacts,
            updatedAtUnixMs,
            lastError,
          }
    this.records.set(key, next)
    // The adapter records a challenge invocation's response when another
    // capture journaled the bytes first, or when the record's own burn did.
    if (
      burnInvocationID === undefined &&
      challengeInvocationID !== undefined &&
      ((!alreadyCaptured && journaledBefore) ||
        (alreadyCaptured &&
          burnLaneQuarantined &&
          [...this.contestedNonceBurnResponses.entries()].some(
            ([responseKey, owner]) =>
              responseKey.endsWith(`:${capturedHash}`) &&
              owner.startsWith(`${key}:`)
          )))
    ) {
      this.challengeSignerResponses.add(
        `${challengeInvocationID}:${capturedHash}`
      )
    }
    if (!alreadyCaptured) this.journaledSignedTransactions.add(capturedHash)
    if (!alreadyCaptured || burnInvocationID === undefined) {
      this.recordSignedTransactions.add(`${key}:${capturedHash}`)
    }
    this.journaledRecordTransactions.set(`${key}:${capturedHash}`, {
      transactionHash: capturedHash,
      chainID: recovered.chainID ?? current.intent.chainID,
      sender: normalizeKey(recovered.sender),
      nonce: recovered.nonce,
    })
    if (burnInvocationID !== undefined) {
      this.contestedNonceBurnResponses.set(
        burnResponseKey,
        [key, normalizeKey(reservation.reservationID)].join(":")
      )
    }
    if (
      (!alreadyCaptured || burnInvocationID !== undefined) &&
      current.provenanceInvalidationEvidence !== undefined
    ) {
      await this.saveCriticalAlert({
        code: "provenance-reconciliation-incident",
        seriesID: next.seriesID,
        recordID: next.recordID,
        generation: next.generation,
        activationBlocking: true,
        createdAtUnixMs: artifact.capturedAtUnixMs,
        detail: artifact.reason,
      })
    }
    if (
      addedQuarantine !== undefined &&
      addedQuarantine.reservationID !== undefined &&
      addedQuarantine.reasonCode !== "reservation-binding-mismatch" &&
      addedQuarantine.reasonCode !== "reservation-provider-failure"
    ) {
      await this.saveCriticalAlert({
        code: "signed-state-quarantined",
        seriesID: next.seriesID,
        recordID: next.recordID,
        generation: next.generation,
        activationBlocking: true,
        createdAtUnixMs: addedQuarantine.quarantinedAtUnixMs,
        detail: addedQuarantine.reason,
      })
    }
    if (!alreadyCaptured) {
      await this.saveCriticalAlert({
        code: expectedLaneArtifact
          ? "late-signed-artifact-captured"
          : "escaped-signed-envelope-captured",
        seriesID: next.seriesID,
        recordID: next.recordID,
        generation: next.generation,
        activationBlocking: true,
        createdAtUnixMs: artifact.capturedAtUnixMs,
        detail: artifact.reason,
      })
    }
    return next
  }

  /**
   * Mirrors the PostgreSQL adapter, which commits the lane's quarantine even
   * when the record has no room to copy it. This double models no bound.
   */
  async quarantineUnparseableContestedNonceBurn(
    recordID: string,
    expectedProvenanceFingerprint: string,
    contestedNonceBurnInvocationID: string,
    signerQuarantine: P2TRSignatureFraudSignerQuarantine
  ): Promise<P2TRSignatureFraudChallengeOutboxRecord> {
    const key = normalizeKey(recordID)
    const current = this.records.get(key)
    if (current === undefined) {
      throw new Error("Outbox record does not exist")
    }
    if (
      normalizeKey(current.canonicalProvenance.provenanceFingerprint) !==
      normalizeKey(expectedProvenanceFingerprint)
    ) {
      throw new Error("Unparseable contested nonce burn provenance mismatch")
    }
    const reservation = current.reservedNonce
    const burnInvocationID = normalizeKey(contestedNonceBurnInvocationID)
    if (
      reservation === undefined ||
      !(
        (current.contestedNonceBurnClaim !== undefined &&
          normalizeKey(current.contestedNonceBurnClaim.signerInvocationID) ===
            burnInvocationID &&
          normalizeKey(current.contestedNonceBurnClaim.reservationID) ===
            normalizeKey(reservation.reservationID)) ||
        (current.contestedNonceBurn !== undefined &&
          normalizeKey(current.contestedNonceBurn.signerInvocationID) ===
            burnInvocationID)
      )
    ) {
      throw new Error(
        "Contested nonce burn artifact lacks its exact retained burn claim or signed burn"
      )
    }
    if (!quarantinesReservation(signerQuarantine, reservation)) {
      throw new Error(
        "Unparseable contested nonce burn quarantine does not name its reservation"
      )
    }
    const laneQuarantined = [...this.records.values()].some(
      (record) =>
        record.intent.chainID === current.intent.chainID &&
        (record.signerQuarantines ?? []).some(
          (quarantine) =>
            quarantine.laneID === reservation.laneID &&
            quarantine.signerIdentity === reservation.signerIdentity
        )
    )
    if (laneQuarantined && current.lastError === signerQuarantine.reason) {
      return current
    }
    const next: P2TRSignatureFraudChallengeOutboxRecord = {
      ...current,
      version: current.version + 1,
      signerQuarantines: laneQuarantined
        ? current.signerQuarantines
        : [...(current.signerQuarantines ?? []), signerQuarantine],
      updatedAtUnixMs: Math.max(
        current.updatedAtUnixMs,
        signerQuarantine.quarantinedAtUnixMs
      ),
      lastError: signerQuarantine.reason,
    }
    this.records.set(key, next)
    if (!laneQuarantined) {
      await this.saveCriticalAlert({
        code: "signed-state-quarantined",
        seriesID: next.seriesID,
        recordID: next.recordID,
        generation: next.generation,
        activationBlocking: true,
        createdAtUnixMs: signerQuarantine.quarantinedAtUnixMs,
        detail: signerQuarantine.reason,
      })
    }
    return next
  }

  async listJournaledSignedTransactions(
    recordID: string
  ): Promise<readonly P2TRSignatureFraudJournaledSignedTransaction[]> {
    const prefix = `${normalizeKey(recordID)}:`
    return [...this.journaledRecordTransactions.entries()]
      .filter(([key]) => key.startsWith(prefix))
      .map(([, transaction]) => transaction)
  }

  /**
   * Mirrors the PostgreSQL adapter, whose captures can journal a response
   * without changing the record: the swap fails while the journal holds a
   * signed transaction the verdict was not checked against.
   */
  async compareAndSwapWithJournaledSignedTransactions(
    recordID: string,
    expectedVersion: number,
    journaledSignedTransactions: readonly P2TRSignatureFraudJournaledSignedTransaction[],
    next: P2TRSignatureFraudChallengeOutboxRecord
  ): Promise<boolean> {
    const checked = new Set(
      journaledSignedTransactions.map(({ transactionHash }) =>
        normalizeKey(transactionHash)
      )
    )
    if (
      (await this.listJournaledSignedTransactions(recordID)).some(
        ({ transactionHash }) => !checked.has(normalizeKey(transactionHash))
      )
    ) {
      return false
    }
    return this.compareAndSwap(recordID, expectedVersion, next)
  }

  async invalidateCanonicalProvenance(
    evidence: P2TRSignatureFraudCanonicalProvenanceInvalidationEvidence
  ): Promise<readonly P2TRSignatureFraudChallengeOutboxRecord[]> {
    const fingerprint = normalizeKey(evidence.provenanceFingerprint)
    this.invalidatedProvenanceFingerprints.add(fingerprint)
    const transitioned: P2TRSignatureFraudChallengeOutboxRecord[] = []
    for (const [key, current] of this.records) {
      if (
        normalizeKey(current.canonicalProvenance.provenanceFingerprint) !==
          fingerprint ||
        normalizeKey(current.canonicalProvenance.candidateDigest) !==
          normalizeKey(evidence.candidateDigest) ||
        current.canonicalProvenance.candidateProvenanceGeneration !==
          evidence.candidateProvenanceGeneration
      ) {
        continue
      }
      // Mirrors the durable adapter's WHERE clause: a second or late
      // invalidation of an already-resolved or already-cancelled record is a
      // silent no-op against real Postgres. Without this guard the double
      // would reprocess the record, bump `version`, overwrite
      // `lastError`/`updatedAtUnixMs`/`provenanceInvalidationEvidence`, and
      // re-emit a `provenance-reconciliation-incident` alert the durable
      // adapter would refuse to raise.
      if (
        current.provenanceInvalidationEvidence !== undefined ||
        INVALIDATED_PROVENANCE_EXCLUDED_STATUSES.includes(current.status)
      ) {
        continue
      }
      const unsignedPreparationInFlight =
        current.status === "preparing" &&
        current.selectedLaneID !== undefined &&
        current.selectedSignerIdentity !== undefined &&
        current.preparationSender !== undefined &&
        current.signerInvocationStartedAtUnixMs === undefined &&
        (current.preparedTransactionVariants?.length ?? 0) === 0 &&
        (current.unexpectedSignedArtifacts?.length ?? 0) === 0 &&
        current.broadcastAttempts === 0
      const activePreparationInFlight =
        current.status === "preparing" &&
        current.preparationLease !== undefined &&
        current.activeSignerInvocationStartedAtUnixMs !== undefined
      const preservePreparationClaim =
        unsignedPreparationInFlight || activePreparationInFlight
      // Mirrors the durable adapter: a retained burn claim or signed burn
      // stands for burn signer bytes the record may not hold.
      const escaped =
        current.signerInvocationStartedAtUnixMs !== undefined ||
        (current.preparedTransactionVariants?.length ?? 0) > 0 ||
        (current.unexpectedSignedArtifacts?.length ?? 0) > 0 ||
        current.broadcastAttempts > 0 ||
        current.contestedNonceBurnClaim !== undefined ||
        current.contestedNonceBurn !== undefined
      const terminal = [
        "accepted-own",
        "satisfied-external",
        "cancelled-before-broadcast",
        "cancelled-honest-spend",
        "cancelled-reorg",
      ].includes(current.status)
      const next: P2TRSignatureFraudChallengeOutboxRecord = {
        ...current,
        status: preservePreparationClaim
          ? "preparing"
          : terminal
          ? current.status
          : escaped
          ? "provenance-invalidated-awaiting-reconciliation"
          : "cancelled-provenance-invalidated",
        version: current.version + 1,
        provenanceInvalidationEvidence: evidence,
        preparationLease: preservePreparationClaim
          ? current.preparationLease
          : undefined,
        preparationResumeStatus: preservePreparationClaim
          ? current.preparationResumeStatus
          : undefined,
        activeSignerInvocationStartedAtUnixMs:
          current.activeSignerInvocationStartedAtUnixMs,
        activeSignerInvocationID: current.activeSignerInvocationID,
        updatedAtUnixMs: evidence.invalidatedAtUnixMs,
        lastError: evidence.reason,
      }
      this.records.set(key, next)
      transitioned.push(next)
      // NOTE: the PostgreSQL adapter and migration 003's manifest-rotation
      // trigger also preserve an activation-blocking incident for
      // `activePreparationInFlight`, because at invalidation time the store
      // cannot know whether the issued signer RPC crossed its boundary. This
      // double deliberately does not, so that
      // "recovers an invalidated initial authorization without inventing
      // signer I/O" keeps asserting that a rejected authorization raises no
      // reconciliation incident. Reconciling the two is a design decision
      // about whether an uninvoked boundary may retire its own incident.
      if (escaped || current.broadcastAttempts > 0 || terminal) {
        await this.saveCriticalAlert({
          code: "provenance-reconciliation-incident",
          seriesID: next.seriesID,
          recordID: next.recordID,
          generation: next.generation,
          activationBlocking: true,
          createdAtUnixMs: evidence.invalidatedAtUnixMs,
          detail: evidence.reason,
        })
      }
    }
    return transitioned
  }

  async listPage(
    request: P2TRSignatureFraudChallengeOutboxPageRequest
  ): Promise<P2TRSignatureFraudChallengeOutboxPage> {
    const records = [...this.records.values()]
      .filter((record) => request.statuses.includes(record.status))
      .sort((left, right) =>
        normalizeKey(left.recordID).localeCompare(normalizeKey(right.recordID))
      )
      .filter(
        (record) =>
          request.cursor === undefined ||
          normalizeKey(record.recordID) > request.cursor
      )
    const page = records.slice(0, request.limit)
    return {
      records: page,
      nextCursor:
        records.length > request.limit
          ? normalizeKey(page[page.length - 1].recordID)
          : undefined,
    }
  }

  async saveLegacyQuarantine(
    quarantine: P2TRSignatureFraudLegacySubmissionQuarantine
  ): Promise<void> {
    this.quarantines.push(quarantine)
  }

  async saveCriticalAlert(
    alert: P2TRSignatureFraudOutboxCriticalAlert
  ): Promise<void> {
    if (
      !this.criticalAlerts.some(
        (existing) =>
          existing.recordID === alert.recordID && existing.code === alert.code
      )
    ) {
      this.criticalAlerts.push(alert)
    }
  }

  async runInEligibilityTransaction<T>(
    observationID: string,
    operation: (
      snapshot: P2TRSignatureFraudChallengeOutboxEligibilitySnapshot
    ) => Promise<T>
  ): Promise<T> {
    if (
      this.eligibilitySnapshot === undefined ||
      normalizeKey(this.eligibilitySnapshot.challengeRecord.observationID) !==
        normalizeKey(observationID)
    ) {
      throw new Error("authoritative eligibility snapshot is absent")
    }
    return operation(this.eligibilitySnapshot)
  }

  private syncNonceReleaseRequests(
    current: P2TRSignatureFraudChallengeOutboxRecord,
    next: P2TRSignatureFraudChallengeOutboxRecord
  ): void {
    const existing = new Set(
      (current.voidedNonceReservations ?? []).map((item) =>
        normalizeKey(item.reservation.reservationID)
      )
    )
    for (const item of next.voidedNonceReservations ?? []) {
      if (existing.has(normalizeKey(item.reservation.reservationID))) continue
      const aliasOfActiveNonce =
        current.reservedNonce !== undefined &&
        normalizeKey(current.reservedNonce.reservationID) !==
          normalizeKey(item.reservation.reservationID) &&
        current.reservedNonce.sender.toLowerCase() ===
          item.reservation.sender.toLowerCase() &&
        current.reservedNonce.nonce === item.reservation.nonce
      if (aliasOfActiveNonce) continue
      const releaseRequestID = normalizeKey(
        computeP2TRSignatureFraudNonceReleaseRequestID(
          next.recordID,
          item.reservation.reservationID,
          item.evidenceDigest
        )
      )
      this.nonceReleaseRequests.set(releaseRequestID, {
        releaseRequestID,
        recordID: next.recordID,
        generation: next.generation,
        reservation: item.reservation,
        voidEvidenceDigest: item.evidenceDigest,
        requestedAtUnixMs: item.voidedAtUnixMs,
        attemptCount: 0,
        ambiguous: false,
      })
    }
  }

  private releaseAcknowledged(releaseRequestID: string): boolean {
    return (
      [
        ...(this.nonceReleaseResults.get(releaseRequestID)?.values() ?? []),
      ].some((result) => result === "acknowledged") ||
      [...this.nonceReleaseResolutions.entries()].some(
        ([key, outcome]) =>
          key.startsWith(`${releaseRequestID}:`) &&
          (outcome === "released" || outcome === "already-released")
      )
    )
  }

  private currentReleaseRequest(
    releaseRequestID: string
  ): P2TRSignatureFraudNonceReleaseRequest | undefined {
    const request = this.nonceReleaseRequests.get(releaseRequestID)
    if (request === undefined) return undefined
    const attempts = this.nonceReleaseAttempts.get(releaseRequestID) ?? []
    const results = this.nonceReleaseResults.get(releaseRequestID)
    return {
      ...request,
      attemptCount: attempts.length,
      ambiguous: attempts.some(
        (attempt) => results?.get(attempt.attemptSequence) !== "acknowledged"
      ),
    }
  }

  private nonceReleaseLaneKey(
    request: P2TRSignatureFraudNonceReleaseRequest
  ): string | undefined {
    const record = this.records.get(normalizeKey(request.recordID))
    return record === undefined
      ? undefined
      : nonceLaneKey(record.intent.chainID, request.reservation.sender)
  }

  private hasLaneConflict(
    key: string,
    next: P2TRSignatureFraudChallengeOutboxRecord
  ): boolean {
    if (next.preparationSender === undefined) {
      return false
    }
    return [...this.records.entries()].some(
      ([otherKey, other]) =>
        otherKey !== key &&
        other.preparationSender !== undefined &&
        other.intent.chainID === next.intent.chainID &&
        other.preparationSender?.toLowerCase() ===
          next.preparationSender?.toLowerCase()
    )
  }

  private preservesSignedVariantIdentities(
    current: P2TRSignatureFraudChallengeOutboxRecord,
    next: P2TRSignatureFraudChallengeOutboxRecord
  ): boolean {
    const currentBurnClaim = current.contestedNonceBurnClaim
    const nextBurnClaim = next.contestedNonceBurnClaim
    if (currentBurnClaim !== undefined) {
      if (next.reservedNonce === undefined) return false
      if (nextBurnClaim !== undefined) {
        if (
          JSON.stringify(currentBurnClaim) !== JSON.stringify(nextBurnClaim)
        ) {
          return false
        }
      } else if (
        next.contestedNonceBurn === undefined ||
        normalizeKey(next.contestedNonceBurn.signerInvocationID) !==
          normalizeKey(currentBurnClaim.signerInvocationID)
      ) {
        return false
      }
    } else if (nextBurnClaim !== undefined) {
      if (
        current.activeSignerInvocationStartedAtUnixMs === undefined ||
        current.reservedNonce === undefined ||
        nextBurnClaim.recordVersion !== current.version ||
        (current.preparationLease !== undefined &&
          (nextBurnClaim.claimedAtUnixMs <
            current.preparationLease.expiresAtUnixMs ||
            // The trigger also consults the database server's own clock.
            Date.now() < current.preparationLease.expiresAtUnixMs))
      ) {
        return false
      }
    }
    if (
      current.contestedNonceBurn === undefined &&
      next.contestedNonceBurn !== undefined &&
      currentBurnClaim === undefined
    ) {
      return false
    }
    if (current.contestedNonceBurn !== undefined) {
      if (next.contestedNonceBurn === undefined) return false
      const {
        broadcastAtUnixMs: currentBroadcastAtUnixMs,
        ...currentSignedBurn
      } = current.contestedNonceBurn
      const { broadcastAtUnixMs: nextBroadcastAtUnixMs, ...nextSignedBurn } =
        next.contestedNonceBurn
      if (
        JSON.stringify(currentSignedBurn) !== JSON.stringify(nextSignedBurn)
      ) {
        return false
      }
      if (
        currentBroadcastAtUnixMs !== undefined &&
        nextBroadcastAtUnixMs !== currentBroadcastAtUnixMs
      ) {
        return false
      }
    }
    const previous = current.preparedTransactionVariants ?? []
    const following = next.preparedTransactionVariants ?? []
    if (
      following.length < previous.length ||
      following.length > previous.length + 1
    ) {
      return false
    }
    return previous.every((variant, index) => {
      const candidate = following[index]
      return (
        candidate !== undefined &&
        candidate.sequence === variant.sequence &&
        candidate.signedAtUnixMs === variant.signedAtUnixMs &&
        candidate.preparedTransaction.rawTransaction ===
          variant.preparedTransaction.rawTransaction &&
        normalizeKey(candidate.preparedTransaction.transactionHash) ===
          normalizeKey(variant.preparedTransaction.transactionHash) &&
        candidate.preparedTransaction.sender.toLowerCase() ===
          variant.preparedTransaction.sender.toLowerCase() &&
        candidate.preparedTransaction.nonce ===
          variant.preparedTransaction.nonce
      )
    })
  }
}

export class RollbackAwareInMemoryOutboxStore extends InMemoryOutboxStore {
  override async runInEligibilityTransaction<T>(
    observationID: string,
    operation: (
      snapshot: P2TRSignatureFraudChallengeOutboxEligibilitySnapshot
    ) => Promise<T>
  ): Promise<T> {
    const alertCount = this.criticalAlerts.length
    try {
      return await super.runInEligibilityTransaction(observationID, operation)
    } catch (error) {
      this.criticalAlerts.splice(alertCount)
      throw error
    }
  }
}

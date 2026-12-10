import {
  createHash,
  generateKeyPairSync,
  sign as signMessage,
  type KeyObject,
} from "node:crypto"
import {
  assertP2TRVerifiedCompleteCandidateIdentity,
  computeP2TRCompleteChallengeIdentity,
  type P2TRCompleteBridgeDomain,
  type P2TRCompleteCandidateIdentity,
} from "../src/P2TRCompleteCandidateIdentity.js"
import {
  verifyP2TRLiveCoreCandidateEvidence,
  type P2TRLiveCoreCandidateEvidenceProvider,
  type P2TRLiveCoreCandidateVerificationReceipt,
  type P2TRLiveCoreSourceIdentity,
} from "../src/P2TRLiveCoreCandidateEvidence.js"
import {
  computeP2TRReconcilerCandidateDigest,
  computeP2TRReconcilerChallengeRequestDigest,
  computeP2TRReconcilerExportChunkHash,
  computeP2TRReconcilerExportContentRoot,
  computeP2TRReconcilerRequestBindingDigest,
  P2TR_RECONCILER_EXPORT_CHUNK_BYTES,
  verifyP2TRReconcilerCandidateAttestation,
  type P2TRDecodedReconcilerExport,
  type P2TRReconcilerCandidateAttestationChallenge,
  type P2TRReconcilerCandidateAttestationPayload,
  type P2TRReconcilerCandidateAttestationVerificationPolicy,
  type P2TRReconcilerExportCandidateSummary,
  type P2TRReconcilerExportContentManifest,
  type P2TRReconcilerReadinessExportHandle,
  type P2TRReconcilerReadinessSnapshot,
  type P2TRSignedReconcilerCandidateAttestation,
  type P2TRVerifiedReconcilerCandidateAttestation,
} from "../src/P2TRReconcilerAttestation.js"
import type { P2TRSignatureFraudVerifiedBoundaryEvidence } from "../src/P2TRSignatureFraudIrreversibleBoundaryAuthorization.js"

// Signed reconciler and live-Core evidence that passes real verification, so
// boundary authorization can be exercised on its own and through the outbox.

export const NOW = 1_800_000_000_000
export const hex32 = (digit: string): string => digit.repeat(64)

export function canonicalJSON(value: unknown): string {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return JSON.stringify(value)
  }
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) throw new Error("unsafe test number")
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJSON).join(",")}]`
  if (
    typeof value === "object" &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    const object = value as Record<string, unknown>
    return `{${Object.keys(object)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJSON(object[key])}`)
      .join(",")}}`
  }
  throw new Error("unsupported test value")
}

export function sha256(value: Uint8Array): string {
  return createHash("sha256").update(value).digest("hex")
}

export type ProofFixture = {
  privateKey: KeyObject
  challenge: P2TRReconcilerCandidateAttestationChallenge
  envelope: P2TRSignedReconcilerCandidateAttestation
  policy: P2TRReconcilerCandidateAttestationVerificationPolicy
  chunks: readonly Buffer[]
  decoded: P2TRDecodedReconcilerExport
}

export function makeProofFixture(
  options: {
    requestBinding?: Partial<
      P2TRReconcilerCandidateAttestationChallenge["requestBinding"]
    >
    exportFence?: number
    provenanceFingerprint?: string
  } = {}
): ProofFixture {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519")
  const signerPublicKeySpki = publicKey
    .export({ format: "der", type: "spki" })
    .toString("base64")
  const attestationKeyHash = sha256(Buffer.from(signerPublicKeySpki, "base64"))
  const bridgeDomain: P2TRCompleteBridgeDomain = {
    domainChainID: "1",
    bridgeAddress: `0x${"12".repeat(20)}`,
  }
  const evidence = {
    walletID: hex32("1"),
    signingKey: hex32("1"),
    bindingTxHash: hex32("0"),
    bindingOutputIndex: 0,
    sighash: hex32("2"),
    nonceX: hex32("3"),
    signatureScalar: hex32("4"),
  }
  const identity: P2TRCompleteCandidateIdentity = {
    schema: "tbtc-p2tr-complete-candidate/v2",
    txid: hex32("5"),
    wtxid: hex32("6"),
    blockHeight: 840_000,
    blockHash: hex32("7"),
    inputIndex: 2,
    evidence,
    challengeIdentity: computeP2TRCompleteChallengeIdentity(
      bridgeDomain,
      evidence
    ),
  }
  const inputProvenance = {
    inputIndex: 2,
    fundingBlockHash: hex32("8"),
    fundingTxid: hex32("9"),
    fundingVout: 3,
    bindingKind: "wallet" as const,
    walletID: evidence.walletID,
    outputKey: evidence.signingKey,
    sourceEventID: hex32("a"),
    ethereumBlockNumber: 21_000_000,
    ethereumBlockHash: hex32("b"),
  }
  const candidate = {
    identity,
    inputProvenance,
    provenanceFingerprint: options.provenanceFingerprint ?? hex32("c"),
  }
  const requestBinding = {
    recordID: hex32("d"),
    recordGeneration: 11,
    recordVersion: 4,
    reservationID: hex32("e"),
    sender: `0x${"34".repeat(20)}`,
    transactionNonce: 19,
    stage: "prepare" as const,
    attempt: 2,
    provenanceFingerprint: options.provenanceFingerprint ?? hex32("c"),
    activationManifestHash: hex32("1"),
    laneID: "lane-a",
    signerIdentity: "signer-a",
    intentID: hex32("4"),
    routerAddress: `0x${"56".repeat(20)}`,
    intentValueWei: "1000000000000000000",
    challengeValueWei: "1000000000000000000",
    maxGasLimit: "500000",
    maxFeePerGas: "40000000000",
    maxPriorityFeePerGas: "2000000000",
    maxTotalFeeWei: "20000000000000000",
    ...options.requestBinding,
  }
  const exportFence = options.exportFence ?? 7
  const challenge: P2TRReconcilerCandidateAttestationChallenge = {
    schema: "tbtc-p2tr-reconciler-complete-candidate-challenge/v4",
    requestNonce: hex32("f"),
    manifestHash: requestBinding.activationManifestHash,
    requestBinding,
    requestBindingDigest:
      computeP2TRReconcilerRequestBindingDigest(requestBinding),
    bridgeDomain,
    expectedReadinessSemanticRoot: hex32("2"),
    expectedBitcoinPoint: { height: 840_006, hash: hex32("3") },
    candidate,
    candidateDigest: computeP2TRReconcilerCandidateDigest(candidate),
  }

  const stream = Buffer.alloc(P2TR_RECONCILER_EXPORT_CHUNK_BYTES + 17, 0x5a)
  const chunks = [
    stream.subarray(0, P2TR_RECONCILER_EXPORT_CHUNK_BYTES),
    stream.subarray(P2TR_RECONCILER_EXPORT_CHUNK_BYTES),
  ]
  const manifestCore: Omit<P2TRReconcilerExportContentManifest, "root"> = {
    schema: "tbtc-p2tr-readiness-export-content/v1",
    exportID: challenge.requestNonce,
    resultDigest: sha256(stream),
    chunkCount: chunks.length,
    totalBytes: stream.length,
    chunkBytes: P2TR_RECONCILER_EXPORT_CHUNK_BYTES,
    orderedChunkHashes: chunks.map((chunk, index) =>
      computeP2TRReconcilerExportChunkHash(index, stream.length, chunk)
    ),
  }
  const contentManifest: P2TRReconcilerExportContentManifest = {
    ...manifestCore,
    root: computeP2TRReconcilerExportContentRoot(manifestCore),
  }
  const snapshot: P2TRReconcilerReadinessSnapshot = {
    storeID: "reconciler-store-a",
    configurationFingerprint: hex32("4"),
    network: "mainnet",
    trustDomainID: "reconciler-trust-a",
    generation: 9,
    root: hex32("5"),
    semanticRoot: challenge.expectedReadinessSemanticRoot,
    allocators: {
      nextCandidateProvenanceGeneration: 8,
      nextInvalidationID: 3,
      nextExportFence: exportFence + 1,
    },
    bitcoin: {
      checkpoint: { height: 839_900, hash: hex32("6") },
      current: challenge.expectedBitcoinPoint,
      chainCommitment: hex32("7"),
      evidenceCommitment: hex32("8"),
      journalCounts: {
        blocks: 107,
        transactions: 509,
        inputs: 901,
        outputs: 1_003,
        unresolvedInputs: 0,
      },
    },
    crossSourceWatermark: {
      bitcoin: challenge.expectedBitcoinPoint,
      ethereum: {
        blockNumber: inputProvenance.ethereumBlockNumber,
        blockHash: inputProvenance.ethereumBlockHash,
      },
    },
    projection: {
      semanticCommitment: hex32("9"),
      semanticRowCount: 10,
      commitment: hex32("a"),
      rowCount: 12,
      walletBindings: 1,
      depositReveals: 0,
      pendingDepositReveals: 0,
      trackedOutpoints: 1,
      candidates: 1,
      pendingCandidates: 1,
      candidateInputProvenance: 1,
      invalidations: 0,
      unmatchedProofs: 0,
      pendingUnmatchedProofs: 0,
      crossSourceWatermarks: 1,
      pendingDepositCommitment: hex32("b"),
      pendingCandidateCommitment: hex32("c"),
      pendingProofCommitment: hex32("d"),
    },
  }
  const streamRecomputation = {
    schema: "tbtc-p2tr-full-stream-recomputation/v1" as const,
    protocolID: hex32("e"),
    canonicalStreamSchema: "tbtc-p2tr-canonical-candidate-stream/v1" as const,
    inputIndex: identity.inputIndex,
    rawTransactionDigest: sha256(stream),
    rawTransactionBytes: 255,
    witnessDigest: hex32("f"),
    annexDigest: hex32("0"),
    prevoutVectorRoot: hex32("1"),
    prevoutCount: 3,
    prevoutBytes: 181,
    shaPrevouts: hex32("2"),
    shaAmounts: hex32("3"),
    shaScriptPubKeys: hex32("4"),
    shaSequences: hex32("5"),
    shaOutputs: hex32("6"),
    computedSighash: evidence.sighash,
    candidateBlockHeaderHash: identity.blockHash,
    fundingBlockHeaderHash: inputProvenance.fundingBlockHash,
    allInputsConsumed: true as const,
  }
  const candidateSummary: P2TRReconcilerExportCandidateSummary = {
    candidateDigest: challenge.candidateDigest,
    identity,
    provenanceGeneration: 7,
    provenanceFingerprint: candidate.provenanceFingerprint,
    inputProvenance,
    recomputation: {
      ...streamRecomputation,
      auditContentRoot: contentManifest.root,
      auditResultDigest: contentManifest.resultDigest,
    },
  }
  const handle: P2TRReconcilerReadinessExportHandle = {
    schema: "tbtc-p2tr-readiness-export-handle/v1",
    requestNonce: challenge.requestNonce,
    requestDigest: computeP2TRReconcilerChallengeRequestDigest(challenge),
    exportFence,
    snapshotRoot: snapshot.root,
    snapshotSemanticRoot: snapshot.semanticRoot,
    snapshotGeneration: snapshot.generation,
    snapshot,
    candidate: candidateSummary,
    contentManifest,
  }
  const source = {
    trustDomainID: snapshot.trustDomainID,
    endpointFingerprint: hex32("7"),
    operatorFingerprint: hex32("8"),
    storeID: snapshot.storeID,
    storeFingerprint: hex32("9"),
    attestationKeyHash,
  }
  const payload: P2TRReconcilerCandidateAttestationPayload = {
    schema: "tbtc-p2tr-reconciler-complete-candidate-attestation/v4",
    requestNonce: challenge.requestNonce,
    manifestHash: challenge.manifestHash,
    requestBinding,
    requestBindingDigest: challenge.requestBindingDigest,
    source,
    issuedAtUnixMs: NOW - 1_000,
    expiresAtUnixMs: NOW + 10_000,
    export: handle,
  }
  const envelope = signEnvelope(payload, privateKey, signerPublicKeySpki)
  const policy: P2TRReconcilerCandidateAttestationVerificationPolicy = {
    expectedSource: source,
    trustedSignerKeyHash: attestationKeyHash,
    minimumExportFenceExclusive: exportFence - 1,
    maximumLifetimeMs: 20_000,
    maximumClockSkewMs: 250,
    maximumExportBytes: stream.length,
    maximumExportChunks: chunks.length,
    expectedRecomputationProtocolID: streamRecomputation.protocolID,
    nowUnixMs: () => NOW,
  }
  const {
    auditContentRoot: _root,
    auditResultDigest: _digest,
    ...recomputation
  } = candidateSummary.recomputation
  const decoded: P2TRDecodedReconcilerExport = {
    snapshot,
    candidate: { ...candidateSummary, recomputation },
    rawTransactionDigest: recomputation.rawTransactionDigest,
    candidateBlockHeaderHash: recomputation.candidateBlockHeaderHash,
    fundingBlockHeaderHash: recomputation.fundingBlockHeaderHash,
  }
  return { privateKey, challenge, envelope, policy, chunks, decoded }
}

export function signEnvelope(
  payload: P2TRReconcilerCandidateAttestationPayload,
  privateKey: KeyObject,
  signerPublicKeySpki?: string
): P2TRSignedReconcilerCandidateAttestation {
  const publicKey = signerPublicKeySpki ?? ""
  return {
    payload,
    signatureAlgorithm: "ed25519",
    signerPublicKeySpki: publicKey,
    signature: signMessage(
      null,
      Buffer.from(canonicalJSON(payload), "utf8"),
      privateKey
    ).toString("base64"),
  }
}

export async function verifyFixture(
  fixture: ProofFixture
): Promise<P2TRVerifiedReconcilerCandidateAttestation> {
  return verifyP2TRReconcilerCandidateAttestation(
    fixture.envelope,
    fixture.challenge,
    fixture.policy
  )
}

export function makeLiveSource(): P2TRLiveCoreSourceIdentity {
  return {
    trustDomainID: "live-core-trust-b",
    endpointFingerprint: hex32("a"),
    operatorFingerprint: hex32("b"),
    protocolID: hex32("c"),
    network: "mainnet",
    genesisHash: hex32("d"),
  }
}

export function withoutAuditFields(
  attestation: P2TRVerifiedReconcilerCandidateAttestation
) {
  const {
    auditContentRoot: _root,
    auditResultDigest: _digest,
    ...recomputation
  } = attestation.payload.export.candidate.recomputation
  return recomputation
}

export function makeLiveProvider(
  attestation: P2TRVerifiedReconcilerCandidateAttestation,
  source = makeLiveSource(),
  mutate?: (
    receipt: P2TRLiveCoreCandidateVerificationReceipt
  ) => P2TRLiveCoreCandidateVerificationReceipt
): P2TRLiveCoreCandidateEvidenceProvider {
  const identity = assertP2TRVerifiedCompleteCandidateIdentity(
    attestation.completeIdentity
  )
  const baseReceipt: P2TRLiveCoreCandidateVerificationReceipt = {
    schema: "tbtc-p2tr-live-core-candidate-verification/v1",
    requestNonce: attestation.payload.requestNonce,
    reconcilerAttestationDigest: attestation.attestationDigest,
    exportFence: attestation.payload.export.exportFence,
    source,
    checkedAtUnixMs: NOW,
    expiresAtUnixMs: NOW + 5_000,
    bestPoint: {
      height: identity.blockHeight + 5,
      hash: hex32("e"),
    },
    candidateConfirmations: 6,
    identity,
    recomputation: withoutAuditFields(attestation),
    canonical: true,
    txIndex: true,
    unpruned: true,
    synchronized: true,
    fullCandidateStreamRecomputed: true,
  }
  return {
    ...source,
    async verifyCandidateAgainstLiveCore() {
      const receipt = structuredClone(baseReceipt)
      return mutate ? mutate(receipt) : receipt
    },
  }
}

export async function makeVerifiedBoundaryEvidence(
  fixture: ProofFixture
): Promise<P2TRSignatureFraudVerifiedBoundaryEvidence> {
  const reconcilerAttestation = await verifyFixture(fixture)
  const source = makeLiveSource()
  const liveCoreEvidence = await verifyP2TRLiveCoreCandidateEvidence(
    makeLiveProvider(reconcilerAttestation, source),
    reconcilerAttestation,
    fixture.challenge.bridgeDomain,
    {
      expectedSource: source,
      minimumConfirmations: 6,
      maximumReceiptLifetimeMs: 10_000,
      maximumClockSkewMs: 250,
      nowUnixMs: () => NOW,
    }
  )
  return {
    reconcilerAttestation,
    liveCoreEvidence,
    minimumExportFenceExclusive:
      reconcilerAttestation.payload.export.exportFence - 1,
  }
}

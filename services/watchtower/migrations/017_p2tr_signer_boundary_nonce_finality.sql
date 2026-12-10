-- Bind orphaned signer-boundary nonce-consumption evidence to an observed head
-- and enforce the same two-epoch finality floor as ordinary reconciliation.
--
-- Migration 003 creates v4 evidence in this pre-production migration series.
-- Those rows cannot be retroactively given an attested observed head, so they
-- are explicitly marked as version 4 and remain recognizable for exact retry.
-- NOT VALID constraints grandfather those immutable rows and enforce version 5
-- plus the complete v5 evidence shape for every new insert.

INSERT INTO p2tr_watchtower_schema_version (component, version)
VALUES ('signer-boundary-nonce-finality', 1);

ALTER TABLE p2tr_signature_fraud_challenge_signer_boundary_resolution
    ADD COLUMN nonce_consumption_observed_head_block_number bigint
        CONSTRAINT p2tr_signer_boundary_observed_head_number_valid
        CHECK (
            nonce_consumption_observed_head_block_number IS NULL
            OR nonce_consumption_observed_head_block_number >= 0
        ),
    ADD COLUMN nonce_consumption_observed_head_block_hash bytea
        CONSTRAINT p2tr_signer_boundary_observed_head_hash_valid
        CHECK (
            nonce_consumption_observed_head_block_hash IS NULL
            OR octet_length(nonce_consumption_observed_head_block_hash) = 32
        ),
    -- PostgreSQL fills every pre-existing row with 4 before the default moves
    -- to 5. The NOT VALID constraint below then refuses an explicitly forged
    -- v4 marker on every post-migration insert without rewriting old evidence.
    ADD COLUMN resolution_evidence_version smallint NOT NULL DEFAULT 4;

ALTER TABLE p2tr_signature_fraud_challenge_signer_boundary_resolution
    ALTER COLUMN resolution_evidence_version SET DEFAULT 5;

ALTER TABLE p2tr_signature_fraud_challenge_signer_boundary_resolution
    ADD CONSTRAINT p2tr_signer_boundary_evidence_version_v5
    CHECK (resolution_evidence_version = 5) NOT VALID,
    ADD CONSTRAINT p2tr_signer_boundary_nonce_finality_v5
    CHECK (
        (
            nonce_consumption_transaction_hash IS NULL
            AND nonce_consumption_observed_head_block_number IS NULL
            AND nonce_consumption_observed_head_block_hash IS NULL
        )
        OR (
            nonce_consumption_transaction_hash IS NOT NULL
            AND nonce_consumption_observed_head_block_number IS NOT NULL
            AND nonce_consumption_observed_head_block_hash IS NOT NULL
            AND nonce_consumption_observed_head_block_number
                - nonce_consumption_finalized_block_number >= 64
        )
    ) NOT VALID;

CREATE OR REPLACE FUNCTION p2tr_signature_fraud_guard_signer_boundary_resolution()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    outbox_record p2tr_signature_fraud_challenge_outbox%ROWTYPE;
    escaped boolean;
BEGIN
    SELECT * INTO outbox_record
      FROM p2tr_signature_fraud_challenge_outbox
     WHERE record_id = NEW.record_id
     FOR SHARE;

    IF outbox_record.record_id IS NULL THEN
        RAISE EXCEPTION
            'orphaned signer boundary resolution names an absent outbox record';
    END IF;

    -- Identity is the invocation ID, compared against the durable column rather
    -- than re-derived: PostgreSQL cannot recompute it (the binding preimage
    -- spans three tables and a TypeScript layout), which is the same standard
    -- nonce_reservation_id already met.
    --
    -- The other three remain checked. They are descriptive columns of
    -- append-only evidence that nothing downstream reads, so leaving them
    -- unchecked would let a resolution naming the right boundary write
    -- permanently wrong forensics about it. None can drift while the marker is
    -- set: the start is immutable in flight and NULL-paired with the ID, the
    -- reservation cannot be NULLed under an active marker, and every transition
    -- that bumps the attempt clears the marker in the same swap.
    IF outbox_record.active_signer_invocation_id
           IS DISTINCT FROM NEW.signer_invocation_id
       OR outbox_record.active_signer_invocation_started_at_unix_ms
           IS DISTINCT FROM NEW.boundary_started_at_unix_ms
       OR outbox_record.preparation_attempts <> NEW.preparation_attempts
       OR outbox_record.nonce_reservation_id
           IS DISTINCT FROM NEW.nonce_reservation_id THEN
        RAISE EXCEPTION
            'orphaned signer boundary resolution does not name the durable boundary';
    END IF;

    IF NEW.outcome = 'never-invoked'
       AND NEW.provider_tombstone_receipt IS NULL THEN
        RAISE EXCEPTION
            'orphaned signer boundary never-invoked resolution requires a provider tombstone';
    END IF;

    -- The consumed nonce must be the one this boundary actually reserved, on
    -- the chain the record is bound to.
    IF NEW.outcome = 'nonce-consumed' THEN
        IF NEW.nonce_consumption_transaction_hash IS NULL THEN
            RAISE EXCEPTION
                'orphaned signer boundary nonce-consumed resolution requires consumption evidence';
        END IF;
        IF NEW.nonce_consumption_nonce IS DISTINCT FROM outbox_record.reserved_nonce
           OR NEW.nonce_consumption_chain_id IS DISTINCT FROM outbox_record.chain_id THEN
            RAISE EXCEPTION
                'orphaned signer boundary nonce consumption names another sender lane';
        END IF;
    END IF;

    IF (outbox_record.preparation_resume_status IS NULL
            AND NEW.stage <> 'prepare')
       OR (outbox_record.preparation_resume_status IS NOT NULL
            AND NEW.stage <> 'replacement') THEN
        RAISE EXCEPTION
            'orphaned signer boundary resolution does not name the durable signer stage';
    END IF;

    -- A provider tombstones the invocation ID it was handed, which for v5
    -- evidence is the request-binding signer invocation ID. A resolution
    -- without a tombstone keeps naming the deterministic boundary tuple.
    IF (NEW.provider_tombstone_receipt IS NOT NULL
            AND NEW.provider_invocation_id <> NEW.signer_invocation_id)
       OR (NEW.provider_tombstone_receipt IS NULL
            AND NEW.provider_invocation_id <> sha256(
                convert_to('tbtc-p2tr-signer-invocation-v1', 'UTF8')
                || NEW.record_id
                || int8send(NEW.boundary_started_at_unix_ms)
                || int8send(NEW.preparation_attempts::bigint)
                || NEW.nonce_reservation_id
                || sha256(convert_to(NEW.stage, 'UTF8'))
            )) THEN
        RAISE EXCEPTION
            'orphaned signer boundary tombstone does not name the provider invocation';
    END IF;

    IF NEW.resolution_evidence_digest <> sha256(
           convert_to(
               'tbtc-p2tr-signer-boundary-independent-resolution-v5',
               'UTF8'
           )
           || NEW.record_id
           || NEW.signer_invocation_id
           || int8send(NEW.boundary_started_at_unix_ms)
           || int8send(NEW.preparation_attempts::bigint)
           || NEW.nonce_reservation_id
           || sha256(convert_to(NEW.stage, 'UTF8'))
           || NEW.signer_invocation_id
           || int8send(NEW.invoked_at_unix_ms)
           || sha256(convert_to(NEW.outcome, 'UTF8'))
           || COALESCE(
                  NEW.signed_transaction_hash,
                  decode(repeat('00', 32), 'hex')
              )
           || NEW.provider_evidence_digest
           || CASE WHEN NEW.provider_tombstone_receipt IS NULL
                   THEN decode(repeat('00', 32), 'hex')
                   ELSE NEW.signer_invocation_id END
           || COALESCE(
                  sha256(NEW.provider_tombstone_receipt),
                  decode(repeat('00', 32), 'hex')
              )
           || int8send(COALESCE(NEW.provider_tombstone_at_unix_ms, 0))
           || int8send(COALESCE(NEW.nonce_consumption_chain_id, 0)::bigint)
           || int8send(COALESCE(NEW.nonce_consumption_nonce, 0))
           || int8send(COALESCE(NEW.nonce_consumption_account_nonce, 0))
           || int8send(COALESCE(NEW.nonce_consumption_read_at_block, 0))
           || COALESCE(
                  NEW.nonce_consumption_transaction_hash,
                  decode(repeat('00', 32), 'hex')
              )
           || int8send(
                  COALESCE(NEW.nonce_consumption_finalized_block_number, 0)
              )
           || COALESCE(
                  NEW.nonce_consumption_finalized_block_hash,
                  decode(repeat('00', 32), 'hex')
              )
           || int8send(
                  COALESCE(
                      NEW.nonce_consumption_observed_head_block_number,
                      0
                  )
              )
           || COALESCE(
                  NEW.nonce_consumption_observed_head_block_hash,
                  decode(repeat('00', 32), 'hex')
              )
       ) THEN
        RAISE EXCEPTION
            'orphaned signer boundary resolution digest is invalid';
    END IF;

    IF NEW.primary_attested_at_unix_ms < GREATEST(
           NEW.invoked_at_unix_ms,
           COALESCE(NEW.provider_tombstone_at_unix_ms, 0)
       )
       OR NEW.corroborating_attested_at_unix_ms < GREATEST(
           NEW.invoked_at_unix_ms,
           COALESCE(NEW.provider_tombstone_at_unix_ms, 0)
       )
       OR NEW.primary_attested_at_unix_ms > NEW.resolved_at_unix_ms
       OR NEW.corroborating_attested_at_unix_ms > NEW.resolved_at_unix_ms THEN
        RAISE EXCEPTION
            'orphaned signer boundary attestations fall outside the invocation window';
    END IF;

    -- Bytes a contested nonce burn signer returned for this reservation count
    -- as escape evidence whether the record kept them or, as for an envelope
    -- too large for it, only the forensic rows hold their metadata, and so
    -- does a response whose bytes another capture had already journaled.
    IF NEW.outcome = 'never-invoked' THEN
        escaped :=
            outbox_record.signer_invocation_started_at_unix_ms IS NOT NULL
            OR outbox_record.prepared_transaction_hash IS NOT NULL
            OR outbox_record.broadcast_attempts > 0
            OR outbox_record.record_state ? 'contestedNonceBurn'
            OR coalesce(
                   jsonb_array_length(
                       outbox_record.record_state -> 'unexpectedSignedArtifacts'
                   ),
                   0
               ) > 0
            OR EXISTS (
                SELECT 1
                  FROM p2tr_signature_fraud_challenge_late_signed_artifact
                       artifact
                 WHERE artifact.record_id = NEW.record_id
                   AND artifact.expected_reservation_id =
                       NEW.nonce_reservation_id
                   AND artifact.contested_nonce_burn_invocation_id IS NOT NULL
            )
            OR EXISTS (
                SELECT 1
                  FROM p2tr_signature_fraud_challenge_escaped_envelope envelope
                 WHERE envelope.record_id = NEW.record_id
                   AND envelope.expected_reservation_id =
                       NEW.nonce_reservation_id
                   AND envelope.contested_nonce_burn_invocation_id IS NOT NULL
            )
            OR EXISTS (
                SELECT 1
                  FROM p2tr_signature_fraud_challenge_signer_response
                       response
                 WHERE response.record_id = NEW.record_id
                   AND response.expected_reservation_id =
                       NEW.nonce_reservation_id
            );
        IF escaped THEN
            RAISE EXCEPTION
                'orphaned signer boundary resolution requires a boundary with no signer escape evidence';
        END IF;
    END IF;
    RETURN NEW;
END
$$;

-- A contested nonce burn is a second signer invocation for the same
-- reservation, and its durable claim may outlive the original boundary's
-- markers. Bytes its signer returns are therefore anchored by that exact
-- retained claim, never observed before it was made, or by the signed burn
-- that replaced it under the same invocation ID, rather than by the original
-- boundary. The original challenge's signed resolution constrains only that
-- challenge's own evidence.
CREATE OR REPLACE FUNCTION p2tr_signature_fraud_validate_late_signed_artifact_insert()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    outbox_record p2tr_signature_fraud_challenge_outbox%ROWTYPE;
    fee_policy p2tr_signature_fraud_challenge_fee_policy%ROWTYPE;
BEGIN
    SELECT * INTO outbox_record
      FROM p2tr_signature_fraud_challenge_outbox
     WHERE record_id = NEW.record_id
       AND generation = NEW.generation
     FOR SHARE;

    IF NOT FOUND
       OR outbox_record.canonical_provenance_fingerprint <>
            NEW.expected_provenance_fingerprint
       OR outbox_record.nonce_reservation_id <>
            NEW.expected_reservation_id
       OR outbox_record.intent_id <> NEW.intent_id
       OR outbox_record.chain_id <> NEW.chain_id
       OR outbox_record.reserved_sender <> NEW.sender
       OR outbox_record.reserved_nonce <> NEW.transaction_nonce
       OR outbox_record.signer_lane_id <> NEW.signer_lane_id
       OR outbox_record.signer_identity <> NEW.signer_identity
       OR (
            NEW.contested_nonce_burn_invocation_id IS NULL
            AND outbox_record.signer_invocation_started_at_unix_ms IS NULL
            AND outbox_record.active_signer_invocation_started_at_unix_ms IS NULL
            AND NOT EXISTS (
                SELECT 1
                  FROM p2tr_signature_fraud_challenge_signer_boundary_resolution
                 WHERE record_id = NEW.record_id
                   AND outcome = 'nonce-consumed'
                   AND nonce_reservation_id = NEW.expected_reservation_id
            )
       )
       OR (
            NEW.contested_nonce_burn_invocation_id IS NOT NULL
            AND NOT coalesce(
                lower(
                    outbox_record.record_state -> 'contestedNonceBurnClaim'
                        ->> 'signerInvocationID'
                ) = '0x' || encode(NEW.contested_nonce_burn_invocation_id, 'hex')
                AND lower(
                    outbox_record.record_state -> 'contestedNonceBurnClaim'
                        ->> 'reservationID'
                ) = '0x' || encode(NEW.expected_reservation_id, 'hex')
                AND (
                    outbox_record.record_state -> 'contestedNonceBurnClaim'
                        ->> 'claimedAtUnixMs'
                )::bigint <= NEW.captured_at_unix_ms,
                false
            )
            AND NOT coalesce(
                lower(
                    outbox_record.record_state -> 'contestedNonceBurn'
                        ->> 'signerInvocationID'
                ) = '0x' || encode(NEW.contested_nonce_burn_invocation_id, 'hex'),
                false
            )
       )
       OR (
            outbox_record.signer_invocation_started_at_unix_ms IS NOT NULL
            AND NEW.captured_at_unix_ms <
                outbox_record.signer_invocation_started_at_unix_ms
       )
       OR (
            outbox_record.active_signer_invocation_started_at_unix_ms IS NOT NULL
            AND NEW.captured_at_unix_ms <
                outbox_record.active_signer_invocation_started_at_unix_ms
       ) THEN
        RAISE EXCEPTION 'late signed artifact does not match its durable signer boundary';
    END IF;

    IF NEW.contested_nonce_burn_invocation_id IS NULL AND EXISTS (
        SELECT 1
          FROM p2tr_signature_fraud_challenge_signer_boundary_resolution
               resolution
         WHERE resolution.record_id = outbox_record.record_id
           AND resolution.boundary_started_at_unix_ms =
               outbox_record.active_signer_invocation_started_at_unix_ms
           AND resolution.preparation_attempts =
               outbox_record.preparation_attempts
           AND resolution.nonce_reservation_id =
               outbox_record.nonce_reservation_id
           AND resolution.outcome = 'signed'
           AND resolution.signed_transaction_hash <> NEW.transaction_hash
    ) THEN
        RAISE EXCEPTION
            'escaped signed artifact does not match the authenticated orphan resolution';
    END IF;

    SELECT * INTO fee_policy
      FROM p2tr_signature_fraud_challenge_fee_policy
     WHERE record_id = NEW.record_id
       AND signer_lane_id = NEW.signer_lane_id
       AND signer_identity = NEW.signer_identity
       AND sender = NEW.sender
       AND policy_hash = outbox_record.fee_policy_hash
     FOR SHARE;

    -- This table is forensic quarantine, not a broadcast queue. Policy-invalid
    -- signed bytes must remain recoverable, while the policy row still proves
    -- which durable lane owned the boundary.
    IF NOT FOUND THEN
        RAISE EXCEPTION 'late signed artifact lacks its manifest-bound fee policy';
    END IF;
    RETURN NEW;
END;
$$;

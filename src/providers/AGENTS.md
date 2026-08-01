# AGENTS.md

Provider-adapter guidance for ModelPort. This directory is the protocol
boundary; keep it narrow and heavily tested.

## Responsibility

`providers/anthropic.rs` handles Anthropic-compatible pass-through and stream
normalization. `providers/openai_compat.rs` handles Anthropic-to-OpenAI request
and response mapping. `providers/openai_stream.rs` is the stateful SSE machine
that emits Anthropic-style streaming events from OpenAI-compatible chunks.

Provider-specific behavior should be represented as provider configuration
where possible. Do not add provider quirks to `routes.rs` or core routing code.

## Protocol Rules

ModelPort exposes both Anthropic Messages and a scoped OpenAI Chat Completions
contract. Provider adapters must return the shape of the originating client
protocol even when the selected upstream uses the other dialect.

Streaming must preserve the Anthropic event order:

1. `message_start`
2. `content_block_start`
3. `content_block_delta`
4. `content_block_stop`
5. `message_delta`
6. `message_stop`

Tool Use causality matters. Tool call IDs, names, argument fragments, and block
ordering should remain stable across buffered and streaming paths.

Handle split SSE frames, keep parser limits bounded, and surface protocol
completion failures explicitly. Once a live stream has returned HTTP headers to
the client, later upstream failures can only be represented in the SSE body.

## Tests

Every protocol or streaming change needs regression coverage. Prefer targeted
unit tests for:

- split frame parsing;
- OpenAI delta to Anthropic event sequencing;
- Tool Use/function-call argument assembly;
- retryable versus non-retryable upstream failures;
- usage provenance when provider usage is present or absent.

Use `scripts/tool-use-acceptance.sh` for mock-backed Tool Use verification when
the behavior crosses adapters. Real upstream calls must be explicit and dated in
the provider verification docs.

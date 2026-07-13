/**
 * CompactFlash — delegate Pi compaction to a cheaper/faster model.
 *
 * Drops into any Pi config. Intercepts session_before_compact,
 * summarises conversation history using your chosen model instead
 * of the main conversation model. Saves tokens, speeds up compacts.
 *
 * Falls back to default compaction if the configured model is
 * unavailable or the summarisation call fails.
 *
 * Usage:
 *   pi install git:github.com/ktappdev/pi-compact-flash
 *   # or try without installing:
 *   pi -e git:github.com/ktappdev/pi-compact-flash
 *
 * Configure: change PROVIDER and MODEL below.
 */

// ── Config ──────────────────────────────────────────────────────
const PROVIDER = "deepseek";
const MODEL = "deepseek-v4-flash";
// ─────────────────────────────────────────────────────────────────

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { complete } from "@earendil-works/pi-ai/compat";
import {
	convertToLlm,
	serializeConversation,
} from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
	pi.on("session_before_compact", async (event, ctx) => {
		const { preparation, signal } = event;

		const model = ctx.modelRegistry.find(PROVIDER, MODEL);
		if (!model) return; // fall back to default

		const auth = await ctx.modelRegistry.getApiKeyAndHeaders(model);
		if (!auth.ok || !auth.apiKey) return;

		const allMessages = [
			...preparation.messagesToSummarize,
			...preparation.turnPrefixMessages,
		];
		const text = serializeConversation(convertToLlm(allMessages));
		const prev = preparation.previousSummary
			? `\n\nPrevious summary:\n${preparation.previousSummary}`
			: "";

		const msg = {
			role: "user" as const,
			content: [
				{
					type: "text" as const,
					text: `Summarise this coding session. Include: goals, decisions, files changed, current state, next steps.${prev}\n\n<conversation>\n${text}\n</conversation>`,
				},
			],
			timestamp: Date.now(),
		};

		try {
			const response = await complete(
				model,
				{ messages: [msg] },
				{
					apiKey: auth.apiKey,
					headers: auth.headers,
					maxTokens: 4096,
					signal,
				},
			);

			const summary = response.content
				.filter(
					(c): c is { type: "text"; text: string } =>
						c.type === "text",
				)
				.map((c) => c.text)
				.join("\n");

			if (!summary.trim()) return;

			return {
				compaction: {
					summary,
					firstKeptEntryId: preparation.firstKeptEntryId,
					tokensBefore: preparation.tokensBefore,
				},
			};
		} catch {
			return; // fall back to default on error
		}
	});
}

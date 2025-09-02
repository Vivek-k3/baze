import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { ADBClient } from "../../mobile/adb_client";

export const uiDumpTool = createTool({
    id: "ui-dump",
    description: "Get the current UI hierarchy dump of the Android device screen. This provides a structured representation of all visible elements, their properties, and layout information. Use this to understand the current screen state before performing any UI interactions.",
    inputSchema: z.object({
        compressed: z.boolean().optional().describe("Whether to compress the UI dump output (default: true). Compressed output is more efficient but less readable.")
    }),
    outputSchema: z.object({
        success: z.boolean().describe("Whether the UI dump was successfully retrieved"),
        ui: z.any().optional().describe("The UI hierarchy data containing screen elements, bounds, text, and other properties"),
        error: z.string().optional().describe("Error message if the UI dump failed"),
        timestamp: z.string().describe("When the UI dump was captured")
    }),
    async execute({ context }) {
        const { compressed = true } = context as { compressed?: boolean };

        try {
            const adbClient = new ADBClient();
            await adbClient.init();

            const ui = await adbClient.dumpUI();

            return {
                success: true,
                ui: JSON.parse(ui), // Parse the stringified UI dump back to object
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : String(error),
                timestamp: new Date().toISOString()
            };
        }
    },
});

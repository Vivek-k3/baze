import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { ADBClient } from "../../mobile/adb_client";

export const screenshotTool = createTool({
    id: "screenshot",
    description: "Capture a screenshot of the current Android device screen. Returns a base64 encoded PNG image. Use this when you need visual analysis of the current screen state, especially for complex layouts, images, or when text-based UI analysis is insufficient.",
    inputSchema: z.object({
        quality: z.number().min(1).max(100).optional().describe("Image quality percentage (1-100, default: 25). Higher quality increases file size but improves clarity.")
    }),
    outputSchema: z.object({
        success: z.boolean().describe("Whether the screenshot was successfully captured"),
        image: z.string().optional().describe("Base64 encoded PNG screenshot image"),
        mimeType: z.string().optional().describe("MIME type of the image (image/png)"),
        size: z.number().optional().describe("Size of the image in bytes"),
        error: z.string().optional().describe("Error message if screenshot failed"),
        timestamp: z.string().describe("When the screenshot was captured")
    }),
    async execute({ context }) {
        const { quality = 25 } = context as { quality?: number };

        try {
            const adbClient = new ADBClient();
            await adbClient.init();

            const screenshot = await adbClient.screenshot();
            const base64Image = screenshot.toString("base64");
            const size = screenshot.length;

            return {
                success: true,
                image: base64Image,
                mimeType: "image/png",
                size,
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

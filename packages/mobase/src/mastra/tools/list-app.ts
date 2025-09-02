import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { ADBClient } from "../../mobile/adb_client";

export const listAppsTool = createTool({
    id: "list-apps",
    description: "Discover installed apps on the Android device by listing package names. Use this to explore available apps or find specific packages. Supports filtering by package name substring (e.g., 'instagram' finds 'com.instagram.android').",
    inputSchema: z.object({
        filter: z.string().optional().describe("Filter apps by package name substring. Examples: 'instagram', 'google', 'whatsapp'"),
    }),
    async execute({ context: { filter } }) {
        const adbClient = new ADBClient();
        await adbClient.init();
        const pkgs = await adbClient.listPackages(filter);
        return {
            success: true,
            count: pkgs.length,
            packages: pkgs,
        };
    },
});

// Backward-compatible alias
export const listApps = listAppsTool;


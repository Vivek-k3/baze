import { createTool } from "@mastra/core/tools";
import { ADBClient } from "../../mobile/adb_client";

export const checkDeviceTool = createTool({
    id: "check-device",
    description: "Verify Android device/emulator connectivity and responsiveness. Use this FIRST when starting a session or if device-related errors occur. Returns connection status and screen dimensions if connected.",
    inputSchema: undefined,
    async execute() {
        try {
            const adbClient = new ADBClient();
            // screenSize will fail if no device is connected
            const size = await adbClient.screenSize();
            return { success: true, connected: true, display: size };
        } catch (error) {
            return { success: false, connected: false, error: (error as Error).message };
        }
    },
});



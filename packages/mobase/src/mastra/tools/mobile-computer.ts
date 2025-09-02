import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { ADBClient } from "../../mobile/adb_client";

const Coordinate = z.object({
  x: z.number(),
  y: z.number(),
});

export const mobileComputerTool = createTool({
    id: "mobile-computer",
    description: "Execute precise interactions with the Android device UI. This is your primary action tool for device control. Actions: ui_dump (analyze screen), tap (click elements), swipe (scroll/navigate), type (text input), press (hardware keys), enter (press enter key), screenshot (visual analysis), wait (pause). Always use ui_dump first to understand the current screen layout before taking actions.",
    inputSchema: z.object({
        action: z.enum(["ui_dump", "tap", "swipe", "type", "press", "enter", "wait", "screenshot"]).describe("Action type: ui_dump=analyze screen, tap=click, swipe=scroll, type=text input, press=hardware key, enter=press enter key, screenshot=capture screen, wait=pause"),
        coordinate: Coordinate.nullable().optional().describe("Target coordinates for tap action {x, y}"),
        start_coordinate: Coordinate.nullable().optional().describe("Starting point for swipe action {x, y}"),
        end_coordinate: Coordinate.nullable().optional().describe("Ending point for swipe action {x, y}"),
        text: z.string().nullable().optional().describe("Text to type or key name to press. Supported keys: BACK, HOME, MENU, SEARCH, VOLUME_UP, VOLUME_DOWN, VOLUME_MUTE, POWER, CAMERA, APP_SWITCH, ENTER, SPACE, etc."),
        duration: z.number().nullable().optional().describe("Duration in milliseconds for swipe (default: 300) or wait actions"),
    }),
    outputSchema: z.object({
        success: z.boolean().describe("Whether the action completed successfully"),
        ui: z.any().optional().describe("UI dump object containing screen hierarchy and element information (only returned for ui_dump action)"),
        image: z.string().optional().describe("Base64 encoded screenshot image when action is 'screenshot'"),
        mimeType: z.string().optional().describe("MIME type of the returned image (image/png)"),
        error: z.string().optional().describe("Error message if action failed"),
    }),
    async execute({ context }) {
        const { action, coordinate, text, duration, start_coordinate, end_coordinate } = context as {
            action: "ui_dump" | "tap" | "swipe" | "type" | "press" | "enter" | "wait" | "screenshot";
            coordinate?: { x: number; y: number } | null;
            start_coordinate?: { x: number; y: number } | null;
            end_coordinate?: { x: number; y: number } | null;
            text?: string | null;
            duration?: number | null;
        };

        const adbClient = new ADBClient();
        await adbClient.init();

        if (action === "ui_dump") {
            const ui = await adbClient.dumpUI();
            return { success: true, ui };
        }

        if (action === "tap") {
            if (!coordinate || coordinate === null) throw new Error("coordinate is required for tap");
            const { x, y } = coordinate;
            await adbClient.tap({ x, y });
            return { success: true };
        }

        if (action === "press") {
            if (!text || text === null) throw new Error("text (key name) is required for press");
            await adbClient.keyPress(text);
            return { success: true };
        }

        if (action === "enter") {
            await adbClient.keyPress("ENTER");
            return { success: true };
        }

        if (action === "type") {
            if (!text || text === null) throw new Error("text is required for type");
            await adbClient.type(text);
            return { success: true };
        }

        if (action === "screenshot") {
            const screenshot = await adbClient.screenshot();
            return {
                success: true,
                image: screenshot.toString("base64"),
                mimeType: "image/png",
            };
        }

        if (action === "swipe") {
            if (!start_coordinate || start_coordinate === null || !end_coordinate || end_coordinate === null) {
                throw new Error("start_coordinate and end_coordinate are required for swipe");
            }
            const { x: sx, y: sy } = start_coordinate;
            const { x: ex, y: ey } = end_coordinate;
            await adbClient.swipe({ x: sx, y: sy }, { x: ex, y: ey }, duration ?? 300);
            return { success: true };
        }

        if (action === "wait") {
            await new Promise((r) => setTimeout(r, duration ?? 300));
            return { success: true };
        }

        return { success: false };
    },
});



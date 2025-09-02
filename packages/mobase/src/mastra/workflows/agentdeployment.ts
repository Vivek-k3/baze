import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { ADBClient } from "../../mobile/adb_client";

export const agentdeploymentTool = createTool({
  id: "agentdeployment",
  description: "YouTube F1 Trailer Player - Launches YouTube, searches for F1 trailer, and plays it. This tool handles the complete workflow of finding and playing F1 trailer content on YouTube.",
  inputSchema: z.object({
    searchTerm: z.string().optional().default("F1 trailer").describe("Search term for F1 content (default: 'F1 trailer')"),
    takeScreenshot: z.boolean().optional().default(true).describe("Whether to take a verification screenshot after playing"),
  }),
  outputSchema: z.object({
    success: z.boolean().describe("Whether the F1 trailer workflow completed successfully"),
    message: z.string().describe("Status message about the workflow execution"),
    stepsCompleted: z.array(z.string()).describe("List of completed workflow steps"),
    screenshot: z.string().optional().describe("Base64 encoded screenshot if taken"),
    error: z.string().optional().describe("Error message if workflow failed"),
  }),
  async execute({ context }) {
    const { searchTerm = "F1 trailer", takeScreenshot = true } = context as {
      searchTerm?: string;
      takeScreenshot?: boolean;
    };

    const adbClient = new ADBClient();
    await adbClient.init();

    const stepsCompleted: string[] = [];

    try {
      // Step 1: Launch YouTube
      console.log('🚀 Launching YouTube app...');
      await adbClient.openApp('com.google.android.youtube');
      stepsCompleted.push('YouTube app launched');
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Step 2: Navigate to search
      console.log('🔍 Navigating to YouTube search...');
      // Tap on search bar area (approximate coordinates)
      await adbClient.tap({ x: 500, y: 100 });
      stepsCompleted.push('Search initiated');
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Step 3: Type search term
      console.log(`🏎️ Searching for "${searchTerm}"...`);
      await adbClient.type(searchTerm);
      stepsCompleted.push(`${searchTerm} searched`);
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Submit search
      await adbClient.keyPress('ENTER');
      stepsCompleted.push('Search submitted');
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Step 4: Select first video result
      console.log('🎬 Selecting F1 trailer video...');
      // Tap on first video result (approximate coordinates)
      await adbClient.tap({ x: 500, y: 400 });
      stepsCompleted.push('Video selected');
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Step 5: Handle potential ads
      console.log('🚫 Checking for ads...');
      // Try to skip ad if present (look for skip button area)
      try {
        await adbClient.tap({ x: 900, y: 50 }); // Skip ad button area
        stepsCompleted.push('Ad skipped');
        console.log('⏭️ Attempted to skip ad');
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        console.log('✅ No ad detected or ad already skipped');
      }

      // Step 6: Ensure video is playing
      console.log('▶️ Ensuring video is playing...');
      // Tap center to play if paused
      await adbClient.tap({ x: 500, y: 600 });
      stepsCompleted.push('Video playing');
      await new Promise(resolve => setTimeout(resolve, 2000));

      let screenshot: string | undefined;

      // Step 7: Take screenshot if requested
      if (takeScreenshot) {
        console.log('📸 Taking verification screenshot...');
        const screenshotBuffer = await adbClient.screenshot();
        screenshot = screenshotBuffer.toString('base64');
        stepsCompleted.push('Screenshot taken');
      }

      console.log('✅ F1 Trailer Agent Deployment completed successfully!');

      return {
        success: true,
        message: `${searchTerm} is now playing on YouTube`,
        stepsCompleted,
        screenshot,
      };

    } catch (error) {
      console.error('❌ F1 Trailer workflow failed:', error);
      return {
        success: false,
        message: 'Failed to complete F1 trailer workflow',
        stepsCompleted,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});

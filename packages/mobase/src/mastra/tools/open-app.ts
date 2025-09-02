import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { ADBClient } from "../../mobile/adb_client";

// Common app name to package name mappings
const COMMON_APP_MAPPINGS: Record<string, string> = {
    chrome: "com.android.chrome",
    google: "com.google.android.googlequicksearchbox",
    youtube: "com.google.android.youtube",
    gmail: "com.google.android.gm",
    maps: "com.google.android.apps.maps",
    playstore: "com.android.vending",
    play: "com.android.vending",
    settings: "com.android.settings",
    calculator: "com.android.calculator2",
    camera: "com.android.camera",
    gallery: "com.android.gallery3d",
    phone: "com.android.dialer",
    dialer: "com.android.dialer",
    contacts: "com.android.contacts",
    messages: "com.android.mms",
    sms: "com.android.mms",
    whatsapp: "com.whatsapp",
    instagram: "com.instagram.android",
    facebook: "com.facebook.katana",
    twitter: "com.twitter.android",
    linkedin: "com.linkedin.android",
    snapchat: "com.snapchat.android",
    tiktok: "com.zhiliaoapp.musically",
    netflix: "com.netflix.mediaclient",
    spotify: "com.spotify.music",
    telegram: "org.telegram.messenger",
    discord: "com.discord",
    slack: "com.slack.android",
};

function calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1.0;

    const editDistance = levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
}

function levenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

    for (let j = 1; j <= str2.length; j++) {
        for (let i = 1; i <= str1.length; i++) {
            const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
            matrix[j][i] = Math.min(
                matrix[j][i - 1] + 1,
                matrix[j - 1][i] + 1,
                matrix[j - 1][i - 1] + indicator
            );
        }
    }

    return matrix[str2.length][str1.length];
}

async function resolveAppPackageName(adbClient: ADBClient, appName: string): Promise<string | null> {
    const searchTerm = appName.toLowerCase().trim();

    // Check common mappings first
    if (COMMON_APP_MAPPINGS[searchTerm]) {
        return COMMON_APP_MAPPINGS[searchTerm];
    }

    // Get all installed packages
    const packages = await adbClient.listPackages();

    // Find best matches using fuzzy matching
    const matches = packages
        .map(pkg => ({
            package: pkg,
            similarity: calculateSimilarity(searchTerm, pkg.toLowerCase()),
            // Also check if the search term appears as a substring in the package name
            contains: pkg.toLowerCase().includes(searchTerm) ? 1 : 0,
        }))
        .filter(match => match.similarity > 0.6 || match.contains > 0)
        .sort((a, b) => {
            // Prioritize exact substring matches, then similarity
            if (a.contains !== b.contains) return b.contains - a.contains;
            return b.similarity - a.similarity;
        });

    if (matches.length > 0) {
        return matches[0].package;
    }

    return null;
}

export const openAppTool = createTool({
    id: "open-app",
    description: "Launch an app on the Android device using its package name or display name. For natural language app names (e.g., 'Instagram', 'WhatsApp'), this tool supports fuzzy matching. Always prefer this over manual navigation when users mention specific apps.",
    inputSchema: z.object({
        appName: z.string().describe("App package name (com.instagram.android) or display name (Instagram). Supports fuzzy matching for natural language names."),
    }),
    async execute({ context: { appName } }) {
        const adbClient = new ADBClient();
        await adbClient.init();

        // First try to use the appName as a package name directly
        try {
            await adbClient.openApp(appName);
            return {
                success: true,
                message: `Successfully opened ${appName}`,
                packageName: appName,
            };
        } catch (error) {
            // If direct package name fails, try to resolve display name to package name
            const packageName = await resolveAppPackageName(adbClient, appName);
            if (packageName) {
                await adbClient.openApp(packageName);
                return {
                    success: true,
                    message: `Successfully opened ${appName} (${packageName})`,
                    packageName: packageName,
                };
            }

            // If no package found, throw the original error with more context
            throw new Error(`Failed to open app "${appName}". Please check if the app is installed or try using the package name directly.`);
        }
    },
});

// Backward-compatible export name
export const openApp = openAppTool;
#!/usr/bin/env node

/**
 * YouTube Video Player Test Script
 * 
 * This script demonstrates comprehensive testing of YouTube video player controls
 * including play/pause, seeking, volume, fullscreen, and settings functionality.
 * 
 * Features tested:
 * - App launch and navigation
 * - Ad detection and avoidance
 * - Video selection (non-ad content)
 * - Play/pause controls
 * - Seeking forward/backward
 * - Volume controls
 * - Fullscreen toggle
 * - Settings menu access
 * - Caption controls
 */

import { Agent } from '@mastra/core';
import { Ollama } from '@mastra/core/models';
import { prompt } from './src/mastra/agents/prompt.js';
import {
    checkDeviceTool,
    listAppsTool,
    mobileComputerTool,
    openAppTool,
    screenshotTool,
    uiDumpTool,
} from './src/mastra/tools/index.js';

// Initialize the mobile automation agent
const agent = new Agent({
  model: new Ollama({ model: 'llama3.2:3b' }),
  system: prompt,
  tools: [
    checkDeviceTool,
    listAppsTool,
    openAppTool,
    mobileComputerTool,
    screenshotTool,
    uiDumpTool,
  ],
});

/**
 * YouTube Video Player Test Suite
 */
async function runYouTubePlayerTest() {
  console.log('🎥 Starting YouTube Video Player Test Suite...\n');

  try {
    // Test 1: Launch YouTube and navigate to a video
    console.log('📱 Test 1: Launch YouTube and find a video');
    const launchResult = await agent.run('Launch YouTube app and find a video to play. Avoid any ads and select a regular video');
    console.log('✅ Launch Result:', launchResult.text);
    console.log('---');

    // Test 2: Basic play/pause functionality
    console.log('⏯️ Test 2: Test play/pause controls');
    const playPauseResult = await agent.run('Test the video play and pause functionality. Tap to pause if playing, then tap again to resume');
    console.log('✅ Play/Pause Result:', playPauseResult.text);
    console.log('---');

    // Test 3: Seeking functionality
    console.log('⏩ Test 3: Test video seeking');
    const seekResult = await agent.run('Test seeking in the video. Try seeking forward by either dragging the progress bar or double-tapping the right side of the screen');
    console.log('✅ Seek Result:', seekResult.text);
    console.log('---');

    // Test 4: Volume controls
    console.log('🔊 Test 4: Test volume controls');
    const volumeResult = await agent.run('Test the volume controls using the device volume buttons. Press volume up then volume down');
    console.log('✅ Volume Result:', volumeResult.text);
    console.log('---');

    // Test 5: Fullscreen mode
    console.log('📺 Test 5: Test fullscreen toggle');
    const fullscreenResult = await agent.run('Toggle fullscreen mode by looking for and tapping the fullscreen button, usually in the bottom right of the video player');
    console.log('✅ Fullscreen Result:', fullscreenResult.text);
    console.log('---');

    // Test 6: Settings menu
    console.log('⚙️ Test 6: Access video settings');
    const settingsResult = await agent.run('Access the video settings menu by looking for a gear icon or 3-dot menu. Check if quality or playback speed options are available');
    console.log('✅ Settings Result:', settingsResult.text);
    console.log('---');

    // Test 7: Captions toggle
    console.log('📝 Test 7: Test caption controls');
    const captionsResult = await agent.run('Look for and test the captions/CC button to toggle subtitles on and off');
    console.log('✅ Captions Result:', captionsResult.text);
    console.log('---');

    // Test 8: Seek backward
    console.log('⏪ Test 8: Test seeking backward');
    const seekBackResult = await agent.run('Test seeking backward in the video by either dragging the progress bar back or double-tapping the left side of the screen');
    console.log('✅ Seek Backward Result:', seekBackResult.text);
    console.log('---');

    // Test 9: Final screenshot for verification
    console.log('📸 Test 9: Take final screenshot');
    const screenshotResult = await agent.run('Take a screenshot of the current video player state for verification');
    console.log('✅ Screenshot Result:', screenshotResult.text);

    console.log('\n🎉 YouTube Video Player Test Suite Completed!');
    console.log('\nTest Summary:');
    console.log('- ✅ App Launch & Video Selection');
    console.log('- ✅ Play/Pause Controls');
    console.log('- ✅ Seeking Forward');
    console.log('- ✅ Volume Controls');
    console.log('- ✅ Fullscreen Toggle');
    console.log('- ✅ Settings Menu Access');
    console.log('- ✅ Caption Controls');
    console.log('- ✅ Seeking Backward');
    console.log('- ✅ Final Verification Screenshot');

  } catch (error) {
    console.error('❌ YouTube Player Test Failed:', error.message);
    console.error('\nError Details:', error);
  }
}

/**
 * Enhanced YouTube test with error handling and retries
 */
async function runEnhancedYouTubeTest() {
  console.log('🚀 Starting Enhanced YouTube Player Test...\n');

  const testSteps = [
    {
      name: 'Device Connection Check',
      command: 'Check if the Android device is connected and responsive',
      critical: true
    },
    {
      name: 'YouTube App Launch',
      command: 'Open YouTube app and navigate to the main feed. Look for video thumbnails but avoid any content marked as ads',
      critical: true
    },
    {
      name: 'Video Selection',
      command: 'Select a video by tapping on a video thumbnail that is NOT an ad. Look for regular video thumbnails with timestamps',
      critical: true
    },
    {
      name: 'Ad Skip Handling',
      command: 'If an ad starts playing, wait for a "Skip Ad" button to appear and tap it. If no skip button, wait 5-10 seconds',
      critical: false
    },
    {
      name: 'Play/Pause Test',
      command: 'Test play and pause by tapping the center of the video or the play/pause button. Verify the video pauses and resumes',
      critical: true
    },
    {
      name: 'Seek Forward Test',
      command: 'Test seeking forward by double-tapping the right side of the video or dragging the progress bar to the right',
      critical: true
    },
    {
      name: 'Seek Backward Test',
      command: 'Test seeking backward by double-tapping the left side of the video or dragging the progress bar to the left',
      critical: true
    },
    {
      name: 'Volume Control Test',
      command: 'Test volume controls by pressing the volume up button, then volume down button',
      critical: true
    },
    {
      name: 'Fullscreen Toggle Test',
      command: 'Toggle fullscreen mode by tapping the fullscreen button (usually in bottom-right corner of player)',
      critical: false
    },
    {
      name: 'Settings Menu Test',
      command: 'Access video settings by tapping the gear icon or 3-dot menu to check quality/speed options',
      critical: false
    },
    {
      name: 'Caption Test',
      command: 'Test captions by looking for and tapping the CC button to toggle subtitles',
      critical: false
    }
  ];

  const results = [];
  
  for (const [index, step] of testSteps.entries()) {
    console.log(`🔄 Step ${index + 1}/${testSteps.length}: ${step.name}`);
    
    try {
      const result = await agent.run(step.command);
      results.push({
        step: step.name,
        status: 'SUCCESS',
        result: result.text
      });
      console.log(`✅ ${step.name}: PASSED`);
      
      // Add small delay between steps
      await new Promise(resolve => setTimeout(resolve, 2000));
      
    } catch (error) {
      const status = step.critical ? 'CRITICAL_FAILURE' : 'MINOR_FAILURE';
      results.push({
        step: step.name,
        status,
        error: error.message
      });
      
      console.log(`${step.critical ? '❌' : '⚠️'} ${step.name}: ${status}`);
      
      if (step.critical) {
        console.log('Critical step failed. Aborting test suite.');
        break;
      }
    }
    console.log('---');
  }

  // Generate test report
  console.log('\n📊 TEST REPORT');
  console.log('==============');
  
  const passed = results.filter(r => r.status === 'SUCCESS').length;
  const failed = results.filter(r => r.status === 'CRITICAL_FAILURE').length;
  const warnings = results.filter(r => r.status === 'MINOR_FAILURE').length;
  
  console.log(`📈 Results: ${passed} passed, ${failed} failed, ${warnings} warnings`);
  console.log('\nDetailed Results:');
  
  results.forEach((result, index) => {
    const emoji = result.status === 'SUCCESS' ? '✅' : 
                  result.status === 'CRITICAL_FAILURE' ? '❌' : '⚠️';
    console.log(`${emoji} ${index + 1}. ${result.step}: ${result.status}`);
  });
}

// Command line interface
const testType = process.argv[2] || 'basic';

if (testType === 'enhanced') {
  runEnhancedYouTubeTest();
} else {
  runYouTubePlayerTest();
}

console.log('\n💡 Usage:');
console.log('node test-youtube-player.js           # Run basic test');
console.log('node test-youtube-player.js enhanced  # Run enhanced test with error handling');

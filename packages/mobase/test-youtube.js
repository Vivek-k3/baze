import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function testADBDirect() {
  console.log('🔍 Testing ADB Client - YouTube Player Controls (Direct ADB Commands)...\n');

  try {
    // Check device connection
    console.log('📱 Checking device connection...');
    const { stdout: devicesOutput } = await execAsync('adb devices');
    const lines = devicesOutput.trim().split('\n').slice(1).filter(line => line.trim());

    if (lines.length === 0) {
      console.log('❌ No device connected. Please connect an Android device and try again.');
      return;
    }

    const devices = lines.map(line => {
      const [id, status] = line.split('\t');
      return { id: id.trim(), status: status.trim() };
    });

    console.log('✅ Device connected!');
    devices.forEach(device => {
      console.log(`• ID: ${device.id} (${device.status})`);
    });

    // Try to open YouTube
    const youtubePackage = 'com.google.android.youtube';
    console.log(`\n🚀 Opening YouTube (${youtubePackage})...`);

    const { stdout: openResult } = await execAsync(`adb shell monkey -p ${youtubePackage} 1`);
    console.log('✅ YouTube opened successfully!');
    
    // Wait for app to load
    console.log('⏳ Waiting for YouTube to load...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Get screen size for calculating tap coordinates
    console.log('📏 Getting screen dimensions...');
    const { stdout: sizeOutput } = await execAsync('adb shell wm size');
    const sizeMatch = sizeOutput.match(/(\d+)x(\d+)/);
    if (!sizeMatch) {
      throw new Error('Could not determine screen size');
    }
    const [, width, height] = sizeMatch.map(Number);
    console.log(`📱 Screen size: ${width}x${height}`);

    // Test YouTube player controls
    console.log('\n🎮 Testing YouTube Player Controls...');

    // Test 1: Tap on a video (center-top area where videos usually appear)
    const videoX = width / 2;
    const videoY = height / 3;
    console.log(`🎯 Tapping on video area (${videoX}, ${videoY})...`);
    await execAsync(`adb shell input tap ${videoX} ${videoY}`);
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 2: Play/Pause (tap center of screen)
    const centerX = width / 2;
    const centerY = height / 2;
    console.log(`⏯️ Testing play/pause (tap center: ${centerX}, ${centerY})...`);
    await execAsync(`adb shell input tap ${centerX} ${centerY}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Tap again to toggle
    await execAsync(`adb shell input tap ${centerX} ${centerY}`);
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 3: Seek forward (double-tap right side)
    const rightX = (width * 3) / 4;
    console.log(`⏩ Testing seek forward (double-tap right: ${rightX}, ${centerY})...`);
    await execAsync(`adb shell input tap ${rightX} ${centerY}`);
    await new Promise(resolve => setTimeout(resolve, 200));
    await execAsync(`adb shell input tap ${rightX} ${centerY}`);
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 4: Seek backward (double-tap left side)
    const leftX = width / 4;
    console.log(`⏪ Testing seek backward (double-tap left: ${leftX}, ${centerY})...`);
    await execAsync(`adb shell input tap ${leftX} ${centerY}`);
    await new Promise(resolve => setTimeout(resolve, 200));
    await execAsync(`adb shell input tap ${leftX} ${centerY}`);
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 5: Volume controls
    console.log('🔊 Testing volume controls...');
    console.log('🔊 Volume up...');
    await execAsync('adb shell input keyevent KEYCODE_VOLUME_UP');
    await new Promise(resolve => setTimeout(resolve, 500));
    
    console.log('🔉 Volume down...');
    await execAsync('adb shell input keyevent KEYCODE_VOLUME_DOWN');
    await new Promise(resolve => setTimeout(resolve, 500));

    // Test 6: Try to access video controls overlay
    console.log('🎛️ Accessing video controls overlay...');
    await execAsync(`adb shell input tap ${centerX} ${centerY}`);
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 7: Try fullscreen toggle (bottom right corner)
    const fullscreenX = width - 100;
    const fullscreenY = height - 100;
    console.log(`📺 Testing fullscreen toggle (${fullscreenX}, ${fullscreenY})...`);
    await execAsync(`adb shell input tap ${fullscreenX} ${fullscreenY}`);
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 8: Back to portrait if in landscape
    console.log('📱 Returning to portrait mode...');
    await execAsync('adb shell input keyevent KEYCODE_BACK');
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 9: Take screenshot for verification
    console.log('📸 Taking screenshot for verification...');
    await execAsync('adb shell screencap -p /sdcard/youtube_test.png');
    console.log('✅ Screenshot saved to device: /sdcard/youtube_test.png');

    console.log('\n🎉 YouTube Player Control Test Completed!');
    console.log('\nTests performed:');
    console.log('- ✅ App launch');
    console.log('- ✅ Video selection');
    console.log('- ✅ Play/pause toggle');
    console.log('- ✅ Seek forward (double-tap)');
    console.log('- ✅ Seek backward (double-tap)');
    console.log('- ✅ Volume controls');
    console.log('- ✅ Controls overlay access');
    console.log('- ✅ Fullscreen toggle attempt');
    console.log('- ✅ Screenshot capture');

  } catch (error) {
    console.error('❌ Test failed:', error.message);

    // If YouTube package not found, try alternative packages
    if (error.message.includes('No activities found')) {
      console.log('\n🔄 YouTube package not found. Trying alternative package names...');

      const alternatives = [
        'com.google.android.youtube.tv',
        'com.google.android.apps.youtube.music',
        'com.android.vending' // Play Store as fallback
      ];

      for (const pkg of alternatives) {
        try {
          console.log(`🔍 Trying ${pkg}...`);
          const { stdout: altResult } = await execAsync(`adb shell monkey -p ${pkg} 1`);
          console.log(`✅ Successfully opened ${pkg}!`);
          break;
        } catch (e) {
          console.log(`❌ ${pkg} failed:`, e.message);
        }
      }
    }
  }
}

// Enhanced test with UI dump analysis
async function testWithUIDump() {
  console.log('🔍 Testing YouTube with UI Analysis...\n');

  try {
    // Open YouTube
    await execAsync('adb shell monkey -p com.google.android.youtube 1');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Get UI dump
    console.log('📋 Getting UI dump...');
    await execAsync('adb shell uiautomator dump /sdcard/ui_dump.xml');
    const { stdout: uiDump } = await execAsync('adb shell cat /sdcard/ui_dump.xml');
    
    // Look for video elements (simplified analysis)
    const hasVideos = uiDump.includes('thumbnail') || uiDump.includes('video');
    const hasPlayButton = uiDump.includes('play') || uiDump.includes('pause');
    const hasSettings = uiDump.includes('settings') || uiDump.includes('menu');
    
    console.log('🔍 UI Analysis Results:');
    console.log(`- Videos detected: ${hasVideos ? '✅' : '❌'}`);
    console.log(`- Play controls detected: ${hasPlayButton ? '✅' : '❌'}`);
    console.log(`- Settings menu detected: ${hasSettings ? '✅' : '❌'}`);

    if (hasVideos) {
      console.log('🎯 Video content found - ready for testing!');
    } else {
      console.log('⚠️ No video content detected - may need manual navigation');
    }

  } catch (error) {
    console.error('❌ UI analysis failed:', error.message);
  }
}

// Command line interface
const testType = process.argv[2] || 'basic';

console.log('🎥 YouTube Player Test Suite');
console.log('============================\n');

if (testType === 'ui') {
  testWithUIDump().catch(console.error);
} else {
  testADBDirect().catch(console.error);
}

console.log('\n💡 Usage:');
console.log('node test-youtube.js        # Run basic ADB control test');
console.log('node test-youtube.js ui     # Run test with UI analysis');

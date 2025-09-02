#!/usr/bin/env node

/**
 * Test script for the agentdeployment tool
 * Tests the YouTube F1 trailer workflow integration with Baze agent
 */

import { mobileAgent } from './dist/index.js';

async function testAgentDeployment() {
  console.log('🚀 Testing Agent Deployment Tool Integration...\n');

  try {
    // Test 1: Check if agent has the agentdeployment tool
    console.log('📋 Checking agent tools...');
    const agentTools = Object.keys(mobileAgent.tools || {});
    console.log('Available tools:', agentTools);

    if (agentTools.includes('agentdeployment')) {
      console.log('✅ agentdeployment tool found in agent');
    } else {
      console.log('❌ agentdeployment tool NOT found in agent');
      console.log('Available tools are:', agentTools);
      return;
    }

    // Test 2: Test the tool execution directly
    console.log('\n🧪 Testing agentdeployment tool execution...');
    const result = await mobileAgent.tools.agentdeployment.execute({
      context: {
        searchTerm: 'F1 trailer',
        takeScreenshot: false // Don't take screenshot for this test
      }
    });

    console.log('✅ Tool execution result:');
    console.log('- Success:', result.success);
    console.log('- Message:', result.message);
    console.log('- Steps completed:', result.stepsCompleted?.length || 0);

    if (result.error) {
      console.log('- Error:', result.error);
    }

    console.log('\n🎉 Agent Deployment Tool Test Completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Full error:', error);
  }
}

// Run the test
testAgentDeployment().catch(console.error);

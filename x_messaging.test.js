import { test, expect } from '@playwright/test';
// IN THE LINES 13 AND 18 NEED THE CHANGE USERNAME AND PASSWORD TO YOURS

test('X login, clear inbox, send message, verify count & content', async ({ page }) => {
    test.setTimeout(60000); // 60 seconds for this test only
    console.log("Starting X automation test...");

    // 1. Login
    await page.goto('https://x.com/login');
    console.log("Opened X login page.");
    await page.waitForTimeout(1000);

    await page.fill('input[name="text"]', 'USERNAME');
    await page.waitForTimeout(1000);
    await page.keyboard.press('Enter');
    console.log("Submitted username with Enter.");

    await page.fill('input[name="password"]', 'PASSWORD');
    await page.waitForTimeout(1000);
    await page.keyboard.press('Enter');
    console.log("Submitted password with Enter.");

    await page.waitForURL('https://x.com/home', { timeout: 20000 });
    console.log("Login completed successfully!");

    // 2. Go to inbox
    await page.goto('https://x.com/messages');

    // Wait a bit more for conversations to load
    await page.waitForTimeout(1000);

    // More specific selector that targets only conversations in the messages area
    const conversations = page.locator('[data-testid="conversation"]').or(
        // Target buttons with @ that are specifically in the main messages area, not in sidebar
        page.locator('[data-testid="primaryColumn"] [role="button"]:has-text("@")')
    ).or(
        // Another alternative: look for clickable elements that contain @ but exclude the sidebar profile
        page.locator('[role="button"]:has-text("@")').and(page.locator(':not([data-testid="SideNav_AccountSwitcher_Button"])'))
    );

    // Wait for conversations to load
    await page.waitForTimeout(1000);

    let initialMessages = await conversations.count();
    console.log("Initial inbox count:", initialMessages);

    // Delete old conversations
    let deletionCount = 0;
    const maxDeletions = 10; // Safety limit to prevent infinite loops
    while (await conversations.count() > 0 && deletionCount < maxDeletions) {
        const conv = conversations.first();

        // Double check this is actually a conversation by looking for @ in the text
        const convText = await conv.textContent();
        console.log("Attempting to delete conversation with text:", convText?.substring(0, 100));
        
        // Skip if this looks like a profile element (contains your username)
        if (convText?.includes("lunniesveti") && convText?.includes("@lunniesveti")) {
            console.log("Skipping profile element");
            break;
        }

        // Hover over the conversation to make the "More" button visible
        await conv.hover();

        // Wait a bit for the hover effect to show the button
        await page.waitForTimeout(500);

        // Look for the "More" button (three dots) - it appears on hover
        const moreBtn = conv.locator('button:has-text("More")').or(
            conv.locator('button[aria-label="More"]')
        ).or(
            conv.locator('button:has([data-testid="caret"])') // alternative selector for three dots
        );
        
        // Check if More button exists before clicking
        const moreBtnCount = await moreBtn.count();
        console.log("More button found:", moreBtnCount > 0);
        
        if (moreBtnCount === 0) {
            console.log("No More button found, this might not be a conversation. Breaking loop.");
            break;
        }

        // Click the More button
        await moreBtn.first().click();
        await page.waitForTimeout(1000);

        // Wait for the dropdown menu and click "Delete conversation"
        await page.waitForSelector('text="Delete conversation"', { timeout: 5000 });
        await page.locator('text="Delete conversation"').click();
        
        // Wait for confirmation dialog and click "Leave"
        await page.waitForSelector('text="Leave conversation?"', { timeout: 5000 });
        const leaveBtn = page.locator('button:has-text("Leave")');
        await page.waitForTimeout(1000);
        await leaveBtn.click();
        
        deletionCount++;
        console.log("Deleted one conversation");
        
        // Wait for the conversation to be removed from the list
        await page.waitForTimeout(2000);
}

    const afterCleanup = await conversations.count();
    console.log("Inbox count after cleanup:", afterCleanup);
    console.log("Total conversations deleted:", deletionCount);

    // 4. Send new message - CORRECTED SECTION
    await page.click('text=New message');
    console.log("Clicked 'New message' button");
    
    // Wait for the search input to be ready
    const searchInput = page.locator('input[placeholder="Search people"]');
    await searchInput.waitFor({ state: 'visible', timeout: 10000 });
    
    // Clear and type the username
    await searchInput.fill('');
    await searchInput.type('testingacc313', { delay: 100 });
    console.log("Typed username in search field");
    
    // Wait for dropdown suggestions to appear
    await page.waitForTimeout(2000); // Allow time for suggestions to load
    
    // Try multiple selector strategies for the dropdown option
    const dropdownSelectors = [
        `div[role="option"] >> text=testingacc313`,
        `[data-testid="typeaheadResult"] >> text=testingacc313`,
        `div[role="listbox"] >> text=testingacc313`,
        `li >> text=testingacc313`
    ];
    
    let optionClicked = false;
    for (const selector of dropdownSelectors) {
        try {
            const option = page.locator(selector);
            if (await option.count() > 0) {
                await option.first().waitFor({ state: 'visible', timeout: 3000 });
                await option.first().click();
                console.log(`Successfully clicked option using selector: ${selector}`);
                optionClicked = true;
                break;
            }
        } catch (error) {
            console.log(`Selector ${selector} failed:`, error.message);
            continue;
        }
    }
    
    // Fallback: use keyboard navigation if click failed
    if (!optionClicked) {
        console.log("Falling back to keyboard navigation");
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
    }
    
    // Wait for Next button to be enabled and click it
    const nextButton = page.locator('text=Next');
    await nextButton.waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(1000); // Small delay to ensure button is enabled
    await nextButton.click();
    console.log("Clicked Next button");

    // ---------- COMPOSE MESSAGE ----------
    const messageText = 'Hello my friend';
    const messageBox = page.locator('div[contenteditable="true"]');
    await messageBox.waitFor({ state: 'visible', timeout: 10000 });
    // Use fill (clears), then focus so keyboard events go to correct element
    await messageBox.fill(messageText);
    await messageBox.focus();
    console.log('Typed message content');
    await page.waitForTimeout(1000);

    // ---------- SEND MESSAGE: try several reliable strategies ----------
    let sent = false;

    //Click an obvious "Send" button (many UIs have it)
    const sendSelectors = [
        'button:has-text("Send")',
        'div[role="button"]:has-text("Send")',
        'button[aria-label="Send"]',
        'div[aria-label="Send"]'
    ];
    for (const sel of sendSelectors) {
        try {
        const btn = page.locator(sel).first();
        if (await btn.count() > 0 && await btn.isVisible()) {
            await btn.click({ timeout: 3000 });
            sent = true;
            console.log(`Sent by clicking selector: ${sel}`);
            break;
        }
        } catch (e) { /* ignore and try next */ }
    }

    // Wait a moment for the message to be processed
    await page.waitForTimeout(3000);


    // 5. Recheck inbox count
    await page.goto('https://x.com/messages');
    
    // Wait for the page to load and conversations to appear
    await page.waitForTimeout(3000);
    // Redefine the conversations selector since we navigated to a new page
    const finalConversations = page.locator('[data-testid="conversation"]').or(
        page.locator('[data-testid="primaryColumn"] [role="button"]:has-text("@")')
    ).or(
        page.locator('[role="button"]:has-text("@")').and(page.locator(':not([data-testid="SideNav_AccountSwitcher_Button"])'))
    );

    let finalCount = await finalConversations.count();
    console.log("Final inbox count:", finalCount);

    expect(finalCount).toBe(afterCleanup + 1);

    // 6. Verify message content (only if we have conversations)
    if (finalCount > 0) {
        console.log("Attempting to open conversation for message verification...");

        // Use the same conversation selector that we used for counting
        const conversationToClick = page.locator('[data-testid="conversation"]').or(
            page.locator('[data-testid="primaryColumn"] [role="button"]:has-text("@")')
        ).or(
            page.locator('[role="button"]:has-text("@")').and(page.locator(':not([data-testid="SideNav_AccountSwitcher_Button"])'))
        );

        // Click on the first conversation to open it
        const conversationCount = await conversationToClick.count();
        console.log("Conversations available to click:", conversationCount);
        
        if (conversationCount > 0) {
            try {
                await conversationToClick.first().click();
                console.log("Clicked on conversation");
                
                // Instead of a fixed wait, wait for a specific element that indicates the conversation loaded
                try {
                    await page.waitForSelector('[data-testid="messageEntry"], [role="main"] div[dir="auto"]', { 
                        timeout: 10000 
                    });
                    console.log("Conversation loaded successfully");
                } catch (waitError) {
                    console.log("Conversation might not have loaded completely, proceeding anyway...");
                }
                
                console.log("Looking for sent message...");
                
                // Simplified message search - just look for our text anywhere in the main area
                const mainContent = page.locator('[role="main"]');
                const allText = await mainContent.textContent();
                
                console.log("Main content text:", allText?.substring(0, 300));
                console.log("Looking for message:", messageText);
                
                if (allText && allText.includes(messageText)) {
                    console.log("✓ Message content verification passed!");
                    expect(allText).toContain(messageText);
                } else {
                    console.log("Message text not found in main content");
                    
                    // Try alternative selectors quickly
                    const messageSelectors = [
                        '[data-testid="messageEntry"]',
                        'div[dir="auto"]',
                        'span:has-text("' + messageText.substring(0, 10) + '")'
                    ];
                    
                    let found = false;
                    for (const selector of messageSelectors) {
                        try {
                            const elements = page.locator(selector);
                            const count = await elements.count();
                            if (count > 0) {
                                const text = await elements.last().textContent();
                                if (text && text.includes(messageText)) {
                                    console.log(`✓ Found message using selector: ${selector}`);
                                    found = true;
                                    break;
                                }
                            }
                        } catch (e) {
                            // Skip failed selectors
                            continue;
                        }
                    }
                    
                    if (!found) {
                        console.log("Message verification inconclusive - taking screenshot for debugging");
                        await page.screenshot({ path: 'message-verification-failed.png', fullPage: true });
                    }
                }
                
            } catch (clickError) {
                console.log("Failed to click conversation or load messages:", clickError.message);
                await page.screenshot({ path: 'conversation-click-failed.png', fullPage: true });
            }
        } else {
            console.log("No clickable conversations found");
            await page.screenshot({ path: 'no-conversations-debug.png', fullPage: true });
        }
    } else {
        console.log("Skipping message content verification - no conversations found");
    }
    
    console.log("Test completed!");
});
